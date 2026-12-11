/**
 * Hosted how pages and the cancel pages that repeat a stored cancel card.
 * A page shows steps only when that product and verb are in the stored deck.
 */

import { OFFICIAL_DECK, type DeckCard } from './officialDeckData';
import { readStamp } from './officialSteps';
import { VENDOR_PAGES } from './vendorCatalog';

const PROCEDURES = [
  'notifications-off',
  'notifications-change',
  'default-browser',
  'search-engine',
  'dark-mode',
  'do-not-disturb',
  'cancel',
  'downgrade',
  'pause',
  'refund',
] as const;

const DEVICES = new Set(['chrome', 'android', 'iphone', 'windows', 'mac']);

export const HOW_GAP = 'The steps are not stored.';

export function howSlug(product: string, procedure: string): string {
  return `${product}-${procedure}`;
}

export function howCard(slug: string): DeckCard | undefined {
  return OFFICIAL_DECK.find((card) => howSlug(card.product, card.procedure) === slug);
}

export function storedHowCards(): DeckCard[] {
  return [...OFFICIAL_DECK].sort((a, b) => a.name.localeCompare(b.name) || a.title.localeCompare(b.title));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function knownProcedure(slug: string): { product: string; procedure: string } | undefined {
  const procedure = PROCEDURES.find((item) => slug.endsWith(`-${item}`));
  if (!procedure) return undefined;
  const product = slug.slice(0, -(procedure.length + 1));
  if (!product) return undefined;
  const known = DEVICES.has(product) || VENDOR_PAGES.some((vendor) => vendor.id === product);
  return known ? { product, procedure } : undefined;
}

/** A product and verb we know, with no stored card. The page says so instead of quoting another task. */
export function howGap(slug: string): boolean {
  if (howCard(slug)) return false;
  return Boolean(knownProcedure(slug));
}

function shell(title: string, body: string, head: { canonical?: string; robots?: string } = {}): string {
  const canonical = head.canonical ? `<link rel="canonical" href="${escapeHtml(head.canonical)}">\n` : '';
  const robots = head.robots ? `<meta name="robots" content="${escapeHtml(head.robots)}">\n` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
${canonical}${robots}<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 17px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 48px 20px 64px; }
  h1 { font-size: 22px; font-weight: 560; margin: 0; }
  h2 { font-size: 15px; margin: 28px 0 0; }
  p, ol, ul { margin: 16px 0 0; }
  a { color: inherit; }
  .quiet { font-size: 14px; color: #6b6862; }
</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>`;
}

function stepsHtml(card: DeckCard): string {
  return card.sources.flatMap((source) => source.groups.map((group) => {
    const items = group.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('');
    const heading = group.label ? `<h2>${escapeHtml(group.label)}</h2>` : '';
    return `${heading}<ol>${items}</ol>`;
  })).join('\n');
}

function linksHtml(card: DeckCard): string {
  return card.sources.map((source) => `<p><a href="${escapeHtml(source.url)}" rel="nofollow noopener" data-how-source>${escapeHtml(source.label || `${card.name} help`)}</a></p>`).join('\n');
}

const SOURCE_BEACON = '<script>document.querySelectorAll("a[data-how-source]").forEach(function(a){a.addEventListener("click",function(){if(navigator.sendBeacon)navigator.sendBeacon("/api/how-source");});});</script>';

/** The stored card. The help URL, the steps, and the read date stay. */
export function renderHowCard(card: DeckCard, canonical: string): string {
  const stamp = readStamp(new Date(`${card.read}T00:00:00Z`));
  const body = `  <h1>${escapeHtml(card.title)}</h1>
  <p class="quiet">from ${escapeHtml(card.name)} help · read ${escapeHtml(stamp)}</p>
  ${linksHtml(card)}
  ${stepsHtml(card)}
  <p class="quiet"><a href="/how">How to</a></p>
  ${SOURCE_BEACON}`;
  return shell(card.title, body, { canonical });
}

export function renderHowGap(canonical: string): string {
  const body = `  <h1>Steps are not stored</h1>
  <p>${escapeHtml(HOW_GAP)}</p>`;
  return shell('Steps are not stored', body, { canonical });
}

/** An empty cancel page. It is not a second canonical copy of a how page. */
export function renderCancelGap(): string {
  const body = `  <h1>Steps are not stored</h1>
  <p>${escapeHtml(HOW_GAP)}</p>`;
  return shell('Steps are not stored', body, { robots: 'noindex' });
}

export function renderHowIndex(origin: string): string {
  const groups = new Map<string, DeckCard[]>();
  for (const card of storedHowCards()) {
    const list = groups.get(card.name) ?? [];
    list.push(card);
    groups.set(card.name, list);
  }
  const sections = [...groups.entries()].map(([name, cards]) => {
    const items = cards.map((card) => `<li><a href="/how/${escapeHtml(howSlug(card.product, card.procedure))}">${escapeHtml(card.title)}</a></li>`).join('');
    return `  <h2>${escapeHtml(name)}</h2>\n  <ul>${items}</ul>`;
  }).join('\n');
  const body = `  <h1>How to</h1>
  <p class="quiet">Steps quoted from the product's help page.</p>
${sections}`;
  return shell('How to', body, { canonical: `${origin}/how` });
}
