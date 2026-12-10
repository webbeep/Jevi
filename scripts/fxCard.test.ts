import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withinFx, withinQuote, type FxQuote } from '../shared/fxCard.ts';
import type { CardNode } from '../shared/card.ts';

const fx: FxQuote = { base: 'USD', quote: 'JPY', price: 158.02 };

test('a dollar-yen card drops the inverse rate, other currencies and a second rate for the pair', () => {
  const grid: CardNode = { type: 'grid', cols: 2, children: [
    { type: 'tile', label: 'Spot fix', value: '158.34' },
    { type: 'tile', label: '1 JPY in USD', value: '0.0063285' },
    { type: 'tile', label: '1 GBP', value: '210.1047 JPY' },
    { type: 'tile', label: 'Day range', value: '157.70–158.40' },
    { type: 'tile', label: '5 USD', value: '790 JPY' },
  ] };
  const kept = withinFx(grid, fx);
  assert.deepEqual(kept && kept.type === 'grid' ? kept.children.map((c) => (c.type === 'tile' ? c.label : '')) : [], ['Day range', '5 USD']);
  const text = withinFx({ type: 'text', text: 'One dollar buys about ¥158.02 today [4]. The yen is worth $0.0063 [5].' }, fx);
  assert.deepEqual(text, { type: 'text', text: 'One dollar buys about ¥158.02 today [4].' });
  const hero: CardNode = { type: 'hero', value: '158.02', unit: 'JPY', label: '1 US dollar' };
  assert.equal(withinFx(hero, fx), hero);
});

test('a live-quote card drops a different price right now and a different change today, and keeps history', async () => {
  const { withinQuote } = await import('../shared/fxCard.ts');
  const btc = { price: 82423, pct: 0.48 };
  assert.equal(withinQuote({ type: 'text', text: 'BTC is trading around $81,184 [3].' }, btc), undefined);
  assert.equal(withinQuote({ type: 'tile', label: 'Today', value: '+0.84%', sub: 'over the last day' }, btc), undefined);
  const kept: CardNode = { type: 'tile', label: '52-week high', value: '$126,198' };
  assert.equal(withinQuote(kept, btc), kept);
  const rdw = { price: 8.39, pct: -5.84 };
  assert.equal(withinQuote({ type: 'tile', label: 'Oct 18', value: 'Stock hit $14.19 Monday', sub: 'before falling to $13.58' }, rdw), undefined);
  const closed: CardNode = { type: 'text', text: 'It closed at $8.91 on Friday [2].' };
  assert.equal(withinQuote(closed, rdw), closed);
  const why: CardNode = { type: 'list', items: [{ text: 'Shares fell 5.84% today after an analyst downgrade [4].' }] };
  assert.equal(withinQuote(why, rdw), why);
});

test('a 24-hour move and a level the price is not under are checked against the widget', async () => {
  const { withinQuote } = await import('../shared/fxCard.ts');
  const btc = { price: 82581, pct: 0.69 };
  assert.equal(withinQuote({ type: 'text', text: 'BTC fell 0.2% over 24 hours [3].' }, btc), undefined);
  assert.equal(withinQuote({ type: 'list', items: [{ text: 'Below the 200-day moving average at 82,364.04, which reads as a Sell [5].' }] }, btc), undefined);
  const support: CardNode = { type: 'list', items: [{ text: 'Holding above the $80,000 support level [2].' }] };
  assert.equal(withinQuote(support, btc), support);
});

