import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parse, resolve } from 'node:path';

export interface Reference {
  title: string;
  by?: string;
  year?: number | string;
  where?: string;
  why?: string;
  url: string;
}

export interface Lesson {
  slug: string;
  name: string;
  tagline: string;
  text: string;
  prompt: string;
  category: string;
  category_id: string;
  symptoms: string[];
  refs: Reference[];
  terms?: string[];
}

export interface CaseStudy {
  game: string;
  studio?: string;
  title: string;
  by: string;
  year: number;
  venue: string;
  url: string;
  takeaway: string;
  concepts: string[];
}

export interface LessonQuestion {
  question: string;
  answers: string[];
  why: string;
}

interface Handbook {
  questions: Record<string, LessonQuestion>;
  stages: { name: string; ids: string[] }[];
  chapters: Record<string, [title: string, summary: string]>;
  concepts: Lesson[];
  cases: CaseStudy[];
  library: unknown[];
}

const source = readFileSync(resolve('public/handbook/data.js'), 'utf8');
const data = JSON.parse(source.slice(source.indexOf('{'), source.lastIndexOf('}') + 1)) as Handbook;

export const lessons = data.concepts;
export const cases = data.cases;
export const questions = data.questions;

const lessonsBySlug = new Map(lessons.map((lesson) => [lesson.slug, lesson]));

export function getLesson(slug: string): Lesson {
  const lesson = lessonsBySlug.get(slug);
  if (!lesson) throw new Error(`Unknown lesson: ${slug}`);
  return lesson;
}

export function getCase(title: string): CaseStudy {
  const study = cases.find((item) => item.title === title);
  if (!study) throw new Error(`Unknown case study: ${title}`);
  return study;
}

export const chapterTitle = (id: string) => data.chapters[id][0];
export const chapterSummary = (id: string) => data.chapters[id][1];
export const chapterIds = data.stages.flatMap((stage) => stage.ids);
export const casesFor = (slug: string) => cases.filter((study) => study.concepts.includes(slug));

export const caseSlug = (study: CaseStudy) =>
  study.title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’‘"“”]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

interface SymptomFamily {
  slug: string;
  name: string;
  question: string;
  check: string;
  match: string[];
  skip: string[];
}

const families = JSON.parse(readFileSync(resolve('../data/symptoms.json'), 'utf8')) as SymptomFamily[];

export const symptomFamilies = families.map((family) => {
  const wanted = new RegExp(`\\b(?:${family.match.join('|')})`, 'i');
  const skipped = family.skip.map((skip) => new RegExp(skip, 'i'));
  const rows = lessons
    .map((lesson) => ({
      lesson,
      symptoms: lesson.symptoms.filter((symptom) => wanted.test(symptom) && !skipped.some((skip) => skip.test(symptom))),
    }))
    .filter(({ symptoms }) => symptoms.length > 0);
  const areas = [...new Set(rows.map(({ lesson }) => lesson.category_id))].map((id) => ({
    id,
    title: data.chapters[id][0],
    rows: rows.filter(({ lesson }) => lesson.category_id === id),
  }));
  return { ...family, areas };
});

export const stages = data.stages.map((stage) => ({
  name: stage.name,
  chapters: stage.ids.map((id) => ({
    id,
    title: data.chapters[id][0],
    lessonCount: lessons.filter((lesson) => lesson.category_id === id).length,
  })),
}));

export const totals = {
  lessons: lessons.length,
  chapters: Object.keys(data.chapters).length,
  sources: lessons.reduce((sum, lesson) => sum + lesson.refs.length, 0),
  cases: cases.length,
};

export function firstSentences(text: string, count: number): string {
  const sentences = [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)];
  return sentences.slice(0, count).map((part) => part.segment).join('').trim();
}

const demoDirectory = resolve('public/handbook/demos');
const demoModules = new Map(
  readdirSync(demoDirectory).flatMap((file) =>
    [...readFileSync(resolve(demoDirectory, file), 'utf8').matchAll(/define\('([a-z0-9-]+)'/g)].map(
      ([, slug]) => [slug, parse(file).name] as const,
    ),
  ),
);

export const findDemoModule = (slug: string) => demoModules.get(slug);

export function getDemoModule(slug: string): string {
  const name = demoModules.get(slug);
  if (!name) throw new Error(`No demo for lesson: ${slug}`);
  return name;
}

const stageOf = (chapter: string) => data.stages.findIndex(({ ids }) => ids.includes(chapter)) + 1;
const skillsDirectory = resolve('../skills');

export const skills = readdirSync(skillsDirectory)
  .filter((name) => existsSync(resolve(skillsDirectory, name, 'lessons')))
  .map((name) => {
    const slugs = new Set(readdirSync(resolve(skillsDirectory, name, 'lessons')).map((file) => parse(file).name));
    const skillLessons = lessons.filter(({ slug }) => slugs.has(slug));
    return { name, lessons: skillLessons, stage: stageOf(skillLessons[0].category_id) };
  })
  .sort((a, b) => a.stage - b.stage);
