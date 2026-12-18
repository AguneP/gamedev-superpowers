import { chapterOf, lessonLevel, lessons, stageTone } from '../lib/handbook';
import { stripMarks } from '../lib/markdown';

export const GET = () =>
  Response.json(
    lessons.flatMap((lesson) => {
      const chapter = chapterOf(lesson);
      const stage = stageTone(chapter?.stage ?? 1);
      const level = lessonLevel(lesson) ?? '';
      const tagline = stripMarks(lesson.tagline);
      return lesson.symptoms.map((symptom) => ({
        symptom,
        slug: lesson.slug,
        lesson: lesson.name,
        chapter: lesson.category,
        stage,
        level,
        tagline,
      }));
    }),
  );
