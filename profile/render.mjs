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

const LANG_DOT_COLORS = {
  JavaScript: '#F1E05A',
  TypeScript: '#3178C6',
  Python: '#3572A5',
  Java: '#B07219',
  'C#': '#178600',
  HTML: '#E34C26',
  CSS: '#563D7C',
  Go: '#00ADD8',
  Rust: '#DEA584',
  'C++': '#F34B7D',
};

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
  _: ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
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

function buildSevenShades(squares) {
  const stops = squares.slice(1);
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

function formatComma(n) {
  return Number(n || 0).toLocaleString('en-US');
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
    lines[lines.length - 1] = last.replace(/[.,;:\s]+$/, '') + '...';
  }
  return lines;
}

function formatShortDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[(m - 1) % 12]} ${d}, ${y}`;
}

function renderIconSvg(slug, size, color) {
  const pathData = ICONS_BY_SLUG.get(slug);
  if (pathData) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}"><path d="${pathData}"/></svg>`;
  }
  const fallback = FALLBACK_LINE_ICONS[slug] || FALLBACK_LINE_ICONS.default;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" color="${color}">${fallback}</svg>`;
}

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

// Cyberpunk frame with micro-grid, vertical downward-flowing neon rails, laser scanline, and neon flicker
function wrapSvg({
  width,
  height,
  fontCss,
  extraCss,
  body,
  palette,
  title,
  hudTag = '',
  phaseDelay = 0,
}) {
  const cyan = palette.accentCyan || '#00F0FF';
  const neon = palette.squares[3] || '#FF1E46';
  const bright = palette.squares[4] || '#FF5E8E';
  const d = phaseDelay.toFixed(2);
  const railH = Math.max(24, Math.min(72, Math.round(height * 0.28)));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <defs>
    <clipPath id="cardClip">
      <rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" rx="18"/>
    </clipPath>
    <pattern id="cyberGrid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${cyan}" stroke-opacity="0.045" stroke-width="0.7"/>
      <circle cx="0" cy="0" r="0.8" fill="${neon}" fill-opacity="0.12"/>
    </pattern>
    <filter id="neonGlow" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="2.6" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="1.6" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <radialGradient id="ambientGlow" cx="15%" cy="10%" r="85%">
      <stop offset="0%" stop-color="${neon}" stop-opacity="0.10"/>
      <stop offset="55%" stop-color="#09080E" stop-opacity="0"/>
      <stop offset="100%" stop-color="${cyan}" stop-opacity="0.07"/>
    </radialGradient>
    <linearGradient id="cyberBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${neon}" stop-opacity="0.9"/>
      <stop offset="48%" stop-color="${palette.border}" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="${cyan}" stop-opacity="0.85"/>
    </linearGradient>
    <linearGradient id="scanGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${cyan}" stop-opacity="0"/>
      <stop offset="48%" stop-color="${cyan}" stop-opacity="0.14"/>
      <stop offset="52%" stop-color="#FFFFFF" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="${neon}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="railPulseL" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${cyan}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${cyan}" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="${neon}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="railPulseR" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${neon}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${bright}" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="${cyan}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <style>
    ${fontCss}
    svg, text { font-family: 'JetBrains Mono', monospace; }
    .card-bg { fill: ${palette.card}; stroke: url(#cyberBorder); stroke-width: 1.6; }
    .cyber-border-flash {
      fill: none;
      stroke: ${bright};
      stroke-width: 1.8;
      opacity: 0;
      animation: borderFlicker 7.2s linear infinite;
      animation-delay: ${d}s;
    }
    @keyframes borderFlicker {
      0%, 19%, 21.2%, 22.8%, 24%, 68%, 69.4%, 71%, 100% { opacity: 0.06; }
      20% { opacity: 0.95; }
      22% { opacity: 0.18; }
      23.4% { opacity: 0.85; }
      68.7% { opacity: 0.9; }
      70.2% { opacity: 0.22; }
    }
    .cyber-cmd {
      filter: url(#neonGlow);
      animation: neonSignFlicker 6.5s linear infinite;
      animation-delay: ${d}s;
    }
    @keyframes neonSignFlicker {
      0%, 34%, 36%, 37.2%, 38.4%, 78%, 79.2%, 80.4%, 100% { opacity: 1; }
      34.8% { opacity: 0.25; }
      36.6% { opacity: 0.45; }
      37.8% { opacity: 1; }
      78.6% { opacity: 0.2; }
      79.8% { opacity: 0.95; }
    }
    .cyber-led {
      animation: ledBlink 2.2s steps(2, end) infinite;
      animation-delay: ${d}s;
    }
    @keyframes ledBlink {
      0%, 45% { opacity: 1; }
      50%, 62% { opacity: 0.16; }
      68%, 100% { opacity: 0.92; }
    }
    .cyber-scan {
      animation: scanSweep 5.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      animation-delay: ${d}s;
    }
    @keyframes scanSweep {
      0%   { transform: translateY(-56px); opacity: 0; }
      8%   { opacity: 1; }
      90%  { opacity: 1; }
      100% { transform: translateY(${height + 28}px); opacity: 0; }
    }
    .cyber-grid-drift {
      animation: gridDrift 4.5s linear infinite;
    }
    @keyframes gridDrift {
      0%   { transform: translateY(0); }
      100% { transform: translateY(24px); }
    }
    .rail-flow-l {
      animation: railDrop 2.6s linear infinite;
      animation-delay: ${d}s;
    }
    .rail-flow-r {
      animation: railDrop 3.1s linear infinite;
      animation-delay: ${(phaseDelay + 0.9).toFixed(2)}s;
    }
    @keyframes railDrop {
      0%   { transform: translateY(-${railH + 10}px); opacity: 0; }
      12%  { opacity: 1; }
      88%  { opacity: 1; }
      100% { transform: translateY(${height + 10}px); opacity: 0; }
    }
    .cursor-blink {
      animation: curBlink 1.1s steps(2, end) infinite;
    }
    @keyframes curBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; transition: none !important; }
      .cyber-scan, .cyber-border-flash, .rail-flow-l, .rail-flow-r { opacity: 0 !important; }
    }
  </style>
  <rect class="card-bg" x="0.8" y="0.8" width="${width - 1.6}" height="${height - 1.6}" rx="18"/>
  <g clip-path="url(#cardClip)">
    <rect class="cyber-grid-drift" x="0" y="-24" width="${width}" height="${height + 48}" fill="url(#cyberGrid)"/>
    <rect x="0" y="0" width="${width}" height="${height}" fill="url(#ambientGlow)"/>
    <rect class="cyber-scan" x="0" y="0" width="${width}" height="52" fill="url(#scanGrad)"/>
    <rect class="rail-flow-l" x="1.5" y="0" width="3" height="${railH}" rx="1.5" fill="url(#railPulseL)" filter="url(#softGlow)"/>
    <rect class="rail-flow-r" x="${width - 4.5}" y="0" width="3" height="${railH}" rx="1.5" fill="url(#railPulseR)" filter="url(#softGlow)"/>
  </g>
  <rect class="cyber-border-flash" x="0.8" y="0.8" width="${width - 1.6}" height="${height - 1.6}" rx="18"/>
  <path d="M 20 8 L 8 8 L 8 20" fill="none" stroke="${cyan}" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
  <path d="M ${width - 20} 8 L ${width - 8} 8 L ${width - 8} 20" fill="none" stroke="${neon}" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
  <path d="M 20 ${height - 8} L 8 ${height - 8} L 8 ${height - 20}" fill="none" stroke="${neon}" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
  <path d="M ${width - 20} ${height - 8} L ${width - 8} ${height - 8} L ${width - 8} ${height - 20}" fill="none" stroke="${cyan}" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
  <rect class="cyber-led" x="${width - 24}" y="14" width="6" height="6" rx="1.5" fill="${cyan}" filter="url(#softGlow)"/>
  ${
    hudTag
      ? `<text x="${width - 34}" y="20" text-anchor="end" font-size="10" font-weight="700" letter-spacing="1.2" fill="${cyan}" opacity="0.72">${escapeXml(hudTag)}</text>`
      : ''
  }
  ${body}
</svg>
`;
}

async function buildPortraitGrid(photoPath, cropCfg, colorMode = 'mono') {
  const gridSize = 40;
  const hiSize = 160;
  const absPath = path.resolve(ROOT_DIR, photoPath);
  const meta = await sharp(absPath).metadata();
  const imgW = meta.width;
  const imgH = meta.height;

  const side = Math.min(imgW, imgH, Math.round(Math.min(imgW, imgH) * (cropCfg?.size ?? 0.92)));
  const left = Math.max(
    0,
    Math.min(imgW - side, Math.round(imgW * (cropCfg?.centerX ?? 0.5) - side / 2))
  );
  const top = Math.max(
    0,
    Math.min(imgH - side, Math.round(imgH * (cropCfg?.centerY ?? 0.48) - side / 2))
  );

  const { data: hi } = await sharp(absPath)
    .extract({ left, top, width: side, height: side })
    .resize(hiSize, hiSize, { kernel: 'lanczos3' })
    .sharpen({ sigma: 0.9 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const borderSamples = [];
  for (let x = 0; x < hiSize; x++) borderSamples.push(x);
  for (let y = 1; y < Math.floor(hiSize * 0.6); y++) {
    borderSamples.push(y * hiSize);
    borderSamples.push(y * hiSize + (hiSize - 1));
  }
  let bgR = 0,
    bgG = 0,
    bgB = 0;
  for (const idx of borderSamples) {
    bgR += hi[idx * 3];
    bgG += hi[idx * 3 + 1];
    bgB += hi[idx * 3 + 2];
  }
  bgR /= borderSamples.length;
  bgG /= borderSamples.length;
  bgB /= borderSamples.length;
  const bgIsDark = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB < 50;

  const hiBg = new Uint8Array(hiSize * hiSize);
  const queue = [];
  const tryEnqueue = (x, y) => {
    if (x < 0 || x >= hiSize || y < 0 || y >= hiSize) return;
    const idx = y * hiSize + x;
    if (hiBg[idx]) return;
    const r = hi[idx * 3];
    const g = hi[idx * 3 + 1];
    const b = hi[idx * 3 + 2];
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    if (bgIsDark) {
      if (dist < 16) {
        hiBg[idx] = 1;
        queue.push([x, y]);
      }
    } else {
      const warmth = r - b;
      const thresh = y > hiSize * 0.78 ? 22 : 34;
      if (dist < thresh && warmth < 10) {
        hiBg[idx] = 1;
        queue.push([x, y]);
      }
    }
  };

  for (let x = 0; x < hiSize; x++) tryEnqueue(x, 0);
  for (let y = 0; y < hiSize; y++) {
    tryEnqueue(0, y);
    tryEnqueue(hiSize - 1, y);
  }
  while (queue.length > 0) {
    const [cx, cy] = queue.shift();
    tryEnqueue(cx + 1, cy);
    tryEnqueue(cx - 1, cy);
    tryEnqueue(cx, cy + 1);
    tryEnqueue(cx, cy - 1);
  }

  // Cyberpunk color mode: preserve vivid dual-tone neon colors on 40x40 rounded squares
  if (colorMode === 'cyberpunk') {
    const grid = [];
    for (let gy = 0; gy < gridSize; gy++) {
      const row = [];
      for (let gx = 0; gx < gridSize; gx++) {
        let fgCount = 0;
        let rSum = 0,
          gSum = 0,
          bSum = 0;
        for (let dy = 0; dy < 4; dy++) {
          for (let dx = 0; dx < 4; dx++) {
            const hIdx = (gy * 4 + dy) * hiSize + (gx * 4 + dx);
            if (!hiBg[hIdx]) {
              fgCount++;
              rSum += hi[hIdx * 3];
              gSum += hi[hIdx * 3 + 1];
              bSum += hi[hIdx * 3 + 2];
            }
          }
        }
        if (fgCount < 7) {
          row.push(null);
        } else {
          // Slight saturation & contrast boost so neon red/cyan trim pops on 40x40 grid
          let r = rSum / fgCount;
          let g = gSum / fgCount;
          let b = bSum / fgCount;
          const avg = (r + g + b) / 3;
          const satBoost = 1.22;
          r = avg + (r - avg) * satBoost;
          g = avg + (g - avg) * satBoost;
          b = avg + (b - avg) * satBoost;
          row.push(rgbToHex(r, g, b));
        }
      }
      grid.push(row);
    }
    return grid;
  }

  // Monochrome 7-shade fallback mode
  const isBg = new Uint8Array(gridSize * gridSize);
  const lums = new Float32Array(gridSize * gridSize);
  const fgLums = [];

  for (let gy = 0; gy < gridSize; gy++) {
    for (let gx = 0; gx < gridSize; gx++) {
      let fgCount = 0;
      let lumSum = 0;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          const hIdx = (gy * 4 + dy) * hiSize + (gx * 4 + dx);
          if (!hiBg[hIdx]) {
            fgCount++;
            lumSum +=
              0.299 * hi[hIdx * 3] +
              0.587 * hi[hIdx * 3 + 1] +
              0.114 * hi[hIdx * 3 + 2];
          }
        }
      }
      const idx = gy * gridSize + gx;
      if (fgCount < 9) {
        isBg[idx] = 1;
      } else {
        const avgLum = lumSum / fgCount;
        lums[idx] = avgLum;
        fgLums.push(avgLum);
      }
    }
  }

  fgLums.sort((a, b) => a - b);
  const pLow = fgLums[Math.floor(fgLums.length * 0.05)] ?? 22;
  const pHigh = fgLums[Math.floor(fgLums.length * 0.985)] ?? 235;
  const span = Math.max(1, pHigh - pLow);

  const grid = [];
  for (let y = 0; y < gridSize; y++) {
    const row = [];
    for (let x = 0; x < gridSize; x++) {
      const idx = y * gridSize + x;
      if (isBg[idx]) {
        row.push(-1);
      } else {
        const linear = Math.max(0, Math.min(1, (lums[idx] - pLow) / span));
        const curved = Math.pow(linear, 1.08);
        row.push(Math.min(6, Math.floor(curved * 7)));
      }
    }
    grid.push(row);
  }
  return grid;
}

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
      let count = 0;
      if (dayIdx >= 295 && dayIdx <= 319) {
        count = 3 + Math.floor(rand() * 8);
      } else if (dayIdx >= 355) {
        count = 2 + Math.floor(rand() * 5);
      } else {
        const r = rand();
        if (r > 0.45) count = 1 + Math.floor(rand() * 3);
        if (r > 0.76) count = 4 + Math.floor(rand() * 6);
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
      prs: 12,
      issues: 9,
      stars: 24,
      repos: 6,
      followers: 8,
    },
    languages: [
      { name: 'JavaScript', percent: 31, size: 310000 },
      { name: 'Java', percent: 24, size: 240000 },
      { name: 'C#', percent: 19, size: 190000 },
      { name: 'TypeScript', percent: 12, size: 120000 },
      { name: 'HTML', percent: 8, size: 80000 },
      { name: 'Other', percent: 6, size: 60000 },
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
      longest: { count: 0, start: null, end: null, orderedDates: [] },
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
  return `<text x="${x}" y="${y}" text-anchor="end" font-size="11.5" font-weight="400" fill="${palette.secondary}">Sample data</text>`;
}

// ---------------------------------------------------------------------------
// 1. HEADER CARD (1280 x 420)
// ---------------------------------------------------------------------------
async function renderHeaderCard(config, portraitGrid, mode, palette) {
  const W = 1280,
    H = 464;
  const useDarkMap = mode === 'dark' || config.alwaysDark;
  const shades7 = useDarkMap
    ? ['#340B1A', '#5E0E28', '#8F1135', '#C71640', '#F52A58', '#FF6E98', '#FFC2D4']
    : buildSevenShades(palette.squares);
  const emptyColor = palette.squares[0];
  const cyan = palette.accentCyan || '#00F0FF';
  const hudTag = 'SYS::ONLINE';

  // Left: 40x40 portrait grid with top-to-bottom cascade
  const pX = 28,
    pY = 26,
    pCell = 10.3,
    pSize = 8.6;
  const portraitRects = [];
  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const cellVal = portraitGrid[r][c];
      const x = (pX + c * pCell).toFixed(1);
      const y = (pY + r * pCell).toFixed(1);
      if (cellVal === -1 || cellVal === null) {
        portraitRects.push(
          `<rect x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.6" fill="${emptyColor}"/>`
        );
      } else {
        const fill =
          typeof cellVal === 'string'
            ? cellVal
            : shades7[useDarkMap ? cellVal : 6 - cellVal];
        const delay = ((c / 39) * 1.45 + (r * 0.004)).toFixed(2);
        portraitRects.push(
          `<rect class="px" x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.6" fill="${fill}" style="animation-delay:${delay}s"/>`
        );
      }
    }
  }

  // Right: 5x7 pixel font name + chromatic cyan glitch-echo layer
  const nameRaw = String(config.shortName || config.username || 'DEV')
    .toUpperCase()
    .slice(0, 8);
  const glyphs = [...nameRaw].map((ch) => PIXEL_FONT[ch] || PIXEL_FONT[' ']);
  const nameCols = glyphs.length * 6 - 1;
  const gridCols = Math.max(41, nameCols + 6);
  const gridRows = 9;
  const colOffset = Math.floor((gridCols - nameCols) / 2);
  const rowOffset = 1;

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

  const gX = 462,
    gY = 52;
  const availW = 788;
  const gCell = Math.min(20, availW / gridCols);
  const gSize = +(gCell * 0.8).toFixed(1);
  const gridCenterX = gX + (gridCols * gCell) / 2;
  const rand = seededRand(90210);

  const nameGridRects = [];
  const glitchGhostRects = [];
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const x = (gX + c * gCell).toFixed(1);
      const y = (gY + r * gCell).toFixed(1);
      const randLevel = rand() < 0.35 ? 0 : 1 + Math.floor(rand() * 3);
      const randFill = palette.squares[randLevel];
      const lit = isNameSquare[r][c] === 1;
      const colFrac = c / Math.max(1, gridCols - 1);
      if (lit) {
        const delay = (colFrac * 1.05).toFixed(2);
        const litFill = palette.squares[3];
        glitchGhostRects.push(
          `<rect x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="2.8" fill="${cyan}"/>`
        );
        nameGridRects.push(
          `<rect class="nm" x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="2.8" fill="${litFill}" filter="url(#neonGlow)" style="--rfill:${randFill};--lfill:${litFill};animation-delay:${delay}s"/>`
        );
      } else {
        const delay = (colFrac * 0.6).toFixed(2);
        nameGridRects.push(
          `<rect class="bg-sq" x="${x}" y="${y}" width="${gSize}" height="${gSize}" rx="2.8" fill="${emptyColor}" style="--rfill:${randFill};animation-delay:${delay}s"/>`
        );
      }
    }
  }

  const roleLines = wrapText(config.role || '', 38, 2);
  const locationText = config.location || '';
  const locDisplay = `· ${locationText}`;
  const textUsed = [hudTag, roleLines.join(' '), locDisplay].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const roleYStart = gY + gridRows * gCell + 68;
  const roleSvg = roleLines
    .map(
      (line, i) =>
        `<text class="meta-in" x="${gridCenterX.toFixed(1)}" y="${roleYStart + i * 38}" text-anchor="middle" font-size="26" font-weight="700" fill="${palette.text}" style="animation-delay:${(0.75 + i * 0.14).toFixed(2)}s">${escapeXml(line)}</text>`
    )
    .join('\n');

  const locY = roleYStart + roleLines.length * 38 + 28;
  const locSvg = `
    <g class="meta-in" style="animation-delay:1.05s">
      <text x="${gridCenterX.toFixed(1)}" y="${locY}" text-anchor="middle" font-size="19" font-weight="400" fill="${palette.secondary}">${escapeXml(locDisplay)}</text>
      <rect class="cursor-blink" x="${(gridCenterX + locDisplay.length * 5.8 + 8).toFixed(1)}" y="${locY - 15}" width="9" height="17" rx="1.5" fill="${cyan}"/>
    </g>`;

  const extraCss = `
    .px {
      transform-box: fill-box;
      transform-origin: center;
      animation: pxBlinkWave 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes pxBlinkWave {
      0%    { opacity: 0; transform: scale(0.25); }
      5%    { opacity: 1; transform: scale(1.12); }
      9%    { opacity: 1; transform: scale(1); }
      28%   { opacity: 1; transform: scale(1); }
      31%   { opacity: 0.18; transform: scale(0.86); }
      34%   { opacity: 1; transform: scale(1.12); }
      38%   { opacity: 1; transform: scale(1); }
      58%   { opacity: 1; transform: scale(1); }
      61%   { opacity: 0.18; transform: scale(0.86); }
      64%   { opacity: 1; transform: scale(1.12); }
      68%   { opacity: 1; transform: scale(1); }
      84%   { opacity: 1; transform: scale(1); }
      90%   { opacity: 0; transform: scale(0.25); }
      100%  { opacity: 0; transform: scale(0.25); }
    }
    .holo-beam {
      animation: holoSweepLR 3.6s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }
    @keyframes holoSweepLR {
      0%   { transform: translateX(${pX}px); opacity: 0; }
      10%  { opacity: 0.85; }
      88%  { opacity: 0.85; }
      100% { transform: translateX(${(pX + 40 * pCell - 6).toFixed(1)}px); opacity: 0; }
    }
    .bg-sq { animation: bgFade 12s ease-in-out infinite; }
    @keyframes bgFade {
      0%, 10%  { fill: var(--rfill); opacity: 0.95; }
      18%, 84% { fill: ${emptyColor}; opacity: 0.85; }
      92%, 100%{ fill: var(--rfill); opacity: 0.95; }
    }
    .nm {
      transform-box: fill-box;
      transform-origin: center;
      animation: nameLight 12s ease-in-out infinite;
    }
    @keyframes nameLight {
      0%, 9%   { fill: var(--rfill); transform: scale(0.95); opacity: 0.9; }
      15%      { fill: var(--lfill); transform: scale(1.08); opacity: 1; }
      19%      { fill: var(--lfill); transform: scale(1); opacity: 1; }
      32%      { fill: var(--lfill); opacity: 1; }
      36%      { fill: ${cyan}; transform: scale(1.12); opacity: 1; }
      41%      { fill: var(--lfill); transform: scale(1); opacity: 1; }
      58%      { fill: var(--lfill); opacity: 1; }
      59.2%    { fill: ${cyan}; opacity: 0.35; }
      60.4%    { fill: var(--lfill); opacity: 1; }
      61.4%    { fill: ${palette.squares[4]}; opacity: 0.45; }
      62.6%    { fill: var(--lfill); opacity: 1; }
      84%      { fill: var(--lfill); transform: scale(1); opacity: 1; }
      92%, 100%{ fill: var(--rfill); transform: scale(0.95); opacity: 0.9; }
    }
    .glitch-ghost {
      opacity: 0;
      animation: glitchEcho 12s steps(1, end) infinite;
    }
    @keyframes glitchEcho {
      0%, 58.6%, 60.2%, 61.6%, 62.6%, 100% { opacity: 0; transform: translate(0, 0); }
      58.8% { opacity: 0.55; transform: translate(4px, -1px); }
      59.5% { opacity: 0.45; transform: translate(-3px, 1px); }
      61.2% { opacity: 0.5; transform: translate(3px, 0); }
    }
    .meta-in { animation: metaFade 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    @keyframes metaFade {
      0%, 4%   { opacity: 0; transform: translateY(12px); }
      12%, 84% { opacity: 1; transform: translateY(0); }
      91%, 100%{ opacity: 0; transform: translateY(-6px); }
    }
  `;

  const body = `
    <g>${portraitRects.join('')}</g>
    <rect class="holo-beam" x="0" y="${pY}" width="5" height="${(40 * pCell).toFixed(1)}" rx="2.5" fill="${cyan}" filter="url(#neonGlow)"/>
    <g class="glitch-ghost">${glitchGhostRects.join('')}</g>
    <g>${nameGridRects.join('')}</g>
    ${roleSvg}
    ${locSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: `${nameRaw} — ${config.role}`,
    hudTag,
    phaseDelay: 0,
  });
}

// ---------------------------------------------------------------------------
// 2. ABOUT CARD (1280 x 268) — $ git log --graph + downward energy pulse
// ---------------------------------------------------------------------------
async function renderAboutCard(config, mode, palette) {
  const W = 1280;
  const items = (config.about || []).slice(0, 5);
  const rowH = 54;
  const startY = 104;
  const H = Math.max(296, startY + items.length * rowH + 18);
  const cyan = palette.accentCyan || '#00F0FF';
  const hudTag = 'LOG::SYNC';

  const hashes = items.map((it) => shortHash(`${it.message}|${it.date}`));
  const headTag = '(HEAD -> main)';
  const cmdLabel = '$ git log --graph';

  const textUsed = [
    hudTag,
    cmdLabel,
    headTag,
    ...hashes,
    ...items.flatMap((i) => [i.message, i.date]),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const lineX = 46;
  const lineY1 = startY;
  const lineY2 = startY + Math.max(0, items.length - 1) * rowH;
  const lineLen = Math.max(1, lineY2 - lineY1);
  const accent = palette.squares[3];

  const rowsSvg = items
    .map((item, idx) => {
      const y = startY + idx * rowH;
      const delay = (0.18 + idx * 0.28).toFixed(2);
      const isHead = idx === 0;
      const hashX = 76;
      const msgX = isHead ? 372 : 182;
      const maxChars = isHead ? 48 : 64;
      const msg =
        item.message.length > maxChars
          ? item.message.slice(0, maxChars - 3) + '...'
          : item.message;

      return `
      <g class="commit-row" style="animation-delay:${delay}s">
        <rect x="${lineX - 8}" y="${y - 8}" width="16" height="16" rx="3" fill="${isHead ? cyan : accent}" filter="url(#softGlow)"/>
        <text x="${hashX}" y="${y + 6}" font-size="18.5" font-weight="700" fill="${accent}">${hashes[idx]}</text>
        ${
          isHead
            ? `<text x="182" y="${y + 6}" font-size="18.5" font-weight="700" fill="${cyan}" filter="url(#softGlow)">${escapeXml(headTag)}</text>`
            : ''
        }
        <text x="${msgX}" y="${y + 6}" font-size="18.5" font-weight="400" fill="${palette.text}">${escapeXml(msg)}</text>
        <text x="${W - 36}" y="${y + 6}" text-anchor="end" font-size="17" font-weight="400" fill="${palette.secondary}">${escapeXml(item.date)}</text>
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
      18%  { stroke-dashoffset: 0; }
      84%  { stroke-dashoffset: 0; }
      92%  { stroke-dashoffset: ${lineLen}; }
      100% { stroke-dashoffset: ${lineLen}; }
    }
    .branch-pulse {
      animation: pulseDown 3.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }
    @keyframes pulseDown {
      0%   { transform: translateY(0); opacity: 0; }
      12%  { opacity: 1; }
      85%  { opacity: 1; }
      100% { transform: translateY(${lineLen}px); opacity: 0; }
    }
    .commit-row {
      animation: rowPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes rowPop {
      0%   { opacity: 0; transform: translateY(24px); }
      8%   { opacity: 1; transform: translateY(0); }
      44%  { opacity: 1; transform: translateX(0); }
      47%  { opacity: 0.55; transform: translateX(4px); }
      50%  { opacity: 1; transform: translateX(0); }
      84%  { opacity: 1; transform: translateY(0); }
      91%  { opacity: 0; transform: translateY(-10px); }
      100% { opacity: 0; transform: translateY(24px); }
    }
  `;

  const body = `
    <text class="cyber-cmd" x="36" y="50" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(cmdLabel)}</text>
    <line class="branch-line" x1="${lineX}" y1="${lineY1}" x2="${lineX}" y2="${lineY2}" stroke="${palette.squares[2]}" stroke-width="2.5" stroke-linecap="round"/>
    <rect class="branch-pulse" x="${lineX - 3}" y="${lineY1 - 6}" width="6" height="18" rx="3" fill="${cyan}" filter="url(#neonGlow)"/>
    ${rowsSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: 'About — git log --graph',
    hudTag,
    phaseDelay: 0.4,
  });
}

