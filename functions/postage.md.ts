import { postagePageLines } from '../shared/postage';

/** The same sentences as /postage. */
export const onRequestGet: PagesFunction = async () => {
  const body = `# Postage\n\nRetail and commercial prices from Notice 123. The holiday price is the October 4, 2026 list, in effect from 12 a.m. CT that day until 12 a.m. CT on January 17, 2027. The regular price is the July 12, 2026 list. Commercial is the commercial cell, not the retail cell.\n\n${postagePageLines().map((line) => `${line}\n`).join('\n')}`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
