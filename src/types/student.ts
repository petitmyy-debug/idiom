import { getCustomStudents } from '../storage/customStudents';
import { getDailyCountOverride } from '../storage/dailyCountOverrides';
import type { IdiomType } from './idiom';

export type StudentId = string;

/** 학년별 쉬운 설명/예문(GradeText)에서 어떤 텍스트를 보여줄지 결정하는 키. */
export type GradeTextKey = 'elementary4' | 'middle1';

/** 하루에 학습할 유형별 개수(예: 사자성어 2, 속담 1). 값이 없는 유형은 0개로 본다. */
export type DailyCount = Partial<Record<IdiomType, number>>;

export interface StudentProfile {
  id: StudentId;
  label: string;
  /** 학년별 설명/예문 중 어떤 것을 보여줄지. 생략 시 id를 그대로 사용한다. */
  gradeTextKey?: GradeTextKey;
  /** 이 학습자가 학습하는 콘텐츠 유형. 생략 시 사자성어/속담. */
  contentTypes?: IdiomType[];
  /** 하루 학습량(유형별 개수). 생략 시 config/dailyCount.ts의 기본값을 사용한다. */
  dailyCount?: DailyCount;
}

export const STUDENTS: StudentProfile[] = [
  { id: 'elementary4', label: '지윤', dailyCount: { 사자성어: 1, 속담: 1 } },
  { id: 'middle1', label: '현우', dailyCount: { 사자성어: 2, 속담: 1 } },
  { id: 'songi', label: '송이', contentTypes: ['속담'], dailyCount: { 속담: 1 } },
  { id: 'hanja', label: '중학교 한자', gradeTextKey: 'middle1', contentTypes: ['한자', '한자어휘'], dailyCount: { 한자: 2, 한자어휘: 1 } },
];

/** 기본 제공 학습자 + 관리자 모드에서 추가한 학습자를 합친 전체 목록. */
export function getAllStudents(): StudentProfile[] {
  return [...STUDENTS, ...getCustomStudents()];
}

export const ALL_CONTENT_TYPES: IdiomType[] = ['사자성어', '속담', '한자', '한자어휘'];

export const DEFAULT_CONTENT_TYPES: IdiomType[] = ['사자성어', '속담'];

export function getStudentTypes(studentId?: StudentId): IdiomType[] {
  if (!studentId) return DEFAULT_CONTENT_TYPES;
  // 관리자가 정한 하루 학습 조합이 있으면 개수가 1 이상인 유형을 학습 유형으로 쓴다.
  const override = getDailyCountOverride(studentId);
  if (override) {
    const types = ALL_CONTENT_TYPES.filter((t) => (override[t] ?? 0) > 0);
    if (types.length > 0) return types;
  }
  return getAllStudents().find((s) => s.id === studentId)?.contentTypes ?? DEFAULT_CONTENT_TYPES;
}

export function getGradeTextKey(studentId: StudentId): GradeTextKey {
  const student = getAllStudents().find((s) => s.id === studentId);
  return student?.gradeTextKey ?? (studentId === 'middle1' ? 'middle1' : 'elementary4');
}

export interface WrongNoteEntry {
  idiomId: string;
  quizKind: string;
  wrongAt: string; // ISO date
}

export interface ReviewRecord {
  dateKey: string; // ISO week/month key
  score: number; // 0~5
  total: number;
  wrongIdiomIds: string[];
  takenAt: string; // ISO datetime
}

export interface StudentProgress {
  completedDays: Record<string, string>; // idiomId -> completion ISO date
  completedDates: string[]; // 학습을 1개 이상 완료한 날짜(yyyy-mm-dd) 목록 - 누적 학습일수 계산용
  streak: number;
  lastCompletedDate: string | null; // yyyy-mm-dd
  favorites: string[]; // idiomId[]
  wrongNotes: WrongNoteEntry[];
  weeklyReviews: ReviewRecord[];
  monthlyReviews: ReviewRecord[];
}

export function createEmptyProgress(): StudentProgress {
  return {
    completedDays: {},
    completedDates: [],
    streak: 0,
    lastCompletedDate: null,
    favorites: [],
    wrongNotes: [],
    weeklyReviews: [],
    monthlyReviews: [],
  };
}
