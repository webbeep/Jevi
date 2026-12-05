import { cleanMarkdown } from '../shared/text';
import type { SearchResult } from '../shared/types';
import type { AskScope } from './budget';
import { engineDead, failureOf, rememberDead } from './budget';
import { loadSkips, tripSkip } from './engineSkip';
import { isBlockPage, readable, rememberBlocked } from './blockPage';
import { readPage } from './htmlcap';
import { isGenericPreview } from './images';
import { type LateExtras, normalizeUrl } from './search';
import { hasCatalogCopy } from './scholarly';
import { HttpStatusError, type Env, stripHtml } from './util';
import { deepseekFetch } from './deepseekTools';

export const BROWSER_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';

/** Season words whose numbers live past a player page's bio. */
const SEASON_FOCUS = /\b(pre-?season|post-?season|playoffs?)\b/i;

/**
 * The opening of a player page is the bio and the season averages. A preseason line is
 * further down (news, game log). Keep the opening, then the first later mention of the
 * season the question asked for, so that line is not cut off.
 */
export function focusPage(text: string, query: string | undefined, maxChars: number): string {
  const cut = (s: string) => (s.length > maxChars ? `${s.slice(0, maxChars)}…` : s);
  const asked = query && SEASON_FOCUS.exec(query)?.[1]?.toLowerCase().replace('-', '');
  if (!asked) return query && text.length > maxChars ? relevantPassages(text, query, maxChars) : cut(text);
  if (text.length <= maxChars) return cut(text);
  const needle = asked.startsWith('playoff') ? 'playoff' : asked;
  const lower = text.toLowerCase();
  // Stop before the season-average table that usually follows the bio, so that table
  // is not what the card treats as the preseason line.
  const headLen = Math.min(1000, Math.max(400, maxChars - 900));
  const at = lower.indexOf(needle, headLen);
  if (at < 0) return cut(text);
  const start = Math.max(headLen, at - 160);
  const merged = `${text.slice(0, headLen)}\n…\n${text.slice(start, at + 700)}`;
  return cut(merged);
}
const PASSAGE_STOP = new Set('what when where which who whom whose why how does do did is are was were the and for with from that this these those into about your you should could would will can much many more most than then them they their there here have has had been being some any each also just only over under after before between its'.split(' '));
/** A figure with its unit or sign: "165°F", "$35", "2/3", "8.875%", "150 minutes". */
const FIGURE = /(?:[$€£¥]\s?\d|\d\s?(?:%|°|percent\b|degrees?\b|minutes?\b|hours?\b|days?\b|years?\b|mg\b|g\b|kg\b|lbs?\b|miles?\b|km\b|feet\b|ft\b)|\btwo-thirds\b|\b\d+\/\d+\b)/i;
/** Words that mark a rule's edge: the exception, the limit, the cost, who it applies to. */
const RULE_EDGE = /\b(?:except|exception|unless|however|only if|cap(?:ped|s)?|limit(?:s|ed)?|maximum|minimum|at least|no more than|fee|fees|cost|costs|eligib\w*|requir\w*|must|veto|override|safe|internal temperature|deadline)\b/i;

/**
 * A long page cut to what the question needs: its opening, then the passages that share the most words with the
 * question, best first, each a sentence with its neighbours. A sentence stating a figure or a rule's edge (a fee, a
 * cap, a safe temperature, an exception) ranks higher. The first part of a page is often navigation and an intro;
 * the fact asked for ("cook it to 165°F", "a pocket veto cannot be overridden") is usually further down.
 */
/** How well one sentence answers the question: shared words, then a figure, then a rule's edge. */
export function lineScore(sentence: string, stems: readonly string[]): number {
  const low = sentence.toLowerCase();
  const hits = stems.filter((stem) => low.includes(stem)).length;
  return hits === 0 ? 0 : hits + (FIGURE.test(sentence) ? 1.5 : 0) + (RULE_EDGE.test(sentence) ? 1 : 0);
}

export function questionStems(query: string): string[] {
  const words = [...new Set(query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !PASSAGE_STOP.has(w)))];
  return words.map((w) => w.replace(/(?:ing|ed|es|s)$/, '').slice(0, 6)).filter((w) => w.length >= 3);
}

/**
 * The sources' sentences that state a figure or a rule the question turns on ("cook it to an internal temperature
 * of 165°F", "a pocket veto cannot be overridden"), best first, at most two per source.
 */
