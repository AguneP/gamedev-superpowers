// Types for the view modules in public/handbook/ui (roadmap and sources), which are plain
// scripts that attach themselves to window.Handbook and read window.DATA.

export interface Learning {
  roadmap(unit?: string): void;
  study(lesson: unknown, extra?: string): void;
  stop(): void;
  reset(): void;
}

declare global {
  interface Window {
    DATA: { concepts: { slug: string }[] } & Record<string, unknown>;
    Handbook: {
      learning(root: HTMLElement, esc: (text: unknown) => string): Learning;
      resources(root: HTMLElement, helpers: object): (view: string, arg?: string, extra?: string) => void;
    };
  }
}

export const esc = (text: unknown) =>
  String(text).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!);
