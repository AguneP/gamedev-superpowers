import type { Round } from './puzzle';

export type Grade = 0 | 1 | 2;

/** One finished round: wrong tries, whether it was solved, whether the player opened the hint, and the points it earned. */
export interface Played {
  misses: number;
  solved: boolean;
  hint: boolean;
  points: number;
}

/** A day's saved run. `pending` holds a round in progress; `late` marks a run played after its day. */
export interface Day {
  rounds: Played[];
  pending?: { misses: number; hint: boolean };
  late?: boolean;
}

export type Days = Record<number, Day>;

const STORAGE = 'gfg.daily';
export const ROUND_POINTS = 100;
export const RETRY_POINTS = 50;
export const HINT_COST = 25;
/** A final miss on a sort, gauge or tune round still earns up to this much for getting close. */
export const NEAR_POINTS = 40;
export const MAX_POINTS = ROUND_POINTS * 5;
export const WIN = 300;

export const tries = (round: Pick<Round, 'kind'>) => (round.kind === 'look' ? 1 : 2);

export function pointsFor(solved: boolean, misses: number, hint: boolean, near = 0) {
  if (!solved) return Math.round(NEAR_POINTS * Math.min(Math.max(near, 0), 1));
  return Math.max((misses ? RETRY_POINTS : ROUND_POINTS) - (hint ? HINT_COST : 0), 0);
}

/** Green is a clean first try, yellow scored with help or a retry, red scored nothing or only closeness points. */
export const gradeOf = (played: Played): Grade => (!played.solved ? 0 : played.points === ROUND_POINTS ? 2 : 1);

/** 🟥 per wrong try, then 🟩 for a solve (🟨 if the hint was open), then ⬜ for tries left unused. */
export function squares(played: Played, slots: number) {
  const misses = Math.min(played.misses, slots - (played.solved ? 1 : 0));
  const solve = played.solved ? (played.hint ? '🟨' : '🟩') : '';
  return '🟥'.repeat(misses) + solve + '⬜'.repeat(Math.max(slots - misses - (played.solved ? 1 : 0), 0));
}

export const score = (rounds: Played[]) => rounds.reduce((sum, played) => sum + played.points, 0);

const isPlayed = (p: unknown): p is Played => {
  const r = p as Played;
  return !!r && Number.isInteger(r.misses) && r.misses >= 0 && r.misses <= 2 && typeof r.solved === 'boolean' &&
    typeof r.hint === 'boolean' && Number.isInteger(r.points) && r.points >= 0 && r.points <= ROUND_POINTS;
};

// Runs saved before points existed stored a grade per round: 2 first try, 1 second try, 0 missed.
const fromGrade = (grade: number): Played =>
  grade === 2 ? { misses: 0, solved: true, hint: false, points: ROUND_POINTS } :
  grade === 1 ? { misses: 1, solved: true, hint: false, points: RETRY_POINTS } :
  { misses: 2, solved: false, hint: false, points: 0 };

function migrate(entry: unknown): Day | null {
  const raw = entry as { rounds?: unknown[]; grades?: unknown[]; retry?: boolean; pending?: Day['pending']; late?: boolean };
  if (!raw || typeof raw !== 'object') return null;
  let rounds: Played[];
  if (Array.isArray(raw.rounds)) {
    if (!raw.rounds.every(isPlayed)) return null;
    rounds = raw.rounds as Played[];
  } else if (Array.isArray(raw.grades) && raw.grades.every((g) => g === 0 || g === 1 || g === 2)) {
    rounds = (raw.grades as number[]).map(fromGrade);
  } else return null;
  if (rounds.length > 5) return null;
  const day: Day = { rounds };
  const pending = raw.pending ?? (raw.retry ? { misses: 1, hint: false } : undefined);
  if (pending && Number.isInteger(pending.misses) && typeof pending.hint === 'boolean') day.pending = pending;
  if (raw.late === true) day.late = true;
  return day;
}

export function load(notice: HTMLElement): Days {
  try {
    const days = JSON.parse(localStorage.getItem(STORAGE) || '{}')?.days;
    if (days && typeof days === 'object' && !Array.isArray(days)) {
      const out: Days = {};
      for (const [key, entry] of Object.entries(days)) {
        const day = migrate(entry);
        if (Number.isInteger(+key) && +key > 0 && day) out[+key] = day;
      }
      return out;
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

export const finished = (day?: Day) => day?.rounds.length === 5;

/** Streaks count only runs finished on their own day; archive runs add to played, wins and the chart. */
export function stats(days: Days, today: number) {
  const distribution = Array<number>(11).fill(0);
  let played = 0, wins = 0, current = 0, best = 0, total = 0;
  for (let day = 1; day <= today; day++) {
    const entry = days[day];
    if (finished(entry)) {
      const points = score(entry!.rounds);
      distribution[Math.floor(points / 50)]++;
      played++;
      total += points;
      if (points >= WIN) wins++;
    }
    if (finished(entry) && !entry!.late) best = Math.max(best, ++current);
    else if (day < today) current = 0;
  }
  return {
    played,
    winRate: played ? Math.round((100 * wins) / played) : 0,
    average: played ? Math.round(total / played) : 0,
    current,
    best,
    distribution,
  };
}

export function combo(rounds: Played[]) {
  let count = 0;
  for (let i = rounds.length - 1; i >= 0 && rounds[i].points === ROUND_POINTS; i--) count++;
  return count;
}
