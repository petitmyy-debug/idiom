import type { StudentProfile } from '../types/student';

/** 관리자 모드에서 추가한 학습자. 전 기기 공용 콘텐츠와 달리 학습자 목록이므로 별도 전역 키에 저장한다. */
const CUSTOM_STUDENTS_KEY = 'idiom-app:customStudents';

export function getCustomStudents(): StudentProfile[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_STUDENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudentProfile[]) : [];
  } catch {
    return [];
  }
}

function saveCustomStudents(list: StudentProfile[]): void {
  window.localStorage.setItem(CUSTOM_STUDENTS_KEY, JSON.stringify(list));
}

export function generateStudentId(label: string): string {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return `custom-${slug || 'student'}-${Date.now()}`;
}

export function addCustomStudent(label: string): StudentProfile {
  const student: StudentProfile = { id: generateStudentId(label), label: label.trim() };
  saveCustomStudents([...getCustomStudents(), student]);
  return student;
}

export function removeCustomStudent(id: string): void {
  saveCustomStudents(getCustomStudents().filter((s) => s.id !== id));
}
