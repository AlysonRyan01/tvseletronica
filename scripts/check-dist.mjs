// Confere o que os buscadores e o Azure precisam encontrar em dist/.
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const problems = [];
const expect = (ok, message) => { if (!ok) problems.push(message); };

for (const page of ['index', 'contato', 'orcamento', 'atendimento']) {
  const html = await read(`dist/${page}.html`);
  for (const [name, pattern] of [
    ['<h1>', /<h1[\s>]/], ['formulário', /<form[\s>]/], ['canonical', /rel="canonical"/], ['Open Graph', /property="og:title"/],
  ]) expect(pattern.test(html), `${page}.html sem ${name}`);
  expect(!/noindex/.test(html), `${page}.html não pode ter noindex`);
}
expect((await read('dist/consultar.html')).includes('content="noindex, nofollow"'), 'consultar.html sem noindex');
const chat = await read('dist/atendimento.html');
expect(chat.includes('inteligência artificial'), 'atendimento.html sem o aviso de IA');
expect(chat.includes('href="https://wa.me/5541992744920"'), 'atendimento.html sem o link do WhatsApp');
const store = ['(41) 3292-3047', '(41) 99274-4920', 'tvseletronica@tvseletronica.com.br',
  'Seg–Sex: 9h–12h e 13h–18h', 'Sábado: 9h–12h'];
for (const page of ['index', 'contato', 'orcamento', 'consultar', 'atendimento']) {
  expect(!(await read(`dist/${page}.html`)).includes('consultar-os'), `${page}.html ainda aponta para consultar-os`);
  const html = (await read(`dist/${page}.html`)).replaceAll('<!-- -->', '');
  for (const value of store) expect(html.includes(value), `${page}.html sem "${value}"`);
  for (const [name, pattern] of [
    ['e-mail antigo', /contato@tvseletronica\.com/], ['prazo antigo', /até 24 ?h|24 horas/i], ['horário sem almoço', /9h às 18h|9h–18h/],
  ]) expect(!pattern.test(html), `${page}.html com ${name}`);
}
const home = await read('dist/index.html');
for (const value of ['"email": "tvseletronica@tvseletronica.com.br"', '"opens": "13:00"'])
  expect(home.includes(value), `index.html: dados para buscadores sem ${value}`);
for (const font of ['dm-sans'])
  await read(`dist/fonts/${font}.woff2`);
for (const file of ['robots.txt', 'sitemap.xml'])
  expect((await read(`dist/${file}`)) === (await read(`home/${file}`)), `${file} diferente do original`);
await read('dist/staticwebapp.config.json');

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('dist/ conferido');
