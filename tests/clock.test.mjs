// The real clock: one game day lasts 8 real hours, even with the page closed.
// Examples 1 and 3 of docs/features/real-time.md. Run: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/rules.js';
import { REAL, stepAt, playedStep, nextStepIn, rebuild, reopen } from '../public/game/clock.js';

const at = text => Date.parse(text); // a time on this computer's clock
const save = {setup:{seed:1}, start:at('2026-12-23T10:00'), orders:[]};

test('a game day lasts 8 real hours, even with the page closed', () => {
  assert.equal(stepAt(save.start, at('2026-12-23T18:00'), REAL), 48);
  assert.equal(stepAt(save.start, at('2026-12-23T18:07'), REAL), 48);
  assert.equal(nextStepIn(save.start, at('2026-12-23T18:07'), REAL), 3 * 60 * 1000); // 3 real minutes

  const S = rebuild(save, at('2026-12-24T02:00'), REAL); // 16 real hours later
  assert.equal(S.tick, 96);
  assert.equal(R.day(), 3);
  assert.equal(S.t % 24, 0); // 00:00
});

// Example 3: the Kestrel is sent at 18:07, the page is closed, and opened again at 02:00
test('while you were away lists what the rules wrote since the last visit, and only that', () => {
  R.newGame(save.setup);
  const near = R.S.cells.find(c => c.by === 0 && c.ring === 3 && c.kind === 'empty' && c.id !== R.DOCK[0]).id;
  const trip = {...save, orders:[{id:1, tick:48, by:0, type:'send', ship:0, cell:near, safe:true}]};
  const news = reopen(trip, at('2026-12-23T18:07'), at('2026-12-24T02:00'), REAL);
  assert.ok(news.lines.some(t => t.startsWith('Kestrel is home')), news.lines.join(' / '));
  assert.ok(!news.lines.includes('Captain, drag a probe onto the map to choose its direction.')); // written at step 0
  assert.equal(news.earlier, false);
});

// Multiplayer: an order sent just before a step boundary needs time to reach the database.
// So a phone runs a step 15 real seconds after its boundary, and never rewrites what a player saw.
test('a phone runs step 48 only 15 real seconds after 8 real hours', () => {
  assert.equal(playedStep(save.start, at('2026-12-23T18:00:14'), REAL), 47);
  assert.equal(playedStep(save.start, at('2026-12-23T18:00:15'), REAL), 48);
});
