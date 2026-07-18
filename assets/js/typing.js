// typing.js — typing tagline animation.
//
// Cycles through taglines, typing each character then erasing,
// with a pause between each word. Order is shuffled on each cycle.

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

const SERVER_LINES = [
  'MODDED · NEOFORGE 1.21.1',
  'CUSTOM MODPACK SERVER',
  'CREATE ECOSYSTEM · ALEXs COLLECTION · STELLARITY',
  'YUNGs COLLECTION · CATACLYSM · MCA REBORN',
  'MOWZIEs MOBS · DEEPER AND DARKER · TENSURA SERIES',
  'SOPHISTISATED BACKPACKS · DISTANT HORIZONS · INCENDIUM'
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildTaglines() {
  return shuffle([...SERVER_LINES, ...SHARED_LINES]);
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
          const reshuffled = buildTaglines();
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

export function updateTypingTaglines() {
  const el = document.getElementById('typing-text');
  if (!el) return;
  if (currentTaglines.length > 0) return;

  currentTaglines = buildTaglines();

  stopLoop();
  el.textContent = '';
  typeLoop(el, currentTaglines);
}

export function initTypingTagline() {
  const el = document.getElementById('typing-text');
  if (!el) return;
  currentTaglines = buildTaglines();
  typeLoop(el, currentTaglines);
}
