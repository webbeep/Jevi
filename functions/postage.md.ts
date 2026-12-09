import { postagePageLines } from '../shared/postage';

/** The same sentences as /postage. */
export const onRequestGet: PagesFunction = async () => {
  const body = `# Postage\n\nRetail and commercial prices from Notice 123. The holiday price is the October 4, 2026 list, in effect from 12 a.m. CT that day until 12 a.m. CT on January 17, 2027. The regular price is the July 12, 2026 list. Starting January 17, 2027, the retail base is the Federal Register figure. The 11.00% fuel surcharge is separate. An all-in is computed and is not a posted price. Postal Explorer still marks the January 2027 price file Proposed. The July 12 list is not the January 17 price. Commercial is the commercial cell, not the retail cell.\n\n${postagePageLines().map((line) => `${line}\n`).join('\n')}\n\n[2027 changes](/2027)\n\n[72-hour changes](/changes)\n\n[Superseded rules](/superseded)\n`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
