/**
 * A saved official-steps card, served before search. Fresh cards do not fetch the help page.
 * A card older than 7 days is served only when its steps are still on the cited page.
 */

import type { SearchResponse } from '../shared/types';
import { routeHow, storedGap } from './howMatch';
import { OFFICIAL_DECK, type DeckCard } from './officialDeckData';
import { readHelpHtml, readStamp, stillStated } from './officialSteps';
import type { Send } from './sse';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function stale(read: string, now = Date.now()): boolean {
  const then = Date.parse(read);
  return Number.isNaN(then) || now - then > WEEK_MS;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

async function stillCurrent(card: DeckCard): Promise<boolean> {
  if (!stale(card.read)) return true;
  const checks = await Promise.all(card.sources.map(async (source) => {
    const html = await readHelpHtml(source.url);
    const steps = source.groups.flatMap((group) => group.steps);
    return Boolean(html && steps.length >= 2 && stillStated(html, steps));
  }));
  return checks.every(Boolean);
}

function sayMissing(send: Send, query: string, text: string, started: number): void {
  send('search', { query, freshness: 'any', results: [], images: [], discussions: [], engines: [] });
  send('head', { title: query.trim() });
  send('node', { index: 0, node: { type: 'text', text } });
  send('done', { engine: 'composed', removed: 0, pagesRead: 0, ms: Date.now() - started });
}

/** Sends stored steps for the named product and verb. A sibling product, or a product with no stored steps, is said plainly and is not searched. */
export async function serveCachedHow(send: Send, query: string, started: number): Promise<boolean> {
  const route = routeHow(query, OFFICIAL_DECK);
  if (!route) return false;
  switch (route.kind) {
    case 'missing':
      sayMissing(send, query, route.text, started);
      return true;
    case 'card':
      break;
    default: {
      const unreachable: never = route;
      return unreachable;
    }
  }
  const card = route.card;
  if (card.sources.length === 0 || !(await stillCurrent(card))) {
    sayMissing(send, query, storedGap(card.name, card.procedure), started);
    return true;
  }
  const search: SearchResponse = {
    query,
    freshness: 'any',
    results: card.sources.map((source) => ({
      title: source.title || `${card.name} help`,
      url: source.url,
      snippet: `${card.name} help`,
      domain: hostOf(source.url),
      engines: ['web'],
    })),
    images: [],
    discussions: [],
    engines: [],
  };
  send('search', search);
  send('head', { title: card.title });
  const cited = card.sources.flatMap((source, sourceIndex) => source.groups.map((group) => ({
    label: group.label,
    steps: group.steps.map((step) => `${step} [${sourceIndex + 1}]`),
  })));
  if (cited.length === 1 && !cited[0]?.label) {
    send('node', { index: 0, node: { type: 'steps', items: cited[0]!.steps.map((title) => ({ title })) } });
  } else {
    send('node', {
      index: 0,
      node: {
        type: 'tabs',
        tabs: cited.map((group) => ({
          label: group.label ?? 'Steps',
          children: [{ type: 'steps', items: group.steps.map((title) => ({ title })) }],
        })),
      },
    });
  }
  const stamp = readStamp(new Date(`${card.read}T00:00:00Z`));
  send('node', { index: 1, node: { type: 'text', text: `from ${card.name} help · read ${stamp} [1]` } });
  send('node', {
    index: 2,
    node: { type: 'links', items: card.sources.map((source, n) => ({ source: n + 1, label: source.label || `${card.name} help` })) },
  });
  send('node', { index: 3, node: { type: 'citations', refs: card.sources.map((_, n) => n + 1) } });
  send('done', { engine: 'composed', removed: 0, pagesRead: card.sources.length, ms: Date.now() - started });
  return true;
}
