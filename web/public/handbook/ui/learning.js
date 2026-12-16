window.Handbook ||= {};
Handbook.learning = function (main, esc) {
  const {concepts, chapters, questions, stages} = DATA;
  const known = new Set(concepts.map(c => c.slug));
  const saved = key => new Set(JSON.parse(localStorage.getItem(key) || '[]').filter(s => known.has(s)));
  const passed = saved('gfg.passed'), review = saved('gfg.review');
  const group = id => concepts.filter(c => c.category_id === id);
  const pending = c => !passed.has(c.slug) && !review.has(c.slug);
  const route = (c, reviewing=false) => '#/study/'+c.slug+(reviewing?'/review':'');
  const label = id => esc(chapters[id][0]);
  let timed = localStorage.getItem('gfg.timed') === 'true';
  let seconds = Math.max(1,Math.min(3600,Math.round(Number(localStorage.getItem('gfg.seconds')) || 45)));
  let interval;
  function stop() { clearInterval(interval); }
  function save() {
    localStorage.setItem('gfg.passed', JSON.stringify([...passed]));
    localStorage.setItem('gfg.review', JSON.stringify([...review]));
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
      return `<a class="button primary go" href="#/learn">Shuffle complete, ${deck.correct}/${deck.total} correct</a>`;
    }
    sessionStorage.setItem(deckKey,JSON.stringify(deck));
    return `<a class="button primary go" href="${randomRoute()}">Next random lesson</a>`;
  }
  const variants = JSON.parse(localStorage.getItem('gfg.variants') || '{}');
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
      <h3 tabindex="-1">${esc(question)}</h3><p class="instruction">Choose one answer. Your first choice counts.</p>
      <div class="choices">${order.map(id => `<button data-answer="${id}"><span>${esc(answers[id])}</span></button>`).join('')}</div>
      <div class="feedback" role="status" tabindex="-1"></div></section>`;
  }
  function onward(c, reviewing) {
    const list = reviewing ? concepts.filter(x=>review.has(x.slug)) : group(c.category_id);
    const after = concepts.indexOf(c);
    const eligible = list.filter(x => x!==c && (reviewing || pending(x)));
    const follow = eligible.find(x => concepts.indexOf(x)>after) || eligible[0];
    if (follow) return `<a class="button primary go" href="${route(follow,reviewing)}">Next: ${esc(follow.name)}</a>`;
    if (review.size) return '<a class="button primary go" href="#/learn/review">Review mistakes</a>';
    const next = concepts.find(pending);
    return next ? `<a class="button primary go" href="#/learn/${next.category_id}">Continue: ${label(next.category_id)}</a>` :
      '<a class="button primary go" href="#/learn">All lessons complete</a>';
  }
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
    localStorage.setItem('gfg.variants',JSON.stringify(variants));
    if (correct) { passed.add(slug); review.delete(slug); }
    else review.add(slug);
    save();
    const session = box.closest('.study-session');
    session.dataset.phase='result';
    session.querySelector('.phase').textContent='Answer';
    box.querySelector('.instruction').hidden = true;
    const feedback = box.querySelector('.feedback');
    feedback.classList.add(correct?'success':'incorrect');
    feedback.innerHTML = `<strong>${correct ? 'Correct'+(earned?', +10 XP':'') : 'Not quite'}</strong>
      <p>${esc(item.why)}</p>
      <div class="actions">${session.dataset.random==='true' ? randomResult(correct) : onward(c,session.dataset.review==='true')}
      ${correct && items.length>1 && session.dataset.random!=='true' ? '<button class="button" data-another>Another question</button>' : ''}
      ${correct ? '' : '<a class="button" href="#/learn/review">Review mistakes</a>'}</div>`;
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
    const unit = c.category_id, list = group(unit);
    localStorage.setItem('gfg.unit',unit);
    main.innerHTML = `<section class="study-session" data-random="${random}" data-review="${reviewing}" data-phase="read">
      <div class="session-top"><a href="#/learn/${reviewing?'review':unit}">${reviewing?'Review mistakes':label(unit)}</a>
        <span>${random ? `${esc(deck.title)}, ${deck.total-deck.remaining.length+1} of ${deck.total}` : `Lesson ${list.indexOf(c)+1} of ${list.length}`}</span>
        <span class="phase">Read</span><b data-xp>${passed.size*10} XP</b></div>
      <div class="reading">
        ${timed ? `<div class="clock"><b role="timer"></b><progress max="${seconds}" value="${seconds}" aria-label="Reading time remaining"></progress>
          <button class="button" data-pause-clock>Pause timer</button></div>` : ''}
        <h1>${esc(c.name)}</h1><p class="lead">${esc(c.text)}</p>
        <div class="demo" data-slug="${c.slug}"></div>
        <h2>How to apply it</h2><p>${esc(c.prompt)}</p>
        <div class="actions"><button class="button primary go" data-ready>Go to the question</button></div>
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
    const last=localStorage.getItem('gfg.unit');
    const unit = Object.hasOwn(chapters,arg) ? arg :
      (Object.hasOwn(chapters,last) && group(last).some(pending) ? last : active?.category_id || concepts[0].category_id);
    const reviewing=arg==='review';
    const list=reviewing ? concepts.filter(c=>review.has(c.slug)) : group(unit);
    const target=(reviewing ? list[0] : list.find(pending)) || list.find(c=>review.has(c.slug));
    const count=lessons=>`${lessons.filter(c=>passed.has(c.slug)).length}/${lessons.length}`;
    const status=c=>review.has(c.slug)?'Review':passed.has(c.slug)?'Done':c===target?'Next':'';
    const resume=deck?.remaining.length ? `<a class="button shuffle-resume" href="${randomRoute()}">Resume shuffle, ${deck.remaining.length} left</a>` : '';
    const start=target
      ? `<a href="${route(target,reviewing)}" class="button primary go">${reviewing||review.has(target.slug)?'Review':list.some(c=>passed.has(c.slug))?'Continue':'Start'}: ${esc(target.name)}</a>`
      : active ? `<a class="button primary go" href="#/learn/${active.category_id}">Continue: ${label(active.category_id)}</a>` : '<b>All lessons complete</b>';
    main.innerHTML = `<section class="roadmap">
      <header class="page-head"><h1>Roadmap</h1><p class="lead">Read a lesson, play with its demo, then answer one question.</p>
        <p class="course"><progress aria-label="Course completion" value="${passed.size}" max="${concepts.length}"></progress>
          <span>${passed.size} of ${concepts.length} lessons, <b data-xp>${passed.size*10} XP</b></span></p></header>
      <div class="path-grid">
      <select class="unit-picker field" aria-label="Chapter">
        ${reviewing ? '<option selected disabled>Review mistakes</option>' : ''}
        ${stages.map(stage=>`<optgroup label="${esc(stage.name)}">${stage.ids.map(key=>
          `<option value="${key}" ${!reviewing && unit===key?'selected':''}>${label(key)}, ${count(group(key))}</option>`).join('')}</optgroup>`).join('')}
      </select>
      <nav class="toc" aria-label="Chapters">${stages.map(stage=>`<h2>${esc(stage.name)}</h2>${stage.ids.map(key=>
        `<a href="#/learn/${key}" ${!reviewing && unit===key?'aria-current="page"':''}>${label(key)}<small>${count(group(key))}</small></a>`).join('')}`).join('')}</nav>
      <div class="trail">
        <h2>${reviewing?'Review mistakes':label(unit)}</h2>
        <p class="meta">${reviewing?'Answer correctly to remove a lesson from this list.':esc(chapters[unit][1])}</p>
        <div class="actions">${start}${resume}
          <details class="options"><summary>Options</summary><div>
            <div class="segments" aria-label="Reading mode"><button data-mode="free">Own pace</button><button data-mode="timed">Timed</button></div>
            <label class="duration"><input class="field" type="number" inputmode="numeric" min="1" max="3600" step="1" value="${seconds}"> seconds to read</label>
            <div class="shuffle-tools"><select class="field" aria-label="Shuffle lessons from" data-pool>
              ${list.length ? `<option value="unit">${reviewing?'Review mistakes':label(unit)}</option>`:''}<option value="all">All chapters</option></select>
              <button class="button" data-shuffle>Shuffle</button></div></div></details></div>
        <ol class="steps">${list.map((c,i)=>`<li><a href="${route(c,reviewing)}" class="step" data-status="${status(c)}">
            <b>${i+1}</b><span><strong>${esc(c.name)}</strong>${esc(c.tagline)}</span><small>${status(c)}</small></a></li>`).join('')}</ol>
        ${list.length ? '' : '<p>No mistakes to review.</p>'}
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
      localStorage.setItem('gfg.timed',String(timed));
      syncMode();
    });
    input.oninput=()=>{
      if(!input.value || !input.validity.valid) return;
      seconds=input.valueAsNumber;
      localStorage.setItem('gfg.seconds',seconds);
    };
    input.onchange=()=>{input.value=seconds;};
    syncMode();
    main.querySelector('.unit-picker').onchange=e=>{location.hash='#/learn/'+e.target.value;};
  }
  return {roadmap,study,stop,passed,reset(){for(const slug of Object.keys(variants)) delete variants[slug]; localStorage.removeItem('gfg.variants'); passed.clear(); review.clear(); deck=null; sessionStorage.removeItem(deckKey); localStorage.removeItem('gfg.unit'); save();}};
};
