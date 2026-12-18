import { dayDate, formats, type Round } from './puzzle';
import { loadKit } from './scenes';
import { gradeOf, MAX_POINTS, type Played, score, squares, tries } from './stats';
import { element, button } from './ui';

interface Result {
  day: number;
  rounds: Round[];
  results: Played[];
  streak: number;
  late: boolean;
  url: string;
}

const dayLink = (url: string, day: number) => `${url}?day=${day}`;

/** One line per round: emoji, round name, squares (🟥 miss, 🟨 solved with the hint, 🟩 solved, ⬜ unused), points. */
export function shareText({ day, rounds, results, streak, late, url }: Result) {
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
    `Score: ${score(results)}/${MAX_POINTS}`,
    '',
    ...lines,
    '',
    dayLink(url, day),
  ].join('\n');
}

async function shareFile({ day, rounds, results, streak, late, url }: Result) {
  const kit = await loadKit();
  await document.fonts.ready;
  const canvas = element('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d')!;
  const tokens = getComputedStyle(document.documentElement);
  const color = (name: string) => tokens.getPropertyValue('--' + name).trim();
  const ink = color('pine-0');
  const accent = color('persimmon-400');
  ctx.save();
  ctx.scale(3, 3);
  kit.world(ctx, 0, 0, 400, 210, { theme: 'dusk', line: 181, ground: true, seed: day });
  kit.hero(ctx, 323, 181, { h: 54, color: kit.C.accent, face: -1 });
  for (let i = 0; i < 3; i++) kit.prop(ctx, 'coin', 299 + i * 24, i === 1 ? 81 : 91, 16);
  ctx.restore();
  const shade = ctx.createLinearGradient(0, 0, 1000, 0);
  shade.addColorStop(0, color('pine-1000'));
  shade.addColorStop(0.66, color('pine-1000') + 'ed');
  shade.addColorStop(1, 'transparent');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1200, 630);
  const print = (text: string, x: number, y: number, size: number, fill = ink) => {
    ctx.font = size + 'px "Departure Mono", monospace';
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  };
  print('GameDev Daily #' + day + (late ? ' · ' + dayDate(day) : ''), 64, 92, 44, accent);
  print(String(score(results)), 56, 236, 132);
  ctx.font = '132px "Departure Mono", monospace';
  print('/' + MAX_POINTS, 64 + ctx.measureText(String(score(results))).width, 236, 52, color('pine-400'));
  if (streak > 1 && !late) print(streak + '-day streak', 66, 300, 30);
  const fills = ['clay-300', 'coin-300', 'sage-300'].map(color);
  const track = color('pine-800');
  results.forEach((played, i) => {
    const x = 64 + i * 140;
    // A bar per round fills to the points it earned, like a meter.
    ctx.fillStyle = track;
    ctx.fillRect(x, 352, 122, 110);
    ctx.fillStyle = fills[gradeOf(played)];
    const h = Math.max(6, (110 * played.points) / 100);
    ctx.fillRect(x, 462 - h, 122, h);
    ctx.textAlign = 'center';
    print(String(played.points), x + 61, 424, 40, played.points > 45 ? color('pine-1000') : ink);
    print(formats[rounds[i].kind][0], x + 61, 504, 25);
  });
  ctx.textAlign = 'left';
  print(url.replace(/^https?:\/\//, ''), 64, 586, 26);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG unavailable');
  return { canvas, file: new File([blob], `gamedev-daily-${day}.png`, { type: 'image/png' }) };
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
  const download = button('Save image', 'daily-secondary');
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
  controls.append(copy, download);
  // Prepare the file before the gesture so native share retains user activation.
  shareFile(result).then(({ canvas, file }) => {
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'daily-card';
    wrap.append(canvas);
    download.disabled = false;
    download.onclick = () => {
      const link = element('a');
      link.download = file.name;
      link.href = URL.createObjectURL(file);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
    };
    const payload = { files: [file], text };
    if (typeof navigator.share === 'function' && navigator.canShare?.(payload)) {
      const share = button('Share');
      share.onclick = async () => {
        try {
          await navigator.share(payload);
        } catch (error) {
          if (!(error instanceof DOMException && error.name === 'AbortError')) await copyText();
        }
      };
      copy.before(share);
      copy.className = 'daily-secondary';
    }
  }).catch(() => {
    download.remove();
    status.textContent = 'The image is unavailable. You can still copy the result.';
  });
  download.disabled = true;
  wrap.prepend(preview, controls, status);
  return wrap;
}
