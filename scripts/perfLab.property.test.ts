import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { ACCURACY_SET, citedNumbers, scoreCard } from '../shared/accuracy.ts';
import { ANSWER_CACHE_VERSION, PIPELINE, answerCacheUrl, normalizeAnswerQuery, snapshotKey, storableAnswer } from '../shared/answerKey.ts';
import { blankChip, isBlankChipFollowup } from '../shared/blankChip.ts';
import type { AnswerCard, CardNode } from '../shared/card.ts';
import { withinSources } from '../shared/shells.ts';
import type { SearchResult } from '../shared/types.ts';
import { formatMoney, publishedLabel, type Price } from '../shared/pricing.ts';
import { citedFigure } from '../shared/citedFigure.ts';
import { WEDGE } from '../shared/wedge.ts';
import { signDevice } from '../server/auth/device.ts';
import { applyGate } from '../server/auth/gate.ts';
import type { Env } from '../server/util.ts';
import { serveStream } from '../server/answerCache.ts';
import { askedModel, retailPriceRow } from '../server/brandPrice.ts';
import { playbackHours } from '../server/compareAnswer.ts';
import { dropFalsePlace, isPlaceName } from '../server/entity.ts';
import { isHowToAsk } from '../server/howTo.ts';
import { accepts, targetFor } from '../server/imageGate.ts';
import { freshYearRange } from '../server/liveQuote.ts';
import { keepStorePrices } from '../server/retailerPrice.ts';
import { softwarePriceAsk, vendorsNamed } from '../server/vendorCatalog.ts';
import { citeVendorNode, plansIn } from '../server/vendorPrice.ts';
import { buildLibrary } from '../src/library.ts';
import type { Turn } from '../src/useSession.ts';
import { d1Prepare } from './d1mem.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const runs = { numRuns: 40 };

const LEAGUES = ['National Basketball', 'National Football League', 'Major League Baseball', 'Premier League', 'NBA', 'The Hockey League'];
const PLACES = ['Harbor City', 'Northamptonshire', 'Lisbon', 'Kyoto', 'Austin', 'Oslo'];
const RESALE = ['renewed', 'refurbished', 'pre-owned', 'open-box', 'ebay', 'swappa', 'gazelle'];
const ENGINES = ['deepseek', 'chatgpt', 'perplexity', 'workers ai', 'claude', 'gpt-4', 'openai', 'anthropic', 'gemini'];

function row(partial: Partial<SearchResult> & Pick<SearchResult, 'title' | 'url'>): SearchResult {
  return { snippet: '', domain: new URL(partial.url).hostname.replace(/^www\./, ''), engines: ['web'], ...partial };
}

function turn(id: number, searchId: number, url: string, refs: number[]): Turn {
  const card: AnswerCard = { title: 'Answer', body: [{ type: 'text', text: 'Cited [1].' }, { type: 'citations', refs }] };
  return {
    id,
    kind: 'search',
    question: 'q',
    searchId,
    search: { query: 'q', freshness: 'any', results: [{ title: 'Page', url, snippet: 'Cited', domain: 'example.com', engines: ['web'] }], images: [], discussions: [], engines: [] },
    result: { card, followups: [], engine: 'composed', pagesRead: 1, removed: 0, ms: 1 },
    variants: {},
    version: 1,
    filling: false,
    simple: false,
    pins: [],
  };
}

