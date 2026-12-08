import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agreementAnnualFee, pageFromCardFee, parseApr, parseCardFee, parseForeignFee, pricingTermsHref } from '../server/cardFee.ts';
import { aprAsk, feeAsk, ISSUER_CARDS } from '../server/issuerCatalog.ts';
import { annualFeeNear } from '../server/issuerFee.ts';
import { aprHero, billingViews, planSentence, priceJsonLd, priceOffers, priceValidThrough, siblingForeignSentences, siblingIntroSentences } from '../shared/pricePage.ts';

test('a category link is not the card fee', () => {
  assert.equal(annualFeeNear('Credit Cards with No Annual Fee. Low Intro APR.'), undefined);
  assert.equal(annualFeeNear('No Annual Fee (14) Opens No Annual Fee page.'), undefined);
  assert.equal(annualFeeNear('No Annual Fee (14) elsewhere. $795 annual fee.'), 795);
});

test('the agreement annual line is the fee', () => {
  const premium = 'PRICING INFORMATION Annual Percentage Rate (APR) for Purchases Account Fees Annual $95 Transaction Fees';
  assert.equal(agreementAnnualFee(premium), 95);
  assert.equal(agreementAnnualFee('Account Fees Transaction Fees Balance Transfer'), undefined);
});

test('intro and regular stay in one sentence and the add-on is not an offer', () => {
  const reserve = parseCardFee('$795 annual fee ; $195 for each authorized user', ['Chase Sapphire Reserve']);
  assert.equal(reserve?.regular, 795);
  assert.equal(reserve?.meta.addons?.[0]?.amount, 195);
  const card = ISSUER_CARDS.find((item) => item.id === 'sapphire-reserve')!;
  const page = pageFromCardFee(card, '$795 annual fee ; $195 for each authorized user', '2026-12-07');
  const view = billingViews([page!])[0]!;
  const sentence = planSentence(view);
  assert.match(sentence, /Chase Sapphire Reserve annual fee is \$795 a year, \$195 for each authorized user/);
  assert.equal(sentence.split(', checked')[0]?.includes('.'), false);
  assert.deepEqual(priceOffers(view).map((offer) => offer.price), ['795']);
  assert.equal(priceOffers(view).some((offer) => offer.price === '195'), false);
  assert.equal(priceValidThrough([sentence]), undefined);
  const ld = priceJsonLd(view);
  assert.match(ld, /"text":"Chase Sapphire Reserve annual fee is \$795 a year, \$195 for each authorized user, checked Dec 7, 2026"/);
  assert.equal(ld.includes('validThrough'), false);
});

test('a first-year fee and the regular fee are both offers', () => {
  const raw = 'What is the annual fee for the Blue Cash Preferred Card? The Blue Cash Preferred Card has a $0 introductory annual fee for the first year. After that it will be $95 per year.';
  const card = ISSUER_CARDS.find((item) => item.id === 'blue-cash-preferred')!;
  const page = pageFromCardFee(card, raw, '2026-12-07');
  const view = billingViews([page!])[0]!;
  assert.match(planSentence(view), /\$0 introductory annual fee for the first year, then \$95 a year/);
  assert.deepEqual(priceOffers(view).map((offer) => `${offer.name}:${offer.price}`), ['introductory annual fee:0', 'annual fee:95']);
  assert.equal(priceJsonLd(view).includes('validThrough'), false);
});

test('a closed card states the issuer date and does not invent a fee', () => {
  const raw = 'Citi Custom Cash Card Not Available Citi is no longer accepting applications for the Citi Custom Cash Card product as of May 28, 2026. Explore Cards No Annual Fee Cards (17)';
  const card = ISSUER_CARDS.find((item) => item.id === 'custom-cash')!;
  const page = pageFromCardFee(card, raw, '2026-12-07');
  assert.equal(page?.card?.unpriced, true);
  const view = billingViews([page!])[0]!;
  const sentence = planSentence(view);
  assert.match(sentence, /no longer accepting applications for the Citi Custom Cash Card product as of May 28, 2026/);
  assert.doesNotMatch(sentence.split(', checked')[0] ?? '', /\$\d/);
  assert.equal(priceOffers(view).length, 0);
  assert.equal(priceJsonLd(view).includes('validThrough'), false);
});

test('another card inside a script is not this card fee', () => {
  const raw = '<script>{"text":"$0 intro annual fee for the first year, then $150"}</script> Apply Now $95 annual fee';
  const parsed = parseCardFee(raw, ['Chase Sapphire Preferred']);
  assert.equal(parsed?.regular, 95);
  assert.equal(parsed?.meta.intro, undefined);
});

