/**
 * "How much does a Nintendo Switch 2 cost?" is answered by the maker's own price page, not a
 * resale listing. A price ask that names a brand with its own store also searches that site.
 */

const ISSUERS: [RegExp, string][] = [
  [/\bchase\b/i, 'chase.com'],
  [/\b(?:american express|amex)\b/i, 'americanexpress.com'],
  [/\bcapital one\b/i, 'capitalone.com'],
  [/\bciti\b/i, 'citi.com'],
];

const NOT_ISSUER = ['wikipedia.org', 'govinfo.gov', 'consumerfinance.gov', 'reuters.com', 'sec.gov'];

/** An annual-fee question names the bank, so the search reads that bank. */
export function feeProbe(query: string): string | undefined {
  if (!/\bannual fee\b/i.test(query)) return undefined;
  const hit = ISSUERS.find(([re]) => re.test(query));
  if (!hit) return undefined;
  return `${query} site:${hit[1]}`;
}

export function issuerHost(query: string): string | undefined {
  if (!/\bannual fee\b/i.test(query)) return undefined;
  return ISSUERS.find(([re]) => re.test(query))?.[1];
}

/** A hearing, an encyclopedia, or a news story is not the fee. */
export function feeAside(domain: string): boolean {
  const host = domain.replace(/^www\./, '').toLowerCase();
  return NOT_ISSUER.some((name) => host === name || host.endsWith(`.${name}`));
}

const BRANDS: [RegExp, string][] = [
  [/\bnintendo\b/i, 'nintendo.com'],
  [/\b(?:apple|iphone|ipad|macbook|airpods|apple watch|vision pro)\b/i, 'apple.com'],
  [/\bpixel\b|\bgoogle (?:nest|home|tv)\b/i, 'store.google.com'],
  [/\bsamsung|galaxy\b/i, 'samsung.com'],
  [/\bplaystation|ps5\b/i, 'playstation.com'],
  [/\bxbox\b/i, 'xbox.com'],
  [/\bmeta quest\b|\boculus\b/i, 'meta.com'],
  [/\bspotify\b/i, 'spotify.com'],
  [/\bnetflix\b/i, 'netflix.com'],
  [/\bdisney\s*\+|\bdisney plus\b/i, 'disneyplus.com'],
  [/\byoutube (?:premium|tv)\b/i, 'youtube.com'],
  [/\bcostco\b/i, 'costco.com'],
  [/\bamazon prime\b/i, 'amazon.com'],
  [/\btesla\b/i, 'tesla.com'],
  [/\bdyson\b/i, 'dyson.com'],
  [/\bgarmin\b/i, 'garmin.com'],
  [/\bsonos\b/i, 'sonos.com'],
  [/\bsteam deck\b/i, 'steampowered.com'],
];

const PRICE_ASK = /\bhow much (?:does|do|is|are|would|will)\b|\b(?:price|prices|cost|costs|msrp|charge|charges)\b/i;
const FILLER = /\b(?:how|much|does|do|is|are|would|will|a|an|the|in|us|u\.s\.|usa|united states|right|now|today|currently|current|cost|costs|price|prices|what|charge|charges|for|it|of)\b/gi;

/** The maker's site to search for a price ask, with the product words to search there. Undefined for anything else. */
export function brandPriceProbe(query: string): string | undefined {
  if (!PRICE_ASK.test(query)) return undefined;
  const hit = BRANDS.find(([re]) => re.test(query));
  if (!hit) return undefined;
  const product = query.replace(/[?!.,]/g, ' ').replace(FILLER, ' ').replace(/\s+/g, ' ').trim();
  if (product.length < 3) return undefined;
  return `${product} price site:${hit[1]}`;
}

/** The maker's host for a probe, so its rows can be recognised among the results. */
export function probeHost(probe: string): string {
  return probe.match(/site:(\S+)/)?.[1] ?? '';
}

const RESALE = /\b(?:re[- ]?newed|refurbished|pre[- ]?owned|open[- ]?box|swappa|ebay|backmarket|gazelle)\b/i
const MODEL = /\b((?:pixel|iphone|galaxy\s+s)\s*\d{1,2}(?:\s*(?:pro\s*max|pro|plus|ultra|mini|fe|a))?)\b/i

/** The phone the question names, so a nearby model is not its price. */
export function askedModel(query: string): string | undefined {
  const match = query.match(MODEL)?.[1]?.replace(/\s+/g, ' ').toLowerCase()
  return match
}

function hasModel(text: string, model: string): boolean {
  const compact = text.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ')
  return compact.includes(model) || compact.includes(model.replace(/\s/g, ''))
}

/**
 * A new-phone price is the asked model, not a renewed listing or the next model over.
 * Questions that are not about a phone keep every row.
 */
export function retailPriceRow(query: string, row: { title?: string; url?: string; snippet?: string }): boolean {
  const blob = `${row.title ?? ''} ${row.url ?? ''} ${row.snippet ?? ''}`
  if (!RESALE.test(query) && RESALE.test(blob)) return false
  const model = askedModel(query)
  if (!model) return true
  const text = blob.toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ')
  if (!hasModel(text, model)) return false
  const at = text.indexOf(model)
  const after = text.slice(at + model.length, at + model.length + 16)
  const suffix = after.match(/^\s*(a|pro max|pro|plus|ultra|mini|fe)\b/)?.[1]
  if (suffix && !model.endsWith(suffix)) return false
  return true
}

/** The maker's own page for a product's video-playback rating. Undefined when the product has no known maker site. */
export function makerPlaybackQuery(side: string): string | undefined {
  const name = side.replace(/\s+/g, ' ').trim();
  if (name.length < 2) return undefined;
  const hit = BRANDS.find(([re]) => re.test(name));
  if (!hit) return undefined;
  return `${name} video playback site:${hit[1]}`;
}

/**
 * The maker's specs page when the product name maps onto a known URL.
 * Undefined for a brand whose specs page is not a stable path. A miss is not a number.
 */
export function makerSpecsUrl(side: string): string | undefined {
  const host = probeHost(makerPlaybackQuery(side) ?? '');
  const name = side.replace(/\s+/g, ' ').trim();
  if (!host || name.length < 2) return undefined;
  if (host === 'apple.com') {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return slug ? `https://www.apple.com/${slug}/specs/` : undefined;
  }
  if (host === 'store.google.com') {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    return slug ? `https://store.google.com/product/${slug}_specs?hl=en-US` : undefined;
  }
  return undefined;
}