function memEnv() {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE usage (day TEXT NOT NULL, subject_key TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (day, subject_key));
    CREATE TABLE events (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, props_json TEXT, created_at TEXT NOT NULL, subject_key TEXT);
    CREATE TABLE retry_window (key TEXT PRIMARY KEY, ts INTEGER, n INTEGER NOT NULL DEFAULT 0);
  `);
  const d1 = {
    prepare(sql: string) {
      return d1Prepare(db, sql);
    },
    async batch(statements: Array<{ all: () => Promise<{ results: unknown[] }> }>) {
      db.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.all());
        db.exec('COMMIT');
        return results;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
  };
  return { DB: d1, SESSION_SECRET: 'test-session-secret-32chars!!', IP_HASH_SALT: 'salt-not-the-ip', AUTH_ENABLED: 'true', GATE_ANON_PER_DAY: '5' } as unknown as Env;
}

function srcText(): string {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, name.name);
      if (name.isDirectory()) walk(path);
      else if ((name.name.endsWith('.ts') || name.name.endsWith('.tsx')) && name.name !== 'iconNames.ts') files.push(readFileSync(path, 'utf8'));
    }
  };
  walk(join(root, 'src'));
  return files.join('\n');
}

test('property: a citation past the source list is removed, and a follow-up cites its own rows', () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 12 }), fc.array(fc.integer({ min: 1, max: 40 }), { minLength: 1, maxLength: 6 }), (count, nums) => {
      const node: CardNode = { type: 'text', text: nums.map((n) => `fact [${n}]`).join(' ') };
      const out = withinSources(node, count);
      assert.equal(out.type, 'text');
      if (out.type !== 'text') return;
      for (const n of nums) assert.equal(out.text.includes(`[${n}]`), n >= 1 && n <= count);
    }),
    runs,
  );

  fc.assert(
    fc.property(fc.uuid(), fc.uuid(), (parentId, childId) => {
      const parentUrl = `https://example.com/a/${parentId}`;
      const childUrl = `https://example.com/b/${childId}`;
      const library = buildLibrary([turn(1, 1, parentUrl, [1]), turn(2, 1, childUrl, [1])]);
      const child = library.find((entry) => entry.result.url === childUrl);
      assert.ok(child);
      assert.deepEqual(child?.citedBy, [2]);
      assert.ok(library.some((entry) => entry.result.url === parentUrl && entry.citedBy.includes(1)));
    }),
    { numRuns: 15 },
  );
});

test('property: a 52-week low is the year of bars, not a stale meta low', () => {
  fc.assert(
    fc.property(
      fc.array(
        fc.record({
          high: fc.double({ min: 1, max: 400, noNaN: true }),
          low: fc.double({ min: 1, max: 400, noNaN: true }),
          close: fc.double({ min: 1, max: 400, noNaN: true }),
        }),
        { minLength: 2, maxLength: 20 },
      ),
      fc.double({ min: 1, max: 400, noNaN: true }),
      (bars, price) => {
        const highs = [...bars.map((bar) => bar.high), price];
        const lows = [...bars.map((bar) => bar.low), price];
        const range = freshYearRange(bars, price);
        assert.equal(range.yearHigh, Math.max(...highs));
        assert.equal(range.yearLow, Math.min(...lows));
        assert.ok(range.yearLow! <= price && price <= range.yearHigh!);
      },
    ),
    runs,
  );
  assert.deepEqual(freshYearRange([], 100), {});
  assert.deepEqual(freshYearRange([{ low: 10, high: 12, close: 11 }], Number.NaN), {});
  assert.deepEqual(freshYearRange([{ low: 10, high: 12, close: 11 }], 11), { yearLow: 10, yearHigh: 12 });
});

