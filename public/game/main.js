/* ==================================================================
   MAIN: starts the game, then each frame moves time and draws.
   ================================================================== */
import * as R from '../rules.js';
import { $ } from './dom.js';
import { garage, local } from './local.js';
import { openGame, catchUp, leave, comeBack } from './session.js';
import { lobby } from './lobby.js';
import { loadTasks } from './tasks.js';
import { myShips } from './ui/text.js';
import { W, calm } from './world/kit.js';
import { buildWorld } from './world/scene.js';
import { syncWorld, syncShips } from './world/sync.js';
import { V, camera } from './world/camera.js';
import { renderGarage, bindHangar } from './garage/hangar.js';
import { bindGarage } from './garage/panel.js';
import { bindConsole } from './ui/console.js';
import { drawOrder, bindOrder } from './ui/order.js';
import { bindSheets, drawTasks } from './ui/sheets.js';
import { bindTech } from './ui/tech.js';
import { bindInput } from './ui/input.js';
import { drawPanels } from './ui/panels.js';

const PANEL_EVERY = 120; // ms between two redraws of the HTML panels: they do not need 60 per second

let last = 0;
let panelsAt = -1e9;

function drawPanelsSometimes(now) {
  if (now - panelsAt < PANEL_EVERY) return;
  panelsAt = now;
  drawPanels();
}

// Small movements that only make the view alive
function animate(now, dt) {
  W.radar.rotation.y += dt * 0.5;
  W.beacon.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(now / 420));
  W.sky.rotation.y += dt * 0.002;
  W.pickSpin.rotation.z += dt * 0.7;
  W.models.traverse(o => {
    if (o.userData.spin) o.rotation.y += dt * o.userData.spin;
    if (o.userData.bob !== undefined) o.position.y = 0.85 + Math.sin(now / 500 + o.userData.bob) * 0.06;
  });
}

function render(now, dt) {
  if (garage.on) {
    renderGarage(now, dt);
    drawPanelsSometimes(now);
    return;
  }
  // The view shakes when the hull is hit or a ship is lost
  if (W.hull !== R.S.hull || W.boom !== R.S.boom) {
    if (W.hull > R.S.hull || W.boom < R.S.boom) V.shake = 2;
    W.hull = R.S.hull;
    W.boom = R.S.boom;
  }
  syncWorld();
  camera(dt);
  syncShips();
  if (!calm) animate(now, dt);
  W.r.render(W.scene, W.cam);
  drawPanelsSometimes(now);
  drawOrder();
}

function frame(now) {
  // dt only moves the animations. Game time comes from the real clock
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  catchUp();
  $('ship').classList.toggle('sending', local.sending);
  render(now, dt);
  requestAnimationFrame(frame);
}

async function start() {
  if (!window.THREE) {
    $('say').textContent = 'The 3D library did not load. Check your connection and reload.';
    return;
  }
  const {row, seat} = await lobby(); // no game yet: New game, or who are you
  loadTasks();
  try {
    await openGame(row, seat);
  } catch (e) {
    $('say').textContent = 'No connection to the game. Check your connection and reload.';
    return;
  }
  local.ship = garage.ship = myShips()[0].id; // this phone's first ship
  buildWorld($('view'));
  bindConsole();
  bindOrder();
  bindSheets();
  bindTech();
  bindGarage();
  bindHangar();
  bindInput();
  drawTasks();
  drawPanels();
  document.addEventListener('visibilitychange', () => document.hidden ? leave() : comeBack());
  requestAnimationFrame(frame);
}

start();
