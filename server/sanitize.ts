import { actionQuery } from '../shared/askAbout';
import { dropFalsePlace } from './entity';
import { readDiagram } from '../shared/diagram';
import { withoutRepeatedLead, type AnswerCard, type CardNode, type Tone } from '../shared/card';
import { inferSeats, priceAsOf, sameSource, type BillingBasis, type Price, type PricePeriod, type PriceUnit } from '../shared/pricing';
import { completeCutDecimal } from './polish';

const TONES: Tone[] = ['default', 'muted', 'primary', 'positive', 'negative', 'warning'];
const MAX_DEPTH = 5;
const MAX_ITEMS = 12;

type Raw = Record<string, unknown>;

/** Drops stray markdown the card renderer would show as raw characters. Balanced `**bold**` is flattened too, so a lone `**` cannot leak. */
export function stripMarkup(s: string): string {
  let t = s.replace(/^[ \t]*#{1,6}[ \t]+/gm, '').replace(/\*\*|__/g, '');
  const quotes = t.match(/"/g);
  if (quotes && quotes.length % 2 === 1) {
    const i = t.lastIndexOf('"');
    const after = t.slice(i + 1);
    // A long quotation that stops on the whole part of a decimal ("reaching 1.") is not a stray mark.
    const cutQuote = after.length >= 40 && /\d\.\s*$/.test(after);
    if (!cutQuote) t = `${t.slice(0, i)}${t.slice(i + 1)}`;
  }
  t = t.replace(/[ \t]+\n/g, '\n').trim();
  return t;
}

/** A length cap stops on a word, and it does not stop in the middle of a number ("1.5" must not become "1."). */
function sliceText(s: string, max: number): string {
  if (s.length <= max) return s;
  const start = Math.max(0, max - 16);
  const window = s.slice(start, max + 16);
  const re = /\d[\d,]*(?:\.\d+)?(?:\s?°[CF]|\s?%)?/g;
  let end = max;
  let match: RegExpExecArray | null;
  while ((match = re.exec(window))) {
    const from = start + match.index;
    const to = from + match[0].length;
    if (from < max && to > max) end = to;
  }
  return s.slice(0, end);
}

const str = (v: unknown, max = 400): string | undefined => {
  if (typeof v === 'number') return String(v);
  if (typeof v !== 'string') return undefined;
  const s = stripMarkup(v);
  return s ? sliceText(s, max) : undefined;
};
/**
 * A unit is a short measure ("°F", "mg/day", "per month"). A longer phrase is not cut to fit: it comes back
 * as `phrase` for the caption. A degree sign written on both the value and the unit is shown once.
 */
export function valueUnit(value: string | undefined, unit: string | undefined): { value?: string; unit?: string; phrase?: string } {
  if (!unit) return { value };
  const both = value && /°$/.test(value) && /^°/.test(unit) ? value.replace(/°$/, '') : value;
  if (unit.length > 16 || unit.split(/\s+/).length > 3) return { value: both, phrase: unit };
  return { value: both, unit };
}

function statUnit(value: string, unit: string | undefined): { value: string; unit?: string } {
  const measure = valueUnit(value, unit);
  return { value: measure.phrase ? `${measure.value} ${measure.phrase}` : measure.value ?? value, unit: measure.unit };
}

const num = (v: unknown): number | undefined => {
  const n = typeof v === 'string' ? Number(v.replace(/[^\d.-]/g, '')) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : undefined;
};
const tone = (v: unknown): Tone | undefined => (TONES.includes(v as Tone) ? (v as Tone) : undefined);
const oneOf = <const T extends string | number>(v: unknown, options: readonly T[]): T | undefined => (options.includes(v as T) ? (v as T) : undefined);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v.slice(0, MAX_ITEMS) : []);
const strings = (v: unknown, max = 200): string[] => arr(v).map((x) => str(x, max)).filter((x): x is string => !!x);
/** A source number ([n] in SOURCES); links never carry raw URLs, so they can only point at real results. */
const source = (v: unknown): number | undefined => {
  const n = typeof v === 'string' ? Number(v.replace(/[^\d]/g, '')) : v;
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 30 ? n : undefined;
};
const icon = (v: unknown): string | undefined => {
  const s = str(v, 40)?.toLowerCase().replace(/[^a-z0-9-]/g, '');
  return s || undefined;
};

/** A search result a price may cite. */
export interface PriceSource {
  url: string;
  date?: string;
}

export function sanitizeNodes(raw: unknown, imageCount: number, depth = 0, ctx?: { sources?: PriceSource[]; query?: string }): CardNode[] {
  if (depth > MAX_DEPTH) return [];
  return arr(raw).map((n) => sanitizeNode(n, imageCount, depth, ctx)).filter((n): n is CardNode => !!n);
}

function sanitizeNode(raw: unknown, imageCount: number, depth: number, ctx?: { sources?: PriceSource[]; query?: string }): CardNode | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const n = raw as Raw;
  const kids = () => sanitizeNodes(n.children, imageCount, depth + 1, ctx);
  const ref = (v: unknown) => {
    const i = num(v);
    return i !== undefined && i >= 0 && i < imageCount ? Math.floor(i) : undefined;
  };
  const type = n.type as CardNode['type'];

  switch (type) {
    case 'stack': {
      const children = kids();
      return children.length ? { type, children, direction: oneOf(n.direction, ['row', 'col'] as const), gap: oneOf(n.gap, ['sm', 'md', 'lg'] as const), align: oneOf(n.align, ['start', 'center', 'end', 'between'] as const), wrap: n.wrap === true } : undefined;
    }
    case 'grid': {
      const children = kids();
      const cols = oneOf(num(n.cols), [2, 3, 4] as const) ?? 2;
      return children.length ? { type, cols, children, gap: oneOf(n.gap, ['sm', 'md', 'lg'] as const) } : undefined;
    }
    case 'section': {
      const children = kids();
      return children.length ? { type, children, title: str(n.title, 80), icon: icon(n.icon), tone: tone(n.tone) } : undefined;
    }
    case 'scroller': {
      const children = kids();
      return children.length ? { type, children } : undefined;
    }
    case 'tabs': {
      const tabs = arr(n.tabs)
        .map((t) => ({ label: str((t as Raw)?.label, 40) ?? '', children: sanitizeNodes((t as Raw)?.children, imageCount, depth + 1, ctx) }))
        .filter((t) => t.label && t.children.length);
      return tabs.length ? { type, tabs } : undefined;
    }
    case 'divider':
      return { type };
    case 'hero': {
      const label = str(n.label, 80);
      // A hero written like a heading ({"title": "Anker Soundcore Space Q45", "subtitle": "…"}) leads with its title.
      const measure = valueUnit(str(n.value, 120) ?? str(n.title, 120), str(n.unit, 200));
      const value = measure.value;
      const captionText = typeof n.caption === 'string' ? n.caption : n.value === undefined && typeof n.subtitle === 'string' ? n.subtitle : undefined;
      // Repair before markup cleanup. An unmatched quote is removed, and the decimal it was holding goes with the signal.
      const said = captionText !== undefined ? str(completeCutDecimal(captionText, [value, label]), 200) : undefined;
      // "of total energy intake" is what the figure is a share of. It reads in the caption, never cut to fit as a unit.
      const caption = measure.phrase ? [measure.phrase[0]!.toUpperCase() + measure.phrase.slice(1), said].filter(Boolean).join(' · ') : said;
      return value ? { type, value, unit: measure.unit, label, caption, icon: icon(n.icon), tone: tone(n.tone) } : undefined;
    }
    case 'heading': {
      const text = str(n.text, 160);
      return text ? { type, text, eyebrow: str(n.eyebrow, 60), level: oneOf(num(n.level), [1, 2, 3] as const) } : undefined;
    }
    case 'text': {
      // A text node keyed like a tile ({"type":"text","value":"…"}) still carries its sentence.
      const text = str(n.text, 1200) ?? str(n.value, 1200) ?? str(n.content, 1200);
      return text ? { type, text, tone: tone(n.tone), size: oneOf(n.size, ['sm', 'md', 'lg'] as const) } : undefined;
    }
    case 'stat': {
      const label = str(n.label, 60);
      const value = str(n.value, 40);
      const image = str(n.image, 500);
      return label && value ? { type, label, ...statUnit(value, str(n.unit, 200)), icon: icon(n.icon), delta: str(n.delta, 30), trend: oneOf(n.trend, ['up', 'down', 'flat'] as const), image: image && /^https:\/\//i.test(image) ? image : undefined } : undefined;
    }
    case 'tile': {
      const label = str(n.label, 60);
      return label ? { type, label, value: str(n.value, 40), sub: str(n.sub, 80), icon: icon(n.icon), imageRef: ref(n.imageRef), imageQuery: str(n.imageQuery, 80), active: n.active === true, source: source(n.source) } : undefined;
    }
    case 'keyvalue': {
      const items = arr(n.items).map((i) => ({ label: str((i as Raw)?.label, 60) ?? '', value: str((i as Raw)?.value, 160) ?? '', icon: icon((i as Raw)?.icon) })).filter((i) => i.label && i.value);
      return items.length ? { type, items } : undefined;
    }
    case 'list': {
      const items = arr(n.items)
        .map((i) => (typeof i === 'string' ? { text: i } : { text: str((i as Raw)?.text, 300) ?? '', icon: icon((i as Raw)?.icon), meta: str((i as Raw)?.meta, 60), imageRef: ref((i as Raw)?.imageRef), imageQuery: str((i as Raw)?.imageQuery, 80), source: source((i as Raw)?.source) }))
        .filter((i) => i.text);
      return items.length ? { type, items, style: oneOf(n.style, ['bullet', 'check', 'number', 'icon', 'media'] as const) } : undefined;
    }
    case 'chart': {
      const data = arr(n.data)
        .map((d) => ({ label: str((d as Raw)?.label, 24) ?? '', value: num((d as Raw)?.value) }))
        .filter((d): d is { label: string; value: number } => !!d.label && d.value !== undefined);
      return data.length >= 2 ? { type, data, kind: oneOf(n.kind, ['bar', 'hbar', 'line', 'area', 'pie'] as const) ?? 'bar', title: str(n.title, 80), unit: str(n.unit, 20) } : undefined;
    }
    case 'progress': {
      const label = str(n.label, 80);
      const value = num(n.value);
      return label && value !== undefined ? { type, label, value: Math.max(0, Math.min(100, value)), caption: str(n.caption, 80) } : undefined;
    }
    case 'rating': {
      const value = num(n.value);
      return value !== undefined ? { type, value, max: num(n.max) ?? 5, label: str(n.label, 60) } : undefined;
    }
    case 'table': {
      // Header cells written as "cols" or "headers" are still the header.
      const columns = strings(Array.isArray(n.columns) ? n.columns : Array.isArray(n.cols) ? n.cols : n.headers, 40);
      const rows = arr(n.rows).map((r) => strings(r, 120)).filter((r) => r.length);
      return columns.length && rows.length ? { type, columns, rows, highlight: num(n.highlight) } : undefined;
    }
    case 'timeline': {
      const items = arr(n.items).map((i) => ({ when: str((i as Raw)?.when, 30) ?? '', title: str((i as Raw)?.title, 120) ?? '', text: str((i as Raw)?.text, 240), source: source((i as Raw)?.source) })).filter((i) => i.when && i.title);
      return items.length ? { type, items } : undefined;
    }
    case 'steps': {
      const items = arr(n.items).map((i) => (typeof i === 'string' ? { title: i } : { title: str((i as Raw)?.title, 120) ?? '', detail: str((i as Raw)?.detail, 300) })).filter((i) => i.title);
      return items.length ? { type, items } : undefined;
    }
    case 'diagram':
      return readDiagram(n);
    case 'proscons': {
      const pros = strings(n.pros);
      const cons = strings(n.cons);
      return pros.length || cons.length ? { type, pros, cons } : undefined;
    }
    case 'badges': {
      const items = strings(n.items, 40);
      return items.length ? { type, items } : undefined;
    }
    case 'quote': {
      const text = str(n.text, 400);
      return text ? { type, text, source: str(n.source, 80) } : undefined;
    }
    case 'callout': {
      const text = str(n.text, 400);
      return text ? { type, text, title: str(n.title, 80), tone: tone(n.tone), icon: icon(n.icon) } : undefined;
    }
    case 'links': {
      const items = arr(n.items)
        .map((i) => (typeof i === 'number' ? { source: i } : { source: source((i as Raw)?.source ?? (i as Raw)?.ref) ?? 0, label: str((i as Raw)?.label, 100), note: str((i as Raw)?.note, 80) }))
        .filter((i) => i.source >= 1);
      return items.length ? { type, items } : undefined;
    }
    case 'video': {
      const s = source(n.source ?? n.ref);
      return s ? { type, source: s, caption: str(n.caption, 120) } : undefined;
    }
    case 'draft': {
      const text = str(n.text, 4000);
      return text ? { type, text, label: str(n.label, 60) } : undefined;
    }
    case 'code': {
      const code = typeof n.code === 'string' ? n.code.replace(/^\n+|\s+$/g, '').slice(0, 6000) : '';
      return code ? { type, code, lang: str(n.lang, 24)?.toLowerCase() } : undefined;
    }
    case 'image': {
      const r = ref(n.ref);
      const query = str(n.query, 80);
      return r !== undefined || query ? { type, ref: r, query: r === undefined ? query : undefined, caption: str(n.caption, 120), aspect: oneOf(n.aspect, ['wide', 'square', 'tall'] as const) } : undefined;
    }
    case 'gallery': {
      const refs = arr(n.refs).map(ref).filter((r): r is number => r !== undefined);
      const query = str(n.query, 80);
      return refs.length || query ? { type, refs, query: refs.length ? undefined : query } : undefined;
    }
    case 'profile': {
      const name = str(n.name, 100);
      const facts = arr(n.facts).map((f) => ({ label: str((f as Raw)?.label, 40) ?? '', value: str((f as Raw)?.value, 120) ?? '' })).filter((f) => f.label && f.value);
      const subtitle = str(n.subtitle, 120);
      return name ? { type, name, subtitle: subtitle ? dropFalsePlace(subtitle) || undefined : undefined, imageRef: ref(n.imageRef), imageQuery: str(n.imageQuery, 80), facts } : undefined;
    }
    case 'actions': {
      const items = arr(n.items)
        .map((i) => {
          const label = str((i as Raw)?.label, 40) ?? '';
          const kind = oneOf((i as Raw)?.kind, ['search', 'ask', 'refine'] as const);
          const raw = str((i as Raw)?.query, 200) ?? '';
          const query = kind === 'refine' || !label || !raw ? raw : actionQuery(label, raw);
          return { label, query, icon: icon((i as Raw)?.icon), kind };
        })
        .filter((i) => i.label && i.query);
      return items.length ? { type, items } : undefined;
    }
    case 'choices': {
      const options = arr(n.options)
        .map((o) => ({ label: str((o as Raw)?.label, 40) ?? '', prompt: str((o as Raw)?.prompt, 200) ?? '', selected: (o as Raw)?.selected === true }))
        .filter((o) => o.label && o.prompt);
      return options.length >= 2 ? { type, options, label: str(n.label, 60) } : undefined;
    }
    case 'slider': {
      const label = str(n.label, 60);
      const prompt = str(n.prompt, 200);
      const min = num(n.min);
      const max = num(n.max);
      if (!label || !prompt?.includes('{value}') || min === undefined || max === undefined || max <= min) return undefined;
      const value = Math.min(max, Math.max(min, num(n.value) ?? min));
      return { type, label, prompt, min, max, value, step: num(n.step), unit: str(n.unit, 16) };
    }
    case 'scaler': {
      const label = str(n.label, 60);
      const base = num(n.base);
      const min = num(n.min);
      const max = num(n.max);
      const items = arr(n.items)
        .map((i) => ({ name: str((i as Raw)?.name, 80) ?? '', amount: num((i as Raw)?.amount), unit: str((i as Raw)?.unit, 20) }))
        .filter((i): i is { name: string; amount: number; unit: string | undefined } => !!i.name && i.amount !== undefined && i.amount > 0);
      if (!label || !base || base <= 0 || min === undefined || max === undefined || max <= min || !items.length) return undefined;
      const value = num(n.value);
      return { type, label, base, value: value === undefined ? undefined : Math.min(max, Math.max(min, value)), min, max, step: num(n.step), unit: str(n.unit, 20), items };
    }
    case 'pricing':
      return sanitizePricing(n, ctx);
    case 'accordion': {
      const items = arr(n.items).map((i) => ({ title: str((i as Raw)?.title, 120) ?? '', text: str((i as Raw)?.text, 800) ?? '' })).filter((i) => i.title && i.text);
      return items.length ? { type, items } : undefined;
    }
    case 'reveal': {
      const items = arr(n.items).map((i) => ({ front: str((i as Raw)?.front, 200) ?? '', back: str((i as Raw)?.back, 400) ?? '' })).filter((i) => i.front && i.back);
      return items.length ? { type, items } : undefined;
    }
    case 'citations': {
      const refs = arr(n.refs).map(num).filter((r): r is number => r !== undefined && r >= 1).slice(0, 8);
      return refs.length ? { type, refs } : undefined;
    }
    case 'slot':
    // Only the server builds tickers, from a quote feed.
    case 'ticker':
      return undefined;
    default: {
      // Model output may contain types outside the grammar; they are dropped at runtime.
      const exhaustive: never = type;
      void exhaustive;
      return undefined;
    }
  }
}

function wholeSeats(v: unknown, max = 10000): number | undefined {
  const n = num(v);
  if (n === undefined || n < 0 || n > max) return undefined;
  return Math.round(n);
}

/** Resolves a source number or URL to a search result. Amounts whose URL is not in the results are dropped. */
function groundPrice(raw: unknown, sources: PriceSource[] | undefined): Price | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const p = raw as Raw;
  const unit = oneOf(p.unit, ['seat', 'flat'] as const satisfies readonly PriceUnit[]);
  const period = oneOf(p.period, ['month', 'year'] as const satisfies readonly PricePeriod[]);
  const billing = oneOf(p.billing, ['monthly', 'annual'] as const satisfies readonly BillingBasis[]);
  if (!unit || !period || !billing) return undefined;
  const amount = num(p.amount);
  const idx = source(p.source);
  let hit: PriceSource | undefined;
  if (idx && sources?.[idx - 1]) hit = sources[idx - 1];
  else if (typeof p.sourceUrl === 'string' && sources) hit = sources.find((s) => sameSource(s.url, p.sourceUrl as string));
  const minSeats = wholeSeats(p.minSeats, 100000);
  const included = wholeSeats(p.includedSeats, 100000);
  const currency = str(p.currency, 3)?.toUpperCase();
  const price: Price = {
    currency: currency && /^[A-Z]{3}$/.test(currency) ? currency : 'USD',
    unit,
    period,
    billing,
    minSeats: minSeats && minSeats >= 1 ? minSeats : undefined,
    includedSeats: included,
    sourceUrl: hit?.url,
    asOf: hit ? priceAsOf(hit.date) : undefined,
  };
  if (hit && amount !== undefined && amount >= 0) price.amount = amount;
  return price;
}

