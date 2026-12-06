import { pricePhrase } from '../shared/pricePage';
import { listPricePages } from '../server/pricePages';
import type { Env } from '../server/util';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const origin = new URL(request.url).origin;
  const pages = await listPricePages(env);
  const lines = pages.map((page) => `- [${page.product} ${page.plan}](${origin}/price/${page.slug}.md): ${pricePhrase(page)}`);
  const body = `# ZO\n\n> Prices checked on the vendor page.\n\n- [Price data](${origin}/data): Verified SaaS and subscription prices. Free JSON at ${origin}/data/prices.json. Attribute zo.fyi.\n\n${lines.join('\n')}\n`;
  return new Response(body, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=600' },
  });
};
