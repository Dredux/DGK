// typing.js — typing tagline animation.
//
// Cycles through taglines, typing each character then erasing,
// with a pause between each word. Taglines update when the
// selected server changes. Order is shuffled on each cycle.

const TYPE_SPEED_MS = 80;
const ERASE_SPEED_MS = 40;
const PAUSE_MS = 3000;

let currentTaglines = [];
let activeTimer = null;

// Shared aesthetic lines (appear on all server types)
const SHARED_LINES = [
  'POWERED BY HE4D GAMING',
  'CURATED BY DREDUX & GHOSTKAGE',
  'MINECRAFT 1.21.1',
  'JOIN THE ADVENTURE',
  'BUILT FOR THE COMMUNITY',
];

const SERVER_LINES = {
  modded: [
    'SURVIVAL.DGK.HE4D.NET',
    'MODDED · NEOFORGE 1.21.1',
    'CUSTOM MODPACK SERVER',
    'CREATE · ICE AND FIRE · MORE',
  ],
  vanilla: [
    'VANILLA.DGK.HE4D.NET',
    'VANILLA · 1.21.1',
    'PURE MINECRAFT SURVIVAL',
    'NO MODS · NO LIMITS',
  ],
};

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildTaglines(serverType) {
  const server = SERVER_LINES[serverType] || SERVER_LINES.modded;
  // Interleave: 2 server-specific, then 1 shared, repeat
  const pool = shuffle([...server, ...SHARED_LINES]);
  return pool;
}

function stopLoop() {
  if (activeTimer) {
    clearTimeout(activeTimer);
    activeTimer = null;
  }
}

function typeLoop(el, taglines) {
  let lineIdx = 0;
  let charIdx = 0;
  let erasing = false;

  function tick() {
    const line = taglines[lineIdx];

    if (!erasing) {
      charIdx++;
      el.textContent = line.slice(0, charIdx);

      if (charIdx === line.length) {
        erasing = true;
        activeTimer = setTimeout(tick, PAUSE_MS);
        return;
      }
      activeTimer = setTimeout(tick, TYPE_SPEED_MS);
    } else {
      charIdx--;
      el.textContent = line.slice(0, charIdx);

      if (charIdx === 0) {
        erasing = false;
        lineIdx = (lineIdx + 1) % taglines.length;
        // Reshuffle when we've cycled through all
        if (lineIdx === 0) {
          const reshuffled = buildTaglines(currentServerType);
          taglines.length = 0;
          taglines.push(...reshuffled);
        }
        activeTimer = setTimeout(tick, TYPE_SPEED_MS);
        return;
      }
      activeTimer = setTimeout(tick, ERASE_SPEED_MS);
    }
  }

  tick();
}

let currentServerType = 'modded';

export function updateTypingTaglines(serverType) {
  const el = document.getElementById('typing-text');
  if (!el) return;
  if (serverType === currentServerType && currentTaglines.length > 0) return;

  currentServerType = serverType;
  currentTaglines = buildTaglines(serverType);

  stopLoop();
  el.textContent = '';
  typeLoop(el, currentTaglines);
}

export function initTypingTagline() {
  const el = document.getElementById('typing-text');
  if (!el) return;
  currentTaglines = buildTaglines('modded');
  typeLoop(el, currentTaglines);
}