function sanitizePricing(n: Raw, ctx?: { sources?: PriceSource[]; query?: string }): CardNode | undefined {
  const plans = arr(n.plans).flatMap((raw) => {
    if (!raw || typeof raw !== 'object') return [];
    const plan = raw as Raw;
    const name = str(plan.name, 80)?.replace(/\s+(?:monthly|annual|yearly|per month|per year|a month|a year)$/i, '').trim();
    if (!name) return [];
    const listed = arr(plan.prices);
    if (plan.monthly) listed.push({ ...(plan.monthly as Raw), billing: (plan.monthly as Raw).billing ?? 'monthly' });
    if (plan.annual) listed.push({ ...(plan.annual as Raw), billing: (plan.annual as Raw).billing ?? 'annual' });
    const prices = listed.map((p) => groundPrice(p, ctx?.sources)).filter((p): p is Price => !!p);
    return prices.length ? [{ name, note: str(plan.note, 120), prices }] : [];
  });
  if (!plans.length) return undefined;
  const inferred = ctx?.query ? inferSeats(ctx.query) : undefined;
  let min = Math.max(1, wholeSeats(n.min, 500) ?? 1);
  if (inferred != null && inferred < min) min = inferred;
  let max = wholeSeats(n.max, 500) ?? Math.max(50, inferred ?? 1);
  const asked = inferred ?? wholeSeats(n.seats, 10000) ?? 1;
  if (asked > max) max = Math.min(500, asked);
  if (max < min) max = min;
  const seats = Math.min(max, Math.max(min, asked));
  const bases = new Set(plans.flatMap((p) => p.prices.map((price) => price.billing)));
  const billing = oneOf(n.billing, ['monthly', 'annual'] as const) ?? (bases.has('annual') ? 'annual' : 'monthly');
  return { type: 'pricing', label: str(n.label, 60), seats, min, max, billing, plans };
}

export function sanitizeCard(raw: unknown, imageCount: number, fallbackTitle: string): AnswerCard {
  const c = (raw && typeof raw === 'object' ? raw : {}) as Raw;
  return {
    title: withoutRepeatedLead(str(c.title, 120) ?? fallbackTitle),
    subtitle: (() => {
      const subtitle = str(c.subtitle, 160);
      return subtitle ? dropFalsePlace(subtitle) || undefined : undefined;
    })(),
    icon: icon(c.icon),
    accent: tone(c.accent),
    body: sanitizeNodes(c.body, imageCount),
  };
}
