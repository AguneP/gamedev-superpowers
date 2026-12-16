import { lessons } from '../lib/handbook';

export const GET = () =>
  Response.json(
    lessons.flatMap((lesson) =>
      lesson.symptoms.map((symptom) => ({
        symptom,
        slug: lesson.slug,
        lesson: lesson.name,
        chapter: lesson.category,
      })),
    ),
  );
