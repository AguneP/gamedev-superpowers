import type {
  BookRow,
  CompactBookRow,
  CompactSourceRow,
  ResourcesPayload,
  SourceLessonLink,
  SourceRow,
} from '../lib/resources';
import { esc } from './html';

// Escape, then show `code` spans the way the server-rendered list does.
const inlineCode = (text: string) => esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');

const PAGE_SIZE = 24;
// Same labels as formatKind in lib/resources.ts, so the list reads the same before and after a filter.
const KIND_LABEL: Record<string, string> = {
  'book-chapter': 'Chapter',
  'course-notes': 'Course notes',
};
const kindLabel = (kind?: string) => (kind ? KIND_LABEL[kind] || kind.charAt(0).toUpperCase() + kind.slice(1).replace(/-/g, ' ') : '');

function hydrateRows(payload: ResourcesPayload<CompactSourceRow | CompactBookRow>, isBooks: boolean): (SourceRow | BookRow)[] {
  const { lessons } = payload;
  if (isBooks) {
    return (payload.rows as CompactBookRow[]).map((row) => ({
      ...row,
      lessons: row.lessons
        .map((entry) => {
          const meta = lessons[entry.slug];
          if (!meta) return undefined;
          return { slug: entry.slug, name: meta.name, chapterId: meta.chapterId, terms: meta.terms, where: entry.where };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    }));
  }
  return (payload.rows as CompactSourceRow[]).map((row) => ({
    ...row,
    lessons: row.lessons
      .map((entry) => {
        const meta = lessons[entry.slug];
        if (!meta) return undefined;
        return {
          slug: entry.slug,
          name: meta.name,
          chapterId: meta.chapterId,
          terms: meta.terms,
          first: entry.first,
          where: entry.where,
          why: entry.why,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x)),
  }));
}

function loadSaved(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem('gfg.saved') || '[]') as string[]);
  } catch {
    return new Set();
  }
}

