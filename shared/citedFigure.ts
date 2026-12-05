import type { AnswerCard, CardNode } from './card';
import { formatMoney } from './pricing';
import { priceText } from './ticker';

/**
 * A quantity already written on a card: money, a percent, a unit, a range, or a
 * large number. A bare small integer ("iPhone 17") is a name, not a figure.
 */
const QUANTITY = /(?:\d[\d,]*(?:\.\d+)?\s?[–—-]\s?\d[\d,]*(?:\.\d+)?(?:\s?%|\s?°[CF]?)?)|(?:[Uu]p to\s+)?(?:[$€£¥]\s?\d[\d,]*(?:\.\d+)?(?:\s?\/\s?(?:mo|month|yr|year|user|seat))?)|(?:[Uu]p to\s+)?(?:\d[\d,]*(?:\.\d+)?\s?%)|(?:[Uu]p to\s+)?(?:\d[\d,]*(?:\.\d+)?\s?°[CF]?)|(?:[Uu]p to\s+)?(?:\d[\d,]*(?:\.\d+)?\s(?:hours?|hrs?|minutes?|mins?|seconds?|secs?|days?|weeks?|months?|years?|miles?|km|mi|ft|kg|lb|mph|bpm|meters?|m|per month|per year|a month|a year)\b)|(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?)|(?:\d+\.\d+)/gi;

const PURE = /^[$€£¥]?\s?\d[\d,]*(?:\.\d+)?%?$/;

function tidy(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

/** The quantity in `text`, preferring the one a citation mark is attached to. */
export function quantityIn(text: string): string | undefined {
  const clean = text.replace(/\*\*/g, '');
  if (/\[\d+\]/.test(clean)) {
    const clause = clean.split(/\[\d+\]/)[0] ?? '';
    const inClause = [...clause.matchAll(QUANTITY)];
    if (inClause.length) return tidy(inClause[inClause.length - 1]![0]);
  }
  const found = [...clean.replace(/\[\d+\]/g, ' ').matchAll(QUANTITY)];
  return found.length ? tidy(found[0]![0]) : undefined;
}

function fromValue(value: string | undefined, unit?: string): string | undefined {
  if (!value) return undefined;
  const v = value.replace(/\s*\[\d+\]/g, '').replace(/\*\*/g, '').trim();
  if (PURE.test(v)) {
    const u = unit?.replace(/\s*\[\d+\]/g, '').replace(/\*\*/g, '').trim();
    if (u && u.length <= 24 && !/[.!?]/.test(u)) return tidy(`${v} ${u}`);
    return v;
  }
  return quantityIn(v);
}

function cites(card: AnswerCard): boolean {
  let found = false;
  const walk = (value: unknown): void => {
    if (found) return;
    if (typeof value === 'string') {
      if (/\[\d+\]/.test(value)) found = true;
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (!value || typeof value !== 'object') return;
    const row = value as Record<string, unknown>;
    if (row.type === 'citations' && Array.isArray(row.refs) && row.refs.some((n) => typeof n === 'number' && n >= 1)) found = true;
    if (typeof row.source === 'number' && row.source >= 1) found = true;
    if (typeof row.sourceUrl === 'string' && row.sourceUrl.startsWith('http')) found = true;
    for (const child of Object.values(row)) walk(child);
  };
  walk(card.body);
  return found;
}

function money(amount: number, currency: string): string {
  if (!currency || currency === 'USD' || currency === '$') return `$${priceText(amount)}`;
  return `${priceText(amount)} ${currency}`;
}

/**
 * The lead cited figure already on this card, written the way the card writes it.
 * Nothing is filled in when the card cites no source, and a name that merely
 * contains a digit is not a figure.
 */
export function citedFigure(card: AnswerCard): string | undefined {
  if (!cites(card)) return undefined;
  let best: { rank: number; text: string } | undefined;
  const keep = (rank: number, text: string | undefined) => {
    const next = text ? tidy(text) : '';
    if (!next) return;
    if (!best || rank < best.rank) best = { rank, text: next };
  };
  const walk = (node: CardNode): void => {
    switch (node.type) {
      case 'stack':
      case 'grid':
      case 'section':
      case 'scroller':
        node.children.forEach(walk);
        break;
      case 'tabs':
        node.tabs.forEach((tab) => tab.children.forEach(walk));
        break;
      case 'hero':
        keep(0, fromValue(node.value, node.unit) ?? quantityIn(`${node.caption ?? ''} ${node.label ?? ''}`));
        break;
      case 'stat':
        keep(1, fromValue(node.value, node.unit) ?? quantityIn(node.delta ?? ''));
        break;
      case 'tile':
        keep(2, fromValue(node.value) ?? quantityIn(node.sub ?? ''));
        break;
      case 'ticker':
        if (Number.isFinite(node.series.price)) keep(3, money(node.series.price, node.currency));
        break;
      case 'pricing':
        for (const plan of node.plans) {
          const price = plan.prices.find((item) => item.amount != null);
          if (price?.amount != null) {
            keep(4, formatMoney(price.amount, price.currency));
            break;
          }
        }
        break;
      case 'text':
        keep(5, quantityIn(node.text));
        break;
      case 'heading':
        keep(5, quantityIn(node.text));
        break;
      case 'callout':
        keep(5, quantityIn(`${node.title ?? ''} ${node.text}`));
        break;
      case 'quote':
        keep(5, quantityIn(node.text));
        break;
      case 'keyvalue':
        for (const item of node.items) keep(6, fromValue(item.value) ?? quantityIn(item.value));
        break;
      case 'list':
        for (const item of node.items) keep(6, fromValue(item.meta) ?? quantityIn(`${item.text} ${item.meta ?? ''}`));
        break;
      case 'table':
        for (const row of node.rows) for (const cell of row) keep(6, quantityIn(cell));
        break;
      case 'timeline':
        for (const item of node.items) keep(6, quantityIn(`${item.when} ${item.title} ${item.text ?? ''}`));
        break;
      case 'profile':
        for (const fact of node.facts ?? []) keep(6, fromValue(fact.value) ?? quantityIn(fact.value));
        break;
      case 'progress':
        if (node.value > 0) keep(7, `${Math.round(node.value)}%`);
        break;
      case 'rating':
        keep(7, String(node.value));
        break;
      case 'divider':
      case 'links':
      case 'video':
      case 'chart':
      case 'steps':
      case 'diagram':
      case 'proscons':
      case 'badges':
      case 'draft':
      case 'code':
      case 'image':
      case 'gallery':
      case 'actions':
      case 'choices':
      case 'slider':
      case 'scaler':
      case 'accordion':
      case 'reveal':
      case 'citations':
      case 'slot':
        break;
      default: {
        const unreachable: never = node;
        return unreachable;
      }
    }
  };
  for (const node of card.body) walk(node);
  return best?.text;
}
