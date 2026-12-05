import type { CardNode } from '../shared/card';
import { GAP_MARK } from '../shared/gap';
import { playbackHours } from './compareAnswer';

const LIFE = /\bbattery[\s-]+life\b|\bendurance\b|\bruntime\b|\bplayback\b/i;
const BLANK = /^[\s—–\-−~]*$/;
const NOT_STATED = /\bnot stated\b/i;
const CITE = /\[\d+\]/;
const MEASURE = /\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:\s*[x×]\s*\d{1,3}(?:,\d{3})*(?:\.\d+)?)*(?:\s*[-–]?\s*(?:inch(?:es)?|in\b|["″]|mm|cm|kg|oz|mah|nits?|atm|px|hours?|days?|shots?|frames?|grams?|g\b)(?![a-z]))/i;
const MONEY = /[$€£¥]\s?\d{1,3}(?:,\d{3})*(?:\.\d{2})?/;

type Step = { kind: 'child'; at: number } | { kind: 'cell'; row: number; column: number };

export interface PieceGap {
  index: number;
  path: Step[];
  label: string;
  side?: string;
  /** The cell text before the placeholder. Empty when the piece had no data. */
  previous: string;
  missing: boolean;
  whole: boolean;
}

export interface GapRow {
  title?: string;
  snippet?: string;
  content?: string;
  url?: string;
}

export function isLifeLabel(label: string): boolean {
  return LIFE.test(label);
}

function onMakerHost(url: string, host: string): boolean {
  try {
    const domain = new URL(url).hostname.replace(/^www\./, '');
    return domain === host || domain.endsWith(`.${host}`);
  } catch {
    return false;
  }
}

/**
 * Video-playback hours stated on the maker's own page, cited in this list.
 * Undefined when that page is absent or does not state the figure. Nothing is guessed.
 */
/** The maker page that still needs reading: it names this side and does not already state the playback hours. */
export function makerPageToRead(side: string, host: string, rows: readonly GapRow[]): GapRow | undefined {
  if (!side || !host) return undefined;
  return rows.find((row) => {
    if (!row.url || !onMakerHost(row.url, host)) return false;
    const head = `${row.title ?? ''} ${row.snippet ?? ''}`;
    if (/\b(?:vs\.?|versus)\b/i.test(head)) return false;
    if (!mentionsName(side, head) && !mentionsName(side, row.content ?? '')) return false;
    return !playbackHours(blobOf(row));
  });
}

export function makerPlaybackCite(side: string, host: string, rows: readonly GapRow[]): string | undefined {
  if (!side || !host) return undefined;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    if (!row.url || !onMakerHost(row.url, host)) continue;
    const head = `${row.title ?? ''} ${row.snippet ?? ''}`;
    if (/\b(?:vs\.?|versus)\b/i.test(head)) continue;
    if (!mentionsName(side, head) && !mentionsName(side, row.content ?? '')) continue;
    const phrase = playbackHours(blobOf(row));
    if (phrase) return `${phrase} [${i + 1}]`;
  }
  return undefined;
}

function measureNumbers(text: string): string[] {
  const bare = text.replace(/\s*\[(?:\d+\s*,\s*)*\d+\]/g, ' ');
  return [...bare.matchAll(/\d+(?:\.\d+)?/g)].map((match) => match[0]);
}

function keysOf(label: string): string[] {
  return label.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 4).map((word) => word.slice(0, 5));
}

function mentionsName(name: string, text: string): boolean {
  const tokens = name.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 4);
  if (!tokens.length) return text.toLowerCase().includes(name.toLowerCase());
  const lead = tokens.reduce((best, word) => (word.length > best.length ? word : best));
  return new RegExp(`\\b${lead}\\b`, 'i').test(text);
}

function mentionsLabel(label: string, clause: string): boolean {
  const keys = keysOf(label);
  if (!keys.length) return false;
  const words = clause.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return keys.some((key) => words.some((word) => word.startsWith(key)));
}

