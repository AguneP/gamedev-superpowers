// Unified Learn Hub controller (/learn/):
// Progressive disclosure:
//   1. "areas"     — clean 6-area world selection (zero wall of lessons)
//   2. "trail"     — chapter outline with a live lesson preview
//   3. "directory" — fast searchable index of all lessons
import { esc } from './html';
import { mountLessonDemo } from './lesson-demo';
import {
  last,
  onProgress,
  resetAllProgress,
  setLastChapter,
  snapshot,
  XP_MASTERED,
} from './progress';
import { mountStageBanner } from './scenes/stage-banner';

export interface LearnLesson {
  slug: string;
  name: string;
  chapterId: string;
  level: string;
  minutes: number;
  taglineHtml: string;
  searchText: string;
  deepDive: boolean;
  checksCount: number;
  demoScripts?: string;
}

export interface LearnCapstone {
  slug: string;
  name: string;
  tagline: string;
  level: string;
  time: string;
  steps: number;
  url: string;
}

export interface LearnChapter {
  id: string;
  number: number;
  title: string;
  summary: string;
  stageIndex: number;
  stageTone: string;
  stageName: string;
  stageTheme: string;
  iconPath: string;
  lessons: string[];
  capstone?: LearnCapstone;
}

export interface LearnStage {
  index: number;
  tone: string;
  name: string;
  theme: string;
  description: string;
  chapterIds: string[];
}

export interface LearnPath {
  id: string;
  name: string;
  audience: string;
  tone: string;
  description: string;
  lessons: string[];
}

export interface LearnPayload {
  stages: LearnStage[];
  chapters: Record<string, LearnChapter>;
  chapterOrder: string[];
  lessons: Record<string, LearnLesson>;
  lessonOrder: string[];
  paths?: LearnPath[];
  lessonBaseUrl: string;
}

type HubView = 'areas' | 'trail' | 'paths' | 'directory';

const CUSTOM_PATH_KEY = 'gfg.customPath';

const CHECK_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>';
const PLAY_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5 12.5 8 5 12.5z"/></svg>';
const LEVEL_LABELS: Record<string, string> = { intro: 'Intro', core: 'Core', deep: 'Deep' };

function pxIcon(path: string) {
  return path ? `<svg class="px-icon" viewBox="0 0 9 8" shape-rendering="crispEdges" aria-hidden="true"><path class="solid" d="${path}"/></svg>` : '';
}

function levelBadge(level: string) {
  const label = LEVEL_LABELS[level];
  if (!label) return '';
  return `<span class="level" data-level="${esc(level)}"><span class="level-steps" aria-hidden="true"><i></i><i></i><i></i></span>${label}</span>`;
}

