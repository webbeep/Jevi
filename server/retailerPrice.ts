import type { CardNode } from '../shared/card';
import type { ClaimSource } from './claims';

/** Stores a card names beside a price, and the sites that are theirs. */
const RETAILERS: readonly (readonly [RegExp, readonly string[]])[] = [
  [/\bamazon\b/i, ['amazon.com']],
  [/\bbest ?buy\b/i, ['bestbuy.com']],
  [/\bwalmart\b/i, ['walmart.com']],
  [/\bTarget\b/, ['target.com']],
  [/\bcostco\b/i, ['costco.com']],
  [/\bebay\b/i, ['ebay.com']],
  [/\bnewegg\b/i, ['newegg.com']],
  [/\bb ?& ?h\b|\bb&h photo\b/i, ['bhphotovideo.com']],
  [/\bgamestop\b/i, ['gamestop.com']],
  [/\bmacy'?s\b/i, ['macys.com']],
];

const AMOUNT = /\$\s?\d{1,3}(?:,\d{3})*(?:\.\d{2})?/g;
const value = (raw: string) => Number(raw.replace(/[^0-9.]/g, ''));
const cites = (text: string) => [...text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));

function retailerOf(label: string): (typeof RETAILERS)[number] | undefined {
  return RETAILERS.find(([name]) => name.test(label));
}

const BILLING_TAIL = /\s+(?:monthly|annual|yearly|per month|per year|a month|a year)$/i;
const BILLING_WORD = /^(?:monthly|annual|yearly|per month|per year|a month|a year)(?:\s+plan)?$/i;
const GLUED_LABEL = /^(?:(?:education|student|music|video|games|game|kids|family|basic|standard|premium|individual|retail)\s+)?(?:monthly|annual|yearly|per month|per year|a month|a year)(?:\s+plan)?$/i;
const GENERIC_PLAN = /^(?:education|student|music|video|games|game|kids|family|basic|standard|premium|individual|retail|monthly|annual|yearly)$/i;
const SKIP_PHRASE = /^(?:the|for|pay|or|with|new|per|usd|plan|plans|price|starting|today|and|from)$/i;

/** The page's own name, when it is a product and not the encyclopedia article for the store. */
function productTitle(source: ClaimSource | undefined): string | undefined {
  if (!source || /wikipedia\.org$/i.test(source.domain ?? '')) return undefined;
  const raw = (source.stated ?? '').split('\n')[0]?.trim() ?? '';
  if (!raw) return undefined;
  const head = raw.replace(/^amazon\.com:\s*/i, '').split(/\s+[|\-–—]\s+/)[0]?.trim() ?? '';
  if (!head || head.length < 3 || head.length > 48) return undefined;
  if (/^(amazon|wikipedia|amazon\.com)$/i.test(head)) return undefined;
  return head;
}

function amountWindow(text: string, shown: string): string | undefined {
  const num = shown.replace(/[^0-9.]/g, '');
  if (!num) return undefined;
  const re = new RegExp(`\\$\\s?${num.replace(/\./g, '\\.')}\\b`);
  const match = re.exec(text);
  if (!match || match.index === undefined) return undefined;
  return text.slice(Math.max(0, match.index - 120), match.index + 120);
}

/** The period the page states for this amount. A 6-month term wins over a nearby "per month". */
function statedTerm(text: string): { months?: number; yearly?: boolean; monthly?: boolean } {
  const multi = text.match(/\b(\d+)\s*-?\s*(?:months|month|mos|mo)\b/i);
  if (multi && Number(multi[1]) > 1) return { months: Number(multi[1]) };
  if (/\b(?:per year|a year|\/yr\b|annually|billed yearly)\b/i.test(text)) return { yearly: true };
  if (/\b(?:per month|a month|\/mo\b|monthly)\b/i.test(text)) return { monthly: true };
  return {};
}

/** A product name sitting next to this amount, not a category or a billing word. */
function productNear(text: string): string | undefined {
  for (const line of text.split(/\n+/)) {
    const matches = line.matchAll(/\b((?:[A-Z]|[a-z][A-Z])[A-Za-z0-9+]+(?:[ \t]+(?:[A-Z0-9][A-Za-z0-9+]*|\d+[A-Za-z]?)){0,4})(?![A-Za-z0-9])/g);
    for (const match of matches) {
      const phrase = match[1]!.trim().replace(/^(?:Buy|Get|Shop|Order)\s+/, '');
      if (phrase.length < 3 || phrase.length > 48) continue;
      if (GENERIC_PLAN.test(phrase) || BILLING_WORD.test(phrase) || GLUED_LABEL.test(phrase) || SKIP_PHRASE.test(phrase)) continue;
      if (phrase.split(/[ \t]+/).every((word) => SKIP_PHRASE.test(word) || GENERIC_PLAN.test(word))) continue;
      return phrase;
    }
  }
  return undefined;
}

