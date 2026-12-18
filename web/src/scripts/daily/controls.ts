import { type LookScene, type Round, tuneDistance, tuneSeconds } from './puzzle';
import { LOOK_SIZE, TUNE_SIZE, type TuneState, keyFrame, loadKit, lookScene, mountStage, tuneScene } from './scenes';
import { button, element } from './ui';

/** Reports a try. `near` (0 to 1) says how close a wrong try came; a final miss earns points for it. */
export type Answer = (correct: boolean, detail?: string, near?: number) => boolean;
type View = ReturnType<typeof mountStage>;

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
};

function choices(body: HTMLElement, round: Extract<Round, { kind: 'look' | 'quiz' | 'bug' }>, answer: Answer) {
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
    bar.append(element('span', '', 'Select the faulty line'), element('span', '', 'Keys 1–' + items.length));
    frame.append(bar, list);
    body.append(frame);
  } else {
    body.append(list);
  }
  return options;
}

async function compare(body: HTMLElement, round: Extract<Round, { kind: 'look' }>, answer: Answer, views: View[]) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animated = round.scene !== 'filtering';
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
  options.forEach((option) => option.disabled = true);
  try {
    const kit = await loadKit();
    if (!controls.isConnected) return;
    let playing = animated;
    for (const [i, option] of options.entries()) {
      const draw = lookScene(kit, round.scene, round.shown[i]);
      const view = mountStage(option.querySelector('canvas')!, LOOK_SIZE.width, LOOK_SIZE.height, draw, playing);
      views.push(view);
    }
    if (!animated) return;
    const play = button(playing ? 'Ⅱ Pause' : '▶ Play both', 'daily-text');
    // Start both simulations at the input so the player can repeat the same test.
    const actions: Partial<Record<LookScene, [string, number]>> = {
      hitstop: ['Strike', 0.52], ledge: ['Jump late', 0.77], landing: ['Jump early', 0.73],
      bounce: ['Drop', 0], easing: ['Open gates', 0],
    };
    const [action, time] = actions[round.scene] ?? ['↻ Replay', 0];
    const replay = button(action, 'daily-secondary');
    const freeze = button('Key frame', 'daily-text');
    const run = (start: boolean, position?: number) => {
      playing = start;
      for (const view of views) view.play(playing, position);
      play.textContent = playing ? 'Ⅱ Pause' : '▶ Play both';
    };
    play.onclick = () => run(!playing);
    replay.onclick = () => run(true, time);
    freeze.onclick = () => run(false, keyFrame[round.scene]);
    controls.prepend(replay, play, freeze);
    for (const option of options) {
      option.addEventListener('click', () => {
        run(false, keyFrame[round.scene]);
        captions(true);
      }, { capture: true });
    }
  } catch {
    captions(true);
    body.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
    controls.remove();
  } finally {
    options.forEach((option) => option.disabled = false);
  }
}

function timeline(body: HTMLElement, round: Extract<Round, { kind: 'order' }>, answer: Answer) {
  const list = element('ol', 'daily-sort');
  const check = button('Check order');
  const status = element('p', 'daily-note', 'Drag the handles or use the arrows. First event goes at the top.');
  status.setAttribute('role', 'status');
  const order = [...round.shown];
  let dragging: number | null = null;
  function move(from: number, to: number, focus?: 'up' | 'down') {
    if (to < 0 || to >= order.length || from === to) return;
    const [name] = order.splice(from, 1);
    order.splice(to, 0, name);
    check.disabled = false;
    status.textContent = `${name} moved to position ${to + 1} of ${order.length}.`;
    render();
    if (focus) {
      const buttons = list.children[to].querySelectorAll('button');
      const target = buttons[focus === 'up' ? 0 : 1];
      (target.disabled ? list.children[to].querySelector<HTMLButtonElement>('button:enabled') : target)?.focus();
    }
  }
  function render() {
    list.replaceChildren(...order.map((name, i) => {
      const row = element('li');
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
      grip.onpointercancel = () => { dragging = null; render(); };
      row.append(grip, element('span', '', name));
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
    }));
  }
  check.onclick = () => {
    const count = order.filter((item, i) => round.items[i] === item).length;
    if (answer(count === order.length, undefined, count / order.length)) {
      status.textContent = count === order.length ? 'Your order is correct.' : 'Correct order';
      list.replaceChildren(...round.items.map((item, i) => {
        const row = element('li');
        row.append(element('span', 'daily-key', String(i + 1)), element('span', '', item));
        return row;
      }));
    } else {
      status.textContent = `${count} of ${order.length} in the right spot. Try rearranging the list.`;
      check.disabled = true;
      list.querySelector<HTMLButtonElement>('button:enabled')?.focus();
    }
  };
  render();
  body.append(status, list, check);
}

