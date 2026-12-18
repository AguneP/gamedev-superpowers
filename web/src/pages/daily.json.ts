import { readFileSync } from 'node:fs';
import { getLesson, questions } from '../lib/handbook';
import type { Puzzle } from '../scripts/daily/puzzle';

export function GET() {
  const puzzles: Puzzle[] = JSON.parse(readFileSync('../data/daily.json', 'utf8'));
  const lessons = Object.entries(questions).map(([lesson, { question, answers, why }]) => ({
    kind: 'quiz', lesson, prompt: question, answers, why, source: getLesson(lesson).refs[0].url,
  }));
  return Response.json([...puzzles, ...lessons].map((round) => ({
    ...round, name: getLesson(round.lesson).name,
  })));
}
