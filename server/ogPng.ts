import { ASCENT, GLYPHS, MARK, UPEM } from './geistGlyphs';

/** Share image. 1200×630, the card title and its cited figure, in the app's type. */

const WIDTH = 1200;
const HEIGHT = 630;

const BG = [12, 12, 13] as const;
const BLUE = [101, 167, 250] as const;
const AMBER = [250, 196, 99] as const;
const MAGENTA = [205, 143, 249] as const;

interface Glyph {
  advance: number;
  contours: number[][];
}

let decoded: Map<number, Glyph> | undefined;

function library(): Map<number, Glyph> {
  if (decoded) return decoded;
  const bytes = Uint8Array.from(atob(GLYPHS.replace(/\s+/g, '')), (ch) => ch.charCodeAt(0));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const map = new Map<number, Glyph>();
  let at = 0;
  while (at + 6 <= bytes.length) {
    const cp = view.getUint16(at, true);
    const advance = view.getInt16(at + 2, true);
    const count = view.getInt16(at + 4, true);
    at += 6;
    const contours: number[][] = [];
    for (let i = 0; i < count; i++) {
      const points = view.getUint16(at, true);
      at += 2;
      const contour: number[] = [];
      for (let p = 0; p < points; p++) {
        contour.push(view.getInt16(at, true), view.getInt16(at + 2, true));
        at += 4;
      }
      if (contour.length >= 4) contours.push(contour);
    }
    map.set(cp, { advance, contours });
  }
  decoded = map;
  return map;
}

function crc32(bytes: Uint8Array): number {
  let c = ~0;
  for (const b of bytes) {
    c ^= b;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set([type.charCodeAt(0), type.charCodeAt(1), type.charCodeAt(2), type.charCodeAt(3)], 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function plain(text: string): string {
  return text.replace(/\*\*/g, '').replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
}

function textWidth(text: string, size: number): number {
  const map = library();
  const scale = size / UPEM;
  let width = 0;
  for (const ch of text) {
    const glyph = map.get(ch.codePointAt(0) ?? 32);
    width += (glyph?.advance ?? UPEM * 0.33) * scale;
  }
  return width;
}

function wrap(text: string, size: number, max: number, lines: number): string[] {
  const words = text.split(' ').filter(Boolean);
  const out: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size) > max) {
      out.push(line);
      line = word;
      if (out.length === lines) break;
    } else line = next;
  }
  if (line && out.length < lines) out.push(line);
  if (out.length === lines && words.length) {
    const used = out.join(' ').split(' ').length;
    if (used < words.length) {
      let last = out[lines - 1] ?? '';
      while (last && textWidth(`${last}…`, size) > max) last = last.slice(0, -1);
      out[lines - 1] = `${last.replace(/\s+$/, '')}…`;
    }
  }
  return out;
}

function fitSize(text: string, size: number, max: number, floor: number): number {
  let next = size;
  while (next > floor && textWidth(text, next) > max) next -= 4;
  return next;
}

/** Coverage for one glyph's contours. Holes stay open because the winding cancels. */
function fill(mask: Uint8Array, width: number, height: number, contours: number[][]): void {
  const edges: { y0: number; y1: number; x0: number; dx: number; dir: number }[] = [];
  for (const contour of contours) {
    const n = contour.length / 2;
    if (n < 2) continue;
    const closed = contour[0] === contour[(n - 1) * 2] && contour[1] === contour[(n - 1) * 2 + 1];
    const count = closed ? n - 1 : n;
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % n;
      const x0 = contour[i * 2]!;
      const y0 = contour[i * 2 + 1]!;
      const x1 = contour[j * 2]!;
      const y1 = contour[j * 2 + 1]!;
      if (y0 === y1) continue;
      edges.push({ y0, y1, x0, dx: (x1 - x0) / (y1 - y0), dir: y1 > y0 ? 1 : -1 });
    }
  }
  if (!edges.length) return;
  let minY = height;
  let maxY = 0;
  for (const edge of edges) {
    minY = Math.min(minY, edge.y0, edge.y1);
    maxY = Math.max(maxY, edge.y0, edge.y1);
  }
  const y0 = Math.max(0, Math.floor(minY));
  const y1 = Math.min(height - 1, Math.ceil(maxY));
  const hits: { x: number; dir: number }[] = [];
  for (let y = y0; y <= y1; y++) {
    const scan = y + 0.5;
    hits.length = 0;
    for (const edge of edges) {
      const lo = edge.y0 < edge.y1 ? edge.y0 : edge.y1;
      const hi = edge.y0 < edge.y1 ? edge.y1 : edge.y0;
      if (scan < lo || scan >= hi) continue;
      hits.push({ x: edge.x0 + (scan - edge.y0) * edge.dx, dir: edge.dir });
    }
    if (!hits.length) continue;
    hits.sort((a, b) => a.x - b.x);
    let wind = 0;
    let start = 0;
    for (const hit of hits) {
      const next = wind + hit.dir;
      if (wind === 0 && next !== 0) start = hit.x;
      else if (wind !== 0 && next === 0) paintSpan(mask, width, height, y, start, hit.x);
      wind = next;
    }
  }
}

