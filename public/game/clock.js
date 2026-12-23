/* ==================================================================
   CLOCK: which step the game is at, read from the real time.
   A game has a start time. Time never stops, even with the page closed.
   No screen and no storage here, so Node can test it.
   In step 3, "now" becomes the database clock instead of this device's.
   ================================================================== */
import { replay } from '../replay.js';

export const REAL = 10 * 60 * 1000; // real ms per step of 0.5 game hour: 1 game day = 8 real hours
export const FAST = 625;            // hidden test speed: 1 game day = 30 real seconds

// The current step: whole steps since the start. Never below 0
export const stepAt = (start, now, ms) => Math.max(0, Math.floor((now - start) / ms));

// Real ms until the next step
export const nextStepIn = (start, now, ms) => (stepAt(start, now, ms) + 1) * ms - (now - start);

// The messages written since a moment when S.said was `said`, newest last.
// The rules keep only the 30 newest: `earlier` says some are missing.
export function newsSince(said, S) {
  const n = S.said - said;
  return n > 0 ? {lines: S.log.slice(-n), earlier: n > S.log.length} : null;
}

// The page opens: the game rebuilt up to now, and what happened since the last visit (`seen`)
export function reopen(save, seen, now, ms) {
  const said = replay(save.setup, save.orders, stepAt(save.start, seen, ms)).said;
  return newsSince(said, rebuild(save, now, ms));
}

// The game of a save, as it is now. If this device's clock went back in time,
// the game stops at its last order rather than forget it.
export function rebuild({setup, start, orders}, now, ms) {
  const last = Math.max(0, ...orders.map(o => o.tick));
  return replay(setup, orders, Math.max(stepAt(start, now, ms), last));
}
