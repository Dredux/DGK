// typing.js — typing tagline animation.
//
// Cycles through TAGLINES, typing each character then erasing,
// with a pause between each word. Restarts after CYCLE_MS.

const TAGLINES = ['SURVIVAL.DGK.HE4D.NET'];
const TYPE_SPEED_MS = 80;
const ERASE_SPEED_MS = 40;
const PAUSE_MS = 3000;
const CYCLE_MS = 10_000;

function typeLoop(el) {
  let lineIdx = 0;
  let charIdx = 0;
  let erasing = false;
  let timer = null;

  function tick() {
    const line = TAGLINES[lineIdx];

    if (!erasing) {
      charIdx++;
      el.textContent = line.slice(0, charIdx);

      if (charIdx === line.length) {
        erasing = true;
        timer = setTimeout(tick, PAUSE_MS);
        return;
      }
      timer = setTimeout(tick, TYPE_SPEED_MS);
    } else {
      charIdx--;
      el.textContent = line.slice(0, charIdx);

      if (charIdx === 0) {
        erasing = false;
        lineIdx = (lineIdx + 1) % TAGLINES.length;
        timer = setTimeout(tick, TYPE_SPEED_MS);
        return;
      }
      timer = setTimeout(tick, ERASE_SPEED_MS);
    }
  }

  tick();
}

export function initTypingTagline() {
  const el = document.getElementById('typing-text');
  if (!el) return;
  typeLoop(el);
}
