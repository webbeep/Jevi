/**
 * A how-to question is a numbered steps card plus the sources those steps come from.
 * The rule is the class of question, not one sample query. A step is shown only when a
 * source states it, and the card cites that source.
 */
import type { CardNode } from '../shared/card';
import { isBlankLayout } from '../shared/liveBody';

export interface HowSource {
  n: number;
  url: string;
  domain: string;
  /** The result title, used only to tell which procedure a numbered list belongs to. */
  title?: string;
  text: string;
}

const MEASURE = /\bhow\s+(?:tall|high|long|much|many|old|far|big|large|small|heavy|wide|deep|hot|cold|fast|often|frequently|soon|close|near)\b/i;
const PROCEDURE = /\b(?:how to|how do i|how can i|how should i|how do you|how can you|step[- ]by[- ]step)\b/i;
const STEPS_LEAD = /^(?:(?:please|can you|could you|show me)\s+)*(?:the\s+)?steps?\s+(?:to|for)\b/i;
const ASK_STEPS = /\bwhat are the steps\b/i;
const CODE = /\b(?:python|javascript|typescript|regex|\bsql\b|bash)\b/i;
const NOT_STEP = /^(?:the|a|an|this|that|these|those|it|its|according|however|note|copyright|updated|published|advertisement|see also|references|ingredients|introduction|summary|overview|directions|instructions|method)\b/i;
const INGREDIENT = /^\d+(?:\/\d+|\.\d+)?\s*(?:cups?|tbsp|tsp|tablespoons?|teaspoons?|oz|ounces?|lb|pounds?|grams?|g|kg|ml|cloves?)\b/i;
const SOCIAL = /(?:^|\.)(?:reddit|pinterest|facebook|instagram|tiktok|quora|youtube)\.com$/i;
const LEAD = new Set<CardNode['type']>(['video', 'image', 'gallery', 'grid', 'hero', 'tile', 'stat', 'stack', 'section', 'scroller']);

interface Found {
  n: number;
  text: string;
}

interface StepItem {
  title: string;
  detail?: string;
}

/** True for a procedure ("how to", "how do I", a recipe). A measurement or "how does it work" is not one. */
export function isHowToAsk(query: string): boolean {
  const s = query.trim();
  if (!s || MEASURE.test(s)) return false;
  if (CODE.test(s) && /\b(?:how|write|fix|debug|code)\b/i.test(s)) return false;
  if (/\b(?:write|draft|rewrite|reword)\b/i.test(s) && /\b(?:email|letter|message|caption|post)\b/i.test(s)) return false;
  if (PROCEDURE.test(s) || STEPS_LEAD.test(s) || ASK_STEPS.test(s)) return true;
  if (/\bhow\b/i.test(s) && /\bworks?\b/i.test(s)) return false;
  return /\brecipe\b/i.test(s) && !/\b(?:history|origin|invented|inventor)\b/i.test(s);
}

/** The subject of a how-to, for a card title: "how to change a tire" → "change a tire". */
export function howToHeading(query: string): string {
  return query
    .replace(/[?.!]+$/g, '')
    .replace(/^(?:(?:please|can you|could you|show me)\s+)*(?:how to|how do i|how can i|how should i|how do you|how can you|steps?\s+(?:to|for)|what are the steps\s+(?:to|for)?)\s+/i, '')
    .replace(/^(?:a|an|the|my|your)\s+/i, '')
    .trim();
}

export function howSources(
  results: readonly { title?: string; url: string; domain: string; snippet?: string; content?: string }[],
  pages: readonly { n: number; text: string }[] = [],
): HowSource[] {
  return results.flatMap((row, index) => {
    if (!row.url) return [];
    const page = pages.find((item) => item.n === index + 1);
    const text = [row.title, row.snippet, row.content, page?.text].filter((part) => !!part && part.trim()).join('\n');
    if (!text.trim()) return [];
    return [{ n: index + 1, url: row.url, domain: row.domain, title: row.title, text }];
  });
}

