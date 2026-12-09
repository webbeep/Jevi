/**
 * The recorded 30-question comparison. ChatGPT cells are one short figure each.
 * The times are the last scored run. This file does not start a search.
 */

export type VsVerdict = 'win' | 'tie' | 'loss';

export interface VsRow {
  q: string;
  hero: string;
  host: string;
  chatgpt: string;
  verdict: VsVerdict;
  ms: number;
}

/** ChatGPT's recorded median on the original twenty. */
export const CHATGPT_SECONDS = 4.3;

/** The /vs table is the buying proof from this day. A later price is not this table. */
export const VS_RECORDED = 'Dec 5, 2026';

export const VS_ROWS: readonly VsRow[] = [
  { q: 'What is the Slack Pro price per user per month in the US?', hero: '$8.75', host: 'slack.com', chatgpt: '$8.75', verdict: 'tie', ms: 2784 },
  { q: 'What is the Notion Plus price per member per month when billed monthly?', hero: '$12', host: 'notion.com', chatgpt: '$12', verdict: 'win', ms: 115 },
  { q: 'What is the GitHub Team price per user per month?', hero: '$4', host: 'github.com', chatgpt: '$4', verdict: 'win', ms: 216 },
  { q: 'What is the Figma Professional price per full seat per month?', hero: '$20', host: 'figma.com', chatgpt: '$20', verdict: 'win', ms: 291 },
  { q: 'What is the Zoom Workplace Pro price per user per month?', hero: '$16.99', host: 'zoom.us', chatgpt: '$16.99', verdict: 'win', ms: 82 },
  { q: 'What is the Apple iPhone 16 128GB unlocked starting price in the US?', hero: '$829', host: 'apple.com', chatgpt: '$829', verdict: 'tie', ms: 224 },
  { q: 'What is the Samsung Galaxy S25 128GB unlocked starting price in the US?', hero: '$799.99', host: 'news.samsung.com', chatgpt: '$799.99', verdict: 'win', ms: 1453 },
  { q: 'What is the Google Pixel 9 128GB unlocked starting price in the US?', hero: '$799', host: 'blog.google', chatgpt: '$799', verdict: 'win', ms: 1702 },
  { q: 'What is the Apple iPhone 16 Pro 128GB unlocked starting price in the US?', hero: '$999', host: 'apple.com', chatgpt: '$999', verdict: 'win', ms: 968 },
  { q: 'What is the Samsung Galaxy S25 Ultra 256GB unlocked starting price in the US?', hero: '$1,299.99', host: 'news.samsung.com', chatgpt: '$1,299.99', verdict: 'win', ms: 300 },
  { q: 'What is the Spotify Premium individual price per month in the US?', hero: '$12.99', host: 'spotify.com', chatgpt: '$12.99', verdict: 'tie', ms: 189 },
  { q: 'What is the Netflix Standard plan price per month in the US?', hero: '$19.99', host: 'help.netflix.com', chatgpt: '$19.99', verdict: 'tie', ms: 79 },
  { q: 'What is the YouTube Premium individual price per month in the US?', hero: '$15.99', host: 'youtube.com', chatgpt: '$15.99', verdict: 'tie', ms: 239 },
  { q: 'What is the Disney+ monthly price in the US with ads?', hero: '$12.49', host: 'disneyplus.com', chatgpt: '$12.49', verdict: 'win', ms: 98 },
  { q: 'What is the Hulu with ads price per month in the US?', hero: '$12.49', host: 'hulu.com', chatgpt: '$12.49', verdict: 'tie', ms: 575 },
  { q: 'What is the Chase Sapphire Preferred annual fee in US dollars?', hero: '$95', host: 'creditcards.chase.com', chatgpt: '$95', verdict: 'win', ms: 2068 },
  { q: 'What is the American Express Gold Card annual fee in US dollars?', hero: '$325', host: 'americanexpress.com', chatgpt: '$325', verdict: 'win', ms: 356 },
  { q: 'What is the Capital One Venture X annual fee in US dollars?', hero: '$395', host: 'capitalone.com', chatgpt: '$395', verdict: 'win', ms: 70 },
  { q: 'What is the Chase Sapphire Reserve annual fee in US dollars?', hero: '$795', host: 'creditcards.chase.com', chatgpt: '$795', verdict: 'win', ms: 435 },
  { q: 'What is the Citi Strata Premier annual fee in US dollars?', hero: '$95', host: 'citi.com', chatgpt: '$95', verdict: 'win', ms: 146 },
  { q: 'What is the Asana Starter price in the US?', hero: '$13.49', host: 'asana.com', chatgpt: '$10.99', verdict: 'win', ms: 222 },
  { q: 'What is the 1Password Individual price in the US?', hero: '$4.99', host: '1password.com', chatgpt: '$3.99', verdict: 'win', ms: 84 },
  { q: 'What is the Spotify Duo price per month in the US?', hero: '$18.99', host: 'spotify.com', chatgpt: '$18.99', verdict: 'tie', ms: 150 },
  { q: 'What is the Hulu price per month in the US with no ads?', hero: '$21.49', host: 'hulu.com', chatgpt: '$21.49', verdict: 'tie', ms: 565 },
  { q: 'What is the unlocked Samsung Galaxy S25 price in the US?', hero: '$799.99', host: 'news.samsung.com', chatgpt: '$799.99', verdict: 'win', ms: 123 },
  { q: 'What is the unlocked Google Pixel 9 price in the US?', hero: '$799', host: 'blog.google', chatgpt: '$550–$570', verdict: 'loss', ms: 1591 },
  { q: 'What is the American Express Green Card annual fee in US dollars?', hero: '$150', host: 'americanexpress.com', chatgpt: '$150', verdict: 'win', ms: 5664 },
  { q: 'What is the Chase Freedom Flex annual fee in US dollars?', hero: '$0', host: 'creditcards.chase.com', chatgpt: '$0', verdict: 'tie', ms: 254 },
  { q: 'What is the Citi Double Cash annual fee in US dollars?', hero: '$0', host: 'citi.com', chatgpt: '$0', verdict: 'win', ms: 126 },
  { q: 'What is the capital of Japan?', hero: 'Tokyo', host: 'en.wikipedia.org', chatgpt: 'Tokyo', verdict: 'win', ms: 5976 },
];

export function vsScore(rows: readonly VsRow[] = VS_ROWS): { wins: number; ties: number; losses: number } {
  return {
    wins: rows.filter((row) => row.verdict === 'win').length,
    ties: rows.filter((row) => row.verdict === 'tie').length,
    losses: rows.filter((row) => row.verdict === 'loss').length,
  };
}

/** Props for answer_done when the visit started on /vs. No question text. */
export function referralProps(from: string | null | undefined): { ref?: 'vs' } {
  return from === 'vs' ? { ref: 'vs' } : {};
}
