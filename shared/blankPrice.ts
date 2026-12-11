/**
 * A price sentence whose dollar was removed. Those sentences are not published.
 * The stored /price sentence is served instead, or a plain "not stored" line.
 */

const BLANK_PRICE = [
  'costs /',
  'costs billed',
  ' /month billed',
  'first month is,',
  'yearly total is,',
];

export function blankPriceSentence(text: string): boolean {
  return BLANK_PRICE.some((part) => text.includes(part));
}

/**
 * A stored price sentence lost its dollar, or it says checked and names no date.
 * “costs /seat” and “costs billed monthly, /month” are both incomplete.
 */
export function priceSentenceIncomplete(text: string): boolean {
  if (blankPriceSentence(text)) return true;
  if (!/\bcosts\b/i.test(text) || !/\bchecked\b/i.test(text)) return false;
  const dated = /checked\s+[A-Z][a-z]{2}\b/.test(text) || /checked\s+20\d{2}-\d{2}-\d{2}/i.test(text);
  return !dated;
}

/** Keep the stored sentence when grounding drops its dollar or its checked date. */
export function keptPriceText(stored: string, grounded: string): string {
  if (!stored) return grounded;
  const lostDollar = /\$\d/.test(stored) && !/\$\d/.test(grounded);
  const lostChecked = /checked [A-Z]/.test(stored) && !/checked [A-Z]/.test(grounded);
  if (lostDollar || lostChecked || blankPriceSentence(grounded)) return stored;
  return grounded;
}

function withCite(line: string, sentence: string): string {
  const tail = line.match(/\s*\[\d+\][\s\S]*$/);
  return tail ? `${sentence}${tail[0]}` : sentence;
}

/**
 * Replace a blank published sentence with the stored /price sentence.
 * Undefined when the page is already fine.
 */
export function filledPriceCopy(
  body: string,
  description: string,
  sentence: string | undefined,
): { body: string; description: string } | undefined {
  if (!blankPriceSentence(body) && !blankPriceSentence(description)) return undefined;
  const next = sentence && /\$\d/.test(sentence) && !blankPriceSentence(sentence) ? sentence : 'The price is not stored.';
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const line of body.split('\n')) {
    const replaced = blankPriceSentence(line) ? withCite(line, next) : line;
    if (seen.has(replaced)) continue;
    seen.add(replaced);
    lines.push(replaced);
  }
  return { body: lines.join('\n'), description: blankPriceSentence(description) ? withCite(description, next) : description };
}

export function canPublishText(body: string, description: string): boolean {
  return !blankPriceSentence(body) && !blankPriceSentence(description);
}
