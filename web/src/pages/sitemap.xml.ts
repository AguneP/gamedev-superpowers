import { builds } from '../lib/builds';
import { READY_PATHS } from '../lib/paths';
import { caseSlug, cases, consoles, lessons, peopleRecords, symptomFamilies } from '../lib/handbook';

const pages = [
  '',
  'lessons/',
  'build/',
  'symptoms/',
  'case-studies/',
  'daily/',
  'newsletter/',
  'roadmap/',
  'learn/',
  'learn/build/',
  ...READY_PATHS.map(({ id }) => `learn/${id}/`),
  'demos/',
  'sources/',
  'books/',
  'people/',
  'consoles/',
  'consoles/compare/',
  'consoles/one-scene/',
  ...lessons.map(({ slug }) => `lessons/${slug}/`),
  ...builds.map(({ slug }) => `build/${slug}/`),
  ...symptomFamilies.map(({ slug }) => `symptoms/${slug}/`),
  ...cases.map((study) => `case-studies/${caseSlug(study)}/`),
  ...peopleRecords.map(({ slug }) => `people/${slug}/`),
  ...consoles.map(({ slug }) => `consoles/${slug}/`),
];

export const GET = ({ site }: { site: URL }) =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
      .map((page) => `  <url><loc>${new URL(page, site).href}</loc></url>`)
      .join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
