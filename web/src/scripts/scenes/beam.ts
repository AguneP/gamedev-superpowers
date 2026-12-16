// A beam of light that drops onto the top edge of a target panel and spreads along it.
// Everything drawn is a function of the time since the beam started, so the intro always plays the same way.

const DROP = 0.7;
const SPREAD = 1.4;
const SPARKS = 46;
const MAX_SCALE = 2;
const CHECK_THEME_EVERY = 30;
const NARROW = 600;

const hash = (a: number, b: number) => {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const easeIn = (t: number) => t * t * t;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function rgb(color: string) {
  const [r, g, b] = color.match(/\d+(\.\d+)?/g)!.map(Number);
  return { r, g, b };
}

export function mountBeam(canvas: HTMLCanvasElement, target: HTMLElement, position = 0.86) {
  const context = canvas.getContext('2d')!;
  let accent = rgb(getComputedStyle(canvas).color);
  let dark = true;
  let started = 0;
  let frame = 0;
  let count = 0;
  let visible = false;
  let scale = 1;

  const tone = (alpha: number, white = 0) => {
    const mix = (channel: number) => Math.round(channel + (255 - channel) * white);
    return `rgba(${mix(accent.r)}, ${mix(accent.g)}, ${mix(accent.b)}, ${alpha})`;
  };

  const readTheme = () => {
    accent = rgb(getComputedStyle(canvas).color);
    const { r, g, b } = rgb(getComputedStyle(document.body).backgroundColor);
    dark = 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
    canvas.style.mixBlendMode = dark ? 'plus-lighter' : 'normal';
  };

  const fit = () => {
    scale = Math.min(MAX_SCALE, devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
  };

  function draw(time: number) {
    const width = canvas.clientWidth;
    const area = canvas.getBoundingClientRect(), panel = target.getBoundingClientRect();
    const left = panel.left - area.left, right = panel.right - area.left;
    const x = left + panel.width * (panel.width < NARROW ? 0.95 : position);
    const edge = panel.top - area.top;
    const strength = dark ? 1 : 0.6;
    const drop = easeIn(clamp01(time / DROP));
    const landed = clamp01((time - DROP) / SPREAD);
    const flash = time > DROP ? Math.exp(-(time - DROP) * 2.5) : 0;
    const shimmer = 0.88 + 0.08 * Math.sin(time * 1.7) + 0.04 * Math.sin(time * 4.3 + 1);
    const head = edge * drop;

    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, canvas.clientHeight);
    context.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    context.save();
    context.beginPath();
    context.rect(0, 0, width, edge);
    context.clip();

    const column = (half: number, alpha: number, white: number) => {
      const across = context.createLinearGradient(x - half, 0, x + half, 0);
      across.addColorStop(0, tone(0, white));
      across.addColorStop(0.5, tone(alpha, white));
      across.addColorStop(1, tone(0, white));
      context.fillStyle = across;
      context.fillRect(x - half, 0, half * 2, head);
    };
    column(110, 0.16 * strength * shimmer, 0.1);
    column(14, 0.4 * strength * shimmer, 0.35);
    column(2, 0.95 * strength, 0.85);

    const fadeTop = context.createLinearGradient(0, 0, 0, Math.max(1, edge * 0.45));
    fadeTop.addColorStop(0, 'rgba(0, 0, 0, 1)');
    fadeTop.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = fadeTop;
    context.fillRect(0, 0, width, edge * 0.45);
    context.globalCompositeOperation = dark ? 'lighter' : 'source-over';

    if (time < DROP) {
      const spark = context.createRadialGradient(x, head, 0, x, head, 26);
      spark.addColorStop(0, tone(strength, 0.8));
      spark.addColorStop(1, tone(0));
      context.fillStyle = spark;
      context.fillRect(x - 26, head - 26, 52, 52);
      return context.restore();
    }

    const glow = (radiusX: number, radiusY: number, alpha: number, white: number) => {
      const bloom = context.createRadialGradient(0, 0, 0, 0, 0, 1);
      bloom.addColorStop(0, tone(alpha, white));
      bloom.addColorStop(0.4, tone(alpha * 0.35, white * 0.5));
      bloom.addColorStop(1, tone(0));
      context.save();
      context.translate(x, edge);
      context.scale(radiusX, radiusY);
      context.fillStyle = bloom;
      context.fillRect(-1, -1, 2, 2);
      context.restore();
    };
    const spread = easeOut(landed);
    glow(80 + 520 * spread, 90 + 110 * spread + 80 * flash, (0.45 + 0.4 * flash) * strength * shimmer, 0.2);
    glow(60 + 120 * spread, 40 + 30 * flash, (0.8 + 0.2 * flash) * strength, 0.7);

    const reach = Math.max(x - left, right - x) * spread;
    const line = context.createLinearGradient(x - reach, 0, x + reach, 0);
    line.addColorStop(0, tone(0.35 * strength, 0.6));
    line.addColorStop(0.5, tone(strength, 0.9));
    line.addColorStop(1, tone(0.35 * strength, 0.6));
    context.fillStyle = line;
    const from = Math.max(left + 12, x - reach), to = Math.min(right - 12, x + reach);
    context.fillRect(from, edge - 2, to - from, 2);

    for (let index = 0; index < SPARKS; index += 1) {
      const life = 2.4 + hash(index, 1) * 2.2;
      const age = (time - DROP + hash(index, 2) * life) % life;
      const t = age / life;
      const sx = x + (hash(index, 3) - 0.5) * 2 * (60 + 360 * spread) * (0.3 + t);
      const sy = edge - 4 - t * (40 + hash(index, 4) * 160);
      const alpha = Math.sin(Math.PI * t) * 0.8 * strength * clamp01((time - DROP) * 2);
      context.fillStyle = tone(alpha, 0.6);
      context.fillRect(Math.round(sx), Math.round(sy), 2, 2);
    }
    context.restore();
  }

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (!started) started = now;
    if (count++ % CHECK_THEME_EVERY === 0) readTheme();
    draw((now - started) / 1000);
  };

  const run = () => {
    cancelAnimationFrame(frame);
    if (visible) frame = requestAnimationFrame(tick);
  };

  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }).observe(canvas);
  fit();
  readTheme();
}
