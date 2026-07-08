# D & GK Survival — Landing Page

Static landing page for a small Minecraft survival server at
**https://dgk.he4d.net/**. No build step, no framework, no backend —
just a handful of HTML/CSS/JS files served by Cloudflare Pages.

Brutalist monochrome design. Self-hosted fonts (Anton + Akzidenz Grotesk BE).
Dark/light theme toggle with localStorage persistence.

## Table of Contents

- [Architecture](#architecture)
- [Design](#design)
- [Data sources](#data-sources)
- [Setup](#setup)
- [Deployment](#deployment)
- [Day-to-day operations](#day-to-day-operations)
- [Local dev](#local-dev)
- [Cloudflare Workers Enhancements](#cloudflare-workers-enhancements-optional)
- [Files you might edit](#files-you-might-edit)
- [Files you should NOT need to touch](#files-you-should-not-need-to-touch)

```
.
├── index.html          # structure only — no inline styles or scripts
├── _headers            # Cloudflare Pages: CSP + asset caching
├── README.md
├── news/               # news/info markdown files (consumed by news.js)
│   ├── index.json      # manifest of news entries
│   └── *.md            # one markdown file per news item
├── mods/               # .jar files (reference copy; GitLab repo is source)
└── assets/
    ├── css/styles.css  # single stylesheet, brutalist monochrome
    ├── fonts/          # self-hosted TTF fonts
    │   ├── Anton-Regular.ttf
    │   └── Berthold-Akzidenz-Grotesk-BE-Regular.ttf
    ├── js/
    │   ├── main.js     # entry point
    │   ├── status.js   # mcsrvstat.us widget
    │   ├── address.js  # server address chip + copy-to-clipboard
    │   ├── mods.js     # GitLab repo /mods/ folder listing
    │   ├── releases.js # GitLab Releases API listing
    │   ├── news.js     # news manifest + markdown renderer
    │   ├── servers.js  # server address list (config-driven)
    │   ├── theme.js    # dark/light theme toggle
    │   └── typing.js   # typing tagline animation
    └── img/
        ├── favicon.ico
        ├── favicon_dark.ico
        └── og-image.png  # 1200×630 social preview
```

## Architecture

| Layer        | Source                                                  |
| ------------ | ------------------------------------------------------- |
| Hosting      | Cloudflare Pages (custom domain `dgk.he4d.net`)         |
| Server status | [mcsrvstat.us](https://mcsrvstat.us) (client-side)    |
| Releases     | GitLab Releases API v4 (client-side, no auth)           |
| Mod list     | GitLab repository tree API (client-side, no auth)       |
| News         | GitLab repo `/news/` folder + marked.js for rendering   |
| DNS / TLS    | Cloudflare                                              |

## Design

Brutalist monochrome — no accent colors, no rounded corners, no gradients,
no shadows. Black, white, and grey only.

**Fonts** (self-hosted TTF in `assets/fonts/`):
- Display: Anton (headings, section titles, buttons)
- Body: Akzidenz Grotesk BE (paragraphs, labels, UI)
- Monospace: system stack (addresses, code, tags)

**Theme toggle**: top-right corner. Clicks flip `data-theme` on `<html>`
between `dark` (default) and `light`. Persisted via `localStorage`.

The friend who runs the Minecraft server only ever interacts with the
GitLab repo — pushes mods, runs `glab release create`, drops news
markdown files. They never clone or edit this repo.

## Data sources

1. **Server status** — `https://api.mcsrvstat.us/2/132.145.58.0`
   Returns a JSON object with `online`, `players.online`, `players.max`.
   Polled every 60 seconds; each request has a 5-second client timeout.

2. **Releases** — `https://gitlab.com/api/v4/projects/{PROJECT}/releases?per_page=5`
   Returns the latest 5 releases. Each has `tag_name`, `name`,
   `description`, `released_at`, and `assets.links[]` with download URLs.

3. **Mods** — `https://gitlab.com/api/v4/projects/{PROJECT}/repository/tree?path=mods&per_page=100&recursive=true`
   Lists files in the repo's `/mods/` folder. Each file links to its
   raw download URL with `?inline=false` to force download instead of
   inline rendering.

4. **News** — `https://gitlab.com/{owner}/{repo}/-/raw/main/news/index.json`
   followed by `https://gitlab.com/{owner}/{repo}/-/raw/main/news/<file>`
   for each entry. Markdown is rendered client-side with marked.js.

## Setup

### One-time: Cloudflare Pages project

Already configured. Custom domain `dgk.he4d.net` is bound. The build
command is empty, the output directory is the repo root.

### One-time: GitLab project setup

The page reads three data sources from a single GitLab repo:

- `/mods/` folder of `.jar` files (browsable mod list)
- Releases (modpack ZIP downloads)
- `/news/` folder of markdown files + `index.json` manifest

#### Creating the GitLab repository

1. **Create a public GitLab repo** (e.g., `he4d/dgk-modpack`):
   - Go to https://gitlab.com/projects/new
   - Name: `dgk-modpack`
   - Visibility: Public (required for API access without auth)
   - Initialize with README: Yes

2. **Add your friend as a collaborator**:
   - Go to Settings → Members → Invite members
   - Add their GitLab username with "Developer" role
   - They can now push mods and create releases

3. **Get the project identifier**:
   - URL-encode the project path: `he4d/dgk-modpack` → `he4d%2Fdgk-modpack`
   - Or find it in the GitLab API: `curl https://gitlab.com/api/v4/projects?search=dgk-modpack`

4. **Update the landing page**:
   - In `index.html`, find the meta tag:
     ```html
     <meta name="gitlab-project" content="YOUR_URL_ENCODED_PROJECT" />
     ```
   - Replace the content with your URL-encoded project (e.g., `he4d%2Fdgk-modpack`)
   - Commit and push → Cloudflare Pages redeploys automatically

#### CI/CD (no extra setup needed)

The `.gitlab-ci.yml` in the repo handles release packaging automatically.
When you push a version tag (`git tag v1.X && git push --tags`), CI:

1. Zips the `mods/` folder
2. Uploads the ZIP as a project attachment
3. Creates a GitLab Release with the ZIP as a download link

This uses GitLab's built-in `CI_JOB_TOKEN` — no Personal Access Token or
CI variables to configure. It works out of the box.

> **Note**: The CI runner needs to be enabled for your project. For
> GitLab.com repos it's enabled by default. For self-hosted instances,
> go to Settings → CI/CD → Runners and ensure a runner is available.

#### GitLab instance URL

- **GitLab.com**: `https://gitlab.com` (default)
- **Self-hosted**: `https://gitlab.your-domain.com`

The landing page uses `https://gitlab.com` by default. For self-hosted instances, update the API URLs in:
- `assets/js/mods.js` (line 31, 132-134)
- `assets/js/releases.js` (line 176)
- `assets/js/news.js` (line 174)

## Deployment

Push to `main` on the Git remote that Cloudflare Pages is watching.
The page redeploys automatically within ~30 seconds. No build step.

## Day-to-day operations

### Updating the mod list (your friend)

```bash
cd dgk-modpack
cp /path/to/new-mod-1.2.3.jar mods/
git add mods/new-mod-1.2.3.jar
git commit -m "Add new-mod 1.2.3"
git push
```

The page picks up the new file on next load — no rebuild, no code change.

### Publishing a new release

Push a version tag — CI handles the rest:

```bash
git tag v1.3
git push --tags
```

CI will zip `mods/` and create a GitLab Release with the ZIP attached.
The release shows up in the page's Releases section on next refresh.

### Posting a news entry (your friend)

1. Create a markdown file in `news/`, e.g. `2026-07-12-event.md`:
   ```markdown
   # Build Competition This Saturday

   First-place prize: 10 diamonds per build, voted by the community.
   ```
2. Add an entry to `news/index.json`:
   ```json
   [
     {
       "id": "build-comp-2026-07",
       "title": "Build Competition",
       "date": "2026-07-12",
       "file": "2026-07-12-event.md"
     }
   ]
   ```
3. Commit + push. The page picks it up on next refresh.

### Adding a new server mode

1. Create the SRV record on Cloudflare DNS:
   ```
   _minecraft._tcp.hardcore.dgk.he4d.net  SRV  0 5 25565 dgk.he4d.net
   ```
2. Edit `assets/js/servers.js` and uncomment/add the entry:
   ```js
   { name: 'Hardcore', address: 'hardcore.dgk.he4d.net', mode: 'live' },
   ```
3. Push. The Connect section updates automatically.

### Flipping the map button from "Próximamente" to live

When the BlueMap deployment at `https://map.dgk.he4d.net/` is ready:

1. Open `index.html`.
2. Find the `<a class="map-button">` block.
3. Delete the `<span class="badge badge--soon">Próximamente</span>` line.
4. Save → push to `main`. Done.

The comment above the badge in the HTML explains the same change.

### Swapping the server address

If the SRV record on Cloudflare is set up and resolving, the chip
displays `survival.dgk.he4d.net`. If SRV isn't ready yet, edit `index.html`
and change the text inside `<code id="address-value">` to the bare IP
(`132.145.58.0` or whatever the new IP is). The clipboard copy uses
the same text. Port is shown in the hint paragraph below the chip.

If the underlying IP/port actually changes, also update the
`const address = '...'` constant in `assets/js/main.js` (for the Join
button URI) and the `SERVER_IP` constant in `assets/js/status.js` (for
the status widget endpoint).

## Local dev

There's no build step, so any static server works:

```bash
npx serve .
# or
python -m http.server 8080
```

Then open http://localhost:8080/. The page tries to reach GitLab for
mods/releases/news — keep in mind the browser will block mixed content
if you're on `http://` (it'll still work for HTTPS-served tests).

### Regenerating the og-image

The `og-image.png` is static, but if you change the title or address,
regenerate it with the build helper:

```bash
node scripts/generate-og.js
```

Uses only Node's built-in modules — no `npm install`. The script lives
outside `assets/` so it doesn't get deployed with the site.

## Cloudflare Workers Enhancements (Optional)

The landing page works without Workers, but these enhancements can improve performance and reliability:

### API Proxy + Caching (Recommended)

**Problem:** Client-side API calls to mcsrvstat.us and GitLab are subject to:
- CORS restrictions (if APIs change policy)
- Rate limiting (100 requests/hour for mcsrvstat.us)
- No caching (every visitor fetches fresh data)

**Solution:** A Cloudflare Worker that proxies and caches API responses:

```javascript
// worker.js — API proxy with edge caching
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // Route: /api/status → mcsrvstat.us
    if (url.pathname === '/api/status') {
      const cacheKey = new Request(url.toString(), request);
      const cache = caches.default;
      
      let response = await cache.match(cacheKey);
      if (!response) {
        response = await fetch('https://api.mcsrvstat.us/2/132.145.58.0');
        response = new Response(response.body, response);
        response.headers.append('Cache-Control', 's-maxage=30'); // 30s cache
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
      }
      return response;
    }
    
    // Route: /api/mods → GitLab repository tree
    if (url.pathname === '/api/mods') {
      const projectId = env.GITLAB_PROJECT_ID || 'OWNER%2FREPO';
      const cacheKey = new Request(url.toString(), request);
      const cache = caches.default;
      
      let response = await cache.match(cacheKey);
      if (!response) {
        response = await fetch(
          `https://gitlab.com/api/v4/projects/${projectId}/repository/tree?path=mods&per_page=100`
        );
        response = new Response(response.body, response);
        response.headers.append('Cache-Control', 's-maxage=300'); // 5min cache
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
      }
      return response;
    }
    
    // Route: /api/releases → GitLab Releases API
    if (url.pathname === '/api/releases') {
      const projectId = env.GITLAB_PROJECT_ID || 'OWNER%2FREPO';
      const cacheKey = new Request(url.toString(), request);
      const cache = caches.default;
      
      let response = await cache.match(cacheKey);
      if (!response) {
        response = await fetch(
          `https://gitlab.com/api/v4/projects/${projectId}/releases?per_page=5`
        );
        response = new Response(response.body, response);
        response.headers.append('Cache-Control', 's-maxage=300'); // 5min cache
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
      }
      return response;
    }
    
    return new Response('Not found', { status: 404 });
  },
};
```

**Benefits:**
- 30s cache for server status (reduces mcsrvstat.us load)
- 5min cache for mods/releases (reduces GitLab API calls)
- Single endpoint for all API calls (simpler client code)
- No CORS issues (same-origin requests)

**Setup:**
1. Install Wrangler CLI: `npm install -g wrangler`
2. Create Worker: `wrangler init dgk-api-proxy`
3. Add `worker.js` code above
4. Configure `wrangler.toml`:
   ```toml
   name = "dgk-api-proxy"
   main = "worker.js"
   compatibility_date = "2024-01-01"
   
   [vars]
   GITLAB_PROJECT_ID = "he4d%2Fdgk-modpack"
   ```
5. Deploy: `wrangler deploy`
6. Update client-side JS to use `/api/status`, `/api/mods`, `/api/releases`

### Geolocation (Optional)

Show server region based on visitor location:

```javascript
// In the Worker
const country = request.cf?.country || 'US';
const region = request.cf?.region || 'Unknown';
// Pass to client via header or response body
```

### Bot Protection (Optional)

Enable Cloudflare Bot Management in the dashboard:
1. Go to Security → Bots
2. Enable Bot Fight Mode
3. Configure rules for the landing page

### A/B Testing (Optional)

Test different hero text or layouts:

```javascript
// In the Worker
const variant = Math.random() < 0.5 ? 'A' : 'B';
// Inject variant into HTML or serve different static assets
```

**Recommendation:** Start with **API Proxy + Caching** — it solves real problems (CORS, rate limits, latency) without complexity. The other enhancements are optional and can be added later.

## Files you might edit

- `index.html` — copy, the IP chip value, the rules list, the meta
  description, the og-image, the "Próximamente" badge on the map button,
  the GitLab project meta tag, the notice content, the hero subtitle.
- `assets/css/styles.css` — design tokens in `:root` (lines 30–47) cover
  most visual tweaks. Section comments group the rest by feature.
- `assets/js/main.js` — server name + address used to build the
  `minecraft://` URI for the Join button.
- `assets/js/status.js` — `SERVER_IP` for the mcsrvstat.us endpoint.
- `assets/js/servers.js` — server modes list. Add new game modes here.
- `assets/js/typing.js` — `TAGLINES` array for the cycling address text.

## Files you should NOT need to touch

- `assets/js/address.js`, `assets/js/mods.js`, `assets/js/releases.js`,
  `assets/js/news.js`, `assets/js/theme.js` —
  self-contained, all read config from meta tags or DOM.
- `_headers` — CSP is intentionally strict; loosen only if you add a
  new external resource.
- `assets/fonts/` — drop new TTF files here if changing fonts, but
  update `@font-face` in styles.css to reference them.