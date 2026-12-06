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

const windows = `<main>
<h2>How notifications work</h2>
<ol>
<li>Select the clock or the notification bell icon on the taskbar.</li>
<li>Press the Windows key + N.</li>
<li>Swipe from the side of the screen.</li>
</ol>
<h2>Configure notification settings</h2>
<ol>
<li>Select Start, then Settings, then System, then Notifications.</li>
<li>Toggle the switch next to Notifications On or Off.</li>
</ol>
</main>`;

const android = `<main>
<h2>Manage notifications</h2>
<ol>
<li>To dismiss one notification, swipe it left or right.</li>
<li>To clear all notifications, scroll to the bottom and tap Clear all.</li>
</ol>
<h2>Change notification settings</h2>
<ol>
<li>Open your device's Settings app.</li>
<li>Under General, turn notifications on or off.</li>
</ol>
</main>`;

test('turn off and change settings do not use dismiss or the notification center', () => {
  const off = stepsOnPage(android, 'How do I turn off notifications on Android?').flatMap((group) => group.steps);
  assert.equal(off.some((step) => /turn notifications on or off/i.test(step)), true);
  assert.equal(off.some((step) => /dismiss|clear all/i.test(step)), false);
  assert.equal(stepsOnPage(android.replace(/Change notification settings[\s\S]*$/, ''), 'How do I turn off notifications on Android?').length, 0);
  const changed = stepsOnPage(windows, 'How do I change notification settings on Windows?').flatMap((group) => group.steps);
  assert.equal(changed.some((step) => /Settings/i.test(step)), true);
  assert.equal(changed.some((step) => /Windows key|swipe from the side/i.test(step)), false);
});

test('a Dropbox plan question does not pick Dropbox Sign, and YouTube uses its own help center', () => {
  const dropbox = pickOfficialResult('How do I cancel Dropbox?', [
    { title: 'How to cancel Dropbox Sign or delete account', url: 'https://help.dropbox.com/plans/cancel-dropbox-fax-subscription-or-account' },
    { title: 'How to cancel a Dropbox plan', url: 'https://help.dropbox.com/plans/cancel-plan' },
  ]);
  assert.equal(dropbox, 2);
  const youtube = pickOfficialResult('How do I cancel YouTube Premium?', [
    { title: 'YouTube Premium', url: 'https://www.youtube.com/premium' },
    { title: 'Control notifications on Android', url: 'https://support.google.com/android/answer/9079661' },
    { title: 'Cancel YouTube Premium', url: 'https://support.google.com/youtube/answer/6308278' },
  ]);
  assert.equal(youtube, 3);
});

test('an operating-system label on the help page becomes its own steps', () => {
  const html = `<main>
<h2>Set Chrome as your default web browser</h2>
<a class="zippy">Windows 11</a>
<ol><li>On your computer, select Start.</li><li>Select Settings, then Apps, then Default apps.</li></ol>
<a class="zippy">Mac</a>
<ol><li>On your computer, open Chrome.</li><li>Select Make default.</li></ol>
</main>`;
  const groups = stepsOnPage(html, 'How do I set Chrome as my default browser?');
  assert.equal(groups.some((group) => group.label === 'Windows 11'), true);
  assert.equal(groups.some((group) => group.label === 'Mac'), true);
  for (const step of groups.flatMap((group) => group.steps)) {
    const plain = step.replace(/"([^"]+)"/g, '$1');
    assert.equal(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').includes(plain), true);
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
