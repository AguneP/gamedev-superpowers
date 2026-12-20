import {
  canonicalBooks,
  canonicalSources,
  lessons,
  type BookLessonLink,
  type BookRow,
  type SourceLessonLink,
  type SourceRow,
} from './handbook';

export type { BookLessonLink, BookRow, SourceLessonLink, SourceRow };

export const INITIAL_PAGE_SIZE = 24;

export const KIND_LABEL: Record<string, string> = {
  'book-chapter': 'Chapter',
  'course-notes': 'Course notes',
};

export function formatKind(kind?: string): string {
  if (!kind) return '';
  // Sentence case for any kind without its own label: "article" reads as "Article".
  return KIND_LABEL[kind] || kind.charAt(0).toUpperCase() + kind.slice(1).replace(/-/g, ' ');
}

export function sourceMetaParts(row: Pick<SourceRow, 'kind' | 'by' | 'year' | 'venue' | 'check'>): string[] {
  return [
    formatKind(row.kind),
    row.by,
    row.year !== undefined && row.year !== '' ? String(row.year) : '',
    row.venue,
    row.check === 'doi' ? 'DOI verified' : '',
  ].filter((part): part is string => Boolean(part));
}

export function bookMetaParts(row: Pick<BookRow, 'by' | 'year' | 'publisher' | 'free'>): string[] {
  return [
    row.by,
    row.year !== undefined && row.year !== '' ? String(row.year) : '',
    row.publisher,
    row.free ? 'Free online' : '',
  ].filter((part): part is string => Boolean(part));
}

// Pre-compiled and sorted in tools/build.py — zero duplicate deduplication in TS.
export const sourceRows = canonicalSources;
export const bookRows = canonicalBooks;
export const sourceFormats = [...new Set(sourceRows.map((row) => row.kind).filter((k): k is string => Boolean(k)))].sort();

export interface LessonLookupEntry {
  name: string;
  chapterId: string;
  terms?: string[];
}

export interface CompactSourceLesson {
  slug: string;
  first?: boolean;
  where?: string;
  why?: string;
}

export interface CompactSourceRow extends Omit<SourceRow, 'lessons'> {
  lessons: CompactSourceLesson[];
}

export interface CompactBookLesson {
  slug: string;
  where?: string;
}

export interface CompactBookRow extends Omit<BookRow, 'lessons'> {
  lessons: CompactBookLesson[];
}

export interface ResourcesPayload<TRow> {
  lessons: Record<string, LessonLookupEntry>;
  rows: TRow[];
}

function buildLessonLookup(slugs: Iterable<string>): Record<string, LessonLookupEntry> {
  const bySlug = new Map(lessons.map((lesson) => [lesson.slug, lesson]));
  const out: Record<string, LessonLookupEntry> = {};
  for (const slug of slugs) {
    if (out[slug]) continue;
    const lesson = bySlug.get(slug);
    if (!lesson) continue;
    out[slug] = {
      name: lesson.name,
      chapterId: lesson.category_id,
      ...(lesson.terms?.length ? { terms: lesson.terms } : {}),
    };
  }
  return out;
}

export function buildSourcesPayload(): ResourcesPayload<CompactSourceRow> {
  const slugs = new Set<string>();
  const rows: CompactSourceRow[] = sourceRows.map(({ lessons: linked, ...rest }) => ({
    ...rest,
    lessons: linked.map(({ slug, first, where, why }) => {
      slugs.add(slug);
      return {
        slug,
        ...(first ? { first: true } : {}),
        ...(where ? { where } : {}),
        ...(why ? { why } : {}),
      };
    }),
  }));
  return { lessons: buildLessonLookup(slugs), rows };
}

export function buildBooksPayload(): ResourcesPayload<CompactBookRow> {
  const slugs = new Set<string>();
  const rows: CompactBookRow[] = bookRows.map(({ lessons: linked, ...rest }) => ({
    ...rest,
    lessons: linked.map(({ slug, where }) => {
      slugs.add(slug);
      return { slug, ...(where ? { where } : {}) };
    }),
  }));
  return { lessons: buildLessonLookup(slugs), rows };
}
