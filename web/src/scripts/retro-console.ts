import { createLessonPlayer } from './lesson-demo';

type Cartridge = { name: string; slug: string; scripts: string; href: string; action: string };

async function startCartridge({ slug, scripts }: Cartridge) {
  const buffer = document.createElement('canvas');
  const { advance, params, input } = await createLessonPlayer(buffer, slug, scripts, 1);
  const { mouse } = input;
  const { rate, spread } = params;
  let burst = 0;
  let steering = 0;
  // Show the playable lane at CRT scale. The full lessons include the comparison and graphs.
  const frames: Record<string, number[]> = {
    'procedural-animation': [180, 249, 253, 178],
    'screen-shake': [102, 219, 212, 148],
    'particle-system': [38, 29, 366, 258],
    'parallax-layers': [135, 199, 240, 128],
  };
  const [x0, y0, width, height] = frames[slug];

  function point(x: number, y: number) {
    if (slug === 'procedural-animation' || slug === 'screen-shake') return;
    mouse.x = x0 + x * width;
    mouse.y = y0 + y * height;
    mouse.inside = true;
    steering = 1.5;
  }

  function fire() {
    switch (slug) {
      case 'procedural-animation':
        params.rise = params.rise ? 0 : 14;
        break;
      case 'screen-shake':
        mouse.clicked = true;
        break;
      case 'particle-system':
        params.rate = 600;
        params.spread = 125;
        burst = .25;
        break;
      case 'parallax-layers':
        point(2, .5);
        break;
    }
  }

  function update(dt: number) {
    advance(dt);
    if (mouse.inside && (steering -= dt) <= 0) mouse.inside = false;
    if (burst > 0 && (burst -= dt) <= 0) Object.assign(params, { rate, spread });
  }
  return { buffer, x0, y0, width, height, point, fire, update };
}