async function slider(body: HTMLElement, round: Extract<Round, { kind: 'tune' | 'estimate' }>, answer: Answer, views: View[]) {
  const tune = round.kind === 'tune';
  const unit = tune ? 'px/s' : round.unit;
  const max = tune ? round.fastest : round.max;
  const input = element('input');
  Object.assign(input, { type: 'range', min: tune ? 100 : 0, max, step: tune ? 5 : round.step, value: tune ? round.reference : max / 2 });
  input.setAttribute('aria-label', 'Your estimate in ' + unit);
  const output = element('output', 'daily-value');
  const submit = button(tune ? round.verb : 'Lock in');
  // Some ranges have more steps than a phone has pixels across the slider.
  const adjust = element('div', 'daily-adjust');
  const less = button('−', 'daily-secondary');
  const more = button('+', 'daily-secondary');
  less.setAttribute('aria-label', `Decrease by ${input.step} ${unit}`);
  more.setAttribute('aria-label', `Increase by ${input.step} ${unit}`);
  adjust.append(less, output, more);
  let previous: number | undefined;
  const update = () => {
    output.value = `${input.value} ${unit}`;
    input.setAttribute('aria-valuetext', output.value);
    submit.disabled = previous === input.valueAsNumber;
  };
  less.onclick = () => { input.stepDown(); update(); };
  more.onclick = () => { input.stepUp(); update(); };
  input.oninput = update;
  update();
  const note = element('p', 'daily-note', tune ? 'Land within 7% of the target.' :
    round.tolerance ? `Within ±${round.tolerance} ${unit} counts.` : 'Find the exact number.');
  const limits = element('div', 'daily-row daily-note');
  limits.append(element('span', '', input.min), element('span', '', input.max + ' ' + unit));
  const controls = element('div', 'daily-slider');
  controls.append(input, limits);
  const state: TuneState = { shots: [], launched: 0 };
  if (tune) {
    try {
      const kit = await loadKit();
      const canvas = element('canvas', 'daily-tune');
      canvas.setAttribute('aria-label', round.prompt);
      body.append(canvas);
      views.push(mountStage(canvas, TUNE_SIZE.width, TUNE_SIZE.height, tuneScene(kit, round, state), false));
    } catch {
      // The text gives the same reference and target if the demo scripts cannot load.
    }
  }
  const last = element('p', 'daily-note');
  last.setAttribute('role', 'status');
  body.append(adjust, controls, note, submit, last);
  submit.onclick = () => {
    const guess = input.valueAsNumber;
    previous = guess;
    const actual = tune ? tuneDistance(round, guess) : guess;
    const target = tune ? round.target : round.answer;
    const tolerance = tune ? target * 0.07 : round.tolerance;
    const correct = Math.abs(actual - target) <= tolerance + 1e-9;
    const span = tune ? target : Math.max(target - Number(input.min), max - target, 1);
    const near = 1 - Math.abs(actual - target) / span;
    const detail = tune ? `${guess} px/s reached ${Math.round(actual)} px. Target ${target} px.` :
      `You chose ${guess} ${unit}. Target ${target} ${unit}.`;
    const finish = () => {
      last.textContent = '';
      if (!answer(correct, detail, near)) {
        last.textContent = `${guess} ${unit}${tune ? ' reached ' + Math.round(actual) + ' px' : ''} · Try ${actual < target ? 'higher ↑' : 'lower ↓'}`;
        less.disabled = more.disabled = input.disabled = false;
        submit.disabled = true;
        input.focus({ preventScroll: true });
      } else {
        // Show a clean visual accuracy scale comparing your guess against the target & tolerance band.
        const minVal = tune ? 0 : Number(input.min);
        const maxVal = tune ? Math.max(target * 1.4, actual * 1.15, round.referenceDistance * 1.2) : max;
        const pct = (v: number) => `${Math.max(0, Math.min(100, ((v - minVal) / Math.max(maxVal - minVal, 1e-6)) * 100)).toFixed(2)}%`;
        const zoneStart = pct(target - tolerance);
        const zoneWidth = `${Math.max(1.5, ((Math.min(maxVal, target + tolerance) - Math.max(minVal, target - tolerance)) / Math.max(maxVal - minVal, 1e-6)) * 100).toFixed(2)}%`;
        const gauge = element('div', 'daily-gauge');
        const track = element('div', 'daily-gauge-track');
        const zone = element('span', 'daily-gauge-zone');
        zone.style.left = zoneStart;
        zone.style.width = zoneWidth;
        const targetPin = element('span', 'daily-gauge-target');
        targetPin.style.left = pct(target);
        const guessPin = element('span', 'daily-gauge-guess');
        guessPin.style.left = pct(actual);
        guessPin.dataset.hit = String(correct);
        track.append(zone, targetPin, guessPin);
        const legend = element('div', 'daily-row daily-note');
        const unitLabel = tune ? 'px' : unit;
        legend.append(
          element('span', '', `Your ${tune ? 'landing' : 'guess'}: ${tune ? Math.round(actual) : guess} ${unitLabel}`),
          element('span', '', `Target: ${target} ${unitLabel}${tolerance ? ` (±${Number(tolerance.toFixed(2))})` : ''}`),
        );
        gauge.append(track, legend);
        body.append(gauge);
      }
    };
    if (tune && views.length) {
      state.shots.push(guess);
      const duration = tuneSeconds(round, guess);
      less.disabled = more.disabled = submit.disabled = input.disabled = true;
      views[0].play(true, 0);
      setTimeout(() => {
        views[0].play(false, duration);
        finish();
      }, duration * 1000);
    } else finish();
  };
  input.onkeydown = (event) => { if (event.key === 'Enter') submit.click(); };
}

export function mountControls(body: HTMLElement, round: Round, answer: Answer, views: View[]) {
  switch (round.kind) {
    case 'look': return compare(body, round, answer, views);
    case 'order': return timeline(body, round, answer);
    case 'estimate':
    case 'tune': return slider(body, round, answer, views);
    default: choices(body, round, answer);
  }
}