// ---------------------------------------------------------------------------
// 3. STACK CARD (1280 x 320) — $ ls stack/ + cascading spring-flip + neon wave
// ---------------------------------------------------------------------------
async function renderStackCard(config, mode, palette) {
  const W = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const tileW = 140,
    tileH = 124,
    gap = 14;
  const gridW = cols * tileW + (cols - 1) * gap;
  const startX = (W - gridW) / 2;
  const startY = 82;
  const H = startY + rows * tileH + (rows - 1) * gap + 30;
  const cyan = palette.accentCyan || '#00F0FF';
  const hudTag = `MOD::${String(tools.length).padStart(2, '0')}`;

  const cmdLabel = '$ ls stack/';
  const textUsed = [hudTag, cmdLabel, ...tools.map((t) => t.name)].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const tilesSvg = tools
    .map((tool, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = startX + c * (tileW + gap);
      const y = startY + r * (tileH + gap);
      const delay = (r * 0.25 + c * 0.08).toFixed(2);
      const waveDelay = (i * 0.22).toFixed(2);
      const iconMarkup = renderIconSvg(tool.icon, 46, palette.text);

      return `
      <g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1.2"/>
        <rect class="tile-glow" x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="none" stroke="${cyan}" stroke-width="1.5" style="animation-delay:${waveDelay}s"/>
        <g transform="translate(${x + (tileW - 46) / 2}, ${y + 20})">
          ${iconMarkup}
        </g>
        <text x="${x + tileW / 2}" y="${y + 100}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}">${escapeXml(tool.name)}</text>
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
      0%   { opacity: 0; transform: translateY(26px) scaleX(0.08); }
      7%   { opacity: 1; transform: translateY(0) scaleX(1); }
      84%  { opacity: 1; transform: translateY(0) scaleX(1); }
      91%  { opacity: 0; transform: translateY(-10px) scaleX(0.08); }
      100% { opacity: 0; transform: translateY(26px) scaleX(0.08); }
    }
    .tile-glow {
      opacity: 0;
      animation: tileWave 3.6s ease-in-out infinite;
    }
    @keyframes tileWave {
      0%, 100% { opacity: 0; }
      14%      { opacity: 0.95; }
      30%      { opacity: 0; }
    }
  `;

  const body = `
    <text class="cyber-cmd" x="36" y="50" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(cmdLabel)}</text>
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
    hudTag,
    phaseDelay: 0.8,
  });
}

// ---------------------------------------------------------------------------
// 4. STATS CARD (630 x 350, half width) — $ git stats + pixel towers + top glow pulse
// ---------------------------------------------------------------------------
async function renderStatsCard(data, mode, palette) {
  const W = 630,
    H = 406;
  const s = data.stats;
  const metrics = [
    { label: 'commits', value: s.commits ?? 0 },
    { label: 'PRs', value: s.prs ?? 0 },
    { label: 'issues', value: s.issues ?? 0 },
    { label: 'stars', value: s.stars ?? 0 },
    { label: 'repos', value: s.repos ?? 0 },
  ];

  const cmdLabel = '$ git stats';
  const hudTag = data.isSample ? 'DATA::SAMPLE' : 'METRIC::LIVE';
  const badgeText = data.isSample ? 'Sample data' : '';
  const textUsed = [
    hudTag,
    cmdLabel,
    badgeText,
    ...metrics.flatMap((m) => [m.label, formatComma(m.value)]),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const maxRows = 11;
  const towerCols = 3;
  const sq = 18,
    gap = 4,
    step = sq + gap;
  const towerW = towerCols * sq + (towerCols - 1) * gap;
  const maxVal = Math.max(10, ...metrics.map((m) => m.value));

  const colSpacing = 114;
  const startCx = (W - (metrics.length - 1) * colSpacing) / 2;
  const baseY = 342;

  const towersSvg = metrics
    .map((m, ci) => {
      const cx = startCx + ci * colSpacing;
      const rows =
        m.value <= 0
          ? 0
          : Math.max(
              1,
              Math.min(
                maxRows,
                Math.round((Math.log10(m.value + 1) / Math.log10(maxVal + 1)) * maxRows)
              )
            );
      const rects = [];
      for (let r = 0; r < rows; r++) {
        const y = baseY - (r + 1) * step;
        const level =
          rows <= 1
            ? 2
            : 1 + Math.min(3, Math.floor((r / Math.max(1, rows - 1)) * 3.3));
        const fill = palette.squares[level];
        const isTop = r === rows - 1;
        for (let c = 0; c < towerCols; c++) {
          const x = cx - towerW / 2 + c * step;
          const delay = (ci * 0.14 + r * 0.06 + c * 0.02).toFixed(2);
          rects.push(
            `<rect class="blk${isTop ? ' blk-top' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sq}" height="${sq}" rx="3" fill="${fill}"${isTop ? ' filter="url(#softGlow)"' : ''} style="animation-delay:${delay}s"/>`
          );
        }
      }
      const numY = rows > 0 ? baseY - rows * step - 12 : baseY - 12;
      const numDelay = (ci * 0.14 + rows * 0.06 + 0.1).toFixed(2);
      return `
      <g>
        ${rects.join('\n        ')}
        <text class="val" x="${cx.toFixed(1)}" y="${numY.toFixed(1)}" text-anchor="middle" font-size="22" font-weight="700" fill="${palette.text}" style="animation-delay:${numDelay}s">${formatComma(m.value)}</text>
        <text x="${cx.toFixed(1)}" y="${baseY + 30}" text-anchor="middle" font-size="16.5" font-weight="400" fill="${palette.secondary}">${m.label}</text>
      </g>`;
    })
    .join('\n');

  const extraCss = `
    .blk {
      animation: dropBlock 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes dropBlock {
      0%   { opacity: 0; transform: translateY(-32px) scale(0.85); }
      6%   { opacity: 1; transform: translateY(0) scale(1); }
      46%  { opacity: 1; }
      50%  { opacity: 0.55; }
      54%  { opacity: 1; }
      84%  { opacity: 1; transform: translateY(0); }
      91%  { opacity: 0; transform: translateY(14px); }
      100% { opacity: 0; transform: translateY(-32px) scale(0.85); }
    }
    .val { animation: valPop 12s ease-out infinite; }
    @keyframes valPop {
      0%   { opacity: 0; transform: translateY(-8px); }
      6%   { opacity: 1; transform: translateY(0); }
      84%  { opacity: 1; transform: translateY(0); }
      91%  { opacity: 0; transform: translateY(0); }
      100% { opacity: 0; transform: translateY(-8px); }
    }
  `;

  const body = `
    <text class="cyber-cmd" x="32" y="50" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(cmdLabel)}</text>
    ${data.isSample ? sampleBadgeSvg(W - 34, 48, palette) : ''}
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
    hudTag,
    phaseDelay: 1.2,
  });
}

