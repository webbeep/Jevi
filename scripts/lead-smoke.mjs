#!/usr/bin/env node
// Live lead-date and Nintendo price smoke.
// Fails when a purchase answer leads with a date that does not apply to the named item,
// when a Best Buy member date is unlabeled, or when a plain Nintendo bundle price is not the stored $499.99.
// usage: node scripts/lead-smoke.mjs [baseUrl]

import { readFileSync } from 'node:fs';

const base = (process.argv[2] || 'https://zo.fyi').replace(/\/$/, '');
const token = readFileSync('/home/ubuntu/.zo-bench-token', 'utf8').trim();

const LEADS = [
  {
    id: 'apple-laptop',
    query: 'I bought an Apple laptop at Amazon on December 5, 2026, what is the last day to return it?',
    start: 'January 15, 2027',
    notStart: 'January 31, 2027',
  },
  {
    id: 'apple-watch',
    query: 'I bought an Apple Watch at Amazon on December 5, 2026, what is the last day to return it?',
    start: 'January 15, 2027',
    notStart: 'January 31, 2027',
  },
  {
    id: 'airpods',
    query: 'I bought AirPods at Amazon on December 5, 2026, what is the last day to return it?',
    start: 'January 15, 2027',
    notStart: 'January 31, 2027',
  },
  {
    id: 'dyson',
    query: "I bought a Dyson vacuum at Macy's on December 2, 2026, what is the last day to return it?",
    notStart: 'January 31, 2027',
    includes: 'excluded from the extended Holiday Return window',
  },
  {
    id: 'mac-duggal',
    query: "I bought a Mac Duggal dress at Macy's on December 2, 2026, what is the last day to return it?",
    notStart: 'January 31, 2027',
    includes: 'Mac Duggal',
  },
  {
    id: 'verizon',
    query: 'I bought a Verizon phone at Best Buy on November 20, 2026, what is the last day to return it?',
    notStart: 'Most Best Buy purchases Jan. 15, 2027',
    includes: 'activatable devices',
  },
  {
    id: 'cell-phone',
    query: 'I bought a cell phone at Best Buy on November 20, 2026, what is the last day to return it?',
    notStart: 'Most Best Buy purchases Jan. 15, 2027',
    includes: 'activatable devices',
  },
  {
    id: 'target-basket',
    query: 'I bought a basket at Target on November 1, 2026, what is the last day to return it?',
    notStart: 'January 24, 2027',
  },
  {
    id: 'bestbuy-radio',
    query: 'I bought a radio at Best Buy on October 30, 2026, what is the last day to return it?',
    start: 'Most Best Buy purchases Jan. 15, 2027',
    unlabeled: true,
  },
  {
    id: 'amazon-chair',
    query: 'I bought a chair at Amazon on November 1, 2026, what is the last day to return it?',
    start: 'January 31, 2027',
  },
  {
    id: 'walmart-coat',
    query: 'I bought a coat at Walmart on October 1, 2026, what is the last day to return it?',
    start: 'January 31, 2027',
  },
];

const NINTENDO = [
  'How much is the Nintendo Switch 2 Sports Resort bundle?',
  'What is the price of the Nintendo Switch 2 Sports Resort bundle?',
  'Nintendo Switch 2 Sports Resort bundle price',
];

function leadOf(text) {
  return text.split('\n')[0]?.replace(/“[^”]*”/g, '').replace(/\s+/g, ' ').trim() ?? '';
}

async function stream(query) {
  const res = await fetch(`${base}/api/stream`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-zo-bench': token,
      'x-zo-refresh': '1',
      'user-agent': 'zo-bench',
    },
    body: JSON.stringify({ kind: 'search', query, freshness: 'any' }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok || !res.body) return { status: res.status, text: '', engine: '', ms: null };
  const nodes = new Map();
  let event = 'message';
  let buf = '';
  let done = {};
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
        if (event === 'node' && data?.node) nodes.set(data.index, data.node);
        else if (event === 'done' && data) done = data;
      } else if (!line) event = 'message';
    }
  }
  const text = [...nodes.keys()].sort((a, b) => a - b).map((index) => {
    const node = nodes.get(index);
    if (!node) return '';
    if (node.type === 'text') return String(node.text ?? '');
    if (node.type === 'hero') return String(node.caption ?? '');
    return '';
  }).join('\n');
  return {
    status: res.status,
    text,
    engine: typeof done.engine === 'string' ? done.engine : '',
    ms: typeof done.ms === 'number' ? done.ms : null,
  };
}

const failures = [];
const leads = [];
for (const row of LEADS) {
  const got = await stream(row.query);
  const lead = leadOf(got.text);
  const unlabeled = /Purchases made Oct\. 30 - Dec\. 3, 2026: Jan\. 31, 2027/.test(got.text)
    && !/My Best Buy Plus and My Best Buy Total/.test(got.text);
  const ok = got.status === 200
    && (!row.start || lead.startsWith(row.start))
    && (!row.notStart || !lead.startsWith(row.notStart))
    && (!row.includes || got.text.includes(row.includes))
    && (!row.unlabeled || !unlabeled);
  leads.push({ id: row.id, ok, lead: lead.slice(0, 180), status: got.status });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${row.id} ${lead.slice(0, 160)}`);
  if (!ok) failures.push(row.id);
}

const nintendo = [];
for (const query of NINTENDO) {
  const got = await stream(query);
  const onlySavings = /\$27\.98/.test(got.text) && !/\$499\.99/.test(got.text);
  const ok = got.status === 200 && got.engine === 'composed' && /\$499\.99/.test(got.text) && !onlySavings && got.ms != null && got.ms < 500;
  nintendo.push({ query, ok, engine: got.engine, ms: got.ms, lead: leadOf(got.text).slice(0, 160) });
  console.log(`${ok ? 'PASS' : 'FAIL'} nintendo ${got.engine || 'none'} ${got.ms} ${leadOf(got.text).slice(0, 120)}`);
  if (!ok) failures.push(query);
}
const times = nintendo.map((row) => row.ms).filter((ms) => typeof ms === 'number');
const sorted = [...times].sort((a, b) => a - b);
const median = sorted.length ? (sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2) : null;
const medianOk = median != null && median < 500;
if (!medianOk) failures.push('nintendo-median');
console.log(JSON.stringify({ base, failures, median, leads, nintendo }));
process.exit(failures.length ? 1 : 0);
