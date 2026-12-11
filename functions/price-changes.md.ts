import { planPageLines } from '../shared/planPrice';

/** The same sentences as /price-changes. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const body = `# Plan price changes\n\nThe price in force now, the earlier price on the official page, and the date that price applies.\n\n${planPageLines().map((line) => `${line}\n`).join('\n')}\n\n[HTML](${origin}/price-changes)\n`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
