import { fnv1a, normalizeAnswerQuery } from './answerKey';
import { figuresIn } from './ground';

/** Read on 2026-12-10 from the retailer page. */
export const RETAIL_CHECKED = '2026-12-10';

const NINTENDO = 'https://www.nintendo.com/us/whatsnew/unwrap-the-savings-with-a-limited-time-offer-on-nintendo-switch-2-nintendo-switch-sports-resort-bundle/';
const LEESA = 'https://www.leesa.com/pages/sale-offer-terms';

export interface RetailDeal {
  id: string;
  retailer: string;
  item: string;
  /** Sale price or reference price, when this card is a price. */
  hero: string;
  /** What the page states. Every figure here is inside quote. */
  detail: string;
  /** Verbatim page text. */
  quote: string;
  url: string;
}

const NINTENDO_QUOTE = `Offer Ends Dec. 19. Holiday gatherings are about to get even more competitive thanks to Nintendo’s latest offer on the Nintendo Switch Sports Resort game and Nintendo Switch 2 system. From Dec. 13-19, shoppers can save an additional $30 off the suggested retail price of the Nintendo Switch 2 + Nintendo Switch Sports Resort Bundle , plus $20 off the suggested retail price of select games on both Nintendo Switch 2 and Nintendo Switch . For a limited time, the Nintendo Switch 2 + Nintendo Switch Sports Resort Bundle will be available for the suggested retail price of $499.99 (previously $529.99). That’s $30 off the suggested retail price, for a combined value of $57.98.`;

const LEESA_QUOTE = `Offer valid 12/08/26 8:00 AM ET – 12/15/26 8:00 AM ET Up to 30% Off the Adjustable Pro Bundle & Adjustable Bundle Bundle includes the Adjustable Base Pro or Adjustable Base, your choice of Leesa mattress (excluding Natural Essential, Studio, & Kids mattresses), and Waterproof Mattress Protector. Up to 30% bundle savings based on the Twin XL Adjustable Bundle with the Original Mattress, Adjustable Base, and Waterproof Mattress Protector MSRP of $2,205 down to $1,544. Discount automatically applied at checkout and is not valid for items purchased separately. 25% Off Mattresses Discount automatically applied to the Studio, Original, Original Hybrid, Sapira Hybrid, Legend Hybrid, Plus Hybrid, Natural Essential Hybrid, Natural Luxe Hybrid, Reserve Hybrid, Plush Bolster Pet Bed, and Chill mattresses. Excludes Bundles, Youth, Kids, Crib, and Trundle mattresses. 25% Off Bedding Discount automatically applied to bedding. 25% Off Furniture Discount automatically applied to furniture. 15% Off Kids Mattresses Discount automatically applied to the Crib, Youth, Kids, and Trundle mattresses. We strive to bring you the lowest prices. The strike-through or reference price indicates the Product’s suggested retail price (SRP) and may not have been offered by us or other retailers at that price in the past and may not be offered for sale at that price on any future date. Thus, the strike-through price may not necessarily be the prevailing market price, regular retail price, or former price of a Product.`;

