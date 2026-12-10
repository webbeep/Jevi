const LEAD = 'Tell me when a rule I follow changes.';
const PRICE = '$9/mo later, free now.';

/** The same offer as /rules. The form is on the HTML page. */
export const onRequestGet: PagesFunction = ({ request }) => {
  const origin = new URL(request.url).origin;
  const body = `# Rules\n\n${LEAD}\n\n${PRICE}\n\nOne CFR part or one agency. Email only.\n\n[HTML](${origin}/rules)\n\n[Superseded rules](${origin}/superseded)\n`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=600' } });
};
