import { dayDate, formats, type Round } from './puzzle';
import { MAX_POINTS, type Played, score, squares, tries, WIN } from './stats';
import { element, button } from './ui';

interface Result {
  day: number;
  bug: string;
  rounds: Round[];
  results: Played[];
  streak: number;
  late: boolean;
  url: string;
}

const dayLink = (url: string, day: number) => `${url}?day=${day}`;

/** One line per round: emoji, round name, squares (🟥 miss, 🟨 solved with the hint, 🟩 solved, ⬜ unused), points. */
export function shareText({ day, bug, rounds, results, streak, late, url }: Result) {
  const width = Math.max(...rounds.map((r) => formats[r.kind][0].length));
  const slots = Math.max(...rounds.map(tries));
  const lines = rounds.map((round, i) => {
    const [name, , emoji] = formats[round.kind];
    const marks = squares(results[i], tries(round));
    // Pad shorter rows with spaces so the points line up in a monospace chat.
    const pad = '  '.repeat(slots - tries(round));
    return `${emoji} ${name.padEnd(width)} ${marks}${pad} ${results[i].points}`;
  });
  return [
    `GameDev Daily #${day}` + (late ? ` (${dayDate(day)})` : streak > 1 ? ` 🔥${streak}` : ''),
    `${score(results) >= WIN ? `⚔️ Beat ${bug}` : `👾 ${bug} got away`} · ${score(results)}/${MAX_POINTS}`,
    '',
    ...lines,
    '',
    dayLink(url, day),
  ].join('\n');
}

export function shareControls(result: Result) {
  const wrap = element('div', 'daily-share');
  const text = shareText(result);
  const preview = element('pre', 'daily-share-text', text);
  preview.setAttribute('aria-label', 'Your result as it will be shared');
  const controls = element('div', 'daily-actions');
  const status = element('p', 'daily-note');
  status.setAttribute('role', 'status');
  const copy = button('Copy result');
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Copied. Paste your result anywhere.';
      copy.dataset.done = '';
      setTimeout(() => delete copy.dataset.done, 1600);
    } catch {
      status.textContent = 'Select the text above and copy it.';
      getSelection()?.selectAllChildren(preview);
    }
  };
  copy.onclick = copyText;
  controls.append(copy);
  // Phones get the system share sheet for the same text.
  if (typeof navigator.share === 'function' && navigator.canShare?.({ text })) {
    const share = button('Share', 'daily-secondary');
    share.onclick = async () => {
      try {
        await navigator.share({ text });
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) await copyText();
      }
    };
    controls.append(share);
  }
  wrap.append(preview, controls, status);
  return wrap;
}
