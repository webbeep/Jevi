import { chainPageLines } from '../shared/superseded';

/** The same sentences as /superseded. */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const origin = new URL(request.url).origin;
  const body = `# Superseded rules\n\nThe figure or date in force now. Each sentence names the earlier document, the change, the dates, and the Federal Register link. Newest change first.\n\n${chainPageLines().map((line) => `${line}\n`).join('\n')}\n\n[HTML](${origin}/superseded)\n\n[72-hour changes](${origin}/changes)\n\n[2027 changes](${origin}/2027)\n`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
