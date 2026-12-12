import { billingViews, planSentence, siblingForeignSentences, siblingIntroSentences, splitViews, trapSlug } from '../shared/pricePage';
import { domainCompareLines, domainPageLines } from '../shared/domainPrice';
import { registrarPageLines } from '../shared/registrarPrice';
import { chainPageLines } from '../shared/superseded';
import { planPageLines } from '../shared/planPrice';
import { askedPages } from '../shared/questionPage';
import { loadChangesDesk } from '../server/deskLive';
import { freshPageLines } from '../shared/fresh2027';
import { janPageLines } from '../shared/jan2027';
import { promoPageLines } from '../shared/promoWindow';
import { retailFactPages, retailPageLines, retailTwinMap } from '../shared/retailDeals';
import { returnPageLines } from '../shared/holidayReturns';
import { costNowPages } from '../shared/costNow';
import { postagePageLines } from '../shared/postage';
import { seatPageLines, seatVendors } from '../shared/seatMath';
import { listPricePages, listSeatPricePages } from '../server/pricePages';
import { listRetailQueries, listSitemapAnswers } from '../server/publicAnswer';
import type { Env } from '../server/util';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const origin = new URL(request.url).origin;
  const views = billingViews(await listPricePages(env));
  const seatViews = billingViews(await listSeatPricePages(env));
  const desk = await loadChangesDesk();
  const answers = await listSitemapAnswers(env).catch(() => []);
  const twins = retailTwinMap(await listRetailQueries(env).catch(() => []));
  const answerLinks = answers.filter((row) => !twins.has(row.slug)).map((row) => `- [${row.title.replace(/[\[\]]/g, '')}](${origin}/a/${row.slug}.md)`);
  const factLinks = retailFactPages().filter((page) => !twins.has(page.slug)).map((page) => `- [${page.question}](${origin}/a/${page.slug})`);
  const lines = views.map((view) => `- [${view.product} ${view.plan}](${origin}/price/${view.slugs[0] ?? ''}.md): ${planSentence(view)}`);
  const traps = splitViews(views).map((view) => `- [${view.product} ${view.plan}](${origin}/traps/${trapSlug(view)}): ${planSentence(view)}`);
  const cards = views.filter((view) => view.card).map((view) => `- [${view.product} ${view.plan}](${origin}/price/${view.slugs[0] ?? ''}): ${planSentence(view)}`);
  const siblings = siblingForeignSentences(views).map((line) => `- ${line}`);
  const intros = siblingIntroSentences(views).map((line) => `- ${line}`);
  const body = `# ZO\n\n> Prices checked on the vendor page.\n\n- [Price data](${origin}/data): Verified SaaS and subscription prices. Free JSON at ${origin}/data/prices.json. Attribute zo.fyi.\n\n- [Price traps](${origin}/traps): Promo, first-year, struck, and fee figures beside the plan price.\n\n- [Promo windows](${origin}/promos): The promo price, the struck-through price, the billing period, and the end date, when the vendor page states them.\n\n- [Retail sales](${origin}/deals): The sale price, the reference price in the page's own words, and the dates the page states. Markdown at ${origin}/deals.md. RSS at ${origin}/deals.rss.\n\n- [Holiday return windows](${origin}/returns): The purchase window, the last return day, and the product exceptions each retailer page states. Markdown at ${origin}/returns.md.\n\n- [Price adjustment](${origin}/price-adjust): Whether the retailer page states a price-adjustment window, and the last day it states. Markdown at ${origin}/price-adjust.md.\n\n- [How to](${origin}/how): Stored steps quoted from each product's help page.\n\n- [Card annual fees](${origin}/cards): Annual fees stated on the issuer page.\n\n- [Foreign transaction fees](${origin}/cards#foreign-transaction-fees): Foreign transaction fees that differ inside a card family.\n\n- [Purchase intro APR](${origin}/cards#purchase-intro-apr): Purchase intro lengths that differ inside a card family.\n\n- [Real team cost](${origin}/seats): Seat floors, blocks, and the yearly cost at 1, 6, 11, and 31 people.\n\n- [Domain renewal](${origin}/domains): Porkbun first-year registration and renewal, and the 2-year and 5-year totals.\n\n- [Postage](${origin}/postage): Retail and commercial holiday and July 12 prices, and the January 17, 2027 retail base. The fuel surcharge is separate.\n\n- [2027 changes](${origin}/2027): Federal Register dollar changes from the last 14 days. The 2026 figure is current until the effective date.

- [January 2027 changes](${origin}/changes/2027-01): One card per change read from a primary page. Old to new when that page states both, the effective date, and the primary URL.

- [API](${origin}/api): Keyless answers from stored January 2027 changes. Pro API $2 per 1k (waitlist). GET /api/v1/answer?q= returns answer, source_url, changed_from, effective_date, and ms.\n\n- [72-hour changes](${origin}/changes): ${desk.intro}\n\n- [Superseded rules](${origin}/superseded): The figure or date in force after a correction, delay, withdrawal, or stay, with the earlier document and the change.\n\n- [Plan price changes](${origin}/price-changes): The price in force now, the earlier price on the official page, and the date that price applies.\n\n- [Rules](${origin}/rules): Tell me when a rule I follow changes. $9/mo later, free now. One CFR part or one agency. Email only.\n\n${seatVendors().map((vendor) => `- [${vendor.product} team cost](${origin}/seats/${vendor.slug}): The seat floor, blocks, or user cap ${vendor.product} states.`).join('\n')}\n\n${lines.join('\n')}\n\n${traps.join('\n')}\n\n${cards.join('\n')}\n\n${siblings.join('\n')}\n\n${intros.join('\n')}\n\n${seatPageLines(seatViews).map((line) => `- ${line}`).join('\n')}\n\n${domainPageLines().map((line) => `- ${line}`).join('\n')}\n\n${domainCompareLines().map((line) => `- ${line}`).join('\n')}\n\n${registrarPageLines().map((line) => `- ${line}`).join('\n')}\n\n${postagePageLines().map((line) => `- ${line}`).join('\n')}\n\n${freshPageLines().map((line) => `- ${line}`).join('\n')}\n\n${janPageLines().map((line) => `- ${line}`).join('\n')}\n\n${promoPageLines().map((line) => `- ${line}`).join('\n')}\n\n${retailPageLines().map((line) => `- ${line}`).join('\n')}\n\n${returnPageLines().map((line) => `- ${line}`).join('\n')}\n\n${costNowPages().map((page) => `- [${page.question}](${origin}/a/${page.slug})`).join('\n')}\n\n${factLinks.join('\n')}\n\n${desk.lines.map((line) => `- ${line}`).join('\n')}\n\n${chainPageLines().map((line) => `- ${line}`).join('\n')}\n\n${planPageLines().map((line) => `- ${line}`).join('\n')}\n\n${askedPages().map((page) => `- [${page.question}](${origin}/q/${page.slug})`).join('\n')}\n\n# Published answers\n\n${answerLinks.join('\n')}\n`;
  return new Response(body, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
