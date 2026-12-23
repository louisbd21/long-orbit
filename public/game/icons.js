/* The small SVG drawings of the console and the panels. */
import * as R from '../rules.js';

// The colour of a ship everywhere it is drawn: its commander's colour until it is painted.
// Paint 0 "Own colour" has no colour of its own
export const shipColour = s => s.paint ? R.PAINT[s.paint][1] : R.CREW[s.by].color;

export const shipIcon = s => `<svg viewBox="0 0 60 44" aria-hidden="true">
  <path d="M30 8L56 34 50 40 30 32 10 40 4 34Z" fill="${shipColour(s)}"/>
  <path d="M30 2C35 10 35 28 33 40H27C25 28 25 10 30 2Z" fill="#fff"/>
  <ellipse cx="30" cy="16" rx="2.4" ry="5" fill="#0b3238"/></svg>`;

export const PROBE_ICON = `<svg viewBox="0 0 60 44" aria-hidden="true">
  <path d="M30 44V24" stroke="#8fdcf5" stroke-width="3" stroke-dasharray="4 3"/>
  <path d="M14 20h32" stroke="#8fdcf5" stroke-width="5"/>
  <circle cx="30" cy="16" r="9" fill="#fff"/>
  <circle cx="30" cy="16" r="4" fill="#0b3238"/>
  <path d="M30 7V1" stroke="#fff" stroke-width="2"/></svg>`;

const icon = d => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;

// One per ship part and per tech family
export const ICONS = {
  tank: icon('<rect x="5" y="7" width="9" height="19" rx="4.5"/><rect x="18" y="7" width="9" height="19" rx="4.5"/><path d="M5 17h9M18 13h9"/>'),
  engine: icon('<path d="M10 4h12l3 11H7z"/><path d="M11 19l-2 6M16 19v9M21 19l2 6"/>'),
  hull: icon('<path d="M16 4l10 4v8c0 6-4 10-10 12C10 26 6 22 6 16V8z"/><path d="M16 9v13"/>'),
  bay: icon('<path d="M6 7a14 14 0 0019 19"/><path d="M6 7l19 19"/><path d="M16 16l6-6"/><circle cx="24" cy="8" r="2.4"/>'),
  paint: icon('<rect x="5" y="5" width="18" height="8" rx="2"/><path d="M23 9h4v7H15v4"/><rect x="12.500" y="20" width="5" height="8" rx="1.500"/>'),
  load: icon('<path d="M4 27h24M7 27V14l9-8 9 8v13"/><path d="M7 14h18M16 6v21"/>'),
  ship: icon('<path d="M16 3c4 6 4 14 3 22h-6c-1-8-1-16 3-22z"/><path d="M12 15l-9 9 2 3 8-3M20 15l9 9-2 3-8-3"/>')
};

// A round gauge. share: how full it is, from 0 to 1
export function dial(value, share, color) {
  const arc = 251 * Math.min(1, Math.max(0, share));
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="57" fill="#062a30"/>
    <circle cx="60" cy="60" r="48" fill="none" stroke="#ffffff26" stroke-width="9" stroke-dasharray="251 400" transform="rotate(120 60 60)" stroke-linecap="round"/>
    <circle cx="60" cy="60" r="48" fill="none" stroke="${color}" stroke-width="9" stroke-dasharray="${arc.toFixed(0)} 400" transform="rotate(120 60 60)" stroke-linecap="round"/>
    <text x="60" y="73" style="font-size:36px">${value}</text></svg>`;
}
