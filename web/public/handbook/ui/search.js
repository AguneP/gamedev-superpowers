window.Handbook ||= {};
Handbook.createSearch = function (concepts) {
  const haystack = Object.fromEntries(concepts.map((c) => [c.slug, [
    c.name, c.tagline, c.category, c.category_id === "net" ? "netcode networking multiplayer" : "", c.text, c.prompt, c.symptoms.join(' '), c.vr,
    Object.values(c.engines).join(' '), c.refs.map((r) => `${r.title} ${r.by} ${r.venue || ''}`).join(' '),
  ].join(' ').toLowerCase()]));
  function score(c, terms) {
    let s = 0;
    for (const t of terms) {
      const h = haystack[c.slug];
      if (!h.includes(t)) return 0;
      if (c.name.toLowerCase().includes(t)) s += 10;
      if (c.symptoms.join(' ').toLowerCase().includes(t)) s += 4;
      if (c.tagline.toLowerCase().includes(t)) s += 3;
      s += 1;
    }
    return s;
  }
  const STOP = new Set(['the', 'a', 'an', 'is', 'my', 'to', 'of', 'and', 'in', 'on', 'it', 'too', 'go', 'goes', 'through', 'with', 'how', 'do', 'i', 'why']);
  return function search(text) {
    const terms = text.toLowerCase().split(/\s+/).filter((t) => t.length > 1 && !STOP.has(t));
    if (!terms.length) return concepts;
    // Keep partial matches, but boost concepts containing every term.
    return concepts.map((c) => [c, score(c, terms) + terms.reduce((s, t) => s + score(c, [t]), 0)])
      .filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([c]) => c);
  };
};
