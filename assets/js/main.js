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

const CURSEFORGE_LINKS = {
  windows: {
    label: 'CurseForge para Windows',
    href: 'https://download.overwolf.com/install/Download?ExtensionId=cfiahnpaolfnlgaihhmobmnjdafknjnjdpdabpcm&utm_term=eyJkb21haW4iOiJjZi13ZWIifQ%3D%3D',
  },
  mac: {
    label: 'CurseForge para Mac',
    href: 'https://curseforge.overwolf.com/downloads/curseforge-latest.dmg',
  },
  linux: {
    label: 'CurseForge para Linux',
    href: 'https://curseforge.overwolf.com/downloads/curseforge-latest-linux.AppImage',
    extra: 'En Linux también puedes elegir <a href="https://curseforge.overwolf.com/downloads/curseforge-latest-linux.AppImage" target="_blank" rel="noopener noreferrer">.AppImage</a> o <a href="https://curseforge.overwolf.com/downloads/curseforge-latest-linux.deb" target="_blank" rel="noopener noreferrer">.deb</a>.',
  },
};

function detectPlatform() {
  const ua = navigator.userAgent || '';
  if (/android|iphone|ipad|ipod|windows phone|mobile/i.test(ua)) {
    document.body.classList.add('platform-no-java');
    return null;
  }

  const platformHint = String(navigator.userAgentData?.platform || navigator.platform || ua).toLowerCase();
  let platform = 'windows';

  if (platformHint.includes('mac') || platformHint.includes('darwin')) {
    platform = 'mac';
  } else if (platformHint.includes('linux') || platformHint.includes('x11') || platformHint.includes('cros')) {
    platform = 'linux';
  } else if (platformHint.includes('win')) {
    platform = 'windows';
  }

  document.body.classList.add(`platform-${platform}`);
  document.body.dataset.platform = platform;
  return platform;
}

function updateCurseForgeDownload(platform) {
  const downloadLink = document.getElementById('curseforge-download');
  const extra = document.getElementById('curseforge-download-extra');

  if (!downloadLink || !extra) return;

  const config = CURSEFORGE_LINKS[platform] || CURSEFORGE_LINKS.windows;

  downloadLink.textContent = config.label;
  downloadLink.href = config.href;

  if (config.extra) {
    extra.innerHTML = ` ${config.extra}`;
    extra.hidden = false;
  } else {
    extra.textContent = '';
    extra.hidden = true;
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
  const platform = detectPlatform();

  const server = getSelectedServer();

  initThemeToggle();
  initTypingTagline();
  initModpackIntro();
  initAddressChip();
  initNews();

  // Apply initial server config and start polling
  applyServerConfig(server);
  updateCurseForgeDownload(platform || 'windows');

});
