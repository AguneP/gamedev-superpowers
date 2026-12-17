import { url } from '../lib/site';

type Context = CanvasRenderingContext2D;

interface WorldOptions {
  theme: string;
  line: number;
  camera?: number;
  seed?: number;
  tile?: number; sun?: boolean;
  ground?: boolean;
}

interface HeroOptions {
  h: number;
  color?: string;
  run?: number;
  air?: boolean;
  face?: number;
  sx?: number;
  sy?: number;
}

export interface PixelKit {
  W: number;
  themes: Record<string, { sky: string[]; ground: string[]; cloud?: string }>;
  C: Record<'ink' | 'accent' | 'bg', string>;
  hash(...values: number[]): number;
  world(context: Context, x: number, y: number, width: number, height: number, options: WorldOptions): void;
  platform(context: Context, x: number, y: number, width: number, depth: number, options?: { open: boolean }): void;
  hero(context: Context, x: number, y: number, options: HeroOptions): void;
  prop(context: Context, name: string, x: number, y: number, height: number, options?: { alpha?: number; color?: string }): void;
  cloud(context: Context, x: number, y: number, width: number, color: string, seed: number): void;
  shadow(context: Context, x: number, groundY: number, altitude?: number, width?: number): void;
  glow(context: Context, x: number, y: number, radius: number, color: string, alpha?: number): void;
  torch(context: Context, x: number, y: number, time: number, size?: number): void;
}

export interface DemoDefinition {
  h?: number;
  params: { k: string; v: number }[];
  init(params: Record<string, number>): unknown;
  update(state: unknown, dt: number, params: Record<string, number>, input: object): void;
  draw(context: Context, state: unknown, params: Record<string, number>, width: number, height: number, input: object): void;
}

declare global {
  interface Window {
    Demo?: {
      U: PixelKit;
      defs: Record<string, DemoDefinition>;
      _mouse?: object;
      mount?(host: HTMLElement, slug: string): unknown;
      tunedText?(slug: string): string;
    };
  }
}

const loaded = new Map<string, Promise<void>>();

// Loads a script once. Paths are under handbook/ without .js, e.g. demos/vr or ui/learning.
export function loadScript(path: string) {
  if (!loaded.has(path)) {
    loaded.set(
      path,
      new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = url(`handbook/${path}.js`);
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Could not load ${script.src}`));
        document.head.append(script);
      }),
    );
  }
  return loaded.get(path)!;
}

// Scripts are paths under handbook/ without .js, in load order, e.g. demos/vr.
export async function loadEngine(...scripts: string[]) {
  for (const path of ['demos/core', 'demos/world', ...scripts]) await loadScript(path);
  return window.Demo!;
}

