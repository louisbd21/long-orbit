// Own colour: each ship in its commander's colour until it is painted. Examples of docs/features/own-colour.md
// Every test plays through replay(), the same door as the real game. Run: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replay } from '../public/replay.js';
import { shipColour } from '../public/game/icons.js';

// Ships 0 and 1 are Louis's, 2 and 3 Mika's, 4 and 5 Noa's
const paint = (id, by, ship, color) => ({id, tick:0, by, type:'paint', ship, color});

test('a new ship shows in its commander’s colour', () => {
  const S = replay({seed:1}, [], 0);
  assert.equal(shipColour(S.ships[2]), '#ff9fb8', 'Mika 1 is pink');
  assert.equal(shipColour(S.ships[3]), '#ff9fb8', 'Mika 2 is pink');
  assert.equal(shipColour(S.ships[0]), '#ffd35c', 'Louis’s ship is yellow');
});

test('a painted ship shows its paint, the others keep their commander’s colour', () => {
  const S = replay({seed:1}, [paint(1, 1, 2, 4)], 0);
  assert.equal(shipColour(S.ships[2]), '#8a5a9e', 'Mika 1 is Plum');
  assert.equal(shipColour(S.ships[3]), '#ff9fb8', 'Mika 2 stays pink');
});

test('"Own colour" gives back the commander’s colour', () => {
  const S = replay({seed:1}, [paint(1, 1, 2, 4), paint(2, 1, 2, 0)], 0);
  assert.equal(shipColour(S.ships[2]), '#ff9fb8');
});

test('a commander may paint a ship in a friend’s colour', () => {
  const S = replay({seed:1}, [paint(1, 2, 4, 0), paint(2, 1, 3, 2)], 0);
  assert.equal(shipColour(S.ships[4]), '#8fdcf5', 'Noa 1 in Noa’s own blue');
  assert.equal(shipColour(S.ships[3]), '#8fdcf5', 'Mika 2 painted Ice');
});
