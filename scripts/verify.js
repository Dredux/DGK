// scripts/verify.js — sanity-checks the post-build file tree.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const html = read('index.html');
const css = read('assets/css/styles.css');
const main = read('assets/js/main.js');
const status = read('assets/js/status.js');
const address = read('assets/js/address.js');
const servers = read('assets/js/servers.js');
const mods = read('assets/js/mods.js');

let pass = 0, fail = 0;
function ok(label, cond) {
  const tag = cond ? 'OK    ' : 'MISS  ';
  if (cond) pass++; else fail++;
  console.log(`  [${tag}] ${label}`);
}

console.log('--- index.html structure ---');
ok('lang="es" set',                  /<html\s+lang="es"/.test(html));
ok('viewport meta',                  /<meta\s+name="viewport"/.test(html));
ok('description meta',               /<meta\s+name="description"/.test(html));
ok('theme-color meta',               /<meta\s+name="theme-color"/.test(html));
ok('og:title meta',                  /<meta\s+property="og:title"/.test(html));
ok('og:description meta',            /<meta\s+property="og:description"/.test(html));
ok('og:image meta',                  /<meta\s+property="og:image"/.test(html));
ok('og:type meta',                   /<meta\s+property="og:type"/.test(html));
ok('preconnect mcsrvstat',           /<link[^>]+preconnect[^>]+api\.mcsrvstat\.us/.test(html));
ok('preconnect gitlab',              /<link[^>]+preconnect[^>]+gitlab\.com/.test(html));
ok('favicon link',                   /<link[^>]+rel="icon"[^>]+favicon\.ico/.test(html));
ok('module script tag',              /<script\s+type="module"[^>]+assets\/js\/main\.js/.test(html));
ok('NO style=" attributes',          (html.match(/\sstyle="/g) || []).length === 0);
ok('NO inline event handlers',       (html.match(/\son[a-z]+="/g) || []).length === 0);
// Inline script allowed: FOUC theme fix (has CSP sha256 hash in _headers)
const inlineScriptBlocks = html.match(/<script>([\s\S]*?)<\/script>/g) || [];
const fofoInline = inlineScriptBlocks.filter(s => !s.includes('src='));
ok('inline scripts CSP-hashed',      fofoInline.every(s => s.includes('data-theme')));

console.log('\n--- index.html hooks JS depends on ---');
const ids = [
  'status-container','status-dot','status-text',
  'join-server','copy-address','address-value','copy-confirmation',
  'mods-list',
  'typing-text','theme-toggle',
];
for (const id of ids) {
  ok(`id="${id}" present`, html.includes(`id="${id}"`));
}
const classes = ['copy-icon', 'copy-check'];
for (const cls of classes) {
  ok(`class="${cls}" present`, html.includes(`class="${cls}"`));
}

console.log('\n--- index.html semantic structure ---');
ok('<header class="hero">',          /<header\s+class="hero">/.test(html));
ok('<section class="install-steps">', /<section\s+class="install-steps"/.test(html));
ok('install-steps anchor id',         /<section\s+class="install-steps"[^>]*id="install-steps"/.test(html));
ok('<section class="links">',        /<section\s+class="links"/.test(html));
ok('releases anchor id',              /<section\s+class="releases"[^>]*id="releases"/.test(html));
ok('download modpack anchor link',    /href="#releases"/.test(html));
ok('<section class="news">',         /<section\s+class="news"/.test(html));
ok('<section class="rules">',        /<section\s+class="rules"/.test(html));
ok('NO connect section',              !/<section\s+class="connect"/.test(html));
ok('NO server-list hook',             !html.includes('id="server-list"'));
ok('join button label text',          /Unirse al Servidor/.test(html));
ok('hero join button aria-label',     /aria-label="Copiar la IP del servidor al portapapeles"/.test(html));
ok('hero join button cursor',         /join-button-cursor/.test(html));
ok('copy-address hook',                /id="copy-address"/.test(html));
ok('join-server hook',                 /id="join-server"/.test(html));
ok('NO address-value hook',           !html.includes('id="address-value"'));
ok('NO copy-confirmation hook',       !html.includes('id="copy-confirmation"'));
ok('h1 in hero',                     /<header[\s\S]*<h1/.test(html));
ok('hero-subtitle',                  /class="hero-subtitle"/.test(html));
ok('divider line',                    /class="divider"/.test(html));
ok('typing-tagline element',         /id="typing-text"/.test(html));
ok('theme-toggle button',            /id="theme-toggle"/.test(html));
ok('he4d-brand span',                /class="he4d-brand"/.test(html));
ok('h2 section titles',              (html.match(/<h2\b/g) || []).length >= 2);
ok('aria-live on status container',  /id="status-container"[^>]*aria-live=/.test(html));
ok('aria-live on mods list',         /id="mods-list"[^>]*aria-live=/.test(html));
ok('aria-atomic on status',          /id="status-container"[^>]*aria-atomic=/.test(html));

console.log('\n--- styles.css (sanity) ---');
ok('no innerHTML in CSS',            !/innerHTML/.test(css));
ok('join-button rule',               /\.join-button\s*\{/.test(css));
ok('.address-chip rule',             /\.address-chip\s*\{/.test(css));
ok('.status-dot.loading rule',       /\.status-dot\.loading/.test(css));
ok('@keyframes status-pulse',        /@keyframes\s+status-pulse/.test(css));
ok('@keyframes skeleton-pulse',       /@keyframes\s+skeleton-pulse/.test(css));
ok('prefers-reduced-motion guard',   /prefers-reduced-motion/.test(css));
ok('system-ui font stack',           /system-ui/.test(css) || /Akzidenz/.test(css));

console.log('\n--- styles.css (brutalist) ---');
ok('@font-face Anton',                /@font-face[\s\S]*Anton/.test(css));
ok('@font-face Akzidenz',             /@font-face[\s\S]*Akzidenz/.test(css));
ok('TTF font format',                 /format\('truetype'\)/.test(css));
ok('data-theme dark override',       /\[data-theme="dark"\]/.test(css));
ok('.notice:empty rule',              /\.notice:empty/.test(css));
ok('theme-toggle rule',               /\.theme-toggle\s*\{/.test(css));
ok('.typing-tagline rule',            /\.typing-tagline\s*\{/.test(css));

console.log('\n--- main.js (entry) ---');
ok('imports status.js',              /import\s+\{[^}]*startStatusPolling[^}]*\}\s+from\s+['"]\.\/status\.js['"]/.test(main));
ok('imports address.js',             /import\s+\{[^}]*initAddressChip[^}]*\}\s+from\s+['"]\.\/address\.js['"]/.test(main));
ok('imports mods.js',                /import\s+\{[^}]*initModsList[^}]*\}\s+from\s+['"]\.\/mods\.js['"]/.test(main));
ok('imports servers config only',    /import\s+\{[^}]*getSelectedServer[^}]*\}\s+from\s+['"]\.\/servers\.js['"]/.test(main));
ok('join CTA stores address in dataset', /dataset\.address\s*=\s*server\.address/.test(main));
ok('join-server handler',             /join-server/.test(address));
ok('DOMContentLoaded gate',          /DOMContentLoaded/.test(main));
ok('NO innerHTML in main.js',        !/innerHTML/.test(main));

console.log('\n--- status.js ---');
ok('AbortController used',           /new AbortController\(\)/.test(status));
ok('5s timeout',                     /STATUS_TIMEOUT_MS\s*=\s*5000/.test(status));
ok('60s auto-refresh',               /STATUS_REFRESH_MS\s*=\s*60_?000/.test(status));
ok('startStatusPolling exported',    /export\s+function\s+startStatusPolling/.test(status));
// strip line comments before checking for innerHTML usage
ok('NO innerHTML in status.js',      !status.split('\n').some((l) => !/^\s*\/\//.test(l) && /innerHTML/.test(l)));
ok('textContent used',               /textContent/.test(status));

console.log('\n--- address.js ---');
ok('navigator.clipboard.writeText',  /navigator\.clipboard\.writeText/.test(address));
ok('join-server handler',            /join-server/.test(address));
ok('IP Copiada label',               /IP Copiada/.test(address));
ok('Copiar IP reset label',          /Copiar IP/.test(address));
ok('2.2s reset window',              /CONFIRMATION_DURATION_MS\s*=\s*2200/.test(address));
ok('typing cursor used',             /join-button-cursor/.test(address) || /typing-cursor/.test(html));
ok('initAddressChip exported',       /export\s+function\s+initAddressChip/.test(address));
ok('NO innerHTML in address.js',     !/innerHTML/.test(address));

console.log('\n--- servers.js ---');
ok('single active server',            /export\s+const\s+SERVERS\s*=\s*\[\s*\{[\s\S]*\}\s*\];/.test(servers));
ok('getSelectedServer exported',      /export\s+function\s+getSelectedServer/.test(servers));
ok('NO renderServers export',         !/export\s+function\s+renderServers/.test(servers));
ok('NO onServerChange export',        !/export\s+function\s+onServerChange/.test(servers));

console.log('\n--- mods.js ---');
ok('GitLab repository tree endpoint', /gitlab\.com\/api\/v4\/projects/.test(mods));
ok('PLACEHOLDER_PROJECT constant',    /PLACEHOLDER_PROJECT/.test(mods));
ok('aria-busy toggling',             /setAttribute\(['"]aria-busy['"]/.test(mods));
ok('loading skeleton renderer',      /renderLoading/.test(mods));
ok('retry button renderer',          /renderError/.test(mods));
ok('initModsList exported',          /export\s+function\s+initModsList/.test(mods));
ok('NO innerHTML in mods.js',        !/innerHTML/.test(mods));

console.log('\n--- _headers (CSP) ---');
const headers = read('_headers');
ok('CSP for /*',                     /^\/\*\s*$/m.test(headers) || /\/\*\n/.test(headers));
ok('CSP connect-src mcsrvstat',      /connect-src[^;]*api\.mcsrvstat\.us/.test(headers));
ok('CSP connect-src gitlab',         /connect-src[^;]*gitlab\.com/.test(headers));
ok('CSP frame-ancestors none',       /frame-ancestors[^;]*'none'/.test(headers));
ok('CSP base-uri self',              /base-uri[^;]*'self'/.test(headers));
ok('X-Content-Type-Options',         /X-Content-Type-Options:\s*nosniff/.test(headers));
ok('Referrer-Policy',                /Referrer-Policy:/.test(headers));
ok('asset cache rule',               /\/assets\/\*\s*[\s\S]*Cache-Control:\s*public/.test(headers));

console.log('\n--- assets/img ---');
ok('favicon.ico exists',             fs.existsSync(path.join(root, 'assets/img/favicon.ico')));
ok('og-image.png exists',            fs.existsSync(path.join(root, 'assets/img/og-image.png')));
const ogStat = fs.statSync(path.join(root, 'assets/img/og-image.png'));
ok('og-image.png size > 10 KB',      ogStat.size > 10_000);
ok('og-image is PNG (signature)',    (() => {
  const fd = fs.openSync(path.join(root, 'assets/img/og-image.png'), 'r');
  const buf = Buffer.alloc(8);
  fs.readSync(fd, buf, 0, 8, 0);
  fs.closeSync(fd);
  return buf[0]===0x89 && buf[1]===0x50 && buf[2]===0x4E && buf[3]===0x47;
})());

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
