import { mountControls } from './controls';
import { buildPuzzle, dayDate, dayNumber, formats, type Question } from './puzzle';
import type { mountStage } from './scenes';
import { shareControls } from './share';
import { sound } from './sound';
import {
  combo, type Day, finished, gradeOf, HINT_COST, load, MAX_POINTS, type Played, pointsFor, RETRY_POINTS, ROUND_POINTS,
  save, score, squares, stats, tries, WIN,
} from './stats';
import { button, element, labels, lessonLink, marks, squareRow } from './ui';

const shortDate = (day: number) =>
  new Date(dayDate(day) + 'T12:00:00Z').toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** Counts a number up to its new value so a score change reads as a gain. */
function countUp(node: HTMLElement, from: number, to: number, format: (n: number) => string) {
  const start = performance.now();
  const duration = 600;
  const step = (now: number) => {
    const t = Math.min((now - start) / duration, 1);
    node.textContent = format(Math.round(from + (to - from) * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  node.textContent = format(from);
  requestAnimationFrame(step);
}

function requestedDay(today: number) {
  const params = new URLSearchParams(location.search);
  const number = Number(params.get('day'));
  if (Number.isInteger(number) && number >= 1 && number <= today) return number;
  const date = Date.parse(params.get('date') ?? '');
  if (date >= Date.parse(dayDate(1)) && date < Date.parse(dayDate(today + 1))) return dayNumber(date);
  return today;
}

export async function mountDaily(root: HTMLElement) {
  const today = dayNumber();
  const day = requestedDay(today);
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const track = root.querySelector<HTMLOListElement>('[data-track]')!;
  const notice = root.querySelector<HTMLElement>('[data-storage]')!;
  const archive = root.querySelector<HTMLDetailsElement>('[data-archive]')!;
  const chime = sound(root.querySelector<HTMLButtonElement>('[data-sound]')!);
  root.querySelector('[data-number]')!.textContent = '#' + day;
  const url = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href;
  const response = await fetch(root.dataset.pool!);
  if (!response.ok) throw new Error('Daily questions unavailable');
  const rounds = buildPuzzle(day, await response.json() as Question[]);
  const days = load(notice);
  const dayUrl = (n: number) => (n === today ? location.pathname : `${location.pathname}?day=${n}`);

  // Keep an open tab on its current puzzle. Offer the next one when UTC rolls over.
  setTimeout(() => {
    const next = element('a', 'daily-link', 'A new day is ready. Play today’s five rounds →');
    next.href = location.pathname;
    track.before(next);
  }, Date.parse(dayDate(today + 1)) - Date.now());

  let practice = false;
  let results: Played[] = days[day]?.rounds ?? [];
  // The saved entry appears on the first answer, so opening an old day does not mark it started.
  const entry = (): Day | null => {
    if (practice) return null;
    return (days[day] ??= { rounds: results, ...(day !== today && { late: true }) });
  };
  const views: ReturnType<typeof mountStage>[] = [];
  const clearScenes = () => views.splice(0).forEach((view) => view.stop());

  function drawArchive() {
    archive.hidden = today === 1;
    const list = archive.querySelector('[data-days]')!;
    list.replaceChildren(...Array.from({ length: today }, (_, i) => today - i).map((n) => {
      const saved = days[n];
      const item = element('li');
      const link = element('a');
      link.href = dayUrl(n);
      if (n === day) link.setAttribute('aria-current', 'page');
      const status = finished(saved) ? `${score(saved!.rounds)}` : saved?.rounds.length ? `${saved.rounds.length}/5` : 'Play';
      const tag = element('span', 'daily-day-score', status);
      if (finished(saved)) tag.dataset.win = String(score(saved!.rounds) >= WIN);
      link.append(element('span', 'daily-day-number', '#' + n), element('span', '', n === today ? 'Today' : shortDate(n)), tag);
      item.append(link);
      return item;
    }));
  }
  archive.onkeydown = (event) => {
    if (event.key === 'Escape' && archive.open) {
      archive.open = false;
      archive.querySelector('summary')!.focus();
    }
  };
  archive.addEventListener('focusout', (event) => {
    if (event.relatedTarget instanceof Node && !archive.contains(event.relatedTarget)) archive.open = false;
  });

  function drawTrack(index: number) {
    track.replaceChildren(...rounds.map((round, i) => {
      const item = element('li');
      const played = results[i];
      const grade = played && gradeOf(played);
      const marker = element('span', 'daily-key', played ? marks[grade!] : String(i + 1));
      marker.setAttribute('aria-hidden', 'true');
      item.append(marker, element('span', '', formats[round.kind][0]));
      if (played) {
        item.dataset.grade = String(grade);
        item.append(element('span', 'daily-track-points', String(played.points)));
        item.append(element('span', 'visually-hidden', `${labels[grade!]}, ${played.points} points`));
      } else if (i === index) item.setAttribute('aria-current', 'step');
      return item;
    }));
  }

  function showRound(index: number, focus = true) {
    clearScenes();
    const round = rounds[index];
    const slots = tries(round);
    drawTrack(index);
    const card = element('article', 'daily-round');
    const top = element('div', 'daily-row daily-step');
    const counter = element('span', 'daily-score');
    const setScore = (from = score(results)) => {
      const run = combo(results);
      countUp(counter, from, score(results), (n) => `${n}/${MAX_POINTS}` + (run > 1 ? ` · ${run}× combo` : ''));
      counter.toggleAttribute('data-combo', run > 1);
    };
    setScore();
    top.append(element('span', '', `${index + 1}/5 · ${formats[round.kind][1]}`), counter);
    const prompt = element('h2', '', round.prompt);
    prompt.tabIndex = -1;
    const body = element('div', 'daily-body');
    const hint = element('details', 'daily-tip');
    const help = element('summary', '', `Hint · −${HINT_COST}`);
    hint.append(help);
    if (round.kind === 'quiz') {
      const lesson = lessonLink(root, round);
      lesson.target = '_blank';
      hint.append('Review the lesson in a new tab · ', lesson);
    } else hint.append(round.hint);
    const tip = element('div', 'daily-row daily-note');
    const feedback = element('span', '', slots === 1 ? `One pick · ${ROUND_POINTS} points` :
      `${ROUND_POINTS} first try · ${RETRY_POINTS} on retry`);
    feedback.setAttribute('role', 'status');
    const pips = element('span', 'daily-pips');
    tip.append(feedback, pips, hint);
    card.append(top, prompt, body, tip);
    stage.replaceChildren(card);
    if (focus) {
      prompt.focus({ preventScroll: true });
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start', behavior: 'instant' });
    }

    const pending = practice ? undefined : days[day]?.pending;
    let misses = pending?.misses ?? 0;
    let hinted = pending?.hint ?? false;
    let autoOpen = false;
    const drawPips = () => pips.replaceChildren(squareRow(squares({ misses, solved: false, hint: false, points: 0 }, slots)));
    drawPips();
    const remember = () => {
      const saved = entry();
      if (!saved) return;
      saved.pending = { misses, hint: hinted };
      save(days, notice);
    };
    const markHint = () => {
      hint.dataset.used = '';
      help.textContent = `Hint used · −${HINT_COST}`;
    };
    if (hinted) {
      markHint();
      hint.open = true;
    }
    // Opening the hint yourself costs points; the hint that opens after a miss is free.
    hint.addEventListener('toggle', () => {
      if (!hint.open || autoOpen || misses || hinted) {
        autoOpen = false;
        return;
      }
      hinted = true;
      markHint();
      remember();
    });
    if (misses) {
      feedback.textContent = `One retry left · ${RETRY_POINTS - (hinted ? HINT_COST : 0)} points`;
      autoOpen = !hint.open;
      hint.open = true;
    }

    function answer(correct: boolean, detail?: string, near?: number) {
      if (!correct && misses + 1 < slots) {
        misses++;
        remember();
        chime(0, 0);
        drawPips();
        feedback.textContent = `Not quite · ${RETRY_POINTS - (hinted ? HINT_COST : 0)} points left`;
        autoOpen = !hint.open;
        hint.open = true;
        feedback.classList.add('daily-miss');
        // Restart the flash even when two misses land close together.
        card.removeAttribute('data-flash');
        void card.offsetWidth;
        card.dataset.flash = 'miss';
        tip.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        return false;
      }
      if (!correct) misses++;
      const before = score(results);
      const played: Played = { misses: Math.min(misses, slots), solved: correct, hint: hinted, points: pointsFor(correct, misses, hinted, near) };
      results.push(played);
      const saved = entry();
      if (saved) {
        delete saved.pending;
        save(days, notice);
      }
      const grade = gradeOf(played);
      chime(grade, combo(results));
      setScore(before);
      clearScenes();
      drawTrack(index);
      tip.remove();
      body.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button,input').forEach((control) => control.disabled = true);
      body.querySelectorAll('.daily-actions, .daily-action').forEach((control) => control.remove());
      card.dataset.grade = String(grade);
      const result = element('div', 'daily-result');
      const verdict = element('h3', '');
      const title = correct ? (played.hint ? 'With the hint' : labels[misses ? 1 : 2]) : played.points ? 'Close' : labels[0];
      verdict.append(squareRow(squares(played, slots)), ' ' + title);
      verdict.tabIndex = -1;
      const gain = element('span', 'daily-gain', '+' + played.points);
      gain.setAttribute('aria-label', `${played.points} points`);
      const head = element('div', 'daily-row');
      head.append(verdict, gain);
      result.append(head);
      if (detail) result.append(element('p', 'daily-detail', detail));
      result.append(element('p', '', round.why));
      const links = element('div', 'daily-actions');
      links.append(lessonLink(root, round));
      const source = element('a', 'daily-link', round.kind === 'quiz' ? 'Lesson source ↗' : 'Source ↗');
      source.href = round.source;
      source.target = '_blank';
      links.append(source);
      const last = index === rounds.length - 1;
      const next = button(last ? 'See results →' : 'Next round →');
      next.onclick = () => last ? summary() : showRound(index + 1);
      result.append(links, next);
      card.append(result);
      verdict.focus({ preventScroll: true });
      // Wait until the controls have been replaced with the corrected answer.
      requestAnimationFrame(() => result.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
      return true;
    }
    mountControls(body, round, answer, views);
  }

  function summary() {
    intro();
    drawTrack(-1);
    drawArchive();
    const points = score(results);
    const late = !!days[day]?.late;
    const { played, winRate, average, current, best, distribution } = stats(days, today);
    const card = element('article', 'daily-round daily-summary');
    const total = element('p', 'daily-total');
    const value = element('span', 'daily-total-value');
    total.append(value, element('span', 'daily-total-max', '/' + MAX_POINTS));
    countUp(value, 0, points, String);
    const title = element('h2', '', points === MAX_POINTS ? 'Perfect run' : points >= WIN ? 'You win' : 'Run complete');
    title.tabIndex = -1;
    card.dataset.grade = points === MAX_POINTS ? '2' : points >= WIN ? '1' : '0';
    card.append(total, title);

    const recap = element('ul', 'daily-recap');
    rounds.forEach((round, i) => {
      const result = results[i];
      const row = element('li');
      row.dataset.grade = String(gradeOf(result));
      const bar = element('meter');
      bar.max = ROUND_POINTS;
      bar.value = result.points;
      bar.setAttribute('aria-hidden', 'true');
      const name = element('span', 'daily-recap-name', `${formats[round.kind][2]} ${formats[round.kind][0]}`);
      row.append(name, squareRow(squares(result, tries(round))), bar,
        element('span', 'daily-recap-points', String(result.points)), lessonLink(root, round));
      recap.append(row);
    });
    card.append(recap);

    if (!practice) {
      card.append(shareControls({ rounds, results, day, streak: current, late, url }));
      const metrics = element('dl', 'daily-stats');
      for (const [key, value] of [['Played', played], ['Win rate', winRate + '%'], ['Average', average], ['Streak', current], ['Best', best]]) {
        const item = element('div');
        item.append(element('dt', '', String(key)), element('dd', '', String(value)));
        metrics.append(item);
      }
      const chart = element('details', 'daily-chart');
      chart.append(element('summary', '', 'Score distribution'));
      distribution.forEach((count, i) => {
        const row = element('label');
        const bar = element('meter');
        bar.max = Math.max(...distribution, 1);
        bar.value = count;
        const from = i * 50;
        bar.setAttribute('aria-label', `${count} runs scoring ${from === MAX_POINTS ? MAX_POINTS : `${from} to ${from + 49}`}`);
        if (points >= from && points < from + 50 || (i === 10 && points === MAX_POINTS)) row.dataset.current = '';
        row.append(String(from), bar, String(count));
        chart.append(row);
      });
      card.append(metrics, chart);
      card.append(element('p', 'daily-note', late ?
        'Archive runs count toward your stats, not your streak.' :
        `Finish each day to keep your streak. Score ${WIN} or more to win.`));
    } else card.append(element('p', 'daily-note', 'Practice leaves your saved score unchanged.'));

    // Past days you have not finished, newest first, so one run leads to the next.
    const open = Array.from({ length: today }, (_, i) => today - i).filter((n) => n !== day && !finished(days[n])).slice(0, 6);
    const actions = element('div', 'daily-actions');
    if (open.length) {
      const more = element('div', 'daily-more');
      more.append(element('h3', '', 'Play another day'));
      const list = element('div', 'daily-actions');
      for (const n of open) {
        const link = element('a', 'daily-secondary daily-day', `#${n} · ${n === today ? 'Today' : shortDate(n)}`);
        link.href = dayUrl(n);
        list.append(link);
      }
      more.append(list);
      card.append(more);
    }
    const again = button('Practice this day again', 'daily-secondary');
    again.onclick = () => {
      practice = true;
      results = [];
      intro();
      showRound(0);
    };
    actions.append(again);
    card.append(actions);
    stage.replaceChildren(card);
    title.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function intro() {
    const line = root.querySelector<HTMLElement>('[data-intro]')!;
    const back = element('a', 'daily-link', 'Back to today');
    back.href = location.pathname;
    if (practice) line.replaceChildren(`Practice · #${day} · `, back);
    else if (day !== today) line.replaceChildren(`Archive · ${shortDate(day)} · Counts toward stats, not streaks · `, back);
    else {
      const streak = stats(days, today).current;
      line.textContent = `Win with ${WIN}/${MAX_POINTS} · New at 00:00 UTC` + (streak ? ` · ${streak}‑day streak` : '');
    }
  }
  intro();
  drawArchive();
  if (results.length === rounds.length) summary();
  else showRound(results.length, results.length > 0);
}
