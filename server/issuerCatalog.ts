/**
 * Official card pages for common US credit cards.
 * An annual-fee question that names one of these reads that page. The list is cards, not fees.
 */

export interface IssuerCard {
  id: string;
  names: string[];
  url: string;
  hosts: string[];
  /** Official rates-and-fees disclosure, when the product page does not state the fee. */
  disclosure?: string;
  /** Pricing-and-terms page that states the foreign-transaction fee. */
  rates?: string;
  /** The product page states this card's foreign-transaction fee. */
  ftf?: boolean;
  /** The product page no longer shows this card. Do not publish a fee from the redirect. */
  retired?: boolean;
}

function card(id: string, names: string[], url: string, hosts: string[], extra?: Pick<IssuerCard, 'disclosure' | 'retired' | 'rates' | 'ftf'>): IssuerCard {
  return { id, names, url, hosts, ...extra };
}

export const ISSUER_CARDS: readonly IssuerCard[] = [
  card('sapphire-preferred', ['Chase Sapphire Preferred', 'Sapphire Preferred'], 'https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred', ['chase.com'], { rates: 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC65222.html' }),
  card('sapphire-reserve', ['Chase Sapphire Reserve', 'Sapphire Reserve'], 'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve', ['chase.com'], { rates: 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC64842.html' }),
  card('freedom-unlimited', ['Chase Freedom Unlimited', 'Freedom Unlimited'], 'https://creditcards.chase.com/cash-back-credit-cards/freedom/unlimited', ['chase.com'], { rates: 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC65873.html' }),
  card('freedom-flex', ['Chase Freedom Flex', 'Freedom Flex'], 'https://creditcards.chase.com/cash-back-credit-cards/freedom/flex', ['chase.com'], { rates: 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC60938.html' }),
  card('slate', ['Chase Slate Credit Card', 'Chase Slate'], 'https://creditcards.chase.com/balance-transfer-credit-cards/slate', ['chase.com'], { rates: 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC63300.html' }),
  card('ink-preferred', ['Ink Business Preferred'], 'https://creditcards.chase.com/business-credit-cards/ink/business-preferred', ['chase.com'], { rates: 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC65943.html' }),
  card('aeroplan', ['Air Canada Aeroplan Card', 'Chase Air Canada Aeroplan Card'], 'https://creditcards.chase.com/travel-credit-cards/aircanada/aeroplan', ['chase.com'], { rates: 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC65930.html' }),
  card('ihg-premier-select', ['IHG One Rewards Premier Select Credit Card', 'IHG One Rewards Premier Select'], 'https://creditcards.chase.com/travel-credit-cards/ihg-rewards-club/premier-select', ['chase.com'], { rates: 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC65907.html' }),
  card('ihg-premier', ['IHG One Rewards Premier Credit Card', 'IHG One Rewards Premier'], 'https://creditcards.chase.com/travel-credit-cards/ihg-rewards-club/premier', ['chase.com'], { rates: 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC65909.html' }),
  card('ihg-traveler', ['IHG One Rewards Credit Card'], 'https://creditcards.chase.com/travel-credit-cards/ihg-rewards-club/one-rewards', ['chase.com']),
  card('ihg-business', ['IHG One Rewards Business Credit Card', 'IHG One Rewards Business'], 'https://creditcards.chase.com/business-credit-cards/IHG/business', ['chase.com'], { rates: 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC65912.html' }),
  card('aadvantage-platinum', ['Citi AAdvantage Platinum Select', 'AAdvantage Platinum Select'], 'https://creditcards.aa.com/credit-cards/citi-platinum-card-american-airlines-direct/', ['aa.com']),
  card('aadvantage-business', ['Citi AAdvantage Business', 'AAdvantage Business'], 'https://creditcards.aa.com/credit-cards/citi-business-card-american-airlines-direct/', ['aa.com']),
  card('amex-platinum', ['The Platinum Card', 'American Express Platinum', 'Amex Platinum'], 'https://www.americanexpress.com/us/credit-cards/card/platinum/', ['americanexpress.com'], { ftf: true }),
  card('amex-gold', ['American Express Gold Card', 'American Express Gold', 'Amex Gold'], 'https://www.americanexpress.com/us/credit-cards/card/gold-card/', ['americanexpress.com'], { ftf: true }),
  card('amex-green', ['American Express Green', 'Amex Green'], 'https://www.americanexpress.com/us/credit-cards/card/green/', ['americanexpress.com'], { retired: true }),
  card('blue-cash-preferred', ['Blue Cash Preferred'], 'https://www.americanexpress.com/us/credit-cards/card/blue-cash-preferred/', ['americanexpress.com'], { ftf: true }),
  card('blue-cash-everyday', ['Blue Cash Everyday'], 'https://www.americanexpress.com/us/credit-cards/card/blue-cash-everyday/', ['americanexpress.com'], { rates: 'https://www.americanexpress.com/content/dam/amex/en-us/company/legal/cardmember-agreements/public-site-2025-q4-pdf-cmas/cps-lending/blue-cash-everyday-12-31-2025.pdf' }),
  card('venture-x', ['Capital One Venture X', 'Venture X'], 'https://www.capitalone.com/credit-cards/venture-x/', ['capitalone.com'], { ftf: true }),
  card('venture', ['Capital One Venture'], 'https://www.capitalone.com/credit-cards/venture/', ['capitalone.com'], { ftf: true }),
  card('ventureone', ['Capital One VentureOne', 'VentureOne'], 'https://www.capitalone.com/credit-cards/ventureone/', ['capitalone.com'], { ftf: true }),
  card('savor', ['Capital One Savor'], 'https://www.capitalone.com/credit-cards/savor/', ['capitalone.com'], { ftf: true }),
  card('quicksilver', ['Quicksilver'], 'https://www.capitalone.com/credit-cards/quicksilver/', ['capitalone.com'], { ftf: true }),
  card('strata-premier', ['Citi Strata Premier', 'Strata Premier'], 'https://www.citi.com/credit-cards/citi-strata-premier-credit-card', ['citi.com'], { ftf: true }),
  card('strata', ['Citi Strata'], 'https://www.citi.com/credit-cards/citi-strata-credit-card', ['citi.com']),
  card('double-cash', ['Citi Double Cash', 'Double Cash'], 'https://www.citi.com/credit-cards/citi-double-cash-credit-card', ['citi.com']),
  card('custom-cash', ['Citi Custom Cash', 'Custom Cash'], 'https://www.citi.com/credit-cards/citi-custom-cash-credit-card', ['citi.com']),
  card('discover-it', ['Discover it'], 'https://www.discover.com/credit-cards/cash-back/it-card/', ['discover.com']),
  card('active-cash', ['Wells Fargo Active Cash', 'Active Cash'], 'https://creditcards.wellsfargo.com/active-cash-credit-card/', ['wellsfargo.com'], { rates: 'https://www.wellsfargo.com/credit-cards/documents/active-cash-terms/' }),
  card('autograph', ['Wells Fargo Autograph'], 'https://www.wellsfargo.com/credit-cards/autograph/', ['wellsfargo.com'], { retired: true }),
  card('premium-rewards', ['Bank of America Premium Rewards', 'Premium Rewards'], 'https://www.bankofamerica.com/credit-cards/products/premium-rewards-credit-card/', ['bankofamerica.com'], { disclosure: 'https://www.bankofamerica.com/content/documents/creditcard/bank_of_america_premium_rewards_english.pdf' }),
  card('customized-cash', ['Bank of America Customized Cash', 'Customized Cash'], 'https://www.bankofamerica.com/credit-cards/products/cash-back-credit-card/', ['bankofamerica.com'], { disclosure: 'https://www.bankofamerica.com/content/documents/creditcard/bank_of_america_customized_cash_rewards_english.pdf' }),
  card('altitude-reserve', ['US Bank Altitude Reserve', 'Altitude Reserve'], 'https://www.usbank.com/credit-cards/altitude-reserve-visa-infinite-credit-card.html', ['usbank.com'], { retired: true }),
];

const NAMES = ISSUER_CARDS
  .flatMap((item) => item.names.map((name) => ({ name, item })))
  .sort((a, b) => b.name.length - a.name.length);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Cards named in the text. Longer names win, so Venture X is not Venture. */
export function cardsNamed(text: string): IssuerCard[] {
  const spans: { start: number; end: number; item: IssuerCard }[] = [];
  for (const { name, item } of NAMES) {
    const re = new RegExp(`\\b${escapeRegExp(name)}\\b`, 'gi');
    for (const match of text.matchAll(re)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      if (spans.some((span) => start < span.end && end > span.start)) continue;
      spans.push({ start, end, item });
    }
  }
  const found: IssuerCard[] = [];
  for (const span of spans) {
    if (!found.includes(span.item)) found.push(span.item);
  }
  return found;
}

/** A foreign-transaction-fee question. "fees" counts. A hyphen counts. */
export function ftfAsk(query: string): boolean {
  return /\bforeign[- ]transaction fees?\b/i.test(query);
}

/** A purchase, cash-advance, penalty, or intro APR question. */
export function aprAsk(query: string): boolean {
  return /\bapr\b/i.test(query) && /\b(?:purchase|cash advance|penalty|intro)\b/i.test(query);
}

/** An annual-fee, foreign-transaction-fee, or APR-role question that names a mapped card. */
export function feeAsk(query: string): boolean {
  return cardsNamed(query).length > 0 && (/\bannual fee\b/i.test(query) || ftfAsk(query) || aprAsk(query));
}

export function issuerHostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

/** A filing, an encyclopedia, or a PDF is not the fee page. */
export function filingOrWiki(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (parsed.pathname.toLowerCase().endsWith('.pdf')) return true;
  return ['wikipedia.org', 'wikimedia.org', 'govinfo.gov', 'consumerfinance.gov', 'sec.gov', 'reuters.com'].some((name) => host === name || host.endsWith(`.${name}`));
}
