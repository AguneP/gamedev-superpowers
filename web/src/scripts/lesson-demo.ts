import { loadEngine } from './pixel-kit';

const STEP = 1 / 60;
const MAX_FRAME = 0.1;
const MIN_SCALE = 0.5;
const TIMER_SLACK = 2;
const POSTER_WARMUP_SECONDS = 1.0;
const POSTER_BUDGET_MS = 28;

export async function createLessonPlayer(canvas: HTMLCanvasElement, slug: string, scripts: string, fixedScale?: number) {
  const engine = await loadEngine(...scripts.split(' '));
  const definition = engine.defs[slug];
  if (!definition) throw new Error(`Unknown demo: ${slug}`);
  const context = canvas.getContext('2d')!;
  const width = engine.U.W;
  const height = definition.h ?? 300;
  const scale = fixedScale ?? Math.min(Math.max((canvas.clientWidth * devicePixelRatio) / width, MIN_SCALE), 2);
  const params = Object.fromEntries(definition.params.map(({ k, v }) => [k, v]));
  const mouse = { x: -1, y: -1, down: false, clicked: false, inside: false };
  const input = { keys: new Set<string>(), pressed: new Set<string>(), mouse, auto: true };
  const state = definition.init(params);
  let accumulator = 0;

  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);

  const advance = (seconds: number) => {
    engine._mouse = mouse;
    accumulator += seconds;
    for (; accumulator >= STEP; accumulator -= STEP) {
      definition.update(state, STEP, params, input);
      input.pressed.clear();
      mouse.clicked = false;
    }
    definition.draw(context, state, params, width, height, input);
  };

  // Draw one crisp poster frame immediately (capped so a grid of cards never janks)
  const t0 = performance.now();
  engine._mouse = mouse;
  for (let elapsed = 0; elapsed < POSTER_WARMUP_SECONDS && performance.now() - t0 < POSTER_BUDGET_MS; elapsed += STEP) {
    definition.update(state, STEP, params, input);
  }
  definition.draw(context, state, params, width, height, input);
  // Drawing asks for the art this demo needs. Draw again once it is there.
  await engine.art.settled();
  engine._mouse = mouse;
  definition.draw(context, state, params, width, height, input);
  return { advance, params, input, state };
}

export function mountLessonDemo(canvas: HTMLCanvasElement) {
  let play: ((shouldPlay: boolean) => void) | undefined;
  let visible = false;
  let started = false;

  const start = async () => {
    const { advance } = await createLessonPlayer(canvas, canvas.dataset.demo!, canvas.dataset.scripts!);
    canvas.dataset.ready = '';
    let frame = 0;
    let previous = 0;
    const interval = canvas.dataset.rate ? 1000 / Number(canvas.dataset.rate) : 0;

    const tick = (now: number) => {
      if (!canvas.isConnected) {
        cancelAnimationFrame(frame);
        observer.disconnect();
        return;
      }
      frame = requestAnimationFrame(tick);
      if (now - previous < interval - TIMER_SLACK) return;
      advance(Math.min((now - previous) / 1000, MAX_FRAME));
      previous = now;
    };

    play = (active) => {
      cancelAnimationFrame(frame);
      if (!active || !canvas.isConnected) return;
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    };
    play(visible);
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      play?.(visible);
      if (!visible || started) return;
      started = true;
      start().catch(console.error);
    },
    { rootMargin: '160px' },
  );
  observer.observe(canvas);
}
