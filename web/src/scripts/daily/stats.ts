import type { Grade } from './puzzle';

export type Days = Record<number, { grades: Grade[]; retry?: boolean }>;
const STORAGE = 'gfg.daily';
export const score = (grades: Grade[]) => grades.reduce<number>((sum, grade) => sum + grade, 0);
export const WIN = 6;

export function load(notice: HTMLElement): Days {
  try {
    const days: Days = JSON.parse(localStorage.getItem(STORAGE) || '{}')?.days;
    if (days && typeof days === 'object' && !Array.isArray(days)) {
      return Object.fromEntries(Object.entries(days).filter(([day, entry]) =>
        Number.isInteger(+day) && +day > 0 && Array.isArray(entry?.grades) && entry.grades.length <= 5 &&
        entry.grades.every((g) => [0, 1, 2].includes(g))));
    }
  } catch {
    notice.textContent = 'Saved scores are unavailable. You can still play.';
  }
  return {};
}

export function save(days: Days, notice: HTMLElement) {
  try {
    localStorage.setItem(STORAGE, JSON.stringify({ days }));
  } catch {
    notice.textContent = 'This run counts here, but your browser couldn’t save it for later.';
  }
}

export function stats(days: Days, today: number) {
  const distribution = Array<number>(11).fill(0);
  let played = 0, wins = 0, current = 0, best = 0;
  for (let day = 1; day <= today; day++) {
    const grades = days[day]?.grades;
    if (grades?.length === 5) {
      const points = score(grades);
      distribution[points]++;
      played++;
      if (points >= WIN) wins++;
      best = Math.max(best, ++current);
    } else if (day < today) current = 0;
  }
  return { played, winRate: played ? Math.round(100 * wins / played) : 0, current, best, distribution };
}

export function combo(grades: Grade[]) {
  let count = 0;
  for (let i = grades.length - 1; i >= 0 && grades[i] === 2; i--) count++;
  return count;
}
