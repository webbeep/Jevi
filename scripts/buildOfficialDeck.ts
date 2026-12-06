/**
 * Fills server/officialDeckData.ts from live help pages.
 * Discovery uses the public search on zo.fyi, then keeps a page only when its steps are on that page.
 * The bench token is read from disk and never printed.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { howKey } from '../server/howMatch.ts';
import { namedHelp, readHelpHtml, rankedOfficial, stepsOnPage, stillStated, type StepGroup } from '../server/officialSteps.ts';
import { VENDOR_PAGES } from '../server/vendorCatalog.ts';
import type { DeckCard, DeckGroup, DeckSource } from '../server/officialDeckData.ts';

const token = readFileSync('/home/ubuntu/.zo-bench-token', 'utf8').trim();
const READ = '2026-12-06';
const ONLY_SET = process.argv.includes('--set');

const SET = [
  'How do I cancel Netflix?',
  'How do I pause Netflix?',
  'How do I cancel Spotify Premium?',
  'How do I cancel YouTube Premium?',
  'How do I cancel my Slack plan?',
  'How do I cancel Notion?',
  'How do I cancel Dropbox?',
  'How do I cancel Grammarly?',
  'How do I cancel Microsoft 365?',
  'How do I cancel 1Password?',
  'How do I turn on Do Not Disturb on iPhone?',
  'How do I turn on dark mode on iPhone?',
  'How do I turn off notifications on Android?',
  'How do I change notification settings on Windows?',
  'How do I set Chrome as my default browser?',
  'How do I clear the cache on Android?',
  'How do I clear the cache in Chrome?',
  'How do I change the default search engine in Chrome?',
  'How do I turn on dark mode on Android?',
  'How do I turn on Do Not Disturb on Android?',
];

const NAMES: Record<string, string> = {
  chrome: 'Chrome',
  android: 'Android',
  iphone: 'iPhone',
  windows: 'Windows',
  mac: 'Mac',
};

function titleFor(name: string, procedure: string): string {
  if (procedure === 'cancel') return `Cancel ${name}`;
  if (procedure === 'pause') return `Pause ${name}`;
  if (procedure === 'downgrade') return `Downgrade ${name}`;
  if (procedure === 'refund') return `Refund ${name}`;
  if (procedure === 'notifications-off') return `Turn off notifications on ${name}`;
  if (procedure === 'notifications-change') return `Change notification settings on ${name}`;
  if (procedure === 'dark-mode') return `Dark mode on ${name}`;
  if (procedure === 'do-not-disturb') return `Do Not Disturb on ${name}`;
  if (procedure === 'cache') return `Clear the cache on ${name}`;
  if (procedure === 'default-browser') return `Make ${name} the default browser`;
  if (procedure === 'search-engine') return `Change the search engine in ${name}`;
  return `${name}`;
}

function pageTitle(html: string, fallback: string): string {
  const raw = html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? fallback;
  return raw
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ndash;/gi, '–')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function groupsOf(groups: StepGroup[]): DeckGroup[] {
  return groups
    .filter((group) => group.steps.length >= 2)
    .map((group) => ({ ...(group.label ? { label: group.label } : {}), steps: group.steps }));
}

async function sourceFrom(url: string, query: string, label: string): Promise<DeckSource | undefined> {
  const html = await readHelpHtml(url);
  if (!html) return undefined;
  const groups = groupsOf(stepsOnPage(html, query));
  const steps = groups.flatMap((group) => group.steps);
  if (steps.length < 2 || !stillStated(html, steps)) return undefined;
  return { url, title: pageTitle(html, label), label, groups };
}

function platformLabel(url: string): string | undefined {
  const match = url.match(/GENIE\.Platform(?:%3D|=)([^&]+)/i);
  if (!match) return undefined;
  const value = decodeURIComponent(match[1] ?? '').toLowerCase();
  if (value === 'android') return 'Android';
  if (value === 'ios') return 'iPhone';
  if (value === 'desktop') return 'Computer';
  return undefined;
}

async function platformSiblings(url: string, query: string): Promise<DeckSource[]> {
  if (!/GENIE\.Platform/i.test(url)) return [];
  const out: DeckSource[] = [];
  for (const [value, label] of [['Android', 'Android'], ['iOS', 'iPhone']] as const) {
    const next = url.replace(/GENIE\.Platform(?:%3D|=)[^&]*/i, `GENIE.Platform%3D${value}`);
    const source = await sourceFrom(next, query, label);
    if (!source) continue;
    source.groups = [{ label, steps: source.groups.flatMap((group) => group.steps).slice(0, 6) }];
    out.push(source);
  }
  return out;
}

async function searchRows(query: string): Promise<{ title?: string; url: string }[]> {
  const first = await searchOnce(query);
  if (first.length) return first;
  return searchOnce(query);
}

