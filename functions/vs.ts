import { CHATGPT_SECONDS, VS_RECORDED, VS_ROWS, vsScore } from '../shared/vsProof';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function rowHref(question: string): string {
  return `/?${new URLSearchParams({ q: question, from: 'vs' })}`;
}

export const onRequestGet: PagesFunction = ({ request }) => {
  const origin = new URL(request.url).origin;
  const score = vsScore();
  const rows = VS_ROWS.map((row) => {
    const href = escapeHtml(rowHref(row.q));
    const verdict = row.verdict === 'win' ? 'Win' : row.verdict === 'tie' ? 'Tie' : 'Loss';
    return `<a class="row" href="${href}">
      <span>${escapeHtml(row.q)}</span>
      <span><b>${escapeHtml(row.hero)}</b> · ${escapeHtml(row.host)}</span>
      <span>“${escapeHtml(row.chatgpt)}”</span>
      <span>${verdict}</span>
      <span>${row.ms} ms · ${CHATGPT_SECONDS} s</span>
    </a>`;
  }).join('\n');
  const title = 'ZO vs ChatGPT';
  const description = `${score.wins} wins, ${score.ties} ties, ${score.losses} loss. Buying proof from ${VS_RECORDED}.`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${origin}/og/vs.png">
<meta property="og:url" content="${origin}/vs">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${origin}/vs">
<style>
  body { margin: 0; background: #f6f5f2; color: #1c1b19; font: 15px/1.45 ui-sans-serif, system-ui, sans-serif; }
  main { max-width: 1080px; margin: 0 auto; padding: 28px 20px 64px; }
  h1 { font-size: 28px; letter-spacing: -0.03em; margin: 0 0 4px; }
  p.score { margin: 0 0 22px; color: #5c5852; }
  .head, .row { display: grid; grid-template-columns: 1.5fr 1fr 0.7fr 0.45fr 0.85fr; gap: 12px; align-items: baseline; }
  .head { color: #5c5852; font-size: 12px; padding-bottom: 8px; }
  a.row { color: inherit; text-decoration: none; padding: 12px 0; border-top: 1px solid #e4e1da; }
  a.row:hover { background: #fff; }
  b { font-weight: 600; }
  @media (max-width: 760px) {
    .head { display: none; }
    .head, .row { grid-template-columns: 1fr; gap: 2px; }
  }
</style>
</head>
<body>
<main>
  <h1>${title}</h1>
  <p class="score">${description}</p>
  <div class="head"><span>Question</span><span>ZO</span><span>ChatGPT</span><span>Verdict</span><span>Time</span></div>
  ${rows}
</main>
<script>
  navigator.sendBeacon('/api/events', new Blob([JSON.stringify({ name: 'vs_open', props: { ref: 'vs' } })], { type: 'application/json' }));
</script>
</body>
</html>`;
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  });
};
