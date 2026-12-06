import type { CardNode } from '../shared/card';
import type { SearchResponse, SearchResult } from '../shared/types';
import { moneyText } from './askedTerm';
import { askedModel, phonePriceAsk, usMakerUrl } from './brandPrice';
import { BROWSER_UA } from './pages';

/**
 * A phone the maker still sells is priced from that US page.
 * A phone the maker no longer sells new keeps the launch price from the maker's newsroom,
 * and may add one current new price from Best Buy or from Amazon when Amazon is the seller.
 * A case, a refurbished listing, and a third-party seller are not that price.
 */

/** Maker pages the phone cards already read. Prices are not stored here. */
export function makerNewsPages(): { maker: string; model: string; url: string }[] {
  return PHONES.map((phone) => ({ maker: phone.maker, model: phone.model, url: phone.newsUrl ?? phone.url }));
}

interface PhonePage {
  model: string;
  url: string;
  maker: string;
  newsUrl?: string;
  retailUrl?: string;
  retailUrls?: string[];
}

const PHONES: PhonePage[] = [
  { model: 'iphone 16 pro', url: 'https://www.apple.com/newsroom/2024/09/apple-debuts-iphone-16-pro-and-iphone-16-pro-max/', maker: 'Apple' },
  { model: 'iphone 16', url: 'https://www.apple.com/us/shop/buy-iphone/iphone-16', maker: 'Apple' },
  {
    model: 'galaxy s25 ultra',
    url: 'https://www.samsung.com/us/smartphones/galaxy-s25-ultra/',
    maker: 'Samsung',
    newsUrl: 'https://news.samsung.com/us/samsung-galaxy-s25-series-sets-standard-of-ai-phone-true-ai-companion-unpacked2025/',
    retailUrl: 'https://www.bestbuy.com/site/samsung-galaxy-s25-ultra-256gb-unlocked-titanium-gray/6612724.p',
  },
  {
    model: 'galaxy s25',
    url: 'https://www.samsung.com/us/smartphones/galaxy-s25/',
    maker: 'Samsung',
    newsUrl: 'https://news.samsung.com/us/samsung-galaxy-s25-series-sets-standard-of-ai-phone-true-ai-companion-unpacked2025/',
    retailUrl: 'https://www.bestbuy.com/site/samsung-galaxy-s25-128gb-unlocked-navy/6612706.p',
  },
  {
    model: 'pixel 9',
    url: 'https://store.google.com/us/product/pixel_9?hl=en-US',
    maker: 'Google',
    newsUrl: 'https://blog.google/products-and-platforms/devices/pixel/google-pixel-9-pro-xl/',
    retailUrls: [
      'https://www.bestbuy.com/site/google-pixel-9-128gb-unlocked-obsidian/10924367.p',
      'https://www.amazon.com/dp/B0D7HVCD8R',
    ],
  },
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
  if (msrp === undefined) {
    const listed = plainListPrice(raw, model, storage);
    if (listed === undefined) return undefined;
    return { msrp: listed };
  }
  const unlocked = raw.match(/Connect to any carrier later[\s\S]{0,240}?\$(\d+(?:\.\d{2})?)/i);
  const now = unlocked ? Number(unlocked[1]) : undefined;
  const sale = now !== undefined && now < msrp && now >= 50 ? now : undefined;
  return sale === undefined ? { msrp } : { msrp, sale };
}

/** A list price written next to the model and the asked storage, not a monthly payment. */
function plainListPrice(raw: string, model: string, storage?: string): number | undefined {
  const plain = raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const want = (storage ?? '128gb').replace('gb', '\\s?gb');
  const window = plain.match(new RegExp(`${model.replace(/\s+/g, '\\s+')}[\\s\\S]{0,180}?${want}[\\s\\S]{0,48}?\\$(\\d{1,3}(?:,\\d{3})?(?:\\.\\d{2})?)`, 'i'))
    ?? plain.match(new RegExp(`${want}[\\s\\S]{0,48}?\\$(\\d{1,3}(?:,\\d{3})?(?:\\.\\d{2})?)[\\s\\S]{0,180}?${model.replace(/\s+/g, '\\s+')}`, 'i'));
  const amount = window ? Number(window[1]!.replace(/,/g, '')) : undefined;
  if (amount === undefined || amount < 200 || amount > 2500) return undefined;
  return amount;
}

