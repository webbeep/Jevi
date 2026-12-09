import { changeLine, listPriceChanges } from '../server/priceChanges';
import { deskPageLines } from '../shared/desk72';
import type { Env } from '../server/util';

/** Federal Register figures from the last 72 hours, then the vendor ledger. */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const origin = new URL(request.url).origin;
  const changes = await listPriceChanges(env);
  const ledger = changes.map((change) => changeLine(change)).join('\n\n');
  const body = `# Price changes\n\nFederal Register figures filed or published in the last 72 hours, newest first. A sentence names the filing, the publication date, and the effective date.\n\n${deskPageLines().map((line) => `${line}\n`).join('\n')}\n\n## Vendor ledger\n\nOne sentence per change. The old figure is an archived page. The new figure is the vendor page.\n\n${ledger}\n\n[HTML](${origin}/changes)\n\n[2027 changes](${origin}/2027)\n\n[Superseded rules](${origin}/superseded)\n\n[Postage](${origin}/postage)\n`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
