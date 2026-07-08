// generate-og.js — produces a static 1200×630 PNG (og-image.png) using
// ONLY Node's built-in modules. No npm install, no sharp, no canvas.
// This file is a build-time helper, not part of the deployed site —
// keep it next to the image, but it doesn't ship to Cloudflare Pages.
//
// Run:  node scripts/generate-og.js
//
// PNG byte layout is written by hand: signature + IHDR + IDAT (zlib
// deflate of raw RGBA scanlines with the standard PNG filter byte 0)
// + IEND. Text is rendered as raw 5×7 bitmap glyphs baked into the
// script — enough for ASCII titles and the server address.

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const W = 1200;
const H = 630;
const OUT = path.resolve(__dirname, '..', 'assets', 'img', 'og-image.png');

// ----- 5x7 bitmap font (only the glyphs we need) -----
// Each glyph is 7 rows of 5 bits, MSB = leftmost pixel.
const FONT = {
  ' ': ["00000","00000","00000","00000","00000","00000","00000"],
  '0': ["01110","10001","10011","10101","11001","10001","01110"],
  '1': ["00100","01100","00100","00100","00100","00100","01110"],
  '2': ["01110","10001","00001","00010","00100","01000","11111"],
  '3': ["11110","00001","00001","01110","00001","00001","11110"],
  '4': ["00010","00110","01010","10010","11111","00010","00010"],
  '5': ["11111","10000","11110","00001","00001","10001","01110"],
  '6': ["00110","01000","10000","11110","10001","10001","01110"],
  '7': ["11111","00001","00010","00100","01000","01000","01000"],
  '8': ["01110","10001","10001","01110","10001","10001","01110"],
  '9': ["01110","10001","10001","01111","00001","00010","01100"],
  'A': ["01110","10001","10001","11111","10001","10001","10001"],
  'B': ["11110","10001","10001","11110","10001","10001","11110"],
  'C': ["01110","10001","10000","10000","10000","10001","01110"],
  'D': ["11110","10001","10001","10001","10001","10001","11110"],
  'E': ["11111","10000","10000","11110","10000","10000","11111"],
  'F': ["11111","10000","10000","11110","10000","10000","10000"],
  'G': ["01110","10001","10000","10111","10001","10001","01110"],
  'H': ["10001","10001","10001","11111","10001","10001","10001"],
  'I': ["01110","00100","00100","00100","00100","00100","01110"],
  'J': ["00111","00010","00010","00010","00010","10010","01100"],
  'K': ["10001","10010","10100","11000","10100","10010","10001"],
  'L': ["10000","10000","10000","10000","10000","10000","11111"],
  'M': ["10001","11011","10101","10101","10001","10001","10001"],
  'N': ["10001","10001","11001","10101","10011","10001","10001"],
  'O': ["01110","10001","10001","10001","10001","10001","01110"],
  'P': ["11110","10001","10001","11110","10000","10000","10000"],
  'Q': ["01110","10001","10001","10001","10101","10010","01101"],
  'R': ["11110","10001","10001","11110","10100","10010","10001"],
  'S': ["01111","10000","10000","01110","00001","00001","11110"],
  'T': ["11111","00100","00100","00100","00100","00100","00100"],
  'U': ["10001","10001","10001","10001","10001","10001","01110"],
  'V': ["10001","10001","10001","10001","10001","01010","00100"],
  'W': ["10001","10001","10001","10101","10101","10101","01010"],
  'X': ["10001","10001","01010","00100","01010","10001","10001"],
  'Y': ["10001","10001","10001","01010","00100","00100","00100"],
  'Z': ["11111","00001","00010","00100","01000","10000","11111"],
  '.': ["00000","00000","00000","00000","00000","01100","01100"],
  ',': ["00000","00000","00000","00000","01100","01100","01000"],
  ':': ["00000","01100","01100","00000","01100","01100","00000"],
  '-': ["00000","00000","00000","11111","00000","00000","00000"],
  '_': ["00000","00000","00000","00000","00000","00000","11111"],
  '&': ["01100","10010","10100","01000","10101","10010","01101"],
  '·': ["00000","00000","01100","01100","00000","00000","00000"],
  '/': ["00001","00010","00010","00100","01000","01000","10000"],
};

const GLYPH_W = 5;
const GLYPH_H = 7;
const CHAR_KERN = 1; // 1 pixel gap between chars

// ----- Pixel buffer (RGBA, top-down scanlines) -----
const buf = Buffer.alloc(W * H * 4);
function setPx(x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = r; buf[i+1] = g; buf[i+2] = b; buf[i+3] = a;
}
function blendPx(x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  const dr = buf[i], dg = buf[i+1], db = buf[i+2], da = buf[i+3];
  const af = a / 255;
  buf[i]   = Math.round(dr * (1 - af) + r * af);
  buf[i+1] = Math.round(dg * (1 - af) + g * af);
  buf[i+2] = Math.round(db * (1 - af) + b * af);
  buf[i+3] = Math.max(da, a);
}

function fillRect(x0, y0, w, h, r, g, b, a = 255) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      setPx(x, y, r, g, b, a);
    }
  }
}

