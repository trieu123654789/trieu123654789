import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');

const FONT_400_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2'
);
const FONT_700_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-700-normal.woff2'
);

const [font400Buf, font700Buf] = await Promise.all([
  fs.readFile(FONT_400_PATH),
  fs.readFile(FONT_700_PATH),
]);

const ICONS_BY_SLUG = new Map(
  Object.values(simpleIcons)
    .filter((i) => i && typeof i === 'object' && i.slug && i.path)
    .map((i) => [i.slug, i.path])
);

// Clean 24x24 fallback line icons when simple-icons does not include a brand
const FALLBACK_LINE_ICONS = {
  java: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 12h9v4a4 4 0 0 1-4 4h-1a4 4 0 0 1-4-4v-4Z"/>
    <path d="M15 13h2.2a2.3 2.3 0 0 1 0 4.6H15"/>
    <path d="M9 9c0-1.5 1.5-1.5 1.5-3S9 4.5 9 3"/>
    <path d="M12.5 9c0-1.5 1.5-1.5 1.5-3s-1.5-1.5-1.5-3"/>
    <path d="M5 21h12"/>
  </g>`,
  csharp: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M11 8.5a4.5 4.5 0 1 0 0 7"/>
    <path d="M15 8v8M18.5 8v8M13.5 10.5h6.5M13.5 13.5h6.5"/>
  </g>`,
  linkedin: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="3"/>
    <path d="M7.5 10.5v6M7.5 7.5v.1"/>
    <path d="M11.5 16.5v-6M11.5 12.5a2.5 2.5 0 0 1 5 0v4"/>
  </g>`,
  mail: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="5" width="18" height="14" rx="2.5"/>
    <path d="m4 7 8 6 8-6"/>
  </g>`,
  default: `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4" y="4" width="7" height="7" rx="1.5"/>
    <rect x="13" y="4" width="7" height="7" rx="1.5"/>
    <rect x="4" y="13" width="7" height="7" rx="1.5"/>
    <rect x="13" y="13" width="7" height="7" rx="1.5"/>
  </g>`,
};

// 5x7 pixel font for header name (uppercase A-Z, 0-9, space, -, _, .)
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function lerpColor(c1, c2, t) {
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

// Build 7 shades of accent from the 4 non-empty square colors
function buildSevenShades(squares) {
  const stops = squares.slice(1); // 4 accent stops
  const shades = [];
  for (let i = 0; i < 7; i++) {
    const pos = (i / 6) * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(pos));
    const t = pos - idx;
    shades.push(lerpColor(stops[idx], stops[idx + 1], t));
  }
  return shades;
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function formatNumber(n) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let cur = '';
  let truncated = false;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
    } else if (lines.length < maxLines - 1) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      truncated = true;
      break;
    }
  }
  if (cur) lines.push(cur);
  if (truncated && lines.length > 0) {
    let last = lines[lines.length - 1];
    if (last.length > maxChars - 1) last = last.slice(0, maxChars - 1);
    lines[lines.length - 1] = last.replace(/[.,;:\s]+$/, '') + '…';
  }
  return lines;
}

function formatShortDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[(m - 1) % 12]} ${d}, ${y}`;
}

function formatMonthDay(isoDate) {
  const [, m, d] = isoDate.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[(m - 1) % 12]} ${d}`;
}

function renderIconSvg(slug, size, color) {
  const pathData = ICONS_BY_SLUG.get(slug);
  if (pathData) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}"><path d="${pathData}"/></svg>`;
  }
  const fallback = FALLBACK_LINE_ICONS[slug] || FALLBACK_LINE_ICONS.default;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" color="${color}">${fallback}</svg>`;
}

// Build subsetted @font-face CSS for the exact characters used in a card
async function buildEmbeddedFontCss(textUsed) {
  const uniqueChars = [...new Set(String(textUsed) + ' ')].sort().join('');
  const [sub400, sub700] = await Promise.all([
    subsetFont(font400Buf, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(font700Buf, uniqueChars, { targetFormat: 'woff2' }),
  ]);
  return `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url('data:font/woff2;base64,${sub400.toString('base64')}') format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url('data:font/woff2;base64,${sub700.toString('base64')}') format('woff2');
}`;
}

function wrapSvg({ width, height, fontCss, extraCss, body, palette, title }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <style>
    ${fontCss}
    svg { font-family: 'JetBrains Mono', monospace; }
    text { font-family: 'JetBrains Mono', monospace; }
    .card-bg { fill: ${palette.card}; stroke: ${palette.border}; stroke-width: 1.5; }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; transition: none !important; }
    }
  </style>
  <rect class="card-bg" x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="16"/>
  ${body}
