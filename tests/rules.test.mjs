// Tests of single rules, written before the code (TDD). Run: node --test "tests/*.test.mjs"
// Each test plays a tiny game through replay(), the same door as the real game.
// The expected numbers are typed by hand from the design notes, never read from CONFIG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/rules.js';
import { replay, fingerprint } from '../public/replay.js';
import { playLive } from '../public/test.js';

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

// A game of the random test player, and the step at which its first raid starts
function firstRaid(){
  for (let seed = 1; seed <= 20; seed++) {
    const g = playLive(seed);
    for (let k = 0; k <= g.end; k += 50) { // a raid is announced for longer than 50 steps, so none is missed
      const S = replay(g.setup, g.orders, k);
      if (S.raid && !S.over) return {g, start:S.raid.start * 2}; // 2 steps per game hour
    }
  }
}

test('raiders hit 30 game hours (60 steps, 10 real hours) after they are heard', () => {
  const {g, start} = firstRaid();
  const raidOf = k => { const S = replay(g.setup, g.orders, k); return S.raid && S.raid.start * 2 === start ? S.raid : null; };
  assert.ok(raidOf(start + 59), 'still on its way 59 steps later');
  assert.equal(raidOf(start + 60), null, 'has hit 60 steps later');
});

// The first step from `from` at which test(step) is true. A test must fail, never hang
function firstStep(test, from = 0){
  for (let k = from; k < from + 200; k++) if (test(k)) return k;
  assert.fail('did not happen within 200 steps');
}

// A game where the Kestrel is sent at step 0 to a wreck it can reach, and the step at which it surveys it
function wreckTrip(){
  for (let seed = 1; seed <= 50; seed++) {
    R.newGame({seed});
    const dock = R.S.cells[R.DOCK[0]];
    const wreck = R.S.cells.find(c => c.by === 0 && c.kind === 'wreck' && R.dist(c, dock) <= 4 && R.plan(R.S.ships[0], c.id, true)?.far === false);
    if (!wreck) continue;
    const go = [{id:1, tick:0, by:0, type:'send', ship:0, cell:wreck.id, safe:true}];
    const at = firstStep(k => replay({seed}, go, k).cells[wreck.id].vis === 2);
    return {setup:{seed}, go, cell:wreck.id, at};
  }
}
const order = (id, tick, type, more) => ({id, tick, by:0, type, ship:0, ...more});

test('a ship that surveys a wreck keeps flying, and the wreck stays open', () => {
  const {setup, go, cell, at} = wreckTrip();
  const S = replay(setup, go, at);
  assert.equal(S.ships[0].ask, null);
  assert.deepEqual(S.ships[0].wrecks, [cell]);
  assert.ok(R.moving(S.ships[0]), 'on its way home');
});

test('taking the metal of an open wreck gives 30 ore, once', () => {
  const {setup, go, cell, at} = wreckTrip();
  assert.equal(replay(setup, go, at + 1).ships[0].st, 'out', 'the ship is still flying when the captain chooses');
  const take = [order(2, at + 1, 'salvage', {cell, choice:'ore'}), order(3, at + 1, 'salvage', {cell, choice:'ore'})];
  const S = replay(setup, [...go, ...take], at + 1);
  assert.equal(S.ore, 110); // 80 + 30, and the second order is refused
  assert.deepEqual(S.ships[0].wrecks, []);
});

test('a wreck nobody chose is lost when the ship docks', () => {
  const {setup, go, cell, at} = wreckTrip();
  const home = firstStep(k => replay(setup, go, k).ships[0].st === 'dock', at);
  const clues = replay(setup, go, at).clues.length;
  const S = replay(setup, [...go, order(2, home + 1, 'salvage', {cell, choice:'ore'})], home + 1);
  assert.deepEqual(S.ships[0].wrecks, []);
  assert.equal(S.ore, 80);
  assert.equal(S.clues.length, clues);
});

test('a ship question no longer offers the metal of a wreck', () => {
  const {setup, go, at} = wreckTrip();
  assert.equal(replay(setup, [...go, order(2, at, 'answer', {choice:'ore'})], at).ore, 80);
});

// Ships that stop before a danger and ask their captain (found by searching seeds, see the build notes)
const outward = {setup:{seed:1}, orders:[order(1, 0, 'send', {cell:54, safe:true})]};       // going out, 4 data aboard
const pushed = {setup:{seed:20}, orders:[order(1, 0, 'send', {cell:86, safe:false}), order(2, 6, 'answer', {choice:'push'})]}; // coming home, 4 fuel
const asking = g => firstStep(k => !!replay(g.setup, g.orders, k).ships[0].ask);
const ship = (g, k, more = []) => replay(g.setup, [...g.orders, ...more], k).ships[0];

test('a ship with no answer for 24 game hours comes home on its own, with its data', () => {
  const T = asking(outward);
  assert.equal(ship(outward, T).ask.at, T / 2); // the rules write the game hour of the question
  const before = ship(outward, T + 47);
  assert.ok(before.ask, 'still waiting after 23.5 h');
  const after = ship(outward, T + 48);
  assert.equal(after.ask, null);
  assert.equal(after.home, true);
  assert.equal(after.data, 4);
  assert.ok(after.route.every(id => !R.danger(R.S.cells[id])), 'no known danger on its way home');
});

test('with no safe way home that fits its fuel, the ship keeps waiting for its captain', () => {
  const T = asking(pushed);
  const s = ship(pushed, T);
  assert.equal(s.home, true);
  assert.equal(s.fuel, 4);
  for (const k of [T + 48, T + 200]) {
    const later = ship(pushed, k);
    assert.ok(later.ask, `still asking ${k - T} steps later`);
    assert.equal(later.pos, s.pos);
  }
});

test('an answer given just before the time runs out wins', () => {
  const T = asking(outward);
  const s = ship(outward, T + 48, [order(2, T + 47, 'answer', {choice:'push'})]);
  assert.equal(s.home, false, 'it pushed through, it did not turn home');
});

test('an answer that arrives after the ship gave up is refused and changes nothing', () => {
  const T = asking(outward);
  const late = replay(outward.setup, [...outward.orders, order(2, T + 48, 'answer', {choice:'push'})], T + 48);
  const code = fingerprint(late);
  assert.equal(code, fingerprint(replay(outward.setup, outward.orders, T + 48)));
});
