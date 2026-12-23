// Tech tree and garage UX, part 1 (screen only). Examples of docs/features/tech-garage-ux.md
// Every test plays through replay(), the same door as the real game. Run: node --test "tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replay } from '../public/replay.js';
import { techCard } from '../public/game/ui/tech-card.js';
import { look, react } from '../public/game/local.js';
import { isNew, seen, researched, found, load, dump, prune, waiting, firstCat } from '../public/game/news.js';

// Orders, numbered in the order they are written. A commander ticks their 3 tasks and gives the lab 8 data
let next = 1;
const order = (tick, by, type, details) => ({id:next++, tick, by, type, ...details});
const goal = (tick, by, tech) => order(tick, by, 'tech', {tech});
const eightData = (tick, by) => [0, 1, 2].map(task => order(tick, by, 'task', {task, done:true})).concat(order(tick, by, 'boost', {boost:'data'}));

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

test('example 3: a tech researched while you watch gets "New", until you close the Tech sheet after seeing it', () => {
  load(null); // a phone that has no tag yet
  const orders = [goal(0, 0, 'tank1'), ...eightData(1, 0), ...eightData(1, 1)]; // 16 data at step 1, Extended tanks costs 12
  replay({seed:1}, orders, 0);
  const before = look();
  replay({seed:1}, orders, 1); // the step that brings the data
  react(before);
  assert.equal(techCard('tank1').look, 'done');
  assert.equal(isNew('tech', 'tank1'), true, 'the Extended tanks card shows New');
  assert.equal(isNew('tech', 'tank2'), false, 'Long-range tanks is not researched');
  assert.equal(techCard('tank2').look, 'open', 'Long-range tanks turns white');
  assert.equal(techCard('tank3').after, 'After Long-range tanks, Strong frames', 'Deep-space tanks stays grey');
  seen('tech', ['tank1']); // the player closes the Tech sheet after the card was shown
  assert.equal(isNew('tech', 'tank1'), false);
});

test('example 5: a tech researched while you were away has "New" when you come back, and keeps it after the page closes', () => {
  load(null); // a phone that has no tag yet
  const orders = [goal(0, 1, 'hull1'), ...eightData(52, 1), ...eightData(52, 2)]; // Mika's goal, 16 data at step 52
  replay({seed:1}, orders, 40); // Louis's last visit
  const before = researched();
  replay({seed:1}, orders, 60); // Louis opens the game
  found(before);
  assert.equal(isNew('tech', 'hull1'), true, 'Deflectors shows New');
  assert.equal(techCard('frames').look, 'open', 'Strong frames is white');
  const kept = dump(); // what the phone writes down
  load(null);
  load(kept); // 20 minutes later, the page opens again
  assert.equal(isNew('tech', 'hull1'), true, 'still New: nobody looked at it');
  assert.equal(firstCat(), 'hull', 'the garage opens on Hull, Deflector plates shows New');
  assert.equal(isNew('part', 'hull1'), true);
});

test('a late order rebuilds a past where the tech is not researched: its tag is not shown, and dropped', () => {
  load('{"tech":["tank1"],"part":["tank1"]}'); // written down when Extended tanks was researched
  replay({seed:1}, [goal(0, 0, 'tank1')], 1); // the rebuilt past: no data reached the lab
  assert.equal(isNew('tech', 'tank1'), false);
  assert.equal(isNew('part', 'tank1'), false);
  prune();
  assert.equal(dump(), '{"tech":[],"part":[]}');
});

test('examples 3 and 4: a new part waits in its category, the garage opens there, until you leave it after seeing it', () => {
  load(null);
  const orders = [goal(0, 0, 'tank1'), ...eightData(1, 0), ...eightData(1, 1)];
  replay({seed:1}, orders, 0);
  const before = look();
  replay({seed:1}, orders, 1);
  react(before);
  assert.deepEqual(waiting(), ['tank1'], 'the Garage button shows New part');
  assert.equal(firstCat(), 'tank', 'the garage opens on Tanks, not on Hull');
  assert.equal(isNew('part', 'tank1'), true, 'the Extended tank card shows New');
  seen('part', ['tank1']); // Louis opens Engine after the card was shown
  assert.deepEqual(waiting(), []);
  assert.equal(firstCat(), null, 'next time, the garage opens on the last category used');
});

test('example 6: Strong frames has no part card, so "New" shows only in the Tech sheet', () => {
  load(null);
  // Goal Strong frames: Deflectors (14) first, then Strong frames (18). 24 data on day 1, 8 more on day 2
  const orders = [goal(0, 0, 'frames'), ...eightData(1, 0), ...eightData(1, 1), ...eightData(1, 2), ...eightData(49, 0)];
  replay({seed:1}, orders, 0);
  let before = look();
  replay({seed:1}, orders, 1);
  react(before);
  assert.equal(techCard('hull1').look, 'done');
  seen('tech', ['hull1']);
  seen('part', ['hull1']);
  before = look();
  replay({seed:1}, orders, 49);
  react(before);
  assert.equal(techCard('frames').look, 'done');
  assert.equal(isNew('tech', 'frames'), true, 'the Strong frames card shows New');
  assert.equal(isNew('part', 'frames'), false);
  assert.deepEqual(waiting(), [], 'the Garage button does not show New part');
});
