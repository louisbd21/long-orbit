// Multiplayer: three commanders, three phones, one game. Examples of docs/features/multiplayer.md
// Every test plays through replay(), the same door as the real game. Run: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/rules.js';
import { replay, fingerprint } from '../public/replay.js';
import { toOrder } from '../public/game/net.js';

// Decision 7: no personal task text in the database before a real login
test('the game holds the number of tasks of each commander, never their text', () => {
  const S = replay({seed:1, tasks:[3, 3, 3]}, [], 0);
  assert.equal(S.todo.length, 3);
  assert.ok(!JSON.stringify(S).includes('Godot'), 'no sample task text in the game');
  assert.ok(S.todo.every(t => !('txt' in t)), 'a task has no text');
});

// A row of the database becomes an order. Its details come from a phone, so they can never
// say who gave the order, nor when: those come from the database
test('the details of an order can never change who gave it or its step', () => {
  const row = {id:7, game:'k7x2p', by:1, type:'send', tick:4, details:{by:0, tick:0, id:1, ship:0, cell:3, safe:true}};
  const order = toOrder(row);
  assert.deepEqual([order.id, order.tick, order.by, order.type], [7, 4, 1, 'send']);
  const S = replay({seed:1}, [order], 4);
  assert.equal(S.ships[0].st, 'dock', 'Mika cannot send the Kestrel by writing by: 0 in the details');
});

// Every seed: ring 2 is always the same 12 empty hexes (0 to 11), the docks are 2, 6 and 10,
// and a game starts with 160 energy, 80 ore, noise 0
const go = (id, tick, by, ship, cell) => ({id, tick, by, type:'send', ship, cell, safe:true});

test('example 1: Mika’s ship is a real ship and pays like yours', () => {
  const S = replay({seed:1}, [go(1, 0, 1, 2, 7)], 0);
  assert.deepEqual(S.ships[2].route, [7]);
  assert.equal(S.energy, 155); // 4 to launch + 1 hex
  assert.equal(S.noise, 9);    // standard engine
});

test('example 4: only a ship’s own commander can send it, and there are only three commanders', () => {
  for (const order of [go(1, 0, 1, 0, 3), go(1, 0, 3, 0, 3), go(1, 0, 3, 4, 11), go(1, 0, -1, 0, 3), go(1, 0, '0', 0, 3)]) {
    const S = replay({seed:1}, [order], 0);
    assert.equal(S.energy, 160, JSON.stringify(order));
    assert.equal(S.ships[order.ship].st, 'dock', JSON.stringify(order));
  }
});

test('example 2: a ship can fly into a friend’s sector', () => {
  const S = replay({seed:1}, [go(1, 0, 0, 0, 4)], 0); // hex 4 is in Mika's sector
  assert.equal(S.cells[4].by, 1);
  assert.deepEqual(S.ships[0].route, [3, 4]);
  assert.equal(S.energy, 154); // 4 to launch + 2 hexes
  assert.deepEqual(R.plan(S.ships[0], 4, true).back, [3, 2]);
});

test('example 3: exploring a friend’s sector gives the points to the ship’s commander', () => {
  const orders = [go(1, 0, 0, 0, 28)]; // hex 28: ring 3, next to Noa's dock, empty, not explored yet
  const start = replay({seed:1}, orders, 0);
  assert.deepEqual(start.ships[0].route, [1, 0, 11, 28]);
  assert.equal(start.energy, 152);
  assert.equal(start.noise, 9);
  assert.equal(replay({seed:1}, orders, 11).cells[28].vis < 2, true, 'not there yet at step 11');
  const S = replay({seed:1}, orders, 12);
  assert.equal(S.cells[28].vis, 2);
  assert.deepEqual(S.score, [1, 0, 0]);
  assert.equal(S.ships[0].data, 1);
});

const order = (id, tick, by, type, more) => ({id, tick, by, type, ...more});

test('example 5: each commander has their own rack of probes', () => {
  const orders = [order(1, 0, 1, 'probe', {angle:1})];
  const S = replay({seed:1}, orders, 0);
  assert.deepEqual(S.rack, [3, 2, 3]); // Louis, Mika, Noa
  assert.equal(S.energy, 154);
  assert.equal(S.noise, 3);
  assert.deepEqual(replay({seed:1}, orders, 19).rack, [3, 2, 3]);
  assert.deepEqual(replay({seed:1}, orders, 20).rack, [3, 3, 3], 'back after 10 h');
});