export const RETAIL_DEALS: RetailDeal[] = [
  {
    id: 'nintendo-price',
    retailer: 'Nintendo',
    item: 'Switch 2 + Sports Resort bundle',
    hero: '$499.99',
    detail: 'Nintendo states the suggested retail price of $499.99 (previously $529.99) for the Nintendo Switch 2 + Nintendo Switch Sports Resort Bundle. The page says that is $30 off the suggested retail price, for a combined value of $57.98.',
    quote: NINTENDO_QUOTE,
    url: NINTENDO,
  },
  {
    id: 'nintendo-window',
    retailer: 'Nintendo',
    item: 'Switch 2 + Sports Resort dates',
    hero: '',
    detail: 'Nintendo says Offer Ends Dec. 19. From Dec. 13-19, shoppers can save an additional $30 off the suggested retail price of the Nintendo Switch 2 + Nintendo Switch Sports Resort Bundle, plus $20 off the suggested retail price of select games. The page does not state a start date for the $499.99 suggested retail price. The page places the additional $30 on Dec. 13-19 and does not say that window has started.',
    quote: NINTENDO_QUOTE,
    url: NINTENDO,
  },
  {
    id: 'leesa-window',
    retailer: 'Leesa',
    item: 'Sale offer window',
    hero: '',
    detail: 'Leesa says Offer valid 12/08/26 8:00 AM ET – 12/15/26 8:00 AM ET.',
    quote: LEESA_QUOTE,
    url: LEESA,
  },
  {
    id: 'leesa-bundle',
    retailer: 'Leesa',
    item: 'Adjustable Bundle',
    hero: '$1,544',
    detail: 'Leesa says up to 30% Off the Adjustable Pro Bundle & Adjustable Bundle. Bundle includes the Adjustable Base Pro or Adjustable Base, your choice of Leesa mattress (excluding Natural Essential, Studio, & Kids mattresses), and Waterproof Mattress Protector. Up to 30% bundle savings based on the Twin XL Adjustable Bundle with the Original Mattress, Adjustable Base, and Waterproof Mattress Protector MSRP of $2,205 down to $1,544.',
    quote: LEESA_QUOTE,
    url: LEESA,
  },
  {
    id: 'leesa-strike',
    retailer: 'Leesa',
    item: 'Strike-through price',
    hero: '',
    detail: 'Leesa says the strike-through or reference price indicates the Product’s suggested retail price (SRP) and may not necessarily be the former price.',
    quote: LEESA_QUOTE,
    url: LEESA,
  },
  {
    id: 'leesa-mattress',
    retailer: 'Leesa',
    item: 'Mattresses',
    hero: '',
    detail: 'Leesa says 25% Off Mattresses, listing the Studio, Original, Original Hybrid, Sapira Hybrid, Legend Hybrid, Plus Hybrid, Natural Essential Hybrid, Natural Luxe Hybrid, Reserve Hybrid, Plush Bolster Pet Bed, and Chill mattresses. Excludes Bundles, Youth, Kids, Crib, and Trundle mattresses.',
    quote: LEESA_QUOTE,
    url: LEESA,
  },
  {
    id: 'leesa-bedding',
    retailer: 'Leesa',
    item: 'Bedding',
    hero: '',
    detail: 'Leesa says 25% Off Bedding. Discount automatically applied to bedding.',
    quote: LEESA_QUOTE,
    url: LEESA,
  },
  {
    id: 'leesa-furniture',
    retailer: 'Leesa',
    item: 'Furniture',
    hero: '',
    detail: 'Leesa says 25% Off Furniture. Discount automatically applied to furniture.',
    quote: LEESA_QUOTE,
    url: LEESA,
  },
  {
    id: 'leesa-kids',
    retailer: 'Leesa',
    item: 'Kids mattresses',
    hero: '',
    detail: 'Leesa says 15% Off Kids Mattresses. Discount automatically applied to the Crib, Youth, Kids, and Trundle mattresses.',
    quote: LEESA_QUOTE,
    url: LEESA,
  },
];

const DEAL_SIGNAL = /suggested retail|previously|offer ends|dec\. 13|additional|combined value|select games|start date|end date|strike|reference price|\bsrp\b|\bmsrp\b|offer valid|12\/08|12\/15|30%|25%|15%|former price|bedding|furniture|kids mattress|adjustable bundle|sale offer/;

function retailerOf(text: string): 'Nintendo' | 'Leesa' | undefined {
  if (/nintendo|switch 2|sports resort/.test(text)) return 'Nintendo';
  if (/\bleesa\b/.test(text)) return 'Leesa';
  return undefined;
}

function one(id: string): RetailDeal[] {
  const card = RETAIL_DEALS.find((item) => item.id === id);
  return card ? [card] : [];
}

/** A how-much or price ask for the stored bundle, with no other offer figure named. */
function plainNintendoBundlePrice(text: string): boolean {
  if (!/sports resort/.test(text)) return false;
  if (/start date|offer ends|end date|dec\. 13|additional|select games|previously|combined|suggested retail|window has started|already begun/.test(text)) return false;
  return /\bhow much\b|\bprice\b|\bcosts?\b/.test(text);
}