</svg>
`;
}

// Load photo and quantize into a 40x40 grid of shade indices (-1 = empty background, 0..6 = luminance level)
async function buildPortraitGrid(photoPath, cropCfg) {
  const gridSize = 40;
  const absPath = path.resolve(ROOT_DIR, photoPath);
  const meta = await sharp(absPath).metadata();
  const imgW = meta.width;
  const imgH = meta.height;

  const side = Math.min(imgW, imgH, Math.round(imgW * (cropCfg?.size ?? 0.46)));
  const left = Math.max(
    0,
    Math.min(imgW - side, Math.round(imgW * (cropCfg?.centerX ?? 0.5) - side / 2))
  );
  const top = Math.max(
    0,
    Math.min(imgH - side, Math.round(imgH * (cropCfg?.centerY ?? 0.34) - side / 2))
  );

  const { data } = await sharp(absPath)
    .extract({ left, top, width: side, height: side })
    .resize(gridSize, gridSize, { kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Sample border pixels (top row + upper left/right edges) to estimate plain background color
  const borderSamples = [];
  for (let x = 0; x < gridSize; x++) borderSamples.push(x);
  for (let y = 1; y < Math.floor(gridSize * 0.65); y++) {
    borderSamples.push(y * gridSize);
    borderSamples.push(y * gridSize + (gridSize - 1));
  }
  let bgR = 0,
    bgG = 0,
    bgB = 0;
  for (const idx of borderSamples) {
    bgR += data[idx * 3];
    bgG += data[idx * 3 + 1];
    bgB += data[idx * 3 + 2];
  }
  bgR /= borderSamples.length;
  bgG /= borderSamples.length;
  bgB /= borderSamples.length;

  // Flood-fill from top/side borders to detect plain background cleanly
  const isBg = new Uint8Array(gridSize * gridSize);
  const queue = [];
  const tryEnqueue = (x, y) => {
    if (x < 0 || x >= gridSize || y < 0 || y >= gridSize) return;
    const idx = y * gridSize + x;
    if (isBg[idx]) return;
    const r = data[idx * 3];
    const g = data[idx * 3 + 1];
    const b = data[idx * 3 + 2];
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    if (dist < 38 && sat < 26) {
      isBg[idx] = 1;
      queue.push([x, y]);
    }
  };

  for (let x = 0; x < gridSize; x++) tryEnqueue(x, 0);
  for (let y = 0; y < gridSize; y++) {
    tryEnqueue(0, y);
    tryEnqueue(gridSize - 1, y);
  }
  while (queue.length > 0) {
    const [cx, cy] = queue.shift();
    tryEnqueue(cx + 1, cy);
    tryEnqueue(cx - 1, cy);
    tryEnqueue(cx, cy + 1);
    tryEnqueue(cx, cy - 1);
  }

  // Collect foreground luminances to stretch dynamic range across 7 shades
  const fgLums = [];
  const lums = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < gridSize * gridSize; i++) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lums[i] = lum;
    if (!isBg[i]) fgLums.push(lum);
  }
  fgLums.sort((a, b) => a - b);
  const pLow = fgLums[Math.floor(fgLums.length * 0.04)] ?? 20;
  const pHigh = fgLums[Math.floor(fgLums.length * 0.96)] ?? 235;
  const span = Math.max(1, pHigh - pLow);

  const grid = [];
  for (let y = 0; y < gridSize; y++) {
    const row = [];
    for (let x = 0; x < gridSize; x++) {
      const idx = y * gridSize + x;
      if (isBg[idx]) {
        row.push(-1);
      } else {
        const norm = Math.max(0, Math.min(1, (lums[idx] - pLow) / span));
        // 0 = darkest feature (hair/glasses), 6 = brightest highlight (skin/collar)
        row.push(Math.min(6, Math.floor(norm * 7)));
      }
    }
    grid.push(row);
  }
  return grid;
}

// Generate deterministic sample data when profile/data/github.json does not exist
function buildSampleData(config) {
  const rand = seededRand(20261221);
  const weeks = [];
  const endDate = new Date('2026-12-20T00:00:00Z');
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 52 * 7 - endDate.getUTCDay());

  let totalContributions = 0;
  const cur = new Date(startDate);
  let dayIdx = 0;
  while (cur <= endDate) {
    const week = [];
    for (let wd = 0; wd < 7; wd++) {
      if (cur > endDate) break;
      const iso = cur.toISOString().slice(0, 10);
      // Create a realistic longest streak around days 190..217 (28 days) and a 6-day current streak
      let count = 0;
      if (dayIdx >= 190 && dayIdx <= 217) {
        count = 2 + Math.floor(rand() * 8);
      } else if (dayIdx >= 360) {
        count = 1 + Math.floor(rand() * 5);
      } else {
        const r = rand();
        if (r > 0.48) count = 1 + Math.floor(rand() * 3);
        if (r > 0.78) count = 4 + Math.floor(rand() * 6);
        if (r > 0.93) count = 9 + Math.floor(rand() * 7);
      }
      const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 9 ? 3 : 4;
      totalContributions += count;
      week.push({ date: iso, count, weekday: wd, level });
      cur.setUTCDate(cur.getUTCDate() + 1);
      dayIdx++;
    }
    if (week.length) weeks.push(week);
  }

  return {
    isSample: true,
    username: config.username,
    stats: {
      commits: 418,
      prs: 24,
      issues: 15,
      stars: 12,
      repos: 6,
      followers: 8,
    },
    languages: [
      { name: 'JavaScript', percent: 34, size: 340000 },
      { name: 'Java', percent: 26, size: 260000 },
      { name: 'C#', percent: 22, size: 220000 },
      { name: 'TypeScript', percent: 11, size: 110000 },
      { name: 'HTML / CSS', percent: 7, size: 70000 },
    ],
    calendar: {
      totalContributions,
      weeks,
    },
  };
}

function computeStreaks(weeks) {
  const days = weeks.flat();
  if (!days.length) {
    return {
      total: 0,
      longest: { count: 0, start: null, end: null, dates: new Set() },
      current: { count: 0, start: null, end: null },
      firstDate: null,
      lastDate: null,
    };
  }

  let bestLen = 0,
    bestStart = 0,
    bestEnd = 0;
  let runLen = 0,
    runStart = 0;

  for (let i = 0; i < days.length; i++) {
    if (days[i].count > 0) {
      if (runLen === 0) runStart = i;
      runLen++;
      if (runLen >= bestLen) {
        bestLen = runLen;
        bestStart = runStart;
        bestEnd = i;
      }
    } else {
      runLen = 0;
    }
  }

  const longestDates = new Set();
  if (bestLen > 0) {
    for (let i = bestStart; i <= bestEnd; i++) longestDates.add(days[i].date);
  }

  // Current streak: start from last day, or yesterday if today has 0 commits so far
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) idx--;
  let curLen = 0;
  let curEnd = idx;
  let curStart = idx;
  while (idx >= 0 && days[idx].count > 0) {
    curLen++;
    curStart = idx;
    idx--;
  }

  return {
    total: days.reduce((s, d) => s + d.count, 0),
    longest: {
      count: bestLen,
      start: bestLen > 0 ? days[bestStart].date : null,
      end: bestLen > 0 ? days[bestEnd].date : null,
      dates: longestDates,
      orderedDates: bestLen > 0 ? days.slice(bestStart, bestEnd + 1).map((d) => d.date) : [],
    },
    current: {
      count: curLen,
      start: curLen > 0 ? days[curStart].date : null,
      end: curLen > 0 ? days[curEnd].date : null,
    },
    firstDate: days[0].date,
    lastDate: days[days.length - 1].date,
  };
}

function sampleBadgeSvg(x, y, palette) {
  return `<g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="96" height="22" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <rect x="8" y="7" width="8" height="8" rx="2" fill="${palette.squares[3]}"/>
    <text x="21" y="14.5" font-size="10.5" font-weight="700" fill="${palette.secondary}">Sample data</text>
  </g>`;
}

// ---------------------------------------------------------------------------
// 1. HEADER CARD (1280 x 420)
// ---------------------------------------------------------------------------
async function renderHeaderCard(config, portraitGrid, mode, palette) {
  const W = 1280,
    H = 420;
  const shades7 = buildSevenShades(palette.squares);
  const emptyColor = palette.squares[0];
  const brightSweep = mode === 'dark' ? '#FFD6D7' : '#FF8A8E';

  // Left: 40x40 portrait grid
  const pX = 36,
    pY = 30,
    pCell = 9,
    pSize = 7.4;
  const portraitRects = [];
  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const lumIdx = portraitGrid[r][c];
      const x = (pX + c * pCell).toFixed(1);
      const y = (pY + r * pCell).toFixed(1);
      if (lumIdx === -1) {
        portraitRects.push(
          `<rect x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.6" fill="${emptyColor}"/>`
        );
      } else {
        // Flip shade direction between light and dark so it always reads as a face!
        // Light mode: dark hair/glasses (lumIdx 0) -> deepest shade (6), light skin (6) -> softest shade (0).
        // Dark mode: dark hair/glasses (lumIdx 0) -> deepest dark shade (0), light skin (6) -> brightest shade (6).
        const shadeIdx = mode === 'light' ? 6 - lumIdx : lumIdx;
        const fill = shades7[shadeIdx];
        const delay = (((r + c) / 78) * 1.4).toFixed(2);
        portraitRects.push(
          `<rect class="px" x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.6" fill="${fill}" style="animation-delay:${delay}s"/>`
        );
      }
    }
  }

  // Right: 5x7 pixel font name on contribution grid
  const nameRaw = String(config.shortName || config.username || 'DEV')
    .toUpperCase()
    .slice(0, 8);
  const glyphs = [...nameRaw].map((ch) => PIXEL_FONT[ch] || PIXEL_FONT[' ']);
  const nameCols = glyphs.length * 6 - 1;
  const gridCols = Math.max(39, nameCols + 6);
  const gridRows = 11;
  const colOffset = Math.floor((gridCols - nameCols) / 2);
  const rowOffset = 2;

  const isNameSquare = Array.from({ length: gridRows }, () =>
    new Uint8Array(gridCols)
  );
  glyphs.forEach((glyph, gi) => {
    const baseCol = colOffset + gi * 6;
    for (let gr = 0; gr < 7; gr++) {
      for (let gc = 0; gc < 5; gc++) {
        if (glyph[gr][gc] === '1') {
          isNameSquare[rowOffset + gr][baseCol + gc] = 1;
        }
      }
    }
  });

  const gX = 442,
    gY = 44;
  const availW = 802;
  const gCell = Math.min(20, availW / gridCols);
  const gSize = +(gCell * 0.8).toFixed(1);
  const rand = seededRand(90210);

  const nameGridRects = [];
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const x = (gX + c * gCell).toFixed(1);
      const y = (gY + r * gCell).toFixed(1);
      const randLevel = rand() < 0.35 ? 0 : 1 + Math.floor(rand() * 3);
      const randFill = palette.squares[randLevel];
      const lit = isNameSquare[r][c] === 1;
      const colFrac = c / Math.max(1, gridCols - 1);
      if (lit) {
        const delay = (colFrac * 1.1).toFixed(2);
        const litFill = mode === 'dark' ? palette.squares[4] : palette.squares[3];
        nameGridRects.push(
          `<rect class="nm" x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="3" fill="${litFill}" style="--rfill:${randFill};--lfill:${litFill};animation-delay:${delay}s"/>`
        );
      } else {
        const delay = (colFrac * 0.6).toFixed(2);
        nameGridRects.push(
          `<rect class="bg-sq" x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="3" fill="${emptyColor}" style="--rfill:${randFill};animation-delay:${delay}s"/>`
        );
      }
    }
  }

  const roleLines = wrapText(config.role || '', 58, 2);
  const locationText = config.location || '';
  const handleText = `@${config.username}`;
  const textUsed = [roleLines.join(' '), locationText, handleText].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const roleYStart = gY + gridRows * gCell + 40;
  const roleSvg = roleLines
    .map(
      (line, i) =>
        `<text class="meta-in" x="${gX}" y="${roleYStart + i * 26}" font-size="18" font-weight="700" fill="${palette.text}" style="animation-delay:${(0.8 + i * 0.12).toFixed(2)}s">${escapeXml(line)}</text>`
    )
    .join('\n');

  const locY = roleYStart + roleLines.length * 26 + 20;
  const metaRow = `
    <g class="meta-in" style="animation-delay:1.1s">
      <rect x="${gX}" y="${locY - 12}" width="10" height="10" rx="2" fill="${palette.squares[3]}"/>
      <text x="${gX + 18}" y="${locY - 2}" font-size="14.5" font-weight="400" fill="${palette.secondary}">${escapeXml(locationText)}</text>
      <rect x="${gX + 18 + locationText.length * 8.9 + 18}" y="${locY - 12}" width="10" height="10" rx="2" fill="${palette.squares[2]}"/>
      <text x="${gX + 18 + locationText.length * 8.9 + 36}" y="${locY - 2}" font-size="14.5" font-weight="400" fill="${palette.secondary}">${escapeXml(handleText)}</text>
    </g>
  `;

  const extraCss = `
    .px {
      transform-box: fill-box;
      transform-origin: center;
      animation: pxPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes pxPop {
      0%   { opacity: 0; transform: scale(0.25); }
      6%   { opacity: 1; transform: scale(1); }
      84%  { opacity: 1; transform: scale(1); }
      90%  { opacity: 0; transform: scale(0.25); }
      100% { opacity: 0; transform: scale(0.25); }
    }
    .bg-sq {
      animation: bgFade 12s ease-in-out infinite;
    }
    @keyframes bgFade {
      0%, 10%  { fill: var(--rfill); opacity: 0.95; }
      18%, 84% { fill: ${emptyColor}; opacity: 0.8; }
      92%, 100%{ fill: var(--rfill); opacity: 0.95; }
    }
    .nm {
      transform-box: fill-box;
      transform-origin: center;
      animation: nameLight 12s ease-in-out infinite;
    }
    @keyframes nameLight {
      0%, 9%   { fill: var(--rfill); transform: scale(0.95); }
      15%      { fill: var(--lfill); transform: scale(1.08); }
      19%      { fill: var(--lfill); transform: scale(1); }
      32%      { fill: var(--lfill); }
      38%      { fill: ${brightSweep}; transform: scale(1.1); }
      44%      { fill: var(--lfill); transform: scale(1); }
      84%      { fill: var(--lfill); transform: scale(1); }
      92%, 100%{ fill: var(--rfill); transform: scale(0.95); }
    }
    .meta-in {
      animation: metaFade 12s ease-out infinite;
    }
    @keyframes metaFade {
      0%, 4%   { opacity: 0; }
      12%, 84% { opacity: 1; }
      91%, 100%{ opacity: 0; }
    }
  `;

  const body = `
    <g>
      ${portraitRects.join('\n      ')}
    </g>
    <g>
      ${nameGridRects.join('\n      ')}
    </g>
    ${roleSvg}
    ${metaRow}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: `${nameRaw} — ${config.role}`,
  });
}

// ---------------------------------------------------------------------------
// 2. ABOUT CARD (1280 x 284) — git log --graph
// ---------------------------------------------------------------------------
async function renderAboutCard(config, mode, palette) {
  const W = 1280;
  const items = (config.about || []).slice(0, 5);
  const rowH = 48;
  const startY = 96;
  const H = Math.max(250, startY + items.length * rowH + 26);

  const hashes = items.map((it) => shortHash(`${it.message}|${it.date}`));
  const headTag = '(HEAD -> main)';
  const cmdLabel = 'git log --graph --oneline';
  const titleLabel = 'ABOUT';

  const textUsed = [
    titleLabel,
    cmdLabel,
    headTag,
    ...hashes,
    ...items.flatMap((i) => [i.message, i.date]),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const lineX = 56;
  const lineY1 = startY;
  const lineY2 = startY + Math.max(0, items.length - 1) * rowH;
  const lineLen = Math.max(1, lineY2 - lineY1);

  const rowsSvg = items
    .map((item, idx) => {
      const y = startY + idx * rowH;
      const delay = (0.15 + idx * 0.28).toFixed(2);
      const nodeColor =
        idx === 0 ? palette.squares[4] : palette.squares[Math.max(1, 3 - idx)];
      const hashX = 86;
      const isHead = idx === 0;
      const msgX = isHead ? 302 : 164;
      const maxChars = isHead ? 62 : 76;
      const msg =
        item.message.length > maxChars
          ? item.message.slice(0, maxChars - 1) + '…'
          : item.message;

      return `
      <g class="commit-row" style="animation-delay:${delay}s">
        <rect x="${lineX - 7}" y="${y - 7}" width="14" height="14" rx="3" fill="${nodeColor}"/>
        <text x="${hashX}" y="${y + 5}" font-size="14.5" font-weight="700" fill="${palette.squares[3]}">${hashes[idx]}</text>
        ${
          isHead
            ? `<rect x="158" y="${y - 13}" width="134" height="24" rx="6" fill="${palette.squares[0]}" stroke="${palette.squares[2]}" stroke-width="1"/>
               <text x="167" y="${y + 4}" font-size="13" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">${escapeXml(headTag)}</text>`
            : ''
        }
        <text x="${msgX}" y="${y + 5}" font-size="15" font-weight="400" fill="${palette.text}">${escapeXml(msg)}</text>
        <text x="${W - 40}" y="${y + 5}" text-anchor="end" font-size="13.5" font-weight="400" fill="${palette.secondary}">${escapeXml(item.date)}</text>
      </g>`;
    })
    .join('\n');

  const extraCss = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawBranch 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes drawBranch {
      0%   { stroke-dashoffset: ${lineLen}; }
      16%  { stroke-dashoffset: 0; }
      84%  { stroke-dashoffset: 0; }
      92%  { stroke-dashoffset: ${lineLen}; }
      100% { stroke-dashoffset: ${lineLen}; }
    }
    .commit-row {
      animation: rowPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes rowPop {
      0%   { opacity: 0; transform: translateX(-10px); }
      7%   { opacity: 1; transform: translateX(0); }
      84%  { opacity: 1; transform: translateX(0); }
      91%  { opacity: 0; transform: translateX(-6px); }
      100% { opacity: 0; transform: translateX(-10px); }
    }
  `;

  const body = `
    <g transform="translate(36, 30)">
      <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
      <rect x="16" y="2" width="12" height="12" rx="2.5" fill="${palette.squares[2]}"/>
      <text x="40" y="13" font-size="14" font-weight="700" letter-spacing="1.5" fill="${palette.text}">${escapeXml(titleLabel)}</text>
      <text x="${W - 72}" y="13" text-anchor="end" font-size="13" font-weight="400" fill="${palette.secondary}">${cmdLabel}</text>
    </g>
    <line x1="36" y1="62" x2="${W - 36}" y2="62" stroke="${palette.border}" stroke-width="1"/>
    <line class="branch-line" x1="${lineX}" y1="${lineY1}" x2="${lineX}" y2="${lineY2}" stroke="${palette.squares[2]}" stroke-width="3" stroke-linecap="round"/>
    ${rowsSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: 'About — git log timeline',
  });
}

// ---------------------------------------------------------------------------
// 3. STACK CARD (1280 x 332) — 8 square tiles per row, flipping in one by one
// ---------------------------------------------------------------------------
async function renderStackCard(config, mode, palette) {
  const W = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const tileW = 136,
    tileH = 104,
    gap = 16;
  const gridW = cols * tileW + (cols - 1) * gap;
  const startX = (W - gridW) / 2;
  const startY = 82;
  const H = startY + rows * tileH + (rows - 1) * gap + 32;

  const titleLabel = 'TECH STACK';
  const countLabel = `${tools.length} tools`;
  const textUsed = [titleLabel, countLabel, ...tools.map((t) => t.name)].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const tilesSvg = tools
    .map((tool, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = startX + c * (tileW + gap);
      const y = startY + r * (tileH + gap);
      const delay = (i * 0.09).toFixed(2);
      const iconColor = mode === 'dark' ? palette.squares[4] : palette.squares[3];
      const iconMarkup = renderIconSvg(tool.icon, 32, iconColor);

      return `
      <g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
        <rect x="${x + tileW - 14}" y="${y + 8}" width="6" height="6" rx="1.5" fill="${palette.squares[2]}"/>
        <g transform="translate(${x + (tileW - 32) / 2}, ${y + 20})">
          ${iconMarkup}
        </g>
        <text x="${x + tileW / 2}" y="${y + 82}" text-anchor="middle" font-size="13" font-weight="700" fill="${palette.text}">${escapeXml(tool.name)}</text>
      </g>`;
    })
    .join('\n');

  const extraCss = `
    .tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: tileFlip 13s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes tileFlip {
      0%   { opacity: 0; transform: scaleX(0.05); }
      7%   { opacity: 1; transform: scaleX(1); }
      84%  { opacity: 1; transform: scaleX(1); }
      91%  { opacity: 0; transform: scaleX(0.05); }
      100% { opacity: 0; transform: scaleX(0.05); }
    }
  `;

  const body = `
    <g transform="translate(36, 30)">
      <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
      <rect x="16" y="2" width="12" height="12" rx="2.5" fill="${palette.squares[2]}"/>
      <text x="40" y="13" font-size="14" font-weight="700" letter-spacing="1.5" fill="${palette.text}">${escapeXml(titleLabel)}</text>
      <text x="${W - 72}" y="13" text-anchor="end" font-size="13" font-weight="400" fill="${palette.secondary}">${countLabel}</text>
    </g>
    <line x1="36" y1="62" x2="${W - 36}" y2="62" stroke="${palette.border}" stroke-width="1"/>
    ${tilesSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: 'Tech Stack',
  });
}

