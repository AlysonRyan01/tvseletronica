// Servidor local que imita as regras de staticwebapp.config.json.
// Uso: node scripts/preview.mjs [pasta=dist] [porta=4173]
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const dir = resolve(process.argv[2] ?? 'dist');
const port = Number(process.argv[3] ?? 4173);
const config = JSON.parse(readFileSync(join(dir, 'staticwebapp.config.json'), 'utf8'));
const types = {
  '.woff2': 'font/woff2',
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp',
};

const isFile = (path) => {
  const file = join(dir, path);
  return file.startsWith(dir + sep) && existsSync(file) && statSync(file).isFile();
};
const excluded = (path) => config.navigationFallback.exclude.some((pattern) =>
  new RegExp(`^${pattern.replace(/[.]/g, '\\.').replace(/\*/g, '.*')}$`).test(path));

function resolvePath(path) {
  const route = config.routes.find((r) => r.route === path.replace(/(.)\/$/, '$1'));
  if (route) return route.rewrite;
  if (path === '/') return '/index.html';
  if (path !== '/staticwebapp.config.json' && isFile(path)) return path;
  if (!excluded(path)) return config.navigationFallback.rewrite;
  return config.responseOverrides['404'].rewrite;
}

createServer((req, res) => {
  const moved = config.routes.find((r) => r.redirect && r.route === req.url.split('?')[0].replace(/(.)\/$/, '$1'));
  if (moved) {
    res.writeHead(moved.statusCode, { Location: moved.redirect });
    return res.end();
  }
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  const file = resolvePath(path);
  res.writeHead(200, { ...config.globalHeaders, 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(join(dir, file)).pipe(res);
}).listen(port, () => console.log(`${dir} em http://localhost:${port}`));