function words(text: string): string[] {
  return text.toLowerCase().replace(/\[\d+\]/g, ' ').split(/[^a-z0-9]+/).filter((word) => word.length > 3);
}

/** The source text states this step, not a paraphrase that only shares a short word. */
function statedIn(text: string, source: string): boolean {
  const need = words(text);
  const hay = source.toLowerCase();
  if (!need.length) {
    const short = text.toLowerCase().replace(/\[\d+\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
    return short.length >= 3 && hay.includes(short);
  }
  const hit = need.filter((word) => hay.includes(word)).length;
  if (need.length <= 2) return hit === need.length;
  return hit / need.length >= 0.6;
}

function official(domain: string): boolean {
  const host = domain.toLowerCase().replace(/^www\./, '');
  return /\.(?:gov|edu|mil)$/.test(host) || host.endsWith('.gov.uk') || host === 'wikipedia.org' || host.endsWith('.wikipedia.org');
}

function cleanStep(raw: string): string | undefined {
  const text = raw.replace(/\s+/g, ' ').replace(/\s*\[\d+\]/g, '').trim();
  if (text.length < 12 || text.length > 240) return undefined;
  if (NOT_STEP.test(text) || INGREDIENT.test(text)) return undefined;
  if (!/[a-z]/i.test(text)) return undefined;
  const usable = text.split(/\s+/).filter((word) => /[a-z]/i.test(word));
  if (usable.length < 3) return undefined;
  return text.replace(/[.]+$/, '').trim();
}

function runFromOne(items: readonly Found[]): Found[] {
  const by = new Map<number, Found>();
  for (const item of items) {
    if (item.n < 1 || item.n > 12 || by.has(item.n)) continue;
    by.set(item.n, item);
  }
  const out: Found[] = [];
  for (let n = 1; n <= 8; n++) {
    const item = by.get(n);
    if (!item) break;
    out.push(item);
  }
  return out.length >= 2 ? out : [];
}

const LINE_STEP = /^\s*step\s+(\d{1,2})\s*[:.)\-–—]?\s+(\S.*)$/i;
const LINE_NUM = /^\s*(\d{1,2})\s*[.):]\s+(\S.*)$/;

function fromLines(text: string): Found[] {
  const lines = text.replace(/\r/g, '').split('\n');
  const found: Found[] = [];
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i]!.match(LINE_STEP) ?? lines[i]!.match(LINE_NUM);
    if (!match) continue;
    let body = match[2]!.trim();
    while (i + 1 < lines.length && !LINE_STEP.test(lines[i + 1]!) && !LINE_NUM.test(lines[i + 1]!) && lines[i + 1]!.trim() && body.length < 220) {
      const extra = lines[i + 1]!.trim();
      if (extra.length > 160 || NOT_STEP.test(extra)) break;
      body = `${body} ${extra}`;
      i++;
    }
    const step = cleanStep(body);
    if (step) found.push({ n: Number(match[1]), text: step });
  }
  return runFromOne(found);
}

function fromInline(text: string): Found[] {
  const flat = text.replace(/\s+/g, ' ').trim();
  const re = /(?:^|\s)(?:(step\s+)(\d{1,2})\s*[:.)\-–—]?\s+|(\d{1,2})[.):]\s+)(?!\d)/gi;
  const marks: { n: number; bodyAt: number; markerAt: number }[] = [];
  for (const match of flat.matchAll(re)) {
    const n = Number(match[2] ?? match[3]);
    if (!Number.isInteger(n)) continue;
    marks.push({ n, bodyAt: match.index + match[0].length, markerAt: match.index });
  }
  if (marks.length < 2) return [];
  const found: Found[] = [];
  for (let i = 0; i < marks.length; i++) {
    const end = i + 1 < marks.length ? marks[i + 1]!.markerAt : flat.length;
    const step = cleanStep(flat.slice(marks[i]!.bodyAt, end));
    if (step) found.push({ n: marks[i]!.n, text: step });
  }
  return runFromOne(found);
}

