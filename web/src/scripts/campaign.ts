// Unified Learn Hub controller (/learn/):
// Progressive disclosure:
//   1. "areas"     — clean 6-area world selection (zero wall of lessons)
//   2. "trail"     — focused area view with winding curved game map + sticky demo briefing
//   3. "directory" — fast searchable index of all lessons
import { esc } from './handbook-ui';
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

export interface LearnPayload {
  stages: LearnStage[];
  chapters: Record<string, LearnChapter>;
  chapterOrder: string[];
  lessons: Record<string, LearnLesson>;
  lessonOrder: string[];
  lessonBaseUrl: string;
}

type HubView = 'areas' | 'trail' | 'directory';

const CHECK_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>';
const PLAY_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5 12.5 8 5 12.5z"/></svg>';
const WAVE_SLOTS = ['0', '1', '2', '1'];
const LEVEL_LABELS: Record<string, string> = { intro: 'Intro', core: 'Core', deep: 'Deep' };

function pxIcon(path: string) {
  return path ? `<svg class="px-icon" viewBox="0 0 9 8" shape-rendering="crispEdges" aria-hidden="true"><path class="solid" d="${path}"/></svg>` : '';
}

function levelBadge(level: string) {
  const label = LEVEL_LABELS[level];
  if (!label) return '';
  return `<span class="level" data-level="${esc(level)}"><span class="level-steps" aria-hidden="true"><i></i><i></i><i></i></span>${label}</span>`;
}

export function mountCampaign(root: HTMLElement) {
  const raw = document.getElementById('campaign-data')?.textContent;
  if (!raw) return;
  const data = JSON.parse(raw) as LearnPayload;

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

  // Mount parallax world art on Area cards once.
  root.querySelectorAll<HTMLCanvasElement>('[data-area-card] [data-world-canvas]').forEach(mountStageBanner);

  const modeBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-hub-mode]')];
  const areasView = root.querySelector<HTMLElement>('[data-view-areas]')!;
  const trailView = root.querySelector<HTMLElement>('[data-view-trail]')!;
  const dirView = root.querySelector<HTMLElement>('[data-view-directory]')!;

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
  const trailWireSvg = root.querySelector<SVGSVGElement>('[data-trail-wire]')!;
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

  function pickDefaultLesson(slugs: string[]) {
    const snap = snapshot();
    return slugs.find((s) => snap.review.has(s)) ?? slugs.find((s) => !snap.passed.has(s)) ?? slugs[0];
  }

  function syncUrl() {
    const base = location.pathname;
    if (currentView === 'areas') {
      history.replaceState(null, '', base);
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
    hudReview.textContent = snap.review.size ? `${snap.review.size} review` : '0 review';
    hudReviewBtn.dataset.hasReview = String(snap.review.size > 0);
    hudReset.hidden = snap.done.size === 0 && snap.review.size === 0 && snap.xp === 0;

    modeBtns.forEach((btn) => {
      const m = btn.dataset.hubMode!;
      const active = (m === 'areas' && currentView !== 'directory') || (m === 'directory' && currentView === 'directory');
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
    }

    if (resumeTarget) {
      const les = data.lessons[resumeTarget];
      const ch = data.chapters[les.chapterId];
      resumeStrip.hidden = false;
      resumeLabel.textContent = label;
      resumeName.textContent = les.name;
      resumeMeta.textContent = `${ch.stageName} · ${ch.title} · ${les.minutes} min`;
      resumeLink.href = `${data.lessonBaseUrl}${les.slug}/`;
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

  function drawCurvedWire() {
    const rows = [...questList.querySelectorAll<HTMLElement>('.q-row')];
    if (rows.length < 2) {
      trailWireSvg.innerHTML = '';
      return;
    }
    const stageRect = questList.parentElement!.getBoundingClientRect();
    if (!stageRect.width || !stageRect.height) return;

    trailWireSvg.setAttribute('viewBox', `0 0 ${Math.round(stageRect.width)} ${Math.round(stageRect.height)}`);
    const segments: string[] = [];
    for (let i = 0; i < rows.length - 1; i++) {
      const pinA = rows[i].querySelector<HTMLElement>('.q-pin')!.getBoundingClientRect();
      const pinB = rows[i + 1].querySelector<HTMLElement>('.q-pin')!.getBoundingClientRect();
      const x1 = Math.round(pinA.left - stageRect.left + pinA.width / 2);
      const y1 = Math.round(pinA.top - stageRect.top + pinA.height / 2);
      const x2 = Math.round(pinB.left - stageRect.left + pinB.width / 2);
      const y2 = Math.round(pinB.top - stageRect.top + pinB.height / 2);
      const my = Math.round((y1 + y2) / 2);
      const cleared = rows[i].dataset.status === 'mastered';
      segments.push(`<path class="wire-seg" data-cleared="${String(cleared)}" d="M${x1} ${y1} C${x1} ${my}, ${x2} ${my}, ${x2} ${y2}" />`);
    }
    trailWireSvg.innerHTML = segments.join('');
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
    boardKicker.textContent = reviewing ? 'Spaced review' : `Area 0${ch.stageIndex + 1} · ${stage.name}`;
    boardTitle.textContent = reviewing ? 'Review missed scenarios' : ch.title;
    boardDesc.textContent = reviewing
      ? 'Open any missed lesson to review or answer its check question to clear it from your queue.'
      : ch.summary;
    boardStat.textContent = reviewing ? `${listSlugs.length} due` : `${masteredCount} / ${listSlugs.length} mastered`;

    if (listSlugs.length === 0) {
      questList.innerHTML = '';
      trailWireSvg.innerHTML = '';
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
        const wave = WAVE_SLOTS[idx % WAVE_SLOTS.length];
        return `<li class="q-row" data-status="${status}" data-wave="${wave}">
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
      });
    });

    if (!reviewing && ch.capstone) {
      const cap = ch.capstone;
      bossHost.innerHTML = `<a class="boss-node" href="${esc(cap.url)}">
        <div class="boss-copy">
          <span class="boss-kicker">Chapter boss project · Build it from scratch</span>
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
      ? `<span class="muted">Next chapter: <strong>${esc(data.chapters[nextChId].title)}</strong></span><button type="button" class="cta-secondary" data-go-next-ch="${esc(nextChId)}">Open ${esc(data.chapters[nextChId].title)} →</button>`
      : `<span class="muted">Final chapter of the curriculum</span>`;
    boardFoot.querySelector<HTMLButtonElement>('[data-go-next-ch]')?.addEventListener('click', (ev) => {
      openChapter((ev.currentTarget as HTMLButtonElement).dataset.goNextCh!);
    });

    requestAnimationFrame(drawCurvedWire);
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

  function renderAll() {
    areasView.hidden = currentView !== 'areas';
    trailView.hidden = currentView !== 'trail';
    dirView.hidden = currentView !== 'directory';
    renderHud();
    if (currentView === 'areas') renderAreasView();
    else if (currentView === 'trail') renderTrailView();
    else renderDirectory();
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.hubMode!;
      reviewing = false;
      currentView = m === 'directory' ? 'directory' : 'areas';
      syncUrl();
      renderAll();
    });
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

  addEventListener('resize', () => {
    if (currentView === 'trail') drawCurvedWire();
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
}
