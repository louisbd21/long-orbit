// Records the result of step3-game.json again: the SAME orders (none of them 'name'), replayed with today's rules.
// Run it ONLY after a rule changed on purpose and every other test passes (CLAUDE.md, rule 5):
//   node tests/fixtures/record.mjs
// captain-selection.test.mjs then checks that a game with no name order replays exactly like this.
import { readFileSync, writeFileSync } from 'node:fs';
import { replay } from '../../public/replay.js';

const file = new URL('./step3-game.json', import.meta.url);
const old = JSON.parse(readFileSync(file));
if (old.orders.some(o => o.type === 'name')) throw new Error('This game must have no name order');
const S = replay(old.setup, old.orders, old.end);
const after = {log: S.log, clues: S.clues, ships: S.ships, score: S.score, energy: S.energy, ore: S.ore, hull: S.hull};
const about = 'Seed 21 of the test player of step 3 (no name order), result recorded on ' + new Date().toISOString().slice(0, 10);
writeFileSync(file, JSON.stringify({...old, about, after}) + '\n');
console.log('Recorded the result of', old.orders.length, 'orders over', old.end, 'steps');