test('property: a league is not a place, and a price photo matches its label', () => {
  fc.assert(
    fc.property(fc.constantFrom(...LEAGUES), (place) => {
      assert.equal(isPlaceName(place), false);
      assert.equal(dropFalsePlace(`Based in ${place}`), '');
      assert.doesNotMatch(dropFalsePlace(`Player · Based in ${place}`), /Based in/i);
    }),
    runs,
  );
  fc.assert(
    fc.property(fc.constantFrom(...PLACES), (place) => {
      assert.equal(dropFalsePlace(`Based in ${place}`), `Based in ${place}`);
    }),
    runs,
  );
  fc.assert(
    fc.property(
      fc.constantFrom('Education', 'Student', 'Kids', 'Family', 'Basic'),
      fc.constantFrom('monthly', 'annual', 'yearly'),
      fc.constantFrom('Amazon', 'Netflix', 'Spotify'),
      (generic, period, other) => {
        const label = `${generic} ${period}`;
        assert.equal(targetFor(label, '$7.99', other).kind, 'none');
        const kept = keepStorePrices(
          { type: 'tile', label, value: '$7.99', source: 1 },
          [{ n: 1, text: 'Kindle Unlimited is $7.99 a month.', stated: 'Kindle Unlimited', domain: 'amazon.com' }],
        );
        assert.equal(kept?.type, 'tile');
        if (kept?.type === 'tile') {
          assert.equal(kept.label, 'Kindle Unlimited');
          assert.doesNotMatch(kept.label, /monthly|annual|yearly/i);
        }
        const wiki = { title: `${other} (company)`, url: `https://en.wikipedia.org/wiki/${other}`, thumb: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Logo.svg', source: 'wikipedia.org' };
        assert.equal(accepts(targetFor('Amazon Prime'), wiki), false);
      },
    ),
    runs,
  );
});

test('property: Free is free only when the source says so, and a paid plan keeps its price', () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 80 }), fc.integer({ min: 0, max: 99 }), fc.integer({ min: 1, max: 100 }), (dollars, cents, users) => {
      const price = `${dollars}.${String(cents).padStart(2, '0')}`;
      const amount = Number(price);
      const excerpt = `Free — $0 — free for ${users} users\nStandard — $${price} — per user / month`;
      const plans = plansIn(excerpt);
      const free = plans.find((plan) => plan.plan.toLowerCase() === 'free');
      const standard = plans.find((plan) => plan.plan.toLowerCase() === 'standard');
      assert.equal(free?.amount, 0);
      assert.equal(free?.freeFor, `${users} users`);
      assert.equal(standard?.amount, amount);
      assert.equal(standard?.freeFor, undefined);
      assert.equal(standard?.perUser, true);
      assert.match(excerpt, /\$\d/);
      assert.match(excerpt, /per user \/ month/);

      const query = 'Linear vs Jira cost for a 10-person team';
      const results = [
        row({ title: 'Jira pricing', url: 'https://www.atlassian.com/software/jira/pricing', content: excerpt, snippet: excerpt }),
        row({ title: 'Roundup', url: 'https://monday.com/blog/jira', snippet: `Jira Standard is free for ${users} users` }),
      ];
      const hero: CardNode = { type: 'hero', value: `Jira Standard is free for up to ${users} users` };
      const cited = citeVendorNode(query, results, hero);
      assert.equal(cited.type, 'hero');
      if (cited.type === 'hero') {
        assert.doesNotMatch(cited.value, /standard is free/i);
        assert.match(cited.value, /Free is free/);
        assert.match(cited.value, new RegExp(`\\$${amount % 1 === 0 ? String(amount) : amount.toFixed(2)}`));
      }
    }),
    runs,
  );
});

test('property: a named comparison cites the vendor host, not a third party', () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 9999 }), (n) => {
      const third = `https://roundup${n}.example/zoom-pricing`;
      const results = [
        row({ title: 'Zoom pricing', url: 'https://zoom.us/pricing', content: 'Pro — $14.16 per user / month', snippet: 'Pro — $14.16' }),
        row({ title: 'Roundup', url: third, snippet: 'Zoom Pro is $14.16' }),
      ];
      const tile: CardNode = { type: 'tile', label: 'Zoom Workplace Pro', value: '$14.16', sub: 'Per user/month', source: 2 };
      const cited = citeVendorNode('Zoom Pro vs Google Meet for a small team', results, tile);
      assert.equal(cited.type, 'tile');
      if (cited.type !== 'tile') return;
      assert.equal(cited.source, 1);
      assert.equal(results[(cited.source ?? 1) - 1]?.url, 'https://zoom.us/pricing');
      assert.notEqual(results[(cited.source ?? 1) - 1]?.url, third);
    }),
    runs,
  );
});