function numberedSteps(text: string): Found[] {
  const lines = fromLines(text);
  const inline = fromInline(text);
  if (inline.length > lines.length) return inline;
  return lines.length >= 2 ? lines : inline;
}

function toItem(sentence: string, n: number): StepItem {
  const clean = sentence.replace(/\s+/g, ' ').replace(/\s*\[\d+\]/g, '').trim().replace(/[.]+$/, '');
  const cite = ` [${n}]`;
  const parts = clean.split(/\s+/);
  if (parts.length <= 8) return { title: `${clean}${cite}` };
  const title = parts.slice(0, 7).join(' ').replace(/[,:;]$/, '');
  return { title, detail: `${clean}.${cite}` };
}

interface Extracted {
  items: StepItem[];
  source: HowSource;
  overlap: number;
}

const STOP = new Set(['how', 'to', 'do', 'does', 'did', 'can', 'could', 'should', 'would', 'you', 'your', 'i', 'me', 'my', 'a', 'an', 'the', 'what', 'are', 'steps', 'step', 'for', 'with', 'and', 'please', 'show', 'make', 'get', 'recipe', 'guide']);

function subjectWords(query: string): string[] {
  return [...new Set(query.toLowerCase().replace(/[?.!]/g, '').split(/[^a-z0-9]+/).filter((word) => word.length > 2 && !STOP.has(word)))];
}

function overlap(text: string, words: readonly string[]): number {
  const hay = text.toLowerCase();
  return words.filter((word) => hay.includes(word)).length;
}

function extractedSteps(query: string, sources: readonly HowSource[]): Extracted | undefined {
  const wanted = subjectWords(query);
  const found = sources.flatMap((source) => {
    const steps = numberedSteps(source.text);
    if (steps.length < 2) return [];
    return [{ source, steps, overlap: overlap(`${source.title ?? ''} ${steps.map((step) => step.text).join(' ')}`, wanted) }];
  });
  if (!found.length) return undefined;
  // A numbered list that never names the subject is a different procedure.
  const onTopic = wanted.length ? found.filter((item) => item.overlap > 0) : found;
  if (!onTopic.length) return undefined;
  const plain = onTopic.filter((item) => !SOCIAL.test(item.source.domain));
  const pool = plain.length ? plain : onTopic;
  const officialHits = pool.filter((item) => official(item.source.domain));
  const best = (officialHits.length ? officialHits : pool).sort((a, b) => b.overlap - a.overlap || b.steps.length - a.steps.length || a.source.n - b.source.n)[0]!;
  return { source: best.source, overlap: best.overlap, items: best.steps.map((step) => toItem(step.text, best.source.n)) };
}

function blankDetail(detail: string | undefined): boolean {
  const value = (detail ?? '').replace(/\[\d+\]/g, '').trim();
  return !value || /^(?:not (?:yet )?(?:stated|reported|listed|found|detailed|given|provided|specified|mentioned)(?: in (?:the |these )?(?:sources|results))?|not in (?:the |these )?sources|unavailable|unknown|no data|—|-)\.?$/i.test(value);
}

function sentenceFor(title: string, source: HowSource): string | undefined {
  const numbered = numberedSteps(source.text).find((step) => statedIn(title, step.text));
  if (numbered && numbered.text.length > title.length + 8) return numbered.text;
  const sentence = source.text.split(/(?<=[.!?])\s+/).map((part) => part.replace(/\s+/g, ' ').trim()).find((part) => statedIn(title, part) && part.length > title.length + 8 && part.length <= 240);
  return sentence?.replace(/[.]+$/, '');
}

