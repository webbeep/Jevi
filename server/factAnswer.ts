import type { PriceChange } from '../shared/priceChange';
import type { SearchResponse } from '../shared/types';
import { factChanges } from './planFactProof';
import { provenChanges } from './priceChangeProof';
import type { Send } from './sse';
import { vendorsNamed } from './vendorCatalog';

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function hasAsk(text: string, ask: string): boolean {
  const words = ask.toLowerCase().split(/\s+/).filter(Boolean);
  const tokens = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  for (let i = 0; i <= tokens.length - words.length; i += 1) {
    const matched = words.every((word, j) => {
      const token = tokens[i + j] ?? '';
      if (token === word) return true;
      const extra = token.startsWith(word) ? token.slice(word.length) : '';
      return word.length >= 3 && (extra === 's' || extra === 'es');
    });
    if (matched) return true;
  }
  return false;
}

/** The proved limit or billing-basis row this question is asking about. */
export function factReply(query: string, changes: readonly PriceChange[]): PriceChange | undefined {
  const named = vendorsNamed(query);
  if (named.length !== 1) return undefined;
  const product = (named[0]?.names[0] ?? '').toLowerCase();
  const hits = changes.filter((change) => {
    if (change.kind === 'amount' || change.product.toLowerCase() !== product || change.asks.length === 0) return false;
    return change.asks.every((ask) => hasAsk(query, ask));
  });
  if (hits.length !== 1) return undefined;
  return hits[0];
}

/** Sends one proved limit or basis sentence. A miss leaves the price path to run. */
export async function serveVerifiedFact(send: Send, query: string, started: number): Promise<boolean> {
  const reply = factReply(query, [...factChanges(), ...provenChanges()]);
  if (!reply) return false;
  const source = hostLabel(reply.vendorUrl);
  const search: SearchResponse = {
    query,
    freshness: 'any',
    results: [{ title: source, url: reply.vendorUrl, snippet: reply.sentence, domain: source, engines: ['web'] }],
    images: [],
    discussions: [],
    engines: [],
  };
  send('search', search);
  send('head', { title: `${reply.product} ${reply.plan}` });
  send('node', { index: 0, node: { type: 'hero', value: reply.hero, label: reply.plan, caption: reply.sentence } });
  send('node', { index: 1, node: { type: 'text', text: `${reply.sentence} [1]` } });
  send('node', { index: 2, node: { type: 'links', items: [{ source: 1, label: source }] } });
  send('node', { index: 3, node: { type: 'citations', refs: [1] } });
  send('done', { engine: 'composed', removed: 0, pagesRead: 1, ms: Date.now() - started });
  return true;
}