test('example 6: each commander has their own list, and only a full list gives its owner a boost', () => {
  const tick = (id, by, task) => order(id, 0, by, 'task', {task, done:true});
  const one = replay({seed:1}, [tick(1, 2, 0)], 0);
  assert.equal(one.energy, 165);
  assert.deepEqual(one.score, [0, 0, 1]);
  assert.equal(one.log.at(-1), 'Noa finished a task. Station +5 energy.');
  assert.deepEqual(one.todo[0].map(t => t.done), [false, false, false], 'Louis’s list is untouched');
  assert.deepEqual(one.paid, [0, 0, 1]);

  const full = [tick(1, 2, 0), tick(2, 2, 1), tick(3, 2, 2)];
  const louis = replay({seed:1}, [...full, order(4, 0, 0, 'boost', {boost:'hush'})], 0);
  assert.deepEqual(louis.score, [0, 0, 3], 'Louis’s boost is refused: his list is not full');
  const noa = replay({seed:1}, [...full, order(4, 0, 2, 'boost', {boost:'data'})], 0);
  assert.deepEqual(noa.score, [0, 0, 6], '3 tasks and a full list');
});

test('a task outside your own list is refused', () => {
  const S = replay({seed:1, tasks:[3, 1, 3]}, [order(1, 0, 1, 'task', {task:2, done:true})], 0);
  assert.equal(S.energy, 160);
});

test('example 8: the clue names the planet’s sector, among the seats that play', () => {
  const all = [0, 1, 2];
  const lifeIn = (seed, seats) => replay({seed, seats}, [], 0).cells.find(c => c.kind === 'life').by;
  let seed = 1;
  while (seed <= 300 && lifeIn(seed, all) !== 2) seed++; // the first seed with the planet in Noa's sector. Never hangs
  assert.ok(seed <= 300, 'no planet in Noa’s sector in 300 seeds');
  const S = replay({seed, seats:all}, [], 0);
  assert.equal(S.clues[0].txt, 'The telescope found signs of life far out in Noa’s sector, somewhere in rings 9 to 13.');
  const chance = S.cells.filter(c => c.w > 0);
  assert.equal(chance.length, 110);
  assert.ok(chance.every(c => c.by === 2 && c.ring >= 9 && c.ring <= 13));
  const code = fingerprint(S);
  assert.equal(fingerprint(replay({seed, seats:all}, [order(1, 0, 0, 'bearing', {mate:1})], 0)), code, 'bearing is refused and changes nothing');

  for (let seed = 1; seed <= 300; seed++) assert.notEqual(lifeIn(seed, [0, 1]), 2, 'seed ' + seed);
  const noa = replay({seed:1, seats:[0, 1]}, [go(1, 0, 2, 4, 11)], 0);
  assert.equal(noa.energy, 160);
  assert.equal(noa.ships[4].st, 'dock');
});

test('example 7: the lab has one goal, anyone changes it, the newest order wins and no progress is lost', () => {
  const louis = order(1, 0, 0, 'tech', {tech:'tank1'});
  const first = replay({seed:1}, [louis], 0);
  assert.equal(first.log.at(-1), 'Louis set the goal: Extended tanks.');
  const S = replay({seed:1}, [louis, order(2, 2, 1, 'tech', {tech:'hull1'})], 2);
  assert.equal(S.goal, 'hull1');
  assert.equal(S.goalBy, 1);
  assert.equal(S.prog.tank1, 0, 'the progress of Extended tanks is kept');
  assert.equal(S.log.at(-1), 'Mika set the goal: Deflectors.');
});

test('when the lab finishes "Third ship", each commander gets one more ship at their own dock', () => {
  // Each day, the three commanders tick their 3 tasks and give the lab 8 data each: 24 data a day.
  // Third ship needs Silent drive (10), Sprint drive (22) and itself (34): 66 data, so day 3
  const orders = [order(1, 0, 0, 'tech', {tech:'ship3'})];
  for (let d = 0; d < 3; d++) for (const by of [0, 1, 2]) {
    for (let task = 0; task < 3; task++) orders.push(order(orders.length + 1, 48 * d, by, 'task', {task, done:true}));
    orders.push(order(orders.length + 1, 48 * d, by, 'boost', {boost:'data'}));
  }
  assert.equal(replay({seed:1}, orders, 95).ships.length, 6, 'not yet at the end of day 2: 48 data');
  const S = replay({seed:1}, orders, 96); // the boosts of day 3, at its first step: 72 data
  assert.deepEqual(S.ships.slice(6).map(s => [s.id, s.name, s.by, s.st, s.pos]),
    [[6, 'Swift', 0, 'dock', 2], [7, 'Mika 3', 1, 'dock', 6], [8, 'Noa 3', 2, 'dock', 10]]);
});
