// mods.js — list of individual mods from GitLab repo's /mods/ folder.
//
// Endpoint:
//   GET https://gitlab.com/api/v4/projects/{PROJECT}/repository/tree
//        ?path=mods&per_page=100&recursive=true
//
// The page renders each file with its raw download URL:
//   https://gitlab.com/{owner}/{repo}/-/raw/main/{path}?inline=false
//
// Project is set via <meta name="gitlab-project" content="owner%2Frepo">
// in index.html. If the placeholder is still in place, we bail with a
// console warning so the page doesn't spam a 404 from GitLab.
//
// Rendering contract (elements must exist in index.html):
//   - <div id="mods-list"> — receives skeleton / list / error UI
//   - <span class="mods-updated-value"> — receives the formatted last-modified date
//
// The container has aria-live="polite" + aria-busy toggling in index.html,
// so screen readers get the loading → loaded transition.

const PLACEHOLDER_PROJECT = 'OWNER%2FREPO';

function getProject() {
  const meta = document.querySelector('meta[name="gitlab-project"]');
  if (!meta) return null;
  const value = (meta.getAttribute('content') || '').trim();
  return value || null;
}

function rawUrl(project, path) {
  return `https://gitlab.com/${decodeURIComponent(project)}/-/raw/main/${path}?inline=false`;
}

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function renderLoading(container) {
  clearNode(container);
  container.setAttribute('aria-busy', 'true');
  for (let i = 0; i < 3; i++) {
    const skel = document.createElement('div');
    skel.className = 'mod-skeleton';
    container.appendChild(skel);
  }
}

function renderEmpty(container) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');
  const p = document.createElement('p');
  p.className = 'mods-empty';
  p.textContent = 'La carpeta de mods está vacía.';
  container.appendChild(p);
}

function renderList(container, project, files) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');

  const list = document.createElement('ul');
  list.className = 'mods-list-inner';
  list.style.listStyle = 'none';
  list.style.margin = '0';
  list.style.padding = '0';
  list.style.display = 'grid';
  list.style.gap = '6px';

  for (const file of files) {
    const li = document.createElement('li');
    li.className = 'mod-item';

    const name = document.createElement('span');
    name.className = 'mod-name';

    const a = document.createElement('a');
    a.href = rawUrl(project, file.path);
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = file.name;

    name.appendChild(a);
    li.appendChild(name);
    list.appendChild(li);
  }

  container.appendChild(list);
}

function renderError(container, retry) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');

  const wrap = document.createElement('div');
  wrap.style.display = 'grid';
  wrap.style.gap = '8px';
  wrap.style.justifyItems = 'start';

  const msg = document.createElement('p');
  msg.className = 'mods-error';
  msg.textContent = 'No se pudieron cargar los mods — reintentar';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'retry-button';
  btn.textContent = 'Reintentar';
  btn.addEventListener('click', () => {
    renderLoading(container);
    retry();
  });

  wrap.appendChild(msg);
  wrap.appendChild(btn);
  container.appendChild(wrap);
}

async function fetchMods() {
  const container = document.getElementById('mods-list');
  if (!container) return;

  const project = getProject();
  if (!project || project === PLACEHOLDER_PROJECT) {
    console.warn(
      'GitLab project not configured. Set <meta name="gitlab-project" content="owner%2Frepo"> in index.html — see the comment block above the meta tag for setup steps.'
    );
    renderError(container, fetchMods);
    return;
  }

  renderLoading(container);

  const url =
    `https://gitlab.com/api/v4/projects/${project}/repository/tree` +
    `?path=mods&per_page=100&recursive=true`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const files = Array.isArray(data) ? data.filter(f => f.type === 'blob') : [];
    if (files.length === 0) {
      renderEmpty(container);
    } else {
      renderList(container, project, files);
    }
  } catch (err) {
    console.error('GitLab API fetch failed:', err);
    renderError(container, fetchMods);
  }
}

export function initModsList() {
  fetchMods();
}