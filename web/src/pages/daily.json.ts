import { readFileSync } from 'node:fs';
import { chapterTitle, findDemoScripts, getLesson, questions } from '../lib/handbook';
import { stripMarks } from '../lib/markdown';
import type { Puzzle } from '../scripts/daily/puzzle';

export function GET() {
  const puzzles: Puzzle[] = JSON.parse(readFileSync('../data/daily.json', 'utf8'));
  const lessons = Object.entries(questions).flatMap(([lesson, entry]) => {
    const info = getLesson(lesson);
    const source = info.refs[0].url;
    const hint = stripMarks(info.tagline);
    const bank = [entry, ...(entry.practice ?? [])];
    return bank.map(({ question, answers, why }) => ({
      kind: 'quiz' as const,
      lesson,
      prompt: question,
      answers,
      hint,
      why,
      source,
    }));
  });
  return Response.json(
    [...puzzles, ...lessons].map((round) => {
      const info = getLesson(round.lesson);
      return {
        ...round,
        name: info.name,
        topic: chapterTitle(info.category_id),
        scripts: findDemoScripts(round.lesson) ?? '',
      };
    }),
  );
}