/** A number and unit in the same clause as this row. A price row only takes a price. */
export function phraseForLabel(blob: string, label: string): string | undefined {
  if (/\bbattery[\s-]+life\b|\bendurance\b|\bruntime\b|\bplayback\b/i.test(label)) {
    const hours = playbackHours(blob);
    if (hours) return hours;
  }
  const price = keysOf(label).some((key) => key.startsWith('pric') || key.startsWith('cost'));
  // "Income limits", "Phase-out", "Fee": a dollar figure is the measurement, and a range keeps both ends.
  const dollars = !price && keysOf(label).some((key) => ['incom', 'limit', 'thres', 'phase', 'salar', 'wage'].includes(key) || key === 'fees');
  const range = new RegExp(`${MONEY.source}(?:\\s*(?:-|–|to)\\s*${MONEY.source})?`);
  for (const sentence of blob.split(/(?<=[.!?])\s+/)) {
    // "$153,000" is one number: a comma between digits does not end a clause.
    for (const clause of sentence.split(/\s*(?:,(?!\d{3})|;|\band\b|\bwith\b)\s*/i)) {
      if (!mentionsLabel(label, clause)) continue;
      const money = clause.match(MONEY);
      if (price) {
        if (money) return money[0].replace(/\s/g, '');
        continue;
      }
      if (dollars && money) return clause.match(range)![0].replace(/\s+/g, ' ').trim();
      if (money && !measureNumbers(clause.replace(MONEY, ' ')).length) continue;
      const match = clause.match(MEASURE);
      if (match) return match[0].replace(/\s+/g, ' ').trim();
    }
  }
  return undefined;
}

function blobOf(row: GapRow): string {
  return `${row.title ?? ''}. ${row.snippet ?? ''} ${row.content ?? ''}`;
}

/**
 * A citation for this gap from the new rows, numbered from 1 inside that list.
 * A measured spec already written stays that spec. Undefined when the rows do not state it.
 */
export function citeForGap(gap: PieceGap, rows: readonly GapRow[]): string | undefined {
  const prior = measureNumbers(gap.previous);
  if (prior.length) {
    const hit = rows.findIndex((row) => prior.every((num) => blobOf(row).includes(num)));
    if (hit < 0) return undefined;
    return CITE.test(gap.previous) ? gap.previous : `${gap.previous} [${hit + 1}]`;
  }
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const where = `${row.title ?? ''} ${row.snippet ?? ''}`;
    if (gap.side && !mentionsName(gap.side, where)) continue;
    const phrase = phraseForLabel(blobOf(row), gap.label);
    if (phrase && aboutSide(gap.side, row, phrase)) return `${phrase} [${i + 1}]`;
  }
  return undefined;
}

/** A number from the other side of a versus page is not this side's figure. A page about this side alone still counts. */
function aboutSide(side: string | undefined, row: GapRow, phrase: string): boolean {
  if (!side) return true;
  const sentences = blobOf(row).split(/(?<=[.!?])\s+/);
  if (sentences.some((sentence) => sentence.includes(phrase) && mentionsName(side, sentence))) return true;
  const title = row.title ?? '';
  if (/\b(?:vs\.?|versus)\b/i.test(`${title} ${row.snippet ?? ''}`)) return false;
  return mentionsName(side, title);
}

