// Filters on the roadmap page: status (all/open/done), chapter and kind. The choice is kept in
// the URL query (?status=open&chapter=physics), so a filtered view can be shared.

export function mountPlanFilters(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-plan-filters]');
  if (!form) return;
  const items = [...root.querySelectorAll<HTMLElement>('[data-plan-item]')];
  const tracks = [...root.querySelectorAll<HTMLElement>('[data-plan-track]')];
  const count = root.querySelector<HTMLElement>('[data-plan-count]')!;
  const empty = root.querySelector<HTMLElement>('[data-plan-empty]')!;

  const params = new URLSearchParams(location.search);
  for (const name of ['status', 'chapter', 'kind']) {
    const value = params.get(name);
    if (!value) continue;
    const field = form.elements.namedItem(name);
    if (field instanceof RadioNodeList) field.value = value;
    else if (field instanceof HTMLSelectElement && [...field.options].some((option) => option.value === value)) field.value = value;
  }

  const apply = () => {
    const data = new FormData(form);
    const status = String(data.get('status') ?? 'all');
    const chapter = String(data.get('chapter') ?? '');
    const kind = String(data.get('kind') ?? '');
    let visible = 0;
    for (const item of items) {
      const show =
        (status === 'all' || item.dataset.status === status) &&
        (!chapter || item.dataset.chapter === chapter) &&
        (!kind || item.dataset.kind === kind);
      item.hidden = !show;
      if (show) visible++;
    }
    for (const track of tracks) track.hidden = !track.querySelector('[data-plan-item]:not([hidden])');
    count.textContent = `${visible} of ${items.length} items`;
    empty.hidden = visible > 0;

    const query = new URLSearchParams();
    if (status !== 'all') query.set('status', status);
    if (chapter) query.set('chapter', chapter);
    if (kind) query.set('kind', kind);
    const search = query.toString();
    history.replaceState(null, '', `${location.pathname}${search ? `?${search}` : ''}${location.hash}`);
  };

  form.addEventListener('change', apply);
  form.addEventListener('submit', (event) => event.preventDefault());
  apply();
}
