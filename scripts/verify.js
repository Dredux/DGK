// scripts/verify.js — validates the built Astro site in dist/.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');

if (!fs.existsSync(dist)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

const readDist = (p) => fs.readFileSync(path.join(dist, p), 'utf8');
const existsDist = (p) => fs.existsSync(path.join(dist, p));

let pass = 0;
let fail = 0;
function ok(label, cond) {
  const tag = cond ? 'OK    ' : 'MISS  ';
  if (cond) pass++;
  else fail++;
  console.log(`  [${tag}] ${label}`);
}

const indexHtml = readDist('index.html');
const expHtml = readDist('experiencia/index.html');
const aboutHtml = readDist('about/index.html');
const notFoundHtml = readDist('404.html');
const headers = readDist('_headers');

console.log('--- dist/ routes & static files ---');
ok('dist/index.html exists', existsDist('index.html'));
ok('dist/experiencia/index.html exists', existsDist('experiencia/index.html'));
ok('dist/about/index.html redirect exists', existsDist('about/index.html'));
ok('dist/404.html exists', existsDist('404.html'));
ok('dist/robots.txt exists', existsDist('robots.txt'));
ok('dist/_headers exists', existsDist('_headers'));
ok('dist/assets/img/favicon.ico exists', existsDist('assets/img/favicon.ico'));
ok('dist/assets/img/favicon_dark.ico exists', existsDist('assets/img/favicon_dark.ico'));
ok('dist/assets/img/og-image.png exists', existsDist('assets/img/og-image.png'));
ok('dist/assets/img/paisajes/hero-aurora-dragon.webp exists', existsDist('assets/img/paisajes/hero-aurora-dragon.webp'));
ok('dist/mods/ NOT published to dist', !existsDist('mods'));

console.log('\n--- index.html & experiencia metadata & hooks ---');
ok('lang="es" set', /<html\s+lang="es"/.test(indexHtml));
ok('Netherite Edition title', /Netherite Edition/.test(indexHtml));
ok('gitlab-project meta', /name="gitlab-project"\s+content="he4d_crew%2Fdgk_minecraft"/.test(indexHtml));
ok('preconnect mcsrvstat', /preconnect[^>]+api\.mcsrvstat\.us/.test(indexHtml));
ok('preconnect gitlab', /preconnect[^>]+gitlab\.com/.test(indexHtml));
ok('nav links to /experiencia', indexHtml.includes('href="/experiencia"'));
ok('experiencia has 6 pillars & editions', expHtml.includes('id="pilares"') && expHtml.includes('id="ediciones"') && expHtml.includes('DGK — Iron') && expHtml.includes('DGK — Emerald'));
ok('about redirects to /experiencia', aboutHtml.includes('url=/experiencia'));

const requiredIds = [
  'status-container',
  'status-dot',
  'status-text',
  'join-server',
  'copy-address',
  'typing-text',
  'theme-toggle',
  'news',
  'news-list',
  'releases',
  'releases-list',
  'install-steps',
  'curseforge-download',
];
for (const id of requiredIds) {
  ok(`id="${id}" present`, indexHtml.includes(`id="${id}"`));
}

console.log('\n--- _headers CSP & inline script hashes ---');
ok('CSP connect-src mcsrvstat', /connect-src[^;]*api\.mcsrvstat\.us/.test(headers));
ok('CSP connect-src gitlab', /connect-src[^;]*gitlab\.com/.test(headers));
ok('CSP frame-ancestors none', /frame-ancestors[^;]*'none'/.test(headers));
ok('immutable cache for /_astro/*', /\/_astro\/\*[\s\S]*immutable/.test(headers));

for (const [name, html] of [
  ['index.html', indexHtml],
  ['experiencia/index.html', expHtml],
  ['about/index.html', aboutHtml],
  ['404.html', notFoundHtml],
]) {
  const inlineScripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].filter(
    (m) => !m[0].includes('src=')
  );
  for (let i = 0; i < inlineScripts.length; i++) {
    const hash =
      'sha256-' + crypto.createHash('sha256').update(inlineScripts[i][1], 'utf8').digest('base64');
    ok(`${name} inline script #${i} hash in CSP`, headers.includes(hash));
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
