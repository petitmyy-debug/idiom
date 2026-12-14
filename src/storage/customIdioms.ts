import type { Idiom } from '../types/idiom';

/** 사용자가 직접 추가한 사자성어/속담. 전 학생 공용 콘텐츠이므로 학생별 키가 아닌 전역 키에 저장한다. */
const CUSTOM_IDIOMS_KEY = 'idiom-app:customIdioms';

export function getCustomIdioms(): Idiom[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_IDIOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Idiom[]) : [];
  } catch {
    return [];
  }
}

function saveCustomIdioms(list: Idiom[]): void {
  window.localStorage.setItem(CUSTOM_IDIOMS_KEY, JSON.stringify(list));
}

/** day 값은 getAllIdioms()에서 병합 순서에 따라 다시 매겨지므로 여기서는 신경쓰지 않는다. */
export function addCustomIdiom(idiom: Omit<Idiom, 'day'>): void {
  const list = getCustomIdioms();
  saveCustomIdioms([...list, { ...idiom, day: 0 }]);
}

export function removeCustomIdiom(id: string): void {
  saveCustomIdioms(getCustomIdioms().filter((i) => i.id !== id));
}

export function generateIdiomId(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return `custom-${slug || 'idiom'}-${Date.now()}`;
}
