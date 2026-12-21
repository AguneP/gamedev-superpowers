// The project plan in data/roadmap.json: tracks of items, each open or done.
// Items carry slug, status, kind and summary; title, chapter, level, sources and issue are optional.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LEVELS, chapterTitle, lessons, type Level } from './handbook';

interface RawItem {
  slug: string;
  status?: string;
  kind?: string;
  summary?: string;
  title?: string;
  chapter?: string;
  level?: string;
  sources?: { title?: string; url?: string }[];
  /** Number of the GitHub issue where the work is discussed. */
  issue?: number;
}

interface RawRoadmap {
  updated?: string;
  mission?: string;
  how_to_contribute?: string;
  standards?: Record<string, string[]> | string[];
  tracks?: { id: string; title: string; description?: string; items?: RawItem[] }[];
}

const raw = JSON.parse(readFileSync(resolve('../data/roadmap.json'), 'utf8')) as RawRoadmap;
const lessonsBySlug = new Map(lessons.map((lesson) => [lesson.slug, lesson]));

const humanize = (text: string) => text.replace(/[-_]+/g, ' ').replace(/^./, (char) => char.toUpperCase());
const KIND_LABELS: Record<string, string> = {
  'deep-dive': 'Deep dive',
  demo: 'Demo',
  questions: 'Questions',
  platform: 'Platform',
  lesson: 'New lesson',
  chapter: 'New chapter',
  'agent-skill': 'Agent skill',
  'agent-test': 'Agent test',
};

export const kindLabel = (kind: string) => KIND_LABELS[kind] ?? humanize(kind);
export const statusLabel = (status: string) => (status === 'done' ? 'Done' : status === 'open' ? 'Open' : humanize(status));

export const roadmap = {
  updated: raw.updated ?? '',
  mission: raw.mission ?? '',
  howToContribute: raw.how_to_contribute ?? '',
  standards: Array.isArray(raw.standards)
    ? [{ name: 'Standards', rules: raw.standards }]
    : Object.entries(raw.standards ?? {}).map(([name, rules]) => ({ name: humanize(name), rules })),
  tracks: (raw.tracks ?? []).map((track) => ({
    id: track.id,
    title: track.title,
    description: track.description ?? '',
    items: (track.items ?? []).map((item) => {
      const lesson = lessonsBySlug.get(item.slug);
      const chapter = item.chapter ?? lesson?.category_id ?? '';
      const level = item.level && item.level in LEVELS ? (item.level as Level) : undefined;
      return {
        slug: item.slug,
        status: (item.status ?? 'open').toLowerCase(),
        kind: item.kind ?? '',
        title: item.title ?? lesson?.name ?? humanize(item.slug),
        summary: item.summary ?? '',
        chapter,
        chapterTitle: chapter ? chapterTitle(chapter) : '',
        level,
        lessonSlug: lesson?.slug,
        issue: item.issue,
        sources: (item.sources ?? []).filter((source): source is { title: string; url: string } => Boolean(source?.url && source?.title)),
      };
    }),
  })),
};

export const roadmapItems = roadmap.tracks.flatMap((track) => track.items);
