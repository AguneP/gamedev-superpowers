export const SPEED = 92;
export const GRAVITY = 780;
export const JUMP_SPEED = 236;

const JUMP_DISTANCE = ((2 * JUMP_SPEED) / GRAVITY) * SPEED;
const EARLY_TAKEOFF = 5;
const MISTIMING = 0.07 * SPEED;

type Press = 'on-time' | 'late' | 'early';

interface Platform {
  start: number;
  end: number;
  top: number;
}

const layout: { length: number; gap: number; top: number; press: Press }[] = [
  { length: 130, gap: 34, top: 0, press: 'on-time' },
  { length: 112, gap: 32, top: -6, press: 'late' },
  { length: 124, gap: 34, top: 0, press: 'on-time' },
  { length: 26, gap: 34, top: 0, press: 'early' },
  { length: 136, gap: 32, top: 4, press: 'late' },
  { length: 104, gap: 34, top: 0, press: 'on-time' },
];

export const platforms: Platform[] = [];
export const autoplayPresses: number[] = [];

let cursor = 0;
for (const { length, gap, top, press } of layout) {
  const start = cursor;
  const end = start + length;
  platforms.push({ start, end, top });
  if (press === 'on-time') autoplayPresses.push(end - EARLY_TAKEOFF);
  if (press === 'late') autoplayPresses.push(end + MISTIMING);
  if (press === 'early') {
    const previousEnd = platforms[platforms.length - 2].end;
    autoplayPresses.push(previousEnd - EARLY_TAKEOFF + JUMP_DISTANCE - MISTIMING);
  }
  cursor = end + gap;
}

export const LAP = cursor;

export const wrap = (x: number, length = LAP) => ((x % length) + length) % length;

export function platformAt(x: number): Platform | undefined {
  const position = wrap(x);
  return platforms.find(({ start, end }) => position >= start && position < end);
}
