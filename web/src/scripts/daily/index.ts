import {
  type Grade,
  type PoolQuestion,
  type Round,
  buildPuzzle,
  dayNumber,
  formatNumber,
  gradeEstimate,
  gradeOrder,
  gradeTune,
  tuneDistance,
  untilTomorrow,
} from './puzzle';
import { LOOK_SIZE, TUNE_SIZE, loadKit, lookScene, mountStage, tuneScene } from './scenes';

const STORAGE = 'gfg.daily';
const SQUARES = ['🟥', '🟨', '🟩'];
const VERDICTS = ['Not this time', 'Close', 'Spot on'];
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
  const record = (saved.days[day] ??= { grades: [] });
  let stopScenes: (() => void)[] = [];

  const lessonLink = (round: Round) => {
    if (!round.lesson) return null;
    const link = element('a', 'daily-lesson', `Lesson: ${round.lesson.name}`);
    link.href = root.dataset.lessonUrl + round.lesson.slug;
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

  const finishRound = (index: number, grade: Grade, card: HTMLElement, detail?: string) => {
    record.grades[index] = grade;
    save(saved);
    drawTrack(index);
    const result = element('div', 'daily-result');
    result.dataset.grade = String(grade);
    result.append(element('p', 'daily-verdict', `${SQUARES[grade]} ${VERDICTS[grade]}`));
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
    const body = element('div', 'daily-body');
    card.append(body);

    if (round.kind === 'look') {
      const U = await loadKit();
      const grid = element('div', 'daily-looks');
      round.variants.forEach((variant, choice) => {
        const option = button('', 'daily-look');
        const canvas = element('canvas');
        option.append(canvas, element('span', undefined, LETTERS[choice]));
        option.setAttribute('aria-label', `Option ${LETTERS[choice]}`);
        option.addEventListener('click', () => {
          option.dataset.picked = '';
          grid.children[round.answer].setAttribute('data-correct', '');
          finishRound(index, choice === round.answer ? 2 : 0, card, `The answer was ${LETTERS[round.answer]}.`);
        });
        grid.append(option);
        stopScenes.push(mountStage(canvas, LOOK_SIZE.width, LOOK_SIZE.height, lookScene(U, round.scene, variant)).stop);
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
        finishRound(index, gradeEstimate(round, guess), card, `You said ${formatNumber(guess)}. The answer is ${shown} ${round.unit}.`);
      });
      body.append(form);
      input.focus({ preventScroll: true });
    }

    if (round.kind === 'quiz') {
      const list = element('div', 'daily-options');
      round.options.forEach((text, choice) => {
        const option = button(text, 'daily-option');
        option.addEventListener('click', () => {
          option.dataset.picked = '';
          list.children[round.answer].setAttribute('data-correct', '');
          finishRound(index, choice === round.answer ? 2 : 0, card);
        });
        list.append(option);
      });
      body.append(list);
    }

    if (round.kind === 'order') {
      const picked: string[] = [];
      const pool = element('div', 'daily-options');
      const chosen = element('ol', 'daily-chosen');
      const lock = button('Lock in');
      lock.disabled = true;
      const redraw = () => {
        pool.replaceChildren(
          ...round.shown.map((text) => {
            const option = button(text, 'daily-option');
            option.disabled = picked.includes(text);
            option.addEventListener('click', () => {
              picked.push(text);
              redraw();
            });
            return option;
          }),
        );
        chosen.replaceChildren(
          ...picked.map((text) => {
            const item = element('li');
            const undo = button(text, 'daily-option');
            undo.setAttribute('aria-label', `Remove ${text}`);
            undo.addEventListener('click', () => {
              picked.splice(picked.indexOf(text), 1);
              redraw();
            });
            item.append(undo);
            return item;
          }),
        );
        lock.disabled = picked.length < round.items.length;
      };
      lock.addEventListener('click', () => {
        chosen.querySelectorAll('li').forEach((item, position) => {
          item.dataset.place = picked[position] === round.items[position] ? 'right' : 'wrong';
        });
        finishRound(index, gradeOrder(round.items, picked), card, `Right order: ${round.items.join(' → ')}.`);
      });
      redraw();
      body.append(element('p', 'daily-hint', 'Tap the steps in order. Tap a chosen step to take it back.'), pool, chosen, lock);
    }

    if (round.kind === 'tune') {
      const U = await loadKit();
      const state: { speed: number; launched?: number } = { speed: round.reference };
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
      Object.assign(slider, { type: 'range', min: '100', max: '650', step: '5', value: String(round.reference) });
      slider.setAttribute('aria-label', 'Speed in pixels per second');
      const output = element('output', 'daily-speed', `${round.reference} px/s`);
      slider.addEventListener('input', () => {
        state.speed = Number(slider.value);
        output.textContent = `${slider.value} px/s`;
      });
      const lock = button('Lock in');
      lock.addEventListener('click', () => {
        state.launched = clock;
        const distance = Math.round(tuneDistance(round, state.speed));
        finishRound(index, gradeTune(round, state.speed), card, `${round.noun}: ${distance} px. The target was ${round.target} px.`);
      });
      controls.append(slider, output, lock);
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
    card.append(element('p', 'daily-step', `Day #${day} is done`));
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
    card.append(shareButton, status);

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

    const topics = rounds.filter((round, index) => round.lesson && rounds.findIndex((other) => other.lesson?.slug === round.lesson!.slug) === index);
    const links = topics.map(lessonLink).filter((link): link is HTMLAnchorElement => link != null);
    if (links.length) {
      const list = element('ul', 'daily-links');
      links.forEach((link) => {
        const item = element('li');
        item.append(link);
        list.append(item);
      });
      card.append(element('p', 'daily-hint', "Read up on today's topics"), list);
    }
    stage.replaceChildren(card);
  };

  if (record.grades.length >= rounds.length) showSummary();
  else showRound(record.grades.length);
}
