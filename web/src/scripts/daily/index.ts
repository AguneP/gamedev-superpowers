import {
  type Grade,
  type PoolQuestion,
  type Round,
  buildPuzzle,
  checkEstimate,
  checkTune,
  dayNumber,
  formatNumber,
  gradeSolved,
  tuneDistance,
  tuneSeconds,
  untilTomorrow,
} from './puzzle';
import { LOOK_SIZE, TUNE_SIZE, type TuneState, loadKit, lookScene, mountStage, tuneScene } from './scenes';

const STORAGE = 'gfg.daily';
const SQUARES = ['🟥', '🟨', '🟩'];
const COUNTS = ['No', 'One', 'Two', 'Three'];
const LETTERS = ['A', 'B', 'C'];

interface DayRecord {
  grades: Grade[];
}

interface Saved {
  days: { [day: number]: DayRecord };
}

function load(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) ?? '') as Saved;
    if (saved && typeof saved.days === 'object') return saved;
  } catch {
    // Nothing saved yet, or saved by an older page.
  }
  return { days: {} };
}

const save = (saved: Saved) => localStorage.setItem(STORAGE, JSON.stringify(saved));

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function button(text: string, className = 'daily-action') {
  const node = element('button', className, text);
  node.type = 'button';
  return node;
}