export async function mountCampaign(root: HTMLElement) {
  // Mount parallax world art on Area cards immediately before awaiting the catalog payload.
  root.querySelectorAll<HTMLCanvasElement>('[data-area-card] [data-world-canvas]').forEach(mountStageBanner);

  const inline = document.getElementById('campaign-data')?.textContent;
  let data: LearnPayload;
  if (inline) {
    data = JSON.parse(inline) as LearnPayload;
  } else if (root.dataset.learnUrl) {
    const res = await fetch(root.dataset.learnUrl);
    if (!res.ok) throw new Error(`Failed to load ${root.dataset.learnUrl}: ${res.status}`);
    data = (await res.json()) as LearnPayload;
  } else {
    return;
  }

  // Forward legacy #/study/<slug> links cleanly to the real lesson / check page.
  const redirectLegacyStudy = () => {
    const clean = location.hash.replace(/^#\/?/, '');
    const parts = clean.split('/');
    if (parts[0] === 'study' && parts[1] && data.lessons[parts[1]]) {
      const checkSuffix = parts[2] === 'review' ? 'check/' : '';
      location.replace(`${data.lessonBaseUrl}${parts[1]}/${checkSuffix}`);
      return true;
    }
    return false;
  };
  if (redirectLegacyStudy()) return;

  const modeBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-hub-mode]')];
  const areasView = root.querySelector<HTMLElement>('[data-view-areas]')!;
  const trailView = root.querySelector<HTMLElement>('[data-view-trail]')!;
  const pathsView = root.querySelector<HTMLElement>('[data-view-paths]')!;
  const dirView = root.querySelector<HTMLElement>('[data-view-directory]')!;

  // Paths & Custom Path Builder controls
  const readyPathsHost = root.querySelector<HTMLElement>('[data-ready-paths]')!;
  const builderNameInput = root.querySelector<HTMLInputElement>('[data-builder-name]')!;
  const builderChapterSelect = root.querySelector<HTMLSelectElement>('[data-builder-chapter]')!;
  const builderAddChapterBtn = root.querySelector<HTMLButtonElement>('[data-builder-add-chapter]')!;
  const builderSearchInput = root.querySelector<HTMLInputElement>('[data-builder-search]')!;
  const builderResultsList = root.querySelector<HTMLUListElement>('[data-builder-results]')!;
  const builderPlanTitle = root.querySelector<HTMLElement>('[data-builder-plan-title]')!;
  const builderSummary = root.querySelector<HTMLElement>('[data-builder-summary]')!;
  const builderEmpty = root.querySelector<HTMLElement>('[data-builder-empty]')!;
  const builderList = root.querySelector<HTMLOListElement>('[data-builder-list]')!;
  const builderShareBtn = root.querySelector<HTMLButtonElement>('[data-builder-share]')!;
  const builderClearBtn = root.querySelector<HTMLButtonElement>('[data-builder-clear]')!;
  const builderStatus = root.querySelector<HTMLElement>('[data-builder-status]')!;

  const hudRank = root.querySelector<HTMLElement>('[data-hud-rank]')!;
  const hudXp = root.querySelector<HTMLElement>('[data-hud-xp]')!;
  const hudDailyPill = root.querySelector<HTMLElement>('[data-hud-daily-pill]')!;
  const hudDaily = root.querySelector<HTMLElement>('[data-hud-daily]')!;
  const hudStreak = root.querySelector<HTMLElement>('[data-hud-streak]')!;
  const hudReviewBtn = root.querySelector<HTMLButtonElement>('[data-hud-review-btn]')!;
  const hudReview = root.querySelector<HTMLElement>('[data-hud-review]')!;
  const hudReset = root.querySelector<HTMLButtonElement>('[data-hud-reset]')!;

  const resumeStrip = root.querySelector<HTMLElement>('[data-resume-strip]')!;
  const resumeLabel = root.querySelector<HTMLElement>('[data-resume-label]')!;
  const resumeName = root.querySelector<HTMLElement>('[data-resume-name]')!;
  const resumeMeta = root.querySelector<HTMLElement>('[data-resume-meta]')!;
  const resumeLink = root.querySelector<HTMLAnchorElement>('[data-resume-link]')!;

  const areaCards = [...root.querySelectorAll<HTMLButtonElement>('[data-area-card]')];
  const backAreasBtn = root.querySelector<HTMLButtonElement>('[data-back-areas]')!;
  const areaCrumb = root.querySelector<HTMLElement>('[data-area-crumb]')!;
  const chapterTabsHost = root.querySelector<HTMLElement>('[data-chapter-tabs]')!;
  const boardSceneHost = root.querySelector<HTMLElement>('[data-board-scene]')!;
  const boardKicker = root.querySelector<HTMLElement>('[data-board-kicker]')!;
  const boardTitle = root.querySelector<HTMLElement>('[data-board-title]')!;
  const boardDesc = root.querySelector<HTMLElement>('[data-board-desc]')!;
  const boardStat = root.querySelector<HTMLElement>('[data-board-stat]')!;
  const questList = root.querySelector<HTMLElement>('[data-quest-list]')!;
  const emptyReview = root.querySelector<HTMLElement>('[data-empty-review]')!;
  const emptyBackBtn = root.querySelector<HTMLButtonElement>('[data-empty-back]')!;
  const bossHost = root.querySelector<HTMLElement>('[data-boss-host]')!;
  const boardFoot = root.querySelector<HTMLElement>('[data-board-foot]')!;

  const briefingMedia = root.querySelector<HTMLElement>('[data-briefing-media]')!;
  const briefingCanvasHost = root.querySelector<HTMLElement>('[data-briefing-canvas-host]')!;
  const briefingKicker = root.querySelector<HTMLElement>('[data-briefing-kicker]')!;
  const briefingXpChip = root.querySelector<HTMLElement>('[data-briefing-xp-chip]')!;
  const briefingTitle = root.querySelector<HTMLElement>('[data-briefing-title]')!;
  const briefingDesc = root.querySelector<HTMLElement>('[data-briefing-desc]')!;
  const briefingTags = root.querySelector<HTMLElement>('[data-briefing-tags]')!;
  const briefingOpen = root.querySelector<HTMLAnchorElement>('[data-briefing-open]')!;
  const briefingCheck = root.querySelector<HTMLAnchorElement>('[data-briefing-check]')!;

  // Directory controls
  const dirSearch = root.querySelector<HTMLInputElement>('[data-dir-search]')!;
  const dirStageBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-dir-stage]')];
  const dirLevelBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-dir-level]')];
  const dirStatusBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-dir-status]')];
  const dirCount = root.querySelector<HTMLElement>('[data-dir-count]')!;
  const dirGroups = root.querySelector<HTMLElement>('[data-dir-groups]')!;

  let currentView: HubView = 'areas';
  let reviewing = false;
  let activeChapterId = data.chapterOrder[0];
  let selectedSlug = data.chapters[activeChapterId].lessons[0];
  let renderedBoardTheme = '';
  let renderedDemoSlug = '';

  let dirStage = 'all';
  let dirLevel = 'all';
  let dirStatus = 'all';

  interface CustomPathState {
    name: string;
    lessons: string[];
  }

  function loadCustomPath(): CustomPathState {
    try {
      const parsed = JSON.parse(localStorage.getItem(CUSTOM_PATH_KEY) || 'null') as Partial<CustomPathState> | null;
      if (parsed && Array.isArray(parsed.lessons)) {
        return {
          name: typeof parsed.name === 'string' ? parsed.name : '',
          lessons: parsed.lessons.filter((slug) => Boolean(data.lessons[slug])),
        };
      }
    } catch {
      // Ignore storage errors.
    }
    return { name: '', lessons: [] };
  }

  let customPath: CustomPathState = loadCustomPath();

  function saveCustomPath() {
    try {
      localStorage.setItem(CUSTOM_PATH_KEY, JSON.stringify(customPath));
    } catch {
      // Ignore storage quota errors.
    }
  }

  function pickDefaultLesson(slugs: string[]) {
    const snap = snapshot();
    return slugs.find((s) => snap.review.has(s)) ?? slugs.find((s) => !snap.passed.has(s)) ?? slugs[0];
  }

  function syncUrl() {
    const base = location.pathname;
    if (currentView === 'areas') {
      history.replaceState(null, '', base);
    } else if (currentView === 'paths') {
      const q = new URLSearchParams();
      q.set('view', 'paths');
      history.replaceState(null, '', `${base}?${q.toString()}`);
    } else if (currentView === 'directory') {
      const q = new URLSearchParams();
      q.set('view', 'all');
      if (dirLevel !== 'all') q.set('level', dirLevel);
      if (dirStage !== 'all') q.set('area', dirStage);
      history.replaceState(null, '', `${base}?${q.toString()}`);
    } else {
      history.replaceState(null, '', `${base}#${reviewing ? 'review' : activeChapterId}`);
    }
  }

  function parseInitialRoute(): HubView {
    const params = new URLSearchParams(location.search);
    const rawHash = location.hash.replace(/^#\/?/, '');
    const parts = rawHash.split('/');
    const token = parts[0] === 'learn' ? parts[1] : parts[0];

    const sharedPath = params.get('path');
    if (sharedPath) {
      const slugs = sharedPath
        .split(',')
        .map((s) => s.trim())
        .filter((s, i, arr) => Boolean(data.lessons[s]) && arr.indexOf(s) === i);
      if (slugs.length > 0) {
        customPath = { name: params.get('name')?.trim() || 'Shared path', lessons: slugs };
        saveCustomPath();
        return 'paths';
      }
    }
    if (params.get('view') === 'paths') {
      return 'paths';
    }
    if (token === 'review') {
      reviewing = true;
      return 'trail';
    }
    if (token && data.chapters[token]) {
      reviewing = false;
      activeChapterId = token;
      setLastChapter(token);
      return 'trail';
    }
    if (params.get('view') === 'all') {
      const lvl = params.get('level');
      if (lvl && ['intro', 'core', 'deep', 'deep-dive'].includes(lvl)) dirLevel = lvl;
      const area = params.get('area');
      if (area) dirStage = area;
      return 'directory';
    }
    reviewing = false;
    return 'areas';
  }

  function openArea(stageIdx: number) {
    const stage = data.stages[stageIdx];
    const snap = snapshot();
    const targetCh =
      stage.chapterIds.find((id) => data.chapters[id].lessons.some((s) => !snap.passed.has(s))) ?? stage.chapterIds[0];
    openChapter(targetCh);
  }

  function openChapter(chapterId: string) {
    reviewing = false;
    activeChapterId = chapterId;
    setLastChapter(chapterId);
    selectedSlug = pickDefaultLesson(data.chapters[chapterId].lessons);
    currentView = 'trail';
    syncUrl();
    renderAll();
    scrollTo({ top: 0, behavior: 'instant' });
  }

  function openReview() {
    reviewing = true;
    const revSlugs = data.lessonOrder.filter((s) => snapshot().review.has(s));
    selectedSlug = revSlugs[0] ?? data.chapters[activeChapterId].lessons[0];
    currentView = 'trail';
    syncUrl();
    renderAll();
  }

  function renderHud() {
    const snap = snapshot();
    hudRank.textContent = `Lv. ${snap.rank.level} ${snap.rank.title}`;
    hudXp.textContent = `${snap.xp.toLocaleString()} XP`;
    const todayDone = Math.min(snap.streak.todayCount, snap.streak.goal);
    hudDaily.textContent = `${todayDone}/${snap.streak.goal}`;
    hudDailyPill.dataset.complete = String(todayDone >= snap.streak.goal);
    hudStreak.textContent = snap.streak.days === 1 ? '1d' : `${snap.streak.days}d`;
    hudReview.textContent = `Review ${snap.review.size}`;
    hudReviewBtn.dataset.hasReview = String(snap.review.size > 0);
    // Nothing to review means nothing to open; hide it instead of offering an empty queue.
    hudReviewBtn.hidden = snap.review.size === 0;
    const fresh = snap.done.size === 0 && snap.review.size === 0 && snap.xp === 0;
    hudReset.hidden = fresh;
    // A first visit shows no row of zero counters; the stats appear once there is progress to show.
    hudRank.closest<HTMLElement>('.hud-strip')!.hidden = fresh;

    modeBtns.forEach((btn) => {
      const m = btn.dataset.hubMode!;
      const active =
        (m === 'areas' && (currentView === 'areas' || currentView === 'trail')) ||
        (m === 'paths' && currentView === 'paths') ||
        (m === 'directory' && currentView === 'directory');
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function renderAreasView() {
    const snap = snapshot();
    const lastSlug = last();
    let resumeTarget: string | undefined;
    let label = 'Start here';
    if (lastSlug && data.lessons[lastSlug] && !snap.passed.has(lastSlug)) {
      resumeTarget = lastSlug;
      label = 'Continue where you left off';
    } else if (snap.done.size > 0) {
      resumeTarget = data.lessonOrder.find((s) => !snap.passed.has(s));
      label = 'Up next on your path';
    } else {
      resumeTarget = data.lessonOrder[0];
      label = 'New here? Start with the first lesson';
    }

    if (resumeTarget) {
      const les = data.lessons[resumeTarget];
      const ch = data.chapters[les.chapterId];
      resumeStrip.hidden = false;
      resumeLabel.textContent = label;
      resumeName.textContent = les.name;
      resumeMeta.textContent = `${ch.stageName} · ${ch.title} · ${les.minutes} min`;
      resumeLink.href = `${data.lessonBaseUrl}${les.slug}/`;
      resumeLink.querySelector('[data-resume-action]')!.textContent = snap.done.size === 0 && !lastSlug ? 'Start lesson' : 'Continue lesson';
    } else {
      resumeStrip.hidden = true;
    }

    areaCards.forEach((card) => {
      const stageIdx = Number(card.dataset.areaCard);
      const stage = data.stages[stageIdx];
      const slugs = stage.chapterIds.flatMap((id) => data.chapters[id].lessons);
      const mastered = slugs.filter((s) => snap.passed.has(s)).length;
      const done = slugs.filter((s) => snap.done.has(s)).length;
      const complete = slugs.length > 0 && mastered === slugs.length;
      const badge = card.querySelector<HTMLElement>('[data-area-badge]');
      const stat = card.querySelector<HTMLElement>('[data-area-stat]');
      const meter = card.querySelector<HTMLProgressElement>('[data-area-meter]');
      if (badge) {
        badge.textContent = complete ? 'Cleared' : `${stage.chapterIds.length} chapters`;
        badge.dataset.complete = String(complete);
      }
      if (stat) stat.textContent = `${done}/${slugs.length} done · ${mastered} mastered`;
      if (meter) {
        meter.max = slugs.length || 1;
        meter.value = done;
      }
    });
  }

  function renderTrailView() {
    const snap = snapshot();
    const ch = data.chapters[activeChapterId];
    const stage = data.stages[ch.stageIndex];
    const tone = reviewing ? 'review' : ch.stageTone;
    trailView.dataset.stage = tone;
    areaCrumb.textContent = reviewing ? 'Spaced review queue' : `Area 0${ch.stageIndex + 1} · ${stage.name}`;

    // Chapter tabs for ONLY this area
    const tabs = stage.chapterIds.map((id) => {
      const item = data.chapters[id];
      const done = item.lessons.filter((s) => snap.done.has(s)).length;
      const complete = item.lessons.length > 0 && done === item.lessons.length;
      return `<button type="button" class="ch-tab" data-ch-tab="${esc(id)}" aria-current="${String(!reviewing && id === activeChapterId)}" data-complete="${String(complete)}">${pxIcon(item.iconPath)}<span>${esc(item.title)}</span><small>${done}/${item.lessons.length}</small></button>`;
    });
    if (snap.review.size > 0 || reviewing) {
      tabs.unshift(
        `<button type="button" class="ch-tab" data-review-tab="true" aria-current="${String(reviewing)}"><span>Spaced review</span><small>${snap.review.size}</small></button>`,
      );
    }
    chapterTabsHost.innerHTML = tabs.join('');
    chapterTabsHost.querySelectorAll<HTMLButtonElement>('[data-ch-tab]').forEach((btn) => {
      btn.addEventListener('click', () => openChapter(btn.dataset.chTab!));
    });
    chapterTabsHost.querySelector<HTMLButtonElement>('[data-review-tab]')?.addEventListener('click', openReview);

    const listSlugs = reviewing ? data.lessonOrder.filter((s) => snap.review.has(s)) : ch.lessons;
    if (listSlugs.length > 0 && !listSlugs.includes(selectedSlug)) {
      selectedSlug = pickDefaultLesson(listSlugs);
    }

    const desiredTheme = reviewing ? 'cavern' : ch.stageTheme;
    if (renderedBoardTheme !== desiredTheme) {
      renderedBoardTheme = desiredTheme;
      boardSceneHost.innerHTML = `<canvas class="scene" data-world-canvas data-world-theme="${esc(desiredTheme)}" data-world-seed="${ch.stageIndex + 2}" data-world-hero="true" aria-hidden="true"></canvas>`;
      const canvas = boardSceneHost.querySelector<HTMLCanvasElement>('[data-world-canvas]');
      if (canvas) mountStageBanner(canvas);
    }

    const masteredCount = listSlugs.filter((s) => snap.passed.has(s)).length;
    boardKicker.textContent = reviewing ? 'Spaced review' : `Chapter ${String(data.chapterOrder.indexOf(ch.id)+1).padStart(2, "0")}`;
    boardTitle.textContent = reviewing ? 'Review missed scenarios' : ch.title;
    boardDesc.textContent = reviewing
      ? 'Open any missed lesson to review or answer its check question to clear it from your queue.'
      : ch.summary;
    boardStat.textContent = reviewing ? `${listSlugs.length} due` : `${masteredCount} / ${listSlugs.length} mastered`;

    if (listSlugs.length === 0) {
      questList.innerHTML = '';
      emptyReview.hidden = false;
      bossHost.innerHTML = '';
      boardFoot.innerHTML = '';
      return;
    }
    emptyReview.hidden = true;

    const nextTarget = listSlugs.find((s) => snap.review.has(s)) ?? listSlugs.find((s) => !snap.passed.has(s));

    questList.innerHTML = listSlugs
      .map((slug, idx) => {
        const les = data.lessons[slug];
        const status = snap.review.has(slug)
          ? 'review'
          : snap.passed.has(slug)
            ? 'mastered'
            : snap.done.has(slug)
              ? 'read'
              : slug === nextTarget
                ? 'next'
                : 'todo';
        const pin =
          status === 'mastered' || status === 'read'
            ? CHECK_SVG
            : status === 'next'
              ? PLAY_SVG
              : status === 'review'
                ? '!'
                : String(idx + 1).padStart(2, '0');
        const badge =
          status === 'mastered'
            ? 'Mastered'
            : status === 'review'
              ? 'Review'
              : status === 'next'
                ? 'Up next'
                : `+${XP_MASTERED} XP`;
        return `<li class="q-row" data-status="${status}">
          <button type="button" class="q-node" data-pick-lesson="${esc(slug)}" aria-pressed="${String(slug === selectedSlug)}">
            <span class="q-pin" aria-hidden="true">${pin}</span>
            <span class="q-info">
              <strong class="q-title">${esc(les.name)}</strong>
              <span class="q-meta">${levelBadge(les.level)}${les.deepDive ? '<span class="tag tag-deep">Deep dive</span>' : ''}<span>${les.minutes}m</span></span>
            </span>
            <span class="q-status">${badge}</span>
          </button>
        </li>`;
      })
      .join('');

    questList.querySelectorAll<HTMLButtonElement>('[data-pick-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.dataset.pickLesson!;
        if (selectedSlug === slug) {
          location.href = `${data.lessonBaseUrl}${slug}/`;
          return;
        }
        selectedSlug = slug;
        questList.querySelectorAll<HTMLButtonElement>('[data-pick-lesson]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b.dataset.pickLesson === selectedSlug));
        });
        renderBriefing();
        if (matchMedia('(width <= 56rem)').matches) {
          briefingTitle.closest('aside')?.scrollIntoView({block: 'nearest'});
        }
      });
    });

    if (!reviewing && ch.capstone) {
      const cap = ch.capstone;
      bossHost.innerHTML = `<a class="boss-node" href="${esc(cap.url)}">
        <div class="boss-copy">
          <span class="boss-kicker">Chapter project</span>
          <strong>${esc(cap.name)}</strong>
          <span>${esc(cap.level)} · ${esc(cap.time)} · ${cap.steps} guided steps</span>
        </div>
        <span class="cta-secondary">Start build →</span>
      </a>`;
    } else {
      bossHost.innerHTML = '';
    }

    const idx = data.chapterOrder.indexOf(ch.id);
    const nextChId = !reviewing && idx >= 0 ? data.chapterOrder[idx + 1] : undefined;
    boardFoot.innerHTML = nextChId
      ? `<button type="button" class="cta-secondary" data-go-next-ch="${esc(nextChId)}">Next chapter · ${esc(data.chapters[nextChId].title)} →</button>`
      : `<span class="muted">Final chapter of the curriculum</span>`;
    boardFoot.querySelector<HTMLButtonElement>('[data-go-next-ch]')?.addEventListener('click', (ev) => {
      openChapter((ev.currentTarget as HTMLButtonElement).dataset.goNextCh!);
    });

    renderBriefing();
  }

  function renderBriefing() {
    const les = data.lessons[selectedSlug];
    if (!les) return;
    const snap = snapshot();
    const ch = data.chapters[les.chapterId];
    const pos = ch.lessons.indexOf(les.slug) + 1;
    const mastered = snap.passed.has(les.slug);
    const review = snap.review.has(les.slug);

    if (les.demoScripts) {
      briefingMedia.hidden = false;
      if (renderedDemoSlug !== les.slug) {
        renderedDemoSlug = les.slug;
        briefingCanvasHost.innerHTML = `<canvas data-demo="${esc(les.slug)}" data-scripts="${esc(les.demoScripts)}" data-rate="12" width="320" height="200"></canvas>`;
        const canvas = briefingCanvasHost.querySelector<HTMLCanvasElement>('canvas[data-demo]');
        if (canvas) mountLessonDemo(canvas);
      }
    } else {
      briefingMedia.hidden = true;
      renderedDemoSlug = '';
    }

    briefingKicker.textContent = review
      ? `Spaced review · ${ch.title}`
      : `${ch.title} · Lesson ${pos} of ${ch.lessons.length}`;
    briefingXpChip.textContent = review ? 'Review due' : mastered ? 'Mastered' : `+${XP_MASTERED} XP`;
    briefingXpChip.dataset.state = review ? 'review' : mastered ? 'mastered' : 'ready';
    briefingTitle.textContent = les.name;
    briefingDesc.innerHTML = les.taglineHtml;
    briefingTags.innerHTML = [
      levelBadge(les.level),
      les.deepDive ? '<span class="tag tag-deep">Deep dive</span>' : '',
      `<span class="tag">${les.minutes} min read</span>`,
      les.checksCount ? `<span class="tag">${les.checksCount} ${les.checksCount === 1 ? 'check' : 'checks'}</span>` : '',
    ]
      .filter(Boolean)
      .join('');

    briefingOpen.href = `${data.lessonBaseUrl}${les.slug}/`;
    briefingCheck.href = `${data.lessonBaseUrl}${les.slug}/check/`;
    briefingCheck.hidden = les.checksCount === 0;
    briefingCheck.textContent = review ? 'Clear review →' : 'Test out →';
  }

  function renderDirectory() {
    const snap = snapshot();
    const terms = dirSearch.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let visibleTotal = 0;

    dirStageBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dirStage === dirStage)));
    dirLevelBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dirLevel === dirLevel)));
    dirStatusBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dirStatus === dirStatus)));

    const sections: string[] = [];
    for (const chId of data.chapterOrder) {
      const ch = data.chapters[chId];
      if (dirStage !== 'all' && String(ch.stageIndex + 1) !== dirStage) continue;

      const matched = ch.lessons
        .map((s) => data.lessons[s])
        .filter((les) => {
          const mastered = snap.passed.has(les.slug);
          const review = snap.review.has(les.slug);
          const matchLevel =
            dirLevel === 'all' || (dirLevel === 'deep-dive' ? les.deepDive : les.level === dirLevel);
          const matchStatus =
            dirStatus === 'all' ||
            (dirStatus === 'mastered' ? mastered : dirStatus === 'review' ? review : !mastered);
          const matchText = terms.length === 0 || terms.every((t) => les.searchText.includes(t));
          return matchLevel && matchStatus && matchText;
        });

      if (!matched.length) continue;
      visibleTotal += matched.length;

      sections.push(`<section class="dir-chapter" data-stage="${ch.stageTone}">
        <div class="dir-chapter-head">
          <h2 class="dir-chapter-title">${pxIcon(ch.iconPath)}<span>${esc(ch.title)}</span></h2>
          <button type="button" class="dir-chapter-open" data-open-trail="${esc(ch.id)}">Open trail →</button>
        </div>
        <div class="dir-grid">
          ${matched
            .map((les) => {
              const st = snap.review.has(les.slug)
                ? 'review'
                : snap.passed.has(les.slug)
                  ? 'mastered'
                  : 'todo';
              const stLabel = st === 'mastered' ? 'Mastered' : st === 'review' ? 'Review' : `${les.minutes}m`;
              return `<a class="dir-card" href="${esc(data.lessonBaseUrl + les.slug + '/')}" data-status="${st}">
                <span class="dir-card-top">
                  <strong>${esc(les.name)}</strong>
                  <span class="dir-card-status">${stLabel}</span>
                </span>
                <p>${les.taglineHtml}</p>
                <span class="dir-card-meta">${levelBadge(les.level)}${les.deepDive ? '<span class="tag tag-deep">Deep dive</span>' : ''}</span>
              </a>`;
            })
            .join('')}
        </div>
      </section>`);
    }

    dirCount.textContent =
      visibleTotal === data.lessonOrder.length
        ? `${data.lessonOrder.length} lessons`
        : `${visibleTotal} of ${data.lessonOrder.length} lessons`;

    dirGroups.innerHTML =
      sections.join('') ||
      `<div class="empty-box"><strong>No lessons match these filters.</strong><p>Clear your search or switch back to all areas.</p><button type="button" class="cta-secondary" data-dir-reset>Reset filters</button></div>`;

    dirGroups.querySelectorAll<HTMLButtonElement>('[data-open-trail]').forEach((btn) => {
      btn.addEventListener('click', () => openChapter(btn.dataset.openTrail!));
    });
    dirGroups.querySelector<HTMLButtonElement>('[data-dir-reset]')?.addEventListener('click', () => {
      dirSearch.value = '';
      dirStage = 'all';
      dirLevel = 'all';
      dirStatus = 'all';
      renderDirectory();
    });
  }

  function renderBuilderSearch() {
    const terms = builderSearchInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const chosen = new Set(customPath.lessons);
    const matches = data.lessonOrder
      .map((slug) => data.lessons[slug])
      .filter((les) => !chosen.has(les.slug) && (terms.length === 0 || terms.every((t) => les.searchText.includes(t))))
      .slice(0, 12);

    if (!matches.length) {
      builderResultsList.innerHTML = '<li class="builder-results-empty">No matching lessons left to add.</li>';
      return;
    }

    builderResultsList.innerHTML = matches
      .map((les) => {
        const ch = data.chapters[les.chapterId];
        return `<li class="builder-result-row">
          <div>
            <strong>${esc(les.name)}</strong>
            <span>${esc(ch?.title ?? '')} · ${les.minutes} min</span>
          </div>
          <button type="button" class="builder-add-btn" data-add-lesson="${esc(les.slug)}">+ Add</button>
        </li>`;
      })
      .join('');
  }

  function renderBuilderPlan() {
    const snap = snapshot();
    if (builderNameInput.value !== customPath.name) {
      builderNameInput.value = customPath.name;
    }
    builderPlanTitle.textContent = customPath.name.trim() || 'Your custom path';
    const totalMins = customPath.lessons.reduce((sum, slug) => sum + (data.lessons[slug]?.minutes ?? 0), 0);
    const masteredCount = customPath.lessons.filter((slug) => snap.passed.has(slug)).length;
    builderSummary.textContent = customPath.lessons.length
      ? `${masteredCount}/${customPath.lessons.length} mastered · ~${totalMins} min`
      : '0 lessons';
    builderEmpty.hidden = customPath.lessons.length > 0;
    builderShareBtn.disabled = customPath.lessons.length === 0;
    builderClearBtn.disabled = customPath.lessons.length === 0 && !customPath.name;

    builderList.innerHTML = customPath.lessons
      .map((slug, idx) => {
        const les = data.lessons[slug];
        const ch = data.chapters[les.chapterId];
        const done = snap.passed.has(slug);
        return `<li class="builder-step" data-done="${done}">
          <span class="builder-step-num">${idx + 1}</span>
          <a class="builder-step-link" href="${data.lessonBaseUrl}${esc(slug)}/">
            <strong>${esc(les.name)}</strong>
            <span>${esc(ch?.title ?? '')} · ${les.minutes} min${done ? ' · Mastered' : ''}</span>
          </a>
          <span class="builder-step-controls">
            <button type="button" class="builder-icon-btn" data-move-up="${idx}" aria-label="Move up" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="builder-icon-btn" data-move-down="${idx}" aria-label="Move down" ${idx === customPath.lessons.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="builder-icon-btn" data-remove-idx="${idx}" aria-label="Remove lesson">×</button>
          </span>
        </li>`;
      })
      .join('');
  }

  let selectedPath = data.paths?.[0]?.id;

  function renderPathsView() {
    const snap = snapshot();
    const paths = data.paths ?? [];
    const menu = paths.map((path, i) => {
      const minutes = path.lessons.reduce((sum, slug) => sum + data.lessons[slug].minutes, 0);
      return `<button type="button" data-ready-path="${esc(path.id)}" aria-pressed="${selectedPath === path.id}" aria-controls="path-${esc(path.id)}">
        <small>0${i + 1}</small>
        <span>${esc(path.name)}<small>${path.lessons.length} lessons · ${minutes} min</small></span>
        <span aria-hidden="true">›</span>
      </button>`;
    });
    const outlines = paths.map(path => {
      const done = path.lessons.filter(slug => snap.passed.has(slug)).length;
      const next = path.lessons.find(slug => !snap.passed.has(slug));
      const rows = path.lessons.map((slug, i) => {
        const lesson = data.lessons[slug];
        return `<li><a href="${data.lessonBaseUrl}${esc(slug)}/" ${next === slug ? 'aria-current="step"' : ''}>
          <small>${snap.passed.has(slug) ? '✓' : String(i+1).padStart(2,'0')}</small>
          ${esc(lesson.name)}<small>${lesson.minutes}m</small>
        </a></li>`;
      });
      return `<article class="ready-path-card" id="path-${esc(path.id)}" ${selectedPath === path.id ? '' : 'hidden'}>
        <p class="kicker">${esc(path.audience)}</p>
        <h2>${esc(path.name)}</h2>
        <p class="ready-path-desc">${esc(path.description)}</p>
        <div class="ready-path-actions">
          <a class="cta-primary" href="${data.lessonBaseUrl}${esc(next ?? path.lessons[0])}/">${!next ? 'Revisit' : done ? 'Continue' : 'Start'} path →</a>
          <button type="button" class="builder-btn" data-customize-path="${esc(path.id)}">Customize</button>
          <small>${done} / ${path.lessons.length} mastered</small>
        </div>
        <ol class="syllabus">${rows.join('')}</ol>
      </article>`;
    });
    readyPathsHost.innerHTML = `<div class="path-menu">${menu.join('')}</div>${outlines.join('')}`;
    renderBuilderPlan();
    renderBuilderSearch();
  }

  function renderAll() {
    areasView.hidden = currentView !== 'areas';
    trailView.hidden = currentView !== 'trail';
    pathsView.hidden = currentView !== 'paths';
    dirView.hidden = currentView !== 'directory';
    renderHud();
    if (currentView === 'areas') renderAreasView();
    else if (currentView === 'trail') renderTrailView();
    else if (currentView === 'paths') renderPathsView();
    else renderDirectory();
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.hubMode!;
      reviewing = false;
      currentView = m === 'directory' ? 'directory' : m === 'paths' ? 'paths' : 'areas';
      syncUrl();
      renderAll();
    });
  });

  // Ready paths & Custom Path Builder events
  const builder = root.querySelector<HTMLElement>('[data-path-builder]')!;
  root.querySelector('[data-new-path]')?.addEventListener('click', () => builderNameInput.focus());
  readyPathsHost.addEventListener('click', (event) => {
    const pick = (event.target as Element).closest<HTMLButtonElement>('[data-ready-path]');
    if (pick) {
      selectedPath = pick.dataset.readyPath;
      readyPathsHost.querySelectorAll('[data-ready-path]').forEach(b => b.setAttribute('aria-pressed', String(b === pick)));
      readyPathsHost.querySelectorAll<HTMLElement>('.ready-path-card').forEach(card => {
        card.hidden = card.id !== 'path-' + selectedPath;
        if (!card.hidden && matchMedia('(width <= 56rem)').matches) card.scrollIntoView({ block: 'start' });
      });
      return;
    }
    const btn = (event.target as Element).closest<HTMLButtonElement>('[data-customize-path]');
    if (!btn) return;
    const found = (data.paths ?? []).find((p) => p.id === btn.dataset.customizePath);
    if (!found) return;
    customPath = { name: `${found.name} (Custom)`, lessons: [...found.lessons] };
    saveCustomPath();
    renderBuilderPlan();
    renderBuilderSearch();
    builderStatus.textContent = `Loaded "${found.name}" into builder`;
    builder.scrollIntoView({block: 'start'});
  });

  builderNameInput.addEventListener('input', () => {
    customPath.name = builderNameInput.value;
    saveCustomPath();
    builderPlanTitle.textContent = customPath.name.trim() || 'Your custom path';
  });

  builderSearchInput.addEventListener('input', renderBuilderSearch);

  builderAddChapterBtn.addEventListener('click', () => {
    const chId = builderChapterSelect.value;
    if (!chId || !data.chapters[chId]) return;
    const existing = new Set(customPath.lessons);
    let added = 0;
    for (const slug of data.chapters[chId].lessons) {
      if (!existing.has(slug)) {
        customPath.lessons.push(slug);
        existing.add(slug);
        added++;
      }
    }
    builderChapterSelect.value = '';
    saveCustomPath();
    renderBuilderPlan();
    renderBuilderSearch();
    builderStatus.textContent = added > 0 ? `Added ${added} lessons from ${data.chapters[chId].title}` : 'All lessons from that chapter are already in your path';
  });

  builderResultsList.addEventListener('click', (event) => {
    const btn = (event.target as Element).closest<HTMLButtonElement>('[data-add-lesson]');
    if (!btn) return;
    const slug = btn.dataset.addLesson!;
    if (!data.lessons[slug] || customPath.lessons.includes(slug)) return;
    customPath.lessons.push(slug);
    saveCustomPath();
    renderBuilderPlan();
    renderBuilderSearch();
    builderStatus.textContent = '';
  });

  builderList.addEventListener('click', (event) => {
    const btn = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!btn) return;
    if (btn.dataset.moveUp !== undefined) {
      const i = Number(btn.dataset.moveUp);
      if (i > 0) [customPath.lessons[i - 1], customPath.lessons[i]] = [customPath.lessons[i], customPath.lessons[i - 1]];
    } else if (btn.dataset.moveDown !== undefined) {
      const i = Number(btn.dataset.moveDown);
      if (i < customPath.lessons.length - 1) [customPath.lessons[i + 1], customPath.lessons[i]] = [customPath.lessons[i], customPath.lessons[i + 1]];
    } else if (btn.dataset.removeIdx !== undefined) {
      customPath.lessons.splice(Number(btn.dataset.removeIdx), 1);
    } else {
      return;
    }
    saveCustomPath();
    renderBuilderPlan();
    renderBuilderSearch();
  });

  builderShareBtn.addEventListener('click', async () => {
    if (!customPath.lessons.length) return;
    const shareUrl = new URL(location.href);
    shareUrl.hash = '';
    shareUrl.search = '';
    shareUrl.searchParams.set('path', customPath.lessons.join(','));
    if (customPath.name.trim()) shareUrl.searchParams.set('name', customPath.name.trim());
    try {
      await navigator.clipboard.writeText(shareUrl.toString());
      builderStatus.textContent = 'Share link copied';
    } catch {
      history.replaceState(null, '', `${shareUrl.pathname}${shareUrl.search}`);
      builderStatus.textContent = 'Updated page URL — copy from your address bar';
    }
  });

  builderClearBtn.addEventListener('click', () => {
    customPath = { name: '', lessons: [] };
    saveCustomPath();
    renderBuilderPlan();
    renderBuilderSearch();
    builderStatus.textContent = 'Cleared';
  });

  areaCards.forEach((card) => {
    card.addEventListener('click', () => openArea(Number(card.dataset.areaCard)));
  });

  backAreasBtn.addEventListener('click', () => {
    reviewing = false;
    currentView = 'areas';
    syncUrl();
    renderAll();
  });

  hudReviewBtn.addEventListener('click', () => {
    if (currentView === 'trail' && reviewing) {
      reviewing = false;
      currentView = 'areas';
      syncUrl();
      renderAll();
    } else {
      openReview();
    }
  });

  emptyBackBtn.addEventListener('click', () => {
    reviewing = false;
    currentView = 'areas';
    syncUrl();
    renderAll();
  });

  hudReset.addEventListener('click', () => {
    if (confirm('Clear all progress, XP, streak, and review queue on this device?')) {
      resetAllProgress();
      renderAll();
    }
  });

  dirSearch.addEventListener('input', renderDirectory);
  dirStageBtns.forEach((b) =>
    b.addEventListener('click', () => {
      dirStage = b.dataset.dirStage!;
      syncUrl();
      renderDirectory();
    }),
  );
  dirLevelBtns.forEach((b) =>
    b.addEventListener('click', () => {
      dirLevel = b.dataset.dirLevel!;
      syncUrl();
      renderDirectory();
    }),
  );
  dirStatusBtns.forEach((b) =>
    b.addEventListener('click', () => {
      dirStatus = b.dataset.dirStatus!;
      renderDirectory();
    }),
  );

  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName ?? '')) return;
    if (currentView !== 'directory') {
      currentView = 'directory';
      syncUrl();
      renderAll();
    }
    event.preventDefault();
    dirSearch.focus();
  });

  addEventListener('hashchange', () => {
    if (redirectLegacyStudy()) return;
    currentView = parseInitialRoute();
    renderAll();
  });

  onProgress(renderAll);

  currentView = parseInitialRoute();
  if (currentView === 'trail') {
    const slugs = reviewing
      ? data.lessonOrder.filter((s) => snapshot().review.has(s))
      : data.chapters[activeChapterId].lessons;
    selectedSlug = pickDefaultLesson(slugs);
  }
  renderAll();
  // Arriving from the header's Search link: put the cursor in the field.
  if (location.hash === '#dir-filter') requestAnimationFrame(() => dirSearch.focus());
}