test('a weather card keeps the official high for today and other days\' readings', async () => {
  const { forecastHigh, withinForecast } = await import('../shared/weatherCard.ts');
  const forecast = forecastHigh([{ engines: ['nws'], content: 'Official National Weather Service forecast.\nTonight: Mostly clear, with a low around 47.\nMonday: Sunny, with a high near 65.\nTuesday: Partly sunny, with a high near 65.' }]);
  assert.deepEqual(forecast, { day: 'Monday', high: 65, ref: 1 });
  const official = withinForecast({ type: 'hero', value: '72', unit: '°F', label: 'High today', caption: 'Storms expected late Friday' }, forecast!);
  assert.equal(official?.type === 'hero' ? `${official.value}${official.unit} ${official.label} · ${official.caption}` : '', '65°F High Monday · National Weather Service forecast [1]');
  const nws: CardNode = { type: 'hero', value: '65', unit: '°F', label: 'High today', caption: 'Sunny' };
  assert.equal(withinForecast(nws, forecast!), nws);
  const later: CardNode = { type: 'tile', label: 'Wednesday', value: '62°', sub: 'High' };
  assert.equal(withinForecast(later, forecast!), later);
});

test('a history word dates only its own clause', async () => {
  const { withinQuote } = await import('../shared/fxCard.ts');
  const btc = { price: 82505, pct: 0.45 };
  const slipped: CardNode = { type: 'list', items: [{ text: 'BTC slipped to $81,017 as network difficulty rose 5.92% since Oct 16 and hashprice fell 9.5% [12]' }, { text: 'Fear & Greed Index at neutral 53 [11]' }] };
  const kept = withinQuote(slipped, btc);
  assert.ok(kept && kept.type === 'list');
  assert.deepEqual(kept.items.map((item) => item.text), ['Fear & Greed Index at neutral 53 [11]']);
  const dated: CardNode = { type: 'text', text: 'BTC slipped to $81,017 last week [12].' };
  assert.equal(withinQuote(dated, btc), dated);
  const yesterday: CardNode = { type: 'text', text: 'It dipped to $80,900 yesterday before recovering [3].' };
  assert.equal(withinQuote(yesterday, btc), yesterday);
});

test('the quote feed\'s own 24-hour change is not a contradiction of the widget\'s change since midnight', async () => {
  const { withinQuote } = await import('../shared/fxCard.ts');
  const btc = { price: 82433, pct: 0.51, feedPcts: [0.69] };
  const range: CardNode = { type: 'callout', text: 'Bitcoin is up 0.69% over the last day, trading between 81,942.16 and 82,682.14 USD, within a 52-week range of 57,747.77–116,273.31 [1].' };
  assert.equal(withinQuote(range, btc), range);
  assert.equal(withinQuote({ type: 'text', text: 'BTC fell 0.2% over 24 hours [3].' }, btc), undefined);
});

test('a question for the high leads with the official high, not another page\'s current reading', async () => {
  const { forecastHigh, withinForecast, asksForHigh } = await import('../shared/weatherCard.ts');
  const forecast = forecastHigh([{ engines: ['web'] }, { engines: ['nws'], snippet: 'Tonight: Mostly clear, with a low around 47. Monday: Sunny. High near 65, with temperatures falling.' }]);
  assert.deepEqual(forecast, { day: 'Monday', high: 65, ref: 2 });
  const hero: CardNode = { type: 'hero', value: '71', unit: '°F', caption: 'Partly cloudy [3]' };
  const asked = withinForecast(hero, forecast!, asksForHigh("What's the forecast high in New York City today?"));
  assert.equal(asked?.type === 'hero' ? `${asked.value} ${asked.label}` : '', '65 High Monday');
  assert.equal(withinForecast(hero, forecast!, asksForHigh('weather in nyc right now')), hero);
});

test('a live quote row\'s ranges become tiles cited to it, and a callout titled as a missing price goes', async () => {
  const { quoteRanges } = await import('../shared/fxCard.ts');
  const grid = quoteRanges('Live price at 2026-10-19 04:00 UTC: 82,432.99 USD; +0.72% over the last day; day range 81,942.16–82,682.14; 52-week range 57,747.77–116,273.31.', 1, 'USD');
  assert.deepEqual(grid?.type === 'grid' ? grid.children.map((tile) => (tile.type === 'tile' ? [tile.label, tile.value, tile.source] : [])) : [], [['Day range', '$81,942.16–$82,682.14', 1], ['52-week range', '$57,747.77–$116,273.31', 1]]);
  assert.equal(quoteRanges('Live price 82,432.99 USD.', 1), undefined);
  const { withoutCharts } = await import('../shared/tickerNotes.ts');
  assert.equal(withoutCharts({ type: 'callout', title: 'No live price available', text: 'Check a live market source for the real-time price.' }), undefined);
});

