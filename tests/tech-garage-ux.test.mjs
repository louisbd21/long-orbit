// Tech tree and garage UX, part 1 (screen only). Examples of docs/features/tech-garage-ux.md
// Every test plays through replay(), the same door as the real game. Run: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replay } from '../public/replay.js';
import { techCard } from '../public/game/ui/tech-card.js';

test('example 1: on day 1, four techs can be researched and seven say what comes first', () => {
  replay({seed:1}, [], 0);
  for (const id of ['tank1', 'hull1', 'eng1', 'sens1']) {
    assert.equal(techCard(id).look, 'open', id);
    assert.equal(techCard(id).after, null, id);
  }
  const after = {
    tank2: 'After Extended tanks',
    frames: 'After Deflectors',
    eng2: 'After Silent drive',
    sens2: 'After Sharp sensors',
    tank3: 'After Long-range tanks, Strong frames',
    hull2: 'After Strong frames',
    ship3: 'After Sprint drive'
  };
  for (const [id, line] of Object.entries(after)) {
    assert.equal(techCard(id).look, 'grey', id);
    assert.equal(techCard(id).after, line, id);
  }
  assert.equal(techCard('tank1').small, '12 data');
  assert.equal(techCard('tank3').goal, null, 'no goal yet');
});

test('example 2: a far goal shows each step on the way, and its card says who set it', () => {
  replay({seed:1}, [{id:1, tick:0, by:0, type:'tech', tech:'tank3'}], 0);
  const card = id => {
    const c = techCard(id);
    return [c.look, c.goal, c.small, c.by];
  };
  assert.deepEqual(card('tank1'), ['open', 'now', '12 data', null], 'Extended tanks is researched now');
  assert.deepEqual(card('tank2'), ['grey', 'path', 'Step 2, 26 data', null]);
  assert.deepEqual(card('hull1'), ['open', 'path', 'Step 3, 14 data', null]);
  assert.deepEqual(card('frames'), ['grey', 'path', 'Step 4, 18 data', null]);
  assert.deepEqual(card('tank3'), ['grey', 'path', 'Step 5, 46 data', 'Louis'], 'the goal');
});