function persistSaved(saved: Set<string>) {
  try {
    localStorage.setItem('gfg.saved', JSON.stringify([...saved]));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

function lessonLinksHtml(list: { slug: string; name: string; where?: string }[], lessonBase: string): string {
  const link = (item: { slug: string; name: string; where?: string }) =>
    `<a href="${esc(lessonBase)}${esc(item.slug)}/">${esc(item.name)}</a>${item.where ? ` (${esc(item.where)})` : ''}`;
  const head = list.slice(0, 3).map(link).join(', ');
  if (list.length <= 3) return `<p class="resource-links">Lessons: ${head}</p>`;
  const rest = list.slice(3).map(link).join(', ');
  return `<p class="resource-links">Lessons: ${head} <button type="button" class="quiet" data-reveal>and ${list.length - 3} more</button><span hidden>, ${rest}</span></p>`;
}

function pickCitation(row: SourceRow, chapter: string, recommended: boolean, matches: (text: string) => boolean): { why?: string; where?: string } {
  const match =
    row.lessons.find(
      (entry: SourceLessonLink) =>
        (!chapter || entry.chapterId === chapter) &&
        (!recommended || Boolean(entry.first)) &&
        matches([row.title, row.by, entry.why ?? row.why, entry.where ?? row.where, entry.name].filter(Boolean).join(' ')),
    ) || row.lessons.find((entry) => !chapter || entry.chapterId === chapter);

  return {
    why: match?.why ?? row.why,
    where: match?.where ?? row.where,
  };
}

function renderSourceArticle(
  row: SourceRow,
  saved: Set<string>,
  lessonBase: string,
  chapter: string,
  recommended: boolean,
  matches: (text: string) => boolean,
): string {
  const picked = pickCitation(row, chapter, recommended, matches);
  const meta = [kindLabel(row.kind), row.by, row.year, row.venue, row.check === 'doi' && 'DOI verified']
    .filter(Boolean)
    .map(esc)
    .join(' · ');
  const isSaved = saved.has(row.key);
  return `<article><a class="ref-title" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">${esc(row.title)}</a><p class="meta">${meta}</p><p>${inlineCode(picked.why ?? '')}${picked.where ? ` <span class="meta">See ${esc(picked.where)}.</span>` : ''}</p>${lessonLinksHtml(row.lessons, lessonBase)}<button type="button" class="quiet" data-save="${esc(row.key)}" aria-pressed="${isSaved}">${isSaved ? 'Saved' : 'Save'}</button></article>`;
}

function renderBookArticle(row: BookRow, saved: Set<string>, lessonBase: string): string {
  const meta = [row.by, row.year, row.publisher, row.free && 'Free online'].filter(Boolean).map(esc).join(' · ');
  const isSaved = saved.has(row.key);
  return `<article><h2><a target="_blank" rel="noopener noreferrer" href="${esc(row.url)}">${esc(row.title)}</a></h2><p class="meta">${meta}</p><p>${inlineCode(row.blurb ?? '')}</p>${lessonLinksHtml(row.lessons, lessonBase)}<button type="button" class="quiet" data-save="${esc(row.key)}" aria-pressed="${isSaved}">${isSaved ? 'Saved' : 'Save'}</button></article>`;
}

export function mountResourcesPage(root: HTMLElement) {
  const view = root.dataset.resourcesView as 'sources' | 'library';
  const jsonUrl = root.dataset.jsonUrl!;
  const lessonBase = root.dataset.lessonBase!;
  const isBooks = view === 'library';

  const input = root.querySelector<HTMLInputElement>('[data-res-search]')!;
  const typeSelect = root.querySelector<HTMLSelectElement>('[name="type"]');
  const chapterSelect = root.querySelector<HTMLSelectElement>('[name="chapter"]')!;
  const sortSelect = root.querySelector<HTMLSelectElement>('[name="sort"]')!;
  const recCheckbox = root.querySelector<HTMLInputElement>('[name="recommended"]')!;
  const savedCheckbox = root.querySelector<HTMLInputElement>('[name="saved"]')!;
  const status = root.querySelector<HTMLElement>('[role="status"]')!;
  const results = root.querySelector<HTMLElement>('.results')!;
  const more = root.querySelector<HTMLButtonElement>('.more-sources')!;

  const saved = loadSaved();
  // Hydrate Saved button labels on the initial SSR items with zero network traffic.
  root.querySelectorAll<HTMLButtonElement>('[data-save]').forEach((btn) => {
    const key = btn.dataset.save!;
    const active = saved.has(key);
    btn.setAttribute('aria-pressed', String(active));
    btn.textContent = active ? 'Saved' : 'Save';
  });

  let rowsPromise: Promise<(SourceRow | BookRow)[]> | undefined;
  let allRows: (SourceRow | BookRow)[] | undefined;
  let filtered: (SourceRow | BookRow)[] | undefined;
  let shown = results.querySelectorAll('article').length;
  let terms: string[] = [];

  const matches = (text: string) => terms.every((term) => text.toLowerCase().includes(term));

  const loadRows = async () => {
    if (allRows) return allRows;
    rowsPromise ??= fetch(jsonUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load ${jsonUrl}: ${res.status}`);
        return res.json() as Promise<ResourcesPayload<CompactSourceRow | CompactBookRow>>;
      })
      .then((payload) => hydrateRows(payload, isBooks));
    allRows = await rowsPromise;
    return allRows;
  };

  function appendNext() {
    if (!filtered) return;
    const chapter = chapterSelect.value;
    const recommended = recCheckbox.checked;
    const batch = filtered.slice(shown, shown + PAGE_SIZE);
    const html = batch
      .map((row) =>
        isBooks
          ? renderBookArticle(row as BookRow, saved, lessonBase)
          : renderSourceArticle(row as SourceRow, saved, lessonBase, chapter, recommended, matches),
      )
      .join('');
    results.insertAdjacentHTML('beforeend', html);
    shown += batch.length;
    more.hidden = shown >= filtered.length;
    const remaining = filtered.length - shown;
    more.textContent = `Show ${Math.min(PAGE_SIZE, remaining).toLocaleString('en')} more`;
    status.textContent = `Showing ${shown.toLocaleString('en')} of ${filtered.length.toLocaleString('en')}`;
  }

  async function applyFilters() {
    const rows = await loadRows();
    const query = input.value.toLowerCase().trim();
    terms = query ? query.split(/\s+/) : [];
    const chapter = chapterSelect.value;
    const type = typeSelect?.value ?? '';
    const onlyRecommended = recCheckbox.checked;
    const onlySaved = savedCheckbox.checked;

    filtered = rows.filter((row) => {
      if (onlySaved && !saved.has(row.key)) return false;
      if (isBooks) {
        const book = row as BookRow;
        if (onlyRecommended && !book.free) return false;
        if (chapter && !book.lessons.some((entry) => entry.chapterId === chapter)) return false;
        if (!terms.length) return true;
        return matches(
          [
            book.title,
            book.by,
            book.isbn,
            book.blurb,
            book.publisher,
            book.year,
            ...book.lessons.map((entry) => [entry.name, entry.where, ...(entry.terms ?? [])].filter(Boolean).join(' ')),
          ]
            .filter(Boolean)
            .join(' '),
        );
      }
      const source = row as SourceRow;
      if (onlyRecommended && !source.lessons.some((entry) => Boolean(entry.first) && (!chapter || entry.chapterId === chapter))) {
        return false;
      }
      if (type && source.kind !== type) return false;
      if (chapter && !source.lessons.some((entry) => entry.chapterId === chapter)) return false;
      if (!terms.length) return true;
      return matches(
        [
          source.title,
          source.by,
          source.year,
          source.venue,
          source.doi,
          source.why,
          source.where,
          ...source.lessons.map((entry) => [entry.name, entry.why, entry.where, ...(entry.terms ?? [])].filter(Boolean).join(' ')),
        ]
          .filter(Boolean)
          .join(' '),
      );
    });

    const sort = sortSelect.value;
    if (sort === 'az') filtered.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'year') filtered.sort((a, b) => (parseInt(String(b.year ?? ''), 10) || 0) - (parseInt(String(a.year ?? ''), 10) || 0));
    else filtered.sort((a, b) => b.lessons.length - a.lessons.length);

    shown = 0;
    results.replaceChildren();
    status.textContent = `Showing 0 of ${rows.length.toLocaleString('en')}`;
    if (!filtered.length) {
      // Saved with nothing saved is a different situation from a search with no hits.
      results.innerHTML =
        savedCheckbox.checked && saved.size === 0
          ? '<div class="empty-state"><strong>Nothing saved yet</strong><p>Press Save on any source to keep it here. Saves stay in this browser.</p></div>'
          : '<div class="empty-state"><strong>No sources match</strong><p>Try a shorter search, or clear the format and chapter filters.</p></div>';
      more.hidden = true;
      return;
    }
    appendNext();
  }

  root.addEventListener('input', () => {
    applyFilters().catch(console.error);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      input.value = '';
      applyFilters().catch(console.error);
    }
  });

  root.addEventListener('click', async (event) => {
    const btn = (event.target as Element).closest('button');
    if (!btn) return;
    if (btn === more) {
      if (!filtered) {
        filtered = await loadRows();
      }
      appendNext();
      return;
    }
    if ('reveal' in btn.dataset) {
      const hiddenSpan = btn.nextElementSibling as HTMLElement | null;
      if (hiddenSpan) hiddenSpan.hidden = false;
      btn.remove();
      return;
    }
    if (btn.hasAttribute('data-clear')) {
      input.value = '';
      if (typeSelect) typeSelect.value = '';
      chapterSelect.value = '';
      sortSelect.value = '';
      recCheckbox.checked = false;
      savedCheckbox.checked = false;
      applyFilters().catch(console.error);
      return;
    }
    if (btn.dataset.save) {
      const key = btn.dataset.save;
      if (saved.has(key)) saved.delete(key);
      else saved.add(key);
      persistSaved(saved);
      const active = saved.has(key);
      btn.setAttribute('aria-pressed', String(active));
      btn.textContent = active ? 'Saved' : 'Save';
      if (savedCheckbox.checked) applyFilters().catch(console.error);
    }
  });

  // Hash pre-filter on /books/#<title> (linked from lesson pages).
  if (isBooks && location.hash.length > 1) {
    const raw = location.hash.slice(1);
    try {
      input.value = decodeURIComponent(raw);
    } catch {
      input.value = raw;
    }
    applyFilters().catch(console.error);
  }
}
