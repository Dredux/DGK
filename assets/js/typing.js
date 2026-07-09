// typing.js — typing tagline animation.
//
// Cycles through taglines, typing each character then erasing,
// with a pause between each word. Taglines update when the
// selected server changes.

const TYPE_SPEED_MS = 80;
const ERASE_SPEED_MS = 40;
const PAUSE_MS = 3000;

let currentTaglines = [];
let activeTimer = null;

const TAGLINES_BY_TYPE = {
  modded: [
    'SURVIVAL.DGK.HE4D.NET',
    'MODDED · NEOFORGE 1.21.1',
    'D & GK CUSTOM SERVER',
  ],
  vanilla: [
    'VANILLA.DGK.HE4D.NET',
    'VANILLA · 1.21.1',
    'D & GK PURE SURVIVAL',
  ],
};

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
        activeTimer = setTimeout(tick, TYPE_SPEED_MS);
        return;
      }
      activeTimer = setTimeout(tick, ERASE_SPEED_MS);
    }
  }

  tick();
}

export function updateTypingTaglines(serverType) {
  const el = document.getElementById('typing-text');
  if (!el) return;

  const taglines = TAGLINES_BY_TYPE[serverType] || TAGLINES_BY_TYPE.modded;
  const taglineKey = taglines.join('|');

  // Only restart if taglines actually changed
  if (taglineKey === currentTaglines.join('|')) return;
  currentTaglines = taglines;

  stopLoop();
  el.textContent = '';
  typeLoop(el, taglines);
}

export function initTypingTagline() {
  const el = document.getElementById('typing-text');
  if (!el) return;
  currentTaglines = TAGLINES_BY_TYPE.modded;
  typeLoop(el, currentTaglines);
}
