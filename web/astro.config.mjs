import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'astro/config';

const base = '/gamedev-superpowers';

// GitHub Pages serves public/<dir>/index.html for "<dir>/"; the dev server does not.
const publicDirectoryIndex = {
  name: 'public-directory-index',
  enforce: 'pre',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [path, query = ''] = (req.url ?? '').split('?');
      if (path.endsWith('/') && path !== '/' && path !== `${base}/`) {
        // Astro may already have stripped the base, so accept both forms.
        const local = path.startsWith(`${base}/`) ? path.slice(base.length) : path;
        if (existsSync(join('public', local, 'index.html'))) {
          req.url = `${path}index.html${query ? `?${query}` : ''}`;
        }
      }
      next();
    });
  },
};

export default defineConfig({
  site: 'https://gamedev-superpowers.github.io',
  base,
  devToolbar: { enabled: false },
  vite: { plugins: [publicDirectoryIndex] },
});
