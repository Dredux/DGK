// main.js — entry point.
//
// Wires up the feature modules. Each module owns its own DOM bindings
// and lifecycle; main.js is just the orchestrator that fires everything
// on DOMContentLoaded.

import { startStatusPolling } from './status.js';
import { initAddressChip } from './address.js';
import { initModsList } from './mods.js';
import { initReleases } from './releases.js';
import { initNews } from './news.js';
import { renderServers, getSelectedServer } from './servers.js';
import { initThemeToggle } from './theme.js';
import { initTypingTagline } from './typing.js';

// Build the minecraft:// URI at runtime so the server name stays as
// the single source of truth. encodeURIComponent handles special
// characters like the "&" in "D & GK Survival" safely, and using
// the explicit IP + port (rather than the SRV hostname) inside the
// URI is more reliable across launcher versions.
function initJoinButton() {
  const link = document.getElementById('join-server');
  if (!link) return;

  // Update join button href when clicked, using the currently selected server
  link.addEventListener('click', (e) => {
    const server = getSelectedServer();
    if (server && server.mode === 'live') {
      link.href = `minecraft://?addServer=${encodeURIComponent(server.name)}|${server.address}`;
    } else {
      e.preventDefault();
    }
  });
}

function initServerList() {
  const container = document.getElementById('server-list');
  if (!container) return;
  renderServers(container);
}

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initTypingTagline();
  initJoinButton();
  initServerList();
  startStatusPolling();
  initAddressChip();
  initModsList();
  initReleases();
  initNews();
});