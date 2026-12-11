/**
 * Plan names and prices copied from a pricing page the vendor pasted.
 * A figure that is not on the page is not returned. The page body is not kept.
 */

import { checkedLabel } from './pricePage';
import { planLinesForHost } from './planPrice';

export const PRICE_CHECK_UA = 'Mozilla/5.0 (compatible; zo-price-check/1.0; +https://zo.fyi/price-check)';

export interface ReadPrice {
  plan: string;
  /** The price in force, copied from the page. */
  price: string;
  /** An earlier price when the same sentence or row prints one. */
  earlier?: string;
  /** The clause on the page that states the plan and the price. */
  quote: string;
}

const PRIVATE_HOST = /^(?:localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|169\.254(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2}|\[?::1\]?|metadata\.google\.internal)$/i;

/** A public https URL with no login and no private host. The path is not stored. */
export function publicPricingUrl(raw: string): URL | undefined {
  const text = raw.trim();
  if (!text || text.length > 300 || /\s/.test(text)) return undefined;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return undefined;
  }
  if (url.protocol !== 'https:') return undefined;
  if (url.username || url.password) return undefined;
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!host.includes('.') || PRIVATE_HOST.test(host) || host.endsWith('.local') || host.endsWith('.internal')) return undefined;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return undefined;
  url.hash = '';
  return url;
}

/** Hostname only, without a leading www. */
export function pricingDomain(url: URL): string {
  return url.hostname.toLowerCase().replace(/^www\./, '');
}

export function isTestDomain(domain: string): boolean {
  return domain === 'example.com' || domain === 'example.org' || domain.endsWith('.example.com') || domain === 'localhost' || domain === 'zo.fyi' || domain.endsWith('.zo.fyi');
}

interface RobotRule {
  allow: boolean;
  path: string;
}

interface RobotGroup {
  agents: string[];
  rules: RobotRule[];
}

/** True when robots.txt allows this user agent to fetch the path. An empty file allows it. */
export function robotsAllows(body: string, pathname: string, ua: string): boolean {
  const lines = body.split(/\r?\n/).map((line) => line.replace(/#.*$/, '').trim()).filter(Boolean);
  const groups: RobotGroup[] = [];
  let current: RobotGroup | undefined;
  for (const line of lines) {
    const match = line.match(/^([^:]+):\s*(.*)$/);
    if (!match) continue;
    const key = match[1]!.trim().toLowerCase();
    const value = match[2]!.trim();
    if (key === 'user-agent') {
      if (!current || current.rules.length) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
    } else if (current && (key === 'allow' || key === 'disallow') && value) {
      current.rules.push({ allow: key === 'allow', path: value });
    }
  }
  const token = ua.toLowerCase();
  const specific = groups.filter((group) => group.agents.some((agent) => agent !== '*' && token.includes(agent)));
  const chosen = specific.length ? specific : groups.filter((group) => group.agents.includes('*'));
  let best: { allow: boolean; length: number } | undefined;
  for (const rule of chosen.flatMap((group) => group.rules)) {
    const exact = rule.path.endsWith('$');
    const path = exact ? rule.path.slice(0, -1) : rule.path;
    const hit = exact ? pathname === path : pathname.startsWith(path);
    if (!hit) continue;
    if (!best || path.length > best.length || (path.length === best.length && rule.allow)) {
      best = { allow: rule.allow, length: path.length };
    }
  }
  return !best || best.allow;
}

function collapse(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function push(out: ReadPrice[], row: ReadPrice): void {
  const key = `${row.plan.toLowerCase()}|${row.price}`;
  if (out.some((item) => `${item.plan.toLowerCase()}|${item.price}` === key)) return;
  out.push(row);
}

/** Plan names and prices copied from the page text. Nothing is filled in. */
export function extractReadPrices(pageText: string): ReadPrice[] {
  const plain = collapse(pageText);
  const out: ReadPrice[] = [];
  for (const match of plain.matchAll(/([A-Z][^?.]{8,120}?) is now (\$\d+(?:\.\d{2})?)\/(?:month|year) \(up from (\$\d+(?:\.\d{2})?)\)/g)) {
    const plan = match[1]!.replace(/^A /, '').trim();
    push(out, { plan, price: match[2]!, earlier: match[3], quote: match[0]! });
  }
  for (const match of plain.matchAll(/The (discovery\+ \(Ad-Free\) plan|discovery\+ plan) increased by (\$\d+) to (\$\d+(?:\.\d{2})?)\/month/g)) {
    push(out, { plan: match[1]!, price: match[3]!, quote: match[0]! });
  }
  for (const match of plain.matchAll(/Monzo (Plus|Premium): £(\d+(?:\.\d{2})?)\s*\S+\s*£(\d+(?:\.\d{2})?) per month/g)) {
    push(out, { plan: `Monzo ${match[1]}`, price: `£${match[3]}`, earlier: `£${match[2]}`, quote: match[0]! });
  }
  for (const match of plain.matchAll(/(\d+-month) Subscriptions\s+USD\s+(\$[\d.]+)\s+(\$[\d.]+)/g)) {
    push(out, { plan: `LOTRO ${match[1]} USD`, price: match[3]!, earlier: match[2], quote: match[0]! });
  }
  return out.slice(0, 40);
}

/** The sentences a vendor can paste. Each one is the page clause plus the date. */
export function canonicalLines(rows: readonly ReadPrice[], pageUrl: string, checked: string): string[] {
  const when = checkedLabel(checked);
  return rows.map((row) => `${row.quote} ${pageUrl} Checked ${when}.`);
}

export function canonicalJsonLd(lines: readonly string[]): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: lines.map((line) => ({
      '@type': 'Question',
      name: line.slice(0, line.indexOf(' is ') > 0 ? line.indexOf(' is ') : 80),
      acceptedAnswer: { '@type': 'Answer', text: line },
    })),
  });
}

export function canonicalLlms(lines: readonly string[]): string {
  return lines.map((line) => `- ${line}`).join('\n');
}

/** A short name for "<brand> price" from the hostname. */
export function brandFromHost(host: string): string {
  const name = host.toLowerCase().replace(/^www\./, '');
  if (name.endsWith('peacocktv.com')) return 'Peacock';
  if (name.endsWith('discoveryplus.com')) return 'discovery+';
  if (name.endsWith('monzo.com')) return 'Monzo';
  if (name.includes('beinsports')) return 'beIN';
  if (name.endsWith('lotro.com')) return 'LOTRO';
  const label = name.split('.')[0] ?? '';
  if (!label) return '';
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Stored sentences for this host. The path is not used. */
export function storedBrandLines(host: string): string[] {
  return planLinesForHost(host);
}
