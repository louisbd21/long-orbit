// Taken captains (screen only). Examples of docs/features/captain-lock.md
// Every test plays through replay(), the same door as the real game. Run: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replay } from '../public/replay.js';
import { nameProblem } from '../public/rules.js';
import { captainCard, justTaken } from '../public/game/ui/captain-card.js';

// The order a phone sends when its captain joins
const name = (id, tick, by, text) => ({id, tick, by, type:'name', text});
// What each card of "Who are you?" shows, once the game is loaded
const shown = S => S.seats.map(i => captainCard(i, true));

test('example 1: before anyone joins, every captain can be named', () => {
  const S = replay({seed:2}, [], 0);
  assert.deepEqual(shown(S), [
    {name:'Louis', look:'free', note:'Tap to name'},
    {name:'Mika', look:'free', note:'Tap to name'},
    {name:'Noa', look:'free', note:'Tap to name'}
  ]);
});

test('example 2: a captain with a name is taken, the others stay free', () => {
  const S = replay({seed:2}, [name(1, 0, 0, 'Zed')], 0);
  assert.deepEqual(shown(S), [
    {name:'Zed', look:'taken', note:'Taken'},
    {name:'Mika', look:'free', note:'Tap to name'},
    {name:'Noa', look:'free', note:'Tap to name'}
  ]);
});

test('example 7: in a finished game, every captain can be looked at, none is taken', () => {
  const named = [name(1, 0, 0, 'Zed'), name(2, 0, 1, 'Ivy'), name(3, 0, 2, 'Kim')];
  const S = replay({seed:2}, named, 500); // with no other order, the station runs out of energy and the game ends
  assert.ok(S.over, 'the game is over');
  assert.deepEqual(shown(S), [
    {name:'Zed', look:'look', note:'Look'},
    {name:'Ivy', look:'look', note:'Look'},
    {name:'Kim', look:'look', note:'Look'}
  ]);
});

test('example 8: with two seats, only their two cards show, and the named one is taken', () => {
  const S = replay({seed:2, seats:[0, 2], tasks:[3, 0, 3]}, [name(1, 0, 2, 'Ivy')], 0);
  assert.deepEqual(shown(S), [
    {name:'Louis', look:'free', note:'Tap to name'},
    {name:'Ivy', look:'taken', note:'Taken'}
  ]);
});

test('before the game is loaded, the cards show the starting names and wait', () => {
  replay({seed:2}, [name(1, 0, 0, 'Zed')], 0); // what S holds does not count yet
  assert.deepEqual(captainCard(0, false), {name:'Louis', look:'wait', note:'Loading…'});
});

test('example 5: a friend names the captain you were naming: the page says it was just taken', () => {
  replay({seed:2}, [], 0);
  assert.equal(justTaken(1), null, 'before: Mika is free, nothing to say');
  const S = replay({seed:2}, [name(1, 0, 1, 'Ivy')], 0); // phone C, while phone B types "Kim" for Mika
  assert.equal(justTaken(1), 'Ivy was just taken. Pick another captain.');
  assert.deepEqual(shown(S)[1], {name:'Ivy', look:'taken', note:'Taken'});
  assert.deepEqual(shown(S)[2], {name:'Noa', look:'free', note:'Tap to name'});
});

test('example 6: two names for one captain in the same step: the second phone hears it was just taken, not "Refused"', () => {
  const S = replay({seed:2}, [name(40, 0, 1, 'Ivy'), name(41, 0, 1, 'Kim')], 0); // phone C, then phone B
  assert.equal(S.names[1], 'Ivy', 'id 40 is accepted, id 41 refused');
  assert.equal(justTaken(1), 'Ivy was just taken. Pick another captain.');
  // The page writes "Refused, try again." only when the name has no problem of its own: here it has one
  assert.equal(nameProblem(1, 'Kim'), 'named');
});
