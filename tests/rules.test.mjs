// Tests of single rules, written before the code (TDD). Run: node --test "tests/*.test.mjs"
// Each test plays a tiny game through replay(), the same door as the real game.
// The expected numbers are typed by hand from the design notes, never read from CONFIG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/rules.js';
import { replay } from '../public/replay.js';

const setup = {seed:1};
const knownGasGiant = () => { R.newGame(setup); return R.S.cells.find(c => c.by === 0 && c.kind === 'gas' && c.vis === 2).id; };

test('building a harvester costs 30 ore', () => {
  const order = {id:1, tick:0, by:0, type:'harvest', cell:knownGasGiant()};
  const state = replay(setup, [order], 0);
  assert.equal(state.ore, 50); // 80 at the start, minus 30
});

test('a second harvester on the same planet is refused and costs nothing', () => {
  const cell = knownGasGiant();
  const orders = [1, 2].map(id => ({id, tick:0, by:0, type:'harvest', cell}));
  assert.equal(replay(setup, orders, 0).ore, 50);
});
