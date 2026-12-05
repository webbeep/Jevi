#!/usr/bin/env node
// Frozen card-accuracy set. A card is not shipped until every ask scores at least 6 of 8 and none show Cited 0.
// usage: node --experimental-strip-types --import ./scripts/register-hook.mjs scripts/accuracy-set.mjs [baseUrl]
// Without a base URL, prints the set. With one, each ask is streamed once (x-zo-refresh) and scored.

import { ACCURACY_SET, scoreCard } from '../shared/accuracy.ts';

const base = process.argv.slice(2).find((arg) => /^https?:/.test(arg))?.replace(/\/$/, '');

function citedZeroLabel(score) {
  return score.citedZero ? 'Cited 0' : `cited ${score.claims.find((claim) => claim.id === 'cited')?.ok ? 'yes' : 'no'}`;
}

if (!base) {
  console.log(JSON.stringify({ queries: ACCURACY_SET.length, gate: '6 of 8 and zero Cited 0', asks: ACCURACY_SET }, null, 2));
  process.exit(0);
}

const UA = 'Mozilla/5.0 (compatible; zo-accuracy/1.0)';

async function stream(query) {
  const res = await fetch(`${base}/api/stream`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-zo-refresh': '1', 'user-agent': UA },
    body: JSON.stringify({ kind: 'search', query, freshness: 'any' }),
  });
  if (!res.ok || !res.body) throw new Error(`${res.status} ${(await res.text()).slice(0, 180)}`);
  const nodes = new Map();
  let event = 'message';
  let buf = '';
  let head = {};
  let search;
  let choices = [];
  const dec = new TextDecoder();
  for await (const chunk of res.body) {
    buf += dec.decode(chunk, { stream: true });
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).replace(/\r$/, '');
      buf = buf.slice(nl + 1);
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) {
        let data;
        try { data = JSON.parse(line.slice(5)); } catch { data = null; }
        if (event === 'head' && data && typeof data === 'object') head = { ...head, ...data };
        else if (event === 'node' && data?.node) nodes.set(data.index, data.node);
        else if (event === 'search' && data) search = data;
        else if (event === 'done' && Array.isArray(data?.choices)) choices = data.choices;
      } else if (!line) event = 'message';
    }
  }
  const body = [...nodes.keys()].sort((a, b) => a - b).map((index) => nodes.get(index));
  const picked = choices.map((choice) => `${choice?.name ?? ''} ${choice?.descriptor ?? ''}`.trim()).filter(Boolean).join('\n');
  if (picked) body.push({ type: 'text', text: picked });
  return { card: { ...head, body }, results: search?.results ?? [] };
}

const scores = [];
for (const ask of ACCURACY_SET) {
  try {
    const { card, results } = await stream(ask.query);
    const score = scoreCard(ask.id, ask.query, card, results);
    scores.push(score);
    console.log(`${score.pass ? 'PASS' : 'FAIL'} ${score.correct}/8 ${citedZeroLabel(score)} ${ask.query}`);
  } catch (err) {
    scores.push({ id: ask.id, query: ask.query, correct: 0, total: 8, citedZero: true, pass: false, error: String(err).slice(0, 180) });
    console.log(`FAIL 0/8 ${ask.query} ${String(err).slice(0, 180)}`);
  }
}
const passed = scores.filter((score) => score.pass).length;
const citedZero = scores.filter((score) => score.citedZero).length;
console.log(JSON.stringify({ passed, total: scores.length, citedZero, gate: passed === scores.length && citedZero === 0 }));
process.exit(passed === scores.length && citedZero === 0 ? 0 : 1);
