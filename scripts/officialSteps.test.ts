import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOfficialHow, pickOfficialResult, stepsOnPage } from '../server/officialSteps.ts';

const netflix = `<main>
<h1>How to cancel Netflix</h1>
<ol>
<li>Go to the <a href="/account">Manage your membership</a> page.</li>
<li>Tap or click <strong>Cancel</strong>.</li>
<li>Under Cancel, tap or click <strong>Finish Cancellation</strong>.</li>
</ol>
<h2>On iPhone</h2>
<ol>
<li>Open the <strong>Settings</strong> app.</li>
<li>Tap <strong>Subscriptions</strong>.</li>
</ol>
<h2>Related Articles</h2>
<ol><li>Tap the invented step that is not in the procedure.</li></ol>
</main>`;

test('an account or setting how-to is official, and a measurement or a tire is not', () => {
  assert.equal(isOfficialHow('How do I cancel Netflix?'), true);
  assert.equal(isOfficialHow('how to downgrade my Zoom plan'), true);
  assert.equal(isOfficialHow('how to turn off notifications on iPhone'), true);
  assert.equal(isOfficialHow('how to change a tire'), false);
  assert.equal(isOfficialHow('How tall is Mount Everest?'), false);
  assert.equal(isOfficialHow('What is the Slack Pro price per user per month?'), false);
});

test('steps are the page’s own lines, split by the page’s platform headings', () => {
  const groups = stepsOnPage(netflix);
  const flat = groups.flatMap((group) => group.steps);
  assert.equal(groups.some((group) => group.platform === 'Web'), true);
  assert.equal(groups.some((group) => group.platform === 'iOS'), true);
  assert.equal(flat.some((step) => step.includes('"Manage your membership"')), true);
  assert.equal(flat.some((step) => step.includes('"Cancel"')), true);
  assert.equal(flat.some((step) => step.includes('"Settings"')), true);
  assert.equal(flat.some((step) => /invented/i.test(step)), false);
  const page = netflix.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/\s+([.,;:])/g, '$1');
  for (const step of flat) {
    const plain = step.replace(/"([^"]+)"/g, '$1').replace(/\s+/g, ' ');
    assert.equal(page.includes(plain), true);
  }
});

test('the help result is the vendor’s own site, not a blog that repeats the name', () => {
  const n = pickOfficialResult('How do I cancel Netflix?', [
    { url: 'https://randomblog.example/cancel-netflix', title: 'How to cancel Netflix' },
    { url: 'https://help.netflix.com/en/node/407', title: 'How to cancel Netflix' },
  ]);
  assert.equal(n, 2);
  assert.equal(pickOfficialResult('how to change a tire', [
    { url: 'https://nhtsa.gov/tire', title: 'Change a tire' },
  ]), undefined);
});