// ---------------------------------------------------------------------------
// 4. STATS CARD (630 x 350, half width) — stacked block towers (log scale)
// ---------------------------------------------------------------------------
async function renderStatsCard(data, mode, palette) {
  const W = 630,
    H = 350;
  const s = data.stats;
  const metrics = [
    { label: 'Commits', value: s.commits ?? 0 },
    { label: 'PRs', value: s.prs ?? 0 },
    { label: 'Issues', value: s.issues ?? 0 },
    { label: 'Stars', value: s.stars ?? 0 },
    { label: 'Repos', value: s.repos ?? 0 },
  ];

  const maxBlocks = 10;
  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const titleLabel = 'GITHUB STATS';
  const badgeText = data.isSample ? 'Sample data' : '';
  const textUsed = [
    titleLabel,
    badgeText,
    ...metrics.flatMap((m) => [m.label, formatNumber(m.value)]),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const colW = 104;
  const startX = (W - metrics.length * colW) / 2 + colW / 2;
  const baseY = 292;
  const blockW = 54,
    blockH = 14,
    blockGap = 5;

  const towersSvg = metrics
    .map((m, ci) => {
      const cx = startX + ci * colW;
      const blocks =
        m.value <= 0
          ? 1
          : Math.max(
              1,
              Math.min(
                maxBlocks,
                Math.round(
                  (Math.log10(m.value + 1) / Math.log10(maxVal + 1)) * maxBlocks
                )
              )
            );
      const rects = [];
      for (let b = 0; b < maxBlocks; b++) {
        const y = baseY - (b + 1) * (blockH + blockGap);
        if (b < blocks) {
          const level =
            blocks === 1
              ? 2
              : 1 + Math.min(3, Math.floor((b / Math.max(1, blocks - 1)) * 3.2));
          const fill = palette.squares[level];
          const delay = (ci * 0.16 + b * 0.08).toFixed(2);
          rects.push(
            `<rect class="blk" x="${cx - blockW / 2}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${fill}" style="animation-delay:${delay}s"/>`
          );
        } else {
          rects.push(
            `<rect x="${cx - blockW / 2}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[0]}" opacity="0.45"/>`
          );
        }
      }
      const topY = baseY - blocks * (blockH + blockGap) - 10;
      const numDelay = (ci * 0.16 + blocks * 0.08 + 0.08).toFixed(2);
      return `
      <g>
        ${rects.join('\n        ')}
        <text class="val" x="${cx}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}" style="animation-delay:${numDelay}s">${formatNumber(m.value)}</text>
        <text x="${cx}" y="${baseY + 24}" text-anchor="middle" font-size="13" font-weight="400" fill="${palette.secondary}">${m.label}</text>
      </g>`;
    })
    .join('\n');

  const extraCss = `
    .blk {
      animation: dropBlock 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes dropBlock {
      0%   { opacity: 0; transform: translateY(-20px); }
      6%   { opacity: 1; transform: translateY(0); }
      84%  { opacity: 1; transform: translateY(0); }
      91%  { opacity: 0; transform: translateY(10px); }
      100% { opacity: 0; transform: translateY(-20px); }
    }
    .val {
      animation: valPop 12s ease-out infinite;
    }
    @keyframes valPop {
      0%   { opacity: 0; transform: translateY(-6px); }
      6%   { opacity: 1; transform: translateY(0); }
      84%  { opacity: 1; transform: translateY(0); }
      91%  { opacity: 0; transform: translateY(0); }
      100% { opacity: 0; transform: translateY(-6px); }
    }
  `;

  const body = `
    <g transform="translate(32, 28)">
      <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
      <rect x="16" y="2" width="12" height="12" rx="2.5" fill="${palette.squares[2]}"/>
      <text x="40" y="13" font-size="14" font-weight="700" letter-spacing="1.5" fill="${palette.text}">${escapeXml(titleLabel)}</text>
    </g>
    ${data.isSample ? sampleBadgeSvg(W - 128, 25, palette) : ''}
    <line x1="32" y1="60" x2="${W - 32}" y2="60" stroke="${palette.border}" stroke-width="1"/>
    ${towersSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: 'GitHub Stats',
  });
}

// ---------------------------------------------------------------------------
// 5. LANGUAGES CARD (630 x 350, half width) — 10x10 grid (1% per square)
// ---------------------------------------------------------------------------
async function renderLanguagesCard(data, mode, palette) {
  const W = 630,
    H = 350;
  const rawLangs = (data.languages || []).filter((l) => l.percent > 0);
  const top = rawLangs.slice(0, 4).map((l) => ({ name: l.name, pct: l.percent }));
  const restPct = rawLangs.slice(4).reduce((s, l) => s + l.percent, 0);
  if (restPct > 0.4) top.push({ name: 'Other', pct: restPct });

  // Normalize to sum to 100 using largest-remainder method
  const sumPct = top.reduce((s, l) => s + l.pct, 0) || 1;
  const scaled = top.map((l) => ({
    name: l.name,
    exact: (l.pct / sumPct) * 100,
    int: Math.floor((l.pct / sumPct) * 100),
  }));
  let rem = 100 - scaled.reduce((s, l) => s + l.int, 0);
  [...scaled]
    .sort((a, b) => (b.exact - b.int) - (a.exact - a.int))
    .slice(0, rem)
    .forEach((l) => l.int++);

  const langColors =
    mode === 'dark'
      ? [
          palette.squares[4],
          palette.squares[3],
          palette.squares[2],
          palette.squares[1],
          palette.secondary,
        ]
      : [
          palette.squares[4],
          palette.squares[3],
          palette.squares[2],
          palette.squares[1],
          palette.secondary,
        ];

  const cells = [];
  scaled.forEach((l, li) => {
    for (let k = 0; k < l.int; k++) cells.push(langColors[li % langColors.length]);
  });
  while (cells.length < 100) cells.push(palette.squares[0]);

  const titleLabel = 'LANGUAGES';
  const badgeText = data.isSample ? 'Sample data' : '';
  const subLabel = '1 square = 1%';
  const textUsed = [
    titleLabel,
    badgeText,
    subLabel,
    ...scaled.flatMap((l) => [l.name, `${l.int}%`]),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const gX = 36,
    gY = 82,
    size = 19,
    gap = 4,
    step = size + gap;
  const gridRects = cells
    .map((color, idx) => {
      const r = Math.floor(idx / 10);
      const c = idx % 10;
      const x = gX + c * step;
      const y = gY + r * step;
      const delay = (idx * 0.018).toFixed(2);
      return `<rect class="cell" x="${x}" y="${y}" width="${size}" height="${size}" rx="3.5" fill="${color}" style="animation-delay:${delay}s"/>`;
    })
    .join('\n');

  const legX = 296,
    legY = 98;
  const legendSvg = scaled
    .map((l, i) => {
      const y = legY + i * 42;
      const delay = (0.3 + i * 0.22).toFixed(2);
      const color = langColors[i % langColors.length];
      return `
      <g class="leg" style="animation-delay:${delay}s">
        <rect x="${legX}" y="${y - 12}" width="16" height="16" rx="3.5" fill="${color}"/>
        <text x="${legX + 26}" y="${y + 1}" font-size="14.5" font-weight="700" fill="${palette.text}">${escapeXml(l.name)}</text>
        <text x="${W - 36}" y="${y + 1}" text-anchor="end" font-size="14.5" font-weight="700" fill="${palette.secondary}">${l.int}%</text>
        <line x1="${legX}" y1="${y + 15}" x2="${W - 36}" y2="${y + 15}" stroke="${palette.border}" stroke-width="1" opacity="0.6"/>
      </g>`;
    })
    .join('\n');

  const extraCss = `
    .cell {
      transform-box: fill-box;
      transform-origin: center;
      animation: cellPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes cellPop {
      0%   { opacity: 0; transform: scale(0.2); }
      5%   { opacity: 1; transform: scale(1); }
      84%  { opacity: 1; transform: scale(1); }
      90%  { opacity: 0; transform: scale(0.2); }
      100% { opacity: 0; transform: scale(0.2); }
    }
    .leg {
      animation: legPop 12s ease-out infinite;
    }
    @keyframes legPop {
      0%   { opacity: 0; transform: translateX(8px); }
      7%   { opacity: 1; transform: translateX(0); }
      84%  { opacity: 1; transform: translateX(0); }
      91%  { opacity: 0; transform: translateX(6px); }
      100% { opacity: 0; transform: translateX(8px); }
    }
  `;

  const body = `
    <g transform="translate(32, 28)">
      <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
      <rect x="16" y="2" width="12" height="12" rx="2.5" fill="${palette.squares[2]}"/>
      <text x="40" y="13" font-size="14" font-weight="700" letter-spacing="1.5" fill="${palette.text}">${escapeXml(titleLabel)}</text>
    </g>
    ${data.isSample ? sampleBadgeSvg(W - 128, 25, palette) : ''}
    <line x1="32" y1="60" x2="${W - 32}" y2="60" stroke="${palette.border}" stroke-width="1"/>
    ${gridRects}
    <text x="${gX}" y="${gY + 10 * step + 18}" font-size="11.5" font-weight="400" fill="${palette.secondary}">${subLabel}</text>
    ${legendSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: 'Top Languages',
  });
}

// ---------------------------------------------------------------------------
// 6. STREAK CARD (1280 x 304) — full year graph + longest streak spotlight
// ---------------------------------------------------------------------------
async function renderStreakCard(data, mode, palette) {
  const W = 1280,
    H = 304;
  const weeks = data.calendar?.weeks ?? [];
  const streak = computeStreaks(weeks);
  const totalCount = data.calendar?.totalContributions ?? streak.total;

  const titleLabel = 'CONTRIBUTIONS & STREAK';
  const badgeText = data.isSample ? 'Sample data' : '';
  const totalRange =
    streak.firstDate && streak.lastDate
      ? `${formatShortDate(streak.firstDate)} – ${formatShortDate(streak.lastDate)}`
      : 'Past year';
  const curRange =
    streak.current.count > 0 && streak.current.start && streak.current.end
      ? `${formatMonthDay(streak.current.start)} – ${formatMonthDay(streak.current.end)}`
      : 'No active streak';
  const longRange =
    streak.longest.count > 0 && streak.longest.start && streak.longest.end
      ? `${formatMonthDay(streak.longest.start)} – ${formatMonthDay(streak.longest.end)}`
      : '—';

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabels = [];
  let lastMonth = -1;
  const gX = 36,
    gY = 104,
    cell = 15.6,
    sq = 12.6;

  weeks.forEach((w, wi) => {
    const firstDay = w[0];
    if (!firstDay) return;
    const m = Number(firstDay.date.split('-')[1]) - 1;
    if (m !== lastMonth && wi > 0) {
      monthLabels.push({ x: gX + wi * cell, label: months[m] });
      lastMonth = m;
    } else if (wi === 0) {
      lastMonth = m;
    }
  });

  const textUsed = [
    titleLabel,
    badgeText,
    'Total Contributions',
    'Current Streak',
    'Longest Streak',
    'days',
    'day',
    'Less',
    'More',
    'Longest streak highlighted',
    String(totalCount),
    String(streak.current.count),
    String(streak.longest.count),
    totalRange,
    curRange,
    longRange,
    ...monthLabels.map((m) => m.label),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const longestOrder = new Map(
    (streak.longest.orderedDates || []).map((d, idx) => [d, idx])
  );
  const longestLen = Math.max(1, longestOrder.size);
  const highlightColor = mode === 'dark' ? '#FFFFFF' : palette.squares[4];

  const dayRects = [];
  weeks.forEach((w, wi) => {
    w.forEach((d) => {
      const x = (gX + wi * cell).toFixed(1);
      const y = (gY + d.weekday * cell).toFixed(1);
      const fill = palette.squares[Math.min(4, Math.max(0, d.level))];
      const baseDelay = ((wi / Math.max(1, weeks.length)) * 1.1).toFixed(2);
      if (longestOrder.has(d.date)) {
        const sIdx = longestOrder.get(d.date);
        const streakDelay = (1.6 + (sIdx / longestLen) * 1.6).toFixed(2);
        dayRects.push(
          `<rect class="day-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${fill}" style="animation-delay:${baseDelay}s"/>`
        );
        dayRects.push(
          `<rect class="streak-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.squares[mode === 'dark' ? 4 : 3]}" stroke="${highlightColor}" stroke-width="1.4" style="animation-delay:${streakDelay}s"/>`
        );
      } else {
        dayRects.push(
          `<rect class="day-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${fill}" style="animation-delay:${baseDelay}s"/>`
        );
      }
    });
  });

  const statX = 900;
  const statW = 344;
  const statsPanel = `
    <g class="stat-box" style="animation-delay:0.4s">
      <rect x="${statX}" y="82" width="${statW}" height="62" rx="10" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${statX + 16}" y="106" font-size="11.5" font-weight="700" fill="${palette.secondary}">TOTAL CONTRIBUTIONS</text>
      <text x="${statX + 16}" y="131" font-size="12" font-weight="400" fill="${palette.secondary}">${escapeXml(totalRange)}</text>
      <text x="${statX + statW - 16}" y="122" text-anchor="end" font-size="24" font-weight="700" fill="${palette.text}">${totalCount}</text>
    </g>
    <g class="stat-box" style="animation-delay:0.7s">
      <rect x="${statX}" y="154" width="${statW}" height="62" rx="10" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${statX + 16}" y="178" font-size="11.5" font-weight="700" fill="${palette.secondary}">CURRENT STREAK</text>
      <text x="${statX + 16}" y="203" font-size="12" font-weight="400" fill="${palette.secondary}">${escapeXml(curRange)}</text>
      <text x="${statX + statW - 16}" y="194" text-anchor="end" font-size="22" font-weight="700" fill="${palette.text}">${streak.current.count} ${streak.current.count === 1 ? 'day' : 'days'}</text>
    </g>
    <g class="stat-box" style="animation-delay:1.0s">
      <rect x="${statX}" y="226" width="${statW}" height="62" rx="10" fill="${palette.squares[0]}" stroke="${palette.squares[3]}" stroke-width="1.5"/>
      <text x="${statX + 16}" y="250" font-size="11.5" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">LONGEST STREAK</text>
      <text x="${statX + 16}" y="275" font-size="12" font-weight="400" fill="${palette.secondary}">${escapeXml(longRange)}</text>
      <text x="${statX + statW - 16}" y="266" text-anchor="end" font-size="22" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">${streak.longest.count} ${streak.longest.count === 1 ? 'day' : 'days'}</text>
    </g>
  `;

  const legendY = gY + 7 * cell + 34;
  const legendSquares = palette.squares
    .map(
      (c, i) =>
        `<rect x="${gX + 42 + i * 16}" y="${legendY - 10}" width="12" height="12" rx="2.5" fill="${c}"/>`
    )
    .join('');

  const extraCss = `
    .day-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: dayPop 14s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes dayPop {
      0%   { opacity: 0; transform: scale(0.25); }
      5%   { opacity: 1; transform: scale(1); }
      85%  { opacity: 1; transform: scale(1); }
      91%  { opacity: 0; transform: scale(0.25); }
      100% { opacity: 0; transform: scale(0.25); }
    }
    .streak-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: streakGlow 14s ease-out infinite;
    }
    @keyframes streakGlow {
      0%   { opacity: 0; transform: scale(0.4); }
      4%   { opacity: 1; transform: scale(1.18); }
      8%   { opacity: 1; transform: scale(1); }
      84%  { opacity: 1; transform: scale(1); }
      90%  { opacity: 0; transform: scale(0.4); }
      100% { opacity: 0; transform: scale(0.4); }
    }
    .stat-box {
      animation: statIn 14s ease-out infinite;
    }
    @keyframes statIn {
      0%   { opacity: 0; transform: translateX(10px); }
      7%   { opacity: 1; transform: translateX(0); }
      85%  { opacity: 1; transform: translateX(0); }
      92%  { opacity: 0; transform: translateX(6px); }
      100% { opacity: 0; transform: translateX(10px); }
    }
  `;

  const body = `
    <g transform="translate(36, 28)">
      <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
      <rect x="16" y="2" width="12" height="12" rx="2.5" fill="${palette.squares[2]}"/>
      <text x="40" y="13" font-size="14" font-weight="700" letter-spacing="1.5" fill="${palette.text}">${escapeXml(titleLabel)}</text>
    </g>
    ${data.isSample ? sampleBadgeSvg(W - 132, 25, palette) : ''}
    <line x1="36" y1="60" x2="${W - 36}" y2="60" stroke="${palette.border}" stroke-width="1"/>
    ${monthLabels
      .map(
        (m) =>
          `<text x="${m.x.toFixed(1)}" y="${gY - 12}" font-size="11.5" font-weight="400" fill="${palette.secondary}">${m.label}</text>`
      )
      .join('\n')}
    <g>
      ${dayRects.join('\n      ')}
    </g>
    <text x="${gX}" y="${legendY}" font-size="11.5" fill="${palette.secondary}">Less</text>
    ${legendSquares}
    <text x="${gX + 128}" y="${legendY}" font-size="11.5" fill="${palette.secondary}">More</text>
    <rect x="${gX + 200}" y="${legendY - 10}" width="12" height="12" rx="2.5" fill="${palette.squares[mode === 'dark' ? 4 : 3]}" stroke="${highlightColor}" stroke-width="1.2"/>
    <text x="${gX + 218}" y="${legendY}" font-size="11.5" fill="${palette.secondary}">Longest streak highlighted</text>
    ${statsPanel}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: 'Contributions and Streak',
  });
}

// ---------------------------------------------------------------------------
// 7a. PROJECTS HEADING CARD (1280 x 80)
// ---------------------------------------------------------------------------
async function renderProjectsHeadingCard(config, mode, palette) {
  const W = 1280,
    H = 80;
  const count = (config.projects || []).length;
  const titleLabel = 'PROJECTS';
  const subLabel = `${count} featured repositories`;
  const fontCss = await buildEmbeddedFontCss(`${titleLabel} ${subLabel}`);

  const sqBar = Array.from({ length: 8 }, (_, i) => {
    const fill = palette.squares[1 + (i % 4)];
    const delay = (i * 0.08).toFixed(2);
    return `<rect class="sq" x="${36 + i * 16}" y="33" width="12" height="12" rx="2.5" fill="${fill}" style="animation-delay:${delay}s"/>`;
  }).join('');

  const extraCss = `
    .sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: sqPop 10s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes sqPop {
      0%   { opacity: 0; transform: scale(0.25); }
      7%   { opacity: 1; transform: scale(1); }
      84%  { opacity: 1; transform: scale(1); }
      91%  { opacity: 0; transform: scale(0.25); }
      100% { opacity: 0; transform: scale(0.25); }
    }
  `;

  const body = `
    ${sqBar}
    <text x="176" y="44" font-size="16" font-weight="700" letter-spacing="2" fill="${palette.text}">${titleLabel}</text>
    <text x="${W - 36}" y="44" text-anchor="end" font-size="13.5" font-weight="400" fill="${palette.secondary}">${subLabel}</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: 'Featured Projects',
  });
}

