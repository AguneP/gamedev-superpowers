import { loadEngine } from './pixel-kit';

// Mounts the full demo (canvas, controls and sliders) into a host element that names its
// lesson in data-slug and the scripts the demo needs in data-scripts.
export async function mountDemo(host: HTMLElement) {
  const engine = await loadEngine(...host.dataset.scripts!.split(' '), 'demos/runner');
  engine.mount!(host, host.dataset.slug!);
}
