// Runs the site's demos outside their lesson pages and draws any part of them at any size.
// Load it right after core.js: it wraps the two layout helpers (lanes, pair) that put the version
// without a technique next to the version with it, so one side can be drawn alone.
(() => {
  const { U } = Demo;
  const { lanes, pair } = U;
  const STEP = 1 / 60;
  let side = null; // which panel to draw alone, or null for the whole demo

  U.lanes = (ctx, H, list, fn) => {
    if (side == null) return lanes(ctx, H, list, fn);
    ctx.save(); fn(ctx, 640, H / list.length, side); ctx.restore();
  };
  U.pair = (ctx, H, list, fn) => {
    if (side == null) return pair(ctx, H, list, fn);
    ctx.save(); fn(ctx, 640 / list.length, 28, H - 28, side); ctx.restore();
  };

  // Demos use Math.random for sparks and noise. Give each take its own seed so every render is the same.
  let random = U.rng(1);
  Math.random = () => random();

  class Take {
    constructor(slug, { params = {}, warm = 0, seed = 7 } = {}) {
      this.def = Demo.defs[slug];
      this.params = { ...Object.fromEntries(this.def.params.map((p) => [p.k, p.v])), ...params };
      this.input = { keys: new Set(), pressed: new Set(), mouse: { x: -1, y: -1, down: false, clicked: false, inside: false }, auto: true };
      this.random = U.rng(seed);
      this.time = 0;
      random = this.random;
      this.state = this.def.init(this.params);
      this.to(warm);
    }

    // Advance to a time in seconds.
    to(time, step = STEP) {
      random = this.random;
      while (this.time < time - 1e-6) {
        this.def.update(this.state, step, this.params, this.input);
        this.time += step;
      }
      return this;
    }

    // Draw region {side, x, y, w, h} (in demo pixels) over the rectangle x0, y0, width, height of a canvas.
    draw(ctx, region, x0, y0, width, height, state = this.state) {
      const { x, y, w, h } = region;
      random = this.random;
      side = region.side ?? null;
      Demo._mouse = this.input.mouse;
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y0, width, height); ctx.clip();
      ctx.translate(x0, y0); ctx.scale(width / w, height / h); ctx.translate(-x, -y);
      this.def.draw(ctx, state, this.params, 640, this.def.h || 300, this.input);
      ctx.restore();
      side = null;
    }
  }

  window.Take = Take;
})();
