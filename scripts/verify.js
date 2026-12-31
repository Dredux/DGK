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
const ironHtml = readDist('iron/index.html');
const emeraldHtml = readDist('emerald/index.html');
const expHtml = readDist('experiencia/index.html');
const ironExpHtml = readDist('iron/experiencia/index.html');
const emeraldExpHtml = readDist('emerald/experiencia/index.html');
const aboutHtml = readDist('about/index.html');
const notFoundHtml = readDist('404.html');
const headers = readDist('_headers');

console.log('--- dist/ routes & static files ---');
ok('dist/index.html exists', existsDist('index.html'));
ok('dist/iron/index.html exists', existsDist('iron/index.html'));
ok('dist/emerald/index.html exists', existsDist('emerald/index.html'));
ok('dist/experiencia/index.html exists', existsDist('experiencia/index.html'));
ok('dist/iron/experiencia/index.html exists', existsDist('iron/experiencia/index.html'));
ok('dist/emerald/experiencia/index.html exists', existsDist('emerald/experiencia/index.html'));
ok('dist/about/index.html redirect exists', existsDist('about/index.html'));
ok('dist/404.html exists', existsDist('404.html'));
ok('dist/robots.txt exists', existsDist('robots.txt'));
ok('dist/_headers exists', existsDist('_headers'));
ok('dist/assets/img/favicon_dark.ico exists', existsDist('assets/img/favicon_dark.ico'));
ok('dist/assets/img/og-image.png exists', existsDist('assets/img/og-image.png'));
ok('dist/assets/img/paisajes/hero-aurora-dragon.webp exists', existsDist('assets/img/paisajes/hero-aurora-dragon.webp'));
ok('dist/mods/ NOT published to dist', !existsDist('mods'));
ok('dist/packs/ NOT published to dist', !existsDist('packs'));

console.log('\n--- editions, subtitles & dark-only mode ---');
ok('Netherite edition + subtitle', indexHtml.includes('data-edition="netherite"') && indexHtml.includes('Forja tu Leyenda'));
ok('Iron edition + subtitle', ironHtml.includes('data-edition="iron"') && ironHtml.includes('No más Magia'));
ok('Emerald edition + subtitle', emeraldHtml.includes('data-edition="emerald"') && emeraldHtml.includes('Vuelve a lo Esencial'));
ok('Dark-only mode (no theme-toggle)', !indexHtml.includes('id="theme-toggle"') && !ironHtml.includes('id="theme-toggle"') && !emeraldHtml.includes('id="theme-toggle"'));
ok('Edition switcher links present', indexHtml.includes('href="/iron"') && indexHtml.includes('href="/emerald"'));
ok('gitlab-project meta', /name="gitlab-project"\s+content="he4d_crew%2Fdgk_minecraft"/.test(indexHtml));
ok('preconnect mcsrvstat', /preconnect[^>]+api\.mcsrvstat\.us/.test(indexHtml));
ok('preconnect gitlab', /preconnect[^>]+gitlab\.com/.test(indexHtml));
ok('nav links to /experiencia', indexHtml.includes('href="/experiencia"'));
ok('iron nav links to /iron/experiencia', ironHtml.includes('href="/iron/experiencia"'));
ok('emerald nav links to /emerald/experiencia', emeraldHtml.includes('href="/emerald/experiencia"'));
ok('experiencia links to /iron & /emerald', expHtml.includes('href="/iron"') && expHtml.includes('href="/emerald"'));
ok('iron/experiencia has iron edition', ironExpHtml.includes('data-edition="iron"') && ironExpHtml.includes('Los 6 pilares de Iron'));
ok('emerald/experiencia has emerald edition', emeraldExpHtml.includes('data-edition="emerald"') && emeraldExpHtml.includes('Los 4 pilares de Emerald'));
ok('galleries & section photos hidden', !expHtml.includes('id="galeria"') && !indexHtml.includes('world-preview') && !ironHtml.includes('modpack-media') && !emeraldHtml.includes('modpack-media'));
ok('about redirects to /experiencia', aboutHtml.includes('url=/experiencia'));

const requiredIds = [
  'status-container',
  'status-dot',
  'status-text',
  'join-server',
  'copy-address',
  'typing-text',
  'news',
  'news-list',
  'releases',
  'releases-list',
  'install-steps',
  'curseforge-download',
];
for (const [pageName, html] of [
  ['index.html', indexHtml],
  ['iron/index.html', ironHtml],
  ['emerald/index.html', emeraldHtml],
]) {
  for (const id of requiredIds) {
    ok(`${pageName} has id="${id}"`, html.includes(`id="${id}"`));
  }
}

console.log('\n--- _headers CSP & inline script hashes ---');
ok('CSP connect-src mcsrvstat', /connect-src[^;]*api\.mcsrvstat\.us/.test(headers));
ok('CSP connect-src gitlab', /connect-src[^;]*gitlab\.com/.test(headers));
ok('CSP frame-ancestors none', /frame-ancestors[^;]*'none'/.test(headers));
ok('immutable cache for /_astro/*', /\/_astro\/\*[\s\S]*immutable/.test(headers));

for (const [name, html] of [
  ['index.html', indexHtml],
  ['iron/index.html', ironHtml],
  ['emerald/index.html', emeraldHtml],
  ['experiencia/index.html', expHtml],
  ['iron/experiencia/index.html', ironExpHtml],
  ['emerald/experiencia/index.html', emeraldExpHtml],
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