function repairItems(items: readonly { title: string; detail?: string }[], sources: readonly HowSource[]): StepItem[] | undefined {
  const out: StepItem[] = [];
  for (const item of items) {
    const title = item.title.replace(/^\s*\d+[.)]\s*/, '').replace(/\s*\[\d+\]/g, '').trim();
    if (!title || blankDetail(title)) continue;
    const blob = `${title} ${item.detail ?? ''}`;
    const source = sources.find((entry) => statedIn(blob, entry.text)) ?? sources.find((entry) => statedIn(title, entry.text));
    if (!source) continue;
    let detail = item.detail?.replace(/\s*\[\d+\]/g, '').trim();
    if (blankDetail(detail)) detail = sentenceFor(title, source);
    const body = detail && !blankDetail(detail) ? detail : title;
    if (!statedIn(body, source.text)) continue;
    out.push(toItem(body, source.n));
  }
  return out.length >= 2 ? out.slice(0, 8) : undefined;
}

function walk(node: CardNode, visit: (node: CardNode) => void): void {
  visit(node);
  if ('children' in node && Array.isArray(node.children)) node.children.forEach((child) => walk(child, visit));
  if (node.type === 'tabs') node.tabs.forEach((tab) => tab.children.forEach((child) => walk(child, visit)));
}

function modelItems(nodes: readonly (CardNode | undefined)[]): { title: string; detail?: string }[] | undefined {
  let found: { title: string; detail?: string }[] | undefined;
  for (const node of nodes) {
    if (!node) continue;
    walk(node, (item) => {
      if (found) return;
      if (item.type === 'steps' && item.items.length >= 1) {
        found = item.items.map((step) => ({ title: step.title, detail: step.detail }));
        return;
      }
      if (item.type === 'list' && item.items.length >= 2 && (item.style === 'number' || item.items.every((row) => /^\s*\d+[.)]\s+/.test(row.text)))) {
        found = item.items.map((row) => ({ title: row.text, detail: row.meta }));
      }
    });
    if (found) return found;
  }
  for (const node of nodes) {
    if (node?.type !== 'text') continue;
    const steps = numberedSteps(node.text);
    if (steps.length >= 2) return steps.map((step) => ({ title: step.text }));
  }
  return undefined;
}

function keepVisual(node: CardNode, sources: readonly HowSource[]): CardNode | undefined {
  switch (node.type) {
    case 'text':
    case 'quote':
    case 'draft':
    case 'heading':
    case 'list':
    case 'accordion':
    case 'timeline':
    case 'proscons':
    case 'profile':
    case 'diagram':
    case 'steps':
    case 'citations':
    case 'code':
    case 'slot':
      return undefined;
    case 'callout': {
      const text = node.text.replace(/\s*\[\d+\]/g, '').trim();
      if (text.length > 160) return undefined;
      const source = sources.find((entry) => statedIn(text, entry.text));
      if (!source) return undefined;
      return /\[\d+\]/.test(node.text) ? node : { ...node, text: `${text} [${source.n}]` };
    }
    case 'hero':
      return node.value.trim().length <= 48 ? node : undefined;
    case 'stack':
    case 'section':
    case 'scroller':
    case 'grid': {
      const children = node.children.flatMap((child) => {
        const next = keepVisual(child, sources);
        return next ? [next] : [];
      });
      if (!children.length) return undefined;
      return children.length === node.children.length && children.every((child, index) => child === node.children[index])
        ? node
        : { ...node, children };
    }
    case 'tabs': {
      const tabs = node.tabs
        .map((tab) => ({
          ...tab,
          children: tab.children.flatMap((child) => {
            const next = keepVisual(child, sources);
            return next ? [next] : [];
          }),
        }))
        .filter((tab) => tab.children.length);
      if (!tabs.length) return undefined;
      return { ...node, tabs };
    }
    case 'divider':
    case 'stat':
    case 'tile':
    case 'keyvalue':
    case 'links':
    case 'video':
    case 'chart':
    case 'ticker':
    case 'progress':
    case 'rating':
    case 'table':
    case 'badges':
    case 'image':
    case 'gallery':
    case 'actions':
    case 'choices':
    case 'slider':
    case 'scaler':
    case 'pricing':
    case 'reveal':
      return node;
    default: {
      const unreachable: never = node;
      return unreachable;
    }
  }
}

