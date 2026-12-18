import { mountControls } from './controls';
import { buildPuzzle, dayDate, dayNumber, formats, type Grade, type Question } from './puzzle';
import type { mountStage } from './scenes';
import { shareControls } from './share';
import { sound } from './sound';
import { combo, load, save, score, stats, WIN } from './stats';
import { button, element, labels, lessonLink, marks } from './ui';

export async function mountDaily(root: HTMLElement) {
  const today = dayNumber();
  const requested = Date.parse(new URLSearchParams(location.search).get('date') ?? '');
  const day = requested >= Date.parse(dayDate(1)) && requested < Date.parse(dayDate(today)) ? dayNumber(requested) : today;
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const track = root.querySelector<HTMLOListElement>('[data-track]')!;
  const notice = root.querySelector<HTMLElement>('[data-storage]')!;
  const archive = root.querySelector<HTMLDetailsElement>('details')!;
  const calendar = archive.querySelector('input')!;
  calendar.min = dayDate(1);
  calendar.max = dayDate(today - 1);
  calendar.value = dayDate(day === today ? day - 1 : day);
  archive.hidden = today === 1;
  archive.onkeydown = (event) => {
    if (event.key === 'Escape' && archive.open) {
      archive.open = false;
      archive.querySelector('summary')!.focus();
    }
  };
  archive.addEventListener('focusout', (event) => {
    if (event.relatedTarget instanceof Node && !archive.contains(event.relatedTarget)) archive.open = false;
  });
  const chime = sound(root.querySelector<HTMLButtonElement>('[data-sound]')!);
  root.querySelector('[data-number]')!.textContent = '#' + day;
  const url = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href;
  const response = await fetch(root.dataset.pool!);
  if (!response.ok) throw new Error('Daily questions unavailable');
  const rounds = buildPuzzle(day, await response.json() as Question[]);
  const days = load(notice);
  // Keep an open tab on its current puzzle. Offer the next one when UTC rolls over.
  const rollover = () => {
    const next = element('a', 'daily-link', 'A new day is ready. Play today’s five rounds →');
    next.href = location.pathname;
    track.before(next);
  };
  setTimeout(rollover, Date.parse(dayDate(today + 1)) - Date.now());
  let practice = day !== today;
  let grades: Grade[] = practice ? [] : (days[day] ??= { grades: [] }).grades;
  const views: ReturnType<typeof mountStage>[] = [];
  const clearScenes = () => views.splice(0).forEach((view) => view.stop());

  function drawTrack(index: number) {
    track.replaceChildren(...rounds.map(({ kind }, i) => {
      const item = element('li');
      const grade = grades[i];
      const marker = element('span', 'daily-key', grade == null ? String(i + 1) : marks[grade]);
      marker.setAttribute('aria-hidden', 'true');
      item.append(marker, element('span', '', formats[kind][0]));
      if (grade != null) {
        item.dataset.grade = String(grade);
        item.append(element('span', 'visually-hidden', labels[grade]));
      } else if (i === index) item.setAttribute('aria-current', 'step');
      return item;
    }));
  }

  function showRound(index: number, focus = true) {
    clearScenes();
    const round = rounds[index];
    drawTrack(index);
    const card = element('article', 'daily-round');
    const top = element('div', 'daily-row daily-step');
    const counter = element('span');
    const updateScore = (run: number) => {
      counter.textContent = `${score(grades)}/10` + (run > 1 ? ` · ${run}× combo` : '');
      counter.toggleAttribute('data-combo', run > 1);
    };
    updateScore(combo(grades));
    top.append(element('span', '', `${index + 1}/5 · ${formats[round.kind][1]}`), counter);
    const prompt = element('h2', '', round.prompt);
    prompt.tabIndex = -1;
    const body = element('div', 'daily-body');
    const hint = element('details', 'daily-tip');
    const tries = round.kind === 'look' ? 1 : 2;
    const help = element('summary', '', 'Hint');
    hint.append(help);
    if (round.kind === 'quiz') {
      const lesson = lessonLink(root, round);
      lesson.target = '_blank';
      hint.append('Review the lesson in a new tab · ', lesson);
    } else hint.append(round.hint);
    const tip = element('div', 'daily-row daily-note');
    const feedback = element('span', '', tries === 1 ? 'One pick · 2 points' : '2 points first try · 1 on retry');
    feedback.setAttribute('role', 'status');
    tip.append(feedback, hint);
    card.append(top, prompt, body, tip);
    stage.replaceChildren(card);
    if (focus) {
      prompt.focus({ preventScroll: true });
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start', behavior: 'instant' });
    }

    let attempt = !practice && days[day].retry ? 1 : 0;
    if (attempt) {
      updateScore(0);
      feedback.textContent = 'One retry left · 1 point';
      hint.open = true;
    }
    function answer(correct: boolean, detail?: string) {
      attempt++;
      if (!correct && attempt < tries) {
        if (!practice) {
          days[day].retry = true;
          save(days, notice);
        }
        updateScore(0);
        chime(0, 0);
        feedback.textContent = 'Try again · 1 point left';
        hint.open = true;
        feedback.classList.add('daily-miss');
        tip.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        return false;
      }
      const grade = correct ? (attempt === 1 ? 2 : 1) : 0;
      grades.push(grade);
      if (!practice) {
        delete days[day].retry;
        save(days, notice);
      }
      const run = combo(grades);
      updateScore(run);
      chime(grade, run);
      clearScenes();
      drawTrack(index);
      tip.remove();
      body.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button,input').forEach((control) => control.disabled = true);
      body.querySelectorAll('.daily-actions, .daily-action').forEach((control) => control.remove());
      card.dataset.grade = String(grade);
      const result = element('div', 'daily-result');
      const verdict = element('h3', '', `${marks[grade]} ${labels[grade]} · +${grade}`);
      verdict.tabIndex = -1;
      result.append(verdict);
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
    const points = score(grades);
    const { played, winRate, current, best, distribution } = stats(days, today);
    const card = element('article', 'daily-round daily-summary');
    const title = element('h2', '', `${points}/10 · ${points === 10 ? 'Perfect run' : points >= WIN ? 'You win' : 'Run complete'}`);
    title.tabIndex = -1;
    card.append(title);
    if (!practice) {
      card.append(shareControls({ rounds, grades, day, streak: current, url }));
      const metrics = element('dl', 'daily-stats');
      for (const [key, value] of [['Played', played], ['Win rate', winRate + '%'], ['Streak', current], ['Best', best]]) {
        const item = element('div');
        item.append(element('dt', '', String(key)), element('dd', '', String(value)));
        metrics.append(item);
      }
      const chart = element('details', 'daily-chart');
      chart.append(element('summary', '', 'Score distribution'));
      distribution.forEach((count, i) => {
        const row = element('label');
        const bar = element('meter');
        bar.max = Math.max(...distribution);
        bar.value = count;
        bar.setAttribute('aria-label', `${count} runs scoring ${i} out of 10`);
        row.append(String(i), bar, String(count));
        chart.append(row);
      });
      card.append(metrics, chart);
      card.append(element('p', 'daily-note', `Finish each day to keep your streak. Score ${WIN} or more to win.`));
    } else card.append(element('p', 'daily-note', 'Practice leaves your daily score and streak unchanged.'));

    const recap = element('ul', 'daily-recap');
    rounds.forEach((round, i) => {
      const row = element('li');
      row.dataset.grade = String(grades[i]);
      row.append(element('span', 'daily-key', '+' + grades[i]), lessonLink(root, round));
      recap.append(row);
    });
    const again = button('Practice again', 'daily-secondary');
    again.onclick = () => {
      practice = true;
      grades = [];
      intro();
      showRound(0);
    };
    card.append(element('h3', '', 'Explore the five lessons'), recap, again);
    stage.replaceChildren(card);
    title.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function intro() {
    const line = root.querySelector<HTMLElement>('[data-intro]')!;
    if (practice) {
      const back = element('a', 'daily-link', 'Back to today');
      back.href = location.pathname;
      line.replaceChildren('Practice · ' + dayDate(day) + ' · ', back);
    } else {
      const streak = stats(days, today).current;
      line.textContent = `Win with ${WIN}/10 · New at 00:00 UTC` + (streak ? ` · ${streak}‑day streak` : '');
    }
  }
  intro();
  if (grades.length === rounds.length) summary();
  else showRound(grades.length, grades.length > 0);
}
