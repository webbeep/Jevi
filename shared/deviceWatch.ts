/**
 * A price saved on this device. The record is the vendor page and the plan.
 * The question that found it is not stored.
 */

import { formatWatchPrice, sameWatchPrice } from './priceWatch';

export type DeviceWatch = {
  url: string;
  host: string;
  plan: string;
  price: number;
  currency: string;
  on: string;
};

export const WATCH_STORE = 'zo_price_watch';

export function hostOf(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    if (parsed.username || parsed.password) return undefined;
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return undefined;
  }
}

export function watchKey(url: string, plan: string): string {
  return `${url}\n${plan.trim().toLowerCase()}`;
}

export function readWatches(raw: string | null): DeviceWatch[] {
  if (!raw) return [];
  try {
    const rows = JSON.parse(raw) as unknown;
    if (!Array.isArray(rows)) return [];
    const out: DeviceWatch[] = [];
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      const item = row as Partial<DeviceWatch>;
      const host = typeof item.url === 'string' ? hostOf(item.url) : undefined;
      if (!host || typeof item.plan !== 'string' || !item.plan.trim()) continue;
      if (typeof item.price !== 'number' || !Number.isFinite(item.price)) continue;
      if (typeof item.currency !== 'string' || !/^[A-Z]{3}$/.test(item.currency)) continue;
      if (typeof item.on !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.on)) continue;
      out.push({
        url: item.url as string,
        host,
        plan: item.plan.trim().slice(0, 80),
        price: item.price,
        currency: item.currency,
        on: item.on,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function upsertWatch(raw: string | null, next: DeviceWatch): string {
  const rows = readWatches(raw).filter((row) => watchKey(row.url, row.plan) !== watchKey(next.url, next.plan));
  rows.unshift(next);
  return JSON.stringify(rows.slice(0, 30));
}

export function dropWatch(raw: string | null, url: string, plan: string): string {
  return JSON.stringify(readWatches(raw).filter((row) => watchKey(row.url, row.plan) !== watchKey(url, plan)));
}

function shortDate(iso: string): string {
  const day = iso.slice(0, 10);
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/** "Same as Dec 5" or "Changed: $old → $new", with the vendor host. */
export function watchNote(saved: DeviceWatch, latest?: { price: number; at: string } | null): string {
  const source = saved.host;
  if (latest && Number.isFinite(latest.price) && !sameWatchPrice(saved.price, latest.price)) {
    return `Changed: ${formatWatchPrice(saved.price, saved.currency)} → ${formatWatchPrice(latest.price, saved.currency)} · ${source}`;
  }
  const when = latest?.at && sameWatchPrice(saved.price, latest.price) ? latest.at : saved.on;
  return `Same as ${shortDate(when)} · ${source}`;
}

/** The first dollar amount beside a plan name. A savings claim is not a price. */
export function priceNearPlan(html: string, plan: string): number | undefined {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ');
  const needle = plan.trim().toLowerCase();
  if (needle.length < 2) return undefined;
  const lower = text.toLowerCase();
  let from = 0;
  while (from < lower.length) {
    const at = lower.indexOf(needle, from);
    if (at < 0) return undefined;
    const slice = text.slice(at, Math.min(text.length, at + needle.length + 160));
    const money = slice.match(/\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/);
    if (money) {
      const before = slice.slice(0, money.index ?? 0).slice(-40);
      if (!/sav(?:e|ing|ings)|discount|cheaper/i.test(before)) {
        const amount = Number(money[1]!.replace(/,/g, ''));
        if (Number.isFinite(amount)) return amount;
      }
    }
    from = at + needle.length;
  }
  return undefined;
}
