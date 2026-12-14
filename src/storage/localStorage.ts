import type { StudentId } from '../types/student';
import { createEmptyProgress, type StudentProgress } from '../types/student';

const KEY_PREFIX = 'idiom-app';

function key(studentId: StudentId): string {
  return `${KEY_PREFIX}:${studentId}:progress`;
}

export function loadProgress(studentId: StudentId): StudentProgress {
  try {
    const raw = window.localStorage.getItem(key(studentId));
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<StudentProgress>;
    const merged = { ...createEmptyProgress(), ...parsed };
    // 기존 데이터(completedDates 도입 이전)를 위한 보정: completedDays의 날짜들로 채워준다.
    if (merged.completedDates.length === 0 && Object.keys(merged.completedDays).length > 0) {
      merged.completedDates = Array.from(new Set(Object.values(merged.completedDays))).sort();
    }
    return merged;
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(studentId: StudentId, progress: StudentProgress): void {
  window.localStorage.setItem(key(studentId), JSON.stringify(progress));
}

export function resetProgress(studentId: StudentId): void {
  window.localStorage.removeItem(key(studentId));
}