// ---------------------------------------------------------------------------
// 5. LANGUAGES CARD (630 x 350, half width) — $ cloc --languages
// ---------------------------------------------------------------------------
async function renderLanguagesCard(data, mode, palette) {
  const W = 630,
    H = 406;
  const rawLangs = (data.languages || []).filter((l) => l.percent > 0);
  const top = rawLangs.slice(0, 5).map((l) => ({ name: l.name, pct: l.percent }));
  const restPct = rawLangs.slice(5).reduce((s, l) => s + l.percent, 0);
  if (restPct > 0.4) top.push({ name: 'Other', pct: restPct });

  const sumPct = top.reduce((s, l) => s + l.pct, 0) || 1;
  const scaled = top.map((l) => ({
    name: l.name.length > 13 ? l.name.slice(0, 12) + '...' : l.name,
    exact: (l.pct / sumPct) * 100,
    int: Math.floor((l.pct / sumPct) * 100),
  }));
  let rem = 100 - scaled.reduce((s, l) => s + l.int, 0);
  [...scaled]
    .sort((a, b) => (b.exact - b.int) - (a.exact - a.int))
    .slice(0, rem)
    .forEach((l) => l.int++);

  const langColors = [
    palette.squares[4],
    palette.squares[3],
    palette.squares[2],
    palette.squares[1],
    '#8E8382',
    '#5C5353',
  ];

  const cells = [];
  scaled.forEach((l, li) => {
    for (let k = 0; k < l.int; k++) cells.push(langColors[li % langColors.length]);
  });
  while (cells.length < 100) cells.push(palette.squares[0]);

  const cmdLabel = '$ cloc --languages';
  const hudTag = data.isSample ? 'DATA::SAMPLE' : 'LANG::100%';
  const badgeText = data.isSample ? 'Sample data' : '';
  const textUsed = [
    hudTag,
    cmdLabel,
    badgeText,
    ...scaled.flatMap((l) => [l.name, `${l.int}%`]),
  ].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  const gX = 32,
    gY = 82,
    size = 24,
    gap = 5,
    step = size + gap;
  const gridRects = cells
    .map((color, idx) => {
      const r = Math.floor(idx / 10);
      const c = idx % 10;
      const x = gX + c * step;
      const y = gY + r * step;
      const delay = ((r + c) * 0.085).toFixed(2);
      return `<rect class="cell" x="${x}" y="${y}" width="${size}" height="${size}" rx="3.5" fill="${color}" style="animation-delay:${delay}s"/>`;
    })
    .join('\n');

  const legX = 344,
    legY = 108;
  const legendSvg = scaled
    .map((l, i) => {
      const y = legY + i * 44;
      const delay = (0.3 + i * 0.16).toFixed(2);
      const color = langColors[i % langColors.length];
      return `
      <g class="leg" style="animation-delay:${delay}s">
        <rect x="${legX}" y="${y - 13}" width="16" height="16" rx="3.5" fill="${color}"/>
        <text x="${legX + 26}" y="${y + 2}" font-size="18.5" font-weight="400" fill="${palette.text}">${escapeXml(l.name)}</text>
        <text x="${W - 30}" y="${y + 2}" text-anchor="end" font-size="18.5" font-weight="700" fill="${palette.secondary}">${l.int}%</text>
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
      42%  { opacity: 1; transform: scale(1); }
      46%  { opacity: 0.35; transform: scale(0.85); }
      50%  { opacity: 1; transform: scale(1.08); }
      54%  { opacity: 1; transform: scale(1); }
      84%  { opacity: 1; transform: scale(1); }
      90%  { opacity: 0; transform: scale(0.2); }
      100% { opacity: 0; transform: scale(0.2); }
    }
    .leg { animation: legPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    @keyframes legPop {
      0%   { opacity: 0; transform: translateX(14px); }
      7%   { opacity: 1; transform: translateX(0); }
      84%  { opacity: 1; transform: translateX(0); }
      91%  { opacity: 0; transform: translateX(8px); }
      100% { opacity: 0; transform: translateX(14px); }
    }
  `;

  const body = `
    <text class="cyber-cmd" x="32" y="50" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(cmdLabel)}</text>
    ${data.isSample ? sampleBadgeSvg(W - 34, 48, palette) : ''}
    ${gridRects}
    ${legendSvg}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: 'Languages',
    hudTag,
    phaseDelay: 1.5,
  });
}

// ---------------------------------------------------------------------------
// 6. STREAK CARD (1280 x 310) — $ git log --since="1 year ago"
// ---------------------------------------------------------------------------
async function renderStreakCard(data, mode, palette) {
  const W = 1280,
    H = 356;
  const weeks = data.calendar?.weeks ?? [];
  const streak = computeStreaks(weeks);
  const totalCount = data.calendar?.totalContributions ?? streak.total;
  const cyan = palette.accentCyan || '#00F0FF';

  const cmdLabel = '$ git log --since="1 year ago"';
  const hudTag = data.isSample ? 'DATA::SAMPLE' : 'CAL::365D';
  const badgeText = data.isSample ? 'Sample data' : '';
  const totalRange =
    streak.firstDate && streak.lastDate
      ? `${formatShortDate(streak.firstDate)} - ${formatShortDate(streak.lastDate)}`
      : 'Past year';
  const curRange =
    streak.current.count > 0 && streak.current.start && streak.current.end
      ? `${formatShortDate(streak.current.start)} - ${formatShortDate(streak.current.end)}`
      : 'No active streak';
  const longRange =
    streak.longest.count > 0 && streak.longest.start && streak.longest.end
      ? `${formatShortDate(streak.longest.start)} - ${formatShortDate(streak.longest.end)}`
      : '-';

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabels = [];
  let lastMonth = -1;
  const gX = 36,
    gY = 122,
    cell = 16.0,
    sq = 13.0;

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

  const caption = 'outlined squares = longest streak';
  const textUsed = [
    hudTag,
    cmdLabel,
    badgeText,
    caption,
    'total contributions',
    'current streak',
    'longest streak',
    'days',
    'day',
    formatComma(totalCount),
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
  const accentNum = palette.squares[4];

  const dayRects = [];
  weeks.forEach((w, wi) => {
    w.forEach((d) => {
      const x = (gX + wi * cell).toFixed(1);
      const y = (gY + d.weekday * cell).toFixed(1);
      const fill = palette.squares[Math.min(4, Math.max(0, d.level))];
      const baseDelay = ((wi / Math.max(1, weeks.length)) * 1.1).toFixed(2);
      dayRects.push(
        `<rect class="day-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${fill}" style="animation-delay:${baseDelay}s"/>`
      );
      if (longestOrder.has(d.date)) {
        const sIdx = longestOrder.get(d.date);
        const streakDelay = (1.6 + (sIdx / longestLen) * 1.6).toFixed(2);
        dayRects.push(
          `<rect class="streak-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.squares[4]}" stroke="${cyan}" stroke-width="1.6" filter="url(#softGlow)" style="animation-delay:${streakDelay}s"/>`
        );
      }
    });
  });

  const statX = 924;
  const statsPanel = `
    <g class="stat-box" style="animation-delay:0.4s">
      <text x="${statX}" y="94" font-size="16" font-weight="400" fill="${palette.secondary}">total contributions</text>
      <text x="${statX}" y="132" font-size="34" font-weight="700" fill="${accentNum}" filter="url(#softGlow)">${formatComma(totalCount)}</text>
      <text x="${statX}" y="154" font-size="14.5" font-weight="400" fill="${palette.secondary}">${escapeXml(totalRange)}</text>
    </g>
    <g class="stat-box" style="animation-delay:0.7s">
      <text x="${statX}" y="192" font-size="16" font-weight="400" fill="${palette.secondary}">current streak</text>
      <text x="${statX}" y="228" font-size="32" font-weight="700" fill="${cyan}" filter="url(#softGlow)">${streak.current.count} ${streak.current.count === 1 ? 'day' : 'days'}</text>
      <text x="${statX}" y="250" font-size="14.5" font-weight="400" fill="${palette.secondary}">${escapeXml(curRange)}</text>
    </g>
    <g class="stat-box" style="animation-delay:1.0s">
      <text x="${statX}" y="288" font-size="16" font-weight="400" fill="${palette.secondary}">longest streak</text>
      <text x="${statX}" y="324" font-size="32" font-weight="700" fill="${accentNum}" filter="url(#softGlow)">${streak.longest.count} ${streak.longest.count === 1 ? 'day' : 'days'}</text>
      <text x="${statX}" y="344" font-size="14.5" font-weight="400" fill="${palette.secondary}">${escapeXml(longRange)}</text>
    </g>
  `;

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
    .stat-box { animation: statIn 14s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    @keyframes statIn {
      0%   { opacity: 0; transform: translateY(12px); }
      7%   { opacity: 1; transform: translateY(0); }
      85%  { opacity: 1; transform: translateY(0); }
      92%  { opacity: 0; transform: translateY(-6px); }
      100% { opacity: 0; transform: translateY(12px); }
    }
  `;

  const body = `
    <text class="cyber-cmd" x="36" y="50" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(cmdLabel)}</text>
    ${data.isSample ? sampleBadgeSvg(W - 38, 48, palette) : ''}
    ${monthLabels
      .map(
        (m) =>
          `<text x="${m.x.toFixed(1)}" y="${gY - 14}" font-size="15" font-weight="400" fill="${palette.secondary}">${m.label}</text>`
      )
      .join('\n')}
    <g>${dayRects.join('')}</g>
    <text x="${gX}" y="${gY + 7 * cell + 42}" font-size="16" fill="${palette.secondary}">${caption}</text>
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
    hudTag,
    phaseDelay: 1.8,
  });
}

// ---------------------------------------------------------------------------
// 7a. PROJECTS HEADING CARD (1280 x 80) — $ ls projects/ + equalizer wave
// ---------------------------------------------------------------------------
async function renderProjectsHeadingCard(mode, palette) {
  const W = 1280,
    H = 94;
  const cmdLabel = '$ ls projects/';
  const fontCss = await buildEmbeddedFontCss(cmdLabel);
  const cyan = palette.accentCyan || '#00F0FF';

  const count = 20;
  const sq = 15,
    gap = 5,
    step = sq + gap;
  const startX = W - 44 - count * step + gap;
  const rand = seededRand(4242);
  const sqBar = Array.from({ length: count }, (_, i) => {
    const fill = i % 5 === 0 ? cyan : palette.squares[1 + Math.floor(rand() * 4)];
    const delay = (i * 0.1).toFixed(2);
    return `<rect class="sq" x="${startX + i * step}" y="39.5" width="${sq}" height="${sq}" rx="3" fill="${fill}" style="animation-delay:${delay}s"/>`;
  }).join('');

  const extraCss = `
    .sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: eqWave 3.6s ease-in-out infinite;
    }
    @keyframes eqWave {
      0%, 100% { opacity: 0.35; transform: scale(0.8); }
      25%      { opacity: 1; transform: scale(1.15); }
      55%      { opacity: 0.7; transform: scale(0.95); }
    }
  `;

  const body = `
    <text class="cyber-cmd" x="36" y="55" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(cmdLabel)}</text>
    ${sqBar}
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: 'Projects',
    phaseDelay: 2.1,
  });
}

