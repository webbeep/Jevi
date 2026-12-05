import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerSlug } from '../shared/publicPage.ts';
import { PUBLIC_ORIGIN, cardShareHref, cardShareUrl, publicShareUrl } from '../shared/publicUrl.ts';

test('a share of the app is the public origin, including the trailing slash', () => {
  assert.equal(publicShareUrl('https://zo.page'), `${PUBLIC_ORIGIN}/`);
  assert.equal(publicShareUrl('https://zo.page/'), `${PUBLIC_ORIGIN}/`);
  assert.equal(publicShareUrl('https://zo2.pages.dev'), `${PUBLIC_ORIGIN}/`);
});

test('a shared question keeps its query and drops the old host', () => {
  assert.equal(publicShareUrl('https://zo.page/?q=Who%20is%20Ricky'), `${PUBLIC_ORIGIN}/?q=Who%20is%20Ricky`);
  assert.equal(publicShareUrl('https://b7766420.zo2.pages.dev/?q=rent'), `${PUBLIC_ORIGIN}/?q=rent`);
});

test('a broken href falls back to the public home', () => {
  assert.equal(publicShareUrl('not a url'), `${PUBLIC_ORIGIN}/`);
});

test('a card link is the answer page, without the conversation query', () => {
  assert.equal(cardShareUrl('https://zo2.pages.dev/a/kindle-vs-kobo-abcd1234?q=Kindle+vs+Kobo'), `${PUBLIC_ORIGIN}/a/kindle-vs-kobo-abcd1234`);
  assert.equal(cardShareUrl(`${PUBLIC_ORIGIN}/?q=rent`), `${PUBLIC_ORIGIN}/?q=rent`);
});

test('a follow-up shares its own page, and a first answer shares the address when that address is its page', () => {
  const ask = 'Kindle vs Kobo';
  assert.equal(
    cardShareHref(ask, '/a/when-did-it-open-f0123456789', 'https://zo2.pages.dev/a/kindle-vs-kobo-11111111?q=Kindle+vs+Kobo'),
    `${PUBLIC_ORIGIN}/a/when-did-it-open-f0123456789`,
  );
  assert.equal(cardShareHref(ask, undefined, 'https://preview.example/a/kindle-vs-kobo-placeholder?q=Kindle%20vs%20Kobo'), undefined);
  assert.equal(cardShareHref(ask, undefined, `https://zo2.pages.dev/a/${answerSlug(ask)}?q=Kindle%20vs%20Kobo`), `${PUBLIC_ORIGIN}/a/${answerSlug(ask)}`);
  assert.equal(cardShareHref(ask, undefined, 'https://zo.fyi/?q=Kindle+vs+Kobo'), `${PUBLIC_ORIGIN}/a/${answerSlug(ask)}`);
  assert.equal(cardShareHref('  ', undefined, 'https://zo.fyi/'), undefined);
});