/** The stored sale the question names. A question that does not name a retailer stays off this list. */
export function retailDealsFor(query: string): RetailDeal[] {
  const text = query.toLowerCase();
  const retailer = retailerOf(text);
  if (!retailer) return [];
  if (retailer === 'Nintendo') {
    if (/\b(?:deal|offer|sale) ends?\b/.test(text)) return one('nintendo-window');
    if (!DEAL_SIGNAL.test(text) && !plainNintendoBundlePrice(text)) return [];
    if (/start date|offer ends|end date|dec\. 13|additional|select games|window has started|already begun/.test(text)) return one('nintendo-window');
    return one('nintendo-price');
  }
  if (/\b(?:deal|offer|sale) ends?\b/.test(text) || /\bstill on sale\b/.test(text)) return one('leesa-window');
  if (!DEAL_SIGNAL.test(text)) return [];
  if (/bedding/.test(text)) return one('leesa-bedding');
  if (/furniture/.test(text)) return one('leesa-furniture');
  if (/15%|kids mattress/.test(text)) return one('leesa-kids');
  if (/25%|original hybrid|chill mattress/.test(text)) return one('leesa-mattress');
  if (/strike|reference price|\bsrp\b|former price/.test(text)) return one('leesa-strike');
  if (/\bmsrp\b|2,205|1,544|30%|adjustable bundle/.test(text)) return one('leesa-bundle');
  return one('leesa-window');
}

export function retailAsk(query: string): boolean {
  return retailDealsFor(query).length > 0;
}

export interface RetailQuote {
  id: string;
  hero: string;
  plan: string;
  sentence: string;
  url: string;
  snapshot: string;
}

export function retailQuote(query: string): RetailQuote {
  const cards = retailDealsFor(query);
  const oneCard = cards.length === 1 ? cards[0] : undefined;
  return {
    id: cards.map((card) => card.id).join('+') || 'none',
    hero: oneCard?.hero ?? '',
    plan: cards.map((card) => `${card.retailer} ${card.item}`).join('; '),
    sentence: cards.map((card) => card.detail).join(' '),
    url: cards[0]?.url ?? NINTENDO,
    snapshot: cards.map((card) => card.quote).join('\n'),
  };
}

export function retailPageLines(): string[] {
  return RETAIL_DEALS.map((card) => card.detail);
}

/** One dated sale. The text uses only figures the retailer page states. */
export interface RetailSale {
  id: string;
  product: string;
  text: string;
  url: string;
  quote: string;
}

export const RETAIL_SALES: RetailSale[] = [
  {
    id: 'nintendo-switch-2-sports-resort',
    product: 'Nintendo Switch 2 + Nintendo Switch Sports Resort Bundle',
    text: 'Sale price $499.99. Previously $529.99. Offer Ends Dec. 19. From Dec. 13-19, an additional $30 off the suggested retail price, plus $20 off the suggested retail price of select games.',
    url: NINTENDO,
    quote: NINTENDO_QUOTE,
  },
  {
    id: 'leesa-sale-offer',
    product: 'Leesa Adjustable Bundle',
    text: 'MSRP of $2,205 down to $1,544. Offer valid 12/08/26 8:00 AM ET – 12/15/26 8:00 AM ET. The strike-through or reference price indicates the Product’s suggested retail price (SRP) and may not necessarily be the former price.',
    url: LEESA,
    quote: LEESA_QUOTE,
  },
];

