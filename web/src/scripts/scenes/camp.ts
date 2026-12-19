import { mountPixelCanvas } from './pixel-canvas';

const FIREFLIES = 16;
const SCENERY_TILE = 1400;
const ROBOT_HEIGHT = 30;
const COLORS = ['accent', 'info', 'violet', 'good', 'pink', 'blue', 'bad', 'yellow'];
const SPACING = 40;
const FIRST_SEAT = 60;
const GROUP_SECONDS = 8;
const FPS = 30;
const MOON_MIN_WIDTH = 900;

// Keep the same outfit when GitHub changes the order of contributors.
function outfit(login: string) {
  let seed = 0;
  for (const char of login.toLowerCase()) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0;
  return { color: COLORS[seed % COLORS.length], hat: (seed >>> 8) % 4, phase: seed % 31 };
}

function headgear(ctx: CanvasRenderingContext2D, hat: number, color: string) {
  ctx.fillStyle = color;
  if (hat === 0) { // Cap
    ctx.fillRect(-8, -4, 16, 6);
    ctx.fillRect(-10, 0, 24, 2);
  } else if (hat === 1) { // Antenna
    ctx.fillRect(-6, -8, 4, 4);
    ctx.fillStyle = '#c9cdbf';
    ctx.fillRect(-4, -4, 2, 4);
  } else if (hat === 2) { // Ears
    for (const side of [-1, 1]) {
      ctx.fillRect(side * 6 - 2, -4, 4, 4);
      ctx.fillRect(side * 7 - 1, -6, 2, 2);
    }
  } else { // Pom-pom beanie
    ctx.fillRect(-2, -8, 4, 4);
    ctx.fillRect(-6, -4, 12, 2);
    ctx.fillRect(-8, -2, 16, 4);
  }
}

export function mountCamp(canvas: HTMLCanvasElement) {
  const campers: ReturnType<typeof outfit>[] = [];
  let hovered = -1;
  let focused = -1;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  mountPixelCanvas(canvas, (kit) => {
    let time = 0;
    return {
      update(dt) {
        time += dt;
      },
      draw(context, width, height) {
        const line = height - 56;
        const fire = Math.round(width / 2);
        kit.world(context, 0, 0, width, height, { theme: 'night', line, camera: time * 6, seed: 7, tile: SCENERY_TILE / 2, sun: width >= MOON_MIN_WIDTH });
        for (let x = 0; x < width; x += 640) kit.platform(context, x, line, 640, height - line, { open: true });

        kit.glow(context, fire, line - 10, 130 + Math.sin(time * 7) * 5, kit.C.accent, 0.4);
        for (const [offset, size] of [[-250, 64], [-205, 44], [214, 52], [262, 72]]) kit.prop(context, 'tree', fire + offset, line + 2, size, { color: kit.themes.night.ground[1] });

        const active = hovered >= 0 ? hovered : focused;
        const perSide = Math.max(1, Math.floor((fire - FIRST_SEAT - 18) / SPACING) + 1);
        const capacity = perSide * 2;
        const groups = Math.max(1, Math.ceil(campers.length / capacity));
        const group = active >= 0 ? Math.floor(active / capacity) : Math.floor(time / GROUP_SECONDS) % groups;
        const start = group * capacity;
        const count = Math.min(capacity, Math.max(1, campers.length) - start);
        const chest = Math.max(92, FIRST_SEAT + Math.floor(count / 2) * SPACING);
        if (chest < fire - 16) kit.prop(context, 'chestOpen', fire + chest, line + 2, 20);
        kit.prop(context, 'rock', fire - 18, line + 4, 10);
        kit.prop(context, 'rock', fire + 18, line + 4, 10);
        kit.torch(context, fire, line + 8, time, 1.6);

        // Fill pairs of seats from the fire outwards. Keep the original lone robot while offline.
        for (let slot = 0; slot < count; slot++) {
          const camper = campers[start + slot];
          const face = slot % 2 === 0 ? 1 : -1;
          const x = fire - face * (FIRST_SEAT + Math.floor(slot / 2) * SPACING);
          const color = kit.C[camper?.color ?? 'accent'];
          const breath = Math.sin(time * 2.2 + (camper?.phase ?? 0)) * 0.03;
          const selected = start + slot === active;
          const hop = selected && !reducedMotion.matches ? Math.max(0, Math.sin(time * 5)) * 10 : 0;
          const y = line + 2 - Math.round(hop / 2) * 2;
          kit.shadow(context, x, line, hop);
          kit.hero(context, x, y, { h: ROBOT_HEIGHT, color, face, sx: 1 - breath, sy: 1 + breath, air: hop > 1 });
          if (camper) {
            context.save();
            context.translate(x, y - ROBOT_HEIGHT);
            context.scale(face, 1);
            headgear(context, camper.hat, color);
            context.restore();
          }
          if (selected) kit.prop(context, 'heart', x, y - ROBOT_HEIGHT - 12, 12);
        }

        for (let index = 0; index < FIREFLIES; index += 1) {
          const x = fire + (kit.hash(index, 1) - 0.5) * 760 + Math.sin(time * 0.6 + index * 2) * 24;
          const y = line - 14 - kit.hash(index, 2) * 100 + Math.sin(time * 0.9 + index) * 12;
          context.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2 + index * 1.7));
          context.fillStyle = kit.C.accent;
          context.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, 2, 2);
        }
        context.globalAlpha = 1;
      },
    };
  }, FPS);

  return (link: HTMLAnchorElement) => {
    const index = campers.length;
    campers.push(outfit(link.title));
    link.addEventListener('mouseenter', () => { hovered = index; });
    link.addEventListener('mouseleave', () => { hovered = -1; });
    link.addEventListener('focus', () => { focused = index; });
    link.addEventListener('blur', () => { focused = -1; });
  };
}
