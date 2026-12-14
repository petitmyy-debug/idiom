import type { DailyCount, StudentId } from '../types/student';

/** 관리자 모드에서 학생별로 조정한 하루 학습량 저장소. */
function key(studentId: StudentId): string {
  return `idiom-app:${studentId}:dailyCount`;
}

export function getDailyCountOverride(studentId: StudentId): DailyCount | null {
  try {
    const raw = window.localStorage.getItem(key(studentId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DailyCount>;
    if (!Number.isInteger(parsed.사자성어) || !Number.isInteger(parsed.속담)) return null;
    return { 사자성어: parsed.사자성어 as number, 속담: parsed.속담 as number };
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
