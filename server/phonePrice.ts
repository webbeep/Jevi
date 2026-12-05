import type { CardNode } from '../shared/card';
import type { SearchResponse, SearchResult } from '../shared/types';
import { moneyText } from './askedTerm';
import { askedModel, phonePriceAsk, usMakerUrl } from './brandPrice';
import { BROWSER_UA } from './pages';

/**
 * A new unlocked phone is priced from the maker's page.
 * The hero is that MSRP. The card shows that one price.
 * A listing on eBay, Walmart, or a refurbisher is not the price.
 */

interface PhonePage {
  model: string;
  url: string;
  maker: string;
}

const PHONES: PhonePage[] = [
  { model: 'iphone 16 pro', url: 'https://www.apple.com/newsroom/2024/09/apple-debuts-iphone-16-pro-and-iphone-16-pro-max/', maker: 'Apple' },
  { model: 'iphone 16', url: 'https://www.apple.com/us/shop/buy-iphone/iphone-16', maker: 'Apple' },
  { model: 'galaxy s25 ultra', url: 'https://www.samsung.com/us/smartphones/galaxy-s25-ultra/', maker: 'Samsung' },
  { model: 'galaxy s25', url: 'https://www.samsung.com/us/smartphones/galaxy-s25/', maker: 'Samsung' },
  { model: 'pixel 9', url: 'https://store.google.com/us/product/pixel_9?hl=en-US', maker: 'Google' },
];

function phoneFor(query: string): PhonePage | undefined {
  const model = askedModel(query);
  return model ? PHONES.find((phone) => phone.model === model) : undefined;
}

export function askedStorage(query: string): string | undefined {
  const match = query.match(/\b(\d{2,4})\s?gb\b/i);
  return match ? `${match[1]}gb` : undefined;
}

/** The final page is still the asked model, not a newer lineup the URL redirected to. */
export function pageKept(model: string, finalUrl: string): boolean {
  let path = '';
  try {
    path = new URL(finalUrl).pathname.toLowerCase();
  } catch {
    return false;
  }
  const compact = path.replace(/[_-]+/g, '');
  const want = model.replace(/\s+/g, '');
  const at = compact.indexOf(want);
  if (at < 0) return false;
  return !/^(?:pro|plus|ultra|max|mini|fe|a(?![a-z]))/.test(compact.slice(at + want.length));
}

function nameMatches(name: string, model: string): boolean {
  const text = name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const want = model.toLowerCase();
  const at = text.indexOf(want);
  if (at < 0) return false;
  const after = text.slice(at + want.length);
  // "a" is the Pixel 9a suffix, not the "a" in "and" or "black".
  return !/^\s*(?:pro|plus|ultra|max|mini|fe|a(?![a-z]))\b/.test(after);
}

function dollars(text: string): number[] {
  return [...text.matchAll(/\$\s?(\d{1,3}(?:,\d{3})?(?:\.\d{2})?)/g)]
    .map((match) => Number(match[1]!.replace(/,/g, '')))
    .filter((amount) => Number.isFinite(amount));
}

function sameMoney(amount: number, value: number): boolean {
  return Math.round(amount * 100) === Math.round(value * 100);
}

/** Maker MSRP for the asked storage. A carrier or trade-in price is not the unlocked price. */
export function phonePriceIn(raw: string, model: string, storage?: string): { msrp: number; sale?: number } | undefined {
  const offers: { full: number; storage: string }[] = [];
  for (const match of raw.matchAll(/"price"\s*:\s*\{([^}]*)\}[\s\S]{0,160}?"name"\s*:\s*"([^"]+)"/g)) {
    const name = match[2]!;
    if (!nameMatches(name, model)) continue;
    const full = Number(match[1]!.match(/"fullPrice"\s*:\s*(\d+(?:\.\d+)?)/)?.[1]);
    if (!Number.isFinite(full) || full < 50 || full > 3000) continue;
    const cap = name.toLowerCase().match(/\b(\d{2,4})\s*gb\b/)?.[1];
    offers.push({ full, storage: cap ? `${cap}gb` : '' });
  }
  const matched = offers.filter((offer) => !storage || offer.storage === storage);
  const pool = matched.length ? matched : storage ? [] : offers;
  let msrp = pool.length ? Math.min(...pool.map((offer) => offer.full)) : undefined;
  if (msrp === undefined) {
    const plain = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const sentence of plain.split(/(?<=[.!?])\s+/)) {
      if (!nameMatches(sentence, model)) continue;
      const start = sentence.match(/starts at \$(\d{1,3}(?:,\d{3})?(?:\.\d{2})?)/i);
      if (!start) continue;
      if (storage && storage !== '128gb') continue;
      msrp = Number(start[1]!.replace(/,/g, ''));
      break;
    }
  }
  if (msrp === undefined) return undefined;
  const unlocked = raw.match(/Connect to any carrier later[\s\S]{0,240}?\$(\d+(?:\.\d{2})?)/i);
  const now = unlocked ? Number(unlocked[1]) : undefined;
  const sale = now !== undefined && now < msrp && now >= 50 ? now : undefined;
  return sale === undefined ? { msrp } : { msrp, sale };
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

