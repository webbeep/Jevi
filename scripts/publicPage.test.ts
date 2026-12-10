import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerSlug, publicAnswerFromFrames, renderAnswerHtml, renderAnswerMarkdown, shareCardFromFrames, shareView } from '../shared/publicPage.ts';
import { shareDocument } from '../shared/crawler.ts';
import { cardPng, shareCardRgb } from '../server/ogPng.ts';

const frame = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

test('the same question always gets the same answer path', () => {
  assert.equal(answerSlug('  Kindle  vs Kobo? '), answerSlug('kindle vs kobo'));
  assert.match(answerSlug('Kindle vs Kobo'), /^kindle-vs-kobo-[a-f0-9]{8}$/);
});

test('a finished card becomes indexable HTML with its title, description, and body', () => {
  const page = publicAnswerFromFrames('Kindle vs Kobo', [
    frame('head', { title: 'Kindle and Kobo', subtitle: 'A side by side look' }),
    frame('node', { node: { type: 'text', text: 'Kindle is lighter. Kobo has more formats.' } }),
    frame('done', { engine: 'composed' }),
  ]);
  assert.ok(page);
  const html = renderAnswerHtml(page, 'https://zo2.pages.dev');
  assert.match(html, /<title>Kindle and Kobo<\/title>/);
  assert.match(html, /name="robots" content="index, follow"/);
  assert.match(html, /property="og:title" content="Kindle and Kobo"/);
  assert.match(html, /name="twitter:title" content="Kindle and Kobo"/);
  assert.doesNotMatch(html, /property="og:title" content="zo"/);
  assert.doesNotMatch(html, /Good search should be free/);
  assert.match(html, /name="description" content="Kindle is lighter\. Kobo has more formats\."/);
  assert.match(html, /"text":"Kindle is lighter\. Kobo has more formats\."/);
  assert.match(html, /rel="canonical" href="https:\/\/zo2\.pages\.dev\/a\/kindle-vs-kobo-[a-f0-9]{8}"/);
  assert.match(html, /name="robots" content="index, follow"/);
  assert.doesNotMatch(html, /noindex/);
  assert.match(html, /Kindle is lighter\. Kobo has more formats\./);
  assert.match(html, /property="og:image" content="https:\/\/zo2\.pages\.dev\/og\/kindle-vs-kobo-[a-f0-9]{8}\.png"/);
});

test('a repeated caption is one sentence, with the source URL left whole', () => {
  const sentence = 'The transfer price you pay for .ai at Namecheap is $99.98. The regular transfer is $99.98. Namecheap does not add the $0.20 ICANN fee to this extension. From https://www.namecheap.com/domains/, checked Dec 8, 2026.';
  const page = {
    slug: 'ai-transfer-abcd1234',
    query: 'What is the listed transfer price of .ai at Namecheap?',
    title: '.ai transfer',
    description: '$99.98 transfer The transfer price…',
    body: ['$99.98', 'transfer', sentence, `${sentence} [1]`, 'namecheap.com'].join('\n'),
  };
  const html = renderAnswerHtml(page, 'https://zo.fyi');
  const paragraphs = html.match(/<p>(.*?)<\/p>/gs) ?? [];
  assert.equal(paragraphs.filter((line) => line.includes(sentence)).length, 1);
  assert.doesNotMatch(html, / \[1\]/);
  assert.match(html, /name="description" content="The transfer price you pay for \.ai at Namecheap is \$99\.98\./);
  assert.match(html, /From https:\/\/www\.namecheap\.com\/domains\/, checked Dec 8, 2026\./);
  assert.doesNotMatch(html, /content="[^"]*…/);
  assert.match(html, /rel="canonical" href="https:\/\/zo\.fyi\/a\/ai-transfer-abcd1234"/);
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1] ?? '{}') as { mainEntity: { acceptedAnswer: { text: string } }[] };
  assert.equal(data.mainEntity[0]?.acceptedAnswer.text, sentence);
  const markdown = renderAnswerMarkdown(page);
  assert.equal(markdown.split(sentence).length - 1, 1);
  assert.match(markdown, /^# \.ai transfer/m);
});

test('a clipped question title is the full question once', () => {
  const query = 'I bought a globe at Best Buy on December 31, 2026, what is the last day to return it?';
  const page = {
    slug: 'i-bought-a-globe-at-best-buy-on-december-31-2026-3409ecf7',
    query,
    title: `${query.slice(0, 69).trim()}…`,
    description: 'Jan. 15, 2027.',
    body: 'Jan. 15, 2027 is the last day Best Buy states for most purchases.',
  };
  const html = renderAnswerHtml(page, 'https://zo.fyi');
  assert.match(html, /<title>I bought a globe at Best Buy on December 31, 2026, what is the last day to return it\?<\/title>/);
  assert.equal(html.match(/<h1>(.*?)<\/h1>/)?.[1], query);
  assert.equal(html.includes('class="ask"'), false);
  assert.equal(html.includes('…'), false);
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
});

test('a picker, an empty shell, and a degraded answer are not published', () => {
  assert.equal(
    publicAnswerFromFrames('Who is Ray Lee', [frame('done', { choices: [{ name: 'A' }] })]),
    undefined,
  );
  assert.equal(publicAnswerFromFrames('empty', [frame('done', { engine: 'composed' })]), undefined);
  assert.equal(
    publicAnswerFromFrames('down', [
      frame('node', { node: { type: 'text', text: 'nothing' } }),
      frame('notice', { degraded: true }),
      frame('done', { degraded: true }),
    ]),
    undefined,
  );
});

