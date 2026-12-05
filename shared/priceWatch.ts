/**
 * One price a person can watch. A live quote uses its symbol. Anything else uses the
 * cited amount on the card. No product, ticker, or price is special-cased.
 */

import type { AnswerCard, CardNode } from './card';
import { citedFigure } from './citedFigure';
import { formatMoney } from './pricing';
import { TICKER_SYMBOL } from './ticker';
import { findTicker } from './tickerNotes';

export type WatchTarget = {
  key: string;
  label: string;
  price: number;
  currency: string;
  /** Set when the price is a live quote. The key is this symbol. */
  quote?: string;
};

const SIGNS: Record<string, string> = { '$': 'USD', '€': 'EUR', '£': 'GBP', '¥': 'JPY' };
const GENERIC = /^(price|prices|cost|costs|fee|fees|msrp|total|monthly|annual|yearly|per month|per year|amount|plan|usd|eur|gbp)$/i;
const MONEY = /(?:[$€£¥]\s?(\d[\d,]*(?:\.\d+)?))|(?:(\d[\d,]*(?:\.\d+)?)\s?(USD|EUR|GBP|JPY|CAD|AUD|CHF|CNY|INR)\b)/i;

/** How long after an alert before the same watch can send again. */
export const WATCH_AGAIN_MS = 20 * 60 * 60 * 1000;

export function normalizeWatchLabel(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 80);
}

export function subjectKey(label: string, currency: string, quote?: string): string | undefined {
  if (quote && TICKER_SYMBOL.test(quote)) return `q:${quote.toUpperCase()}`;
  const name = normalizeWatchLabel(label);
  const ccy = currency.trim().toUpperCase();
  if (!name || !/^[A-Z]{3}$/.test(ccy)) return undefined;
  return `p:${name}:${ccy}`;
}

export function formatWatchPrice(amount: number, currency: string): string {
  const abs = Math.abs(amount);
  if (currency === 'USD' && abs >= 0.01) return formatMoney(amount, 'USD');
  const digits = abs >= 1 ? 2 : abs >= 0.01 ? 4 : 8;
  const text = amount.toLocaleString('en-US', { maximumFractionDigits: digits });
  return currency === 'USD' ? `$${text}` : `${text} ${currency}`;
}

/** True when two readings would look the same on a card. */
export function sameWatchPrice(a: number, b: number): boolean {
  const abs = Math.max(Math.abs(a), Math.abs(b));
  const digits = abs >= 1 ? 2 : abs >= 0.01 ? 4 : 8;
  const factor = 10 ** digits;
  return Math.round(a * factor) === Math.round(b * factor);
}

export function watchNotice(label: string, next: number, prev: number, currency: string): { title: string; body: string } {
  return {
    title: `${label} is ${formatWatchPrice(next, currency)}`.slice(0, 120),
    body: `It was ${formatWatchPrice(prev, currency)}.`,
  };
}

function specific(label: string): boolean {
  const text = label.trim();
  return text.length > 1 && !GENERIC.test(text);
}

