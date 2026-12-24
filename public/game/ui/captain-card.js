/* What a captain's card on "Who are you?" shows, read from S. No page and no storage here, so Node can test it.
   look: 'wait' (the game is loading), 'free' (no name yet: tap to name it),
   'taken' (a friend already plays it), 'look' (the game is over: anyone can look). */
import * as R from '../../rules.js';

const NOTE = {wait:'Loading…', free:'Tap to name', taken:'Taken', look:'Look'};

// ready: the game is loaded. Before that, S is not this game yet: the starting names
export function captainCard(i, ready) {
  const look = !ready ? 'wait' : R.S.over ? 'look' : R.S.named[i] ? 'taken' : 'free';
  return {name:ready ? R.S.names[i] : R.CREW[i].name, look, note:NOTE[look]};
}

// The captain this phone was naming (picked) got a name from someone else: the line that says so, or null.
// Ask only once the game is loaded, and not while this phone's own name is being sent: then it may be ours
export function justTaken(picked) {
  if (picked === null || !R.S.named[picked] || R.S.over) return null;
  return `${R.S.names[picked]} was just taken. Pick another captain.`;
}