/** The words to search: the question, the side, and the missing label. */
export function gapSearchQuery(question: string, gaps: readonly PieceGap[]): string {
  const parts = [question.trim()];
  const seen = new Set(question.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  for (const gap of gaps) {
    for (const word of [gap.side, gap.label]) {
      const text = word?.replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const token = text.toLowerCase();
      if (seen.has(token) || question.toLowerCase().includes(token)) continue;
      seen.add(token);
      parts.push(text);
    }
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function sideName(columns: readonly string[], rows: readonly string[][], column: number): string {
  const width = Math.max(columns.length, ...rows.map((row) => row.length), 0);
  const shown = [...Array(Math.max(0, width - columns.length)).fill(''), ...columns];
  return (shown[column] ?? '').trim();
}

function collect(node: CardNode, index: number, path: Step[], out: PieceGap[]) {
  if (node.type === 'tile') {
    const value = (node.value ?? '').trim();
    const cited = CITE.test(`${value} ${node.sub ?? ''}`) || node.source != null;
    const priced = MONEY.test(value);
    const pictured = !!(node.imageSrc || node.imageRef != null);
    if (!value && !pictured) out.push({ index, path, label: node.label, side: node.label, previous: '', missing: true, whole: true });
    else if (value && !cited && !priced && !pictured) out.push({ index, path, label: node.label, side: node.label, previous: value, missing: false, whole: true });
    return;
  }
  if (node.type === 'table') {
    node.rows.forEach((row, rowIndex) => {
      const factor = (row[0] ?? '').trim();
      if (!factor) return;
      row.forEach((cell, column) => {
        if (column === 0) return;
        const text = cell.trim();
        const side = sideName(node.columns, node.rows, column);
        const bare = text.replace(/\s*\[(?:\d+\s*,\s*)*\d+\]/g, ' ');
        const rowHasHours = row.slice(1).some((other) => /\d+(?:\.\d+)?\s*hours?\b/i.test(other.replace(/\s*\[(?:\d+\s*,\s*)*\d+\]/g, ' ')));
        // A life row with no hours on either side is empty even when a slogan is cited. The hours come from the maker's page, or the slogan stays.
        if (LIFE.test(factor) && !/\d+(?:\.\d+)?\s*hours?\b/i.test(bare) && !rowHasHours) {
          out.push({
            index,
            path: [...path, { kind: 'cell', row: rowIndex, column }],
            label: factor,
            side,
            previous: text,
            missing: true,
            whole: false,
          });
          return;
        }
        if (MONEY.test(text) || measureNumbers(text).length > 0) return;
        // "Battery | Up to 8 hours [6] | Premium noise cancelling [12]": a measured row where this side's cell holds
        // words and no measurement is a missing figure, cited or not.
        const unmeasured = row.slice(1).some((other, at) => at + 1 !== column && MEASURE.test(other));
        if (CITE.test(text) && !unmeasured) return;
        const missing = !text || BLANK.test(text) || NOT_STATED.test(text) || unmeasured;
        out.push({
          index,
          path: [...path, { kind: 'cell', row: rowIndex, column }],
          label: factor,
          side,
          previous: missing ? (unmeasured && !NOT_STATED.test(text) && !BLANK.test(text) ? 'Not stated' : '') : text,
          missing,
          whole: false,
        });
      });
    });
    return;
  }
  if ('children' in node && Array.isArray(node.children)) {
    node.children.forEach((child, at) => collect(child, index, [...path, { kind: 'child', at }], out));
  }
}

/** Missing pieces, blanks first. At most two, so one search does not rewrite the card. */
export function cardGaps(nodes: Iterable<[number, CardNode]>): PieceGap[] {
  const out: PieceGap[] = [];
  for (const [index, node] of nodes) {
    if (node.type === 'actions' || node.type === 'citations' || node.type === 'ticker') continue;
    collect(node, index, [], out);
  }
  out.sort((a, b) => Number(isLifeLabel(b.label)) - Number(isLifeLabel(a.label)) || Number(b.missing) - Number(a.missing));
  return out.slice(0, 2);
}

function writeCell(node: CardNode, path: readonly Step[], value: string): CardNode {
  if (!path.length) return node;
  const [head, ...rest] = path;
  if (!head) return node;
  if (head.kind === 'child' && 'children' in node && Array.isArray(node.children)) {
    const children = node.children.map((child, at) => (at === head.at ? writeCell(child, rest, value) : child));
    return { ...node, children } as CardNode;
  }
  if (head.kind === 'cell' && node.type === 'table' && !rest.length) {
    const rows = node.rows.map((row, rowIndex) => (
      rowIndex === head.row ? row.map((cell, column) => (column === head.column ? value : cell)) : row
    ));
    return { ...node, rows };
  }
  return node;
}

function nodeAt(node: CardNode, path: readonly Step[]): CardNode | undefined {
  let current: CardNode | undefined = node;
  for (const step of path) {
    if (!current || step.kind !== 'child' || !('children' in current) || !current.children) return undefined;
    current = current.children[step.at];
  }
  return current;
}

function writeNode(node: CardNode, path: readonly Step[], next: CardNode): CardNode {
  if (!path.length) return next;
  const [head, ...rest] = path;
  if (!head || head.kind !== 'child' || !('children' in node) || !Array.isArray(node.children)) return node;
  const children = node.children.map((child, at) => (at === head.at ? writeNode(child, rest, next) : child));
  return { ...node, children } as CardNode;
}

/** A placeholder for this piece only. Cited siblings stay. */
export function markGap(node: CardNode, gap: PieceGap): CardNode {
  if (!gap.whole) return writeCell(node, gap.path, GAP_MARK);
  const target = nodeAt(node, gap.path);
  const shape = target?.type === 'tile' ? 'tile' : 'line';
  return writeNode(node, gap.path, { type: 'slot', hint: gap.label, shape });
}

function replacesMeasure(previous: string, next: string): boolean {
  const prior = measureNumbers(previous);
  if (!prior.length) return false;
  const found = measureNumbers(next);
  return !prior.every((num) => found.includes(num));
}

/** Put the found text in, or put the previous text back. A measured spec is not swapped for a slogan. */
export function settleGap(node: CardNode, gap: PieceGap, found: string | undefined): CardNode {
  const text = found && !replacesMeasure(gap.previous, found) ? found : gap.previous;
  if (!gap.whole) return writeCell(node, gap.path, text);
  const target = nodeAt(node, gap.path);
  if (!target) return node;
  if (target.type === 'tile') return writeNode(node, gap.path, text ? { ...target, value: text } : target);
  if (target.type === 'text' || target.type === 'callout' || target.type === 'heading') {
    return writeNode(node, gap.path, text ? { ...target, text } : target);
  }
  return node;
}
