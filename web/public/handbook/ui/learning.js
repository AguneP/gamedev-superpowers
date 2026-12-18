window.Handbook ||= {};
Handbook.learning = function (main, esc) {
  // Storage can be blocked (private windows, strict settings); progress then lasts for the page view only.
  const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }};
  const {concepts, chapters, questions, stages} = DATA;
  const known = new Set(concepts.map(c => c.slug));
  const saved = key => new Set(JSON.parse(store.get(key) || '[]').filter(s => known.has(s)));
  const passed = saved('gfg.passed'), review = saved('gfg.review');
  const group = id => concepts.filter(c => c.category_id === id);
  const pending = c => !passed.has(c.slug) && !review.has(c.slug);
  const route = (c, reviewing=false) => '#/study/'+c.slug+(reviewing?'/review':'');
  const label = id => esc(chapters[id][0]);
  const stageOf = id => {
    const idx = stages.findIndex(s => s.ids.includes(id));
    return idx >= 0 ? {index: idx, name: stages[idx].name, tone: String((idx % 6) + 1)} : {index: 0, name: '', tone: '1'};
  };
  const ICONS = {
    arrow: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9M9 4.5 12.5 8 9 11.5"/></svg>',
    back: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M12.5 8h-9M7 4.5 3.5 8 7 11.5"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>',
    cross: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5"/></svg>',
    sliders: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.5h11M2.5 11.5h11"/><circle cx="6" cy="4.5" r="1.5" class="solid"/><circle cx="10.5" cy="11.5" r="1.5" class="solid"/></svg>',
    ext: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 3.5h6v6M12.5 3.5 6 10M9.5 12.5h-6v-6"/></svg>',
  };
  let timed = store.get('gfg.timed') === 'true';
  let seconds = Math.max(1,Math.min(3600,Math.round(Number(store.get('gfg.seconds')) || 45)));
  let interval;
  function stop() { clearInterval(interval); }
  function save() {
    store.set('gfg.passed', JSON.stringify([...passed]));
    store.set('gfg.review', JSON.stringify([...review]));
    document.querySelectorAll('[data-xp]').forEach(el => el.textContent = passed.size * 10 + ' XP');
  }
  function shuffle(order) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i],order[j]] = [order[j],order[i]];
    }
    return order;
  }
  const deckKey = 'gfg.random';
  let deck = JSON.parse(sessionStorage.getItem(deckKey) || 'null');
  if (deck && !deck.remaining.every(s=>known.has(s))) deck=null;
  const randomRoute = () => '#/study/'+deck.remaining[0]+'/random';
  function startRandom(pool, title) {
    deck={remaining:shuffle(pool.map(c=>c.slug)),total:pool.length,correct:0,title};
    sessionStorage.setItem(deckKey,JSON.stringify(deck));
    location.hash=randomRoute();
  }
  function randomResult(correct) {
    deck.remaining.shift();
    if(correct) deck.correct++;
    if (!deck.remaining.length) {
      sessionStorage.removeItem(deckKey);
      return `<a class="button primary go" href="#/learn"><span>Shuffle complete, ${deck.correct}/${deck.total} correct</span>${ICONS.arrow}</a>`;
    }
    sessionStorage.setItem(deckKey,JSON.stringify(deck));
    return `<a class="button primary go" href="${randomRoute()}"><span>Next random lesson</span>${ICONS.arrow}</a>`;
  }
  const variants = JSON.parse(store.get('gfg.variants') || '{}');
  function bank(slug) {
    const base = questions[slug];
    return [base, ...(base.practice || [])];
  }
  function quiz(c) {
    const items = bank(c.slug);
    const index = (variants[c.slug] || 0) % items.length;
    const {question, answers} = items[index];
    const order = shuffle([0,1,2]);
    return `<section class="quiz" data-quiz="${c.slug}" data-index="${index}">
      <div class="quiz-head">
        <p class="kicker">${esc(c.name)} · Quick check</p>
        <h3 tabindex="-1">${esc(question)}</h3>
        <p class="instruction">Choose one answer · Press <kbd>1</kbd>–<kbd>3</kbd> · Your first choice counts.</p>
      </div>
      <div class="choices">${order.map((id, pos) => `<button data-answer="${id}"><kbd class="choice-key" aria-hidden="true">${pos+1}</kbd><span class="choice-text">${esc(answers[id])}</span></button>`).join('')}</div>
      <div class="feedback" role="status" tabindex="-1"></div></section>`;
  }
  function onward(c, reviewing) {
    const list = reviewing ? concepts.filter(x=>review.has(x.slug)) : group(c.category_id);
    const after = concepts.indexOf(c);
    const eligible = list.filter(x => x!==c && (reviewing || pending(x)));
    const follow = eligible.find(x => concepts.indexOf(x)>after) || eligible[0];
    if (follow) return `<a class="button primary go" href="${route(follow,reviewing)}"><span>Next: ${esc(follow.name)}</span>${ICONS.arrow}</a>`;
    if (review.size) return `<a class="button primary go" href="#/learn/review"><span>Review mistakes</span>${ICONS.arrow}</a>`;
    const next = concepts.find(pending);
    return next ? `<a class="button primary go" href="#/learn/${next.category_id}"><span>Continue: ${label(next.category_id)}</span>${ICONS.arrow}</a>` :
      `<a class="button primary go" href="#/learn"><span>All lessons complete</span>${ICONS.arrow}</a>`;
  }
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/INPUT|SELECT|TEXTAREA|CANVAS/.test(document.activeElement?.tagName || '')) return;
    const session = main.querySelector('.study-session');
    if (!session) return;
    const phase = session.dataset.phase;
    if (phase === 'question' && ['1', '2', '3'].includes(e.key)) {
      const choice = session.querySelectorAll('.choices button[data-answer]')[Number(e.key) - 1];
      if (choice && !choice.disabled) { e.preventDefault(); choice.click(); }
    } else if (phase === 'result' && e.key === 'Enter') {
      const active = document.activeElement;
      if (active && active !== document.body && !active.classList.contains('feedback') && !active.classList.contains('go')) return;
      const next = session.querySelector('.feedback .go');
      if (next) { e.preventDefault(); next.click(); }
    }
  });
  main.addEventListener('click', e => {
    const button = e.target.closest('[data-answer]');
    if (!button || button.disabled) return;
    const box = button.closest('[data-quiz]');
    if(box.dataset.locked) return;
    box.dataset.locked = 'true';
    const slug = box.dataset.quiz, c = concepts.find(x=>x.slug===slug);
    const correct = button.dataset.answer === '0', earned = correct && !passed.has(slug);
    for (const choice of box.querySelectorAll('[data-answer]')) {
      choice.disabled = true;
      const right = choice.dataset.answer === '0';
      if (choice !== button && !right) continue;
      choice.classList.add(right?'right':'miss');
      const marker = document.createElement('small');
      marker.textContent = right && !correct ? 'Correct answer' : 'Your answer';
      choice.append(marker);
    }
    const items = bank(slug), index = Number(box.dataset.index), item = items[index];
    // Keep the missed question active until it is answered correctly.
    variants[slug] = correct ? (index + 1) % items.length : index;
    store.set('gfg.variants',JSON.stringify(variants));
    if (correct) { passed.add(slug); review.delete(slug); }
    else review.add(slug);
    save();
    const session = box.closest('.study-session');
    session.dataset.phase='result';
    session.querySelector('.phase').textContent='Answer';
    box.querySelector('.instruction').hidden = true;
    const feedback = box.querySelector('.feedback');
    feedback.classList.add(correct?'success':'incorrect');
    feedback.innerHTML = `<div class="verdict">${correct ? ICONS.check : ICONS.cross}<strong>${correct ? 'Correct'+(earned?', +10 XP':'') : 'Not quite'}</strong></div>
      <p>${esc(item.why)}</p>
      <div class="actions">${session.dataset.random==='true' ? randomResult(correct) : onward(c,session.dataset.review==='true')}
      ${correct && items.length>1 && session.dataset.random!=='true' ? '<button class="button" data-another>Another question</button>' : ''}
      ${correct ? '' : '<a class="button" href="#/learn/review">Review mistakes</a>'}
      <a class="quiet ref-link" href="/lessons/${c.slug}/">Full reference</a></div>`;
    const another = feedback.querySelector('[data-another]');
    if (another) another.onclick = () => {
      session.dataset.phase='question';
      session.querySelector('.phase').textContent='Practice';
      box.outerHTML=quiz(c);
      session.querySelector('h3').focus();
    };
    feedback.focus({preventScroll:true});
    if(feedback.getBoundingClientRect().bottom>innerHeight) feedback.scrollIntoView({block:'end'});
  });
  function study(c, mode) {
    const reviewing=mode==='review', random=mode==='random';
    if(random && deck?.remaining[0]!==c.slug) {
      location.replace(deck?.remaining.length ? randomRoute() : '#/learn');
      return;
    }
    const unit = c.category_id, list = group(unit), stage = stageOf(unit);
    const pos = random ? deck.total - deck.remaining.length + 1 : list.indexOf(c) + 1;
    const total = random ? deck.total : list.length;
    store.set('gfg.unit',unit);
    main.innerHTML = `<section class="study-session" data-stage="${reviewing ? 'review' : stage.tone}" data-random="${random}" data-review="${reviewing}" data-phase="read">
      <div class="session-top">
        <a class="session-back" href="#/learn/${reviewing?'review':unit}">${ICONS.back}<span>${reviewing?'Review mistakes':label(unit)}</span></a>
        <div class="session-pos">
          <span>${random ? `${esc(deck.title)}, ${pos} of ${total}` : `Lesson ${pos} of ${total}`}</span>
          <progress class="session-bar" max="${total}" value="${pos}" aria-hidden="true"></progress>
        </div>
        <div class="phase-steps" aria-hidden="true">
          <span data-p="read">Read</span>
          <span data-p="question">Quiz</span>
          <span data-p="result">Answer</span>
        </div>
        <span class="phase">Read</span>
        <b class="xp-pill" data-xp>${passed.size*10} XP</b>
      </div>
      <div class="reading">
        ${timed ? `<div class="clock"><b role="timer"></b><progress max="${seconds}" value="${seconds}" aria-label="Reading time remaining"></progress>
          <button class="button" data-pause-clock>Pause timer</button></div>` : ''}
        <header class="reading-head">
          <p class="kicker">${reviewing ? 'Review queue' : esc(stage.name)} · ${label(unit)}</p>
          <h1>${esc(c.name)}</h1>
          <p class="tagline">${c.taglineHtml ?? esc(c.tagline)}</p>
        </header>
        <p class="lead">${c.textHtml ?? esc(c.text)}</p>
        <div class="demo" data-slug="${c.slug}"></div>
        ${c.code ? `<section class="apply-card">
          <h2>Core implementation</h2>
          <pre><code>${esc(c.code)}</code></pre>
        </section>` : ''}
        <div class="actions reading-foot">
          <button class="button primary go" data-ready><span>Go to the question</span>${ICONS.arrow}</button>
          <a class="button ref-link" href="/lessons/${c.slug}/"><span>${c.deepDive ? 'Read full first-principles deep dive' : 'Read full lesson & sources'}</span>${ICONS.ext}</a>
        </div>
      </div></section>`;
    const root = main.querySelector('.study-session');
    function showQuestion(expired) {
      stop();
      if(!root.isConnected || root.dataset.phase!=='read') return;
      document.body.classList.remove('noscroll');
      root.dataset.phase='question';
      root.querySelector('.phase').textContent=expired?'Reading time is up':'Question';
      root.querySelector('.reading').outerHTML=quiz(c);
      window.scrollTo(0,0);
      root.querySelector('h3').focus({preventScroll:true});
    }
    root.querySelectorAll('[data-ready]').forEach(b=>b.onclick=()=>showQuestion(false));
    if (!timed) return;
    const clock = root.querySelector('.clock'), pause = clock.querySelector('button');
    let remaining=seconds*1000, deadline=performance.now()+remaining, paused=false;
    function tick() {
      if(!root.isConnected) return stop();
      if(paused) return;
      remaining=Math.max(0,deadline-performance.now());
      if(!remaining) return showQuestion(true);
      const n=Math.ceil(remaining/1000);
      clock.querySelector('b').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0')+' left';
      clock.querySelector('progress').value=remaining/1000;
      clock.classList.toggle('low',n<=5);
    }
    pause.onclick=()=>{
      if(!paused) tick();
      paused=!paused;
      if(!paused) deadline=performance.now()+remaining;
      pause.textContent=paused?'Resume timer':'Pause timer';
    };
    interval=setInterval(tick,100);
    tick();
  }
  function roadmap(arg) {
    const active = concepts.find(pending);
    const last=store.get('gfg.unit');
    const unit = Object.hasOwn(chapters,arg) ? arg :
      (Object.hasOwn(chapters,last) && group(last).some(pending) ? last : active?.category_id || concepts[0].category_id);
    const reviewing=arg==='review';
    const list=reviewing ? concepts.filter(c=>review.has(c.slug)) : group(unit);
    const target=(reviewing ? list[0] : list.find(pending)) || list.find(c=>review.has(c.slug));
    const doneIn = lessons => lessons.filter(c=>passed.has(c.slug)).length;
    const count=lessons=>`${doneIn(lessons)}/${lessons.length}`;
    const status=c=>review.has(c.slug)?'Review':passed.has(c.slug)?'Done':c===target?'Next':'';
    const stage = stageOf(unit);
    const unitDone = doneIn(list);
    const unitComplete = !reviewing && list.length > 0 && unitDone === list.length;
    const pct = Math.round((passed.size / concepts.length) * 100);
    const resume=deck?.remaining.length ? `<a class="button shuffle-resume" href="${randomRoute()}">Resume shuffle, ${deck.remaining.length} left</a>` : '';
    const start=target
      ? `<a href="${route(target,reviewing)}" class="button primary go"><span>${reviewing||review.has(target.slug)?'Review':list.some(c=>passed.has(c.slug))?'Continue':'Start'}: ${esc(target.name)}</span>${ICONS.arrow}</a>`
      : active ? `<a class="button primary go" href="#/learn/${active.category_id}"><span>Continue: ${label(active.category_id)}</span>${ICONS.arrow}</a>` : '<span class="complete-badge">All lessons complete</span>';
    main.innerHTML = `<section class="roadmap">
      <header class="page-head roadmap-head">
        <div class="roadmap-title">
          <h1>Roadmap</h1>
          <p class="lead">Read a lesson, play with its demo, then answer one question.</p>
        </div>
        <div class="course">
          <div class="course-bar">
            <progress aria-label="Course completion" value="${passed.size}" max="${concepts.length}"></progress>
            <span><strong>${passed.size}</strong> of ${concepts.length} lessons (${pct}%)</span>
          </div>
          <div class="course-pills">
            <b class="xp-pill" data-xp>${passed.size*10} XP</b>
            ${review.size ? `<a class="review-pill" href="#/learn/review" ${reviewing ? 'aria-current="page"' : ''}>${review.size} to review</a>` : ''}
          </div>
        </div>
      </header>
      <div class="path-grid">
      <select class="unit-picker field" aria-label="Chapter">
        ${reviewing ? '<option selected disabled>Review mistakes</option>' : ''}
        ${stages.map(stage=>`<optgroup label="${esc(stage.name)}">${stage.ids.map(key=>
          `<option value="${key}" ${!reviewing && unit===key?'selected':''}>${label(key)}, ${count(group(key))}</option>`).join('')}</optgroup>`).join('')}
      </select>
      <nav class="toc" aria-label="Chapters">${stages.map((st, idx)=>`<h2 data-stage="${(idx % 6) + 1}">${esc(st.name)}</h2>${st.ids.map(key=>{
        const lessons = group(key), done = doneIn(lessons);
        return `<a href="#/learn/${key}" data-stage="${(idx % 6) + 1}" ${!reviewing && unit===key?'aria-current="page"':''} ${done===lessons.length?'data-complete="true"':''}><span>${label(key)}</span><small>${done}/${lessons.length}</small></a>`;
      }).join('')}`).join('')}</nav>
      <div class="trail" data-stage="${reviewing ? 'review' : stage.tone}">
        <header class="trail-head" ${unitComplete ? 'data-complete="true"' : ''}>
          <div class="trail-kicker">
            <span class="stage-tag">${reviewing ? 'Spaced review' : `Stage ${stage.index + 1} · ${esc(stage.name)}`}</span>
            <span class="unit-stat">${reviewing ? `${list.length} remaining` : `${unitDone} of ${list.length} done`}</span>
          </div>
          <h2>${reviewing?'Review mistakes':label(unit)}</h2>
          <p class="meta">${reviewing?'Answer correctly to remove a lesson from this list.':esc(chapters[unit][1])}</p>
          ${!reviewing ? `<progress class="unit-progress" aria-label="Chapter completion" value="${unitDone}" max="${list.length}"></progress>` : ''}
          <div class="actions">${start}${resume}
            <details class="options"><summary class="button">${ICONS.sliders}<span>Options</span></summary><div class="options-panel">
              <div class="opt-group">
                <span class="opt-label">Reading pace</span>
                <div class="segments" aria-label="Reading mode"><button data-mode="free">Own pace</button><button data-mode="timed">Timed</button></div>
                <label class="duration"><input class="field" type="number" inputmode="numeric" min="1" max="3600" step="1" value="${seconds}"> seconds to read</label>
              </div>
              <div class="opt-group">
                <span class="opt-label">Shuffle practice</span>
                <div class="shuffle-tools"><select class="field" aria-label="Shuffle lessons from" data-pool>
                  ${list.length ? `<option value="unit">${reviewing?'Review mistakes':label(unit)}</option>`:''}<option value="all">All chapters</option></select>
                  <button class="button" data-shuffle>Shuffle</button></div>
              </div>
            </div></details></div>
        </header>
        ${list.length ? `<ol class="steps">${list.map((c,i)=>{
          const st = status(c);
          return `<li><a href="${route(c,reviewing)}" class="step" data-status="${st}">
            <b aria-hidden="true">${st === 'Done' ? ICONS.check : i + 1}</b>
            <span class="step-body"><strong>${esc(c.name)}</strong><span class="step-tag">${c.taglineHtml ?? esc(c.tagline)}</span></span>
            <small>${st}</small></a></li>`;
        }).join('')}</ol>` : `<div class="empty-state"><strong>No mistakes to review.</strong><p>Every missed question has been cleared. Jump back into the course to keep going.</p><a class="button primary" href="#/learn/${active ? active.category_id : concepts[0].category_id}"><span>Back to roadmap</span>${ICONS.arrow}</a></div>`}
        <p class="page-foot">${review.size && !reviewing ? `<a href="#/learn/review">Review ${review.size} ${review.size===1?'mistake':'mistakes'}</a>` : ''}
          ${passed.size || review.size ? '<button class="quiet" data-reset>Reset progress</button>' : ''}</p>
      </div></div></section>`;
    main.querySelector('[data-shuffle]').onclick=()=>{
      const all=main.querySelector('[data-pool]').value==='all';
      startRandom(all?concepts:list,all?'All chapters':reviewing?'Review mistakes':chapters[unit][0]);
    };
    const duration=main.querySelector('.duration'), input=duration.querySelector('input');
    function syncMode() {
      main.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.mode==='timed')===timed)));
      duration.hidden=!timed;
    }
    main.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
      timed=b.dataset.mode==='timed';
      store.set('gfg.timed',String(timed));
      syncMode();
    });
    input.oninput=()=>{
      if(!input.value || !input.validity.valid) return;
      seconds=input.valueAsNumber;
      store.set('gfg.seconds',seconds);
    };
    input.onchange=()=>{input.value=seconds;};
    syncMode();
    main.querySelector('.unit-picker').onchange=e=>{location.hash='#/learn/'+e.target.value;};
  }
  return {roadmap,study,stop,passed,reset(){for(const slug of Object.keys(variants)) delete variants[slug]; localStorage.removeItem('gfg.variants'); passed.clear(); review.clear(); deck=null; sessionStorage.removeItem(deckKey); localStorage.removeItem('gfg.unit'); save();}};
};
