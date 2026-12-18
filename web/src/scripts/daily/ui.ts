import type { Round } from './puzzle';

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function button(text: string, className = 'daily-action') {
  const node = element('button', className, text);
  node.type = 'button';
  return node;
}

export function lessonLink(root: HTMLElement, round: Round) {
  const link = element('a', 'daily-link', round.name);
  link.href = `${root.dataset.lessonUrl}${round.lesson}/`;
  return link;
}

export const marks = ['×', '½', '✓'];
export const labels = ['Missed', 'Second try', 'First try'];

const SQUARE_KINDS: Record<string, string> = { '🟥': 'miss', '🟨': 'hint', '🟩': 'hit', '⬜': 'empty' };

/** Draws a squares string (🟥🟨🟩⬜) as colored boxes, since emoji colors differ from one system to the next. */
export function squareRow(marks: string, label?: string) {
  const row = element('span', 'daily-squares');
  for (const mark of marks) {
    const box = element('i');
    box.dataset.square = SQUARE_KINDS[mark] ?? 'empty';
    row.append(box);
  }
  if (label) row.setAttribute('aria-label', label);
  else row.setAttribute('aria-hidden', 'true');
  return row;
}