// Linear gradient between two RGB triples at top-left → bottom-right.
function fillGradient() {
  const c0 = [31, 42, 68];
  const c1 = [8, 10, 16];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = ((x / (W - 1)) + (y / (H - 1))) / 2;
      const r = Math.round(c0[0] + (c1[0] - c0[0]) * t);
      const g = Math.round(c0[1] + (c1[1] - c0[1]) * t);
      const b = Math.round(c0[2] + (c1[2] - c0[2]) * t);
      setPx(x, y, r, g, b, 255);
    }
  }
}

// Soft radial glow.
function fillRadial(cx, cy, radius, r, g, b, maxA) {
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      const dx = x - cx, dy = y - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > radius) continue;
      const a = Math.round(maxA * (1 - d / radius) ** 2);
      blendPx(x, y, r, g, b, a);
    }
  }
}

function textWidth(s, scale) {
  return s.length * (GLYPH_W + CHAR_KERN) * scale - CHAR_KERN * scale;
}

function drawText(s, x, y, scale, r, g, b) {
  let cx = x;
  const up = s.toUpperCase ? s.toUpperCase() : s;
  for (let i = 0; i < up.length; i++) {
    const ch = up[i];
    const glyph = FONT[ch] || FONT['?'];
    for (let row = 0; row < GLYPH_H; row++) {
      const bits = glyph[row];
      for (let col = 0; col < GLYPH_W; col++) {
        if (bits[col] === '1') {
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) {
              setPx(cx + col * scale + sx, y + row * scale + sy, r, g, b, 255);
            }
          }
        }
      }
    }
    cx += (GLYPH_W + CHAR_KERN) * scale;
  }
  return cx - CHAR_KERN * scale;
}

// ----- Compose the image -----
fillGradient();

// Green glow behind the title
fillRadial(360, 280, 380, 74, 222, 128, 70);

// Right-side grass-block motif (branding)
{
  const bx = 940, by = 180, bw = 160, bh = 160;
  fillRect(bx, by, bw, bh, 122, 74, 43, 255);
  // grass cap gradient (top brighter, bottom darker)
  for (let yy = 0; yy < 40; yy++) {
    const t = yy / 39;
    const gr = Math.round(92 + (34 - 92) * t);
    const gg = Math.round(240 + (197 - 240) * t);
    const gb = Math.round(155 + (94 - 155) * t);
    fillRect(bx, by + yy, bw, 1, gr, gg, gb, 255);
  }
  // pixel speckles on dirt
  fillRect(bx + 24, by + 70, 8, 8, 90, 52, 30, 255);
  fillRect(bx + 60, by + 96, 8, 8, 90, 52, 30, 255);
  fillRect(bx + 100, by + 76, 8, 8, 90, 52, 30, 255);
  fillRect(bx + 130, by + 110, 8, 8, 90, 52, 30, 255);
  fillRect(bx + 44, by + 124, 8, 8, 90, 52, 30, 255);
  // outline
  for (let x = bx; x < bx + bw; x++) { setPx(x, by, 255,255,255,40); setPx(x, by+bh-1, 0,0,0,80); }
  for (let y = by; y < by + bh; y++) { setPx(bx, y, 255,255,255,40); setPx(bx+bw-1, y, 0,0,0,80); }
}

// Title: D & GK SURVIVAL
{
  const s = 'D & GK SURVIVAL';
  const scale = 10;
  const x = 80, y = 170;
  // soft shadow
  drawText(s, x + 4, y + 4, scale, 0, 0, 0);
  drawText(s, x, y, scale, 245, 247, 255);
}

// Subtitle
{
  const s = 'MINECRAFT SURVIVAL SERVER';
  const scale = 3;
  const x = 82, y = 300;
  drawText(s, x, y, scale, 185, 204, 255);
}

// Divider
fillRect(80, 380, 160, 4, 74, 222, 128, 255);

// Address label
{
  const s = 'IP DEL SERVIDOR';
  const scale = 2;
  drawText(s, 80, 410, scale, 159, 188, 255);
}

// Address value
{
  const s = 'DGK.HE4D.NET';
  const scale = 6;
  drawText(s, 80, 445, scale, 245, 247, 255);
}

// Footer
{
  const s = 'JOIN VIA BUTTON OR COPY IP';
  const scale = 2;
  drawText(s, 80, 560, scale, 159, 188, 255);
}

// ----- PNG encoding -----
function crc32(buf) {
  let c, table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const td = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

// Build raw scanlines with filter byte 0 (None) per row.
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  const rowOff = y * (W * 4 + 1);
  raw[rowOff] = 0;
  buf.copy(raw, rowOff + 1, y * W * 4, (y + 1) * W * 4);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;   // bit depth
ihdr[9] = 6;   // color type RGBA
ihdr[10] = 0;  // compression
ihdr[11] = 0;  // filter
ihdr[12] = 0;  // interlace

const idat = zlib.deflateSync(raw, { level: 9 });

const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const png = Buffer.concat([
  signature,
  chunk('IHDR', ihdr),
  chunk('IDAT', idat),
  chunk('IEND', Buffer.alloc(0)),
]);

fs.writeFileSync(OUT, png);
const stat = fs.statSync(OUT);
console.log(`og-image written: ${OUT} (${stat.size} bytes, ${W}x${H})`);