test('a waived first year stays beside the regular fee', () => {
  const raw = 'Citi AAdvantage Platinum Select. The annual fee for this credit card is $99. However, this fee is waived for the first 12 months of account opening.';
  const card = ISSUER_CARDS.find((item) => item.id === 'aadvantage-platinum')!;
  const page = pageFromCardFee(card, raw, '2026-12-07');
  const view = billingViews([page!])[0]!;
  assert.match(planSentence(view), /\$0 introductory annual fee for the first 12 months, then \$99 a year/);
  assert.deepEqual(priceOffers(view).map((offer) => `${offer.name}:${offer.price}`), ['introductory annual fee:0', 'annual fee:99']);
  assert.equal(priceJsonLd(view).includes('validThrough'), false);
});

test('a pricing table states the foreign transaction fee and a category link does not', () => {
  assert.equal(parseForeignFee('No Foreign Transaction Fee (32) Opens No Foreign Transaction Fee page.')?.phrase, undefined);
  assert.equal(parseForeignFee('Low Intro APR Credit Cards No Foreign Transaction Fee Credit Cards Credit Cards with No Annual Fee')?.phrase, undefined);
  assert.equal(parseForeignFee('Fee for foreign purchases - <span></span>% of the U.S. dollar amount of each purchase.')?.phrase, undefined);
  assert.equal(parseForeignFee('Foreign Transactions None Penalty Fees')?.phrase, 'none');
  assert.equal(parseForeignFee('Foreign Transactions 3% of the amount of each transaction in U.S. dollars. Penalty Fees')?.phrase, '3% of the amount of each transaction in U.S. dollars');
  const balance = 'Foreign Transaction Either $5 or 3% of the amount of each transfer. Foreign Transaction: 2.7% of the converted U.S. dollar amount.';
  assert.equal(parseForeignFee(balance)?.phrase, '2.7% of the converted U.S. dollar amount');
});

test('the rates page wins when the product page does not state the same fee', () => {
  const flex = ISSUER_CARDS.find((item) => item.id === 'freedom-flex')!;
  const unlimited = ISSUER_CARDS.find((item) => item.id === 'freedom-unlimited')!;
  const flexPage = pageFromCardFee(flex, 'Now enjoy all this with no foreign transaction fee. $0 annual fee', '2026-12-07', undefined, 'Foreign Transactions None Penalty Fees');
  const unlimitedPage = pageFromCardFee(unlimited, 'No Foreign Transaction Fee (32) Opens No Foreign Transaction Fee page. $0 annual fee', '2026-12-07', undefined, 'Foreign Transactions 3% of the amount of each transaction in U.S. dollars.');
  const flexView = billingViews([flexPage!])[0]!;
  const unlimitedView = billingViews([unlimitedPage!])[0]!;
  assert.match(planSentence(flexView), /annual fee is \$0 a year, checked Dec 7, 2026\. Foreign transaction fee is none, from https:\/\/sites\.chase\.com\/services\/creatives\/pricingandterms\.html\/content\/dam\/pricingandterms\/LGC60938\.html, checked Dec 7, 2026\./);
  assert.match(planSentence(unlimitedView), /Foreign transaction fee is 3% of the amount of each transaction in U\.S\. dollars/);
  assert.equal(priceOffers(unlimitedView).some((offer) => offer.price === '3'), false);
  assert.equal(priceJsonLd(flexView).includes(planSentence(flexView)), true);
  const lines = siblingForeignSentences([flexView, unlimitedView]);
  assert.equal(lines.length, 2);
  assert.match(lines[0] ?? '', /^Chase Freedom Flex foreign transaction fee is none/);
  assert.match(lines[1] ?? '', /^Chase Freedom Unlimited foreign transaction fee is 3%/);
});

test('a benefit on a card outside the confirmed set is not published', () => {
  const card = ISSUER_CARDS.find((item) => item.id === 'aadvantage-platinum')!;
  const page = pageFromCardFee(card, 'No foreign transaction fees with your Citi AAdvantage Platinum Select card. The annual fee for this credit card is $99. However, this fee is waived for the first 12 months of account opening.', '2026-12-07');
  assert.equal(page?.card?.foreign, undefined);
  assert.equal(page?.amount, 99);
});

const FLEX_RATES = 'Purchase Annual Percentage Rate (APR) 0% Intro APR for the first 15 months that your Account is open. After that, 18.49% to 27.99% , based on your creditworthiness. Balance Transfer APR 0% Intro APR for the first 15 months that your Account is open. After that, 18.49% to 27.99%. Cash Advance APR 28.74% . This APR will vary with the market based on the Prime Rate. Penalty APR and When It Applies Up to 29.99% .';
const SLATE_RATES = 'Purchase Annual Percentage Rate (APR) 0% Intro APR for the first 21 months that your Account is open. After that, 18.49% to 28.49% , based on your creditworthiness. Balance Transfer APR 0% Intro APR for the first 21 months. Cash Advance APR 28.74% . Penalty APR and When It Applies Up to 29.99% . Foreign Transactions 3% of the amount of each transaction in U.S. dollars.';
const PREFERRED_RATES = 'Purchase Annual Percentage Rate (APR) 19.49% to 27.74% , based on your creditworthiness. My Chase Loan APR 19.49% to 27.74%. Balance Transfer APR 19.49% to 27.74%. Cash Advance APR 28.74% . Penalty APR and When It Applies Up to 29.99% . Foreign Transactions None';

