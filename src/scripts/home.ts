import { startStatusPolling } from './status';
import { initAddressChip } from './address';
import { initReleases, setReleasesVisible } from './releases';
import { initNews } from './news';
import { getSelectedServer, type ServerConfig } from './servers';
import { initTypingTagline } from './typing';

type Platform = 'windows' | 'mac' | 'linux';

const CURSEFORGE_LINKS: Record<Platform, { label: string; href: string; extra?: string }> = {
  windows: {
    label: 'CurseForge para Windows',
    href: 'https://download.overwolf.com/install/Download?ExtensionId=cfiahnpaolfnlgaihhmobmnjdafknjnjdpdabpcm&utm_term=eyJkb21haW4iOiJjZi13ZWIifQ%3D%3D',
  },
  mac: {
    label: 'CurseForge para Mac',
    href: 'https://curseforge.overwolf.com/downloads/curseforge-latest.dmg',
  },
  linux: {
    label: 'CurseForge con AppImage',
    href: 'https://curseforge.overwolf.com/downloads/curseforge-latest-linux.AppImage',
    extra: 'o el paquete <a href="https://curseforge.overwolf.com/downloads/curseforge-latest-linux.deb" target="_blank" rel="noopener noreferrer">deb de CurseForge</a>',
  },
};

function detectPlatform(): Platform {
  const ua = navigator.userAgent || '';
  if (/android|iphone|ipad|ipod|windows phone|mobile/i.test(ua)) {
    document.body.classList.add('platform-no-java');
    return 'windows';
  }

  const navData = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
  const platformHint = String(navData?.platform || navigator.platform || ua).toLowerCase();
  let platform: Platform = 'windows';

  if (platformHint.includes('mac') || platformHint.includes('darwin')) {
    platform = 'mac';
  } else if (platformHint.includes('linux') || platformHint.includes('x11') || platformHint.includes('cros')) {
    platform = 'linux';
  }

  document.body.classList.add(`platform-${platform}`);
  document.body.dataset.platform = platform;
  return platform;
}

function updateCurseForgeDownload(platform: Platform) {
  const downloadLink = document.getElementById('curseforge-download') as HTMLAnchorElement | null;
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

function applyServerConfig(server: ServerConfig) {
  startStatusPolling(server.statusAddress || server.address);

  const isModded = server.type === 'modded';
  setReleasesVisible(isModded);

  const modpackIntro = document.querySelector('.modpack-intro') as HTMLElement | null;
  if (modpackIntro) {
    modpackIntro.style.display = isModded ? '' : 'none';
  }

  const noticeEl = document.querySelector('.notice');
  if (noticeEl && server.notice) {
    noticeEl.textContent = server.notice;
  }

  const copyTargets = [
    document.getElementById('join-server'),
    document.getElementById('copy-address'),
  ];
  copyTargets.forEach((el) => {
    if (el) el.dataset.address = server.address;
  });

  if (isModded) {
    initReleases();
  }
}

export function initHome() {
  const platform = detectPlatform();
  const server = getSelectedServer();

  initTypingTagline(server.taglines);
  initAddressChip();
  initNews();
  applyServerConfig(server);
  updateCurseForgeDownload(platform);
}