export function keyLines(query: string, pages: readonly { n: number; text: string }[], max = 5): { n: number; line: string }[] {
  const stems = questionStems(query);
  if (!stems.length) return [];
  const found: { n: number; line: string; score: number }[] = [];
  for (const page of pages) {
    const lines = page.text.split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])|\n+/).map((x) => x.trim()).filter((x) => x.length >= 30 && x.length <= 320);
    const best = lines
      .map((line) => ({ line, score: lineScore(line, stems) }))
      .filter((item) => item.score >= 3 && FIGURE.test(item.line) || item.score >= 3.5)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);
    for (const item of best) found.push({ n: page.n, ...item });
  }
  const seen = new Set<string>();
  return found
    .sort((a, b) => b.score - a.score)
    .filter((item) => {
      const key = item.line.toLowerCase().replace(/[^a-z0-9]+/g, ' ').slice(0, 80);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, max)
    .map(({ n, line }) => ({ n, line }));
}

export function relevantPassages(text: string, query: string, maxChars: number): string {
  const stems = questionStems(query);
  if (!stems.length) return `${text.slice(0, maxChars)}…`;
  const headLen = Math.min(900, Math.floor(maxChars / 4));
  const head = text.slice(0, headLen);
  const sentences = text.slice(headLen).split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])|\n+/).map((x) => x.trim()).filter((x) => x.length >= 25 && x.length <= 600);
  const scored = sentences.map((sentence, i) => ({ i, score: lineScore(sentence, stems) })).filter((item) => item.score >= 2).sort((a, b) => b.score - a.score || a.i - b.i);
  const used = new Set<number>();
  const parts: string[] = [];
  let size = head.length;
  for (const { i } of scored) {
    if (used.has(i)) continue;
    const window = [i - 1, i, i + 1].filter((j) => j >= 0 && j < sentences.length && !used.has(j));
    const passage = window.map((j) => sentences[j]).join(' ');
    if (size + passage.length + 3 > maxChars) {
      if (size > maxChars * 0.8) break;
      continue;
    }
    window.forEach((j) => used.add(j));
    parts.push(passage);
    size += passage.length + 3;
  }
  if (!parts.length) return `${text.slice(0, maxChars)}…`;
  return `${head}…\n${parts.join('\n…\n')}`;
}
const MIN_TEXT = 300;
/** Jina payment/quota failures skip that reader for ~6h (shared KV ENGINE_SKIP), so asks go straight to direct fetch. */
const JINA_TRIP = new Set(['payment', 'quota', 'credit']);
const JINA_SKIP_MS = 6 * 60 * 60 * 1000;

export interface PageText {
  n: number;
  url: string;
  text: string;
  /** The page's own preview image (og:image), when it was fetched directly. */
  image?: string;
}

function ogImage(html: string, base: string): string | undefined {
  const raw = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*content=["']([^"']+)["']/i)?.[1]
    ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)["']/i)?.[1];
  if (!raw) return undefined;
  try {
    return new URL(raw.replace(/&amp;/g, '&'), base).toString();
  } catch {
    return undefined;
  }
}

export function htmlToText(html: string): string {
  // A window may start at `<main`/`<article>` with no close tag, or end before `</body>`.
  const opener = /^\s*<(main|article)(?=[\s>/])/i.exec(html);
  let main: string | undefined;
  if (opener && !new RegExp(`</${opener[1]}>`, 'i').test(html)) main = html;
  if (main === undefined) {
    main = html.match(/<(main|article)[\s\S]*?<\/\1>/i)?.[0] ?? html.match(/<body[\s\S]*<\/body>/i)?.[0];
  }
  if (main === undefined) {
    const bodyAt = /<\/body>/i.test(html) ? -1 : html.search(/<body/i);
    main = bodyAt >= 0 ? html.slice(bodyAt) : html;
  }
  return stripHtml(main.replace(/<(script|style|noscript|svg|nav|footer|header|form|iframe|aside)[\s\S]*?<\/\1>/gi, ' '));
}

/**
 * The page's own preview picture (og:image / twitter:image), https only, for row and tile thumbnails.
 * Direct fetch with a short timeout; undefined on any failure.
 */
export async function ogImageOf(url: string, timeoutMs = 2000): Promise<string | undefined> {
  if (!isFetchable(url)) return undefined;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' }, signal: AbortSignal.timeout(timeoutMs), redirect: 'follow' });
    if (!res.ok || !res.headers.get('content-type')?.includes('html')) return undefined;
    const { head, body } = await readPage(res);
    const image = ogImage(head || body.slice(0, 20_000), res.url || url);
    return image && /^https:\/\//i.test(image) && !isGenericPreview(image) ? image : undefined;
  } catch {
    return undefined;
  }
}

