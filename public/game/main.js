/* ==================================================================
   MAIN: starts the game, then each frame moves time and draws.
   ================================================================== */
import { $ } from './dom.js';
import { startGame, advance } from './session.js';
import { drawConsole, bindConsole } from './ui/console.js';

const PANEL_EVERY = 120; // ms between two redraws of the HTML panels: they do not need 60 per second

let last = 0;
let panelsAt = -1e9;

function frame(now) {
  // At most 0.1 s per frame, so a tab that was hidden does not jump hours ahead
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  advance(dt);
  if (now - panelsAt > PANEL_EVERY) {
    panelsAt = now;
    drawConsole();
  }
  requestAnimationFrame(frame);
}

function start() {
  if (!window.THREE) {
    $('say').textContent = 'The 3D library did not load. Check your connection and reload.';
    return;
  }
  startGame();
  bindConsole();
  drawConsole();
  requestAnimationFrame(frame);
}

start();
