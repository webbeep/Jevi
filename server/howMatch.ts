/**
 * Which saved procedure a question is asking for.
 * "End my Netflix membership" is the same card as "cancel Netflix", and it is not Spotify.
 */

import { vendorsNamed } from './vendorCatalog';

export interface HowKey {
  product: string;
  procedure: string;
}

/** The saved card a question should use, or nothing when it names no product and procedure. */
export function howKey(query: string): HowKey | undefined {
  const text = query.trim();
  if (!text) return undefined;
  if (/\b(?:price|cost|how much|per month|per user)\b/i.test(text) && !/\b(?:cancel|pause|downgrade|refund)\b/i.test(text)) return undefined;
  const procedure = procedureOf(text);
  const product = productOf(text);
  if (!procedure || !product) return undefined;
  return { product, procedure };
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

function productOf(query: string): string | undefined {
  const vendors = vendorsNamed(query.replace(/\bclose my\b/ig, ' '));
  if (vendors.length > 1) return undefined;
  if (vendors[0]) return vendors[0].id;
  if (/\bchrome\b/i.test(query)) return 'chrome';
  if (/\bandroid\b/i.test(query)) return 'android';
  if (/\b(?:iphone|ipad|ios)\b/i.test(query)) return 'iphone';
  if (/\bwindows\b/i.test(query)) return 'windows';
  if (/\bmac\b/i.test(query)) return 'mac';
  return undefined;
}

export function findHowCard<T extends HowKey>(query: string, cards: readonly T[]): T | undefined {
  const key = howKey(query);
  if (!key) return undefined;
  return cards.find((card) => card.product === key.product && card.procedure === key.procedure);
}