function cleanLabel(text: string): string {
  return text
    .replace(/\s*\[\d+\]/g, '')
    .replace(/(?:[$€£¥]\s?\d[\d,]*(?:\.\d+)?)|(?:\d[\d,]*(?:\.\d+)?\s?(?:USD|EUR|GBP|JPY|CAD|AUD|CHF|CNY|INR)\b)/gi, '')
    .replace(/[—–\-:|/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function readMoney(text: string): { amount: number; currency: string } | undefined {
  const match = text.match(MONEY);
  if (!match) return undefined;
  const signed = match[1];
  const coded = match[2];
  const raw = signed ?? coded;
  if (!raw) return undefined;
  const amount = Number(raw.replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount < 0 || amount > 1e12) return undefined;
  const sign = match[0].trim().charAt(0);
  const currency = SIGNS[sign] ?? match[3]?.toUpperCase();
  if (!currency) return undefined;
  return { amount, currency };
}

function hasCite(value: unknown): boolean {
  if (typeof value === 'string') return /\[\d+\]/.test(value);
  if (Array.isArray(value)) return value.some(hasCite);
  if (!value || typeof value !== 'object') return false;
  for (const [key, child] of Object.entries(value)) {
    if ((key === 'source' || key === 'website') && typeof child === 'number' && child >= 1) return true;
    if (key === 'sourceUrl' && typeof child === 'string' && /^https:\/\//i.test(child)) return true;
    if (hasCite(child)) return true;
  }
  return false;
}

function collectStrings(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const child of value) collectStrings(child, out);
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (key === 'type') continue;
    collectStrings(child, out);
  }
}

function make(label: string, amount: number, currency: string, quote?: string): WatchTarget | undefined {
  const shown = label.trim().slice(0, 80);
  const key = subjectKey(shown, currency, quote);
  if (!key) return undefined;
  const target: WatchTarget = { key, label: shown, price: amount, currency: currency.toUpperCase() };
  if (quote && TICKER_SYMBOL.test(quote)) target.quote = quote.toUpperCase();
  return target;
}

function pricingHit(node: Extract<CardNode, { type: 'pricing' }>, title: string): WatchTarget | undefined {
  for (const plan of node.plans) {
    for (const price of plan.prices) {
      if (price.amount == null || !Number.isFinite(price.amount) || price.amount < 0) continue;
      if (!price.sourceUrl || !/^https:\/\//i.test(price.sourceUrl)) continue;
      const named = specific(plan.name) ? plan.name : specific(node.label ?? '') ? node.label! : title;
      return make(named, price.amount, price.currency || 'USD');
    }
  }
  return undefined;
}

function leafHit(node: CardNode, title: string): WatchTarget | undefined {
  if (node.type === 'pricing') return pricingHit(node, title);
  if (node.type === 'slot' || node.type === 'citations' || node.type === 'actions' || node.type === 'choices' || node.type === 'divider' || node.type === 'ticker') return undefined;
  if (!hasCite(node)) return undefined;
  const texts: string[] = [];
  collectStrings(node, texts);
  for (let i = 0; i < texts.length; i++) {
    const money = readMoney(texts[i] ?? '');
    if (!money) continue;
    let label = '';
    for (let j = i - 1; j >= 0 && !label; j--) {
      const prev = cleanLabel(texts[j] ?? '');
      if (specific(prev)) label = prev;
    }
    return make(label || title, money.amount, money.currency);
  }
  return undefined;
}

function walk(nodes: readonly CardNode[], title: string): WatchTarget | undefined {
  for (const node of nodes) {
    if (node.type === 'tabs') {
      for (const tab of node.tabs) {
        const found = walk(tab.children, title);
        if (found) return found;
      }
      continue;
    }
    if ('children' in node && Array.isArray(node.children)) {
      const found = walk(node.children, title);
      if (found) return found;
      continue;
    }
    const found = leafHit(node, title);
    if (found) return found;
  }
  return undefined;
}

/** The one price on this card worth a watch, or nothing when the card does not state one. */
export function watchTarget(card: Pick<AnswerCard, 'title' | 'body'>): WatchTarget | undefined {
  const title = card.title.trim().slice(0, 80);
  const ticker = findTicker(card.body);
  if (ticker && Number.isFinite(ticker.series.price) && ticker.series.price >= 0) {
    const quote = make(ticker.name || ticker.symbol, ticker.series.price, ticker.currency || 'USD', ticker.symbol);
    if (quote) return quote;
  }
  const onNode = walk(card.body, title || 'Price');
  if (onNode) return onNode;
  const figure = citedFigure(card);
  const money = figure ? readMoney(figure) : undefined;
  if (!money) return undefined;
  return make(title || 'Price', money.amount, money.currency);
}
