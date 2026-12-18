import { formats, type Grade, type Round } from './puzzle';
import { loadKit } from './scenes';
import { score } from './stats';
import { element, button } from './ui';

interface Result {
  day: number;
  rounds: Round[];
  grades: Grade[];
  streak: number;
  url: string;
}

export function shareText({ day, rounds, grades, streak, url }: Result) {
  return [
    `GameDev Daily #${day} · ${score(grades)}/10`,
    rounds.map((r) => formats[r.kind][2]).join(''),
    grades.map((grade) => ['🟥', '🟨', '🟩'][grade]).join(''),
    `🔥 ${streak}-day streak`,
    url,
  ].join('\n');
}

async function shareFile({ day, rounds, grades, streak, url }: Result) {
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
  print('GameDev Daily #' + day, 64, 92, 44, accent);
  print(score(grades) + '/10', 56, 252, 138);
  print(streak + '-day streak', 66, 318, 30);
  const fills = ['clay-300', 'coin-300', 'sage-300'].map(color);
  grades.forEach((grade, i) => {
    const x = 64 + i * 140;
    ctx.fillStyle = fills[grade];
    ctx.fillRect(x, 374, 122, 78);
    ctx.textAlign = 'center';
    print('+' + grade, x + 61, 428, 42, color('pine-1000'));
    print(formats[rounds[i].kind][0], x + 61, 494, 25);
  });
  ctx.textAlign = 'left';
  print(url.replace(/^https?:\/\//, ''), 64, 586, 26);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG unavailable');
  return { canvas, file: new File([blob], `gamedev-daily-${day}.png`, { type: 'image/png' }) };
}

export function shareControls(result: Result) {
  const controls = element('div', 'daily-actions');
  const status = element('p', 'daily-note');
  status.setAttribute('role', 'status');
  const copy = button('Copy result');
  const download = button('Save PNG', 'daily-secondary');
  const text = shareText(result);
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Copied. Paste your result anywhere.';
    } catch {
      const manual = element('textarea');
      manual.readOnly = true;
      manual.rows = 5;
      manual.value = text;
      manual.setAttribute('aria-label', 'Select and copy your result');
      status.replaceChildren(manual);
      manual.select();
    }
  };
  copy.onclick = copyText;
  controls.append(copy, download);
  // Prepare the file before the gesture so native share retains user activation.
  shareFile(result).then(({ canvas, file }) => {
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'daily-card';
    controls.prepend(canvas);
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
      const share = button('Share card');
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
    status.textContent = 'The card is unavailable. You can still copy the result.';
  });
  download.disabled = true;
  controls.append(status);
  return controls;
}