async function readPhone(phone: PhonePage): Promise<string | undefined> {
  const res = await fetch(phone.url, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' },
    redirect: 'follow',
    signal: AbortSignal.timeout(4000),
  });
  const finalUrl = res.url || phone.url;
  if (!res.ok || !usMakerUrl(finalUrl) || !pageKept(phone.model, finalUrl)) return undefined;
  return res.text();
}

/** Put the maker's MSRP line ahead of retailer listings. */
export async function attachPhoneSources(query: string, results: SearchResponse): Promise<SearchResponse> {
  const phone = phoneFor(query);
  if (!phone || !phonePriceAsk(query)) return results;
  let raw = '';
  try {
    raw = (await readPhone(phone)) ?? '';
  } catch {
    raw = '';
  }
  const offer = raw ? phonePriceIn(raw, phone.model, askedStorage(query)) : undefined;
  if (!offer) return results;
  const snippet = `Unlocked MSRP ${moneyText(offer.msrp)}.`;
  const row: SearchResult = {
    title: `${phone.maker} ${phone.model}`,
    url: phone.url,
    snippet,
    content: snippet,
    domain: hostOf(phone.url),
    engines: ['web'],
  };
  const rest = results.results.filter((item) => item.url !== phone.url);
  return { ...results, results: [row, ...rest] };
}

function paint(node: CardNode, amount: number, caption: string | undefined, lead: { text: boolean }): CardNode {
  if (node.type === 'hero') return { ...node, value: moneyText(amount), caption };
  if (node.type === 'stat') {
    const value = dollars(node.value)[0];
    if (value !== undefined && !sameMoney(value, amount)) return { type: 'stack', children: [] };
    return node;
  }
  if (node.type === 'tile') {
    const value = dollars(node.value ?? '')[0];
    if (value === undefined) return node;
    if (!sameMoney(value, amount)) return { type: 'stack', children: [] };
    return node;
  }
  if (node.type === 'text') {
    const first = !lead.text;
    lead.text = true;
    const sentences = node.text.split(/(?<=[.!?])\s+/).filter((sentence) => dollars(sentence).every((value) => sameMoney(value, amount)));
    let text = sentences.join(' ').trim() || `${moneyText(amount)}.`;
    if (first && !text.startsWith(moneyText(amount))) text = `${moneyText(amount)}. ${text}`;
    return { ...node, text };
  }
  if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
    const children = node.children
      .map((child) => paint(child, amount, caption, lead))
      .filter((child) => !(child.type === 'stack' && child.children.length === 0));
    return { ...node, children };
  }
  if (node.type === 'tabs') {
    return { ...node, tabs: node.tabs.map((tab) => ({ ...tab, children: tab.children.map((child) => paint(child, amount, caption, lead)) })) };
  }
  return node;
}

function leadDollar(node: CardNode): number | undefined {
  if (node.type === 'hero') return dollars(node.value)[0];
  if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
    for (const child of node.children) {
      const found = leadDollar(child);
      if (found !== undefined) return found;
    }
  }
  return undefined;
}

/** The maker's US page, with no web search, when that page states the unlocked price. */
export async function phoneDirect(query: string): Promise<SearchResponse | undefined> {
  if (!phonePriceAsk(query)) return undefined;
  const phone = phoneFor(query);
  if (!phone) return undefined;
  const started = Date.now();
  let raw = '';
  try {
    raw = (await readPhone(phone)) ?? '';
  } catch {
    return undefined;
  }
  const offer = raw ? phonePriceIn(raw, phone.model, askedStorage(query)) : undefined;
  if (!offer) return undefined;
  const snippet = `Unlocked MSRP ${moneyText(offer.msrp)}.`;
  return {
    query,
    freshness: 'any',
    results: [{
      title: `${phone.maker} ${phone.model}`,
      url: phone.url,
      snippet,
      content: snippet,
      domain: hostOf(phone.url),
      engines: ['web'],
    }],
    images: [],
    discussions: [],
    engines: [{ name: 'web', ok: true, count: 1, ms: Date.now() - started }],
  };
}

/** The hero is the one maker price, and the first line of text starts with that number. */
export function citePhoneNode(query: string, results: readonly SearchResult[], node: CardNode): CardNode {
  if (!phonePriceAsk(query)) return node;
  const row = results.find((item) => (item.snippet ?? '').startsWith('Unlocked MSRP'));
  const parsed = Number((row?.snippet ?? '').match(/Unlocked MSRP \$(\d+(?:\.\d{2})?)/)?.[1]);
  const msrp = Number.isFinite(parsed) ? parsed : leadDollar(node);
  if (msrp === undefined) return node;
  const painted = paint(node, msrp, undefined, { text: false });
  if (painted.type === 'hero') return { type: 'stack', children: [painted, { type: 'text', text: `${moneyText(msrp)}.` }] };
  return painted;
}
