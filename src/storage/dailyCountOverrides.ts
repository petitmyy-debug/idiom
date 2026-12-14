import type { DailyCount, StudentId } from '../types/student';
import type { IdiomType } from '../types/idiom';

/** 관리자 모드에서 학생별로 조정한 하루 학습량 저장소. */
function key(studentId: StudentId): string {
  return `idiom-app:${studentId}:dailyCount`;
}

const TYPES: IdiomType[] = ['사자성어', '속담', '한자', '한자어휘'];

export function getDailyCountOverride(studentId: StudentId): DailyCount | null {
  try {
    const raw = window.localStorage.getItem(key(studentId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DailyCount;
    const result: DailyCount = {};
    for (const t of TYPES) {
      const v = parsed[t];
      if (v === undefined) continue;
      if (!Number.isInteger(v) || (v as number) < 0) return null;
      result[t] = v;
    }
    return Object.keys(result).length > 0 ? result : null;
  } catch {
    return null;
  }
}

export function setDailyCountOverride(studentId: StudentId, count: DailyCount): void {
  window.localStorage.setItem(key(studentId), JSON.stringify(count));
}

export function clearDailyCountOverride(studentId: StudentId): void {
  window.localStorage.removeItem(key(studentId));
}
