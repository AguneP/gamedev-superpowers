export type CodeMode = 'code' | 'plain';

const STORAGE_KEY = 'gfg.codeMode';

function parseMode(value: string | null | undefined): CodeMode {
  return value === 'plain' ? 'plain' : 'code';
}

function readStoredMode(): CodeMode {
  const fromRoot = document.documentElement.dataset.codeMode;
  if (fromRoot === 'plain' || fromRoot === 'code') return fromRoot;
  try {
    return parseMode(localStorage.getItem(STORAGE_KEY));
  } catch {
    return 'code';
  }
}

function writeStoredMode(mode: CodeMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Storage may be blocked in private browsing; keep in-memory DOM state.
  }
}

function syncBlock(block: HTMLElement, siteMode: CodeMode): void {
  const override = block.dataset.blockMode;
  const effective: CodeMode = override === 'code' || override === 'plain' ? override : siteMode;

  block.querySelectorAll<HTMLButtonElement>('[data-block-view]').forEach((btn) => {
    const view = btn.dataset.blockView;
    if (btn.closest('.code-view-switch')) {
      btn.setAttribute('aria-pressed', String(view === effective));
    }
  });

  const hint = block.querySelector<HTMLElement>('[data-plain-hint]');
  if (hint) {
    hint.textContent =
      siteMode === 'plain'
        ? 'Site-wide plain language is on — source code stays one click away.'
        : 'Showing plain language for this example.';
  }

  const promote = block.querySelector<HTMLButtonElement>('[data-code-mode-promote]');
  if (promote) {
    promote.hidden = siteMode === 'plain';
  }
}

function syncAll(siteMode: CodeMode): void {
  document.documentElement.dataset.codeMode = siteMode;

  document.querySelectorAll<HTMLElement>('[data-code-mode-dock]').forEach((dock) => {
    dock.dataset.activeMode = siteMode;
  });

  document.querySelectorAll<HTMLButtonElement>('[data-code-mode-set]').forEach((btn) => {
    const isSelected = btn.dataset.codeModeSet === siteMode;
    btn.setAttribute('aria-pressed', String(isSelected));
  });

  document.querySelectorAll<HTMLElement>('.code-block[data-code-toggleable]').forEach((block) => {
    syncBlock(block, siteMode);
  });
}

function announce(message: string): void {
  const live = document.querySelector<HTMLElement>('[data-code-mode-live]');
  if (!live) return;
  live.textContent = '';
  window.setTimeout(() => {
    live.textContent = message;
  }, 20);
}

// The dock only does something while an example is on screen, so it stays out
// of the way of demo controls and pagers the rest of the time.
function watchCodeOnScreen(): void {
  const docks = [...document.querySelectorAll<HTMLElement>('[data-code-mode-dock]')];
  const blocks = [...document.querySelectorAll<HTMLElement>('.code-block[data-code-toggleable]')];
  if (!docks.length || !blocks.length) return;
  const show = (on: boolean) => docks.forEach((dock) => dock.toggleAttribute('data-near-code', on));
  if (!('IntersectionObserver' in window)) {
    show(true);
    return;
  }
  const onScreen = new Set<Element>();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => (entry.isIntersecting ? onScreen.add(entry.target) : onScreen.delete(entry.target)));
    show(onScreen.size > 0);
  });
  blocks.forEach((block) => observer.observe(block));
}

let initialized = false;

export function initCodeMode(): void {
  if (initialized) return;
  initialized = true;

  let currentSiteMode: CodeMode = readStoredMode();
  syncAll(currentSiteMode);
  watchCodeOnScreen();

  const applySiteMode = (nextMode: CodeMode, shouldAnnounce = true) => {
    currentSiteMode = nextMode;
    writeStoredMode(nextMode);
    document.querySelectorAll<HTMLElement>('.code-block[data-code-toggleable]').forEach((block) => {
      delete block.dataset.blockMode;
    });
    syncAll(nextMode);
    if (shouldAnnounce) {
      announce(
        nextMode === 'plain'
          ? 'Plain language enabled for code examples across the site.'
          : 'Code view enabled for examples across the site.',
      );
    }
  };

  document.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (!target) return;

    const siteBtn = target.closest<HTMLButtonElement>('[data-code-mode-set]');
    if (siteBtn) {
      const nextMode = parseMode(siteBtn.dataset.codeModeSet);
      applySiteMode(nextMode, true);
      return;
    }

    const promoteBtn = target.closest<HTMLButtonElement>('[data-code-mode-promote]');
    if (promoteBtn) {
      applySiteMode('plain', true);
      return;
    }

    const blockBtn = target.closest<HTMLButtonElement>('[data-block-view]');
    if (blockBtn) {
      const block = blockBtn.closest<HTMLElement>('.code-block[data-code-toggleable]');
      if (!block) return;
      const desired = parseMode(blockBtn.dataset.blockView);
      const fromPlainPanel = Boolean(blockBtn.closest('[data-plain-panel]'));

      // One preference: switching any block switches every block and is remembered.
      if (desired !== currentSiteMode) {
        // Blocks above may change height; keep the one that was clicked where it was.
        const before = block.getBoundingClientRect().top;
        applySiteMode(desired, true);
        window.scrollBy(0, block.getBoundingClientRect().top - before);
      }

      if (fromPlainPanel && desired === 'code') {
        const headerBtn = block.querySelector<HTMLButtonElement>('.code-view-switch [data-block-view="code"]');
        headerBtn?.focus();
      }
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    currentSiteMode = parseMode(event.newValue);
    document.querySelectorAll<HTMLElement>('.code-block[data-code-toggleable]').forEach((block) => {
      delete block.dataset.blockMode;
    });
    syncAll(currentSiteMode);
  });
}
