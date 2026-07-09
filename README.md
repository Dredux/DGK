# D & GK Survival — Landing Page

Static landing page for a small Minecraft survival server at
**https://dgk.he4d.net/**. No build step, no framework, no backend —
just a handful of HTML/CSS/JS files served by Cloudflare Pages.

Brutalist monochrome design. Self-hosted fonts (Anton + Akzidenz Grotesk BE).
Dark/light theme toggle with localStorage persistence.

## Table of Contents

- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Design](#design)
- [Data sources](#data-sources)
- [Deployment](#deployment)
- [Day-to-day operations](#day-to-day-operations)
- [Local dev](#local-dev)
- [Cloudflare Workers Enhancements](#cloudflare-workers-enhancements-optional)
- [Files you might edit](#files-you-might-edit)
- [Files you should NOT need to touch](#files-you-should-not-need-to-touch)

## Architecture

| Layer         | Source                                                  |
| ------------- | ------------------------------------------------------- |
| Hosting       | Cloudflare Pages (custom domain `dgk.he4d.net`)         |
| Server status | [mcsrvstat.us](https://mcsrvstat.us) (client-side)     |
| Releases      | GitLab Releases API v4 (client-side, no auth)           |
| Mod list      | GitLab repository tree API (client-side, no auth)       |
| News          | GitLab repo `/news/` folder + marked.js for rendering   |
| CI/CD         | GitLab CI — auto-zips mods on tag push                  |
| DNS / TLS     | Cloudflare                                              |

The GitLab repo (`he4d_crew/dgk_minecraft`) is **public** — this is
required for the client-side API calls to work without authentication.

## Project structure

```
.
├── index.html            # structure only — no inline styles or scripts
├── _headers              # Cloudflare Pages: CSP + asset caching
├── wrangler.jsonc        # Cloudflare deploy config (excludes mods from deploy)
├── .gitlab-ci.yml        # CI pipeline: zip mods + create release on tag push
├── README.md
├── mods/                 # .jar files — tracked in repo, excluded from deploy
├── news/                 # news/info markdown files (consumed by news.js)
│   ├── index.json        # manifest of news entries
│   └── *.md              # one markdown file per news item
├── scripts/
│   ├── generate-og.js    # builds og-image.png (Node, no deps)
│   └── verify.js         # project health check
└── assets/
    ├── css/styles.css    # single stylesheet, brutalist monochrome
    ├── fonts/            # self-hosted TTF fonts
    │   ├── Anton-Regular.ttf
    │   └── Berthold-Akzidenz-Grotesk-BE-Regular.ttf
    ├── js/
    │   ├── main.js       # entry point
    │   ├── status.js     # mcsrvstat.us widget
    │   ├── address.js    # server address chip + copy-to-clipboard
    │   ├── mods.js       # GitLab repo /mods/ folder listing
    │   ├── releases.js   # GitLab Releases API listing
    │   ├── news.js       # news manifest + markdown renderer
    │   ├── servers.js    # server address list (config-driven)
    │   ├── theme.js      # dark/light theme toggle + favicon swap
    │   └── typing.js     # typing tagline animation
    └── img/
        ├── favicon.ico       # light theme favicon
        ├── favicon_dark.ico  # dark theme favicon
        └── og-image.png      # 1200×630 social preview
```

## Design

Brutalist monochrome — no accent colors, no rounded corners, no gradients,
no shadows. Black, white, and grey only.

**Fonts** (self-hosted TTF in `assets/fonts/`):
- Display: Anton (headings, section titles, buttons)
- Body: Akzidenz Grotesk BE (paragraphs, labels, UI)
- Monospace: system stack (addresses, code, tags)

**Theme toggle**: top-right corner. Clicks flip `data-theme` on `<html>`
between `dark` (default) and `light`. Persisted via `localStorage`.
The favicon swaps between `favicon.ico` and `favicon_dark.ico` to match.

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

## Deployment

### Cloudflare Pages

Push to `main` on the Git remote that Cloudflare Pages is watching.
Cloudflare builds and deploys automatically within ~30 seconds.

The `wrangler.jsonc` config uses a build step that copies only deployable
files (`index.html`, `_headers`, `assets/`) into a `dist/` folder. The
`mods/` directory is large (hundreds of MB) and is excluded from the
deploy — it only exists in the Git repo for CI to zip up for releases.

### GitLab CI releases

The `.gitlab-ci.yml` handles release packaging automatically.
When you push a version tag, CI:

1. Zips the `mods/` folder
2. Stores the ZIP as a CI artifact
3. Creates a GitLab Release with the ZIP as a download link

This uses GitLab's built-in `CI_JOB_TOKEN` — no Personal Access Token
or CI variables to configure. It works out of the box.

> **Note**: The CI runner needs to be enabled for your project. For
> GitLab.com repos it's enabled by default. For self-hosted instances,
> go to Settings → CI/CD → Runners and ensure a runner is available.

## Day-to-day operations

### Updating the mod list

```bash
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

### Posting a news entry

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

### Health check

Run the verification script to check the project is in good shape:

```bash
node scripts/verify.js
```

Checks HTML structure, CSS rules, JS imports, file existence, and more.

## Cloudflare Workers Enhancements (Optional)

The landing page works without Workers, but these enhancements can improve
performance and reliability. See the [GitLab project](https://gitlab.com/he4d_crew/dgk_minecraft)
for future work on a `_worker.js` API proxy.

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
- `wrangler.jsonc` — Cloudflare deploy config. Only change if you add
  new files that need deploying.
- `.gitlab-ci.yml` — CI pipeline. Only change if you modify the release
  workflow.