test('a pricing table separates purchase intro, the later purchase range, and cash advance', () => {
  const flex = parseApr(FLEX_RATES);
  const slate = parseApr(SLATE_RATES);
  const preferred = parseApr(PREFERRED_RATES);
  assert.equal(flex?.purchaseIntroMonths, 15);
  assert.equal(flex?.purchaseMin, '18.49');
  assert.equal(flex?.purchaseMax, '27.99');
  assert.equal(flex?.cashAdvance, '28.74');
  assert.equal(flex?.cashAdvanceIntroNone, true);
  assert.equal(flex?.penaltyUpTo, '29.99');
  assert.equal(slate?.purchaseIntroMonths, 21);
  assert.equal(slate?.purchaseMax, '28.49');
  assert.equal(preferred?.purchaseIntroNone, true);
  assert.equal(preferred?.purchaseMin, '19.49');
  assert.equal(preferred?.purchaseMax, '27.74');
  assert.equal(parseApr('Cash Advances Either $10 or 5% of the amount of each transaction.')?.cashAdvance, undefined);
  const flexCard = ISSUER_CARDS.find((item) => item.id === 'freedom-flex')!;
  const slateCard = ISSUER_CARDS.find((item) => item.id === 'slate')!;
  const preferredCard = ISSUER_CARDS.find((item) => item.id === 'sapphire-preferred')!;
  const flexPage = pageFromCardFee(flexCard, '<a href="https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC60938.html">Pricing &amp; Terms</a> $0 annual fee', '2026-12-08', undefined, FLEX_RATES);
  const slatePage = pageFromCardFee(slateCard, '<a href="https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC63300.html">Pricing &amp; Terms</a> $0 annual fee', '2026-12-08', undefined, SLATE_RATES);
  const preferredPage = pageFromCardFee(preferredCard, '<a href="https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC65222.html">Pricing &amp; Terms</a> $95 annual fee', '2026-12-08', undefined, PREFERRED_RATES);
  const views = billingViews([flexPage!, slatePage!, preferredPage!]);
  const flexView = views[0]!;
  assert.match(planSentence(flexView), /Purchase APR is 0% intro for 15 months, then 18\.49% to 27\.99%\. Cash Advance APR is 28\.74%, with no intro APR\. Penalty APR is up to 29\.99%, from https:\/\/sites\.chase\.com\/services\/creatives\/pricingandterms\.html\/content\/dam\/pricingandterms\/LGC60938\.html/);
  assert.equal(priceOffers(flexView).some((offer) => offer.price === '18.49' || offer.price === '28.74'), false);
  assert.equal(priceJsonLd(flexView).includes(planSentence(flexView)), true);
  const lines = siblingIntroSentences(views);
  assert.equal(lines.length, 2);
  assert.match(lines[0] ?? '', /Chase Freedom Flex purchase intro APR is 0% for 15 months/);
  assert.match(lines[1] ?? '', /Chase Slate Credit Card purchase intro APR is 0% for 21 months/);
  assert.equal(aprHero('What is the Chase Freedom Flex cash advance APR?', flexPage!.card!.apr!)?.value, '28.74%');
  assert.equal(aprHero('What is the Chase Freedom Flex cash advance APR?', flexPage!.card!.apr!)?.label, 'Cash Advance APR');
  assert.equal(aprHero('How many months is the Chase Slate Credit Card purchase intro APR?', slatePage!.card!.apr!)?.value, '21 months');
  assert.equal(aprHero('What is the Chase Sapphire Preferred purchase intro APR?', preferredPage!.card!.apr!)?.value, 'None');
  assert.equal(aprHero('What is the Chase Sapphire Preferred purchase APR?', preferredPage!.card!.apr!)?.value, '19.49% to 27.74%');
  assert.equal(aprHero('What is the Chase Freedom Flex penalty APR?', flexPage!.card!.apr!)?.label, 'Penalty APR');
  assert.equal(aprAsk('What is the Chase Freedom Flex annual fee?'), false);
  assert.equal(feeAsk('What is the Chase Freedom Flex cash advance APR?'), true);
  assert.equal(pricingTermsHref('<a href="https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC63300.html">Pricing &amp; Terms</a>'), 'https://sites.chase.com/services/creatives/pricingandterms.html/content/dam/pricingandterms/LGC63300.html');
});

test('another card intro on the same page is not this card', () => {
  const raw = 'AAdvantage Business card. $0 intro annual fee for the first year, then $99. Citi AAdvantage Platinum Select. The $99 annual fee is waived for the first year.';
  const parsed = parseCardFee(raw, ['Citi AAdvantage Platinum Select']);
  assert.equal(parsed?.regular, 99);
  assert.equal(parsed?.meta.intro, 0);
  assert.equal(parsed?.meta.introBasis, 'for the first year');
});
