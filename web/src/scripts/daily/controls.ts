import { type LookScene, type Round, tuneDistance, tuneSeconds } from './puzzle';
import { LOOK_SIZE, TUNE_SIZE, type TuneState, keyFrame, loadKit, lookScene, mountDailyDemo, mountStage, tuneScene } from './scenes';
import { button, element } from './ui';

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgNode<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, className?: string) {
  const node = document.createElementNS(SVG_NS, tag);
  if (className) node.setAttribute('class', className);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function createRulerSvg() {
  const svg = svgNode('svg', { viewBox: '0 0 1000 28', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, 'daily-ruler-svg');
  svg.append(svgNode('rect', { x: 0, y: 8, width: 1000, height: 12, rx: 6 }, 'daily-ruler-bg'));
  for (let i = 1; i < 4; i++) {
    svg.append(svgNode('line', { x1: i * 250, y1: 8, x2: i * 250, y2: 20 }, 'daily-ruler-tick'));
  }
  return svg;
}

const scaleX = (v: number, lo: number, hi: number) => Math.max(0, Math.min(1000, ((v - lo) / Math.max(hi - lo, 1e-6)) * 1000));

/** Reports a try. `near` (0 to 1) says how close a wrong try came; a final miss earns points for it. */
export type Answer = (correct: boolean, detail?: string, near?: number) => boolean;
export type Stoppable = { stop: () => void; play?: (playing: boolean, position?: number) => void; keepOnResult?: boolean };

const descriptions: Record<string, string> = {
  wide: 'The cursor travels to a wide button.',
  narrow: 'The cursor travels the same distance to a narrow button.',
  squash: 'The ball flattens and widens on landing.',
  rigid: 'The ball stays round on landing.',
  '8': 'The runner jumps ahead in large steps.',
  '30': 'The runner moves in small, frequent steps.',
  grace: 'The runner springs up from just beyond the edge.',
  buffer: 'The runner bounces back up on landing.',
  in: 'The gaps between trail marks grow wider.',
  out: 'The gaps between trail marks shrink.',
  linear: 'The trail marks are evenly spaced.',
  shake: 'The torches wobble as the blade lands.',
  hitstop: 'Both fighters hold their poses at contact.',
  none: 'The blade swings through with no pause or camera movement.',
  nearest: 'Crisp squares with equal widths.',
  uneven: 'Crisp squares with alternating widths.',
  bilinear: 'Soft edges with intermediate colors.',
  snap: 'The runner jumps between fixed positions.',
  interpolate: 'The runner moves smoothly and stays between the posts.',
  extrapolate: 'The runner sometimes passes a post and jumps back.',
  deadzone: 'The camera stays still while the runner paces inside the central dashed lines.',
  follow: 'The background and pillar shift back and forth with every tiny step.',
  parallax: 'Distant mountains scroll slowly while nearby trees and ground move faster.',
  flat: 'Mountains, trees, and ground all scroll together at the same speed.',
  culled: 'Only the squares inside the cyan view cone are highlighted and counted.',
  all: 'Every square is drawn and counted even when outside the view cone.',
  bayer: 'Crosshatched Bayer patterns blend adjacent shades smoothly.',
  banded: 'Solid vertical stripes jump abruptly from one shade to the next.',
};

/** Builds a 2-column studio split with the lesson's live interactive demo on the left and the challenge on the right. */
function withLiveDemo(body: HTMLElement, round: Round, views: Stoppable[]): HTMLElement {
  if (!round.scripts) return body;
  const split = element('div', 'daily-split');
  const viewport = element('figure', 'daily-viewport');
  const stageWrap = element('div', 'daily-viewport-stage');
  const canvas = element('canvas');
  canvas.width = 640;
  canvas.height = 340;
  canvas.setAttribute('aria-label', `Live simulation for ${round.topic ?? 'this round'}`);
  stageWrap.append(canvas);

  const bar = element('figcaption', 'daily-viewport-bar');
  const badge = element('span', 'daily-live-badge');
  badge.append(element('i', 'daily-live-dot'), element('span', '', 'Live demo'));
  const controls = element('div', 'daily-viewport-actions');
  const toggle = button('Pause', 'daily-mini-btn');
  const restart = button('↻', 'daily-mini-btn');
  restart.setAttribute('aria-label', 'Restart simulation');
  restart.title = 'Restart simulation';
  controls.append(toggle, restart);
  bar.append(badge, controls);
  viewport.append(stageWrap, bar);

  const interact = element('div', 'daily-interact');
  split.append(viewport, interact);
  body.append(split);

  let disposed = false;
  let handle: Awaited<ReturnType<typeof mountDailyDemo>> = null;
  const entry: Stoppable = {
    keepOnResult: true,
    stop: () => {
      disposed = true;
      handle?.stop();
    },
  };
  views.push(entry);

  mountDailyDemo(canvas, round.lesson, round.scripts)
    .then((mounted) => {
      if (!mounted) {
        viewport.remove();
        split.classList.add('is-solo');
        return;
      }
      if (disposed || !canvas.isConnected) {
        mounted.stop();
        return;
      }
      handle = mounted;
      viewport.dataset.ready = 'true';
      if (mounted.interactive) {
        badge.lastChild!.textContent = 'Interactive · hover or click';
      }
      toggle.onclick = () => {
        const nextPlay = mounted.paused();
        mounted.play(nextPlay);
        toggle.textContent = nextPlay ? 'Pause' : 'Play';
      };
      restart.onclick = () => mounted.restart();
    })
    .catch(() => {
      viewport.remove();
      split.classList.add('is-solo');
    });

  return interact;
}

function choices(host: HTMLElement, round: Extract<Round, { kind: 'look' | 'quiz' | 'bug' }>, answer: Answer) {
  const look = round.kind === 'look';
  const code = round.kind === 'bug';
  const list = element('div', look ? 'daily-pair' : code ? 'daily-code' : 'daily-options');
  const items = code ? round.lines : round.shown;
  const correct = code ? round.answer : items.indexOf(look ? round.variants[0] : round.answers[0]);
  const options = items.map((text, i) => {
    const key = code ? String(i + 1) : 'ABC'[i];
    const option = button('', look ? 'daily-scene' : code ? 'daily-code-line' : 'daily-option');
    option.dataset.choiceIndex = String(i);
    const marker = element('span', code ? 'daily-line-num' : 'daily-key', key);
    if (look) {
      const description = descriptions[text] ?? (round.scene === 'ledge' ? 'The runner falls into the gap.' : 'The runner stays on the ground.');
      const canvas = element('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      option.append(canvas, element('span', '', 'Choose ' + key), element('span', 'daily-caption', description));
    } else {
      option.append(marker, element(code ? 'code' : 'span', '', text));
    }
    option.onclick = () => {
      const right = i === correct;
      option.disabled = true;
      if (!right) {
        option.dataset.wrong = '';
        option.append(element('span', 'daily-mark', '×'));
      }
      const detail = look ? 'Scene ' + 'AB'[correct] + ' is the match.' : code ? 'Bug on line ' + (correct + 1) + '.' : 'Answer ' + 'ABC'[correct] + '.';
      if (answer(right, detail)) {
        options[correct].dataset.right = '';
        options[correct].append(element('span', 'daily-mark', '✓'));
      } else {
        options.find((item) => !item.disabled)?.focus();
      }
    };
    list.append(option);
    return option;
  });
  if (code) {
    const frame = element('div', 'daily-code-frame');
    const bar = element('div', 'daily-code-bar');
    bar.append(element('span', '', 'Click the faulty line'), element('span', '', 'Keys 1–' + items.length));
    frame.append(bar, list);
    host.append(frame);
  } else {
    host.append(list);
  }
  return options;
}

async function compare(body: HTMLElement, round: Extract<Round, { kind: 'look' }>, answer: Answer, views: Stoppable[]) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animated = round.scene !== 'filtering' && round.scene !== 'dithering';
  const options = choices(body, round, answer);
  const controls = element('div', 'daily-actions daily-playback');
  const describe = button('Descriptions', 'daily-text');
  const captions = (show: boolean) => {
    body.toggleAttribute('data-captions', show);
    describe.setAttribute('aria-pressed', String(show));
  };
  captions(reduced);
  describe.onclick = () => captions(!body.hasAttribute('data-captions'));
  controls.append(describe);
  body.append(controls);
  options.forEach((option) => (option.disabled = true));
  try {
    const kit = await loadKit();
    if (!controls.isConnected) return;
    let playing = animated;
    const localViews: ReturnType<typeof mountStage>[] = [];
    for (const [i, option] of options.entries()) {
      const draw = lookScene(kit, round.scene, round.shown[i]);
      const view = mountStage(option.querySelector('canvas')!, LOOK_SIZE.width, LOOK_SIZE.height, draw, playing);
      localViews.push(view);
      views.push(view);
    }
    if (!animated) return;
    const play = button(playing ? 'Ⅱ Pause' : '▶ Play both', 'daily-text');
    // Start both simulations at the input so the player can repeat the same test.
    const actions: Partial<Record<LookScene, [string, number]>> = {
      hitstop: ['Strike', 0.52],
      ledge: ['Jump late', 0.77],
      landing: ['Jump early', 0.73],
      bounce: ['Drop', 0],
      easing: ['Open gates', 0],
    };
    const [action, time] = actions[round.scene] ?? ['↻ Replay', 0];
    const replay = button(action, 'daily-secondary');
    const freeze = button('Key frame', 'daily-text');
    const run = (start: boolean, position?: number) => {
      playing = start;
      for (const view of localViews) view.play(playing, position);
      play.textContent = playing ? 'Ⅱ Pause' : '▶ Play both';
    };
    play.onclick = () => run(!playing);
    replay.onclick = () => run(true, time);
    freeze.onclick = () => run(false, keyFrame[round.scene]);
    controls.prepend(replay, play, freeze);
    for (const option of options) {
      option.addEventListener(
        'click',
        () => {
          run(false, keyFrame[round.scene]);
          captions(true);
        },
        { capture: true },
      );
    }
  } catch {
    captions(true);
    body.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
    controls.remove();
  } finally {
    options.forEach((option) => (option.disabled = false));
  }
}

function timeline(body: HTMLElement, round: Extract<Round, { kind: 'order' }>, answer: Answer, views: Stoppable[]) {
  const host = withLiveDemo(body, round, views);
  const list = element('ol', 'daily-sort daily-pipeline');
  const check = button('Check pipeline order');
  const status = element('p', 'daily-note', 'Drag handles or use ↑/↓ arrows. Step 1 happens first.');
  status.setAttribute('role', 'status');
  const order = [...round.shown];
  let dragging: number | null = null;
  function move(from: number, to: number, focus?: 'up' | 'down') {
    if (to < 0 || to >= order.length || from === to) return;
    const [name] = order.splice(from, 1);
    order.splice(to, 0, name);
    check.disabled = false;
    status.textContent = `${name} moved to step ${to + 1} of ${order.length}.`;
    render();
    if (focus) {
      const buttons = list.children[to].querySelectorAll('button');
      const target = buttons[focus === 'up' ? 0 : 1];
      (target.disabled ? list.children[to].querySelector<HTMLButtonElement>('button:enabled') : target)?.focus();
    }
  }
  function render() {
    list.replaceChildren(
      ...order.map((name, i) => {
        const row = element('li');
        const stepBadge = element('span', 'daily-pipe-num', String(i + 1));
        stepBadge.setAttribute('aria-hidden', 'true');
        const grip = element('span', 'daily-grip', '⠿');
        grip.setAttribute('aria-hidden', 'true');
        grip.onpointerdown = (event) => {
          grip.setPointerCapture(event.pointerId);
          dragging = i;
          row.dataset.dragging = '';
        };
        grip.onpointermove = (event) => {
          if (dragging !== i) return;
          const over = document.elementFromPoint(event.clientX, event.clientY)?.closest('li');
          for (const item of list.children) item.toggleAttribute('data-over', over === item);
        };
        grip.onpointerup = (event) => {
          if (dragging !== i) return;
          const over = document.elementFromPoint(event.clientX, event.clientY)?.closest('li');
          dragging = null;
          for (const item of list.children) item.removeAttribute('data-over');
          delete row.dataset.dragging;
          if (over) move(i, Array.from(list.children).indexOf(over));
        };
        grip.onpointercancel = () => {
          dragging = null;
          render();
        };
        row.append(stepBadge, grip, element('span', 'daily-pipe-label', name));
        for (const direction of [-1, 1]) {
          const up = direction === -1;
          const arrow = button(up ? '↑' : '↓', 'daily-secondary');
          arrow.setAttribute('aria-label', `Move ${name} ${up ? 'up' : 'down'}`);
          arrow.disabled = i + direction < 0 || i + direction >= order.length;
          arrow.onclick = () => move(i, i + direction, up ? 'up' : 'down');
          arrow.onkeydown = (event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            const delta = event.key === 'ArrowUp' ? -1 : 1;
            move(i, i + delta, delta < 0 ? 'up' : 'down');
          };
          row.append(arrow);
        }
        return row;
      }),
    );
  }
  check.onclick = () => {
    const count = order.filter((item, i) => round.items[i] === item).length;
    if (answer(count === order.length, undefined, count / order.length)) {
      status.textContent = count === order.length ? 'Your pipeline order is exact.' : 'Correct pipeline order';
      list.replaceChildren(
        ...round.items.map((item, i) => {
          const row = element('li');
          const matched = order[i] === item;
          row.dataset.right = matched ? '' : undefined!;
          if (!matched) delete row.dataset.right;
          row.append(element('span', 'daily-key', String(i + 1)), element('span', 'daily-pipe-label', item));
          return row;
        }),
      );
    } else {
      status.textContent = `${count} of ${order.length} in the right spot. Rearrange and try again.`;
      check.disabled = true;
      list.querySelector<HTMLButtonElement>('button:enabled')?.focus();
    }
  };
  render();
  host.append(status, list, check);
}

async function slider(body: HTMLElement, round: Extract<Round, { kind: 'tune' | 'estimate' }>, answer: Answer, views: Stoppable[]) {
  const tune = round.kind === 'tune';
  const host = tune ? body : withLiveDemo(body, round, views);
  const unit = tune ? 'px/s' : round.unit;
  const max = tune ? round.fastest : round.max;
  const min = tune ? 100 : 0;
  const input = element('input');
  Object.assign(input, { type: 'range', min, max, step: tune ? 5 : round.step, value: tune ? round.reference : max / 2 });
  input.setAttribute('aria-label', 'Your estimate in ' + unit);
  const output = element('output', 'daily-value');
  const submit = button(tune ? round.verb : 'Lock in estimate');
  // Some ranges have more steps than a phone has pixels across the slider.
  const adjust = element('div', 'daily-adjust');
  const less = button('−', 'daily-secondary');
  const more = button('+', 'daily-secondary');
  less.setAttribute('aria-label', `Decrease by ${input.step} ${unit}`);
  more.setAttribute('aria-label', `Increase by ${input.step} ${unit}`);
  adjust.append(less, output, more);

  // Live graduated visual ruler synchronized with the slider (SVG geometry — zero inline styles).
  const rulerWrap = element('div', 'daily-gauge');
  const rulerSvg = createRulerSvg();
  const rulerFill = svgNode('rect', { x: 0, y: 8, width: 0, height: 12, rx: 6 }, 'daily-ruler-fill');
  const rulerLivePin = svgNode('rect', { x: 0, y: 4, width: 12, height: 20, rx: 6 }, 'daily-ruler-live');
  rulerSvg.append(rulerFill, rulerLivePin);
  const ticks = element('div', 'daily-ruler-ticks');
  for (let i = 0; i <= 4; i++) {
    const val = min + ((max - min) * i) / 4;
    const text = Number.isInteger(val) ? String(val) : Number(val.toFixed(2)).toString();
    ticks.append(element('span', '', i === 4 ? `${text} ${unit}` : text));
  }
  rulerWrap.append(rulerSvg, ticks);

  let previous: number | undefined;
  const update = () => {
    output.value = `${input.value} ${unit}`;
    input.setAttribute('aria-valuetext', output.value);
    submit.disabled = previous === input.valueAsNumber;
    const x = scaleX(input.valueAsNumber, min, max);
    rulerFill.setAttribute('width', x.toFixed(1));
    rulerLivePin.setAttribute('x', Math.max(0, Math.min(988, x - 6)).toFixed(1));
  };
  less.onclick = () => {
    input.stepDown();
    update();
  };
  more.onclick = () => {
    input.stepUp();
    update();
  };
  input.oninput = update;
  update();

  const note = element(
    'p',
    'daily-note',
    tune ? 'Land within 7% of the target.' : round.tolerance ? `Within ±${round.tolerance} ${unit} counts.` : 'Find the exact number.',
  );
  const controls = element('div', 'daily-slider');
  controls.append(input);
  const state: TuneState = { shots: [], launched: 0 };
  let tuneView: ReturnType<typeof mountStage> | undefined;
  if (tune) {
    try {
      const kit = await loadKit();
      const canvas = element('canvas', 'daily-tune');
      canvas.setAttribute('aria-label', round.prompt);
      host.append(canvas);
      tuneView = mountStage(canvas, TUNE_SIZE.width, TUNE_SIZE.height, tuneScene(kit, round, state), false);
      views.push(tuneView);
    } catch {
      // The text gives the same reference and target if the demo scripts cannot load.
    }
  }
  const last = element('p', 'daily-note');
  last.setAttribute('role', 'status');
  host.append(adjust, rulerWrap, controls, note, submit, last);

  submit.onclick = () => {
    const guess = input.valueAsNumber;
    previous = guess;
    const actual = tune ? tuneDistance(round, guess) : guess;
    const target = tune ? round.target : round.answer;
    const tolerance = tune ? target * 0.07 : round.tolerance;
    const correct = Math.abs(actual - target) <= tolerance + 1e-9;
    const span = tune ? target : Math.max(target - min, max - target, 1);
    const near = 1 - Math.abs(actual - target) / span;
    const detail = tune
      ? `${guess} px/s reached ${Math.round(actual)} px. Target ${target} px.`
      : `You chose ${guess} ${unit}. Target ${target} ${unit}.`;

    const finish = () => {
      last.textContent = '';
      if (!answer(correct, detail, near)) {
        // Mark the missed attempt directly on the visual ruler so retry is spatial.
        if (!tune) {
          const mx = scaleX(guess, min, max);
          const missPin = svgNode('rect', { x: Math.max(0, Math.min(992, mx - 4)).toFixed(1), y: 6, width: 8, height: 16, rx: 4 }, 'daily-ruler-miss');
          rulerSvg.append(missPin);
        }
        last.textContent = `${guess} ${unit}${tune ? ' reached ' + Math.round(actual) + ' px' : ''} · Try ${actual < target ? 'higher ↑' : 'lower ↓'}`;
        less.disabled = more.disabled = input.disabled = false;
        submit.disabled = true;
        input.focus({ preventScroll: true });
      } else {
        // Reveal the tolerance band and target pin right on the ruler.
        const lo = tune ? 0 : min;
        const hi = tune ? Math.max(target * 1.35, actual * 1.15, round.referenceDistance * 1.2) : max;
        rulerLivePin.remove();
        rulerFill.remove();
        const zx1 = scaleX(target - tolerance, lo, hi);
        const zx2 = scaleX(target + tolerance, lo, hi);
        const zoneW = Math.max(16, zx2 - zx1);
        const zone = svgNode('rect', { x: Math.max(0, Math.min(1000 - zoneW, zx1)).toFixed(1), y: 8, width: zoneW.toFixed(1), height: 12, rx: 6 }, 'daily-ruler-zone');
        const tx = scaleX(target, lo, hi);
        const targetPin = svgNode('rect', { x: Math.max(0, Math.min(994, tx - 3)).toFixed(1), y: 3, width: 6, height: 22, rx: 3 }, 'daily-ruler-target');
        const gx = scaleX(actual, lo, hi);
        const guessPin = svgNode('rect', { x: Math.max(0, Math.min(986, gx - 7)).toFixed(1), y: 5, width: 14, height: 18, rx: 7 }, 'daily-ruler-guess');
        guessPin.dataset.hit = String(correct);
        rulerSvg.append(zone, targetPin, guessPin);
        const unitLabel = tune ? 'px' : unit;
        const legend = element('div', 'daily-row daily-note');
        legend.append(
          element('span', '', `Your ${tune ? 'landing' : 'guess'}: ${tune ? Math.round(actual) : guess} ${unitLabel}`),
          element('span', '', `Target: ${target} ${unitLabel}${tolerance ? ` (±${Number(tolerance.toFixed(2))})` : ''}`),
        );
        rulerWrap.append(legend);
      }
    };

    if (tune && tuneView) {
      state.shots.push(guess);
      const duration = tuneSeconds(round, guess);
      less.disabled = more.disabled = submit.disabled = input.disabled = true;
      tuneView.play(true, 0);
      setTimeout(() => {
        tuneView!.play(false, duration);
        finish();
      }, duration * 1000);
    } else finish();
  };
  input.onkeydown = (event) => {
    if (event.key === 'Enter') submit.click();
  };
}

export function mountControls(body: HTMLElement, round: Round, answer: Answer, views: Stoppable[]) {
  switch (round.kind) {
    case 'look':
      return compare(body, round, answer, views);
    case 'order':
      return timeline(body, round, answer, views);
    case 'estimate':
    case 'tune':
      return slider(body, round, answer, views);
    case 'quiz':
    case 'bug': {
      const host = withLiveDemo(body, round, views);
      return choices(host, round, answer);
    }
  }
}

/** Renders a completed round in read-only review mode with live visuals and the correct answer highlighted. */
export async function mountReview(body: HTMLElement, round: Round, views: Stoppable[]) {
  if (round.kind === 'look') {
    const animated = round.scene !== 'filtering' && round.scene !== 'dithering';
    const list = element('div', 'daily-pair');
    const correct = round.shown.indexOf(round.variants[0]);
    body.setAttribute('data-captions', '');
    const cards = round.shown.map((text, i) => {
      const key = 'AB'[i];
      const card = element('div', 'daily-scene daily-review-scene');
      if (i === correct) card.dataset.right = '';
      const canvas = element('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      const description = descriptions[text] ?? (round.scene === 'ledge' ? 'The runner falls into the gap.' : 'The runner stays on the ground.');
      card.append(
        canvas,
        element('span', '', i === correct ? `Scene ${key} · Match` : `Scene ${key}`),
        element('span', 'daily-caption', description),
      );
      if (i === correct) card.append(element('span', 'daily-mark', '✓'));
      list.append(card);
      return card;
    });
    body.append(list);
    try {
      const kit = await loadKit();
      if (!list.isConnected) return;
      let playing = animated;
      const localViews: ReturnType<typeof mountStage>[] = [];
      for (const [i, card] of cards.entries()) {
        const draw = lookScene(kit, round.scene, round.shown[i]);
        const view = mountStage(card.querySelector('canvas')!, LOOK_SIZE.width, LOOK_SIZE.height, draw, playing);
        localViews.push(view);
        views.push(view);
      }
      if (animated) {
        const controls = element('div', 'daily-actions daily-playback');
        const play = button('Ⅱ Pause', 'daily-text');
        const freeze = button('Key frame', 'daily-text');
        play.onclick = () => {
          playing = !playing;
          for (const view of localViews) view.play(playing);
          play.textContent = playing ? 'Ⅱ Pause' : '▶ Play both';
        };
        freeze.onclick = () => {
          playing = false;
          for (const view of localViews) view.play(false, keyFrame[round.scene]);
          play.textContent = '▶ Play both';
        };
        controls.append(play, freeze);
        body.append(controls);
      }
    } catch {
      body.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
    }
    return;
  }

  if (round.kind === 'order') {
    const host = withLiveDemo(body, round, views);
    const list = element('ol', 'daily-sort daily-pipeline');
    round.items.forEach((item, i) => {
      const row = element('li');
      row.dataset.right = '';
      row.append(element('span', 'daily-key', String(i + 1)), element('span', 'daily-pipe-label', item));
      list.append(row);
    });
    host.append(element('p', 'daily-note', 'Correct pipeline order'), list);
    return;
  }

  if (round.kind === 'quiz' || round.kind === 'bug') {
    const host = withLiveDemo(body, round, views);
    const code = round.kind === 'bug';
    const items = code ? round.lines : round.shown;
    const correct = code ? round.answer : items.indexOf(round.answers[0]);
    const list = element('div', code ? 'daily-code' : 'daily-options');
    items.forEach((text, i) => {
      const row = element('div', code ? 'daily-code-line daily-review-row' : 'daily-option daily-review-row');
      if (i === correct) row.dataset.right = '';
      const marker = element('span', code ? 'daily-line-num' : 'daily-key', code ? String(i + 1) : 'ABC'[i]);
      row.append(marker, element(code ? 'code' : 'span', '', text));
      if (i === correct) row.append(element('span', 'daily-mark', '✓'));
      list.append(row);
    });
    if (code) {
      const frame = element('div', 'daily-code-frame');
      const bar = element('div', 'daily-code-bar');
      bar.append(element('span', '', `Faulty line: line ${correct + 1}`), element('span', '', 'Review'));
      frame.append(bar, list);
      host.append(frame);
    } else {
      host.append(list);
    }
    return;
  }

  if (round.kind === 'estimate') {
    const host = withLiveDemo(body, round, views);
    const { answer: target, unit, max, tolerance } = round;
    const rulerWrap = element('div', 'daily-gauge');
    const rulerSvg = createRulerSvg();
    const zx1 = scaleX(target - tolerance, 0, max);
    const zx2 = scaleX(target + tolerance, 0, max);
    const zoneW = Math.max(16, zx2 - zx1);
    const zone = svgNode('rect', { x: Math.max(0, Math.min(1000 - zoneW, zx1)).toFixed(1), y: 8, width: zoneW.toFixed(1), height: 12, rx: 6 }, 'daily-ruler-zone');
    const tx = scaleX(target, 0, max);
    const targetPin = svgNode('rect', { x: Math.max(0, Math.min(994, tx - 3)).toFixed(1), y: 3, width: 6, height: 22, rx: 3 }, 'daily-ruler-target');
    rulerSvg.append(zone, targetPin);
    const ticks = element('div', 'daily-ruler-ticks');
    ticks.append(element('span', '', '0'), element('span', '', `${max} ${unit}`));
    const readout = element('p', 'daily-value', `${target} ${unit}`);
    const note = element('p', 'daily-note', tolerance ? `Accepted window: ±${tolerance} ${unit}` : 'Exact target');
    rulerWrap.append(readout, rulerSvg, ticks, note);
    host.append(rulerWrap);
    return;
  }

  if (round.kind === 'tune') {
    const idealSpeed = Math.round((round.reference * Math.sqrt(round.target / round.referenceDistance)) / 5) * 5;
    const state: TuneState = { shots: [idealSpeed], launched: 0 };
    try {
      const kit = await loadKit();
      const canvas = element('canvas', 'daily-tune');
      canvas.setAttribute('aria-label', round.prompt);
      body.append(canvas);
      const duration = tuneSeconds(round, idealSpeed);
      const view = mountStage(canvas, TUNE_SIZE.width, TUNE_SIZE.height, tuneScene(kit, round, state), false);
      views.push(view);
      view.play(false, duration);
      const replay = button(`▶ Replay winning ${round.verb.toLowerCase()} (${idealSpeed} px/s)`, 'daily-secondary');
      replay.onclick = () => {
        view.play(true, 0);
        setTimeout(() => view.play(false, duration), duration * 1000);
      };
      body.append(replay);
    } catch {
      body.append(element('p', 'daily-value', `Target speed: ${idealSpeed} px/s → ${round.target} px`));
    }
  }
}