// ---------------------------------------------------------------------------
// 7b. INDIVIDUAL PROJECT CARD (630 x 212, half width)
// ---------------------------------------------------------------------------
async function renderProjectCard(project, index, mode, palette) {
  const W = 630,
    H = 212;
  const descLines = wrapText(project.description || '', 54, 2);
  const tags = (project.tags || []).slice(0, 3);
  const lang = project.language || 'Code';

  const textUsed = [
    project.name,
    descLines.join(' '),
    lang,
    ...tags,
    '->',
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const stripCount = 18;
  const strip = Array.from({ length: stripCount }, (_, i) => {
    const fill = palette.squares[(i + index) % 4 + 1];
    const delay = (i * 0.05).toFixed(2);
    return `<rect class="st" x="${32 + i * 16}" y="22" width="11" height="6" rx="2" fill="${fill}" style="animation-delay:${delay}s"/>`;
  }).join('');

  // Render tags right-aligned from W - 32
  let tagCursor = W - 32;
  const tagSvgs = [];
  for (let i = tags.length - 1; i >= 0; i--) {
    const t = tags[i];
    const tw = Math.max(48, t.length * 7.8 + 18);
    tagCursor -= tw;
    const delay = (0.45 + i * 0.1).toFixed(2);
    tagSvgs.push(`
      <g class="el" style="animation-delay:${delay}s">
        <rect x="${tagCursor.toFixed(1)}" y="156" width="${tw.toFixed(1)}" height="24" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
        <text x="${(tagCursor + tw / 2).toFixed(1)}" y="172" text-anchor="middle" font-size="11.5" font-weight="400" fill="${palette.secondary}">${escapeXml(t)}</text>
      </g>`);
    tagCursor -= 8;
  }

  const extraCss = `
    .st {
      transform-box: fill-box;
      transform-origin: center;
      animation: stPop 11s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes stPop {
      0%   { opacity: 0; transform: scale(0.2); }
      7%   { opacity: 1; transform: scale(1); }
      84%  { opacity: 1; transform: scale(1); }
      91%  { opacity: 0; transform: scale(0.2); }
      100% { opacity: 0; transform: scale(0.2); }
    }
    .el {
      animation: elIn 11s ease-out infinite;
    }
    @keyframes elIn {
      0%   { opacity: 0; transform: translateY(6px); }
      8%   { opacity: 1; transform: translateY(0); }
      84%  { opacity: 1; transform: translateY(0); }
      91%  { opacity: 0; transform: translateY(4px); }
      100% { opacity: 0; transform: translateY(6px); }
    }
  `;

  const body = `
    ${strip}
    <g class="el" style="animation-delay:0.2s">
      <rect x="32" y="48" width="16" height="16" rx="3.5" fill="${palette.squares[3]}"/>
      <text x="58" y="62" font-size="20" font-weight="700" fill="${palette.text}">${escapeXml(project.name)}</text>
      <text x="${W - 32}" y="61" text-anchor="end" font-size="16" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">-&gt;</text>
    </g>
    <g class="el" style="animation-delay:0.35s">
      ${descLines
        .map(
          (line, li) =>
            `<text x="32" y="${98 + li * 23}" font-size="14" font-weight="400" fill="${palette.secondary}">${escapeXml(line)}</text>`
        )
        .join('\n      ')}
    </g>
    <line x1="32" y1="142" x2="${W - 32}" y2="142" stroke="${palette.border}" stroke-width="1"/>
    <g class="el" style="animation-delay:0.45s">
      <rect x="32" y="162" width="12" height="12" rx="3" fill="${palette.squares[mode === 'dark' ? 4 : 3]}"/>
      <text x="52" y="172" font-size="13" font-weight="700" fill="${palette.text}">${escapeXml(lang)}</text>
    </g>
    ${tagSvgs.join('\n')}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: `${project.name} — ${project.description}`,
  });
}

// ---------------------------------------------------------------------------
// 8. LINK BUTTON CARDS (300 x 88 each)
// ---------------------------------------------------------------------------
async function renderLinkCard(link, index, mode, palette) {
  const W = 300,
    H = 88;
  const label = link.label || 'Link';
  const handle = link.handle || '';
  const fontCss = await buildEmbeddedFontCss(`${label} ${handle}`);
  const iconColor = mode === 'dark' ? palette.squares[4] : palette.squares[3];
  const iconSvg = renderIconSvg(link.icon, 26, iconColor);

  const cornerSquares = [0, 1, 2].map((i) => {
    const delay = (index * 0.12 + i * 0.08).toFixed(2);
    return `<rect class="csq" x="${W - 22 - i * 10}" y="12" width="6" height="6" rx="1.5" fill="${palette.squares[3 - i]}" style="animation-delay:${delay}s"/>`;
  });

  const extraCss = `
    .csq {
      transform-box: fill-box;
      transform-origin: center;
      animation: csqPop 10s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes csqPop {
      0%   { opacity: 0; transform: scale(0.2); }
      8%   { opacity: 1; transform: scale(1); }
      84%  { opacity: 1; transform: scale(1); }
      92%  { opacity: 0; transform: scale(0.2); }
      100% { opacity: 0; transform: scale(0.2); }
    }
    .lk {
      animation: lkIn 10s ease-out infinite;
    }
    @keyframes lkIn {
      0%   { opacity: 0; transform: translateY(5px); }
      8%   { opacity: 1; transform: translateY(0); }
      84%  { opacity: 1; transform: translateY(0); }
      92%  { opacity: 0; transform: translateY(4px); }
      100% { opacity: 0; transform: translateY(5px); }
    }
  `;

  const body = `
    ${cornerSquares.join('\n    ')}
    <g class="lk" style="animation-delay:${(index * 0.1).toFixed(2)}s">
      <rect x="18" y="19" width="50" height="50" rx="11" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <g transform="translate(30, 31)">
        ${iconSvg}
      </g>
      <text x="82" y="42" font-size="16" font-weight="700" fill="${palette.text}">${escapeXml(label)}</text>
      <text x="82" y="61" font-size="12" font-weight="400" fill="${palette.secondary}">${escapeXml(handle.slice(0, 22))}</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: `${label} (${handle})`,
  });
}

