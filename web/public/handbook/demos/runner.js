// Mounts a demo into an element: canvas + sliders, runs only while visible.
(() => {
  const { U, defs } = window.Demo;
  const ICONS = {
    pause: 'M5.5 3.5v9M10.5 3.5v9',
    play: 'M5 3l8 5-8 5z',
    restart: 'M12.5 9A4.7 4.7 0 1 1 11.5 4.7M12 2v3.2H8.8',
    expand: 'M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5l-4 4M2.5 13.5l4-4',
  };
  const icon = (name) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
  // How real a demo is, so a teaching model is never mistaken for a measurement of real hardware.
  const FIDELITY = {
    'live-gpu': ['Live GPU', 'Rendered or computed by your GPU right now'],
    'live-sim': ['Live simulation', 'The simulation runs in this tab; every frame is computed, not scripted'],
    playable: ['Playable', 'A live simulation you can control'],
    model: ['Conceptual model', 'A teaching model of the idea, not a benchmark of real hardware'],
  };
  // explicit def.fidelity wins; otherwise playable demos are 'playable' and the rest 'live-sim'
  const fidelityOf = (def) => (def && FIDELITY[def.fidelity] ? def.fidelity : def?.play ? 'playable' : 'live-sim');
  const esc = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const tuned = {}; // slug -> current param values (shared with the agent brief)
  const io = new IntersectionObserver((es) => es.forEach((e) => { e.target._demo && (e.target._demo.visible = e.isIntersecting); }), { rootMargin: '100px' });

  function fmt(p, v) { return p.fmt ? p.fmt(v) : p.type === 'bool' ? (v ? 'on' : 'off') : p.type === 'select' ? v : `${+v.toFixed(3)}${p.unit || ''}`; }

  function mount(host, slug) {
    const def = defs[slug]; if (!def) return null;
    const H = def.h || 300;
    const P = tuned[slug] ? { ...tuned[slug] } : Object.fromEntries(def.params.map((p) => [p.k, p.v]));
    def.prepare?.(P);
    tuned[slug] = P;
    const fidelity = fidelityOf(def), [fidelityLabel, fidelityTitle] = FIDELITY[fidelity];
    host.innerHTML = `<canvas tabindex="0"></canvas>
      ${def.duration ? `<label class="demo-scrub">Time <input type="range" min="0" max="${def.duration}" step="0.01" value="0"><output></output></label>` : ''}
      <div class="demo-bar">
        <button class="icon-button" data-a="pause" aria-label="Pause"></button>
        <button class="icon-button" data-a="reset" aria-label="Restart">${icon('restart')}</button>
        ${def.play ? '<button class="quiet" data-a="mode">Play it yourself</button>' : def.tip ? `<p class="demo-tip">${def.tip}</p>` : ''}
        <span class="demo-fidelity" data-fidelity="${fidelity}" title="${esc(fidelityTitle)}">${fidelityLabel}</span>
        <details class="demo-more"><summary>Options</summary><div>
          <label>Speed <select class="field" aria-label="Playback speed"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option></select></label>
          <button class="quiet" data-a="step">Step one frame</button>
          <button class="quiet" data-a="defaults">Default values</button></div></details>
        <button class="icon-button" data-a="expand" aria-label="Full window">${icon('expand')}</button>
      </div>
      ${def.modelNote ? `<p class="demo-note" data-fidelity="${fidelity}"><b>${fidelityLabel}:</b> ${esc(def.modelNote)}</p>` : ''}
      <ul class="demo-captions"></ul>
      <div class="demo-params"></div>
      <details class="demo-help"><summary>What you are looking at</summary><p class="demo-hint">${def.hint || ''}</p></details>`;
    const canvas = host.querySelector('canvas'), ctx = canvas.getContext('2d');
    canvas.style.aspectRatio = `${U.W} / ${H}`; let sc = 1;
    // render at the size the canvas is shown at (times the screen's pixel ratio), so text and lines stay sharp when it is stretched
    const fit = () => { const css = canvas.clientWidth || U.W; sc = Math.min(3, (css * (window.devicePixelRatio || 1)) / U.W); const w = Math.round(U.W * sc), h = Math.round(H * sc); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } };
    let dirty = true;
    const resize = new ResizeObserver(() => { fit(); dirty = true; });
    fit(); resize.observe(canvas);
    const speed = host.querySelector('.demo-more select');
    const pause = host.querySelector('[data-a="pause"]');
    const paramsEl = host.querySelector('.demo-params');
    function renderParams() {
      host.querySelector('.demo-hint').textContent = def.help?.(P) || def.hint || '';
      paramsEl.innerHTML = def.params.filter(p=>!def.visible || def.visible(p,P)).map((p) => {
        const v = P[p.k];
        if (p.type === 'bool') return `<label class="dp"><span>${p.label}</span><input type="checkbox" data-k="${p.k}" ${v ? 'checked' : ''}></label>`;
        if (p.type === 'select') return `<label class="dp"><span>${p.label}</span><select class="field" data-k="${p.k}">${p.options.map((o) => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
        const changed = v !== p.v;
        return `<label class="dp ${changed ? 'changed' : ''}"><span>${p.label} <b>${fmt(p, v)}</b></span><input type="range" data-k="${p.k}" min="${p.min}" max="${p.max}" step="${p.step}" value="${v}"></label>`;
      }).join('');
    }
    renderParams();
    const st = { S: def.init(P), visible: false, paused: false, last: 0 };
    function restart() { def.dispose?.(st.S); st.S = def.init(P); }
    function setPaused(value) {
      st.paused = value;
      pause.innerHTML = icon(value ? 'play' : 'pause');
      pause.setAttribute('aria-label', value ? 'Play' : 'Pause');
    }
    setPaused(false); // always autoplay, even when the OS asks for reduced motion
    const scrub = host.querySelector('.demo-scrub input');
    scrub?.addEventListener('input', () => {
      setPaused(true);
      st.S.t = scrub.valueAsNumber;
      dirty = true;
    });
    function syncTime() {
      if (!scrub) return;
      scrub.value = st.S.t;
      scrub.nextElementSibling.value = st.S.t.toFixed(2) + ' / ' + def.duration.toFixed(1) + ' s';
    }
    syncTime();
    const I = { keys: new Set(), pressed: new Set(), mouse: { x: -1, y: -1, down: false, clicked: false, inside: false }, auto: true };
    paramsEl.addEventListener('input', (e) => {
      const k = e.target.dataset.k; if (!k) return; const p = def.params.find((x) => x.k === k);
      dirty = true;
      P[k] = p.type === 'bool' ? e.target.checked : p.type === 'select' ? e.target.value : +e.target.value;
      const lab = e.target.closest('.dp'); if (p.type !== 'bool' && p.type !== 'select') { lab.querySelector('b').textContent = fmt(p, P[k]); lab.classList.toggle('changed', P[k] !== p.v); }
      def.prepare?.(P);
      if (p.reset) restart();
      if (def.visible && p.type === 'select') {
        renderParams();
        paramsEl.querySelector('[data-k="'+k+'"]')?.focus({preventScroll:true});
      }
    });
    host.querySelector('.demo-bar').addEventListener('click', (e) => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      dirty = true;
      if (a === 'pause') setPaused(!st.paused);
      if (a === 'step') { setPaused(true); st.step = true; }
      if (a === 'reset') { restart(); I.auto = true; I.pinned = false; }
      if (a === 'mode') { restart(); I.pinned = I.auto; I.auto = !I.auto; setPaused(false); if (!I.auto) canvas.focus({ preventScroll: true }); }
      if (a === 'defaults') { def.params.forEach((p) => (P[p.k] = p.v)); def.prepare?.(P); renderParams(); restart(); }
      if (a === 'expand') { const on = !host.classList.contains('expanded'); document.querySelectorAll('.demo.expanded').forEach((d) => d.classList.remove('expanded')); host.classList.toggle('expanded', on); document.body.classList.toggle('noscroll', on); }
    });
    // touch and mouse stand in for the keys of playable demos: a tap is one key, 'steer' holds the arrow toward the pressed side
    let held = null;
    function press() {
      if (!def.play) return;
      const dx = I.mouse.x / U.W - 0.5, dy = I.mouse.y / H - 0.5;
      held = def.play.tap !== 'steer' ? def.play.tap : Math.abs(dx) > Math.abs(dy) * 0.6 ? (dx < 0 ? 'ArrowLeft' : 'ArrowRight') : dy < 0 ? 'ArrowUp' : 'ArrowDown';
      I.keys.add(held); I.pressed.add(held);
    }
    const pos = (e) => { const r = canvas.getBoundingClientRect(); I.mouse.x = ((e.clientX - r.left) / r.width) * U.W; I.mouse.y = ((e.clientY - r.top) / r.height) * H; };
    canvas.addEventListener('pointermove', (e) => { pos(e); I.mouse.inside = true; dirty = true; });
    canvas.addEventListener('pointerleave', () => { I.mouse.inside = false; release(); dirty = true; });
    canvas.addEventListener('pointerdown', (e) => { pos(e); I.mouse.inside = true; I.mouse.down = true; I.mouse.clicked = true; I.auto = false; I.lastInput = performance.now(); canvas.focus(); press(); });
    const release = () => { I.mouse.down = false; if (held) I.keys.delete(held); held = null; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('keydown', (e) => { if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (!e.repeat) I.pressed.add(e.code); I.keys.add(e.code); I.auto = false; I.lastInput = performance.now(); });
    canvas.addEventListener('keyup', (e) => I.keys.delete(e.code));
    canvas.addEventListener('blur', () => I.keys.clear());

    canvas.setAttribute('aria-label', (window.DATA?.concepts.find(c=>c.slug===slug)?.name || slug)+' demo');
    const modeBtn = host.querySelector('[data-a="mode"]');
    const captionsEl = host.querySelector('.demo-captions');
    const captionItems = [];
    function syncCaptions() {
      U.captions.filter(({ caption }) => caption).forEach(({ color, caption }, k) => {
        const item = captionItems[k] ||= captionsEl.appendChild(document.createElement('li'));
        if (item.textContent !== caption) item.textContent = caption;
        item.style.setProperty('--tone', color);
      });
    }
    const demo = { visible: false };
    host._demo = demo; io.observe(host);
    function frame(t) {
      if (!host.isConnected) { resize.disconnect(); def.dispose?.(st.S); io.unobserve(host); return; }
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (t - (st.last || t)) / 1000); st.last = t;
      if (!demo.visible) return;
      if (!I.auto && !I.pinned && !I.keys.size && !I.mouse.down && performance.now() - (I.lastInput || 0) > 3000) I.auto = true; // back to the self-playing demo after 3 s idle
      if (modeBtn) {
        const label = I.auto ? 'Play it yourself' : `Your turn: ${def.play.controls}`;
        if (modeBtn.textContent !== label) modeBtn.textContent = label;
        modeBtn.setAttribute('aria-pressed', String(!I.auto));
      }
      if (st.paused && !dirty) return;
      dirty = false;
      if (!st.paused || st.step) {
        try { def.update(st.S, st.step ? 1/60 : dt * Number(speed.value), P, I); st.step = false; } catch (err) { console.error(slug, err); setPaused(true); }
      }
      syncTime();
      ctx.setTransform(sc, 0, 0, sc, 0, 0);
      window.Demo._mouse = I.mouse;
      U.captions = [];
      try { def.draw(ctx, st.S, P, U.W, H, I); } catch (err) { console.error(slug, err); setPaused(true); }
      syncCaptions();
      I.pressed.clear(); I.mouse.clicked = false;
    }
    // poster frame: draw once right away, so the canvas is never blank while waiting for the first visible tick
    U.captions = [];
    try { ctx.setTransform(sc, 0, 0, sc, 0, 0); window.Demo._mouse = I.mouse; def.update(st.S, 1 / 60, P, I); def.draw(ctx, st.S, P, U.W, H, I); } catch (err) { console.error(slug, err); }
    syncCaptions();
    host.querySelector('.demo-help').open = !captionItems.length;
    requestAnimationFrame(frame);
    return demo;
  }
  // poster: simulate a demo for a moment off-screen and draw one frame into a thumbnail canvas
  function poster(canvas, slug, seconds = 1.5) {
    const def = defs[slug]; if (!def) return false; const H = def.h || 300, P = tuned[slug] || Object.fromEntries(def.params.map((p) => [p.k, p.v]));
    canvas.width = U.W; canvas.height = H; const ctx = canvas.getContext('2d'), I = { keys: new Set(), pressed: new Set(), mouse: { x: -1, y: -1, down: false, clicked: false, inside: false }, auto: true };
    let S;
    try { S = def.init(P); const t0 = performance.now(); for (let t = 0; t < seconds && performance.now() - t0 < 60; t += 1 / 60) def.update(S, 1 / 60, P, I); window.Demo._mouse = I.mouse; def.draw(ctx, S, P, U.W, H, I); return true; }
    catch (err) { console.error('poster', slug, err); return false; }
    finally { if (S) def.dispose?.(S); }
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { document.querySelectorAll('.demo.expanded').forEach((d) => d.classList.remove('expanded')); document.body.classList.remove('noscroll'); } });
  function tunedText(slug) {
    const def = defs[slug], P = tuned[slug]; if (!def || !P) return '';
    const ch = def.params.filter((p) => (!def.visible || def.visible(p,P)) && P[p.k] !== p.v);
    return ch.length ? 'Tuned in the demo: ' + ch.map((p) => `${p.label} = ${fmt(p, P[p.k])}`).join(', ') + '.' : '';
  }
  Object.assign(window.Demo, { mount, tuned, tunedText, poster, fidelityOf: (slug) => fidelityOf(defs[slug]), FIDELITY });
})();
