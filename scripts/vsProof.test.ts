import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHATGPT_SECONDS, referralProps, VS_RECORDED, VS_ROWS, vsScore } from '../shared/vsProof.ts';

test('the proof table is the recorded thirty', () => {
  assert.equal(VS_ROWS.length, 30);
  assert.deepEqual(vsScore(), { wins: 20, ties: 9, losses: 1 });
  assert.equal(CHATGPT_SECONDS, 4.3);
  assert.equal(VS_RECORDED, 'Dec 5, 2026');
  assert.equal(VS_ROWS[0]?.hero, '$8.75');
  assert.equal(VS_ROWS[0]?.host, 'slack.com');
  const loss = VS_ROWS.filter((row) => row.verdict === 'loss');
  assert.equal(loss.length, 1);
  assert.equal(loss[0]?.hero, '$799');
  assert.equal(loss[0]?.chatgpt, '$550–$570');
  for (const row of VS_ROWS) {
    assert.ok(row.chatgpt.length <= 16, row.q);
    assert.ok(row.ms > 0);
    assert.equal(row.q.includes('\n'), false);
  }
  assert.deepEqual(referralProps('vs'), { ref: 'vs' });
  assert.deepEqual(referralProps(null), {});
  assert.equal('query' in referralProps('vs'), false);
});