function usableProduct(name: string | undefined): string | undefined {
  if (!name) return undefined;
  const stripped = name.replace(/^(?:Buy|Get|Shop|Order)\s+/, '');
  if (GENERIC_PLAN.test(stripped) || BILLING_WORD.test(stripped) || GLUED_LABEL.test(stripped)) return undefined;
  return stripped;
}

/**
 * A billing word glued to a category ("Education monthly", or a bare "Monthly") is not the product.
 * The label names the product beside this amount, and the period that amount is billed on.
 * It stays when the cited page uses that same phrase for this amount.
 */
function honestPriceLabel(label: string, shown: string | undefined, source: ClaimSource | undefined, sub?: string): string {
  if (!shown || !/[$€£]\s?\d/.test(shown)) return label;
  const corpus = `${source?.stated ?? ''}\n${source?.text ?? ''}`;
  const around = amountWindow(corpus, shown);
  const window = `${around ?? ''} ${sub ?? ''}`;
  const term = statedTerm(window);
  const glued = BILLING_WORD.test(label.trim()) || GLUED_LABEL.test(label.trim());
  const saysMonthly = /\b(?:monthly|per month|a month)\b/i.test(label);
  const saysYearly = /\b(?:annual|yearly|per year|a year)\b/i.test(label);
  const contradicts = (!!term.months && (saysMonthly || saysYearly)) || (saysMonthly && !!term.yearly) || (saysYearly && !!term.monthly);
  const windowSaysLabel = !!around && around.toLowerCase().includes(label.trim().toLowerCase());
  if (!glued && !contradicts) return label;
  if (windowSaysLabel && !contradicts) return label;
  const product = (around ? usableProduct(productNear(around)) : undefined) || (around ? usableProduct(productTitle(source)) : undefined);
  if (term.months) return product ? `${product}, ${term.months} months` : `${term.months} months`;
  if (product) return product;
  if (GLUED_LABEL.test(label.trim()) && term.monthly) return 'Monthly';
  if (GLUED_LABEL.test(label.trim()) && term.yearly) return 'Yearly';
  return label;
}

/**
 * The page states this store's price: it is the store's own page and shows the amount, or its text names the store
 * within a short span of the amount ("Apple AirPods Pro 3 at Amazon — $199"). A spec page cited for "Amazon $199"
 * does not state it.
 */
function statesStorePrice(store: (typeof RETAILERS)[number], amount: number, source: ClaimSource | undefined): boolean {
  if (!source) return false;
  const text = `${source.stated ?? ''} ${source.text}`;
  const host = (source.domain ?? '').toLowerCase().replace(/^www\./, '');
  const amounts = [...text.matchAll(AMOUNT)];
  const hit = amounts.filter((m) => Math.abs(value(m[0]) - amount) < 0.005);
  if (!hit.length) return false;
  if (store[1].some((domain) => host === domain || host.endsWith(`.${domain}`))) return true;
  return hit.some((m) => store[0].test(text.slice(Math.max(0, (m.index ?? 0) - 120), (m.index ?? 0) + 120)));
}

/** Any page that states this store's price; the first one, as the citation the price moves to. */
function storeSource(store: (typeof RETAILERS)[number], amount: number, sources: readonly ClaimSource[]): ClaimSource | undefined {
  return sources.find((source) => statesStorePrice(store, amount, source));
}

