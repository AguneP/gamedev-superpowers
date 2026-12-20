// Filters on the roadmap page: status (all/open/done), chapter, kind, plus expand/collapse all tracks.
// Active filters auto-expand matching tracks and keep state in URL query parameters.

export function mountPlanFilters(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-plan-filters]');
  if (!form) return;
  const items = [...root.querySelectorAll<HTMLElement>('[data-plan-item]')];
  const tracks = [...root.querySelectorAll<HTMLDetailsElement>('[data-plan-track]')];
  const count = root.querySelector<HTMLElement>('[data-plan-count]')!;
  const empty = root.querySelector<HTMLElement>('[data-plan-empty]')!;
  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-toggle-tracks]');

  const reset = root.querySelector<HTMLButtonElement>('[data-reset-plan]')!;
  const params = new URLSearchParams(location.search);
  for (const name of ['status', 'chapter', 'kind']) {
    const value = params.get(name);
    if (!value) continue;
    const field = form.elements.namedItem(name);
    if (field instanceof RadioNodeList) field.value = value;
    else if (field instanceof HTMLSelectElement && [...field.options].some((option) => option.value === value)) field.value = value;
  }

  const syncToggleLabel = () => {
    if (!toggleBtn) return;
    const visibleTracks = tracks.filter((t) => !t.hidden);
    const allOpen = visibleTracks.length > 0 && visibleTracks.every((t) => t.open);
    toggleBtn.textContent = allOpen ? 'Collapse all' : 'Expand all';
  };

  const apply = () => {
    const data = new FormData(form);
    const status = String(data.get('status') ?? 'all');
    const chapter = String(data.get('chapter') ?? '');
    const kind = String(data.get('kind') ?? '');
    const isFiltered = status !== 'all' || Boolean(chapter) || Boolean(kind);
    let visible = 0;

    for (const item of items) {
      const show =
        (status === 'all' || item.dataset.status === status) &&
        (!chapter || item.dataset.chapter === chapter) &&
        (!kind || item.dataset.kind === kind);
      item.hidden = !show;
      if (show) visible++;
    }

    for (const track of tracks) {
      const hasMatch = Boolean(track.querySelector('[data-plan-item]:not([hidden])'));
      track.hidden = !hasMatch;
      if (isFiltered && hasMatch) track.open = true;
    }

    count.textContent = `${visible} of ${items.length} items`;
    empty.hidden = visible > 0;
    reset.hidden = !isFiltered;
    if (toggleBtn) toggleBtn.disabled = visible === 0;
    syncToggleLabel();

    const query = new URLSearchParams();
    if (status !== 'all') query.set('status', status);
    if (chapter) query.set('chapter', chapter);
    if (kind) query.set('kind', kind);
    const search = query.toString();
    history.replaceState(null, '', `${location.pathname}${search ? `?${search}` : ''}${location.hash}`);
  };

  toggleBtn?.addEventListener('click', () => {
    const visibleTracks = tracks.filter((t) => !t.hidden);
    const allOpen = visibleTracks.every((t) => t.open);
    visibleTracks.forEach((t) => (t.open = !allOpen));
    syncToggleLabel();
  });

  tracks.forEach((t) => t.addEventListener('toggle', syncToggleLabel));
  form.addEventListener('change', apply);
  const clearFilters = () => {
    form.reset();
    tracks.forEach((track, i) => track.open = i < 3);
    apply();
  };
  reset.addEventListener('click', clearFilters);
  root.querySelectorAll<HTMLAnchorElement>('.spine-grid a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const track = tracks.find(t => '#' + t.id === link.hash);
      if (!track) return;
      if (track.hidden) clearFilters();
      track.open = true;
    });
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  apply();
}
