import { prefersReducedMotion } from '../pixel-kit';

const FIRST_BEAT = 700;
const PAUSE = 550;
const PER_WORD = 45;
const SWITCH_PAUSE = 1500;

export function mountSession(root: HTMLElement, onChange: () => void) {
  const beats = [...root.querySelectorAll<HTMLElement>('[data-beat]')];
  const replay = root.querySelector<HTMLButtonElement>('[data-replay]')!;
  const switches = beats.map((beat) => beat.querySelector('input'));
  let timer = 0;

  const finish = () => {
    clearTimeout(timer);
    delete root.dataset.live;
    replay.disabled = false;
  };

  const show = (index: number) => {
    const beat = beats[index];
    if (!beat) return finish();
    const input = switches[index];
    beat.dataset.shown = '';
    if (input) {
      input.checked = true;
      onChange();
    }
    timer = window.setTimeout(show, input ? SWITCH_PAUSE : PAUSE + beat.textContent!.split(/\s+/).length * PER_WORD, index + 1);
  };

  const play = () => {
    clearTimeout(timer);
    root.dataset.live = '';
    replay.disabled = true;
    beats.forEach((beat) => delete beat.dataset.shown);
    switches.forEach((input) => input && (input.checked = false));
    onChange();
    timer = window.setTimeout(show, FIRST_BEAT, 0);
  };

  switches.forEach((input) => input?.addEventListener('change', finish));
  replay.addEventListener('click', play);
  if (prefersReducedMotion()) {
    replay.hidden = true;
    return;
  }
  play();
}
