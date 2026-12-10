/**
 * A figure in an answer stays only when that figure is on the cited page.
 * The quote is a slice of that page. Nothing is written in that is not on the page.
 */

const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\\.?';

const FIGURE = new RegExp(
  [
    `AUD\\s+\\$\\s?\\d[\\d,]*(?:\\.\\d+)?`,
    `[$£€]\\s?\\d{1,3}(?:,\\d{3})*(?:\\.\\d+)?(?:\\/(?:month|year))?`,
    `\\b\\d[\\d,]*(?:\\.\\d+)?\\s?%`,
    `${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}`,
    `\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH}\\s+\\d{4}`,
    `\\b\\d+\\s+FR\\s+\\d+\\b`,
    `\\b\\d{4}-\\d{3,}\\b`,
    `\\b\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?\\b`,
    `\\b\\d+\\.\\d+\\b`,
    `\\b(?:19|20)\\d{2}\\b`,
  ].join('|'),
  'gi',
);

export interface FigureQuote {
  figure: string;
  quote: string;
}

export interface GroundedAnswer {
  text: string;
  hero?: string;
  quotes: FigureQuote[];
  dropped: string[];
}

function collapse(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** Prose figures. Digits inside a URL are the link, not a figure. */
export function figuresIn(text: string): string[] {
  const prose = text.replace(/https?:\/\/\S+/g, ' ');
  const found: string[] = [];
  for (const match of prose.matchAll(FIGURE)) {
    const figure = match[0]!.replace(/\s+/g, ' ').trim();
    if (!found.some((item) => item.toLowerCase() === figure.toLowerCase())) found.push(figure);
  }
  return found;
}

/** A short slice of the page that contains the figure. Undefined when the page does not. */
export function quoteAround(snapshot: string, figure: string): string | undefined {
  const plain = collapse(snapshot);
  const at = plain.toLowerCase().indexOf(figure.toLowerCase());
  if (at < 0 || !figure) return undefined;
  let start = Math.max(0, at - 36);
  let end = Math.min(plain.length, at + figure.length + 36);
  while (start > 0 && plain[start - 1] !== ' ') start -= 1;
  while (end < plain.length && plain[end] !== ' ' && plain[end] !== undefined) end += 1;
  const quote = plain.slice(start, end).trim();
  if (!plain.toLowerCase().includes(quote.toLowerCase())) return undefined;
  if (!quote.toLowerCase().includes(figure.toLowerCase())) return undefined;
  return quote;
}

function mapProse(text: string, edit: (prose: string) => string): string {
  const parts = text.split(/(https?:\/\/\S+)/g);
  return parts.map((part, index) => (index % 2 === 1 ? part : edit(part))).join('');
}

function dropFigure(text: string, figure: string): string {
  const escaped = figure.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let pending = true;
  return mapProse(text, (prose) => {
    if (!pending) return prose;
    const next = prose.replace(new RegExp(escaped, 'i'), '');
    if (next !== prose) pending = false;
    return next;
  });
}

/** Keeps a figure only when the page snapshot contains it, and puts that slice next to the figure. */
export function groundAnswer(text: string, hero: string | undefined, snapshot: string): GroundedAnswer {
  const plain = collapse(snapshot);
  if (!plain) {
    const dropped = figuresIn(`${hero ?? ''} ${text}`);
    let next = text;
    for (const figure of dropped) next = dropFigure(next, figure);
    next = next.replace(/\s{2,}/g, ' ').replace(/\s+([.,])/g, '$1').replace(/\b(?:Checked|Published)\s*\./g, '').trim();
    const heroHasFigure = !!hero && figuresIn(hero).some((figure) => dropped.some((item) => item.toLowerCase() === figure.toLowerCase()));
    return { text: next, hero: heroHasFigure ? undefined : hero, quotes: [], dropped };
  }
  let next = text;
  const dropped: string[] = [];
  const quotes: FigureQuote[] = [];
  for (const figure of figuresIn(`${hero ?? ''} ${text}`)) {
    const quote = quoteAround(plain, figure);
    if (!quote) {
      dropped.push(figure);
      next = dropFigure(next, figure);
      continue;
    }
    quotes.push({ figure, quote });
  }
  next = next.replace(/\s{2,}/g, ' ').replace(/\s+([.,])/g, '$1').replace(/\b(?:Checked|Published)\s*\./g, '').trim();
  let nextHero = hero;
  if (nextHero && figuresIn(nextHero).some((figure) => dropped.some((item) => item.toLowerCase() === figure.toLowerCase()))) {
    nextHero = undefined;
  }
  const attached: string[] = [];
  for (const item of quotes) {
    if (!attached.some((quote) => quote.toLowerCase() === item.quote.toLowerCase())) attached.push(item.quote);
  }
  const lines = [next, ...attached.map((quote) => `“${quote}”`)].filter(Boolean);
  return { text: lines.join('\n'), hero: nextHero, quotes, dropped };
}

/** A quote parked inside a sentence is removed. The sentence keeps its own figure. */
export function unspliceQuote(text: string): string {
  return text.replace(/\s*\(“[^”]*”\)/g, '').replace(/[ \t]{2,}/g, ' ').trim();
}