function streaks(saved: Saved, today: number) {
  const done = (day: number) => saved.days[day]?.grades.length === 5;
  const played = Object.keys(saved.days).filter((day) => done(Number(day))).length;
  let current = 0;
  for (let day = done(today) ? today : today - 1; done(day); day -= 1) current += 1;
  let best = 0;
  let run = 0;
  for (let day = 1; day <= today; day += 1) {
    run = done(day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return { played, current, best };
}

export async function mountDaily(root: HTMLElement) {
  const day = dayNumber();
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const track = root.querySelector<HTMLOListElement>('[data-track]')!;
  root.querySelectorAll('[data-number]').forEach((node) => (node.textContent = `#${day}`));

  const pool = (await (await fetch(root.dataset.pool!)).json()) as PoolQuestion[];
  const rounds = buildPuzzle(day, pool);
  const saved = load();
  const today = (saved.days[day] ??= { grades: [] });
  let record = today;
  let stopScenes: (() => void)[] = [];

  const lessonLink = (round: Round) => {
    if (!round.lesson) return null;
    const link = element('a', 'daily-lesson', `Lesson: ${round.lesson.name}`);
    link.href = `${root.dataset.lessonUrl}${round.lesson.slug}/`;
    return link;
  };

  const drawTrack = (current: number) => {
    track.replaceChildren(
      ...rounds.map((round, index) => {
        const item = element('li', undefined, round.title);
        const grade = record.grades[index];
        if (grade != null) item.dataset.grade = String(grade);
        if (index === current) item.setAttribute('aria-current', 'step');
        return item;
      }),
    );
  };

  const clearScenes = () => {
    stopScenes.forEach((stop) => stop());
    stopScenes = [];
  };

  const finishRound = (index: number, grade: Grade, card: HTMLElement, verdict: string, detail?: string) => {
    record.grades[index] = grade;
    if (record === today) save(saved);
    drawTrack(index);
    const result = element('div', 'daily-result');
    result.dataset.grade = String(grade);
    result.append(element('p', 'daily-verdict', `${SQUARES[grade]} ${verdict}`));
    if (detail) result.append(element('p', 'daily-detail', detail));
    result.append(element('p', 'daily-explain', rounds[index].explain));
    const link = lessonLink(rounds[index]);
    if (link) result.append(link);
    const next = button(index === rounds.length - 1 ? 'See your score' : 'Next round');
    next.addEventListener('click', () => (index === rounds.length - 1 ? showSummary() : showRound(index + 1)));
    result.append(next);
    card.append(result);
    card.querySelectorAll<HTMLButtonElement | HTMLInputElement>('.daily-round button, .daily-round input').forEach((control) => {
      if (!result.contains(control)) control.disabled = true;
    });
    next.focus({ preventScroll: true });
    result.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const showRound = async (index: number) => {
    clearScenes();
    const round = rounds[index];
    drawTrack(index);
    const card = element('article', 'daily-round');
    card.append(element('p', 'daily-step', `Round ${index + 1} of ${rounds.length} · ${round.title}`));
    card.append(element('h2', 'daily-prompt', round.prompt));
    stage.replaceChildren(card);
    if (stage.getBoundingClientRect().top < 0) track.scrollIntoView({ block: 'start', behavior: 'smooth' });
    if (round.brief) card.append(element('p', 'daily-brief', round.brief));
    const body = element('div', 'daily-body');
    const feedback = element('p', 'daily-feedback', `${COUNTS[round.tries]} tries. Solving it on the last one scores ${SQUARES[1]}.`);
    feedback.setAttribute('role', 'status');
    card.append(body, feedback);

    let hint: HTMLDetailsElement | undefined;
    if (round.hint || round.kind === 'quiz') {
      hint = element('details', 'daily-tip');
      hint.append(element('summary', undefined, round.hint ? 'Show a hint' : 'Not sure? Read the lesson first'));
      if (round.hint) hint.append(element('p', undefined, round.hint));
      const link = round.kind === 'quiz' && lessonLink(round);
      if (link) {
        link.target = '_blank';
        hint.append(link);
      }
      card.append(hint);
    }

    let attempt = 0;
    const answer = ({ solved, close = false, miss, detail }: { solved: boolean; close?: boolean; miss: string; detail?: string }) => {
      attempt += 1;
      if (solved || attempt === round.tries) {
        feedback.remove();
        hint?.remove();
        const grade = solved ? gradeSolved(attempt, round.tries) : close ? 1 : 0;
        const verdict = solved ? (attempt === 1 ? 'First try' : `Solved on try ${attempt}`) : close ? 'Close' : 'Not this time';
        finishRound(index, grade, card, verdict, detail);
        return true;
      }
      const left = round.tries - attempt;
      feedback.dataset.miss = '';
      feedback.textContent = `${miss} ${COUNTS[left]} ${left === 1 ? 'try' : 'tries'} left.`;
      if (hint) hint.open = true;
      return false;
    };

    if (round.kind === 'look') {
      const U = await loadKit();
      const grid = element('div', 'daily-looks');
      const cropped = matchMedia('(max-width: 40rem)').matches ? LOOK_SIZE.skyline : 0;
      round.variants.forEach((variant, choice) => {
        const option = button('', 'daily-look');
        const canvas = element('canvas');
        option.append(canvas, element('span', undefined, LETTERS[choice]));
        option.setAttribute('aria-label', `Option ${LETTERS[choice]}`);
        option.addEventListener('click', () => {
          option.dataset.picked = '';
          option.disabled = true;
          const done = answer({ solved: choice === round.answer, miss: `It is not ${LETTERS[choice]}.`, detail: `The answer is ${LETTERS[round.answer]}.` });
          if (!done) return;
          grid.children[round.answer].setAttribute('data-correct', '');
          grid.querySelectorAll('span').forEach((name, position) => (name.textContent = `${LETTERS[position]} · ${round.names[position]}`));
        });
        grid.append(option);
        const draw = lookScene(U, round.scene, variant);
        const view = mountStage(canvas, LOOK_SIZE.width, LOOK_SIZE.height - cropped, (context, time) => {
          context.translate(0, -cropped);
          draw(context, time);
        });
        stopScenes.push(view.stop);
      });
      body.append(grid);
    }

    if (round.kind === 'estimate') {
      const form = element('form', 'daily-estimate');
      const input = element('input');
      Object.assign(input, { type: 'number', step: 'any', min: '0', required: true, inputMode: 'decimal', placeholder: 'Your guess' });
      input.setAttribute('aria-label', `Your guess in ${round.unit}`);
      const submit = button('Lock in');
      submit.type = 'submit';
      form.append(input, element('span', 'daily-unit', round.unit), submit);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const guess = Number(input.value);
        const shown = round.exact ? String(round.answer) : formatNumber(round.answer);
        const { solved, close } = checkEstimate(round, guess);
        const low = guess < round.answer;
        const size = close ? 'a little ' : guess > round.answer * 3 || guess < round.answer / 3 ? 'far ' : '';
        const item = element('li', undefined, `${formatNumber(guess)} ${round.unit}`);
        item.append(element('span', undefined, solved ? 'Right' : low ? '↑ Go higher' : '↓ Go lower'));
        guesses.append(item);
        const done = answer({
          solved,
          close,
          miss: `${formatNumber(guess)} is ${size}too ${low ? 'low' : 'high'}.`,
          detail: `You said ${formatNumber(guess)}. The answer is ${shown} ${round.unit}.`,
        });
        if (done) return;
        input.value = '';
        input.focus({ preventScroll: true });
      });
      const guesses = element('ol', 'daily-guesses');
      body.append(form, guesses);
      input.focus({ preventScroll: true });
    }

    if (round.kind === 'quiz') {
      const list = element('div', 'daily-options');
      round.options.forEach((text, choice) => {
        const option = button(text, 'daily-option');
        option.addEventListener('click', () => {
          option.dataset.picked = '';
          option.disabled = true;
          if (answer({ solved: choice === round.answer, miss: 'Not that one.' })) list.children[round.answer].setAttribute('data-correct', '');
        });
        list.append(option);
      });
      body.append(list);
    }

    if (round.kind === 'order') {
      const slots: (string | null)[] = round.items.map(() => null);
      const locked = new Set<number>();
      const pool = element('div', 'daily-options');
      const chosen = element('ol', 'daily-chosen');
      const lock = button('Lock in');
      const redraw = () => {
        pool.replaceChildren(
          ...round.shown.map((text) => {
            const option = button(text, 'daily-option');
            option.disabled = slots.includes(text);
            option.addEventListener('click', () => {
              slots[slots.indexOf(null)] = text;
              redraw();
            });
            return option;
          }),
        );
        chosen.replaceChildren(
          ...slots.map((text, position) => {
            const item = element('li');
            if (!text) {
              item.append(element('span', 'daily-slot'));
              return item;
            }
            const undo = button(text, 'daily-option');
            undo.setAttribute('aria-label', `Remove ${text}`);
            undo.disabled = locked.has(position);
            if (undo.disabled) item.dataset.place = 'right';
            undo.addEventListener('click', () => {
              slots[position] = null;
              redraw();
            });
            item.append(undo);
            return item;
          }),
        );
        lock.disabled = slots.includes(null);
      };
      lock.addEventListener('click', () => {
        slots.forEach((text, position) => {
          if (text === round.items[position]) locked.add(position);
          chosen.querySelectorAll('li')[position].dataset.place = locked.has(position) ? 'right' : 'wrong';
        });
        const done = answer({
          solved: locked.size === slots.length,
          close: locked.size >= 2,
          miss: `${locked.size} of ${slots.length} in the right place.`,
          detail: `Right order: ${round.items.join(' → ')}.`,
        });
        if (done) return;
        slots.forEach((_, position) => {
          if (!locked.has(position)) slots[position] = null;
        });
        redraw();
      });
      redraw();
      body.append(element('p', 'daily-hint', 'Tap the items from first to last. Tap a placed one to take it back.'), pool, chosen, lock);
    }

    if (round.kind === 'tune') {
      const U = await loadKit();
      const state: TuneState = { shots: [], launched: 0 };
      const canvas = element('canvas', 'daily-tune-view');
      const draw = tuneScene(U, round, state);
      let clock = 0;
      const view = mountStage(canvas, TUNE_SIZE.width, TUNE_SIZE.height, (context, time) => {
        clock = time;
        draw(context, time);
      });
      stopScenes.push(view.stop);
      const controls = element('div', 'daily-tune');
      const slider = element('input');
      Object.assign(slider, { type: 'range', min: '100', max: String(round.fastest), step: '5', value: String(round.reference) });
      slider.setAttribute('aria-label', 'Speed in pixels per second');
      const output = element('output', 'daily-speed', `${round.reference} px/s`);
      slider.addEventListener('input', () => (output.textContent = `${slider.value} px/s`));
      const launch = button('Launch');
      launch.addEventListener('click', () => {
        const speed = Number(slider.value);
        state.shots.push(speed);
        state.launched = clock;
        slider.disabled = launch.disabled = true;
        setTimeout(() => {
          const distance = Math.round(tuneDistance(round, speed));
          const done = answer({
            ...checkTune(round, speed),
            miss: `${speed} px/s gives ${distance} px, ${Math.abs(distance - round.target)} px too ${distance < round.target ? 'little' : 'much'}.`,
            detail: `${round.noun}: ${distance} px. The target was ${round.target} px.`,
          });
          if (!done) slider.disabled = launch.disabled = false;
        }, tuneSeconds(round, speed) * 1000);
      });
      controls.append(slider, output, launch);
      body.append(canvas, controls);
    }
  };

  const showSummary = () => {
    clearScenes();
    drawTrack(-1);
    const grades = record.grades;
    const score = grades.reduce<number>((sum, grade) => sum + grade, 0);
    const squares = grades.map((grade) => SQUARES[grade]).join('');
    const share = `GameDev Daily #${day} · ${score}/10\n${squares}\n${new URL(location.pathname, location.origin)}`;
    const { played, current, best } = streaks(saved, day);

    const card = element('article', 'daily-round daily-summary');
    card.append(element('p', 'daily-step', record === today ? `Day #${day} is done` : 'Practice run'));
    card.append(element('h2', 'daily-score', `${score}/10`));
    card.append(element('p', 'daily-squares', squares));
    const shareButton = button('Share your result');
    const status = element('p', 'daily-status');
    status.setAttribute('role', 'status');
    shareButton.addEventListener('click', async () => {
      try {
        if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: share });
        else {
          await navigator.clipboard.writeText(share);
          status.textContent = 'Copied. Paste it anywhere.';
        }
      } catch {
        status.textContent = share;
      }
    });
    if (record === today) card.append(shareButton, status);
    else card.append(element('p', 'daily-hint', 'Only your first score of the day counts.'));

    const stats = element('dl', 'daily-stats');
    for (const [name, value] of [['Played', played], ['Streak', current], ['Best streak', best]] as const) {
      const item = element('div');
      item.append(element('dt', undefined, name), element('dd', undefined, String(value)));
      stats.append(item);
    }
    card.append(stats);

    const next = element('p', 'daily-next');
    const tick = () => {
      const left = untilTomorrow();
      if (left < 1000) return location.reload();
      const parts = [left / 3_600_000, (left / 60_000) % 60, (left / 1000) % 60].map((part) => String(Math.floor(part)).padStart(2, '0'));
      next.textContent = `Next puzzle in ${parts.join(':')}`;
    };
    tick();
    const timer = setInterval(() => (next.isConnected ? tick() : clearInterval(timer)), 1000);
    card.append(next);

    const recap = element('ul', 'daily-recap');
    rounds.forEach((round, index) => {
      const item = element('li', undefined, `${SQUARES[grades[index]]} ${round.title}`);
      const link = lessonLink(round);
      if (link) item.append(link);
      recap.append(item);
    });
    const again = button('Play it again for practice', 'daily-again');
    again.addEventListener('click', () => {
      record = { grades: [] };
      showRound(0);
    });
    card.append(recap, again);
    stage.replaceChildren(card);
  };

  if (record.grades.length >= rounds.length) showSummary();
  else showRound(record.grades.length);
}
