// Monta dist/ a partir de home/ (sem compilação) e pages/ (React).
import { spawnSync } from 'node:child_process';
import { cp, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');

if (process.env.CI && process.env.VITE_API_BASE)
  throw new Error('VITE_API_BASE é só para testes locais e não pode ser usada na publicação.');
if (process.env.VITE_API_BASE)
  console.warn(`ATENÇÃO: compilando contra ${process.env.VITE_API_BASE}. Não publique este build.`);

await rm(dist, { recursive: true, force: true });
await rm(join(root, 'pages', 'dist'), { recursive: true, force: true });

const build = spawnSync('npm run build', { cwd: join(root, 'pages'), stdio: 'inherit', shell: true });
if (build.status !== 0) process.exit(build.status ?? 1);

await cp(join(root, 'home'), dist, { recursive: true });
for (const name of await readdir(join(root, 'pages', 'dist'))) {
  const target = join(dist, name);
  if (existsSync(target)) throw new Error(`Conflito entre home/ e pages/: ${name}`);
  await cp(join(root, 'pages', 'dist', name), target, { recursive: true });
}
await cp(join(root, 'staticwebapp.config.json'), join(dist, 'staticwebapp.config.json'));
console.log('Site montado em dist/');
await import('./check-dist.mjs');
