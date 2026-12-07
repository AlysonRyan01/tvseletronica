import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const here = fileURLToPath(new URL('.', import.meta.url));
const home = fileURLToPath(new URL('../home/', import.meta.url));
const types: Record<string, string> = {
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const homeAssets = (): Plugin => ({
  name: 'home-assets',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const path = (req.url ?? '').split('?')[0];
      if (!/^\/(css|img|fonts)\//.test(path)) return next();
      const file = normalize(join(home, path));
      if (!file.startsWith(normalize(home + sep)) || !existsSync(file) || !statSync(file).isFile()) return next();
      res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
      createReadStream(file).pipe(res);
    });
  },
});

export default defineConfig({
  base: '/',
  publicDir: false,
  plugins: [react(), homeAssets()],
  build: {
    rolldownOptions: {
      input: ['contato', 'orcamento', 'consultar', 'atendimento'].map((n) => join(here, `${n}.html`)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
});
