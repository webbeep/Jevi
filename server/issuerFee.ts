import type { CardNode } from '../shared/card';
import type { SearchResponse, SearchResult } from '../shared/types';
import type { AskScope } from './budget';
import { pageFromCardFee } from './cardFee';
import { cardsNamed, feeAsk, filingOrWiki, issuerHostOf, type IssuerCard } from './issuerCatalog';
import { billingViews, planSentence } from '../shared/pricePage';
import { BROWSER_UA, pageText } from './pages';
import type { Env } from './util';

/**
 * An annual fee is read from the issuer's card page.
 * Only a figure under $1,000 that sits next to the words "annual fee" counts. A PDF or a wiki does not lead.
 */

function feeAmount(raw: string): number | undefined {
  const amount = Number(raw.replace(/,/g, ''));
  // $0.50 is a finance charge. $0 and a fee under $1,000 are annual fees.
  if (!Number.isFinite(amount) || amount >= 1000 || (amount > 0 && amount < 1)) return undefined;
  return amount;
}

/** A filter such as "No Annual Fee (14)" is not this card's fee. */
function categoryAnnualFee(plain: string, at: number): boolean {
  const after = plain.slice(at, at + 48);
  if (/^annual fee\s*(?:\(\d+\)|\b(?:cards?|credit cards?|opens|page)\b)/i.test(after)) return true;
  return /credit cards with no\s+annual fee/i.test(plain.slice(Math.max(0, at - 32), at + 16));
}

/** "No annual fee" and "Annual fee – None" are $0. A bonus or a statement credit is not the fee. */
function feeIsNone(plain: string, at: number): boolean {
  const before = plain.slice(Math.max(0, at - 36), at);
  if (/\b(?:no|without an|does not charge an)\s+$/i.test(before)) return true;
  return /^annual fee\s*[:\-–—]?\s*none\b/i.test(plain.slice(at, at + 28));
}

/** An additional-card or authorized-user fee is not the fee for the card itself. */
function addOnFee(plain: string, moneyAt: number, moneyLen: number): boolean {
  const addOn = /\b(?:additional cards?|authorized users?)\b/i;
  const after = plain.slice(moneyAt + moneyLen, moneyAt + moneyLen + 60).split(/[.!?]|\$(?=\s?\d)|annual fee/i)[0] ?? '';
  if (addOn.test(after)) return true;
  const before = plain.slice(Math.max(0, moneyAt - 90), moneyAt);
  const sentence = (before.split('$').pop() ?? before).split(/[.!?]/).pop() ?? '';
  if (/\bannual fee\b/i.test(sentence) && !addOn.test(sentence)) return false;
  return addOn.test(sentence);
}

/** The dollar sitting next to "annual fee", not a bonus, a statement credit, or an add-on card. */
export function annualFeeNear(raw: string): number | undefined {
  const plain = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  let best: { amount: number; dist: number } | undefined;
  let none = false;
  for (const phrase of plain.matchAll(/annual fee/gi)) {
    const at = phrase.index ?? 0;
    if (categoryAnnualFee(plain, at)) continue;
    if (feeIsNone(plain, at)) {
      none = true;
      continue;
    }
    const start = Math.max(0, at - 24);
    const window = plain.slice(start, Math.min(plain.length, at + phrase[0].length + 80));
    const phraseAt = at - start;
    for (const money of window.matchAll(/\$\s?(\d{1,3}(?:,\d{3})?(?:\.\d{2})?)/g)) {
      const amount = feeAmount(money[1]!);
      if (amount === undefined) continue;
      const moneyAt = money.index ?? 0;
      const betweenStart = Math.min(moneyAt + money[0].length, phraseAt);
      const betweenEnd = Math.max(moneyAt, phraseAt + phrase[0].length);
      const between = window.slice(betweenStart, betweenEnd);
      const afterMoney = window.slice(moneyAt + money[0].length, moneyAt + money[0].length + 24);
      if (amount > 0 && /^\s*(?:bonus|statement credit|cash back)\b/i.test(afterMoney)) continue;
      if (amount > 0 && /\b(?:bonus|statement credit|cash back)\b/i.test(between)) continue;
      if (addOnFee(plain, start + moneyAt, money[0].length)) continue;
      const dist = moneyAt + money[0].length <= phraseAt
        ? phraseAt - (moneyAt + money[0].length)
        : Math.max(0, moneyAt - (phraseAt + phrase[0].length));
      if (!best || dist < best.dist) best = { amount, dist };
    }
  }
  if (best) return best.amount;
  const explicitZero = /\$\s?0(?:\.00)?\s*annual fee|annual fee\s*[:\-–—]?\s*\$\s?0(?:\.00)?\b/i.test(plain);
  if (none || explicitZero) return 0;
  return undefined;
}

function moneyText(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

async function readHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' },
    redirect: 'follow',
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.text();
}

async function readCard(item: IssuerCard, env: Env, scope: AskScope): Promise<SearchResult | undefined> {
  let raw = '';
  try {
    raw = await readHtml(item.url);
  } catch {
    raw = '';
  }
  let fee = annualFeeNear(raw);
  if (fee === undefined) {
    try {
      raw = await pageText(item.url, env, 8000, 12000, undefined, scope, undefined);
      fee = annualFeeNear(raw);
    } catch {
      fee = fee;
    }
  }
  const line = fee === undefined ? `${item.names[0]} card page` : `Annual fee ${moneyText(fee)}`;
  return {
    title: item.names[0],
    url: item.url,
    snippet: line,
    content: line,
    domain: issuerHostOf(item.url),
    engines: ['web'],
  };
}

