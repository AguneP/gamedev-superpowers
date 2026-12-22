import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ImageMetadata } from 'astro';
import { consoles, type ConsoleKind, type ConsoleRecord } from './handbook';

export { formatBytes } from './bytes';

const images = import.meta.glob<{ default: ImageMetadata }>('../assets/consoles/*.webp', { eager: true });

export function consoleImage(slug: string): ImageMetadata {
  const image = images[`../assets/consoles/${slug}.webp`];
  if (!image) throw new Error(`No photo for console: ${slug}`);
  return image.default;
}

// The consoles on the dial of the one-scene demo, in its order.
const scene = readFileSync(resolve('public/handbook/demos/one-scene.js'), 'utf8');
export const sceneConsoles = [...scene.matchAll(/\{ slug: '([a-z0-9-]+)', name:/g)].map(([, slug]) => {
  const item = consoles.find((entry) => entry.slug === slug);
  if (!item) throw new Error(`The one-scene demo names an unknown console: ${slug}`);
  return item;
});

export const KIND_LABEL: Record<ConsoleKind, string> = {
  home: 'Home',
  handheld: 'Handheld',
  hybrid: 'Hybrid',
  addon: 'Add-on',
  arcade: 'Arcade',
  computer: 'Computer',
};

/** Whether it counts as a console: add-ons, arcade boards and computers are listed beside them. */
export const isConsole = ({ kind }: ConsoleRecord) => kind === 'home' || kind === 'handheld' || kind === 'hybrid';

const GENERATIONS: Record<number, { name: string; summary: string }> = {
  1: { name: 'First generation', summary: 'The game is the circuit. There is no program to change and no memory to fill.' },
  2: { name: 'Second generation', summary: 'Processors and cartridges arrive. Memory is counted in bytes.' },
  3: { name: 'Third generation', summary: 'Tiles, sprites and scrolling settle into the form 2D games still use.' },
  4: { name: 'Fourth generation', summary: 'More layers, more color and sampled sound, and the first handhelds that last.' },
  5: { name: 'Fifth generation', summary: 'Polygons and discs. Every maker bets on a different way to draw 3D.' },
  6: { name: 'Sixth generation', summary: '3D stops wobbling. Shaders, hard drives and network ports reach the living room.' },
  7: { name: 'Seventh generation', summary: 'High definition and many cores, beside touch and motion.' },
  8: { name: 'Eighth generation', summary: 'PC-like parts, shared memory, and one game for two power levels.' },
  9: { name: 'Ninth generation', summary: 'Fast drives, ray tracing, AI upscaling and PCs that behave like consoles.' },
};

/** The first release anywhere, which is the date a console is sorted by. */
export const firstRelease = (item: ConsoleRecord) =>
  item.released.map(({ date }) => date).reduce((first, date) => (date < first ? date : first));
export const releaseYear = (item: ConsoleRecord) => Number(firstRelease(item).slice(0, 4));

const shelf = (id: string, name: string, summary: string, items: ConsoleRecord[]) => {
  const years = items.map(releaseYear);
  return { id, name, summary, items, from: Math.min(...years), to: Math.max(...years) };
};

export const generations = Object.entries(GENERATIONS).map(([number, { name, summary }]) => ({
  number: Number(number),
  ...shelf(`generation-${number}`, name, summary, consoles.filter((item) => item.generation === Number(number))),
}));

/** Everything in the order it is shown: the generations, then what belongs to none of them. */
export const shelves = [
  ...generations,
  shelf(
    'arcade-boards',
    'Arcade boards',
    'Hardware built to sell one coin at a time, often years ahead of what a home could buy.',
    consoles.filter((item) => item.kind === 'arcade'),
  ),
  shelf(
    'home-computers',
    'Home computers',
    'Machines that loaded games and also made them, each with its own limits to learn.',
    consoles.filter((item) => item.kind === 'computer'),
  ),
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "1983-07-15" as "15 July 1983", "1976-11" as "November 1976", "1979" as it is. */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-');
  return [day && Number(day), month && MONTHS[Number(month) - 1], year].filter(Boolean).join(' ');
}

export function formatSold(millions: number): string {
  if (millions < 1) return Math.round(millions * 1e6).toLocaleString('en-US');
  return `${millions.toLocaleString('en-US', { maximumFractionDigits: 2 })} million`;
}

export const SPEC_LABEL: Record<keyof ConsoleRecord['specs'], string> = {
  cpu: 'Processor',
  graphics: 'Graphics',
  memory: 'Memory',
  video: 'Video memory',
  display: 'Picture',
  sound: 'Sound',
  controls: 'Controls',
  media: 'Games on',
  storage: 'Storage',
};
