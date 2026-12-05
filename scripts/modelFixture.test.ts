import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODEL_TTFT_P50_MS, RECORDED_MODEL_JSON, RECORDED_MODEL_LINES, fixtureReplayRequested, modelFixtureActive, withModelFixture } from '../server/modelFixture.ts';

test('the fixture stays off until a preview ask opens it', async () => {
  assert.equal(modelFixtureActive(), false);
  assert.equal(MODEL_TTFT_P50_MS, 894);
  await withModelFixture(true, async () => {
    assert.equal(modelFixtureActive(), true);
  });
  assert.equal(modelFixtureActive(), false);
});

test('the recorded card has no figure, and production hosts do not replay', () => {
  assert.equal(RECORDED_MODEL_JSON.enough, true);
  assert.equal(RECORDED_MODEL_JSON.verdict, 'ok');
  assert.equal(/\d/.test(RECORDED_MODEL_LINES[0]), false);
  const header = { 'x-zo-model-fixture': '1' };
  assert.equal(fixtureReplayRequested(new Request('https://perf-lab.zo2.pages.dev/api/stream', { headers: header })), true);
  assert.equal(fixtureReplayRequested(new Request('https://zo.fyi/api/stream', { headers: header })), false);
  assert.equal(fixtureReplayRequested(new Request('https://zo2.pages.dev/api/stream', { headers: header })), false);
  assert.equal(fixtureReplayRequested(new Request('https://perf-lab.zo2.pages.dev/api/stream')), false);
});
