/* Words and numbers shown on screen. Reads S, never changes it. */
import * as R from '../../rules.js';
import { me } from '../session.js';

export const hours = h => h < 1 ? '<1 h' : Math.round(h) + ' h';
export const signed = n => (n >= 0 ? '+' : '−') + Math.abs(Math.round(n));
export const hexes = n => n + (n === 1 ? ' hex' : ' hexes');

// The two choices of an open wreck, as [choice, button text]
export const SALVAGE = [['ore', 'Take the metal, +30 ore'], ['log', 'Read the flight log, rule out a ring']];
export const salvageButtons = (s, cell) => SALVAGE.map(([k, t]) => `<button class="line" data-salvage="${k}" data-id="${s.id}" data-cell="${cell}">${t}</button>`).join('');

// The ships of the commander who plays on this phone. Only they take orders from here
export const myShips = () => R.S.ships.filter(s => s.by === me());

// Game manager, finding 3: one friend who launches a lot can sink the station. So the Send and
// Probe cards say how long the shared energy lasts after this order, at today's drain. Screen only
export function energyAfter(cost) {
  const perDay = -R.rates().energy;
  if (perDay <= 0) return ''; // the station gains energy
  const days = Math.floor((R.S.energy - cost) / perDay);
  return `after this: ${days < 1 ? 'less than 1 day' : days + (days === 1 ? ' day' : ' days')} of energy left`;
}

export function shipState(s) {
  if (s.st === 'lost') return 'Lost';
  if (s.ask) return 'Needs orders';
  if (s.st === 'dock') return R.S.t < s.ready ? 'Refit, ' + hours(s.ready - R.S.t) : 'Ready';
  if (s.home) return 'Home in ' + hours(s.route.length * R.spec(s).hours);
  return 'Exploring';
}
