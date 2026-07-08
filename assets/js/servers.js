// servers.js — server address list.
//
// Edit this file to add more game modes. Each entry shows up as a row
// in the Connect section.
//
//   name:    display name (Spanish OK)
//   address: hostname the player adds in Minecraft
//   mode:    'live' shows normally; 'planned' shows muted with a "Pronto" badge
//
// To add a new mode (e.g. Hardcore):
//   1. Create the SRV record on Cloudflare DNS:
//        _minecraft._tcp.hardcore.dgk.he4d.net  SRV  ...
//   2. Add an entry below:
//        { name: 'Hardcore', address: 'hardcore.dgk.he4d.net', mode: 'live' },
//   3. Push. Page picks it up next refresh.

export const SERVERS = [
  { name: 'Survival', address: 'survival.dgk.he4d.net', mode: 'live' },
  // { name: 'Hardcore', address: 'hardcore.dgk.he4d.net', mode: 'planned' },
  // { name: 'Vanilla',  address: 'vanilla.dgk.he4d.net',  mode: 'planned' },
];

let selectedServerIndex = 0;

export function getSelectedServer() {
  return SERVERS[selectedServerIndex] || SERVERS[0];
}

export function renderServers(container) {
  if (!container) return;
  const rows = SERVERS.map((s, i) => {
    const isPlanned = s.mode === 'planned';
    const isSelected = i === selectedServerIndex;
    return `
      <li class="server-row${isPlanned ? ' server-row--planned' : ''}${isSelected ? ' server-row--selected' : ''}"
          data-index="${i}" ${isPlanned ? 'aria-disabled="true"' : 'role="button" tabindex="0"'}>
        <span class="server-row__name">${escapeHtml(s.name)}</span>
        <code class="server-row__address">${escapeHtml(s.address)}</code>
        ${isPlanned ? '<span class="server-row__badge">Pronto</span>' : ''}
      </li>
    `;
  }).join('');
  container.innerHTML = `<ul class="server-list">${rows}</ul>`;

  // Add click handlers for selectable rows
  container.querySelectorAll('.server-row:not(.server-row--planned)').forEach(row => {
    row.addEventListener('click', () => {
      const index = parseInt(row.dataset.index, 10);
      if (!isNaN(index) && index !== selectedServerIndex) {
        selectedServerIndex = index;
        updateSelection(container);
      }
    });
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        row.click();
      }
    });
  });
}

function updateSelection(container) {
  container.querySelectorAll('.server-row').forEach(row => {
    const index = parseInt(row.dataset.index, 10);
    row.classList.toggle('server-row--selected', index === selectedServerIndex);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}