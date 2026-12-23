/* Redraws all the HTML panels. Called about 8 times a second, and right after a section changes. */
import { local, garage } from '../local.js';
import { drawGarage } from '../garage/panel.js';
import { drawTime, drawGauges, drawBays, drawNav, drawKeys, drawStrip, drawAlerts, drawMessage, drawWhere, drawEnd, drawAway } from './console.js';
import { drawTasksOnNewDay, drawFleet, drawTodo, drawCrew } from './sheets.js';
import { drawTech } from './tech.js';

export function drawPanels() {
  // The console stays up to date in the garage
  if (garage.on) drawGarage();
  drawTasksOnNewDay();
  drawTime();
  drawStrip();
  drawGauges();
  drawBays();
  if (garage.on) return;
  drawAlerts();
  drawMessage();
  drawNav();
  drawKeys();
  if (local.sheet === 'shFleet') drawFleet();
  if (local.sheet === 'shTech') drawTech();
  drawTodo();
  drawCrew();
  drawWhere();
  drawEnd();
  drawAway();
}