test('a level to watch is not a claim about the price now', async () => {
  const { withinQuote } = await import('../shared/fxCard.ts');
  const watch: CardNode = { type: 'callout', text: 'Whether BTC holds $81,300–$81,500 on any pullback; a break below would weaken the rebound case [7].' };
  assert.equal(withinQuote(watch, { price: 82505, pct: 0.5 }), watch);
});

test('a hero restating the widget\'s price is not shown twice', async () => {
  const { withinQuote } = await import('../shared/fxCard.ts');
  const card: CardNode = { type: 'stack', children: [{ type: 'hero', value: '$214.13', label: 'NVDA per share', caption: 'Down 1.43% on the day [2]' }, { type: 'text', text: 'Latest close $214.13 on Oct 16 [5].' }] };
  const kept = withinQuote(card, { price: 214.13, pct: -1.43 });
  assert.deepEqual(kept?.type === 'stack' ? kept.children.map((child) => child.type) : [], ['text']);
});

test('an earlier session\'s close, a day high under the live price and a stat day change that disagrees are dropped', () => {
  const quote = { price: 219.35, pct: 2.44, previousClose: 214.13 };
  const tiles: CardNode = { type: 'scroller', children: [
    { type: 'tile', label: 'Open', value: '$216.56' },
    { type: 'tile', label: 'Day high', value: '$218.68' },
    { type: 'tile', label: 'Prev close', value: '$217.23' },
    { type: 'tile', label: '52-week high', value: '$243.37' },
    { type: 'tile', label: 'Day low', value: '$214.70' },
    { type: 'tile', label: 'Previous close', value: '$214.13' },
  ] };
  const kept = withinQuote(tiles, quote);
  assert.deepEqual(kept?.type === 'scroller' ? kept.children.map((tile) => (tile.type === 'tile' ? tile.label : '')) : [], ['Open', '52-week high', 'Day low', 'Previous close']);
  const stat: CardNode = { type: 'stat', label: 'Day change', value: '-1.43', unit: '%' };
  assert.equal(withinQuote(stat, quote), undefined);
  assert.ok(withinQuote({ type: 'stat', label: 'Day change', value: '+2.44', unit: '%' }, quote));
});

test('a dollar-yen card drops cross rates and other currencies named in words', () => {
  const tiles: CardNode = { type: 'scroller', children: [
    { type: 'tile', label: 'Mid-market', value: '158.02', sub: 'xe.com' },
    { type: 'tile', label: 'Ringgit cross', value: '4.082', sub: 'MYR per USD' },
    { type: 'tile', label: 'Kuwait cross', value: '308.000', sub: 'fils per USD' },
    { type: 'tile', label: 'Previous close', value: '157.99 JPY' },
  ] };
  const kept = withinFx(tiles, fx);
  assert.deepEqual(kept?.type === 'scroller' ? kept.children.map((tile) => (tile.type === 'tile' ? tile.label : '')) : [], ['Mid-market', 'Previous close']);
});

test('a live stock card drops a move in the other direction, a 52-wk high under the price, and a denial of the price', () => {
  const quote = { price: 217.09, pct: 1.38, previousClose: 214.13 };
  assert.equal(withinQuote({ type: 'text', text: 'NVDA closed at $214.13 and the latest session was −1.4% [2].' }, quote), undefined);
  assert.equal(withinQuote({ type: 'tile', label: '52-wk high', value: '$164.27' }, quote), undefined);
  assert.equal(withinQuote({ type: 'callout', text: 'Live price not in sources.' }, quote), undefined);
  assert.ok(withinQuote({ type: 'tile', label: 'Day change', value: '+1.38%' }, quote));
  assert.ok(withinQuote({ type: 'tile', label: '52-wk high', value: '$243.37' }, quote));
});
