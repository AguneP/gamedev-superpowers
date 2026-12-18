import { esc } from './handbook-ui';
import { loadScript } from './pixel-kit';

interface Reference {
  kind?: string;
  title: string;
  url: string;
  by?: string;
  year?: string | number;
  venue?: string;
  where?: string;
  why?: string;
  check?: string;
  bookId?: string;
}

interface Book {
  title: string;
  by?: string;
  year?: string | number;
  publisher?: string;
  url: string;
  blurb?: string;
  id?: string;
  cited: string[];
  where: Record<string, string>;
  free?: boolean;
}

const KIND: Record<string, string> = { 'book-chapter': 'chapter', 'course-notes': 'course notes' };
const FREE =
  /gameprogrammingpatterns\.com|developer\.nvidia\.com\/gpugems|pbr-book\.org|learnopengl\.com|natureofcode\.com|redblobgames|gafferongames|raytracing\.github\.io|thebookofshaders\.com/;

const inline = (text: string) =>
  esc(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

function refHtml(ref: Reference) {
  const meta = [KIND[ref.kind ?? ''] || ref.kind, ref.by, ref.year, ref.venue, ref.check === 'doi' && 'DOI verified']
    .filter(Boolean)
    .map(esc)
    .join(' · ');
  return `<a class="ref-title" href="${esc(ref.url)}" target="_blank" rel="noopener">${esc(ref.title)}</a>
    <p class="meta">${meta}</p><p>${esc(ref.why ?? '')}${ref.where ? ` <span class="meta">See ${esc(ref.where)}.</span>` : ''}</p>`;
}

// The bookshelf: the curated library plus every book a lesson cites, merged by title.
function shelf(data: { library: Book[]; concepts: { slug: string; refs: Reference[] }[] }) {
  const key = (title: string) => title.toLowerCase().replace(/\(.*?\)|[^a-z0-9]/g, '').slice(0, 36);
  const index = new Map<string, Book>();
  const books: Book[] = [];
  const add = (book: Book) => {
    books.push(book);
    index.set(key(book.title), book);
    return book;
  };
  data.library.forEach((book) => add({ ...book, cited: [...book.cited], where: {} }));
  for (const lesson of data.concepts) {
    for (const ref of lesson.refs) {
      if (ref.kind !== 'book') continue;
      const curated = data.library.find(({ id }) => id === ref.bookId);
      const book =
        index.get(key(ref.title)) ||
        (curated && index.get(key(curated.title))) ||
        add({ title: ref.title, by: ref.by, year: ref.year, publisher: ref.venue || '', url: ref.url, blurb: ref.why, cited: [], where: {} });
      if (!book.cited.includes(lesson.slug)) book.cited.push(lesson.slug);
      if (ref.where) book.where[lesson.slug] = ref.where;
    }
  }
  for (const book of books) book.free = FREE.test(book.url || '') || /free online|free to read/i.test(book.publisher || '');
  return books;
}

// Renders the sources or books view. A hash on the books page (#<title>) pre-fills the filter.
export async function mountSources(root: HTMLElement, view: 'sources' | 'library') {
  const inlineData = document.getElementById('sources-data')?.textContent;
  if (inlineData) {
    (window as unknown as { DATA?: unknown }).DATA = JSON.parse(inlineData);
  } else {
    await loadScript('data');
  }
  await loadScript('ui/resources');
  const data = window.DATA as unknown as Parameters<typeof shelf>[0];
  let books: Book[] | undefined;
  const engines = {
    names: { unity: 'Unity', unreal: 'Unreal', godot: 'Godot' },
    current: (() => {
      try {
        return localStorage.getItem('gfg.engine') || 'unity';
      } catch {
        return 'unity';
      }
    })(),
  };
  const render = window.Handbook.resources(root, { esc, inline, refHtml, engines, shelf: () => (books ??= shelf(data)), KIND });
  const arg = decodeURIComponent(location.hash.slice(1));
  render(view, view === 'library' && arg ? arg : undefined);
}
