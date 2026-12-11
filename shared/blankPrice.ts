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
  const lines = body.split('\n');
  lines[0] = withCite(lines[0] ?? '', next);
  return { body: lines.join('\n'), description: withCite(description, next) };
}

export function canPublishText(body: string, description: string): boolean {
  return !blankPriceSentence(body) && !blankPriceSentence(description);
}
