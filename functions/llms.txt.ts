import { billingViews, planSentence, splitViews, trapSlug } from '../shared/pricePage';
import { listPricePages } from '../server/pricePages';
import type { Env } from '../server/util';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const origin = new URL(request.url).origin;
  const views = billingViews(await listPricePages(env));
  const lines = views.map((view) => `- [${view.product} ${view.plan}](${origin}/price/${view.slugs[0] ?? ''}.md): ${planSentence(view)}`);
  const traps = splitViews(views).map((view) => `- [${view.product} ${view.plan}](${origin}/traps/${trapSlug(view)}): ${planSentence(view)}`);
  const cards = views.filter((view) => view.card).map((view) => `- [${view.product} ${view.plan}](${origin}/price/${view.slugs[0] ?? ''}): ${planSentence(view)}`);
  const body = `# ZO\n\n> Prices checked on the vendor page.\n\n- [Price data](${origin}/data): Verified SaaS and subscription prices. Free JSON at ${origin}/data/prices.json. Attribute zo.fyi.\n\n- [Price traps](${origin}/traps): Promo, first-year, struck, and fee figures beside the plan price.\n\n- [Card annual fees](${origin}/cards): Annual fees stated on the issuer page.\n\n${lines.join('\n')}\n\n${traps.join('\n')}\n\n${cards.join('\n')}\n`;
  return new Response(body, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