export function retailSalesMarkdown(): string {
  const items = RETAIL_SALES.map((sale) => `## ${sale.product}\n\n${sale.text}\n\nSource: ${sale.url}`);
  return `# Retail sales\n\nThe sale price, the reference price in the page's own words, and the dates the page states.\n\n${items.join('\n\n')}\n`;
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function retailSalesRss(origin: string): string {
  const items = RETAIL_SALES.map((sale) => `  <item>
    <title>${escapeXml(sale.product)}</title>
    <link>${escapeXml(sale.url)}</link>
    <guid>${escapeXml(`${origin}/deals#${sale.id}`)}</guid>
    <description>${escapeXml(`${sale.product}. ${sale.text}`)}</description>
  </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>Retail sales</title>
  <link>${escapeXml(origin)}/deals</link>
  <description>The sale price, the reference price in the page's own words, and the dates the page states.</description>
${items}
</channel>
</rss>
`;
}

const LEAD_STOP = new Set(['what', 'whats', 'which', 'does', 'did', 'the', 'and', 'for', 'from', 'with', 'that', 'this', 'how', 'much', 'when', 'where', 'who', 'can', 'its', 'are', 'off', 'leesa', 'nintendo', 'state', 'states', 'say', 'says', 'said', 'page', 'sale', 'offer', 'terms', 'about']);
const LEAD_GENERIC = new Set(['switch', 'sports', 'resort', 'bundle', 'adjustable', 'twin', 'mattress', 'mattresses']);

function leadWords(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9%]+/).filter((word) => word.length > 2 && !LEAD_STOP.has(word));
}

function wordHit(asked: string, word: string): boolean {
  return asked === word || word.startsWith(asked) || asked.startsWith(word);
}

const ABBREV = /(?:Dec|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Mr|Mrs|Ms|Dr|St|vs)$/i;
const MONEY = String.raw`\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?`;

function sentencesOf(detail: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < detail.length; i++) {
    if (detail[i] !== '.') continue;
    const before = detail.slice(Math.max(0, i - 8), i);
    if (ABBREV.test(before)) continue;
    if (/\d$/.test(before) && /\d/.test(detail[i + 1] ?? '')) continue;
    const next = detail[i + 1];
    if (next !== undefined && next !== ' ') continue;
    parts.push(detail.slice(start, i + 1).trim());
    start = i + 1;
  }
  const tail = detail.slice(start).trim();
  if (tail) parts.push(tail);
  return parts.filter(Boolean);
}

function finishLine(line: string): string {
  const tidy = line.replace(/\s+/g, ' ').trim();
  return /[.!?]$/.test(tidy) ? tidy : `${tidy}.`;
}

/** The first line opens on the figure this question asks. Other figures in the same sentence stay off that opening. */
function openWithAsked(query: string, sentence: string): string {
  const text = query.toLowerCase();
  const range = sentence.match(/(\d{2}\/\d{2}\/\d{2}\s+\d{1,2}:\d{2}\s+[AP]M\s+ET)\s*[–-]\s*(\d{2}\/\d{2}\/\d{2}\s+\d{1,2}:\d{2}\s+[AP]M\s+ET)/);
  if (range && /\bend\b/.test(text)) return finishLine(`${range[2] ?? ''} is the end Leesa prints for the offer`);
  if (/\bpreviously\b/.test(text)) {
    const marked = sentence.match(new RegExp(`previously\\s+${MONEY}`, 'i'));
    if (marked) return finishLine(`Nintendo labels the suggested retail price ${marked[0]}`);
  }
  if (/combined value/.test(text)) {
    const dollars = [...sentence.matchAll(new RegExp(MONEY, 'g'))].map((match) => match[0]);
    const figure = dollars[dollars.length - 1];
    if (figure) return finishLine(`${figure} is the combined value Nintendo states`);
  }
  if (/select games/.test(text)) {
    const games = sentence.match(new RegExp(`${MONEY}\\s+off the suggested retail price of select games`, 'i'));
    if (games) return finishLine(`Nintendo says shoppers can save ${games[0]}`);
  }
  if (/\bmsrp\b/.test(text) && !/down to/.test(text)) {
    const msrp = sentence.match(new RegExp(`MSRP of ${MONEY}`));
    if (msrp) return finishLine(`${msrp[0]} is what Leesa states for the Twin XL Adjustable Bundle`);
  }
  if (/down to/.test(text)) {
    const down = sentence.match(new RegExp(`down to ${MONEY}`, 'i'));
    if (down) return finishLine(`Leesa says the Twin XL Adjustable Bundle is ${down[0]}`);
  }
  if (/exclud/.test(text)) {
    const excluded = sentence.match(/excluding [^.)]+/i);
    if (excluded) return finishLine(`Leesa lists the bundle as ${excluded[0]}`);
  }
  if (/strike|reference price|\bsrp\b/.test(text) && !/former/.test(text)) {
    return finishLine('suggested retail price (SRP) is what Leesa says a strike-through or reference price indicates');
  }
  if (/former price/.test(text)) {
    const former = sentence.match(/may not necessarily be the former price/i);
    if (former) return finishLine(`Leesa says the strike-through price ${former[0]}`);
  }
  if (/has started|have started/.test(text)) {
    const started = sentence.match(/does not say that window has started/i);
    if (started) return finishLine(`Nintendo ${started[0]}`);
  }
  if (/start date/.test(text)) {
    const at = sentence.toLowerCase().indexOf('does not state a start date');
    if (at >= 0) return finishLine(`Nintendo ${sentence.slice(at).replace(/\.+$/, '')}`);
  }
  if (/\bpercent\b/.test(text) || /\d+%\s+off/.test(text)) {
    const named = namedPercent(text, sentence);
    if (named) return named;
  }
  if ((/dec\.?\s*13/.test(text) || (/additional/.test(text) && /\bdate/.test(text))) && !/select games/.test(text)) {
    const at = sentence.indexOf('Dec. 13-19');
    if (at >= 0) {
      const from = sentence.slice(Math.max(0, sentence.lastIndexOf('From ', at))).trim().replace(/\.+$/, '');
      const line = /Nintendo/.test(from) ? from : `Nintendo says ${from.charAt(0).toLowerCase()}${from.slice(1)}`;
      return finishLine(line);
    }
  }
  const opened = openAt(sentence, [
    [/offer ends/.test(text), 'Offer Ends Dec. 19'],
    [/offer valid/.test(text), 'Offer valid'],
  ]);
  if (opened) return opened;
  if (/suggested retail price/.test(text) && !/previously|combined|start date|select games|offer ends|additional/.test(text)) {
    const price = sentence.match(new RegExp(MONEY));
    if (price) return finishLine(`${price[0]} is the suggested retail price Nintendo states`);
  }
  return sentence.trim();
}

function phraseCount(text: string, phrase: string): number {
  return text.toLowerCase().split(phrase.toLowerCase()).length - 1;
}

/** A percent line names Leesa or Nintendo and states the percent once. */
function namedPercent(query: string, sentence: string): string | undefined {
  const phrase = sentence.match(/\d+(?:\.\d+)?%(?:\s+[Oo]ff\s+[^.,]+)?/);
  if (!phrase) return undefined;
  const body = sentence.trim().replace(/\.+$/, '');
  if (/(Nintendo|Leesa)/.test(body) && phraseCount(body, phrase[0]) === 1) return finishLine(body);
  const at = body.toLowerCase().indexOf(phrase[0].toLowerCase());
  const rest = at >= 0 ? body.slice(at) : body;
  const prefix = at > 0 ? body.slice(0, at).trim() : '';
  const subject = /\bleesa\b/.test(query.toLowerCase()) ? 'Leesa' : 'Nintendo';
  if (/^up to$/i.test(prefix)) return finishLine(`${subject} states up to ${rest}`);
  return finishLine(`${subject} says ${rest.charAt(0).toLowerCase()}${rest.slice(1)}`);
}

function openAt(sentence: string, rules: [boolean, string][]): string | undefined {
  for (const [on, phrase] of rules) {
    if (!on) continue;
    const body = sentence.trim().replace(/\.+$/, '');
    if (phraseCount(body, phrase) !== 1) continue;
    if (/(Nintendo|Leesa)/.test(body)) return finishLine(body);
    const subject = /\bleesa\b/i.test(body) ? 'Leesa' : 'Nintendo';
    return finishLine(`${subject} says ${phrase}`);
  }
  return undefined;
}

/** The sentence that answers this question. The asked figure opens the line. */
export function retailAnswerLine(query: string, detail: string): string {
  const text = query.toLowerCase();
  if (/\bdeal ends?\b/.test(text) && detail.includes('Offer Ends Dec. 19')) return 'Offer Ends Dec. 19.';
  if (/\bstill on sale\b/.test(text) && detail.includes('12/15/26')) return 'Leesa says Offer valid 12/08/26 8:00 AM ET – 12/15/26 8:00 AM ET.';
  if (plainNintendoBundlePrice(text) && detail.includes('$499.99')) {
    return finishLine('$499.99 is the suggested retail price Nintendo states');
  }
  const sentences = sentencesOf(detail);
  if (sentences.length < 2) return openWithAsked(query, detail.trim());
  const asked = leadWords(query);
  const figures = figuresIn(query);
  let best = sentences[0] ?? detail.trim();
  let bestScore = -1;
  for (const sentence of sentences) {
    const bag = leadWords(sentence);
    const elsewhere = sentences.filter((other) => other !== sentence);
    let score = 0;
    for (const word of asked) {
      if (!bag.some((item) => wordHit(word, item))) continue;
      const shared = elsewhere.some((other) => leadWords(other).some((item) => wordHit(word, item)));
      if (LEAD_GENERIC.has(word)) score += 1;
      else score += shared ? 1 : 5;
    }
    for (const figure of figures) {
      if (sentence.toLowerCase().includes(figure.toLowerCase())) score += 4;
    }
    if (score > bestScore) {
      bestScore = score;
      best = sentence;
    }
  }
  return openWithAsked(query, best);
}

export interface RetailDocument {
  question: string;
  answer: string;
  quote: string;
  url: string;
}

/** The question, the sentence that answers it, the verbatim quote, and the full source URL. */
export function retailDocument(query: string): RetailDocument | undefined {
  const cards = retailDealsFor(query);
  const card = cards.length === 1 ? cards[0] : undefined;
  if (!card) return undefined;
  return {
    question: query.trim(),
    answer: retailAnswerLine(query, card.detail),
    quote: card.quote,
    url: card.url,
  };
}

export interface RetailFactPage {
  slug: string;
  question: string;
  answer: string;
  quote: string;
  url: string;
}

const NINTENDO_ITEM = 'Nintendo Switch 2 Sports Resort bundle';

const NINTENDO_FACTS: { focus: string; answer: string }[] = [
  {
    focus: 'the suggested retail price',
    answer: 'Nintendo states the suggested retail price of $499.99 (previously $529.99) for the Nintendo Switch 2 + Nintendo Switch Sports Resort Bundle.',
  },
  {
    focus: 'the amount labeled previously',
    answer: 'Nintendo states the suggested retail price of $499.99 (previously $529.99) for the Nintendo Switch 2 + Nintendo Switch Sports Resort Bundle.',
  },
  {
    focus: 'the combined value',
    answer: 'The page says that is $30 off the suggested retail price, for a combined value of $57.98.',
  },
  {
    focus: 'the date in Offer Ends',
    answer: 'Nintendo says Offer Ends Dec. 19.',
  },
  {
    focus: 'the dates of the additional amount off',
    answer: 'From Dec. 13-19, shoppers can save an additional $30 off the suggested retail price of the Nintendo Switch 2 + Nintendo Switch Sports Resort Bundle, plus $20 off the suggested retail price of select games.',
  },
  {
    focus: 'the amount off select games',
    answer: 'From Dec. 13-19, shoppers can save an additional $30 off the suggested retail price of the Nintendo Switch 2 + Nintendo Switch Sports Resort Bundle, plus $20 off the suggested retail price of select games.',
  },
  {
    focus: 'a start date for the $499.99 suggested retail price',
    answer: 'The page does not state a start date for the $499.99 suggested retail price.',
  },
  {
    focus: 'whether the additional discount window has started',
    answer: 'The page places the additional $30 on Dec. 13-19 and does not say that window has started.',
  },
];

function factSlug(question: string): string {
  const norm = normalizeAnswerQuery(question);
  const words = norm.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return `${words || 'answer'}-${fnv1a(norm)}`;
}

/** Question-titled pages for the Nintendo bundle facts. The question is built from the fact, not a stored list of asks. */
export function retailFactPages(): RetailFactPage[] {
  return NINTENDO_FACTS.map((fact) => {
    const question = `What does Nintendo state about ${fact.focus} for the ${NINTENDO_ITEM}?`;
    return { slug: factSlug(question), question, answer: fact.answer, quote: NINTENDO_QUOTE, url: NINTENDO };
  });
}

export function retailFactBySlug(slug: string): RetailFactPage | undefined {
  return retailFactPages().find((page) => page.slug === slug);
}

export interface RetailQueryPage {
  slug: string;
  query: string;
}

/** The published question that states this fact without the long "What does Nintendo state about" wording. */
function focusCovers(focus: string, query: string): boolean {
  const text = query.toLowerCase();
  if (text.startsWith('what does nintendo state about')) return false;
  if (focus.includes('previously')) return /\bpreviously\b/.test(text);
  if (focus.includes('combined')) return /combined value/.test(text);
  if (focus.includes('Offer Ends')) return /offer ends/.test(text);
  if (focus.includes('select games')) return /select games/.test(text);
  if (focus.includes('start date')) return /start date/.test(text);
  if (focus.includes('whether')) return /has started|have started/.test(text);
  if (focus.includes('additional')) return /additional/.test(text) && /date/.test(text) && !/select games/.test(text) && !/has started/.test(text);
  if (focus.includes('suggested retail price')) {
    return /suggested retail price/.test(text) && !/previously|combined|start date|select games|offer ends|additional/.test(text);
  }
  return false;
}

/** Twin slug to the kept page. Nintendo template pages and the longer Leesa rewording redirect. */
export function retailTwinMap(pages: readonly RetailQueryPage[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const fact of NINTENDO_FACTS) {
    const question = `What does Nintendo state about ${fact.focus} for the ${NINTENDO_ITEM}?`;
    const slug = factSlug(question);
    const hits = pages.filter((page) => page.slug !== slug && focusCovers(fact.focus, page.query));
    hits.sort((a, b) => a.query.length - b.query.length || a.slug.localeCompare(b.slug));
    const kept = hits[0];
    if (kept) map.set(slug, kept.slug);
  }
  const groups = new Map<string, RetailQueryPage[]>();
  for (const page of pages) {
    const cards = retailDealsFor(page.query);
    if (cards.length !== 1) continue;
    const card = cards[0]!;
    if (sentencesOf(card.detail).length !== 1) continue;
    const list = groups.get(card.id) ?? [];
    list.push(page);
    groups.set(card.id, list);
  }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const ranked = [...list].sort((a, b) => a.query.length - b.query.length || a.slug.localeCompare(b.slug));
    const kept = ranked[0];
    if (!kept) continue;
    for (const page of ranked.slice(1)) map.set(page.slug, kept.slug);
  }
  return map;
}

/** Figures in a sale sentence that the stored quote does not contain. */
export function unquotedRetailFigures(): string[] {
  const missing: string[] = [];
  for (const card of RETAIL_DEALS) {
    for (const figure of figuresIn(card.detail)) {
      if (!card.quote.toLowerCase().includes(figure.toLowerCase())) missing.push(`${card.id}:${figure}`);
    }
    if (card.hero && !card.quote.includes(card.hero)) missing.push(`${card.id}:hero`);
  }
  for (const sale of RETAIL_SALES) {
    for (const figure of figuresIn(sale.text)) {
      if (!sale.quote.toLowerCase().includes(figure.toLowerCase())) missing.push(`${sale.id}:${figure}`);
    }
  }
  for (const page of retailFactPages()) {
    for (const figure of figuresIn(page.answer)) {
      if (!page.quote.toLowerCase().includes(figure.toLowerCase())) missing.push(`${page.slug}:${figure}`);
    }
  }
  return missing;
}
