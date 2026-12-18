export type LookScene =
  | 'fps'
  | 'easing'
  | 'filtering'
  | 'network'
  | 'hitstop'
  | 'ledge'
  | 'landing'
  | 'pointing'
  | 'bounce'
  | 'deadzone'
  | 'parallax'
  | 'culling'
  | 'dithering';
type TuneScene = 'jump' | 'throw' | 'slide';

interface Base {
  lesson: string;
  prompt: string;
  why: string;
  source: string;
}

// For comparisons and quizzes the source lists the correct choice first.
export type Puzzle = Base & { hint: string } & (
  | { kind: 'look'; scene: LookScene; variants: string[] }
  | { kind: 'estimate'; unit: string; answer: number; max: number; step: number; tolerance: number }
  | { kind: 'bug'; lines: string[]; answer: number }
  | { kind: 'order'; items: string[] }
  | { kind: 'tune'; scene: TuneScene; reference: number; referenceDistance: number; target: number; fastest: number; verb: string }
);

export type Question = (Puzzle | (Base & { kind: 'quiz'; answers: string[]; hint?: string })) & {
  name: string;
  topic?: string;
  scripts?: string;
};
export type Round = Question & { shown: string[] };

export const formats = {
  look: ['Spot', 'Compare the scenes', '👀'],
  order: ['Sort', 'Put in order', '🔢'],
  quiz: ['Pick', 'Choose an answer', '💡'],
  estimate: ['Gauge', 'Predict the number', '📏'],
  tune: ['Tune', 'Tune the speed', '🎯'],
  bug: ['Debug', 'Spot the faulty line', '🐛'],
} as const;

const LAUNCH = Date.UTC(2026, 11, 16);
const DAY = 86_400_000;
export const dayNumber = (now = Date.now()) => Math.max(1, Math.floor((now - LAUNCH) / DAY) + 1);
export const dayDate = (day: number) => new Date(LAUNCH + (day - 1) * DAY).toISOString().slice(0, 10);

function shuffle<T>(seed: number, items: T[]) {
  const out = [...items];
  for (let index = out.length - 1; index > 0; index--) {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const other = Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * (index + 1));
    [out[index], out[other]] = [out[other], out[index]];
  }
  return out;
}

export function buildPuzzle(day: number, pool: Question[]): Round[] {
  const used = new Set<string>();
  // Deal each format from its own deck. A physics challenge replaces every sixth estimate.
  const deal = (kind: Question['kind'], turn = day - 1): Round => {
    const deck = pool.filter((q) => q.kind === kind);
    const cycle = Math.floor(turn / deck.length);
    const cards = shuffle(Math.imul(cycle + kind.charCodeAt(0), 2654435761), deck);
    const index = turn % cards.length;
    // A clash should not give away tomorrow's card. Search from mid-deck instead.
    let question = cards[index];
    const halfway = index + Math.floor(cards.length / 2);
    for (let n = 0; n < cards.length && used.has(question.lesson); n++) {
      question = cards[(halfway + n) % cards.length];
    }
    used.add(question.lesson);
    const options = question.kind === 'order' ? question.items : question.kind === 'look' ? question.variants :
      question.kind === 'quiz' ? question.answers : [];
    const shown = shuffle(Math.imul(day + used.size * 17, 2654435761), options);
    if (question.kind === 'order' && shown.every((s, i) => s === options[i])) shown.push(shown.shift()!);
    return { ...question, shown };
  };
  const physics = Math.floor(day / 2);
  const look = deal('look');
  const order = deal('order');
  // Alternate between interactive physics tuning and live-demo estimation every other day.
  const tune = day % 2 === 0 ? deal('tune', physics - 1) : null;
  return [look, order, deal('quiz'), tune ?? deal('estimate', day - 1 - physics), deal('bug')];
}

type Tune = Extract<Round, { kind: 'tune' }>;
export const tuneDistance = (round: Tune, speed: number) => round.referenceDistance * (speed / round.reference) ** 2;
const TRAVEL: Record<TuneScene, number> = { jump: 4, throw: Math.SQRT2, slide: 2 };
export const tuneSeconds = (round: Tune, speed: number) => (TRAVEL[round.scene] * speed * round.referenceDistance) / round.reference ** 2;
