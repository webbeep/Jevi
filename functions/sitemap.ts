import { listRetailQueries, listSitemapAnswers } from '../server/publicAnswer';
import { listPricePages } from '../server/pricePages';
import { OFFICIAL_DECK } from '../server/officialDeckData';
import { vendorsNamed } from '../server/vendorCatalog';
import { billingViews, splitViews, trapSlug } from '../shared/pricePage';
import { seatVendors } from '../shared/seatMath';
import { askedPages } from '../shared/questionPage';
import { retailFactPages, retailTwinMap } from '../shared/retailDeals';
import { costNowPages } from '../shared/costNow';
import type { Env } from '../server/util';

const PAGES = ['/', '/about', '/vs', '/price', '/cards', '/seats', '/domains', '/domains.md', '/postage', '/postage.md', '/2027', '/2027.md', '/changes', '/changes.md', '/changes/2027-01', '/changes/2027-01.md', '/changes/feed.xml', '/changes/feed.json', '/superseded', '/superseded.md', '/rules', '/rules.md', '/price-changes', '/price-changes.md', '/traps', '/promos', '/deals', '/deals.md', '/deals.rss', '/returns', '/returns.md', '/price-adjust', '/price-adjust.md', '/how', '/check', '/data', '/data/prices.json', '/llms.txt', '/api', '/free-ai-search/', '/google-ai-mode-alternative/', '/privacy', '/terms'];

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  const origin = new URL(request.url).origin;
  const answers = await listSitemapAnswers(env).catch(() => []);
  const twins = retailTwinMap(await listRetailQueries(env).catch(() => []));
  const listed = answers.filter((row) => !twins.has(row.slug));
  const facts = retailFactPages().filter((page) => !twins.has(page.slug));
  const prices = await listPricePages(env).catch(() => []);
  const urls = [
    ...PAGES.map((path) => `${origin}${path}`),
    ...askedPages().map((page) => `${origin}/q/${page.slug}`),
    ...seatVendors().flatMap((vendor) => [`${origin}/seats/${vendor.slug}`, `${origin}/seats/${vendor.slug}.md`]),
    ...listed.flatMap((row) => [`${origin}/a/${row.slug}`, `${origin}/a/${row.slug}.md`]),
    ...facts.flatMap((page) => [`${origin}/a/${page.slug}`, `${origin}/a/${page.slug}.md`]),
    ...costNowPages().flatMap((page) => [`${origin}/a/${page.slug}`, `${origin}/a/${page.slug}.md`]),
    ...prices.flatMap((page) => [`${origin}/price/${page.slug}`, `${origin}/price/${page.slug}.md`]),
    ...splitViews(billingViews(prices)).map((view) => `${origin}/traps/${trapSlug(view)}`),
    ...[...new Set(prices.flatMap((page) => vendorsNamed(page.product).map((vendor) => vendor.id)))].map((id) => `${origin}/cancel/${id}`),
    ...OFFICIAL_DECK.map((card) => `${origin}/how/${card.product}-${card.procedure}`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((loc) => `  <url><loc>${loc.replace(/&/g, '&amp;')}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=300' } });
};