/** A billing label on any price cell names the product and the period, including cards that are not a shopping list. */
export function relabelPrices(node: CardNode, sources: readonly ClaimSource[]): CardNode {
  switch (node.type) {
    case 'tile': {
      const source = sources.find((item) => item.n === node.source);
      const label = honestPriceLabel(node.label, node.value, source, node.sub);
      return label === node.label ? node : { ...node, label };
    }
    case 'keyvalue': {
      const items = node.items.map((item) => {
        const label = honestPriceLabel(item.label, item.value, undefined);
        return label === item.label ? item : { ...item, label };
      });
      return items.some((item, index) => item !== node.items[index]) ? { ...node, items } : node;
    }
    case 'table': {
      const rows = node.rows.map((row) => {
        const label = honestPriceLabel(row[0] ?? '', row.slice(1).join(' '), undefined);
        return label === (row[0] ?? '') ? row : [label, ...row.slice(1)];
      });
      return rows.some((row, index) => row !== node.rows[index]) ? { ...node, rows } : node;
    }
    case 'stack':
    case 'grid':
    case 'section':
    case 'scroller': {
      const children = node.children.map((child) => relabelPrices(child, sources));
      return children.some((child, index) => child !== node.children[index]) ? { ...node, children } as CardNode : node;
    }
    case 'tabs': {
      const tabs = node.tabs.map((tab) => ({ ...tab, children: tab.children.map((child) => relabelPrices(child, sources)) }));
      const same = tabs.every((tab, index) => tab.children.every((child, childIndex) => child === node.tabs[index]?.children[childIndex]));
      return same ? node : { ...node, tabs };
    }
    default:
      return node;
  }
}

/** A store's price on the card stays only when a page states it for that store. Otherwise the price goes, and an
 * entry left with nothing but the store's name goes with it. */
export function keepStorePrices(node: CardNode, sources: readonly ClaimSource[]): CardNode | undefined {
  const supported = (label: string, text: string, cited: number | undefined): { ok: boolean; n?: number } => {
    const store = retailerOf(label);
    const amounts = text.match(AMOUNT);
    if (!store || !amounts) return { ok: true };
    const amount = value(amounts[0]!);
    const named = [cited, ...cites(text)].filter((n): n is number => typeof n === 'number');
    if (named.some((n) => statesStorePrice(store, amount, sources.find((source) => source.n === n)))) return { ok: true };
    const elsewhere = storeSource(store, amount, sources);
    return elsewhere ? { ok: true, n: elsewhere.n } : { ok: false };
  };
  switch (node.type) {
    case 'tile': {
      // "Resale $94.76 · Used, eBay listing": the store can be named under the label too.
      const check = supported(`${node.label} ${node.sub ?? ''}`, `${node.value ?? ''} ${node.sub ?? ''}`, node.source);
      if (!check.ok) return undefined;
      const source = sources.find((item) => item.n === (check.n ?? node.source));
      const label = honestPriceLabel(node.label, node.value, source, node.sub);
      if (label === node.label && !(check.n && check.n !== node.source)) return node;
      return { ...node, label, ...(check.n && check.n !== node.source ? { source: check.n } : {}) };
    }
    case 'list': {
      const items = node.items.filter((item) => supported(item.text, `${item.meta ?? ''} ${item.text}`, item.source).ok);
      if (items.length === node.items.length) return node;
      return items.length ? { ...node, items } : undefined;
    }
    case 'keyvalue': {
      const items = node.items.flatMap((item) => {
        const check = supported(item.label, item.value, undefined);
        if (!check.ok) return [];
        const source = sources.find((entry) => entry.n === check.n);
        const label = honestPriceLabel(item.label, item.value, source);
        return label === item.label ? [item] : [{ ...item, label }];
      });
      if (items.length === node.items.length && items.every((item, index) => item === node.items[index])) return node;
      return items.length ? { ...node, items } : undefined;
    }
    case 'table': {
      const rows = node.rows.flatMap((row) => {
        const check = supported(row[0] ?? '', row.slice(1).join(' '), undefined);
        if (!check.ok) return [];
        const source = sources.find((entry) => entry.n === check.n);
        const label = honestPriceLabel(row[0] ?? '', row.slice(1).join(' '), source);
        return label === (row[0] ?? '') ? [row] : [[label, ...row.slice(1)]];
      });
      if (rows.length === node.rows.length && rows.every((row, index) => row === node.rows[index])) return node;
      return rows.length ? { ...node, rows } : undefined;
    }
    case 'stack':
    case 'grid':
    case 'section':
    case 'scroller': {
      const children = node.children.map((child) => keepStorePrices(child, sources)).filter((child): child is CardNode => !!child);
      if (children.length === node.children.length && children.every((child, i) => child === node.children[i])) return node;
      return children.length ? ({ ...node, children } as CardNode) : undefined;
    }
    case 'tabs': {
      const tabs = node.tabs.map((tab) => ({ ...tab, children: tab.children.map((child) => keepStorePrices(child, sources)).filter((child): child is CardNode => !!child) }));
      return tabs.every((tab, i) => tab.children.length === node.tabs[i]!.children.length && tab.children.every((child, j) => child === node.tabs[i]!.children[j])) ? node : { ...node, tabs };
    }
    default:
      return node;
  }
}