/** Fetch the mapped card pages and drop filings and wikis from the fee sources. */
export async function attachIssuerSources(query: string, results: SearchResponse, env: Env, scope: AskScope): Promise<SearchResponse> {
  if (!feeAsk(query)) return results;
  const cards = cardsNamed(query);
  const fetched = (await Promise.all(cards.map((item) => readCard(item, env, scope).catch(() => undefined)))).filter((row): row is SearchResult => !!row);
  const pages = fetched.filter((row, index) => fetched.findIndex((item) => item.url === row.url) === index);
  if (!pages.length) return results;
  const have = new Set(pages.map((row) => row.url));
  const kept = results.results.filter((row) => !have.has(row.url) && !filingOrWiki(row.url));
  console.log(JSON.stringify({ zo: 'issuer-fee', cards: cards.map((item) => item.id), pages: pages.length, dropped: results.results.length - kept.length }));
  return { ...results, results: [...pages, ...kept] };
}

function feeOn(results: readonly SearchResult[]): number | undefined {
  for (const row of results) {
    if (filingOrWiki(row.url)) continue;
    const fee = annualFeeNear(`${row.snippet ?? ''} ${row.content ?? ''}`);
    if (fee !== undefined) return fee;
  }
  return undefined;
}

function dollars(text: string): number[] {
  return [...text.matchAll(/\$\s?(\d{1,3}(?:,\d{3})?(?:\.\d{2})?)/g)]
    .map((match) => Number(match[1]!.replace(/,/g, '')))
    .filter((amount) => Number.isFinite(amount));
}

function sameMoney(amount: number, value: number): boolean {
  return Math.round(amount * 100) === Math.round(value * 100);
}

function walk(node: CardNode, fee: number): CardNode {
  if (node.type === 'hero') {
    const spoken = node.value.match(/\$\s?(\d{1,3}(?:,\d{3})?(?:\.\d{2})?)/);
    const amount = spoken ? Number(spoken[1]!.replace(/,/g, '')) : undefined;
    if (amount === fee) return node;
    return { ...node, value: moneyText(fee) };
  }
  if (node.type === 'tile' && /annual fee/i.test(`${node.label ?? ''} ${node.sub ?? ''}`)) {
    return { ...node, value: moneyText(fee) };
  }
  if (node.type === 'text') {
    const values = dollars(node.text);
    if (!values.length || values.every((value) => sameMoney(value, fee))) return node;
    if (values.length === 1) return { ...node, text: node.text.replace(/\$\s?\d{1,3}(?:,\d{3})?(?:\.\d{2})?/, moneyText(fee)) };
    return { ...node, text: `${moneyText(fee)}.` };
  }
  if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
    return { ...node, children: node.children.map((child) => walk(child, fee)) };
  }
  if (node.type === 'tabs') {
    return { ...node, tabs: node.tabs.map((tab) => ({ ...tab, children: tab.children.map((child) => walk(child, fee)) })) };
  }
  return node;
}

/** The issuer's card page, with no web search, when the HTML states the annual fee. */
export async function issuerDirect(query: string): Promise<SearchResponse | undefined> {
  if (!feeAsk(query)) return undefined;
  const cards = cardsNamed(query);
  if (!cards.length) return undefined;
  const started = Date.now();
  const rows = (await Promise.all(cards.map(async (card) => {
    if (card.retired) return undefined;
    try {
      const response = await fetch(card.url, {
        headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' },
        signal: AbortSignal.timeout(4000),
        redirect: 'follow',
      });
      if (!response.ok) return undefined;
      const finalUrl = response.url || card.url;
      const leaf = new URL(card.url).pathname.split('/').filter(Boolean).pop() ?? '';
      if (leaf && !new URL(finalUrl).pathname.includes(leaf)) return undefined;
      const html = await response.text();
      const page = pageFromCardFee(card, html, new Date().toISOString().slice(0, 10));
      const fee = page && !page.card?.unpriced ? page.amount : annualFeeNear(html);
      if (fee === undefined && !page?.card?.closed) return undefined;
      const snippet = page ? planSentence(billingViews([page])[0]!) : `Annual fee ${moneyText(fee ?? 0)}.`;
      const row: SearchResult = {
        title: card.names[0] ?? 'Card',
        url: finalUrl,
        snippet,
        content: snippet,
        domain: issuerHostOf(card.url),
        engines: ['web'],
      };
      return row;
    } catch {
      return undefined;
    }
  }))).filter((row): row is SearchResult => !!row);
  if (!rows.length) return undefined;
  return {
    query,
    freshness: 'any',
    results: rows,
    images: [],
    discussions: [],
    engines: [{ name: 'web', ok: true, count: rows.length, ms: Date.now() - started }],
  };
}

/** The lead fee is the figure on the issuer page, not a filing. */
export function citeFeeNode(query: string, results: readonly SearchResult[], node: CardNode): CardNode {
  if (!feeAsk(query)) return node;
  const fee = feeOn(results);
  if (fee === undefined) return node;
  return walk(node, fee);
}
