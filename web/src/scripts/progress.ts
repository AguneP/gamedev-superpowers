// Learner progress on this device: lessons marked done, quiz results and the last lesson
// opened. Everything is wrapped so the site works the same without localStorage (private
// mode, blocked storage): progress then simply is not remembered.
//
// The study path (/learn/, ui/learning.js) keeps passed quizzes in 'gfg.passed'; a passed
// quiz there counts as done here too, and a right answer on a lesson page counts there.

const DONE = 'gfg.done';
const PASSED = 'gfg.passed';
const LAST = 'gfg.last';
const CHANGE = 'gfg:progress';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: progress is not remembered */
  }
}

const list = (key: string) => {
  const value = read<unknown>(key, []);
  return new Set(Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []);
};

export function doneSet(): Set<string> {
  return new Set([...list(DONE), ...list(PASSED)]);
}

export const isDone = (slug: string) => doneSet().has(slug);

export function setDone(slug: string, done: boolean) {
  const marked = list(DONE);
  if (done) marked.add(slug);
  else {
    marked.delete(slug);
    const passed = list(PASSED);
    if (passed.delete(slug)) write(PASSED, [...passed]);
  }
  write(DONE, [...marked]);
  dispatchEvent(new CustomEvent(CHANGE));
}

export function recordQuiz(slug: string, right: boolean) {
  if (!right) return;
  const passed = list(PASSED);
  passed.add(slug);
  write(PASSED, [...passed]);
  dispatchEvent(new CustomEvent(CHANGE));
}

export function setLast(slug: string) {
  write(LAST, { slug, at: Date.now() });
}

export function last(): string | undefined {
  const value = read<{ slug?: unknown }>(LAST, {});
  return typeof value?.slug === 'string' ? value.slug : undefined;
}

export function onProgress(callback: () => void) {
  addEventListener(CHANGE, callback);
  // another tab marked something done
  addEventListener('storage', (event) => {
    if (event.key === DONE || event.key === PASSED) callback();
  });
}

/**
 * Paints progress into server-rendered markup:
 *  - [data-lesson-slug] gets data-done when that lesson is done;
 *  - <progress data-progress-of="slug slug …"> gets its value and max;
 *  - [data-progress-count="slug slug …"] gets "n of m done" text.
 */
export function paintProgress(root: ParentNode = document) {
  const done = doneSet();
  root.querySelectorAll<HTMLElement>('[data-lesson-slug]').forEach((item) => {
    item.toggleAttribute('data-done', done.has(item.dataset.lessonSlug!));
  });
  root.querySelectorAll<HTMLProgressElement>('progress[data-progress-of]').forEach((meter) => {
    const slugs = meter.dataset.progressOf!.split(' ').filter(Boolean);
    meter.max = slugs.length || 1;
    meter.value = slugs.filter((slug) => done.has(slug)).length;
  });
  root.querySelectorAll<HTMLElement>('[data-progress-count]').forEach((label) => {
    const slugs = label.dataset.progressCount!.split(' ').filter(Boolean);
    const count = slugs.filter((slug) => done.has(slug)).length;
    label.textContent = count === slugs.length && count > 0 ? 'Complete' : `${count} of ${slugs.length} done`;
    label.toggleAttribute('data-complete', count === slugs.length && count > 0);
    label.toggleAttribute('data-started', count > 0);
  });
  return done;
}
