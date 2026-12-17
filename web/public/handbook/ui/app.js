(() => {
  const { concepts, library, stages, chapters, cases } = DATA;
  const $ = (selector) => document.querySelector(selector);
  const main = $('#main'), toc = $('#toc'), q = $('#q'), suggestions = $('#sugg'), root = document.documentElement;
  const bySlug = Object.fromEntries(concepts.map((c) => [c.slug, c]));
  const lessonsIn = (id) => concepts.filter((c) => c.category_id === id);
  const KIND = { 'book-chapter': 'chapter', 'course-notes': 'course notes' };
  const FEATURED = ['parallax-layers', 'coyote-time', 'emergent-play-systems', 'flat-smooth-shading'];

  const engines = { names: { unity: 'Unity', unreal: 'Unreal', godot: 'Godot' }, current: localStorage.getItem('gfg.engine') || 'unity' };
  const saved = new Set(JSON.parse(localStorage.getItem('gfg.savedLessons') || '[]').filter((slug) => bySlug[slug]));

  const themeBtn = $('#theme');
  function syncThemeLabel() {
    const { theme } = root.dataset;
    const isDark = theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
    themeBtn.setAttribute('aria-label', label);
    themeBtn.title = label;
  }
  syncThemeLabel();
  themeBtn.addEventListener('click', () => {
    const { theme } = root.dataset;
    const isDark = theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    root.dataset.theme = isDark ? 'light' : 'dark';
    localStorage.setItem('gfg.theme', root.dataset.theme);
    syncThemeLabel();
  });

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const inline = (s) => esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  function refHtml(r) {
    const meta = [KIND[r.kind] || r.kind, r.by, r.year, r.venue, r.check === 'doi' && 'DOI verified'].filter(Boolean).map(esc).join(' · ');
    return `<a class="ref-title" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a>
      <p class="meta">${meta}</p><p>${esc(r.why)}${r.where ? ` <span class="meta">See ${esc(r.where)}.</span>` : ''}</p>`;
  }

  const search = Handbook.createSearch(concepts);
  const learn = Handbook.learning(main, esc);
  const lesson = Handbook.lesson({ esc, inline, refHtml, engines, saved });

  // ---------- sidebar ----------
  const side = $('#side'), tocFilter = $('#toc-filter'), tocToggle = $('#toc-toggle');
  const currentRoute = () => location.hash.replace(/^#\/?/, '').split('/');
  const openChapters = new Set([stages[0]?.ids[0]].filter(Boolean));
  let tocBuilt = false;

  function buildToc() {
    if (tocBuilt) return;
    tocBuilt = true;
    toc.innerHTML = stages.map((stage, idx) => `<section class="toc-stage" style="--stage: var(--stage-${idx + 1})">
      <h2>${esc(stage.name)}</h2>
      ${stage.ids.map((id) => {
        const list = lessonsIn(id);
        return `<details data-chapter="${id}" ${openChapters.has(id) ? 'open' : ''}>
          <summary data-tch="${id}"><span class="toc-title">${esc(chapters[id][0])}</span><small>${list.length}</small></summary>
          <div class="toc-list">
            <a class="toc-overview" href="#/chapter/${id}">Overview</a>
            ${list.map((c) => `<a href="#/c/${c.slug}" data-slug="${c.slug}">${esc(c.name)}</a>`).join('')}
          </div>
        </details>`;
      }).join('')}
    </section>`).join('') + '<p class="toc-empty" hidden>No matching lessons.</p>';
    toc.querySelectorAll('details[data-chapter]').forEach((el) => {
      el.addEventListener('toggle', () => {
        if (tocFilter?.value.trim()) return;
        if (el.open) openChapters.add(el.dataset.chapter);
        else openChapters.delete(el.dataset.chapter);
        syncToggleButton();
      });
    });
  }

  function syncToggleButton() {
    if (!tocToggle) return;
    const all = [...toc.querySelectorAll('details[data-chapter]')];
    const allOpen = all.length > 0 && all.every((el) => el.open);
    tocToggle.setAttribute('aria-label', allOpen ? 'Collapse all chapters' : 'Expand all chapters');
    tocToggle.title = allOpen ? 'Collapse all chapters' : 'Expand all chapters';
  }

  function filterToc() {
    const term = (tocFilter?.value || '').trim().toLowerCase();
    let anyMatch = false;
    toc.querySelectorAll('.toc-stage').forEach((stageEl) => {
      let stageMatch = false;
      stageEl.querySelectorAll('details[data-chapter]').forEach((detailsEl) => {
        const id = detailsEl.dataset.chapter;
        const chapterMatch = !term || chapters[id][0].toLowerCase().includes(term);
        let lessonMatch = false;
        detailsEl.querySelectorAll('a[data-slug]').forEach((a) => {
          const c = bySlug[a.dataset.slug];
          const hit = chapterMatch || [c.name, c.tagline, ...c.symptoms, ...(c.terms || [])].join(' ').toLowerCase().includes(term);
          a.hidden = !hit;
          if (hit) lessonMatch = true;
        });
        const overview = detailsEl.querySelector('.toc-overview');
        if (overview) overview.hidden = Boolean(term && !chapterMatch);
        const show = chapterMatch || lessonMatch;
        detailsEl.hidden = !show;
        if (term) detailsEl.open = show;
        else detailsEl.open = openChapters.has(id);
        if (show) stageMatch = true;
      });
      stageEl.hidden = !stageMatch;
      if (stageMatch) anyMatch = true;
    });
    const empty = toc.querySelector('.toc-empty');
    if (empty) empty.hidden = anyMatch;
    syncToggleButton();
  }

  function renderToc() {
    buildToc();
    const [view, arg] = currentRoute();
    const active = view === 'c' ? bySlug[arg]?.category_id : view === 'chapter' && chapters[arg] ? arg : null;
    if (active) {
      openChapters.add(active);
      const activeDetails = toc.querySelector(`details[data-chapter="${active}"]`);
      if (activeDetails && !activeDetails.open) activeDetails.open = true;
    }
    const targetHref = view === 'c' && bySlug[arg] ? `#/c/${arg}` : view === 'chapter' && chapters[arg] ? `#/chapter/${arg}` : null;
    toc.querySelectorAll('a[aria-current]').forEach((a) => a.removeAttribute('aria-current'));
    toc.querySelectorAll('a[data-slug]').forEach((a) => a.toggleAttribute('data-done', learn.passed.has(a.dataset.slug)));
    if (targetHref) {
      const currentLink = toc.querySelector(`a[href="${targetHref}"]`);
      if (currentLink) {
        currentLink.setAttribute('aria-current', 'page');
        if (side && document.body.classList.contains('with-toc')) {
          const linkRect = currentLink.getBoundingClientRect();
          const sideRect = side.getBoundingClientRect();
          if (linkRect.top < sideRect.top + 48 || linkRect.bottom > sideRect.bottom - 16) {
            currentLink.scrollIntoView({ block: 'nearest' });
          }
        }
      }
    }
    syncToggleButton();
  }

  tocFilter?.addEventListener('input', filterToc);
  tocFilter?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && tocFilter.value) {
      e.preventDefault();
      tocFilter.value = '';
      filterToc();
    }
  });
  tocToggle?.addEventListener('click', () => {
    const all = [...toc.querySelectorAll('details[data-chapter]')];
    const shouldOpen = !all.every((el) => el.open);
    all.forEach((el) => {
      el.open = shouldOpen;
      if (shouldOpen) openChapters.add(el.dataset.chapter);
      else openChapters.delete(el.dataset.chapter);
    });
    syncToggleButton();
  });
  toc.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeMenu();
  });
  const menuBtn = $('#menu');
  function setMenu(open, restoreFocus = false) {
    const wasOpen = document.body.classList.contains('menu-open');
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (!open && wasOpen && restoreFocus) menuBtn.focus();
  }
  const closeMenu = (restoreFocus = false) => setMenu(false, restoreFocus);
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $('#scrim').addEventListener('click', () => closeMenu(true));

  // ---------- pages ----------
  // Each canvas costs memory, so a demo mounts only when it comes near the viewport.
  const demoObserver = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    demoObserver.unobserve(target);
    Demo.mount(target, target.dataset.slug);
  }), { rootMargin: '300px' });
  const mountDemos = () => main.querySelectorAll('.demo[data-slug]').forEach((el) => demoObserver.observe(el));

  const tiles = (list) => `<div class="tiles">${list.map((c) => `<a class="tile" href="#/c/${c.slug}"><canvas data-poster="${c.slug}"></canvas><b>${esc(c.name)}</b><span>${esc(c.tagline)}</span></a>`).join('')}</div>`;
  const lessonRows = (list) => `<ul class="rows">${list.map((c) => `<li><a href="#/c/${c.slug}"><b>${esc(c.name)}</b><span>${esc(c.tagline)}</span><small>${esc(c.category)}</small></a></li>`).join('')}</ul>`;
  const previewControl = '<button class="quiet" data-previews>Pause previews</button>';

  function renderHome() {
    main.innerHTML = `<header class="page-head"><h1>Lessons</h1>
        <p class="lead">${concepts.length} game development techniques, each with a simulation you can change. Open any chapter, or <a href="#/learn">follow the roadmap</a>.</p></header>
      ${saved.size ? `<section class="group"><h2>Saved</h2>${lessonRows(concepts.filter((c) => saved.has(c.slug)))}</section>` : ''}
      <section class="featured"><header class="bar"><h2>Try one</h2>${previewControl}<a class="more" href="#/demos">All demos</a></header>${tiles(FEATURED.map((slug) => bySlug[slug]))}</section>
      ${stages.map((stage, index) => `<section class="group" style="--stage: var(--stage-${index + 1})"><h2>${esc(stage.name)}</h2>
        <ul class="rows">${stage.ids.map((id) => `<li><a href="#/chapter/${id}"><b>${esc(chapters[id][0])}</b><span>${esc(chapters[id][1])}</span><small>${lessonsIn(id).length} lessons</small></a></li>`).join('')}</ul></section>`).join('')}
      <p class="page-foot"><a href="../gamedev-superpowers.md" target="_blank">Read everything as Markdown</a></p>`;
    Demo.previews.mount();
  }

  let showingResults = false;
  function renderResults(text) {
    showingResults = true;
    const list = search(text);
    const heading = list.length ? `${list.length} ${list.length === 1 ? 'result' : 'results'} for “${esc(text)}”` : 'Nothing found';
    main.innerHTML = `<header class="page-head"><div class="bar"><h1>${heading}</h1><button class="quiet" type="button" data-clear-search>Clear search</button></div>
      ${list.length ? '' : '<p class="lead">Try describing what you see, such as “flicker” or “hitch”.</p>'}</header>${lessonRows(list)}`;
  }

  function renderLesson(c) {
    main.innerHTML = lesson.html(c);
    mountDemos();
  }

  function renderGallery() {
    main.innerHTML = `<section class="gallery"><header class="page-head bar"><h1>Demos</h1>${previewControl}</header>
      <div class="filters"><input class="field" type="search" placeholder="Filter demos" aria-label="Filter demos">
        <select class="field" aria-label="Chapter"><option value="">All chapters</option>
        ${stages.flatMap((stage) => stage.ids).map((id) => `<option value="${id}">${esc(chapters[id][0])}</option>`).join('')}</select></div>
      <div data-results></div></section>`;
    const [filter, chapter] = main.querySelectorAll('.filters > *');
    function update() {
      Demo.previews.clear();
      const list = concepts.filter((c) => (!chapter.value || chapter.value === c.category_id)
        && [c.name, c.tagline, ...c.symptoms, ...(c.terms || [])].join(' ').toLowerCase().includes(filter.value.trim().toLowerCase()));
      main.querySelector('[data-results]').innerHTML = list.length ? tiles(list) : '<p>No demos match these filters.</p>';
      Demo.previews.mount();
    }
    main.querySelector('.filters').addEventListener('input', update);
    update();
  }

  function renderChapter(id) {
    const [title, summary] = chapters[id];
    main.innerHTML = `<header class="page-head"><h1>${esc(title)}</h1><p class="lead">${esc(summary)}</p></header>
      ${id === 'creativity' ? sparkHtml() : ''}${tiles(lessonsIn(id))}<p class="page-foot">${previewControl}</p>`;
    Demo.previews.mount();
  }

  // ---------- idea dice for the Creativity chapter ----------
  const SPARK_POOLS = {
    constraint: ['One button only', '4-color palette', '10-second loop', 'Single room, no camera scroll', 'Zero text tutorials', 'No direct combat verb', '64×64 pixel viewport', 'Everything decays in 5 seconds'],
    verb: ['Rewind & echo', 'Grapple & sling', 'Paint terrain', 'Swap positions', 'Conduct electricity', 'Herd & steer crowds', 'Draft rules on tiles', 'Bounce off sound waves'],
    twist: ['Your ammo is your health', 'Enemies mirror your inputs', 'The map melts in sunlight', 'You play as the dungeon', 'Light reveals walls but wakes foes', 'Every upgrade adds a new hazard', 'Time moves only while airborne', 'Physics props never despawn'],
  };
  const sparkLessons = concepts.filter((c) => !['history', 'creativity'].includes(c.category_id));
  const spark = { picks: [0, 1, 2, 0], locked: [false, false, false, false] };
  const sparkSlots = () => [
    ['Constraint', SPARK_POOLS.constraint[spark.picks[0]]],
    ['Core verb', SPARK_POOLS.verb[spark.picks[1]]],
    ['Rule twist', SPARK_POOLS.twist[spark.picks[2]]],
    ['Technique', sparkLessons[spark.picks[3]].name],
  ];
  function sparkHtml() {
    const { slug, name } = sparkLessons[spark.picks[3]];
    return `<section class="spark" data-spark><header class="bar"><h2>Idea dice</h2><button class="button" data-spark-roll>Roll</button><button class="button" data-spark-copy>Copy</button></header>
      <div class="spark-slots">${sparkSlots().map(([label, value], i) => `<button data-spark-lock="${i}" aria-pressed="${spark.locked[i]}"><small>${label}${spark.locked[i] ? ', kept' : ''}</small>${esc(value)}</button>`).join('')}</div>
      <p class="meta">Click a card to keep it on the next roll. Start with <a href="#/c/${slug}">${esc(name)}</a>.</p></section>`;
  }
  function rollSpark() {
    const sizes = [...Object.values(SPARK_POOLS), sparkLessons].map((pool) => pool.length);
    spark.picks = spark.picks.map((pick, i) => (spark.locked[i] ? pick : Math.floor(Math.random() * sizes[i])));
  }
  const refreshSpark = () => { main.querySelector('[data-spark]').outerHTML = sparkHtml(); };

  // ---------- bookshelf: curated library plus every book a lesson cites ----------
  const FREE = /gameprogrammingpatterns\.com|developer\.nvidia\.com\/gpugems|pbr-book\.org|learnopengl\.com|natureofcode\.com|redblobgames|gafferongames|raytracing\.github\.io|thebookofshaders\.com/;
  let books;
  function shelf() {
    if (books) return books;
    const key = (title) => title.toLowerCase().replace(/\(.*?\)|[^a-z0-9]/g, '').slice(0, 36), index = new Map();
    books = [];
    const add = (book) => { books.push(book); index.set(key(book.title), book); return book; };
    library.forEach((book) => add({ ...book, cited: [...book.cited], where: {} }));
    for (const c of concepts) for (const r of c.refs) {
      if (r.kind !== 'book') continue;
      const curated = library.find(({ id }) => id === r.bookId);
      const book = index.get(key(r.title)) || (curated && index.get(key(curated.title)))
        || add({ title: r.title, by: r.by, year: r.year, publisher: r.venue || '', url: r.url, blurb: r.why, cited: [], where: {} });
      if (!book.cited.includes(c.slug)) book.cited.push(c.slug);
      if (r.where) book.where[c.slug] = r.where;
    }
    for (const book of books) book.free = FREE.test(book.url || '') || /free online|free to read/i.test(book.publisher || '');
    return books;
  }
  const resources = Handbook.resources(main, { esc, inline, refHtml, engines, shelf, KIND });

  // ---------- routing ----------
  const RESOURCES = ['sources', 'symptoms', 'library', 'cases'];
  function route() {
    showingResults = false;
    const [view, arg, extra] = currentRoute();
    learn.stop();
    Demo.previews.clear();
    demoObserver.disconnect();
    closeSuggestions();
    document.body.classList.remove('noscroll');
    const tab = view === 'study' ? 'learn' : view === 'library' || view === 'cases' ? 'sources' : ['learn', 'demos', 'symptoms', 'sources'].includes(view) ? view : 'lessons';
    document.body.classList.toggle('with-toc', !q.value && tab === 'lessons');
    document.querySelectorAll('.views a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.view === tab));
    renderToc();
    if (view === 'study' && bySlug[arg]) { learn.study(bySlug[arg], extra); return mountDemos(); }
    if (view === 'learn') return learn.roadmap(arg);
    if (RESOURCES.includes(view)) return resources(view, arg, extra);
    if (q.value) return renderResults(q.value);
    if (view === 'c' && bySlug[arg]) return renderLesson(bySlug[arg]);
    if (view === 'chapter' && Object.hasOwn(chapters, arg)) return renderChapter(arg);
    if (view === 'demos') return renderGallery();
    renderHome();
  }

  // ---------- actions ----------
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('on');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('on'), 1400);
  }
  const primarySource = (c) => c.refs.find((r) => r.first) || c.refs[0];
  const COPY = {
    spec: (c) => c.prompt,
    cite(c) {
      const { title, url, by, year, where } = primarySource(c);
      return `### ${c.name}: ${c.tagline}\n${c.prompt}\n- Primary source: [${title}](${url}), ${[by, year].filter(Boolean).join(', ')}${where ? ` (${where})` : ''}.`;
    },
    brief(c) {
      const { title, url, by, year } = primarySource(c);
      const pitfalls = lesson.section(c, 'Common mistakes') || lesson.section(c, 'Common myths');
      return [`Implement: ${c.name} (${c.tagline})`, `Spec: ${c.prompt}`, `${engines.names[engines.current]}: ${c.engines[engines.current]}`,
        `If the game targets VR: ${c.vr}`, `Pitfalls: ${pitfalls.replace(/\s+/g, ' ')}`, Demo.tunedText(c.slug),
        c.avoid && `Before building it, check it fits: ${c.avoid}`,
        c.symptoms.length ? `Done when these symptoms are gone: ${c.symptoms.join('; ')}.` : 'Done when the demo behaves as described in the spec.',
        c.verify && `Check it worked: ${c.verify}`,
        `Reference: ${title} (${[by, year].filter(Boolean).join(', ')}) ${url}`].filter(Boolean).join('\n');
    },
  };
  const COPY_LABELS = { brief: 'Agent brief copied', spec: 'Specification copied', cite: 'Citation copied' };
  function fallbackCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
  function copy(text, button, message = 'Copied') {
    const done = () => {
      toast(message);
      if (!button) return;
      button.dataset.label ||= button.textContent;
      clearTimeout(button._copyTimer);
      button.textContent = 'Copied';
      button.setAttribute('data-copied', '');
      button._copyTimer = setTimeout(() => {
        button.textContent = button.dataset.label;
        button.removeAttribute('data-copied');
      }, 1500);
    };
    const fail = () => toast('Copy failed');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, () => (fallbackCopy(text) ? done() : fail()));
    } else if (fallbackCopy(text)) done();
    else fail();
  }

  function syncDisclosureToggle() {
    const btn = main.querySelector('[data-toggle-details]');
    if (!btn) return;
    const all = [...main.querySelectorAll('.disclosures > details')];
    const allOpen = all.length > 0 && all.every((d) => d.open);
    btn.textContent = allOpen ? 'Collapse all' : 'Expand all';
    btn.setAttribute('aria-expanded', String(allOpen));
  }

  function setEngine(key) {
    engines.current = key;
    localStorage.setItem('gfg.engine', key);
    main.querySelectorAll('.engine').forEach((el) => { el.outerHTML = lesson.engineHtml(bySlug[el.dataset.slug]); });
    main.querySelectorAll('[data-note]').forEach((el) => {
      el.innerHTML = inline(bySlug[el.dataset.note].engines[key]);
      el.previousElementSibling.textContent = `${engines.names[key]} checklist`;
    });
  }

  function toggleSaved(button) {
    const slug = button.dataset.saveLesson, on = !saved.has(slug);
    if (on) saved.add(slug); else saved.delete(slug);
    localStorage.setItem('gfg.savedLessons', JSON.stringify([...saved]));
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? 'Saved' : 'Save';
  }

  main.addEventListener('toggle', ({ target }) => {
    if (target.matches?.('.disclosures > details')) syncDisclosureToggle();
  }, true);

  main.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (!button) return;
    const { dataset } = button;
    if (dataset.copy) copy(COPY[dataset.copy](bySlug[dataset.slug]), button, COPY_LABELS[dataset.copy]);
    else if ('clearSearch' in dataset) { q.value = ''; closeSuggestions(); route(); q.focus(); }
    else if ('toggleDetails' in dataset) {
      const all = [...main.querySelectorAll('.disclosures > details')];
      const shouldOpen = !all.every((d) => d.open);
      all.forEach((d) => { d.open = shouldOpen; });
      syncDisclosureToggle();
    }
    else if (dataset.saveLesson) toggleSaved(button);
    else if (dataset.eng) { setEngine(dataset.eng); main.querySelector(`[data-eng="${dataset.eng}"]`).focus(); }
    else if ('reset' in dataset && confirm('Clear quiz results and XP on this device?')) { learn.reset(); route(); }
    else if ('sparkLock' in dataset) { spark.locked[dataset.sparkLock] = !spark.locked[dataset.sparkLock]; refreshSpark(); }
    else if ('sparkRoll' in dataset) { rollSpark(); refreshSpark(); }
    else if ('sparkCopy' in dataset) copy(`Game idea\n${sparkSlots().map(([label, value]) => `- ${label}: ${value}`).join('\n')}`, button, 'Idea copied');
  });
  main.addEventListener('change', ({ target }) => { if (target.matches('[data-note-engine]')) setEngine(target.value); });

  // ---------- search suggestions ----------
  let options = [], selected = -1;
  function closeSuggestions() {
    suggestions.hidden = true;
    q.setAttribute('aria-expanded', 'false');
    q.removeAttribute('aria-activedescendant');
    options = [];
    selected = -1;
  }
  function suggest() {
    const text = q.value.trim();
    if (!text) return closeSuggestions();
    const has = (s) => s.toLowerCase().includes(text.toLowerCase());
    options = [
      ...search(text).slice(0, 6).map((c) => ({ href: `#/c/${c.slug}`, title: c.name, note: c.tagline })),
      ...concepts.flatMap((c) => c.symptoms.filter(has).map((s) => ({ href: `#/c/${c.slug}`, title: s, note: c.name }))).slice(0, 3),
      ...shelf().filter((b) => has(`${b.title} ${b.by}`)).slice(0, 2).map((b) => ({ href: `#/library/${encodeURIComponent(b.title)}`, title: b.title, note: b.by })),
      { title: `All results for “${text}”`, note: '' },
    ];
    selected = -1;
    suggestions.innerHTML = options.map(({ title, note }, i) => `<button role="option" id="option-${i}" tabindex="-1">${esc(title)}<span>${esc(note)}</span></button>`).join('');
    suggestions.hidden = false;
    q.setAttribute('aria-expanded', 'true');
  }
  function choose(option) {
    if (option?.href) {
      q.value = '';
      if (location.hash === option.href) route(); else location.hash = option.href;
      return;
    }
    if (location.hash !== '#/') history.replaceState(null, '', '#/');
    route();
    window.scrollTo(0, 0);
  }
  suggestions.addEventListener('mousedown', (e) => {
    const option = e.target.closest('[role=option]');
    if (!option) return;
    e.preventDefault();
    choose(options[[...suggestions.children].indexOf(option)]);
  });
  let typing;
  q.addEventListener('input', () => {
    clearTimeout(typing);
    if (!q.value.trim() && showingResults) { closeSuggestions(); route(); return; }
    typing = setTimeout(suggest, 80);
  });
  q.addEventListener('focus', suggest);
  q.addEventListener('blur', closeSuggestions);
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!suggestions.hidden) closeSuggestions();
      else if (q.value) { q.value = ''; if (showingResults) route(); }
      else q.blur();
      return;
    }
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(typing); choose(options[selected]); q.blur(); }
    const direction = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!direction || !options.length) return;
    e.preventDefault();
    selected = (selected + direction + options.length) % options.length;
    q.setAttribute('aria-activedescendant', `option-${selected}`);
    [...suggestions.children].forEach((option, i) => option.setAttribute('aria-selected', String(i === selected)));
    suggestions.children[selected].scrollIntoView({ block: 'nearest' });
  });

  const closeMenus = (except) => document.querySelectorAll(':is(.demo-more, .options)[open]').forEach((menu) => { if (!menu.contains(except)) menu.open = false; });
  document.addEventListener('click', (e) => closeMenus(e.target));
  document.addEventListener('keydown', (e) => {
    const editing = /INPUT|SELECT|TEXTAREA|CANVAS/.test(document.activeElement.tagName);
    if (e.key === 'Escape') { closeMenu(true); closeMenus(); closeSuggestions(); }
    if (editing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); q.focus(); }
    const direction = { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key];
    if (direction) main.querySelector(`[data-step="${direction}"]`)?.click();
  });
  window.addEventListener('hashchange', () => { q.value = ''; route(); window.scrollTo(0, 0); });
  route();
})();
