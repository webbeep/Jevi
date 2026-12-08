/**
 * A composed annual-fee answer from the issuer page already stored.
 * The hero is the figure the question asks for. The sentence keeps every labeled fee.
 */

import type { SearchResponse } from '../shared/types';
import { aprHero, aprTitle, billingViews, moneyText, planSentence, type PricePage } from '../shared/pricePage';
import { aprAsk, cardsNamed, feeAsk, ftfAsk } from './issuerCatalog';
import { listPricePages } from './pricePages';
import type { Send } from './sse';
import type { Env } from './util';

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function heroFor(query: string, page: PricePage): string | undefined {
  if (page.card?.unpriced) return undefined;
  if (ftfAsk(query)) {
    const phrase = page.card?.foreign?.phrase;
    if (!phrase) return undefined;
    if (/^none$/i.test(phrase)) return 'None';
    const percent = phrase.match(/^(\d+(?:\.\d+)?)%/);
    return percent ? `${percent[1]}%` : phrase;
  }
  const introAsk = /\b(?:introductory|intro|first[- ]year)\b/i.test(query) && !/\b(?:then|after|regular)\b/i.test(query);
  if (introAsk && page.card?.intro !== undefined) return moneyText(page.card.intro);
  const addons = page.card?.addons ?? [];
  const addon = /\bsixth\b/i.test(query)
    ? addons.find((item) => /sixth/i.test(item.label))
    : /\bfirst 5\b|\bfirst five\b/i.test(query)
      ? addons.find((item) => /first 5/i.test(item.label))
      : /\bauthorized\b/i.test(query)
        ? addons.find((item) => /\bauthorized\b/i.test(item.label))
        : /\badditional\b/i.test(query) && addons.length === 1
          ? addons[0]
          : undefined;
  if (addon) return moneyText(addon.amount);
  if (/\bcompanion\b/i.test(query) && (page.card?.notes ?? []).some((note) => /no annual fee for companion/i.test(note))) return moneyText(0);
  return moneyText(page.amount);
}

/** Sends the stored issuer fee. A card the issuer no longer publishes is not answered from a redirect. */
export async function serveCardFee(send: Send, env: Env, query: string, started: number): Promise<boolean> {
  if (!feeAsk(query)) return false;
  const named = cardsNamed(query);
  if (named.length !== 1 || named[0]?.retired) return false;
  const card = named[0]!;
  const page = (await listPricePages(env)).find((item) => item.card && card.names.some((name) => name.toLowerCase() === item.product.toLowerCase()));
  if (!page?.card) return false;
  const foreignAsk = ftfAsk(query);
  const roleAsk = aprAsk(query);
  if (foreignAsk && !page.card.foreign) return false;
  if (roleAsk && !page.card.apr) return false;
  const view = billingViews([page])[0];
  if (!view) return false;
  const sentence = planSentence(view);
  const role = roleAsk && page.card.apr ? aprHero(query, page.card.apr) : undefined;
  const cited = roleAsk && page.card.apr
    ? page.card.apr.url
    : foreignAsk && page.card.foreign
      ? page.card.foreign.url
      : page.vendorUrl;
  const source = hostLabel(cited);
  const label = role?.label ?? (roleAsk ? aprTitle(query) : foreignAsk ? 'Foreign transaction fee' : 'Annual fee');
  const search: SearchResponse = {
    query,
    freshness: 'any',
    results: [{ title: page.product, url: cited, snippet: sentence, domain: source, engines: ['web'] }],
    images: [],
    discussions: [],
    engines: [],
  };
  send('search', search);
  send('head', { title: `${page.product} ${label}` });
  const hero = role?.value ?? (roleAsk ? undefined : heroFor(query, page));
  let index = 0;
  if (hero) {
    send('node', { index, node: { type: 'hero', value: hero, label, caption: sentence } });
    index += 1;
  }
  send('node', { index, node: { type: 'text', text: `${sentence} [1]` } });
  send('node', { index: index + 1, node: { type: 'links', items: [{ source: 1, label: source }] } });
  send('node', { index: index + 2, node: { type: 'citations', refs: [1] } });
  send('done', { engine: 'composed', removed: 0, pagesRead: 1, ms: Date.now() - started });
  return true;
}
