import idioms from '../data/idioms.json';
import hanjaItems from '../data/hanja.json';
import type { Idiom, IdiomType } from '../types/idiom';
import type { DailyCount, StudentId } from '../types/student';
import { getAllStudents, getStudentTypes } from '../types/student';
import { DEFAULT_DAILY_COUNT, DEFAULT_HANJA_DAILY_COUNT } from '../config/dailyCount';
import { getCustomIdioms } from '../storage/customIdioms';
import { getDailyCountOverride } from '../storage/dailyCountOverrides';

const BUILTIN_IDIOMS = [...(idioms as Idiom[]), ...(hanjaItems as Idiom[])];

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** 기본 제공 콘텐츠 + 사용자가 직접 추가한 콘텐츠를 합쳐 day를 순서대로 다시 매긴다. */
export function getAllIdioms(): Idiom[] {
  const combined = [...BUILTIN_IDIOMS, ...getCustomIdioms()];
  return combined.map((idiom, i) => ({ ...idiom, day: i + 1 }));
}

export function getDailyCount(studentId?: StudentId): DailyCount {
  if (!studentId) return DEFAULT_DAILY_COUNT;
  const override = getDailyCountOverride(studentId);
  if (override) return override;
  const student = getAllStudents().find((s) => s.id === studentId);
  if (student?.dailyCount) return student.dailyCount;
  return getStudentTypes(studentId).includes('한자') ? DEFAULT_HANJA_DAILY_COUNT : DEFAULT_DAILY_COUNT;
}

/** 학습자가 학습하는 유형의 콘텐츠만 모은 목록. */
export function getStudentIdioms(studentId?: StudentId): Idiom[] {
  const types = getStudentTypes(studentId);
  return getAllIdioms().filter((i) => types.includes(i.type));
}

function getTypePools(): Record<IdiomType, Idiom[]> {
  const all = getAllIdioms();
  return {
    사자성어: all.filter((i) => i.type === '사자성어'),
    속담: all.filter((i) => i.type === '속담'),
    한자: all.filter((i) => i.type === '한자'),
    한자어휘: all.filter((i) => i.type === '한자어휘'),
  };
}


/**
 * 일차 구성 계획. 학습자의 유형들을 함께 진행하다가 한쪽이 먼저 소진되면(d0일차),
 * 남은 유형은 이후부터 하루 학습량의 합계(예: 사자성어 2 + 속담 1 = 3개)로 이어서 진행한다.
 */
function getLessonPlan(studentId?: StudentId) {
  const count = getDailyCount(studentId);
  const pools = getTypePools();
  const types = getStudentTypes(studentId);
  const n = (t: IdiomType) => count[t] ?? 0;
  const active = types.filter((t) => n(t) > 0);
  const perDay = active.reduce((sum, t) => sum + n(t), 0);
  if (active.length < 2) {
    const days = Math.max(1, ...active.map((t) => Math.ceil(pools[t].length / n(t))));
    return { count, pools, types, sharedDays: days, totalDays: days, rest: null as IdiomType | null, perDay };
  }
  const sharedDays = Math.max(1, Math.min(...active.map((t) => Math.ceil(pools[t].length / n(t)))));
  const rest = active.find((t) => pools[t].length > sharedDays * n(t)) ?? null;
  const remaining = rest ? pools[rest].length - sharedDays * n(rest) : 0;
  const totalDays = sharedDays + (rest ? Math.ceil(remaining / perDay) : 0);
  return { count, pools, types, sharedDays, totalDays, rest, perDay };
}

/** 전체 콘텐츠 수와 학생별 하루 학습량으로 계산한 총 학습 일차 수. */
export function getTotalDays(studentId?: StudentId): number {
  return getLessonPlan(studentId).totalDays;
}

/** n일차(1부터)에 학습할 항목들. 학습자 유형 순서(예: 사자성어, 속담 / 한자, 한자어휘)로 나온다. */
export function getLessonIdioms(day: number, studentId?: StudentId): Idiom[] {
  const { count, pools, types, sharedDays, rest, perDay } = getLessonPlan(studentId);
  const n = (t: IdiomType) => count[t] ?? 0;
  if (rest && day > sharedDays) {
    const start = sharedDays * n(rest) + (day - sharedDays - 1) * perDay;
    return pools[rest].slice(start, start + perDay);
  }
  const result: Idiom[] = [];
  types.forEach((type) => {
    result.push(...pools[type].slice((day - 1) * n(type), day * n(type)));
  });
  return result;
}

/** from일차~to일차(포함)에 해당하는 모든 항목. */
export function getIdiomsInDayRange(from: number, to: number, studentId?: StudentId): Idiom[] {
  const result: Idiom[] = [];
  for (let d = from; d <= to; d++) result.push(...getLessonIdioms(d, studentId));
  return result;
}

export function getIdiomByDay(day: number): Idiom | undefined {
  return getAllIdioms().find((idiom) => idiom.day === day);
}

export function getIdiomById(id: string): Idiom | undefined {
  return getAllIdioms().find((idiom) => idiom.id === id);
}

export function todayDateKey(): string {
  return toDateKey(new Date());
}
