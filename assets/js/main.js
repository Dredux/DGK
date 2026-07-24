// main.js — entry point.
//
// Wires up the feature modules. Each module owns its own DOM bindings
// and lifecycle; main.js is just the orchestrator that fires everything
// on DOMContentLoaded.
//
// The active server drives multiple sections: status, mods visibility,
// install steps, and the join CTA.

import { checkServerStatus, startStatusPolling } from './status.js';
import { initAddressChip } from './address.js';
import { initModsList, setModsVisible } from './mods.js';
import { initReleases, setReleasesVisible } from './releases.js';
import { initNews } from './news.js?v=2';
import { getSelectedServer } from './servers.js';
import { initThemeToggle } from './theme.js';
import { initTypingTagline, updateTypingTaglines } from './typing.js';
import { initModpackIntro } from './intro.js';

function detectPlatform() {
  const ua = navigator.userAgent || '';
  if (/android|iphone|ipad|ipod|windows phone|mobile/i.test(ua)) {
    document.body.classList.add('platform-no-java');
  }
}

function updateAddressChip(server) {
  const copyTargets = [
    document.getElementById('join-server'),
    document.getElementById('copy-address'),
  ];

  copyTargets.forEach((element) => {
    if (element) element.dataset.address = server.address;
  });
}

let modsInitialized = false;
let releasesInitialized = false;

function applyServerConfig(server) {
  // Update status polling to new server address
  startStatusPolling(server.address);

  // Show/hide mods and releases based on server type
  const isModded = server.type === 'modded';
  setModsVisible(isModded);
  setReleasesVisible(isModded);
  const modpackIntro = document.querySelector('.modpack-intro');
  if (modpackIntro) {
    modpackIntro.style.display = isModded ? '' : 'none';
  }

  // Lazy-init mods and releases only when first needed (modded server)
  if (isModded) {
    if (!modsInitialized) { initModsList(); modsInitialized = true; }
    if (!releasesInitialized) { initReleases(); releasesInitialized = true; }
  }

  // Update typing taglines
  updateTypingTaglines();

  // Update CTA copy target
  updateAddressChip(server);
}

document.addEventListener('DOMContentLoaded', () => {
  detectPlatform();

  const server = getSelectedServer();

  initThemeToggle();
  initTypingTagline();
  initModpackIntro();
  initAddressChip();
  initNews();

  // Apply initial server config and start polling
  applyServerConfig(server);

});