export function mountConsole(root: HTMLElement) {
  const demos: Cartridge[] = JSON.parse(root.dataset.cartridges!);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const machine = find('.machine');
  const stick = find<HTMLButtonElement>('.stick');
  const fire = find<HTMLButtonElement>('.fire');
  const hint = find('.hint');
  const tube = find<HTMLCanvasElement>('canvas').getContext('2d')!;
  // The glass corners come from the projection in media/retro/workstation.py.
  tube.beginPath();
  tube.moveTo(329,109);
  tube.lineTo(641,109);
  tube.quadraticCurveTo(687,109,683,155);
  tube.lineTo(668,366);
  tube.quadraticCurveTo(665,416,620,412);
  tube.lineTo(319,383);
  tube.quadraticCurveTo(278,380,281,340);
  tube.lineTo(290,148);
  tube.quadraticCurveTo(293,109,329,109);
  tube.clip();
  tube.setTransform(1,0,-.045,1,0,0);

  const screen = find<HTMLButtonElement>('.screen');
  const playback = find<HTMLButtonElement>('.playback');
  const secret = demos.length - 1;
  let index = 0;
  let current: Awaited<ReturnType<typeof startCartridge>> | undefined;
  let request = 0;
  let animation = 0;
  let release = 0;
  let previous = 0;
  let elapsed = 0;
  let visible = false;
  let paused = false;
  let cycling = true;

  // Use the same projection for the picture and the pointer on the tilted glass.
  const glassLeft = 294;
  const glassTop = 108;
  const glassWidth = 398;
  const glassHeight = (u: number) => 276 + 32 * u;

  function paint({ buffer, x0, y0, width, height }: Awaited<ReturnType<typeof startCartridge>>) {
    // Project narrow strips to follow the perspective of the glass.
    const strips = 40;
    for (let i = 0; i < strips; i++) {
      const u = i / strips;
      tube.drawImage(buffer, x0 + width * u, y0, width / strips, height,
        glassLeft + glassWidth * u, glassTop, glassWidth / strips + 1, glassHeight(u));
    }
  }

  function tick(now: number) {
    if (!current || !root.isConnected) return;
    animation = requestAnimationFrame(tick);
    if (now - previous < 1000/30 - 1 || document.documentElement.hasAttribute('data-zoom')) return;
    const dt = Math.min((now - previous) / 1000, .1);
    previous = now;
    current.update(dt);
    paint(current);
    elapsed += dt;
    if (cycling && elapsed >= 12 && !find('.play').matches(':hover, :focus') && !machine.matches(':focus-within')) {
      load((index + 1) % secret);
    }
  }

  function syncPlayback() {
    cancelAnimationFrame(animation);
    find('.info .label').textContent = paused ? 'Paused' : index === secret ? 'Bonus demo' : 'Now playing';
    playback.toggleAttribute('data-paused', paused);
    playback.title = paused ? 'Resume demo' : 'Pause demo';
    playback.setAttribute('aria-label', playback.title);
    if (!visible || document.hidden || paused || !current) return;
    previous = performance.now();
    animation = requestAnimationFrame(tick);
  }

  playback.onclick = () => {
    paused = !paused;
    syncPlayback();
  };
  document.addEventListener('visibilitychange', syncPlayback);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(screen);

  function press(pose: string) {
    clearTimeout(release);
    machine.dataset.input = pose;
    release = window.setTimeout(() => delete machine.dataset.input, 185);
  }
  function play() {
    press('fire');
    cycling = false;
    current?.fire();
    if (paused) {
      paused = false;
      syncPlayback();
    }
  }
  async function load(slot: number) {
    const id = ++request;
    cancelAnimationFrame(animation);
    current = undefined;
    delete tube.canvas.dataset.demo;
    delete tube.canvas.dataset.ready;
    index = slot;
    elapsed = 0;
    const demo = demos[index];
    find('.info strong').textContent = demo.name;
    find<HTMLAnchorElement>('.play').href = demo.href;
    find('.jump span').textContent = demo.action;
    for (const button of [fire, screen]) {
      button.title = demo.action[0].toUpperCase() + demo.action.slice(1);
      button.setAttribute('aria-label', button.title);
    }
    try {
      const player = await startCartridge(demo);
      if (id !== request) return;
      current = player;
      paint(player);
      tube.canvas.dataset.demo = demo.slug;
      tube.canvas.dataset.ready = '';
      syncPlayback();
    } catch (error) {
      if (id !== request) return;
      tube.clearRect(0, 0, tube.canvas.width, tube.canvas.height);
      find('.info .label').textContent = 'Preview unavailable';
      console.error(error);
    }
  }
  function step(direction: number, pose = direction < 0 ? 'left' : 'right') {
    cycling = false;
    press(pose);
    load(index === secret ? 0 : (index + direction + secret) % secret);
  }
  function toggleSecret() {
    cycling = false;
    load(index === secret ? 0 : secret);
  }
  find('.power').onclick = toggleSecret;
  find('.next').onclick = () => step(1, 'next');
  screen.onclick = fire.onclick = find('.jump').onclick = play;
  screen.onpointermove = e => {
    if (paused || !current) return;
    const bounds = tube.canvas.getBoundingClientRect();
    const y = (e.clientY - bounds.top) * tube.canvas.height / bounds.height;
    const x = (e.clientX - bounds.left) * tube.canvas.width / bounds.width;
    const u = (x + .045 * y - glassLeft) / glassWidth;
    const v = (y - glassTop) / glassHeight(u);
    if (v >= 0 && v <= 1) current.point(u, v);
  };
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-step]')) {
    button.onclick = () => step(Number(button.dataset.step));
  }
  for (const key of machine.querySelectorAll('button')) {
    const describe = () => { hint.textContent = key.title; };
    key.addEventListener('pointerenter', describe);
    key.addEventListener('focus', describe);
  }

  let drag: {id: number; x: number} | undefined;
  const direction = (x: number) => !drag || Math.abs(x-drag.x)<7 ? 0 : Math.sign(x-drag.x);
  stick.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    stick.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId, x:e.clientX};
    clearTimeout(release);
  };
  stick.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const dx = direction(e.clientX);
    machine.dataset.input = dx === 0 ? '' : dx < 0 ? 'left' : 'right';
  };
  stick.onpointerup = e => {
    if (drag?.id !== e.pointerId) return;
    step(direction(e.clientX) || 1);
    drag = undefined;
  };
  stick.onlostpointercapture = () => {
    if (drag) delete machine.dataset.input;
    drag = undefined;
  };
  // Keyboard and assistive activation have no pointer sequence.
  stick.onclick = e => { if (e.detail === 0) step(1); };

  const code = '↑↑↓↓←→←→ba';
  const keys: Record<string,string> = {ArrowLeft:'←', ArrowRight:'→', ArrowUp:'↑', ArrowDown:'↓'};
  let history = '';
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    const node = e.target;
    if (!(node instanceof HTMLElement) || (node !== document.body && !root.contains(node))) return;
    const bounds = machine.getBoundingClientRect();
    if (bounds.bottom < innerHeight * .35 || bounds.top > innerHeight) return;
    if (e.code === 'Space' && (node === document.body || node.matches('[data-step],.screen,.fire,.jump,.next,.stick'))) {
      e.preventDefault();
      if (!e.repeat) play();
      return;
    }
    if (keys[e.key] && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || node === stick || history.startsWith('↑'))) e.preventDefault();
    if (e.repeat) return;
    const input = keys[e.key] ?? e.key.toLowerCase();
    history = code.startsWith(history + input) ? history + input : input === '↑' ? input : '';
    if (history === code) {
      history = '';
      toggleSecret();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  load(0);

  // Animate a single composite of the PC. Scaling the whole page can stall the
  // compositor on large viewports, especially with backdrop filters.
  const start = find<HTMLAnchorElement>('.start');
  let zoom: HTMLCanvasElement | undefined;
  let timer = 0;
  let frame = 0;
  function resetZoom() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    zoom?.remove();
    zoom = undefined;
    delete document.documentElement.dataset.zoom;
  }
  start.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (zoom) return;
    const glass = screen.getBoundingClientRect();
    const pc = machine.getBoundingClientRect();
    const image = find<HTMLImageElement>('.machine img');
    const cx = glass.left + glass.width / 2;
    const cy = glass.top + glass.height / 2;
    const scale = Math.max(innerWidth / glass.width, innerHeight / glass.height) * 1.2;
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 520 : 940;
    const overlay = document.createElement('canvas');
    overlay.width = innerWidth;
    overlay.height = innerHeight;
    overlay.className = 'crt-flight';
    overlay.setAttribute('aria-hidden', 'true');
    const ctx = overlay.getContext('2d')!;
    const backdrop = getComputedStyle(document.body).backgroundColor;
    const display = document.createElement('canvas');
    display.width = tube.canvas.width;
    display.height = tube.canvas.height;
    const still = display.getContext('2d')!;
    still.filter = getComputedStyle(tube.canvas).filter;
    still.drawImage(tube.canvas, 0, 0);
    document.body.append(overlay);
    zoom = overlay;
    document.documentElement.dataset.zoom = '';
    const enter = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      try { sessionStorage.setItem('gds.enter', String(Date.now())); } catch { /* Storage is optional. */ }
      location.assign(start.href);
      timer = window.setTimeout(resetZoom, 2500);
    };
    const begin = performance.now();
    function draw(now: number) {
      const t = Math.min(1, (now - begin) / duration);
      const progress = .5 - .5 * Math.cos(Math.min(1, t / .87) * Math.PI);
      const k = scale ** progress;
      const x = cx + (innerWidth / 2 - cx) * progress + (pc.left - cx) * k;
      const y = cy + (innerHeight / 2 - cy) * progress + (pc.top - cy) * k;
      ctx.clearRect(0, 0, overlay.width, overlay.height);
      ctx.fillStyle = backdrop;
      ctx.globalAlpha = Math.min(1, progress * 6);
      ctx.fillRect(0, 0, overlay.width, overlay.height);
      ctx.globalAlpha = Math.min(1, (1 - t) / .16);
      if (image.naturalWidth) ctx.drawImage(image, x, y, pc.width * k, pc.height * k);
      ctx.drawImage(display, x, y, pc.width * k, pc.height * k);
      if (t >= 1) enter();
      else frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    timer = window.setTimeout(enter, duration + 500);
  });
  window.addEventListener('pagehide', resetZoom);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && zoom) resetZoom();
  });
}
