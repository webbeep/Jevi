import { domainCompareLines, domainPageLines } from '../shared/domainPrice';
import { registrarPageLines } from '../shared/registrarPrice';

/** The same sentences as /domains. */
export const onRequestGet: PagesFunction = async () => {
  const body = `# Domain renewal\n\n${domainPageLines().map((line) => `${line}\n`).join('\n')}\n# Five-year comparisons\n\n${domainCompareLines().map((line) => `${line}\n`).join('\n')}\n# Registrar roles\n\n${registrarPageLines().map((line) => `${line}\n`).join('\n')}`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