// ---------------------------------------------------------------------------
// 9. FOOTER CARD (1280 x 116) — git push origin main + square bar + up-to-date
// ---------------------------------------------------------------------------
async function renderFooterCard(mode, palette) {
  const W = 1280,
    H = 116;
  const cmd = '$ git push origin main';
  const doneMsg = 'Everything up-to-date';
  const fontCss = await buildEmbeddedFontCss(`${cmd} ${doneMsg}`);

  const barCount = 32;
  const barStartX = 320;
  const barY = 50;
  const sqW = 14,
    sqH = 14,
    gap = 5;

  const barRects = Array.from({ length: barCount }, (_, i) => {
    const x = barStartX + i * (sqW + gap);
    const level = 1 + Math.min(3, Math.floor((i / (barCount - 1)) * 3.4));
    const fill = palette.squares[level];
    const delay = (0.2 + i * 0.07).toFixed(2);
    return `
      <rect x="${x}" y="${barY}" width="${sqW}" height="${sqH}" rx="3" fill="${palette.squares[0]}"/>
      <rect class="bar-sq" x="${x}" y="${barY}" width="${sqW}" height="${sqH}" rx="3" fill="${fill}" style="animation-delay:${delay}s"/>`;
  }).join('\n');

  const doneX = barStartX + barCount * (sqW + gap) + 28;

  const extraCss = `
    .bar-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: fillSq 11s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes fillSq {
      0%   { opacity: 0; transform: scale(0.2); }
      5%   { opacity: 1; transform: scale(1); }
      84%  { opacity: 1; transform: scale(1); }
      90%  { opacity: 0; transform: scale(0.2); }
      100% { opacity: 0; transform: scale(0.2); }
    }
    .done-msg {
      animation: donePop 11s ease-out infinite;
    }
    @keyframes donePop {
      0%, 24% { opacity: 0; transform: translateX(-6px); }
      30%     { opacity: 1; transform: translateX(0); }
      84%     { opacity: 1; transform: translateX(0); }
      91%     { opacity: 0; transform: translateX(-4px); }
      100%    { opacity: 0; transform: translateX(-6px); }
    }
  `;

  const body = `
    <rect x="36" y="51" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
    <text x="58" y="62" font-size="16" font-weight="700" fill="${palette.text}">${escapeXml(cmd)}</text>
    ${barRects}
    <g class="done-msg">
      <rect x="${doneX}" y="51" width="12" height="12" rx="2.5" fill="${palette.squares[mode === 'dark' ? 4 : 3]}"/>
      <text x="${doneX + 20}" y="62" font-size="15.5" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">${escapeXml(doneMsg)}</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: 'git push origin main — Everything up-to-date',
  });
}

// ---------------------------------------------------------------------------
// README.md generator
// ---------------------------------------------------------------------------
function pictureTag(name, alt, width) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img src="profile/cards/${name}-light.svg" alt="${escapeXml(alt)}" width="${width}"></picture>`;
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((p, off) => {
      const idx = i + off;
      return `<a href="${escapeXml(p.url)}">${pictureTag(`project-${idx}`, `${p.name}: ${p.description}`, '49%')}</a>`;
    });
    projectRows.push(`<p align="center">\n  ${pair.join(' ')}\n</p>`);
  }

  const linkRow = links
    .map(
      (l, i) =>
        `<a href="${escapeXml(l.url)}">${pictureTag(`link-${i}`, `${l.label} (${l.handle})`, '23%')}</a>`
    )
    .join(' ');

  return `<p align="center">
  ${pictureTag('header', `${config.shortName} — ${config.role}`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', 'About timeline styled as git log --graph', '100%')}
</p>

<p align="center">
  ${pictureTag('stack', 'Tech stack tools and logos', '100%')}
</p>

<p align="center">
  ${pictureTag('stats', 'GitHub stats towers for commits, PRs, issues, stars, and repos', '49%')} ${pictureTag('languages', 'Top languages 10x10 percentage grid', '49%')}
</p>

<p align="center">
  ${pictureTag('streak', 'Full year contribution graph and streak stats', '100%')}
</p>

<p align="center">
  ${pictureTag('projects-heading', 'Featured projects heading', '100%')}
</p>

${projectRows.join('\n\n')}

<p align="center">
  ${linkRow}
</p>

<p align="center">
  ${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>
`;
}