async function searchOnce(query: string): Promise<{ title?: string; url: string }[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch('https://zo.fyi/api/stream', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-zo-refresh': '1',
        'x-zo-bench': token,
        'user-agent': 'Mozilla/5.0 (compatible; zo-accuracy/1.0)',
      },
      body: JSON.stringify({ kind: 'search', query, freshness: 'any' }),
      signal: ctrl.signal,
    });
    if (!res.ok || !res.body) return [];
    const dec = new TextDecoder();
    let buf = '';
    let event = 'message';
    let found: { title?: string; url: string }[] | undefined;
    outer: for await (const chunk of res.body) {
      buf += dec.decode(chunk, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).replace(/\r$/, '');
        buf = buf.slice(nl + 1);
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:') && event === 'search') {
          const data = JSON.parse(line.slice(5)) as { results?: { title?: string; url: string }[] };
          found = data.results ?? [];
          break outer;
        } else if (!line) event = 'message';
      }
    }
    await res.body.cancel().catch(() => undefined);
    return found ?? [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fromResults(query: string, label: string): Promise<DeckSource | undefined> {
  const rows = await searchRows(query);
  const ranked = rankedOfficial(query, rows).slice(0, 6);
  for (const n of ranked) {
    const row = rows[n - 1];
    if (!row) continue;
    if (/sign|fax|hellosign/i.test(row.url) && !/sign|fax/i.test(query)) continue;
    const source = await sourceFrom(row.url, query, label);
    if (source) return source;
  }
  return undefined;
}

async function buildOne(query: string): Promise<DeckCard | undefined> {
  const key = howKey(query);
  const named = namedHelp(query);
  if (!key || !named) return undefined;
  const name = NAMES[key.product] ?? named.name;
  const primary = await fromResults(query, `${name} help`);
  if (!primary) return undefined;
  const sources = [primary];
  const namesPlatform = /\b(?:android|iphone|ipad|ios|windows|mac)\b/i.test(query);
  if (!namesPlatform && /GENIE\.Platform/i.test(primary.url)) {
    const own = platformLabel(primary.url);
    if (own && !primary.groups.some((group) => group.label)) {
      primary.groups = [{ label: own, steps: primary.groups.flatMap((group) => group.steps).slice(0, 6) }];
    }
    const desktopUrl = primary.url.replace(/GENIE\.Platform(?:%3D|=)[^&]*/i, 'GENIE.Platform%3DDesktop');
    if (desktopUrl !== primary.url) {
      const computer = await sourceFrom(desktopUrl, query, 'Computer');
      if (computer && !computer.groups.some((group) => group.label)) {
        computer.groups = [{ label: 'Computer', steps: computer.groups.flatMap((group) => group.steps).slice(0, 6) }];
      }
      if (computer) sources.unshift(computer);
    }
    for (const extra of await platformSiblings(primary.url, query)) {
      if (!sources.some((source) => source.url === extra.url)) sources.push(extra);
    }
  }
  return {
    product: key.product,
    procedure: key.procedure,
    name,
    title: titleFor(name, key.procedure),
    read: READ,
    sources,
  };
}

function writeDeck(cards: DeckCard[]): void {
  const body = `/**
 * Precomputed official-steps cards. scripts/buildOfficialDeck.ts rewrites the array.
 * A card is stored only when every step was read on the help page it cites.
 */

export interface DeckGroup {
  label?: string;
  steps: string[];
}

export interface DeckSource {
  url: string;
  title: string;
  label: string;
  groups: DeckGroup[];
}

export interface DeckCard {
  product: string;
  procedure: string;
  name: string;
  title: string;
  read: string;
  sources: DeckSource[];
}

export const OFFICIAL_DECK: DeckCard[] = ${JSON.stringify(cards, null, 2)};
`;
  writeFileSync(new URL('../server/officialDeckData.ts', import.meta.url), body);
}

async function run(): Promise<void> {
  const jobs = [...SET];
  if (!ONLY_SET) {
    for (const vendor of VENDOR_PAGES) {
      const name = vendor.names[0] ?? vendor.id;
      jobs.push(`How do I cancel ${name}?`, `How do I downgrade ${name}?`);
    }
  }
  const seen = new Set<string>();
  const cards: DeckCard[] = [];
  let cursor = 0;
  async function worker(): Promise<void> {
    while (cursor < jobs.length) {
      const query = jobs[cursor];
      cursor += 1;
      if (!query) return;
      const key = howKey(query);
      const id = key ? `${key.product}:${key.procedure}` : '';
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const card = await buildOne(query);
      if (!card) {
        console.log(JSON.stringify({ miss: query }));
        continue;
      }
      cards.push(card);
      const steps = card.sources.reduce((sum, source) => sum + source.groups.reduce((n, group) => n + group.steps.length, 0), 0);
      console.log(JSON.stringify({
        ok: `${card.product}:${card.procedure}`,
        steps,
        urls: card.sources.map((source) => source.url),
        labels: card.sources.flatMap((source) => source.groups.map((group) => group.label ?? 'plain')),
      }));
    }
  }
  await Promise.all(Array.from({ length: 3 }, () => worker()));
  cards.sort((a, b) => a.product.localeCompare(b.product) || a.procedure.localeCompare(b.procedure));
  writeDeck(cards);
  console.log(JSON.stringify({ cards: cards.length }));
}

run().catch((err) => {
  console.error(String(err).slice(0, 200));
  process.exit(1);
});
