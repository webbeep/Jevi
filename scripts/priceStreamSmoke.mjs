// Posts the stored page questions to /api/stream. A missing dollar or checked date fails.
// usage: node scripts/priceStreamSmoke.mjs [baseUrl]
import { readFileSync } from 'node:fs';
import { priceSentenceIncomplete } from '../shared/blankPrice.ts';

const base = (process.argv[2] ?? 'https://zo.fyi').replace(/\/$/, '');
const token = readFileSync('/home/ubuntu/.zo-bench-token', 'utf8').trim();
const asks = [
  { query: 'How much does Monday Basic cost per seat?', dollar: '$9' },
  { query: 'How much is Notion Plus?', dollar: '$10' },
  { query: 'What does Dropbox Plus cost?', dollar: '$9.99', also: 'ended December 8' },
];

async function stream(query) {
  const res = await fetch(`${base}/api/stream`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-zo-bench': token,
      'user-agent': 'zo-bench',
    },
    body: JSON.stringify({ kind: 'search', query, freshness: 'any' }),
  });
  const body = await res.text();
  const cache = res.headers.get('x-zo-cache') ?? '';
  let event = 'message';
  const texts = [];
  let engine = '';
  let ms = null;
  for (const line of body.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) {
      let data;
      try { data = JSON.parse(line.slice(5)); } catch { data = null; }
      if (event === 'done' && data && typeof data === 'object') {
        engine = typeof data.engine === 'string' ? data.engine : '';
        ms = typeof data.ms === 'number' ? data.ms : null;
      }
      if (event === 'node' && data?.node) {
        for (const key of ['text', 'caption', 'value']) {
          if (data.node[key]) texts.push(String(data.node[key]));
        }
      }
    }
  }
  return { status: res.status, cache, engine, ms, text: texts.join(' ') };
}

let failed = 0;
for (const ask of asks) {
  const got = await stream(ask.query);
  const incomplete = priceSentenceIncomplete(got.text) || !got.text.includes(ask.dollar) || (ask.also && !got.text.includes(ask.also));
  if (incomplete || got.status !== 200) failed += 1;
  console.log(`${incomplete ? 'FAIL' : 'ok'} ${got.cache} ${got.engine} ${got.ms} ${ask.query}`);
}
process.exit(failed ? 1 : 0);
