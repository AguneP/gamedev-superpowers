import {
  canonicalBooks,
  canonicalSources,
  cases,
  courseOrder,
  peopleRecords,
  type BookRow,
  type CaseStudy,
  type Lesson,
  type PersonDiscipline,
  type PersonRecord,
  type SourceRow,
} from './handbook';

export const DISCIPLINE_META: Record<PersonDiscipline, { label: string; tone: string }> = {
  design: { label: 'Game design & feel', tone: '2' },
  levels: { label: 'Level design', tone: '1' },
  narrative: { label: 'Narrative', tone: '6' },
  art: { label: 'Art', tone: '3' },
  animation: { label: 'Animation & craft', tone: '3' },
  audio: { label: 'Audio', tone: '6' },
  production: { label: 'Production', tone: '1' },
  accessibility: { label: 'Accessibility', tone: '2' },
  engines: { label: 'Engine pioneers', tone: '4' },
  engineering: { label: 'Engineering & physics', tone: '4' },
  rendering: { label: 'Graphics & rendering', tone: '5' },
};

export interface PersonProfile extends PersonRecord {
  disciplineLabel: string;
  tone: string;
  books: BookRow[];
  sources: SourceRow[];
  cases: CaseStudy[];
  lessons: Lesson[];
}

const booksByKey = new Map(canonicalBooks.map((book) => [book.key, book]));
const sourcesByKey = new Map(canonicalSources.map((source) => [source.key, source]));
const lessonsBySlug = new Map(courseOrder.map((lesson) => [lesson.slug, lesson]));

// Hydrate pre-compiled relational links from tools/build.py (zero regex matching in TS).
export const peopleProfiles: PersonProfile[] = peopleRecords.map((person) => {
  const meta = DISCIPLINE_META[person.discipline];
  return {
    ...person,
    disciplineLabel: meta.label,
    tone: meta.tone,
    books: person.bookKeys.map((key) => booksByKey.get(key)).filter((b): b is BookRow => Boolean(b)),
    sources: person.sourceKeys.map((key) => sourcesByKey.get(key)).filter((s): s is SourceRow => Boolean(s)),
    cases: person.caseIndices.map((idx) => cases[idx]).filter((c): c is CaseStudy => Boolean(c)),
    lessons: person.lessonSlugs.map((slug) => lessonsBySlug.get(slug)).filter((l): l is Lesson => Boolean(l)),
  };
});

const profilesBySlug = new Map(peopleProfiles.map((profile) => [profile.slug, profile]));

export function getPerson(slug: string): PersonProfile {
  const profile = profilesBySlug.get(slug);
  if (!profile) throw new Error(`Unknown person: ${slug}`);
  return profile;
}

export function peopleForSlugs(slugs?: string[]): { slug: string; name: string }[] {
  if (!slugs?.length) return [];
  return slugs
    .map((slug) => profilesBySlug.get(slug))
    .filter((p): p is PersonProfile => Boolean(p))
    .map(({ slug, name }) => ({ slug, name }));
}