// ---------------------------------------------------------------------------
// Main pipeline
// ---------------------------------------------------------------------------
async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  let githubData;
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    githubData = { ...JSON.parse(raw), isSample: false };
    console.log(`Loaded real GitHub data from ${DATA_PATH}`);
  } catch {
    githubData = buildSampleData(config);
    console.log('No profile/data/github.json found — rendering with sample data.');
  }

  const portraitGrid = await buildPortraitGrid(config.photo, config.photoCrop);
  await fs.mkdir(CARDS_DIR, { recursive: true });

  const modes = ['light', 'dark'];
  const writes = [];

  for (const mode of modes) {
    const palette = config.theme[mode];
    const renderPairs = [
      ['header', renderHeaderCard(config, portraitGrid, mode, palette)],
      ['about', renderAboutCard(config, mode, palette)],
      ['stack', renderStackCard(config, mode, palette)],
      ['stats', renderStatsCard(githubData, mode, palette)],
      ['languages', renderLanguagesCard(githubData, mode, palette)],
      ['streak', renderStreakCard(githubData, mode, palette)],
      ['projects-heading', renderProjectsHeadingCard(config, mode, palette)],
      ['footer', renderFooterCard(mode, palette)],
      ...(config.projects || [])
        .slice(0, 4)
        .map((p, idx) => [`project-${idx}`, renderProjectCard(p, idx, mode, palette)]),
      ...(config.links || [])
        .slice(0, 4)
        .map((l, idx) => [`link-${idx}`, renderLinkCard(l, idx, mode, palette)]),
    ];

    for (const [name, svgPromise] of renderPairs) {
      writes.push(
        svgPromise.then(async (svg) => {
          const outPath = path.join(CARDS_DIR, `${name}-${mode}.svg`);
          await fs.writeFile(outPath, svg, 'utf8');
          return outPath;
        })
      );
    }
  }

  const written = await Promise.all(writes);
  const readme = buildReadme(config);
  await fs.writeFile(README_PATH, readme, 'utf8');

  console.log(`Rendered ${written.length} SVG cards into profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
