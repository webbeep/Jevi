import assert from 'node:assert/strict';
import { test } from 'node:test';
import { median, speedGate } from '../shared/speedGate.ts';

test('an even count averages the two middle times', () => {
  assert.equal(median([254, 239]), 246.5);
  assert.equal(median([246, 354]), 300);
});

test('a gap inside the baseline spread is not a miss', () => {
  const gate = speedGate(
    [[200, 300], [240, 360], [220, 280]],
    [[250, 350], [260, 370], [240, 340]],
  );
  assert.equal(gate.fail, false);
  assert.ok(gate.delta <= gate.spread || gate.delta <= 50);
});

test('more than 50 ms beyond the baseline spread is a miss', () => {
  const gate = speedGate(
    [[100, 120], [110, 130], [105, 125]],
    [[200, 220], [210, 230], [205, 225]],
  );
  assert.ok(gate.delta > 50);
  assert.ok(gate.delta > gate.spread);
  assert.equal(gate.fail, true);
});

test('a faster candidate is not a miss', () => {
  const gate = speedGate(
    [[400, 500], [420, 480], [410, 490]],
    [[200, 220], [210, 230], [205, 225]],
  );
  assert.equal(gate.fail, false);
});
