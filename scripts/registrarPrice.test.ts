import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareAsk, domainAsk } from '../shared/domainPrice.ts';
import { moneyText } from '../shared/pricePage.ts';
import { registrarAsk, registrarMissing, registrarPageLines, registrarQuote } from '../shared/registrarPrice.ts';

function hero(query: string): string | undefined {
  const quote = registrarQuote(query);
  return quote ? moneyText(quote.heroCents / 100) : undefined;
}

test('Namecheap listed renewal is not the new-customer price and excludes the ICANN fee', () => {
  const query = 'what is the listed renewal price of .com at Namecheap, not the new-customer price';
  const quote = registrarQuote(query);
  assert.equal(hero(query), '$19.98');
  assert.match(quote?.sentence ?? '', /does not include the \$0\.20 ICANN fee/);
  assert.match(quote?.sentence ?? '', /not the new-customer price/);
  assert.equal(quote?.sentence.includes('NETDEAL'), false);
  assert.equal(quote?.sentence.includes('$6.48'), false);
  const denied = registrarQuote('is the $6.48 .com price the renewal price at Namecheap');
  assert.equal(hero('is the $6.48 .com price the renewal price at Namecheap'), '$19.98');
  assert.match(denied?.sentence ?? '', /^No\./);
  assert.match(denied?.sentence ?? '', /\$6\.48 is not the listed \.com renewal/);
  assert.equal(hero('what is the regular first-year price of .com at Namecheap'), '$15.98');
  assert.equal(hero('what is the first-year sale price of .com at Namecheap'), '$12.08');
  assert.equal(hero('what is the transfer price you pay for .com at Namecheap'), '$12.28');
  assert.equal(hero('what is the all-in renewal of .com at Namecheap, counting the ICANN fee'), '$20.18');
});

test('Porkbun is cheaper to renew once the ICANN fee is counted', () => {
  assert.equal(hero('which registrar is cheaper to renew .com, Porkbun or Namecheap, counting the ICANN fee'), '$11.81');
  assert.match(registrarQuote('which registrar is cheaper to renew .com, Porkbun or Namecheap, counting the ICANN fee')?.sentence ?? '', /Porkbun is cheaper/);
  assert.match(registrarQuote('which registrar is cheaper to renew .com, Porkbun or Namecheap, counting the ICANN fee')?.sentence ?? '', /\$20\.18/);
  assert.equal(hero('how much more does Namecheap cost than Porkbun to renew .com over 5 years, counting the ICANN fee'), '$41.85');
  const gap = registrarQuote('how much more does Namecheap cost than Porkbun to renew .com over 5 years, counting the ICANN fee');
  assert.match(gap?.sentence ?? '', /5 × \$11\.81 = \$59\.05/);
  assert.match(gap?.sentence ?? '', /5 × \$20\.18 = \$100\.90/);
  assert.match(gap?.sentence ?? '', /Computed/);
  assert.equal(hero('which registrar is cheaper to renew .net, Porkbun or Namecheap, counting the ICANN fee'), '$12.52');
  assert.equal(hero('how much more does Namecheap cost than Porkbun to renew .org over 5 years, counting the ICANN fee'), '$36.70');
  assert.equal(hero('what is the all-in renewal of .net at Namecheap, counting the ICANN fee'), '$18.78');
  assert.equal(hero('what is the all-in renewal of .org at Namecheap, counting the ICANN fee'), '$19.18');
});

test('the ICANN fee is not added to .ai, and a missing extension has no dollar', () => {
  const includes = registrarQuote("does Namecheap's listed .com renewal include the ICANN fee");
  assert.match(includes?.sentence ?? '', /^No\./);
  assert.equal(includes?.url, 'https://www.namecheap.com/legal/domains/icann-fee/');
  const ai = registrarQuote('what minimum registration term does Namecheap state for .ai');
  assert.equal(hero('what minimum registration term does Namecheap state for .ai'), '$89.98');
  assert.match(ai?.sentence ?? '', /minimum 2-year registration/);
  assert.match(ai?.sentence ?? '', /does not add the \$0\.20 ICANN fee/);
  assert.equal(ai?.sentence.includes('$179.96'), false);
  const missing = registrarMissing('what is the renewal of .shop at Namecheap');
  assert.equal(missing.includes('$'), false);
  assert.match(missing, /not in the checked Namecheap list/);
  assert.equal(registrarAsk('renewal price of .com at Porkbun'), false);
  assert.equal(registrarAsk('which is cheaper over 5 years at Porkbun, .org or .xyz?'), false);
  assert.equal(domainAsk('what is the listed renewal price of .com at Namecheap, not the new-customer price'), false);
  assert.equal(compareAsk('which registrar is cheaper to renew .com, Porkbun or Namecheap, counting the ICANN fee'), false);
});

test('the registrar section states both registrars and does not use a coupon price', () => {
  const lines = registrarPageLines();
  assert.equal(lines.length, 16);
  const com = lines.find((line) => line.startsWith('Namecheap .com renewal:')) ?? '';
  assert.match(com, /listed renewal is \$19\.98/);
  assert.match(com, /all-in renewal is \$20\.18/);
  assert.match(com, /Porkbun's renewal for \.com is \$11\.81 and includes ICANN/);
  const five = lines.find((line) => line.startsWith('Namecheap .com five renewal years:')) ?? '';
  assert.match(five, /\$41\.85 more/);
  assert.match(five, /Computed/);
  const joined = lines.join('\n');
  assert.equal(joined.includes('NETDEAL'), false);
  assert.equal(joined.includes('$6.48'), false);
  assert.equal(joined.includes('$11.68'), false);
  assert.match(joined, /\.io and \.ai are not on that list/);
  assert.equal(joined.includes('?'), false);
});
