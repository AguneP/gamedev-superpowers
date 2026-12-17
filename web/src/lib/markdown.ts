import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { skills } from './handbook';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const inline = (text: string) =>
  escape(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\s][^*]*)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');

function render(markdown: string) {
  const html: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) html.push(`<ul>${list.map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`);
    list = [];
  };
  for (const block of markdown.split(/\n{2,}/)) {
    for (const line of block.split('\n')) {
      if (line.startsWith('- ')) list.push(line.slice(2));
      else if (list.length && line.startsWith('  ')) list[list.length - 1] += ` ${line.trim()}`;
      else {
        flush();
        if (line.startsWith('## ')) html.push(`<h2>${inline(line.slice(3))}</h2>`);
        else if (line.trim()) html.push(`<p>${inline(line)}</p>`);
      }
    }
    flush();
  }
  return html.join('\n');
}

export function lessonBody(slug: string) {
  const skill = skills.find(({ lessons }) => lessons.some((lesson) => lesson.slug === slug));
  if (!skill) throw new Error(`No lesson file for: ${slug}`);
  const source = readFileSync(resolve('../skills', skill.name, 'lessons', `${slug}.md`), 'utf8').replace(/\r\n/g, '\n');
  // The title, the demo link and the closing instruction to agents are for the plugin, not the page.
  const forAgents = ['# ', 'Interactive demo:', '**Final reply**'];
  const lines = source.split('\n').filter((line) => !forAgents.some((start) => line.startsWith(start)));
  const text = lines.join('\n').trim();
  const split = text.search(/^## /m);
  return { intro: render(split < 0 ? text : text.slice(0, split)), rest: split < 0 ? '' : render(text.slice(split)) };
}
