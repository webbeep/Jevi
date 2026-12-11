/**
 * Writes the code-backed answer pages into dist next to the functions that serve them.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { onRequestGet as deals } from '../functions/deals.ts';
import { onRequestGet as dealsMd } from '../functions/deals.md.ts';
import { onRequestGet as priceMd } from '../functions/price-adjust.md.ts';
import { onRequestGet as returnsMd } from '../functions/returns.md.ts';
import { COST_NOW } from '../shared/costNow.ts';
import { renderCitedHtml, renderCitedMarkdown } from '../shared/publicPage.ts';
const ORIGIN = 'https://zo.fyi';

async function textOf(handler: (context: { request: Request }) => Promise<Response> | Response, path: string): Promise<string> {
  const response = await handler({ request: new Request(`${ORIGIN}${path}`) });
  return response.text();
}

export async function writeStaticAnswers(dir: string): Promise<void> {
  await mkdir(`${dir}/a`, { recursive: true });
  for (const row of COST_NOW) {
    const page = { slug: row.slug, question: row.question, answer: row.answer, quote: row.quote, url: row.url };
    await writeFile(`${dir}/a/${row.slug}.html`, renderCitedHtml(page, ORIGIN));
    await writeFile(`${dir}/a/${row.slug}.md`, renderCitedMarkdown(page));
  }
  await writeFile(`${dir}/deals.html`, await textOf(deals, '/deals'));
  await writeFile(`${dir}/deals.md`, await textOf(dealsMd, '/deals.md'));
  await writeFile(`${dir}/returns.md`, await textOf(returnsMd, '/returns.md'));
  await writeFile(`${dir}/price-adjust.md`, await textOf(priceMd, '/price-adjust.md'));
}

await writeStaticAnswers(new URL('../dist', import.meta.url).pathname);
