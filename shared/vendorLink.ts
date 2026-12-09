import type { AnswerCard, CardNode } from './card';
import { citedFigure } from './citedFigure';

const AFFILIATE = /^(?:utm_|aff|affiliate|ref|tag|irclickid|clickid|partner|coupon|irgwc|awc|ranmid|raneaid|ransiteid|fbclid|gclid|msclkid|mc_|campaign)/i;
const RANGE = /\$\s?\d[\d,]*(?:\.\d+)?\s*[–—-]\s*\$?\s?\d/;

/** The vendor address with affiliate parameters removed. The path stays. */
export function plainVendorUrl(raw: string): string | undefined {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return undefined;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
  for (const key of [...url.searchParams.keys()]) {
    if (AFFILIATE.test(key)) url.searchParams.delete(key);
  }
  url.hash = '';
  return url.toString();
}

export function vendorHost(raw: string): string | undefined {
  const plain = plainVendorUrl(raw);
  if (!plain) return undefined;
  try {
    return new URL(plain).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return undefined;
  }
}

function citationUrls(nodes: readonly CardNode[], results: readonly { url?: string }[]): string[] {
  const refs: number[] = [];
  const walk = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    const row = value as { type?: unknown; refs?: unknown; source?: unknown };
    if (row.type === 'citations' && Array.isArray(row.refs)) {
      for (const ref of row.refs) if (typeof ref === 'number' && ref >= 1) refs.push(ref);
    }
    if (typeof row.source === 'number' && row.source >= 1) refs.push(row.source);
    for (const child of Object.values(row)) walk(child);
  };
  walk(nodes);
  const urls: string[] = [];
  for (const ref of refs) {
    const url = results[ref - 1]?.url;
    if (typeof url === 'string' && /^https?:\/\//.test(url)) urls.push(url);
  }
  return urls;
}

/**
 * The cited dollar's vendor page. A range is not one price.
 * This is a link beside the card, not part of the answer.
 */
function hasRange(value: unknown): boolean {
  if (typeof value === 'string') return RANGE.test(value);
  if (Array.isArray(value)) return value.some(hasRange);
  if (!value || typeof value !== 'object') return false;
  return Object.values(value).some(hasRange);
}

export function citedBuyingLink(card: AnswerCard, results: readonly { url?: string }[]): { url: string; vendor: string } | undefined {
  const figure = citedFigure(card);
  if (!figure || !figure.includes('$')) return undefined;
  if (RANGE.test(figure) || hasRange(card.body)) return undefined;
  for (const raw of citationUrls(card.body, results)) {
    const url = plainVendorUrl(raw);
    const vendor = url ? vendorHost(url) : undefined;
    if (url && vendor) return { url, vendor };
  }
  return undefined;
}

function safeToken(value: string, pattern: RegExp): string {
  return value.toLowerCase().replace(pattern, '').slice(0, 80);
}

/** The click beacon for a price page. It sends the slug and the host, not the question. */
export function vendorClickScript(slug: string, vendor: string, where: 'price' | 'cards' = 'price'): string {
  const payload = JSON.stringify({
    name: 'vendor_click',
    props: { slug: safeToken(slug, /[^a-z0-9-]/g), vendor: safeToken(vendor, /[^a-z0-9.-]/g), where },
  });
  return `<script>document.getElementById('go-vendor').addEventListener('click',function(){var b=${JSON.stringify(payload)};if(navigator.sendBeacon)navigator.sendBeacon('/api/events',new Blob([b],{type:'application/json'}));});</script>`;
}

/** One listener for every issuer link on an index. The address is not sent. */
export function issuerClickScript(): string {
  return `<script>document.querySelectorAll('a[data-issuer]').forEach(function(a){a.addEventListener('click',function(){var b=JSON.stringify({name:'vendor_click',props:{slug:a.getAttribute('data-slug')||'',vendor:a.getAttribute('data-vendor')||'',where:'cards'}});if(navigator.sendBeacon)navigator.sendBeacon('/api/events',new Blob([b],{type:'application/json'}));});});</script>`;
}
