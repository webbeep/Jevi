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

/** The stored sale the question names. A question that does not name a retailer stays off this list. */
export function retailDealsFor(query: string): RetailDeal[] {
  const text = query.toLowerCase();
  const retailer = retailerOf(text);
  if (!retailer || !DEAL_SIGNAL.test(text)) return [];
  if (retailer === 'Nintendo') {
    if (/start date|offer ends|end date|dec\. 13|additional|select games|window has started|already begun/.test(text)) return one('nintendo-window');
    return one('nintendo-price');
  }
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
  return missing;
}
