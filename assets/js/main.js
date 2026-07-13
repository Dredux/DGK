// main.js — entry point.
//
// Wires up the feature modules. Each module owns its own DOM bindings
// and lifecycle; main.js is just the orchestrator that fires everything
// on DOMContentLoaded.
//
// Server selection drives multiple sections: status, mods visibility,
// install steps, and the address chip.

import { checkServerStatus, startStatusPolling } from './status.js';
import { initAddressChip } from './address.js';
import { initModsList, setModsVisible } from './mods.js';
import { initReleases, setReleasesVisible } from './releases.js';
import { initNews } from './news.js?v=1';
import { renderServers, getSelectedServer, onServerChange } from './servers.js';
import { initThemeToggle } from './theme.js';
import { initTypingTagline, updateTypingTaglines } from './typing.js';

function detectPlatform() {
  const ua = navigator.userAgent || '';
  if (/android|iphone|ipad|ipod|windows phone|mobile/i.test(ua)) {
    document.body.classList.add('platform-no-java');
  }
}

function updateAddressChip(server) {
  const code = document.getElementById('address-value');
  if (code) code.textContent = server.address;
}

function updateNotice(server) {
  const notice = document.querySelector('.notice');
  if (!notice) return;
  notice.textContent = server.notice || '';
}

function updateInstallSteps() {
  const stepsSection = document.querySelector('.install-steps');
  if (!stepsSection) return;
  const step1Title = stepsSection.querySelector('.step:nth-child(1) .step-title');
  const step1Desc = stepsSection.querySelector('.step:nth-child(1) .step-desc');
  if (step1Title && step1Desc) {
    step1Title.textContent = 'Instala CurseForge';
    step1Desc.textContent = 'Cliente de modpacks compatible con NeoForge 1.21.1.';
  }

  const step2Title = stepsSection.querySelector('.step:nth-child(2) .step-title');
  const step2Desc = stepsSection.querySelector('.step:nth-child(2) .step-desc');
  if (step2Title && step2Desc) {
    step2Title.textContent = 'Descarga el modpack';
    step2Desc.textContent = 'Descarga el ZIP de la release más reciente abajo y cárgalo en CurseForge; los mods se instalan solos.';
  }

  const step3 = stepsSection.querySelector('.step:nth-child(3)');
  if (step3) {
    step3.style.display = '';
  }
}

function initJoinButton() {
  const link = document.getElementById('join-server');
  if (!link) return;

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

  // Update address chip
  updateAddressChip(server);

  // Update install steps
  updateInstallSteps();

  // Update notice
  updateNotice(server);
}

document.addEventListener('DOMContentLoaded', () => {
  detectPlatform();

  const server = getSelectedServer();

  initThemeToggle();
  initTypingTagline();
  initJoinButton();
  initServerList();
  initAddressChip();
  initNews();

  // Apply initial server config and start polling
  applyServerConfig(server);

  // React to server selection changes
  onServerChange(applyServerConfig);
});
