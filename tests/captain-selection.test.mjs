// Captain selection: each seat gives its captain a name, once. Examples of docs/features/captain-selection.md
// Every test plays through replay(), the same door as the real game. Run: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replay } from '../public/replay.js';

test('a new game knows its three captains’ names, and nobody has given one yet', () => {
  const S = replay({seed:2}, [], 0);
  assert.deepEqual(S.names, ['Louis', 'Mika', 'Noa']);
  assert.deepEqual(S.named, [false, false, false]);
});

// Example 9. Recorded with the rules of step 3, before this feature (tests/fixtures/step3-game.json)
test('a game with no name order replays exactly as before', () => {
  const old = JSON.parse(readFileSync(new URL('./fixtures/step3-game.json', import.meta.url)));
  const S = replay(old.setup, old.orders, old.end);
  assert.deepEqual(S.log, old.after.log, 'messages');
  assert.deepEqual(S.clues, old.after.clues, 'clues');
  assert.deepEqual(S.ships, old.after.ships, 'ships, names included');
  assert.deepEqual(S.score, old.after.score, 'scores');
  assert.equal(S.energy, old.after.energy, 'energy');
  assert.equal(S.ore, old.after.ore, 'ore');
  assert.equal(S.hull, old.after.hull, 'hull');
});
