/**
 * Official card pages for common US credit cards.
 * An annual-fee question that names one of these reads that page. The list is cards, not fees.
 */

export interface IssuerCard {
  id: string;
  names: string[];
  url: string;
  hosts: string[];
}

function card(id: string, names: string[], url: string, hosts: string[]): IssuerCard {
  return { id, names, url, hosts };
}

export const ISSUER_CARDS: readonly IssuerCard[] = [
  card('sapphire-preferred', ['Chase Sapphire Preferred', 'Sapphire Preferred'], 'https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred', ['chase.com']),
  card('sapphire-reserve', ['Chase Sapphire Reserve', 'Sapphire Reserve'], 'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve', ['chase.com']),
  card('freedom-unlimited', ['Chase Freedom Unlimited', 'Freedom Unlimited'], 'https://creditcards.chase.com/cash-back-credit-cards/freedom/unlimited', ['chase.com']),
  card('freedom-flex', ['Chase Freedom Flex', 'Freedom Flex'], 'https://creditcards.chase.com/cash-back-credit-cards/freedom/flex', ['chase.com']),
  card('ink-preferred', ['Ink Business Preferred'], 'https://creditcards.chase.com/business-credit-cards/ink/business-preferred', ['chase.com']),
  card('amex-platinum', ['American Express Platinum', 'Amex Platinum'], 'https://www.americanexpress.com/us/credit-cards/card/platinum/', ['americanexpress.com']),
  card('amex-gold', ['American Express Gold', 'Amex Gold'], 'https://www.americanexpress.com/us/credit-cards/card/gold-card/', ['americanexpress.com']),
  card('amex-green', ['American Express Green', 'Amex Green'], 'https://www.americanexpress.com/us/credit-cards/card/green/', ['americanexpress.com']),
  card('blue-cash-preferred', ['Blue Cash Preferred'], 'https://www.americanexpress.com/us/credit-cards/card/blue-cash-preferred/', ['americanexpress.com']),
  card('blue-cash-everyday', ['Blue Cash Everyday'], 'https://www.americanexpress.com/us/credit-cards/card/blue-cash-everyday/', ['americanexpress.com']),
  card('venture-x', ['Capital One Venture X', 'Venture X'], 'https://www.capitalone.com/credit-cards/venture-x/', ['capitalone.com']),
  card('venture', ['Capital One Venture'], 'https://www.capitalone.com/credit-cards/venture/', ['capitalone.com']),
  card('ventureone', ['VentureOne'], 'https://www.capitalone.com/credit-cards/ventureone/', ['capitalone.com']),
  card('savor', ['Capital One Savor'], 'https://www.capitalone.com/credit-cards/savor/', ['capitalone.com']),
  card('quicksilver', ['Quicksilver'], 'https://www.capitalone.com/credit-cards/quicksilver/', ['capitalone.com']),
  card('strata-premier', ['Citi Strata Premier', 'Strata Premier'], 'https://www.citi.com/credit-cards/citi-strata-premier-credit-card', ['citi.com']),
  card('strata', ['Citi Strata'], 'https://www.citi.com/credit-cards/citi-strata-credit-card', ['citi.com']),
  card('double-cash', ['Citi Double Cash', 'Double Cash'], 'https://www.citi.com/credit-cards/citi-double-cash-credit-card', ['citi.com']),
  card('custom-cash', ['Citi Custom Cash', 'Custom Cash'], 'https://www.citi.com/credit-cards/citi-custom-cash-credit-card', ['citi.com']),
  card('discover-it', ['Discover it'], 'https://www.discover.com/credit-cards/cash-back/it-card.html', ['discover.com']),
  card('active-cash', ['Wells Fargo Active Cash', 'Active Cash'], 'https://www.wellsfargo.com/credit-cards/active-cash/', ['wellsfargo.com']),
  card('autograph', ['Wells Fargo Autograph'], 'https://www.wellsfargo.com/credit-cards/autograph/', ['wellsfargo.com']),
  card('premium-rewards', ['Bank of America Premium Rewards', 'Premium Rewards'], 'https://www.bankofamerica.com/credit-cards/products/premium-rewards-credit-card/', ['bankofamerica.com']),
  card('customized-cash', ['Bank of America Customized Cash', 'Customized Cash'], 'https://www.bankofamerica.com/credit-cards/products/cash-back-credit-card/', ['bankofamerica.com']),
  card('altitude-reserve', ['US Bank Altitude Reserve', 'Altitude Reserve'], 'https://www.usbank.com/credit-cards/altitude-reserve-visa-infinite-credit-card.html', ['usbank.com']),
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

/** An annual-fee question that names a mapped card. */
export function feeAsk(query: string): boolean {
  return /\bannual fee\b/i.test(query) && cardsNamed(query).length > 0;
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
