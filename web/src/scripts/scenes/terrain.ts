// A diamond grid projected from back to front. The centre stays low for the copy.
export function mountTerrain(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const sky = canvas.parentElement!;
  let width = 0, height = 0;
  let time = 0, last = 0, frame = 0;
  let cursor: { x: number; y: number } | undefined;

  sky.addEventListener('pointermove', (event) => {
    const bounds = canvas.getBoundingClientRect();
    cursor = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  });
  sky.addEventListener('pointerleave', () => { cursor = undefined; });

  function draw() {
    const light = document.documentElement.dataset.theme === 'light';
    const half = width < 600 ? 12 : 18;
    const step = half / 2;
    const rows = 12;
    const sideRoom = Math.max(0, width / 2 - 295);
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = light ? '#f5faf8' : '#121d1e';

    function face(color: string, x: number, y: number, dx: number, dy: number, ux: number, uy: number) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx, y + dy);
      ctx.lineTo(x + dx + ux, y + dy + uy);
      ctx.lineTo(x + ux, y + uy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    for (let row = 0; row <= rows + 2; row++) {
      for (let col = -Math.ceil(width / (4 * half)) - 1; col <= width / (4 * half) + 1; col++) {
        const offset = (2 * col + row % 2) * half;
        const x = width / 2 + offset;
        const edge = Math.max(0, Math.abs(offset) - 295) / Math.max(1, sideRoom);
        const ridge = Math.sin(offset / 71 + row * 0.27) + 0.55 * Math.sin(offset / 31 - row * 0.38);
        const slope = Math.min(1, edge * 1.65) * Math.min(1, sideRoom / 240);
        const relief = slope * (104 + 38 * ridge) * (1 - row / 16);
        const base = height + (row - rows) * step;
        const wave = Math.sin(offset / 58 + row * 0.53 - time * 1.5);
        const valley = (1 - slope) * (width < 600 ? 8 : 38);
        const distance = cursor ? Math.hypot(x - cursor.x, base + valley - relief - cursor.y) : 110;
        const influence = Math.max(0, 1 - distance / 110);
        const pulse = influence * (19 + 9 * Math.cos(distance / 14 - time * 5));
        const rise = Math.min(1, Math.max(0, time * 1.6 - row * 0.045 - edge * 0.4));
        const lift = (relief + wave * 7 + pulse) * (1 - (1 - rise) ** 3);
        const y = Math.round(base + valley - Math.min(lift, 20 + relief));
        const hot = influence > 0.59 || Math.sin(col * 73 + row * 37) > 0.964 && wave > 0.25;
        const shade = Math.round(20 + 8 * slope + 5 * wave + 9 * influence);
        const top = hot ? (light ? '#df652d' : '#ff965f') : 'hsl(168 21% ' + (light ? 108 - shade : shade) + '%)';
        const left = hot ? '#af4824' : light ? '#95b3aa' : '#182c2b';
        const right = hot ? '#d66632' : light ? '#adc6c0' : '#203938';
        const depth = height - y + step;
        face(left, x - half, y, half, step, 0, depth);
        face(right, x, y + step, half, -step, 0, depth);
        face(top, x, y - step, half, step, -half, step);
      }
    }
    // Fade the near edge into the page.
    ctx.globalCompositeOperation = 'destination-in';
    const fade = ctx.createLinearGradient(0, height - 46, 0, height);
    fade.addColorStop(0, 'black');
    fade.addColorStop(1, 'transparent');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
  }

  function tick(now: number) {
    if (now - last >= 1000 / 30) {
      time += Math.min(0.08, (now - last) / 1000);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }).observe(canvas);
}