test('property: the cache key includes the pipeline version, and storage stops at done', async () => {
  fc.assert(
    fc.property(fc.string({ minLength: 1, maxLength: 80 }), fc.constantFrom('any', 'day', 'week'), (query, freshness) => {
      const url = answerCacheUrl({ query, freshness });
      const key = snapshotKey(query, freshness);
      assert.match(url, new RegExp(`${ANSWER_CACHE_VERSION}-${PIPELINE}`));
      assert.match(key, new RegExp(`${ANSWER_CACHE_VERSION}:${PIPELINE}:`));
      assert.equal(snapshotKey(`  ${query.toUpperCase()}? `, freshness).endsWith(normalizeAnswerQuery(query)) || query.trim() === '', true);
      const stale = key.replace(PIPELINE, 'e100');
      assert.notEqual(stale, key);
    }),
    runs,
  );

  await fc.assert(
    fc.asyncProperty(fc.string({ minLength: 1, maxLength: 24 }), fc.uuid(), async (query, extra) => {
      const entries = new Map<string, string>();
      const pending: Promise<unknown>[] = [];
      const res = await serveStream({
        request: new Request('https://zo.fyi/api/stream', { method: 'POST' }),
        env: {} as Env,
        req: { kind: 'search', query, freshness: 'any' },
        cache: {
          async match(req: Request) {
            const body = entries.get(req.url);
            return body === undefined ? undefined : new Response(body);
          },
          async put(req: Request, response: Response) {
            entries.set(req.url, await response.text());
          },
        },
        waitUntil(p: Promise<unknown>) {
          pending.push(p);
        },
        run: async (send) => {
          send('node', { index: 0, node: { type: 'text', text: 'Paris [1].' } });
          send('done', { engine: 'composed', ms: 10, v: PIPELINE });
          send('review', { note: extra });
        },
      });
      await res.text();
      await Promise.all(pending);
      const stored = [...entries.values()][0] ?? '';
      assert.match(stored, /event: done/);
      assert.doesNotMatch(stored, /event: review/);
      assert.match([...entries.keys()][0] ?? '', new RegExp(PIPELINE));
      assert.equal(
        storableAnswer([
          { event: 'node', data: {} },
          { event: 'done', data: { engine: 'extractive' } },
        ]),
        false,
      );
    }),
    { numRuns: 8 },
  );
});

test('property: playback hours come from video playback, and a new phone is not a resale or the next model', () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 80 }), (hours) => {
      assert.equal(playbackHours(`Video playback Up to ${hours} hours`), `Up to ${hours} hours`);
      assert.equal(playbackHours(`Up to ${hours} hours of video playback`), `Up to ${hours} hours`);
      assert.equal(playbackHours(`${hours} more hours than last year`), undefined);
      assert.equal(playbackHours(`${hours}+ hour battery life`), undefined);
    }),
    runs,
  );
  fc.assert(
    fc.property(fc.integer({ min: 10, max: 30 }), fc.constantFrom(...RESALE), (model, word) => {
      const query = `iPhone ${model} price`;
      assert.equal(askedModel(query), `iphone ${model}`);
      assert.equal(retailPriceRow(query, { title: `iPhone ${model}`, url: 'https://www.apple.com/shop/buy-iphone', snippet: 'unlocked' }), true);
      assert.equal(retailPriceRow(query, { title: `iPhone ${model} ${word}`, url: 'https://www.apple.com/shop/refurbished/iphone', snippet: word }), false);
      assert.equal(retailPriceRow(query, { title: `iPhone ${model + 1}`, url: 'https://www.apple.com/iphone', snippet: 'new' }), false);
    }),
    runs,
  );
});

test('property: a how-to is steps, a measurement is not, and the blank chip is the only uncounted ask', async () => {
  fc.assert(
    fc.property(fc.constantFrom('boil an egg', 'change a tire', 'fold a shirt', 'sharpen a knife'), (task) => {
      assert.equal(isHowToAsk(`how to ${task}`), true);
      assert.equal(isHowToAsk(`How do I ${task}?`), true);
      assert.equal(isHowToAsk(`How tall is ${task}?`), false);
      assert.equal(isHowToAsk(`how does ${task} work`), false);
    }),
    runs,
  );

  const card: AnswerCard = {
    title: 'iPhone 17 vs Pixel 10',
    body: [{ type: 'table', columns: ['', 'iPhone 17', 'Pixel 10'], rows: [['Battery life', 'Up to 30 hours', '']] }],
  };
  const chip = blankChip(card);
  assert.ok(chip);
  const body = { kind: 'followup', question: chip, from: 1, cards: [{ id: 1, card }] };
  assert.equal(isBlankChipFollowup(body), true);
  fc.assert(
    fc.property(fc.constantFrom('what is the weather', 'iPhone 17 price', 'who won'), (question) => {
      assert.equal(isBlankChipFollowup({ ...body, question }), false);
    }),
    runs,
  );

  const env = memEnv();
  const cookie = `zo_dev=${encodeURIComponent(await signDevice('a'.repeat(32), 'test-session-secret-32chars!!'))}`;
  const headers = { cookie };
  const when = new Date('2026-12-05T12:00:00Z');
  const nobody = async () => null;
  for (let i = 0; i < 5; i++) {
    const decision = await applyGate(new Request('http://127.0.0.1/api/stream', { headers }), env, when, nobody, `counted ${i}`, true);
    assert.equal(decision.ok, true);
    if (decision.ok) assert.equal(decision.headers?.['X-ZO-Used'], String(i + 1));
  }
  const uncounted = await applyGate(new Request('http://127.0.0.1/api/stream', { headers }), env, when, nobody, chip, false);
  assert.equal(uncounted.ok, true);
  if (uncounted.ok) assert.equal(uncounted.headers?.['X-ZO-Used'], '5');
  const blocked = await applyGate(new Request('http://127.0.0.1/api/stream', { headers }), env, when, nobody, 'one more ask', true);
  assert.equal(blocked.ok, false);
});