/** Public web pages only: no other schemes or ports, IP literals, or local and internal hostnames. */
export function isFetchable(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (!/^https?:$/.test(u.protocol) || (u.port && u.port !== '80' && u.port !== '443') || u.username) return false;
    const host = u.hostname.toLowerCase();
    return host.includes('.') && !/^[\d.]+$|^\[|(^|\.)(localhost|local|internal|lan|home|arpa)$|pages\.dev$/.test(host);
  } catch {
    return false;
  }
}

async function direct(url: string, signal: AbortSignal, images?: Map<string, string>): Promise<string> {
  const res = await fetch(url, { headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' }, signal, redirect: 'follow' });
  if (!res.ok || !res.headers.get('content-type')?.includes('html') || !isFetchable(res.url || url)) throw new Error(`HTTP ${res.status}`);
  const { head, body } = await readPage(res);
  const image = ogImage(head || body.slice(0, 20_000), url);
  if (image) images?.set(url, image);
  return htmlToText(body);
}

async function jinaRead(url: string, signal: AbortSignal, key?: string): Promise<string> {
  const headers: Record<string, string> = { 'X-Return-Format': 'markdown', 'X-Timeout': '8' };
  if (key) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`https://r.jina.ai/${url}`, { headers, signal });
  if (!res.ok) {
    let peek = '';
    try {
      peek = (await res.text()).slice(0, 180);
    } catch {
      peek = '';
    }
    throw new HttpStatusError(res.status, peek);
  }
  return cleanMarkdown(await res.text(), 20000);
}

function bump(scope: AskScope | undefined, kind: 'deepseek' | 'jina' | 'keyless' | 'direct'): void {
  if (scope) scope.ledger.pages[kind] = (scope.ledger.pages[kind] ?? 0) + 1;
}

/**
 * How long DeepSeek's fetch gets before the Jina reader takes over. Most reads take 0.3-0.7 s; the .gov pages that turn
 * a plain fetch away take 5-9 s, and a 2.5 s limit paid for those and threw them away. The writer never waits this
 * long (its page budget is shorter); a read that lands later goes to the review.
 */
const DEEPSEEK_READ_MS = 9000;

/**
 * One reader, not a race. Keyed Jina when the key is set and not recently dead.
 * Otherwise keyless r.jina.ai (markdown, less CPU than parsing HTML). Direct fetch
 * only if that fails.
 */
async function readReadable(url: string, env: Env, signal: AbortSignal, images: Map<string, string> | undefined, scope: AskScope | undefined): Promise<string> {
  const enough = (text: string) => {
    if (text.length < MIN_TEXT) throw new Error('not enough text');
    if (isBlockPage(text)) {
      rememberBlocked(url);
      throw new Error('blocked');
    }
    return text;
  };
  const key = env.JINA_API_KEY;
  const skips = await loadSkips(env);
  const skipped = (name: string) => engineDead(name) || (skips[name] ?? 0) > Date.now();
  // DeepSeek's fetch tool is the reader: it reaches pages that turn datacenter fetches away and needs no Jina credit.
  // It often takes seconds, so a direct fetch runs beside it and the first real page wins. When both miss, the Jina
  // readers below still get their turn.
  if (env.DEEPSEEK_API_KEY && !signal.aborted) {
    bump(scope, 'deepseek');
    const viaDeepseek = deepseekFetch(env, url, scope?.ledger ?? env, scope?.ledger, DEEPSEEK_READ_MS).then((doc) => {
      const text = doc ? cleanMarkdown(doc.content, 20000) : '';
      if (text.length < MIN_TEXT || isBlockPage(text)) throw new Error(doc ? 'short' : 'miss');
      return text;
    });
    bump(scope, 'direct');
    const viaDirect = direct(url, signal, images).then((text) => {
      if (text.length < MIN_TEXT || isBlockPage(text)) throw new Error('short');
      return text;
    });
    try {
      return await Promise.any([viaDeepseek, viaDirect]);
    } catch {
      scope?.ledger.fellThrough.push('deepseek+direct:miss');
    }
  }
  let straightToDirect = false;
  if (key && !skipped('jina')) {
    bump(scope, 'jina');
    try {
      return enough(await jinaRead(url, signal, key));
    } catch (err) {
      const failure = failureOf(err);
      if (failure.dead) rememberDead('jina');
      // Out of credit: skip Jina everywhere for ~6h and read this page directly.
      if (JINA_TRIP.has(failure.reason)) {
        await tripSkip(env, 'jina', failure.reason, scope?.waitUntil, JINA_SKIP_MS);
        straightToDirect = true;
      }
      if (failure.fall || (err instanceof Error && err.message === 'not enough text')) {
        scope?.ledger.fellThrough.push(`jina:${err instanceof Error && err.message === 'not enough text' ? 'short' : failure.reason}`);
      } else throw err;
    }
  }
  if (!straightToDirect && !skipped('jina-keyless')) {
    bump(scope, 'keyless');
    try {
      return enough(await jinaRead(url, signal));
    } catch (err) {
      const failure = failureOf(err);
      if (failure.dead) rememberDead('jina-keyless');
      if (JINA_TRIP.has(failure.reason)) await tripSkip(env, 'jina-keyless', failure.reason, scope?.waitUntil, JINA_SKIP_MS);
      scope?.ledger.fellThrough.push(`jina-keyless:${err instanceof Error && err.message === 'not enough text' ? 'short' : failure.reason}`);
    }
  }
  bump(scope, 'direct');
  return enough(await direct(url, signal, images));
}

/**
 * The page itself, not a reader that stops at the introduction. A specs page states video playback
 * far below the price and the colors, and a short extract of the top misses it.
 */
export async function directPageText(url: string, timeoutMs: number, focus: string | undefined, maxChars: number): Promise<string> {
  if (!isFetchable(url)) throw new Error('URL not allowed');
  if (!readable(url)) throw new Error('site refuses automated reads');
  const text = await direct(url, AbortSignal.timeout(timeoutMs));
  return focusPage(text, focus, maxChars);
}

/** Fetches one page's readable text. Keyless Jina when the key is missing or Jina is dead; direct fetch is the fallback. */
export async function pageText(url: string, env: Env, timeoutMs = 9000, maxChars = 6000, images?: Map<string, string>, scope?: AskScope, focus?: string): Promise<string> {
  if (!isFetchable(url)) throw new Error('URL not allowed');
  if (!readable(url)) throw new Error('site refuses automated reads');
  const signal = AbortSignal.timeout(timeoutMs);
  const text = await readReadable(url, env, signal, images, scope);
  return focusPage(text, focus, maxChars);
}

/**
 * Collects page text for the top results within a time budget. Pages that
 * already carry content (e.g. from Tavily) are used first; when fewer than
 * `need` are available, the rest are fetched in parallel and the call returns
 * as soon as `need` pages are in hand or the budget runs out.
 */
export async function collectPages(
  results: SearchResult[],
  env: Env,
  opts: { count: number; need: number; budgetMs: number; skip?: ReadonlySet<string> },
  late?: Promise<LateExtras>,
  scope?: AskScope,
  focus?: string,
): Promise<PageText[]> {
  const count = Math.min(5, Math.max(0, opts.count));
  const need = Math.min(count, opts.need);
  // Only sources the designer is shown (numbered 1-12) are worth reading.
  const numbered = results.slice(0, 12).map((r, i) => ({ r, n: i + 1 }));
  const ready: PageText[] = numbered
    .filter(({ r }) => r.content && !isBlockPage(r.content) && (r.content.length >= MIN_TEXT || hasCatalogCopy(r)))
    .slice(0, count)
    .map(({ r, n }) => ({ n, url: r.url, text: focusPage(r.content!, focus, 6000) }));
  if (ready.length >= need) return ready;

  const have = new Set(ready.map((p) => p.n));
  const seen = new Set<string>();
  const missing = numbered.filter(({ r, n }) => !have.has(n) && !opts.skip?.has(normalizeUrl(r.url)) && !seen.has(r.domain) && seen.add(r.domain)).slice(0, count - ready.length);
  const fromLate = async (url: string) => {
    const text = (await late)?.content.get(normalizeUrl(url));
    if (!text || text.length < MIN_TEXT || isBlockPage(text)) throw new Error('no late content');
    return text;
  };

  const pages = [...ready];
  const images = new Map<string, string>();
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, opts.budgetMs);
    let pending = missing.length;
    if (!pending) resolve();
    for (const { r, n } of missing) {
      // A read started when the literal search returned is already on its way; it is used instead of a new one.
      const early = scope?.prefetch?.get(normalizeUrl(r.url));
      const read = early
        ? early.then((text) => {
          if (!text || text.length < MIN_TEXT || isBlockPage(text)) throw new Error('no early page');
          return text;
        })
        : pageText(r.url, env, opts.budgetMs + 500, 6000, images, scope, focus);
      Promise.any([fromLate(r.url), read])
        .then((text) => {
          pages.push({ n, url: r.url, text: focusPage(text, focus, 6000), image: images.get(r.url) });
          if (pages.length >= need) resolve();
        })
        .catch(() => undefined)
        .finally(() => {
          if (--pending === 0) {
            clearTimeout(timer);
            resolve();
          }
        });
    }
  });
  return pages.slice(0, count).sort((a, b) => a.n - b.n);
}
