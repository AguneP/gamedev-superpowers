import { mountDemo } from './demo-player';
import { esc } from './handbook-ui';
import { mountLessonDemo } from './lesson-demo';
import { loadScript } from './pixel-kit';
import { mountStageBanner } from './scenes/stage-banner';

// The study path keeps its place in the hash: #/learn, #/learn/<chapter>, #/learn/review and
// #/study/<lesson>[/review], so the back button and shared links work.
export async function mountRoadmap(root: HTMLElement) {
  const inlineData = document.getElementById('roadmap-data')?.textContent;
  if (inlineData) {
    (window as unknown as { DATA?: unknown }).DATA = JSON.parse(inlineData);
  } else {
    await loadScript('data');
  }
  await loadScript('ui/learning');
  const demoScripts = JSON.parse(document.getElementById('demo-scripts')!.textContent!) as Record<string, string>;
  const bySlug = new Map(window.DATA.concepts.map((lesson) => [lesson.slug, lesson]));
  const learn = window.Handbook.learning(root, esc);

  const route = () => {
    const [view, arg, extra] = location.hash.replace(/^#\/?/, '').split('/');
    learn.stop();
    const lesson = view === 'study' ? bySlug.get(arg) : undefined;
    if (!lesson) {
      learn.roadmap(view === 'learn' ? arg : undefined);
      root.querySelectorAll<HTMLCanvasElement>('[data-world-canvas]').forEach(mountStageBanner);
      root.querySelectorAll<HTMLCanvasElement>('canvas[data-demo]').forEach((canvas) => {
        const scripts = demoScripts[canvas.dataset.demo!];
        if (!scripts) {
          canvas.closest('.step-thumb')?.remove();
          return;
        }
        canvas.dataset.scripts = scripts;
        mountLessonDemo(canvas);
      });
      return;
    }
    learn.study(lesson, extra);
    root.querySelectorAll<HTMLElement>('.demo[data-slug]').forEach((host) => {
      const scripts = demoScripts[host.dataset.slug!];
      if (!scripts) return host.remove();
      host.dataset.scripts = scripts;
      mountDemo(host).catch(console.error);
    });
  };

  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button');
    if (button?.hasAttribute('data-reset') && confirm('Clear quiz results and XP on this device?')) {
      learn.reset();
      route();
    }
  });
  addEventListener('hashchange', () => {
    route();
    scrollTo(0, 0);
  });
  route();
}