function plain(raw: string): string {
  return raw.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
}

function pageTitle(html: string): string {
  return (html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A case, cover, or charger page is not the phone. */
export function casePage(url: string, title: string): boolean {
  return /\b(?:cases?|covers?|screen protectors?|chargers?|cables?|accessories)\b/i.test(`${url} ${title}`);
}

function makerGone(html: string): boolean {
  return /sold out|no longer available|out of stock|currently unavailable/i.test(plain(html));
}

/**
 * The launch price in the maker's newsroom sentence for this model.
 * "Galaxy S25+" and "Pixel 9 Pro" are not the Galaxy S25 or the Pixel 9.
 */
export function launchPrice(raw: string, model: string, storage?: string): number | undefined {
  const text = plain(raw);
  const want = model.replace(/\s+/g, '\\s+');
  const match = text.match(new RegExp(`${want}(?!\\s*(?:\\+|plus\\b|pro\\b|ultra\\b|max\\b|mini\\b|fe\\b|a\\b))[\\s\\S]{0,180}?start(?:s|ing) at \\$(\\d{1,3}(?:,\\d{3})?(?:\\.\\d{2})?)`, 'i'));
  if (!match) return undefined;
  const amount = Number(match[1]!.replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount < 200 || amount > 2500) return undefined;
  if (storage && storage !== '128gb') {
    const at = text.toLowerCase().indexOf(match[0].toLowerCase());
    const window = text.slice(Math.max(0, at), at + match[0].length + 100);
    const first = window.match(/\b(\d{2,4})\s?gb\b/i);
    if (!first || `${first[1]}gb` !== storage) return undefined;
  }
  return amount;
}

export interface RetailNew {
  amount: number;
  seller: 'Best Buy' | 'Amazon' | 'Walmart';
}

/** A current new-condition price whose page title is this model. Refurbished, open-box, and third-party offers are not. */
export function retailNewPrice(raw: string, pageUrl: string, model: string): RetailNew | undefined {
  let host = '';
  let path = '';
  try {
    const parsed = new URL(pageUrl);
    host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    path = parsed.pathname.toLowerCase();
  } catch {
    return undefined;
  }
  const seller = host === 'bestbuy.com' ? 'Best Buy' as const : host === 'amazon.com' ? 'Amazon' as const : host === 'walmart.com' ? 'Walmart' as const : undefined;
  if (!seller) return undefined;
  const title = pageTitle(raw);
  if (!title || !nameMatches(title, model) || casePage(pageUrl, title)) return undefined;
  const head = `${title} ${plain(raw).slice(0, 1600)}`;
  if (/refurbished|renewed|pre-owned|preowned|open[- ]box|no longer available in new condition/i.test(head)) return undefined;
  if (seller === 'Amazon' || seller === 'Walmart') {
    const sellers = [...head.matchAll(/sold by:?\s*([^<\n.]{2,80})/gi)].map((item) => item[1]!.trim());
    const own = seller === 'Amazon' ? /^amazon(?:\.com)?$/i : /^walmart(?:\.com)?$/i;
    if (!sellers.length || sellers.some((name) => !own.test(name))) return undefined;
  }
  if (/\/(?:openbox|refurbished)\b/i.test(path)) return undefined;
  const your = head.match(/Your price for this item is \$(\d{1,3}(?:,\d{3})?(?:\.\d{2})?)/i);
  const json = raw.match(/"(?:customerPrice|currentPrice)"\s*:\s*"?(\d{2,4}(?:\.\d{2})?)"?/);
  const amount = Number((your?.[1] ?? json?.[1] ?? '').replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount < 200 || amount > 2500) return undefined;
  return { amount, seller };
}

function displayModel(model: string): string {
  const name = model.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  return name.replace(/^Iphone/, 'iPhone');
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

interface FetchedPage {
  html: string;
  finalUrl: string;
  title: string;
}

async function fetchPage(url: string): Promise<FetchedPage | undefined> {
  const res = await fetch(url, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' },
    redirect: 'follow',
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) return undefined;
  const html = await res.text();
  return { html, finalUrl: res.url || url, title: pageTitle(html) };
}

async function readPhone(phone: PhonePage): Promise<FetchedPage | undefined> {
  const page = await fetchPage(phone.url);
  if (!page || !usMakerUrl(page.finalUrl) || !pageKept(phone.model, page.finalUrl)) return undefined;
  if (casePage(page.finalUrl, page.title)) return undefined;
  return page;
}

function makerRow(phone: PhonePage, url: string, snippet: string): SearchResult {
  return {
    title: `${phone.maker} ${displayModel(phone.model)}`,
    url,
    snippet,
    content: snippet,
    domain: hostOf(url),
    engines: ['web'],
  };
}

function retailLinks(phone: PhonePage): string[] {
  const urls = [...(phone.retailUrls ?? [])];
  if (phone.retailUrl && !urls.includes(phone.retailUrl)) urls.unshift(phone.retailUrl);
  return urls.slice(0, 3);
}

/** Lowest and highest new price, when two retailers disagree. One price is not a range. */
export function newPriceRange(amounts: readonly number[]): { low: number; high: number } | undefined {
  const prices = [...new Set(amounts.map((amount) => Math.round(amount * 100)))].sort((a, b) => a - b);
  if (prices.length < 2) return undefined;
  const low = prices[0]! / 100;
  const high = prices[prices.length - 1]! / 100;
  if (high - low < 1) return undefined;
  return { low, high };
}

/** The newsroom launch price, plus new retailer prices when those pages are this model. */
async function discontinuedRows(phone: PhonePage, storage: string | undefined): Promise<SearchResult[] | undefined> {
  if (!phone.newsUrl) return undefined;
  const links = retailLinks(phone);
  const retailPromise = Promise.all(links.map((url) => fetchPage(url).catch(() => undefined)));
  let news = await fetchPage(phone.newsUrl).catch(() => undefined);
  if (!news) news = await fetchPage(phone.newsUrl).catch(() => undefined);
  const retailPages = await retailPromise;
  if (!news) return undefined;
  const newsHost = hostOf(news.finalUrl);
  if (newsHost !== hostOf(phone.newsUrl)) return undefined;
  const msrp = launchPrice(news.html, phone.model, storage);
  if (msrp === undefined) return undefined;
  const rows = [makerRow(phone, news.finalUrl, `Launch MSRP ${moneyText(msrp)}.`)];
  for (const retail of retailPages) {
    if (!retail) continue;
    const offer = retailNewPrice(retail.html, retail.finalUrl, phone.model);
    if (!offer) continue;
    rows.push(makerRow(phone, retail.finalUrl, `${offer.seller} new ${moneyText(offer.amount)}.`));
  }
  return rows;
}

/** Put the maker's price ahead of other listings. */
export async function attachPhoneSources(query: string, results: SearchResponse): Promise<SearchResponse> {
  const phone = phoneFor(query);
  if (!phone || !phonePriceAsk(query)) return results;
  const storage = askedStorage(query);
  let page: FetchedPage | undefined;
  try {
    page = await readPhone(phone);
  } catch {
    page = undefined;
  }
  const gone = !!phone.newsUrl && (!page || makerGone(page.html));
  const offer = page && !gone ? phonePriceIn(page.html, phone.model, storage) : undefined;
  if (gone || !offer) {
    let launched: SearchResult[] | undefined;
    try {
      launched = await discontinuedRows(phone, storage);
    } catch {
      launched = undefined;
    }
    if (launched) return { ...results, results: launched };
  }
  let url = page?.finalUrl ?? phone.url;
  let priced = offer;
  if (!priced) {
    const listed = results.results.find((item) => {
      if (!usMakerUrl(item.url)) return false;
      const blob = `${item.title} ${item.url} ${item.snippet ?? ''}`;
      if (/\b(?:re[- ]?newed|refurbished|pre[- ]?owned)\b/i.test(blob) || casePage(item.url, item.title ?? '')) return false;
      return plainListPrice(`${item.title} ${item.snippet ?? ''} ${item.content ?? ''}`, phone.model, storage) !== undefined;
    });
    const amount = listed ? plainListPrice(`${listed.title} ${listed.snippet ?? ''} ${listed.content ?? ''}`, phone.model, storage) : undefined;
    if (listed && amount !== undefined) {
      priced = { msrp: amount };
      url = listed.url;
    }
  }
  const kept = results.results.filter((item) => usMakerUrl(item.url) && !/\b(?:re[- ]?newed|refurbished|pre[- ]?owned)\b/i.test(`${item.title} ${item.url}`) && !casePage(item.url, item.title ?? ''));
  if (!priced) return kept.length === results.results.length ? results : { ...results, results: kept };
  const row = makerRow(phone, url, `Unlocked MSRP ${moneyText(priced.msrp)}.`);
  const rest = kept.filter((item) => item.url !== url);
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

/** The maker's US page, or the newsroom launch price when the maker no longer sells it new. */
export async function phoneDirect(query: string): Promise<SearchResponse | undefined> {
  if (!phonePriceAsk(query)) return undefined;
  const phone = phoneFor(query);
  if (!phone) return undefined;
  const started = Date.now();
  const storage = askedStorage(query);
  const launch = phone.newsUrl ? discontinuedRows(phone, storage).catch(() => undefined) : Promise.resolve(undefined);
  let page: FetchedPage | undefined;
  try {
    page = await readPhone(phone);
  } catch {
    page = undefined;
  }
  const gone = !!phone.newsUrl && (!page || makerGone(page.html));
  const offer = page && !gone ? phonePriceIn(page.html, phone.model, storage) : undefined;
  let results: SearchResult[] | undefined;
  if (offer && page) results = [makerRow(phone, page.finalUrl, `Unlocked MSRP ${moneyText(offer.msrp)}.`)];
  else if (phone.newsUrl) results = await launch;
  if (!results?.length) return undefined;
  return {
    query,
    freshness: 'any',
    results,
    images: [],
    discussions: [],
    engines: [{ name: 'web', ok: true, count: results.length, ms: Date.now() - started }],
  };
}

/** Launch price on the hero, the newsroom sentence under it, and one labeled current price when a new listing parsed. */
export function discontinuedCard(query: string, results: readonly SearchResult[]): CardNode | undefined {
  const row = results.find((item) => (item.snippet ?? '').startsWith('Launch MSRP'));
  const parsed = Number((row?.snippet ?? '').match(/Launch MSRP \$(\d+(?:\.\d{2})?)/)?.[1]);
  if (!row || !Number.isFinite(parsed)) return undefined;
  const phone = phoneFor(query);
  const model = displayModel(phone?.model ?? '');
  const maker = phone?.maker ?? 'The maker';
  const text = model
    ? `${maker} no longer sells the ${model} new. Launch price was ${moneyText(parsed)}.`
    : `${maker} no longer sells it new. Launch price was ${moneyText(parsed)}.`;
  const children: CardNode[] = [
    { type: 'hero', value: moneyText(parsed), label: 'Launch price' },
    { type: 'text', text, size: 'lg' },
  ];
  const retail = results.filter((item) => /^(?:Best Buy|Amazon|Walmart) new \$/i.test(item.snippet ?? ''));
  const priced = retail.flatMap((item) => {
    const amount = Number((item.snippet ?? '').match(/ new \$(\d+(?:\.\d{2})?)/i)?.[1]);
    return Number.isFinite(amount) ? [{ item, amount }] : [];
  });
  const range = newPriceRange(priced.map((item) => item.amount));
  if (range) {
    children.push({
      type: 'tile',
      label: 'New, unlocked',
      value: `${moneyText(range.low)}–${moneyText(range.high)}`,
      sub: 'Current price',
    });
  } else if (priced[0]) {
    const name = priced[0].item.snippet?.match(/^(Best Buy|Amazon|Walmart)/)?.[1] ?? 'Retailer';
    children.push({ type: 'tile', label: `${name}, new`, value: moneyText(priced[0].amount), sub: 'Current price', source: 2 });
  }
  return { type: 'stack', children };
}

/** The hero is the one maker price, and the first line of text starts with that number. */
export function citePhoneNode(query: string, results: readonly SearchResult[], node: CardNode): CardNode {
  if (!phonePriceAsk(query)) return node;
  const gone = discontinuedCard(query, results);
  if (gone) return gone;
  const row = results.find((item) => (item.snippet ?? '').startsWith('Unlocked MSRP'));
  const parsed = Number((row?.snippet ?? '').match(/Unlocked MSRP \$(\d+(?:\.\d{2})?)/)?.[1]);
  const msrp = Number.isFinite(parsed) ? parsed : leadDollar(node);
  if (msrp === undefined) return node;
  const painted = paint(node, msrp, undefined, { text: false });
  if (painted.type === 'hero') return { type: 'stack', children: [painted, { type: 'text', text: `${moneyText(msrp)}.` }] };
  return painted;
}
