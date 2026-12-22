import type { createLessonPlayer } from './lesson-demo';

type Player = Awaited<ReturnType<typeof createLessonPlayer>>;
type Frame = [x: number, y: number, width: number, height: number];

/** A demo on the arcade PC of the home page. `trick` is the technique that the lamp on the PC switches off. */
export interface Cartridge {
  slug: string;
  name: string;
  /** What the red button does, and how to say that the stick moves something. */
  action: string;
  steer: string;
  trick: string;
  on: string;
  off: string;
  /** The game reads the arrow keys and Space itself. */
  plays?: boolean;
  /** The part of the picture that fills the glass. */
  frame(state: any): Frame;
  apply?(player: Player, on: boolean): void;
  /** Runs before every update. `burst` falls from 1 to 0 after a press of the red button, `stick` is -1, 0 or 1. */
  step?(player: Player, controls: { dt: number; on: boolean; burst: number; stick: number }): void;
  fire?(player: Player): void;
}

const clamp = (x: number, min: number, max: number) => Math.min(Math.max(x, min), max);

export const cartridges: Cartridge[] = [
  {
    slug: 'weather-effects',
    name: 'Weather',
    action: 'Strike lightning',
    steer: 'wipe the picture',
    trick: 'Rain that knows the roof',
    on: 'Drops stop at the roof, so the cabin stays dry and the puddles mirror it.',
    off: 'Rain drawn on top of the picture falls straight through the roof.',
    frame: () => [70, 34, 499, 366],
    step({ state }, { on, stick }) {
      const storm = state as { held: boolean; goal: number };
      storm.held = true;
      if (!stick) storm.goal = on ? 0.03 : 0.97;
    },
    fire: ({ state }) => { (state as { t: number }).t = 8.05; },
  },
  {
    slug: 'juice-and-feedback-layers',
    name: 'Juice',
    action: 'Fire',
    steer: 'move',
    trick: 'Feedback',
    on: 'Every shot gets an answer: flash, knockback, shake and shells.',
    off: 'Same enemies, same damage. The game just stopped answering.',
    plays: true,
    frame: ({ px }) => [clamp(px - 60, 0, 248), 50, 392, 288],
    apply: ({ params }, on) => { params.n = on ? 8 : 0; },
    step({ state, input }) {
      // While it plays itself, the robot keeps close enough to the enemies for both to be in the picture.
      const game = state as { px: number };
      if (input.auto) game.px = Math.max(game.px, 215);
    },
  },
  {
    slug: 'what-is-game-feel',
    name: 'Game feel',
    action: 'Jump',
    steer: 'run',
    trick: 'Control and polish',
    on: 'The robot acts within one frame and every landing kicks up dust.',
    off: 'The same robot listens a quarter second late, and landings go silent.',
    plays: true,
    frame: ({ b }) => [clamp(b.x - 193, 0, 254), 34, 386, 283],
    apply: ({ params }, on) => { Object.assign(params, { rt: on, polish: on }); },
  },
  {
    slug: 'mode-7',
    name: 'Mode 7',
    action: 'Fly higher',
    steer: 'steer',
    trick: 'A new scale on every line',
    on: 'Far lines sample more of a flat map, so the map turns into a road.',
    off: 'One scale for the whole picture, and the road is a flat map again.',
    frame: () => [132, 29, 376, 275],
    apply: ({ params }, on) => { params.rows = Number(on); },
    step({ params, input }, { burst, stick }) {
      params.height = 22 + 24 * Math.sin(Math.min(1, burst * 1.4) * Math.PI / 2);
      input.mouse.inside ||= stick !== 0;
      if (stick) input.mouse.x = 320 + stick * 130;
    },
  },
  {
    slug: 'toon-shading',
    name: 'Toon shading',
    action: 'Swing the light',
    steer: 'turn the light',
    trick: 'Two flat tones',
    on: 'Each range of angles to the light gets one color, like paint on a cel.',
    off: 'Same robot, same light, with a smooth ramp in place of the two tones.',
    frame: ({ side = 1 }) => [320 * side, 34, 320, 235],
    step({ state }, { dt, on, burst, stick }) {
      const scene = state as { la: number; side?: number };
      scene.la += dt * (burst * 9 - stick * 3);
      const { side = Number(on) } = scene;
      scene.side = side + clamp(Number(on) - side, -dt * 5, dt * 5);
    },
  },
  {
    slug: 'cloth-simulation',
    name: 'Cloth',
    action: 'Blow',
    steer: 'turn the view',
    trick: 'Diagonal threads',
    on: 'Threads across each square keep the weave from leaning over.',
    off: 'Without them, every square is free to fold flat.',
    frame: () => [118, 30, 404, 296],
    apply: ({ params }, on) => { params.brace = Number(on); },
    step({ params }, { dt, burst, stick }) {
      params.wind = 350 + 900 * burst;
      params.angle = clamp(params.angle + stick * dt * 60, -75, 75);
    },
  },
];
