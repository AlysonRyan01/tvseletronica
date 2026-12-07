import { readFile, rm, writeFile } from 'node:fs/promises';
import { pageNames, render } from '../dist-ssr/server.js';

const MARKER = '<!--app-->';

for (const name of pageNames) {
  const file = new URL(`../dist/${name}.html`, import.meta.url);
  const html = await readFile(file, 'utf8');
  if (!html.includes(MARKER)) throw new Error(`Marcador ${MARKER} não encontrado em ${name}.html`);
  const content = render(name);
  await writeFile(file, html.replace(MARKER, () => content));
  console.log(`pré-renderizada: ${name}.html`);
}

await rm(new URL('../dist-ssr', import.meta.url), { recursive: true, force: true });
