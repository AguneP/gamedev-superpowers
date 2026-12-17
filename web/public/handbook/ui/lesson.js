window.Handbook ||= {};
Handbook.lesson = function ({ esc, inline, refHtml, engines, saved }) {
  const { concepts, cases, engines: docs } = DATA;
  const bySlug = Object.fromEntries(concepts.map((c) => [c.slug, c]));

  function md(source) {
    const lines = source.split('\n'), out = [];
    const isItem = (line) => /^\s*- /.test(line), isFence = (line) => line.startsWith('```');
    const take = (test) => { const taken = []; while (lines.length && test(lines[0])) taken.push(lines.shift()); return taken; };
    while (lines.length) {
      if (isFence(lines[0])) {
        lines.shift();
        out.push(`<pre><code>${esc(take((line) => !isFence(line)).join('\n'))}</code></pre>`);
        lines.shift();
      } else if (isItem(lines[0])) {
        out.push(`<ul>${take(isItem).map((line) => `<li>${inline(line.replace(/^\s*- /, ''))}</li>`).join('')}</ul>`);
      } else if (lines[0].trim()) {
        out.push(`<p>${inline(take((line) => line.trim() && !isFence(line) && !isItem(line)).join(' '))}</p>`);
      } else lines.shift();
    }
    return out.join('');
  }

  const section = (c, name) => c.sections.find(([title]) => title === name)?.[1] || '';
  const external = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  const row = (title, body) => body ? `<details><summary>${title}</summary><div>${body}</div></details>` : '';
  const copyButton = (kind, c, label) => `<button class="button" data-copy="${kind}" data-slug="${c.slug}">${label}</button>`;

  // Links tagged with chapter ids replace the general ones inside those chapters.
  function docLinks(chapter) {
    const all = docs[engines.current], own = all.filter(([, , ids]) => ids?.includes(chapter));
    return (own.length ? own : all.filter(([, , ids]) => !ids)).map(([label, url]) => external(url, label)).join('');
  }

  function engineHtml(c) {
    const name = engines.names[engines.current];
    return `<section class="engine" data-slug="${c.slug}">
      <header><h2>Build it</h2>
        <div class="segments">${Object.entries(engines.names).map(([key, label]) => `<button data-eng="${key}" aria-pressed="${key === engines.current}">${label}</button>`).join('')}</div></header>
      <p class="etext">${inline(c.engines[engines.current])}</p>
      <div class="doclinks">${docLinks(c.category_id)}<a href="#/cases/${engines.current}">${name} case studies</a></div>
      <footer>${copyButton('brief', c, 'Copy for your agent')}<span>The task, the engine notes and your demo settings.</span></footer>
    </section>`;
  }

  function familyHtml({ intro, rows }) {
    return `<p>${esc(intro)}</p><dl class="family">${rows.map((r) => `<div><dt>${esc(r.name)}<small>${esc(r.when)}</small></dt>
      <dd>${esc(r.idea)}</dd><dd><b>Good at</b> ${esc(r.good)}</dd><dd><b>Watch out for</b> ${esc(r.bad)}</dd>
      <dd><b>Cost</b> ${esc(r.cost)}${r.src ? ` · ${external(r.src.url, 'Source')}` : ''}</dd></div>`).join('')}</dl>`;
  }

  function timelineHtml(text) {
    return text && `<ol class="timeline">${text.split('\n').map((line) => {
      const [year, ...rest] = line.split('|');
      return `<li><b>${esc(year)}</b><span>${esc(rest.join('|'))}</span></li>`;
    }).join('')}</ol>`;
  }

  const KNOWN_SECTIONS = ['When to use it', 'Implementation example', 'Common mistakes', 'Common myths', 'Why it matters today', 'Timeline'];

  function detailsHtml(c) {
    const when = section(c, 'When to use it'), example = section(c, 'Implementation example'), myths = section(c, 'Common myths');
    const games = cases.filter((k) => k.concepts.includes(c.slug));
    const { brain } = c;
    return [
      row('When to use it', md(when) + (c.symptoms.length ? `<p>It helps when players or testers say:</p><ul>${c.symptoms.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '')),
      row('When not to use it', c.avoid && `<p>${inline(c.avoid)}</p>`),
      ...c.sections.filter(([t]) => !KNOWN_SECTIONS.includes(t)).map(([t, body]) => row(t, md(body))),
      row(myths ? 'Common myths' : 'Mistakes to avoid', md(myths || section(c, 'Common mistakes'))),
      row('Check that it worked', c.verify && `<p>${inline(c.verify)}</p>`),
      row('Exact specification', `<p>${esc(c.prompt)}</p>${md(example)}<div class="actions">${copyButton('spec', c, 'Copy specification')}${copyButton('cite', c, 'Copy citation')}</div>`),
      c.family ? row(`${c.family.rows.length} ways to do it`, familyHtml(c.family)) : '',
      row('Timeline', timelineHtml(section(c, 'Timeline'))),
      brain ? row('The science behind it', `<p>${esc(brain.fact)}${brain.caveat ? ` ${esc(brain.caveat)}` : ''}</p><p class="meta">${external(brain.source.url, brain.source.title)}, ${esc(brain.source.by)}, ${brain.source.year}</p>`) : '',
      row('In VR', c.vr && `<p>${esc(c.vr)}</p>`),
      games.length ? row('Games that used it', `<ul>${games.map((k) => `<li><a href="#/cases/game/${encodeURIComponent(k.game)}">${esc(k.game)}</a>. ${esc(k.takeaway)}</li>`).join('')}</ul>`) : '',
      row(`Sources (${c.refs.length})`, `<ul class="refs">${c.refs.map((r) => `<li>${refHtml(r)}</li>`).join('')}</ul>`),
    ].join('');
  }

  const saveButton = (slug) => `<button class="quiet" data-save-lesson="${slug}" aria-pressed="${saved.has(slug)}">${saved.has(slug) ? 'Saved' : 'Save'}</button>`;

  function html(c) {
    const index = concepts.indexOf(c), today = section(c, 'Why it matters today');
    const related = c.related.filter(([slug]) => bySlug[slug] && slug !== c.slug);
    const step = (lesson, direction, label) => lesson ? `<a class="${direction}" data-step="${direction}" href="#/c/${lesson.slug}"><small>${label}</small>${esc(lesson.name)}</a>` : '<span></span>';
    return `<article class="lesson" id="c-${c.slug}">
      <header><div class="crumbs"><a href="#/chapter/${c.category_id}">${esc(c.category)}</a>${saveButton(c.slug)}</div>
        <h1>${esc(c.name)}</h1><p class="lead">${esc(c.tagline)}</p>${c.terms && c.terms.length ? `<p class="meta">Also called ${esc(c.terms.join(", "))}</p>` : ""}</header>
      <div class="demo" data-slug="${c.slug}"></div>
      <div class="lesson-text"><p>${esc(c.text)}</p>${today ? `<p>${esc(today)}</p>` : ''}</div>
      ${engineHtml(c)}
      <section class="lesson-details">
        <div class="disclosures-head">
          <h2>Deep dive</h2>
          <button class="quiet" type="button" data-toggle-details aria-expanded="false">Expand all</button>
        </div>
        <div class="disclosures">${detailsHtml(c)}</div>
      </section>
      ${related.length ? `<p class="related">Related: ${related.map(([slug, name]) => `<a href="#/c/${slug}">${esc(name)}</a>`).join(', ')}</p>` : ''}
      <nav class="steps-nav" aria-label="Lessons">${step(concepts[index - 1], 'prev', 'Previous')}${step(concepts[index + 1], 'next', 'Next')}</nav>
    </article>`;
  }

  return { html, engineHtml, section };
};
