// Captain selection: each seat gives its captain a name, once. Examples of docs/features/captain-selection.md
// Every test plays through replay(), the same door as the real game. Run: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replay, fingerprint } from '../public/replay.js';
import { nameProblem } from '../public/rules.js';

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

// The order a phone sends when its captain joins
const name = (id, tick, by, text) => ({id, tick, by, type:'name', text});
const SETUP = {seed:2}; // seats [0, 1, 2], tasks [3, 3, 3]. The living planet is in Noa’s sector

test('example 1: a captain gives its name, its ships take it, old text keeps the old name', () => {
  const plain = replay(SETUP, [], 0), before = {ore:plain.ore, energy:plain.energy, noise:plain.noise, score:[...plain.score]};
  const S = replay(SETUP, [name(1, 0, 2, 'Zed')], 0);
  assert.deepEqual(S.names, ['Louis', 'Mika', 'Zed']);
  assert.deepEqual(S.named, [false, false, true]);
  assert.equal(S.ships[4].name, 'Zed 1');
  assert.equal(S.ships[5].name, 'Zed 2');
  assert.equal(S.log.at(-1), 'Noa joined as Zed.');
  assert.equal(S.clues[0].txt, 'The telescope found signs of life far out in Noa’s sector, somewhere in rings 9 to 13.');
  assert.deepEqual({ore:S.ore, energy:S.energy, noise:S.noise, score:S.score}, before, 'no ore, energy, noise or points');
});

test('example 2: a captain gives its name only once', () => {
  const once = fingerprint(replay(SETUP, [name(1, 0, 2, 'Zed')], 0));
  const S = replay(SETUP, [name(1, 0, 2, 'Zed'), name(2, 0, 2, 'Bob')], 0);
  assert.deepEqual(S.names, ['Louis', 'Mika', 'Zed']);
  assert.deepEqual([S.ships[4].name, S.ships[5].name], ['Zed 1', 'Zed 2']);
  assert.equal(S.log.at(-1), 'Noa joined as Zed.', 'no new message');
  assert.equal(fingerprint(S), once, 'the refused order changed nothing');
});

test('example 3: two playing captains never share a name, capitals ignored', () => {
  const zed = name(1, 0, 2, 'Zed');
  const taken = replay(SETUP, [zed, name(2, 0, 1, 'Zed'), name(3, 0, 1, '  zed  '), name(4, 0, 1, 'louis')], 0);
  assert.deepEqual(taken.names, ['Louis', 'Mika', 'Zed'], '"louis" is refused too: Louis is still its current name');
  assert.equal(taken.named[1], false, 'a refused name can be tried again');
  const S = replay(SETUP, [zed, name(2, 0, 1, 'mika'), name(3, 0, 1, 'Ivy')], 0);
  assert.deepEqual(S.names, ['Louis', 'mika', 'Zed'], 'its own default is allowed, and uses up its one name');
  assert.deepEqual([S.ships[2].name, S.ships[3].name], ['mika 1', 'mika 2']);
  assert.equal(S.log.at(-1), 'mika joined.');
});

test('example 4: a name is 1 to 12 letters, accents allowed, nothing else', () => {
  const plain = fingerprint(replay(SETUP, [], 0));
  for (const text of ['', '    ', 42, undefined, 'Zed2', 'Cap Zed', 'Jean-Luc', '<b>', 'Zed​', 'Bartholomewxy']) {
    const S = replay(SETUP, [name(1, 0, 0, text)], 0);
    assert.equal(fingerprint(S), plain, `${JSON.stringify(text)} is refused and changes nothing`);
  }
  const S = replay(SETUP, [name(1, 0, 0, '  Élodie  ')], 0);
  assert.equal(S.names[0], 'Élodie');
  assert.deepEqual([S.ships[0].name, S.ships[1].name], ['Kestrel', 'Heron']);
  assert.equal(S.log.at(-1), 'Louis joined as Élodie.');
});

test('example 5: a late join keeps the past, and every message after it uses the new name', () => {
  const trip = (id, tick) => ({id, tick, by:2, type:'send', ship:4, cell:26, safe:true}); // one hex from Noa’s dock
  const past = replay(SETUP, [trip(1, 0)], 96), log = [...past.log], clues = [...past.clues];
  assert.ok(log.includes('Noa 1 is home with 1 data.'));
  const S = replay(SETUP, [trip(1, 0), name(2, 96, 2, 'Zed'), trip(3, 97)], 140);
  assert.deepEqual(S.log.slice(0, log.length), log, 'the messages before step 96 still say Noa and Noa 1');
  assert.deepEqual(S.clues.slice(0, clues.length), clues);
  assert.equal(S.log[log.length], 'Noa joined as Zed.');
  assert.ok(S.log.slice(log.length).some(t => t.startsWith('Zed 1 is home')), 'the next trip of ship 4 says Zed 1');
});

test('example 6: a third ship built after a name takes the new name', () => {
  const orders = [name(1, 0, 1, 'Ivy'), {id:2, tick:0, by:0, type:'tech', tech:'ship3'}];
  for (let d = 0; d < 4; d++) for (const by of [0, 1, 2]) { // each day, each captain ticks a full list and gives the lab 8 data
    const tick = 48 * d, id = 10 + 100 * d + 10 * by;
    [0, 1, 2].forEach(task => orders.push({id:id + task, tick, by, type:'task', task, done:true}));
    orders.push({id:id + 5, tick, by, type:'boost', boost:'data'});
  }
  const S = replay(SETUP, orders, 4 * 48);
  assert.deepEqual(S.ships.slice(6).map(s => s.name), ['Swift', 'Ivy 3', 'Noa 3']);
});

test('example 7: a seat that does not play cannot name itself, and its name is free', () => {
  const S = replay({seed:2, seats:[0, 1], tasks:[3, 3, 0]}, [name(1, 0, 2, 'Zed'), name(2, 0, 1, 'Noa')], 0);
  assert.deepEqual(S.names, ['Louis', 'Noa', 'Noa']);
  assert.deepEqual(S.named, [false, true, false]);
  assert.equal(S.log.at(-1), 'Mika joined as Noa.');
});

test('example 8: two phones name the same seat at the same step, the first in replay order wins', () => {
  const S = replay(SETUP, [name(41, 0, 1, 'Kim'), name(40, 0, 1, 'Ivy')], 0); // arrived in the wrong order
  assert.deepEqual(S.names, ['Louis', 'Ivy', 'Noa']);
  assert.equal(S.log.filter(t => t.includes('joined')).length, 1);
  assert.equal(S.log.at(-1), 'Mika joined as Ivy.');
  assert.equal(nameProblem(1, 'Kim'), 'named', 'the second phone can tell why');
});
