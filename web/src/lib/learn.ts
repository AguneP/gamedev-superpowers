import { getBuild } from './builds';
import {
  STAGE_THEMES,
  chapterIconPath,
  courseChapters,
  courseOrder,
  findDemoScripts,
  isDeepDive,
  lessonLevel,
  lessonWords,
  lessons,
  questions,
  readingMinutes,
  stageTone,
  stages,
} from './handbook';
import { renderInline, stripMarks } from './markdown';
import { READY_PATHS } from './paths';
import { buildPageUrl, url } from './site';

export const CHAPTER_CAPSTONES: Record<string, string> = {
  history: 'game-loop-arcade',
  'landmark-engines': 'wolfenstein-raycaster',
  feel: 'platformer-that-feels-great',
  time: 'game-loop-arcade',
  physics: '2d-physics-engine',
  procgen: 'procedural-world',
  '3d': 'software-rasterizer',
  light: 'ray-tracer',
  post: 'sdf-raymarcher',
  perf: '3d-where-it-shouldnt-run',
  gpu: 'gpu-particles-webgpu',
  net: 'networked-multiplayer',
};

export const AREA_DESCRIPTIONS: Record<number, string> = {
  1: 'Trace arcade beams, hardware sprites, Wolfenstein raycasters, DOOM BSP trees, and Quake lightmaps.',
  2: 'Craft crisp controls, telegraphing, coyote time, hit-stop, creative prototypes, and balanced game economies.',
  3: 'Master silhouettes, pixel ramps, retro CRT tricks, 3D topology, spatial audio, and adaptive soundtracks.',
  4: 'Build rock-solid loops, collision queries, physics solvers, animation systems, AI, ECS, and procgen.',
  5: 'Follow triangles to pixels, PBR materials, ray tracing, post-processing, outdoor worlds, and GPU compute.',
  6: 'Engineer authoritative servers, client prediction, rollback netcode, and comfortable 90 Hz VR.',
};

export const stageData = stages.map((stage, index) => {
  const number = index + 1;
  const chapterList = courseChapters.filter((chapter) => chapter.stage === number);
  return {
    index,
    tone: stageTone(number),
    name: stage.name,
    theme: STAGE_THEMES[index % STAGE_THEMES.length],
    description: AREA_DESCRIPTIONS[number] ?? '',
    chapters: chapterList,
    chapterIds: chapterList.map((chapter) => chapter.id),
    lessonTotal: chapterList.reduce((sum, chapter) => sum + chapter.lessons.length, 0),
  };
});

export function buildLearnPayload() {
  const chaptersMap = Object.fromEntries(
    courseChapters.map((chapter) => {
      const buildSlug = CHAPTER_CAPSTONES[chapter.id];
      const build = buildSlug ? getBuild(buildSlug) : undefined;
      return [
        chapter.id,
        {
          id: chapter.id,
          number: chapter.number,
          title: chapter.title,
          summary: chapter.summary,
          stageIndex: chapter.stage - 1,
          stageTone: stageTone(chapter.stage),
          stageName: chapter.stageName,
          stageTheme: STAGE_THEMES[(chapter.stage - 1) % STAGE_THEMES.length],
          iconPath: chapterIconPath(chapter.id),
          lessons: chapter.lessons.map((lesson) => lesson.slug),
          ...(build
            ? {
                capstone: {
                  slug: build.slug,
                  name: build.name,
                  tagline: build.tagline,
                  level: build.level,
                  time: build.time,
                  steps: build.steps.length,
                  url: buildPageUrl(build.slug),
                },
              }
            : {}),
        },
      ];
    }),
  );

  const lessonsMap = Object.fromEntries(
    lessons.map((lesson) => {
      const ch = chaptersMap[lesson.category_id];
      const q = questions[lesson.slug];
      const checksCount = q ? 1 + (q.practice?.length ?? 0) : 0;
      const demoScripts = findDemoScripts(lesson.slug);
      return [
        lesson.slug,
        {
          slug: lesson.slug,
          name: lesson.name,
          chapterId: lesson.category_id,
          level: lessonLevel(lesson) ?? '',
          minutes: readingMinutes(lessonWords(lesson)),
          taglineHtml: renderInline(lesson.tagline),
          searchText: [
            lesson.name,
            stripMarks(lesson.tagline),
            ch?.title ?? '',
            ch?.stageName ?? '',
            lessonLevel(lesson) ?? '',
            isDeepDive(lesson.slug) ? 'deep dive' : '',
            ...(lesson.terms ?? []),
          ]
            .join(' ')
            .toLowerCase(),
          deepDive: isDeepDive(lesson.slug),
          checksCount,
          ...(demoScripts ? { demoScripts } : {}),
        },
      ];
    }),
  );

  return {
    stages: stageData.map(({ chapters: _ch, lessonTotal: _lt, ...rest }) => rest),
    chapters: chaptersMap,
    chapterOrder: courseChapters.map((chapter) => chapter.id),
    lessons: lessonsMap,
    lessonOrder: courseOrder.map((lesson) => lesson.slug),
    paths: READY_PATHS,
    lessonBaseUrl: url('lessons/'),
  };
}