test('property: header controls are icon buttons, and the UI does not name an engine', () => {
  const header = [
    readFileSync(join(root, 'src/card/AnswerCardView.tsx'), 'utf8'),
    readFileSync(join(root, 'src/auth/SaveButton.tsx'), 'utf8'),
    readFileSync(join(root, 'src/card/WatchPrice.tsx'), 'utf8'),
  ].join('\n');
  fc.assert(
    fc.property(fc.constantFrom('Share', 'Save', 'Watch'), (label) => {
      assert.match(header, /size-10/);
      assert.doesNotMatch(header, new RegExp(`>\\s*${label}\\s*<`));
    }),
    runs,
  );
  const ui = srcText().toLowerCase();
  fc.assert(
    fc.property(fc.constantFrom(...ENGINES), (name) => {
      assert.equal(new RegExp(`\\b${name}\\b`, 'i').test(ui), false);
    }),
    runs,
  );
});

test('property: a shown figure is cited, and a published price has a currency and a period', () => {
  fc.assert(
    fc.property(
      fc.double({ min: 0, max: 500, noNaN: true }),
      fc.constantFrom('month', 'year'),
      fc.constantFrom('seat', 'flat'),
      fc.constantFrom('USD', 'EUR'),
      (amount, period, unit, currency) => {
        const price: Price = { amount, currency, period, unit, billing: period === 'year' ? 'annual' : 'monthly' };
        const label = publishedLabel(price);
        assert.match(label, currency === 'USD' ? /\$/ : new RegExp(currency));
        assert.match(label, period === 'year' ? /\/ year/ : /\/ month/);
        if (currency === 'USD') assert.match(formatMoney(amount), /^\$/);
      },
    ),
    runs,
  );
  const bare: AnswerCard = { title: 'Slack', body: [{ type: 'hero', value: '$8.75' }] };
  assert.equal(citedFigure(bare), undefined);
  const cited: AnswerCard = { title: 'Slack', body: [{ type: 'hero', value: '$8.75', label: 'Pro' }, { type: 'citations', refs: [1] }] };
  assert.match(citedFigure(cited) ?? '', /\$8\.75/);
});

test('property: the accuracy set and the 7-query set stay frozen, and Cited 0 fails the gate', () => {
  assert.equal(ACCURACY_SET.length, 8);
  assert.equal(WEDGE.length, 7);
  for (const query of WEDGE) assert.equal(softwarePriceAsk(query), true);
  assert.deepEqual(vendorsNamed('Zoom Pro vs Google Meet for a small team').map((vendor) => vendor.id).sort(), ['meet', 'zoom']);
  assert.deepEqual(vendorsNamed('Linear vs Jira cost for a 10-person team').map((vendor) => vendor.id), ['linear', 'jira']);

  fc.assert(
    fc.property(fc.constantFrom(...ACCURACY_SET), fc.integer({ min: 1, max: 4 }), (ask, n) => {
      const results = [row({ title: 'Page', url: `https://example.com/${ask.id}`, snippet: 'Paris is the capital.' })];
      const bare: AnswerCard = { title: ask.query, body: [{ type: 'text', text: 'No marker.' }] };
      const open = scoreCard(ask.id, ask.query, bare, results);
      assert.equal(open.citedZero, true);
      assert.equal(open.pass, false);
      assert.equal(citedNumbers(bare).length, 0);
      const cited: AnswerCard = { title: ask.query, body: [{ type: 'text', text: `Answer [${n}].` }] };
      const scored = scoreCard(ask.id, ask.query, cited, results);
      assert.equal(scored.citedZero, n !== 1);
      assert.equal(scored.pass, n === 1);
    }),
    runs,
  );
});