test('a published answer keeps the app card, including a portrait on the profile', () => {
  const portrait = 'https://media.licdn.com/dms/image/v2/D5603AQHexample/profile-displayphoto-shrink_200_200/0/1';
  const share = shareCardFromFrames('Who is Tim from Blueflame', [
    frame('head', { title: 'Timothy Estrada', subtitle: 'BlueFlame AI' }),
    frame('search', { query: 'Tim at Blueflame', results: [{ title: 'Timothy Estrada', url: 'https://www.linkedin.com/in/timothy-estrada', snippet: 'BlueFlame', domain: 'linkedin.com', image: portrait }] }),
    frame('node', { index: 0, node: { type: 'profile', name: 'Timothy Estrada', imageSrc: portrait, facts: [{ label: 'Work', value: 'BlueFlame AI' }] } }),
    frame('followups', ['What does BlueFlame AI build?']),
    frame('done', { engine: 'composed' }),
  ]);
  assert.ok(share);
  assert.equal(share.card.title, 'Timothy Estrada');
  assert.equal(share.card.body[0]?.type, 'profile');
  assert.equal(share.card.body[0] && 'imageSrc' in share.card.body[0] ? share.card.body[0].imageSrc : '', portrait);
  assert.equal(share.results[0]?.url, 'https://www.linkedin.com/in/timothy-estrada');
  assert.deepEqual(share.followups, ['What does BlueFlame AI build?']);
  const page = publicAnswerFromFrames('Who is Tim from Blueflame', [
    frame('head', { title: 'Timothy Estrada', subtitle: 'BlueFlame AI' }),
    frame('node', { index: 0, node: { type: 'profile', name: 'Timothy Estrada', imageSrc: portrait } }),
    frame('done', { engine: 'composed' }),
  ]);
  assert.ok(page);
  const view = shareView(page, share);
  assert.equal(view.card.title, 'Timothy Estrada');
  assert.equal(view.query, 'Who is Tim from Blueflame');
});

test('an older share with no stored card still opens as a card', () => {
  const page = {
    slug: 'tim-from-blueflame-abcd1234',
    query: 'Who is Tim from Blueflame',
    title: 'Timothy Estrada',
    description: 'BlueFlame AI',
    body: 'Timothy Estrada\nBlueFlame AI',
  };
  const view = shareView(page, undefined);
  assert.equal(view.card.title, 'Timothy Estrada');
  assert.equal(view.card.body.length, 2);
  assert.equal(view.card.body[0]?.type, 'text');
});

test('a spliced quote is one sentence that states the figure once', () => {
  const page = {
    slug: 'what-percent-off-furniture-does-leesa-state-on-t-3585af3d',
    query: 'What percent off furniture does Leesa state on the sale offer terms?',
    title: 'Leesa Furniture',
    description: 'Leesa says 25% (“valid for items purchased separately. 25% Off Mattresses Discount automatically”) Off Furniture.',
    body: 'Leesa says 25% (“valid for items purchased separately. 25% Off Mattresses Discount automatically”) Off Furniture. Discount automatically applied to furniture.',
  };
  const html = renderAnswerHtml(page, 'https://zo.fyi');
  assert.match(html, /rel="canonical" href="https:\/\/zo\.fyi\/a\/what-percent-off-furniture-does-leesa-state-on-t-3585af3d"/);
  assert.match(html, /What percent off furniture does Leesa state on the sale offer terms\?/);
  assert.match(html, /25% Off Furniture/);
  assert.doesNotMatch(html, /“valid for items purchased separately/);
  const paragraphs = html.match(/<p>(.*?)<\/p>/gs) ?? [];
  assert.equal(paragraphs.filter((line) => line.includes('25%')).length, 1);
});

test('a browser opens the app and a crawler gets the page', () => {
  const chrome = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
  assert.equal(shareDocument(chrome), 'app');
  assert.equal(shareDocument(''), 'app');
  assert.equal(shareDocument(null), 'app');
  assert.equal(shareDocument('curl/8.7.1'), 'app');
  assert.equal(shareDocument('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), 'page');
  assert.equal(shareDocument('Twitterbot/1.0'), 'page');
  assert.equal(shareDocument('facebookexternalhit/1.1'), 'page');
  assert.equal(shareDocument('LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)'), 'page');
  assert.equal(shareDocument('Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)'), 'page');
  assert.equal(shareDocument('WhatsApp/2.23.20.0'), 'page');
  assert.equal(shareDocument('Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/2.23.20.0'), 'app');
  assert.equal(shareDocument('Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'), 'app');
});

test('a picker is not stored as a share card', () => {
  assert.equal(
    shareCardFromFrames('Who is Ray Lee', [frame('done', { choices: [{ name: 'A' }] })]),
    undefined,
  );
});

test('an answer card image is a PNG of that card, not a flat panel', async () => {
  const png = await cardPng('Kindle and Kobo', '8,849 m');
  assert.equal(png[0], 137);
  assert.equal(png[1], 80);
  assert.equal(png[2], 78);
  assert.equal(png[3], 71);
  assert.ok(png.length > 1000);
  const withFigure = shareCardRgb('Kindle and Kobo', '8,849 m');
  const other = shareCardRgb('A different title', '$14.99');
  const bare = shareCardRgb('Kindle and Kobo');
  assert.notDeepEqual(withFigure, other);
  assert.notDeepEqual(withFigure, bare);
  let colored = 0;
  let bright = 0;
  for (let i = 0; i < withFigure.length; i += 3) {
    const r = withFigure[i] ?? 0;
    const g = withFigure[i + 1] ?? 0;
    const b = withFigure[i + 2] ?? 0;
    if (Math.abs(r - g) > 8 || Math.abs(g - b) > 8) colored += 1;
    if (r > 220 && g > 220 && b > 220) bright += 1;
  }
  assert.ok(colored > 1000, 'the background is not a flat gray');
  assert.ok(bright > 200, 'the title and figure are drawn');
});