function paintSpan(mask: Uint8Array, width: number, height: number, y: number, x0: number, x1: number): void {
  if (y < 0 || y >= height || x1 <= x0) return;
  const a = Math.max(0, x0);
  const b = Math.min(width, x1);
  if (b <= a) return;
  const row = y * width;
  const add = (x: number, frac: number) => {
    if (x < 0 || x >= width || frac <= 0) return;
    const i = row + x;
    mask[i] = Math.min(255, (mask[i] ?? 0) + Math.round(Math.min(1, frac) * 255));
  };
  const i0 = Math.floor(a);
  const i1 = Math.floor(b);
  if (i0 === i1) {
    add(i0, b - a);
    return;
  }
  add(i0, 1 - (a - i0));
  for (let x = i0 + 1; x < i1; x++) add(x, 1);
  if (i1 < width) add(i1, b - i1);
}

function drawGlyphs(mask: Uint8Array, text: string, x: number, baseline: number, size: number): void {
  const map = library();
  const scale = size / UPEM;
  let pen = x;
  for (const ch of text) {
    const glyph = map.get(ch.codePointAt(0) ?? 32);
    const advance = glyph?.advance ?? UPEM * 0.33;
    if (glyph && ch !== ' ') {
      const contours = glyph.contours.map((contour) => {
        const out: number[] = [];
        for (let i = 0; i < contour.length; i += 2) out.push(pen + contour[i]! * scale, baseline - contour[i + 1]! * scale);
        return out;
      });
      fill(mask, WIDTH, HEIGHT, contours);
    }
    pen += advance * scale;
  }
}

function drawMark(mask: Uint8Array, x: number, y: number, size: number): void {
  const scale = size / 32;
  const contours = MARK.map((contour) => {
    const out: number[] = [];
    for (let i = 0; i < contour.length; i += 2) out.push(x + contour[i]! * scale, y + contour[i + 1]! * scale);
    return out;
  });
  fill(mask, WIDTH, HEIGHT, contours);
}

function wash(x: number, y: number): [number, number, number] {
  let r: number = BG[0];
  let g: number = BG[1];
  let b: number = BG[2];
  const spots = [
    { cx: 40, cy: 180, rad: 820, color: BLUE, peak: 0.62 },
    { cx: 1180, cy: 20, rad: 740, color: AMBER, peak: 0.4 },
    { cx: 1120, cy: 680, rad: 820, color: MAGENTA, peak: 0.55 },
  ];
  for (const spot of spots) {
    const d = Math.hypot(x - spot.cx, y - spot.cy) / spot.rad;
    if (d >= 1) continue;
    const t = (1 - d * d) ** 2 * spot.peak;
    r += (spot.color[0] - r) * t;
    g += (spot.color[1] - g) * t;
    b += (spot.color[2] - b) * t;
  }
  return [r, g, b];
}

/** RGB bytes, row-major, no padding. The title is the card's title. `figure` is a cited figure from that same card. */
export function shareCardRgb(title: string, figure?: string): Uint8Array {
  const rgb = new Uint8Array(WIDTH * HEIGHT * 3);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const [r, g, b] = wash(x, y);
      const i = (y * WIDTH + x) * 3;
      rgb[i] = r;
      rgb[i + 1] = g;
      rgb[i + 2] = b;
    }
  }
  const mask = new Uint8Array(WIDTH * HEIGHT);
  const pad = 80;
  const mark = 58;
  drawMark(mask, pad, 64, mark);
  const word = 'zo';
  const wordSize = 48;
  const wordBaseline = 64 + mark * 0.78;
  drawGlyphs(mask, word, pad + mark + 18, wordBaseline, wordSize);

  const max = WIDTH - pad * 2;
  const heading = plain(title).slice(0, 140) || 'zo';
  const lead = figure ? plain(figure).slice(0, 48) : '';
  let cursor = lead ? 250 : 280;
  if (lead) {
    const size = fitSize(lead, 128, max, 56);
    drawGlyphs(mask, lead, pad, cursor + size * (ASCENT / UPEM) * 0.82, size);
    cursor += size + 36;
  }
  const titleSize = fitSize(heading, lead ? 42 : 68, max, 28);
  for (const line of wrap(heading, titleSize, max, lead ? 2 : 3)) {
    drawGlyphs(mask, line, pad, cursor + titleSize * (ASCENT / UPEM) * 0.8, titleSize);
    cursor += titleSize * 1.2;
  }

  for (let p = 0; p < mask.length; p++) {
    const cover = mask[p] ?? 0;
    if (!cover) continue;
    const a = cover / 255;
    const i = p * 3;
    rgb[i] = (rgb[i] ?? 0) + (255 - (rgb[i] ?? 0)) * a;
    rgb[i + 1] = (rgb[i + 1] ?? 0) + (255 - (rgb[i + 1] ?? 0)) * a;
    rgb[i + 2] = (rgb[i + 2] ?? 0) + (255 - (rgb[i + 2] ?? 0)) * a;
  }
  return rgb;
}

async function encodePng(rgb: Uint8Array): Promise<Uint8Array> {
  const raw = new Uint8Array(HEIGHT * (1 + WIDTH * 3));
  for (let y = 0; y < HEIGHT; y++) {
    const row = y * (1 + WIDTH * 3);
    raw[row] = 0;
    raw.set(rgb.subarray(y * WIDTH * 3, (y + 1) * WIDTH * 3), row + 1);
  }
  const deflated = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, WIDTH);
  view.setUint32(4, HEIGHT);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, chunk('IHDR', ihdr), chunk('IDAT', deflated), chunk('IEND', new Uint8Array())];
  const size = parts.reduce((n, part) => n + part.length, 0);
  const png = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    png.set(part, at);
    at += part.length;
  }
  return png;
}

/** PNG of one shared card. `figure` is omitted when that card has no cited figure. */
export async function cardPng(title: string, figure?: string): Promise<Uint8Array> {
  return encodePng(shareCardRgb(title, figure));
}
