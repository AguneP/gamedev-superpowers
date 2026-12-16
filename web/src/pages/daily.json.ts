import { getLesson, questions } from '../lib/handbook';

export const GET = () =>
  Response.json(
    Object.entries(questions).map(([slug, { question, answers, why }]) => ({
      slug,
      lesson: getLesson(slug).name,
      question,
      answers,
      why,
    })),
  );