function hasType(nodes: readonly (CardNode | undefined)[], type: 'code' | 'draft'): boolean {
  return nodes.some((node) => {
    if (!node) return false;
    let hit = false;
    walk(node, (item) => {
      if (item.type === type) hit = true;
    });
    return hit;
  });
}

function refsOf(nodes: readonly CardNode[], sources: readonly HowSource[]): number[] {
  const have = new Set(sources.filter((source) => source.url).map((source) => source.n));
  const refs = new Set<number>();
  const take = (value: unknown, key?: string): void => {
    if (key === 'source' && typeof value === 'number' && value >= 1) refs.add(value);
    if (typeof value === 'string') {
      for (const match of value.matchAll(/\[(\d+)\]/g)) refs.add(Number(match[1]));
    } else if (Array.isArray(value)) value.forEach((item) => take(item));
    else if (value && typeof value === 'object') {
      for (const [childKey, child] of Object.entries(value as Record<string, unknown>)) take(child, childKey);
    }
  };
  nodes.forEach((node) => take(node));
  return [...refs].filter((n) => have.has(n)).sort((a, b) => a - b);
}

function stepsNode(items: readonly StepItem[]): CardNode {
  return { type: 'steps', items: items.map((item) => ({ title: item.title, ...(item.detail ? { detail: item.detail } : {}) })) };
}

function chooseItems(query: string, nodes: readonly (CardNode | undefined)[], sources: readonly HowSource[]): StepItem[] | undefined {
  const repaired = repairItems(modelItems(nodes) ?? [], sources);
  const extracted = extractedSteps(query, sources);
  if (extracted && official(extracted.source.domain) && extracted.overlap > 0) return extracted.items;
  if (repaired) return repaired;
  return extracted?.items;
}

function assemble(nodes: readonly (CardNode | undefined)[], items: readonly StepItem[], sources: readonly HowSource[]): CardNode[] | undefined {
  const steps = stepsNode(items);
  const dense: CardNode[] = [];
  for (const node of nodes) {
    if (!node || isBlankLayout(node) || node.type === 'citations') continue;
    const kept = keepVisual(node, sources);
    if (kept) dense.push(kept);
  }
  let at = 0;
  while (at < dense.length && LEAD.has(dense[at]!.type)) at++;
  dense.splice(at, 0, steps);
  const refs = refsOf(dense, sources);
  if (!refs.length) return undefined;
  dense.push({ type: 'citations', refs });
  return dense;
}

/**
 * The card for a how-to: numbered steps, then the sources that state them.
 * Returns undefined when the question is not a how-to, when no source states
 * two steps, or when the card is already that steps card.
 */
export function shapeHowTo(
  query: string,
  nodes: readonly (CardNode | undefined)[],
  sources: readonly HowSource[],
): CardNode[] | undefined {
  if (!isHowToAsk(query) || hasType(nodes, 'code') || hasType(nodes, 'draft')) return undefined;
  const items = chooseItems(query, nodes, sources);
  if (!items) return undefined;
  const dense = assemble(nodes, items, sources);
  if (!dense) return undefined;
  const current = nodes.filter((node): node is CardNode => !!node && !isBlankLayout(node));
  return JSON.stringify(current) === JSON.stringify(dense) ? undefined : dense;
}

/** Steps and citations for the no-model card. Undefined when the sources do not state the steps. */
export function howToFallback(
  query: string,
  results: readonly { title?: string; url: string; domain: string; snippet?: string; content?: string }[],
  pages: readonly { n: number; text: string }[] = [],
): CardNode[] | undefined {
  if (!isHowToAsk(query)) return undefined;
  const sources = howSources(results, pages);
  const extracted = extractedSteps(query, sources);
  if (!extracted) return undefined;
  return assemble([], extracted.items, sources);
}