// ---------------------------------------------------------------------------
// 7b. INDIVIDUAL PROJECT CARD (630 x 216, half width)
// ---------------------------------------------------------------------------
async function renderProjectCard(project, index, mode, palette) {
  const W = 630,
    H = 252;
  const descLines = wrapText(project.description || '', 44, 2);
  const tags = (project.tags || []).slice(0, 3);
  const lang = project.language || 'Code';
  const langColor = LANG_DOT_COLORS[lang] || palette.squares[3];
  const hudTag = `REPO::0${index + 1}`;
  const cyan = palette.accentCyan || '#00F0FF';

  const textUsed = [hudTag, project.name, descLines.join(' '), lang, ...tags].join(' ');
  const fontCss = await buildEmbeddedFontCss(textUsed);

  let tagX = 32;
  const tagSvgs = tags.map((t, i) => {
    const tw = Math.max(58, t.length * 9.5 + 24);
    const curX = tagX;
    tagX += tw + 10;
    const delay = (0.35 + i * 0.08).toFixed(2);
    return `
      <g class="el" style="animation-delay:${delay}s">
        <rect x="${curX.toFixed(1)}" y="160" width="${tw.toFixed(1)}" height="30" rx="7" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
        <text x="${(curX + tw / 2).toFixed(1)}" y="180" text-anchor="middle" font-size="14.5" font-weight="400" fill="${palette.text}">${escapeXml(t)}</text>
      </g>`;
  });

  const extraCss = `
    .sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: sqPop 11s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes sqPop {
      0%   { opacity: 0; transform: scale(0.2); }
      7%   { opacity: 1; transform: scale(1); }
      84%  { opacity: 1; transform: scale(1); }
      91%  { opacity: 0; transform: scale(0.2); }
      100% { opacity: 0; transform: scale(0.2); }
    }
    .el { animation: elIn 11s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    @keyframes elIn {
      0%   { opacity: 0; transform: translateY(22px); }
      8%   { opacity: 1; transform: translateY(0); }
      84%  { opacity: 1; transform: translateY(0); }
      91%  { opacity: 0; transform: translateY(-8px); }
      100% { opacity: 0; transform: translateY(22px); }
    }
    .top-bar {
      animation: barSweep 4.8s ease-in-out infinite;
      animation-delay: ${(index * 0.6).toFixed(2)}s;
    }
    @keyframes barSweep {
      0%   { transform: translateX(-140px); opacity: 0; }
      20%  { opacity: 0.9; }
      80%  { opacity: 0.9; }
      100% { transform: translateX(${W + 60}px); opacity: 0; }
    }
  `;

  const body = `
    <g clip-path="url(#cardClip)">
      <rect class="top-bar" x="0" y="1.5" width="120" height="2.4" rx="1.2" fill="${cyan}" filter="url(#softGlow)"/>
    </g>
    <rect class="sq" x="32" y="38" width="16" height="16" rx="3.5" fill="${palette.squares[3]}" filter="url(#softGlow)" style="animation-delay:${(index * 0.1).toFixed(2)}s"/>
    <text class="el" x="58" y="53" font-size="24" font-weight="700" fill="${palette.text}" style="animation-delay:${(0.12 + index * 0.08).toFixed(2)}s">${escapeXml(project.name)}</text>
    <g class="el" style="animation-delay:${(0.24 + index * 0.08).toFixed(2)}s">
      ${descLines
        .map(
          (line, li) =>
            `<text x="32" y="${96 + li * 29}" font-size="18" font-weight="400" fill="${palette.secondary}">${escapeXml(line)}</text>`
        )
        .join('\n      ')}
    </g>
    ${tagSvgs.join('\n')}
    <g class="el" style="animation-delay:0.5s">
      <rect x="32" y="208" width="13" height="13" rx="3" fill="${langColor}"/>
      <text x="54" y="220" font-size="16" font-weight="400" fill="${palette.text}">${escapeXml(lang)}</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: `${project.name} — ${project.description}`,
    hudTag,
    phaseDelay: 2.3 + index * 0.35,
  });
}

// ---------------------------------------------------------------------------
// 8. LINK BUTTON CARDS (300 x 76 each)
// ---------------------------------------------------------------------------
async function renderLinkCard(link, index, mode, palette) {
  const W = 300,
    H = 92;
  const label = link.label || 'Link';
  const fontCss = await buildEmbeddedFontCss(label);
  const iconColor = palette.squares[3];
  const iconSvg = renderIconSvg(link.icon, 30, iconColor);

  const labelW = label.length * 14;
  const totalW = 30 + 14 + labelW;
  const startX = (W - totalW) / 2;

  const extraCss = `
    .lk {
      transform-box: fill-box;
      transform-origin: center;
      animation: lkIn 10s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes lkIn {
      0%   { opacity: 0; transform: translateY(8px) scale(0.92); }
      8%   { opacity: 1; transform: translateY(0) scale(1); }
      84%  { opacity: 1; transform: translateY(0) scale(1); }
      92%  { opacity: 0; transform: translateY(-4px) scale(0.92); }
      100% { opacity: 0; transform: translateY(8px) scale(0.92); }
    }
  `;

  const body = `
    <g class="lk" style="animation-delay:${(index * 0.14).toFixed(2)}s">
      <g transform="translate(${startX.toFixed(1)}, 31)" filter="url(#softGlow)">
        ${iconSvg}
      </g>
      <text x="${(startX + 44).toFixed(1)}" y="54" font-size="23" font-weight="700" fill="${palette.text}">${escapeXml(label)}</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    fontCss,
    extraCss,
    body,
    palette,
    title: label,
    phaseDelay: 3.1 + index * 0.25,
  });
}

