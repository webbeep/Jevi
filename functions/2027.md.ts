import { freshPageLines } from '../shared/fresh2027';

/** The same sentences as /2027. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const body = `# 2027 changes\n\nDollar changes whose Federal Register abstract states one figure and the next. A 2026, current, or today question uses the old figure and names the date it changes. A 2027 question uses the new figure. Each row names the publication date and the document.\n\n${freshPageLines().map((line) => `${line}\n`).join('\n')}\n\n[Postage](${origin}/postage)\n\n[72-hour changes](${origin}/changes)\n\n[Superseded rules](${origin}/superseded)\n`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
