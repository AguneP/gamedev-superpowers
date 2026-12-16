import { prefersReducedMotion } from './pixel-kit';

const INTERVAL = 3800;
const STEP = 7;

export function mountSkillRack(root: HTMLElement) {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-skill]')];
  const examples = [...root.querySelectorAll<HTMLElement>('[data-example]')];
  let active = buttons.findIndex((button) => 'active' in button.dataset);
  let timer = 0;

  const show = (index: number) => {
    active = index;
    buttons.forEach((button, position) => button.toggleAttribute('data-active', position === index));
    examples.forEach((example, position) => {
      example.toggleAttribute('data-active', position === index);
      example.toggleAttribute('data-shown', position === index);
    });
  };

  buttons.forEach((button, index) => {
    for (const type of ['pointerenter', 'focus', 'click']) {
      button.addEventListener(type, () => {
        if (index !== active) show(index);
      });
    }
  });
  if (prefersReducedMotion()) return;

  root.dataset.live = '';
  const advance = () => {
    if (!root.matches(':hover, :focus-within')) show((active + STEP) % buttons.length);
  };
  new IntersectionObserver(([entry]) => {
    clearInterval(timer);
    if (entry.isIntersecting) timer = window.setInterval(advance, INTERVAL);
  }).observe(root);
}