// ---------------------------------------------------------------------------
// 9. FOOTER CARD (1280 x 148) — $ git push origin main + full-width neon bar
// ---------------------------------------------------------------------------
async function renderFooterCard(mode, palette) {
  const W = 1280,
    H = 172;
  const cmd = '$ git push origin main';
  const doneMsg = 'Everything up-to-date';
  const hudTag = 'DEPLOY::OK';
  const cyan = palette.accentCyan || '#00F0FF';
  const fontCss = await buildEmbeddedFontCss(`${hudTag} ${cmd} ${doneMsg}`);

  const barStartX = 36;
  const barEndX = W - 36;
  const sqW = 17,
    sqH = 28,
    gap = 4,
    step = sqW + gap;
  const barCount = Math.floor((barEndX - barStartX + gap) / step);
  const barY = 74;

  const barRects = Array.from({ length: barCount }, (_, i) => {
    const x = barStartX + i * step;
    const t = i / Math.max(1, barCount - 1);
    const fill =
      i === barCount - 1
        ? cyan
        : palette.squares[t < 0.25 ? 1 : t < 0.55 ? 2 : t < 0.8 ? 3 : 4];
    const delay = (0.15 + i * 0.04).toFixed(2);
    return `
      <rect x="${x}" y="${barY}" width="${sqW}" height="${sqH}" rx="3" fill="${palette.squares[0]}"/>
      <rect class="bar-sq" x="${x}" y="${barY}" width="${sqW}" height="${sqH}" rx="3" fill="${fill}"${i >= barCount - 4 ? ' filter="url(#softGlow)"' : ''} style="animation-delay:${delay}s"/>`;
  }).join('\n');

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
    .done-msg { animation: donePop 11s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    @keyframes donePop {
      0%, 24% { opacity: 0; transform: translateY(8px); }
      30%     { opacity: 1; transform: translateY(0); }
      84%     { opacity: 1; transform: translateY(0); }
      91%     { opacity: 0; transform: translateY(-4px); }
      100%    { opacity: 0; transform: translateY(8px); }
    }
  `;

  const body = `
    <text class="cyber-cmd" x="36" y="50" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(cmd)}</text>
    ${barRects}
    <g class="done-msg">
      <text x="36" y="142" font-size="19" font-weight="400" fill="${cyan}">${escapeXml(doneMsg)}</text>
      <rect class="cursor-blink" x="284" y="126" width="10" height="18" rx="1.5" fill="${cyan}"/>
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
    hudTag,
    phaseDelay: 3.8,
  });
}

// ---------------------------------------------------------------------------
// README.md generator
// ---------------------------------------------------------------------------
function pictureTag(name, alt, width) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-dark.svg" alt="${escapeXml(alt)}" width="${width}"></picture>`;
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
        `<a href="${escapeXml(l.url)}">${pictureTag(`link-${i}`, `${l.label}`, '23%')}</a>`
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

  const portraitGrid = await buildPortraitGrid(
    config.photo,
    config.photoCrop,
    config.portraitColorMode || 'mono'
  );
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
      ['projects-heading', renderProjectsHeadingCard(mode, palette)],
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
