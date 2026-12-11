/**
 * Which saved procedure a question is asking for.
 * "End my Netflix membership" is the same card as "cancel Netflix", and it is not Spotify.
 */

import { vendorsNamed } from './vendorCatalog';

export interface HowKey {
  product: string;
  procedure: string;
  /** The product words in the question, when they name something more specific than a stored card. */
  label?: string;
}

const SIBLING_WORD = 'sign|fax|hellosign|music|family|marketplace|plugin';

function escapeName(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Dropbox Sign is not Dropbox. The extra word has to be absent from the matched product name. */
function siblingLabel(query: string, vendor: { names: string[] }): string | undefined {
  for (const name of vendor.names) {
    const match = query.match(new RegExp(`\\b(${escapeName(name)})\\s+(${SIBLING_WORD})\\b`, 'i'));
    const word = match?.[2]?.toLowerCase();
    if (word && !name.toLowerCase().split(/\s+/).includes(word)) return `${match![1]} ${match![2]}`;
  }
  return undefined;
}

/** The saved card a question should use, or nothing when it names no product and procedure. */
export function howKey(query: string): HowKey | undefined {
  const text = query.trim();
  if (!text) return undefined;
  if (/\b(?:price|cost|how much|per month|per user)\b/i.test(text) && !/\b(?:cancel|pause|downgrade|refund)\b/i.test(text)) return undefined;
  const procedure = procedureOf(text);
  const product = productOf(text);
  if (!procedure || !product) return undefined;
  return product.label ? { product: product.id, procedure, label: product.label } : { product: product.id, procedure };
}

function procedureOf(query: string): string | undefined {
  if (/\bdefault browser\b/i.test(query)) return 'default-browser';
  if (/\bsearch engine\b/i.test(query)) return 'search-engine';
  if (/\bdark mode\b/i.test(query)) return 'dark-mode';
  if (/\bdo not disturb\b/i.test(query)) return 'do-not-disturb';
  if (/\bcache\b/i.test(query)) return 'cache';
  if (/\bnotifications?\b/i.test(query)) {
    if (/\b(?:turn off|disable|switch off|shut off|stop)\b/i.test(query)) return 'notifications-off';
    if (/\b(?:change|adjust|configure|manage)\b/i.test(query)) return 'notifications-change';
    return 'notifications';
  }
  if (/\bpause\b/i.test(query)) return 'pause';
  if (/\bdowngrade\b/i.test(query)) return 'downgrade';
  if (/\brefund\b/i.test(query)) return 'refund';
  if (/\b(?:cancel|unsubscribe)\b/i.test(query)) return 'cancel';
  if (/\b(?:end|stop|quit|leave|close)\b/i.test(query) && /\b(?:subscription|membership|plan|premium|account)\b/i.test(query)) return 'cancel';
  return undefined;
}

function productOf(query: string): { id: string; label?: string } | undefined {
  const vendors = vendorsNamed(query.replace(/\bclose my\b/ig, ' '));
  if (vendors.length > 1) return undefined;
  if (vendors[0]) {
    const label = siblingLabel(query, vendors[0]);
    if (label) return { id: `other:${label.toLowerCase()}`, label };
    return { id: vendors[0].id };
  }
  if (/\bchrome\b/i.test(query)) return { id: 'chrome' };
  if (/\bandroid\b/i.test(query)) return { id: 'android' };
  if (/\b(?:iphone|ipad|ios)\b/i.test(query)) return { id: 'iphone' };
  if (/\bwindows\b/i.test(query)) return { id: 'windows' };
  if (/\bmac\b/i.test(query)) return { id: 'mac' };
  return undefined;
}

const VERB_LINE: Record<string, string> = {
  cancel: 'cancel',
  downgrade: 'downgrade',
  pause: 'pause',
  refund: 'refund',
  'notifications-off': 'turn off notifications',
  'notifications-change': 'change notifications',
  notifications: 'notifications',
  'default-browser': 'change the default browser',
  'search-engine': 'change the search engine',
  'dark-mode': 'change dark mode',
  'do-not-disturb': 'change Do Not Disturb',
  cache: 'clear the cache',
};

const DEVICE_LABEL: Record<string, string> = {
  chrome: 'Chrome',
  android: 'Android',
  iphone: 'iPhone',
  windows: 'Windows',
  mac: 'Mac',
};

export function storedGap(label: string, procedure: string): string {
  const verb = VERB_LINE[procedure] ?? procedure.replaceAll('-', ' ');
  return `No stored steps for ${label} ${verb}.`;
}

export type HowRoute<T> = { kind: 'card'; card: T } | { kind: 'missing'; text: string };

function pluginPage(card: HowKey): boolean {
  const sources = (card as { sources?: { url?: string; title?: string }[] }).sources ?? [];
  return sources.some((source) => /\bplugin\b/i.test(`${source.url ?? ''} ${source.title ?? ''}`));
}

/** A named product and verb, before any page is fetched. A sibling product does not use the parent card. */
export function routeHow<T extends HowKey>(query: string, cards: readonly T[]): HowRoute<T> | undefined {
  const key = howKey(query);
  if (!key) return undefined;
  const label = key.label ?? DEVICE_LABEL[key.product] ?? key.product;
  const card = cards.find((item) => item.product === key.product && item.procedure === key.procedure);
  const named = (card as { name?: string } | undefined)?.name;
  const asksPlugin = /\bplugin\b/i.test(query);
  if (card && pluginPage(card) !== asksPlugin) return { kind: 'missing', text: storedGap(named ?? label, key.procedure) };
  if (card) return { kind: 'card', card };
  return { kind: 'missing', text: storedGap(label, key.procedure) };
}

export function findHowCard<T extends HowKey>(query: string, cards: readonly T[]): T | undefined {
  const key = howKey(query);
  if (!key) return undefined;
  return cards.find((card) => card.product === key.product && card.procedure === key.procedure);
}
