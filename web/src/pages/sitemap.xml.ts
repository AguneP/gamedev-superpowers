import { lessons } from '../lib/handbook';

const pages = ['', 'lessons/', 'daily/', 'handbook/', ...lessons.map(({ slug }) => `lessons/${slug}/`)];

export const GET = ({ site }: { site: URL }) =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
      .map((page) => `  <url><loc>${new URL(page, site).href}</loc></url>`)
      .join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
