import type { AnswerCard, CardNode } from './card';
import type { SearchResult } from './types';

/** Frozen asks. The four live bugs are in this list. A card ships only when each ask scores at least 6 of 8 and none are cited by nothing. */
export const ACCURACY_SET = [
  { id: 'nvda-range', query: 'NVDA 52-week low', kind: 'finance' },
  { id: 'aapl-price', query: 'AAPL stock price', kind: 'finance' },
  { id: 'jordan', query: 'Who is Michael Jordan?', kind: 'person' },
  { id: 'curie', query: 'Who is Marie Curie?', kind: 'person' },
  { id: 'prime', query: 'Amazon Prime monthly price', kind: 'image' },
  { id: 'iphone', query: 'iPhone 17 price', kind: 'image' },
  { id: 'paris', query: 'What is the capital of France?', kind: 'citation' },
  { id: 'everest', query: 'How tall is Mount Everest?', kind: 'citation' },
] as const;

export type AccuracyId = (typeof ACCURACY_SET)[number]['id'];

export interface AccuracyClaim {
  id: string;
  ok: boolean;
}

export interface AccuracyScore {
  id: string;
  query: string;
  correct: number;
  total: 8;
  citedZero: boolean;
  pass: boolean;
  claims: AccuracyClaim[];
}

const NOT_PLACE = /\b(?:association|league|conference|basketball|football|baseball|hockey|soccer|nba|nfl)\b/i;

function walk(nodes: readonly CardNode[], visit: (node: CardNode) => void) {
  for (const node of nodes) {
    visit(node);
    if ('children' in node && Array.isArray(node.children)) walk(node.children, visit);
    if (node.type === 'tabs') node.tabs.forEach((tab) => walk(tab.children, visit));
  }
}

/** Source numbers a card refers to, the same signals the sources rail counts. */
export function citedNumbers(card: AnswerCard): number[] {
  const refs = new Set<number>();
  const scan = (value: unknown, key?: string) => {
    if (typeof value === 'string') {
      for (const match of value.matchAll(/\[(\d+)\]/g)) refs.add(Number(match[1]));
    } else if (Array.isArray(value)) value.forEach((item) => scan(item));
    else if (value && typeof value === 'object') {
      const record = value as Record<string, unknown>;
      if (record.type === 'citations' && Array.isArray(record.refs)) {
        for (const ref of record.refs) if (typeof ref === 'number') refs.add(ref);
        return;
      }
      for (const [childKey, child] of Object.entries(record)) {
        if (childKey === 'source' && typeof child === 'number' && child >= 1) refs.add(child);
        scan(child, childKey);
      }
    }
  };
  scan(card.body);
  return [...refs].filter((n) => n >= 1).sort((a, b) => a - b);
}

function citedCount(card: AnswerCard, results: readonly SearchResult[]): number {
  const urls = new Set<string>();
  for (const n of citedNumbers(card)) {
    const row = results[n - 1];
    if (row?.url) urls.add(row.url);
  }
  return urls.size;
}

function textOf(card: AnswerCard): string {
  return `${card.title ?? ''} ${card.subtitle ?? ''} ${JSON.stringify(card.body)}`;
}

function money(text: string): number | undefined {
  const match = text.replace(/,/g, '').match(/\$?\s?(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : undefined;
}

function rangePair(text: string): { low: number; high: number } | undefined {
  const match = text.match(/52-week range[^0-9]{0,12}(\d[\d,]*(?:\.\d+)?)\s*[–-]\s*(\d[\d,]*(?:\.\d+)?)/i);
  if (!match) return undefined;
  return { low: Number(match[1]!.replace(/,/g, '')), high: Number(match[2]!.replace(/,/g, '')) };
}

function livePrice(card: AnswerCard): number | undefined {
  let price: number | undefined;
  walk(card.body, (node) => {
    if (node.type === 'ticker' && Number.isFinite(node.series.price)) price = node.series.price;
  });
  return price;
}

function badPlace(card: AnswerCard): boolean {
  return /\bBased in\s+([^·|•\n]+)/i.test(textOf(card)) && [...textOf(card).matchAll(/\bBased in\s+([^·|•\n]+)/gi)].some((match) => NOT_PLACE.test(match[1] ?? ''));
}

function imageMismatch(card: AnswerCard, results: readonly { title?: string; url?: string }[]): boolean {
  let bad = false;
  walk(card.body, (node) => {
    if (node.type !== 'tile' && node.type !== 'profile') return;
    const label = node.type === 'tile' ? node.label : node.name;
    const query = node.imageQuery ?? '';
    if (!query || !label) return;
    const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !/^(monthly|annual|yearly)$/.test(w));
    const left = words(label);
    const right = words(query);
    if (left.length && right.length && !left.some((w) => right.includes(w))) bad = true;
  });
  const blob = `${textOf(card)} ${results.map((row) => row.title ?? '').join(' ')}`;
  if (/Education monthly/i.test(textOf(card)) && /wikipedia/i.test(blob) && /amazon/i.test(blob)) bad = true;
  return bad;
}

function claim(id: string, ok: boolean): AccuracyClaim {
  return { id, ok };
}

/** Eight checks for one card. A pass is at least 6, and the card must not be cited by nothing. */
function sourceHas(results: readonly SearchResult[], n: number): boolean {
  const printed = n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const plain = String(n);
  return results.some((row) => {
    const text = `${row.snippet ?? ''} ${row.content ?? ''}`.replace(/,/g, '');
    return text.includes(printed.replace(/,/g, '')) || text.includes(plain);
  });
}

export function scoreCard(id: AccuracyId, query: string, card: AnswerCard, results: readonly SearchResult[] = []): AccuracyScore {
  const text = textOf(card);
  const cited = citedCount(card, results);
  const citedZero = results.length > 0 && cited === 0;
  const range = rangePair(text);
  const price = livePrice(card) ?? money(text);
  const hasBody = card.body.some((node) => node.type !== 'citations') || /\bwhich one\b/i.test(text);
  const claims: AccuracyClaim[] = [
    claim('answered', hasBody || card.body.length > 0),
    claim('cited', !citedZero),
    claim('place', !badPlace(card)),
    claim('image', !imageMismatch(card, results)),
    claim('no-education-monthly', !/Education monthly/i.test(text) || results.some((row) => `${row.title} ${row.snippet ?? ''}`.toLowerCase().includes('education monthly'))),
    claim('range-order', !range || (range.low <= range.high && (price === undefined || (range.low <= price && price <= range.high)))),
    claim('range-fresh', !range || (sourceHas(results, range.low) && sourceHas(results, range.high))),
    claim('specific', specificClaim(id, text)),
  ];
  const correct = claims.filter((item) => item.ok).length;
  return { id, query, correct, total: 8, citedZero, pass: correct >= 6 && !citedZero, claims };
}

function specificClaim(id: AccuracyId, text: string): boolean {
  switch (id) {
    case 'nvda-range':
      return /52-week/i.test(text) && /nvda|nvidia/i.test(text);
    case 'aapl-price':
      return /aapl|apple/i.test(text) && /\$\s?\d/.test(text);
    case 'jordan':
      return /jordan/i.test(text) && !/Based in National Basketball/i.test(text);
    case 'curie':
      return /curie/i.test(text);
    case 'prime':
      return /prime/i.test(text) && /\$\s?\d/.test(text);
    case 'iphone':
      return /iphone/i.test(text);
    case 'paris':
      return /paris/i.test(text);
    case 'everest':
      return /8,?8\d\d|29,?0\d\d|everest/i.test(text);
    default: {
      const unreachable: never = id;
      return unreachable;
    }
  }
}
