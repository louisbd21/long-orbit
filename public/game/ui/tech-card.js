/* What a tech card shows, read from S. No page and no storage here, so Node can test it.
   look: 'done' (researched), 'open' (can be researched now), 'grey' (something comes first).
   goal: 'now' (being researched), 'path' (on the way to the goal), or null. */
import * as R from '../../rules.js';

export function techCard(id) {
  const S = R.S;
  const t = R.TECH[id];
  const queue = R.queue(S.goal);
  const at = queue.indexOf(id);
  const missing = t.needs.filter(n => !R.has(n));
  const look = R.has(id) ? 'done' : missing.length ? 'grey' : 'open';
  const progress = S.prog[id] || 0;
  let small = progress ? `${progress} of ${t.cost} data` : t.cost + ' data';
  if (at > 0) small = `Step ${at + 1}, ${t.cost} data`;
  if (look === 'done') small = 'Done';
  return {
    look,
    goal: at === 0 ? 'now' : at > 0 ? 'path' : null,
    small,
    after: look === 'grey' ? 'After ' + missing.map(n => R.TECH[n].name).join(', ') : null,
    by: id === S.goal && S.goalBy !== null ? S.names[S.goalBy] : null // the commander who set the goal
  };
}
