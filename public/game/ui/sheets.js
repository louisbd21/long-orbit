/* The glass sheets: fleet, real-life list, commanders and clues. Buttons call give(). */
import * as R from '../../rules.js';
import { $, put, esc } from '../dom.js';
import { local, say } from '../local.js';
import { give } from '../session.js';
import { taskText, renameTask } from '../tasks.js';
import { shipIcon, PROBE_ICON } from '../icons.js';
import { V } from '../world/camera.js';
import { hours, myShips, shipState, salvageButtons } from './text.js';
import { openGarage, newSystem } from './sections.js';
import { arm } from './input.js';

/* --- fleet: ships and probes at a glance --- */
function shipButtons(s) {
  const S = R.S;
  if (s.st === 'lost') return `<button data-f="rebuild" data-id="${s.id}" ${S.ore < R.CONFIG.rebuild ? 'disabled' : ''}>Rebuild for ${R.CONFIG.rebuild} ore</button>`;
  if (s.st === 'dock') return `<button data-f="arm" data-id="${s.id}" ${R.free(s) ? '' : 'disabled'}>Choose a destination</button><button class="line" data-f="garage" data-id="${s.id}">Garage</button>`;
  return `<button class="line" data-f="follow" data-id="${s.id}">${V.follow === s.id ? 'Back to my seat' : 'Fly along'}</button>`
    + `<button class="line" data-f="home" data-id="${s.id}" ${s.home || s.ask ? 'disabled' : ''}>Come home</button>`
    + `<button class="line" data-f="arm" data-id="${s.id}" ${s.ask ? 'disabled' : ''}>Redirect</button>`;
}

function shipCard(s) {
  const S = R.S;
  const full = 2 * R.spec(s).range;
  const fuel = s.st === 'dock' ? S.t < s.ready ? 0 : full : s.fuel;
  const where = s.st === 'out' && !s.ask ? ', ring ' + S.cells[s.pos].ring : '';
  const state = `<span class="${s.ask || s.st === 'lost' ? 'hot' : 'soft'}">${shipState(s)}${where}</span>`;
  const data = s.st === 'out' ? `<strong>${s.data}<small>data aboard</small></strong>` : '';
  const gauge = s.st === 'lost' ? '' : `<div class="fuel"><span>Fuel</span><div class="bar"><i style="width:${fuel / full * 100}%"></i></div><span>${fuel} of ${full}</span></div>`;
  const wrecks = s.wrecks.map(cell => `<p class="soft">Open wreck: choose before ${s.name} docks.</p><div class="row">${salvageButtons(s, cell)}</div>`).join('');
  return `<li class="ship"><div class="top">${shipIcon(s)}<div><b>${s.name}</b>${state}</div>${data}</div>${gauge}${wrecks}<div class="row">${shipButtons(s)}</div></li>`;
}

export function drawFleet() {
  const S = R.S;
  put($('fleet'), myShips().map(shipCard).join(''));
  const next = S.rack < R.CONFIG.rack ? ', next in ' + hours(S.reload - S.t) : '';
  const canFire = S.rack && S.energy >= R.CONFIG.probeCost;
  put($('rackBox'), `<div class="top">${PROBE_ICON}<div><b>Probes</b><span class="soft">${S.rack} of ${R.CONFIG.rack} ready${next}</span></div></div>`
    + `<p class="soft">Each one flies ${R.probeSpec().reach} hexes in a straight line, spots dangers and estimates the chance of life.</p>`
    + `<div class="row"><button data-f="probe" ${canFire ? '' : 'disabled'}>Aim a probe, ${R.CONFIG.probeCost} energy</button></div>`);
}

/* --- the real-life list --- */
let tasksDay = 0;

// Rebuilds the list. Only when needed: rebuilding would take the cursor out of a task you are typing
export function drawTasks() {
  tasksDay = R.day();
  $('tasks').innerHTML = R.S.todo.map((t, i) => {
    const text = esc(taskText(i));
    return `<div class="task"><input type="checkbox" id="tk${i}" data-i="${i}" aria-label="Done: ${text}" ${t.done ? 'checked' : ''}><input type="text" id="tx${i}" data-i="${i}" maxlength="60" aria-label="Task ${i + 1}" value="${text}"></div>`;
  }).join('');
}

// Every new game day the rules untick the whole list
export function drawTasksOnNewDay() {
  if (tasksDay !== R.day()) drawTasks();
}

export function drawTodo() {
  const S = R.S;
  const { taskEnergy, taskMax } = R.CONFIG;
  const goal = S.todo.length < taskMax ? ` List at least ${taskMax} tasks to earn a boost.` : ' Finish the list for a boost.';
  $('todoNote').textContent = `Each finished task gives the station +${taskEnergy} energy and you 1 point, ${taskMax} a day at most.` + goal;
  $('boost').hidden = !S.boost || !!S.over;
}

/* --- commanders, clues and repairs --- */
function mateLine([crew, i, points]) {
  const S = R.S;
  const m = S.mates[i - 1]; // Mika and Noa. You have no entry
  const done = S.todo.filter(t => t.done).length;
  const list = m ? m.done + '/3' : done + '/' + S.todo.length;
  let ask = '';
  if (m) {
    const off = m.due || S.t < m.bear || S.energy < R.CONFIG.bearingCost;
    let text = `Ask for a bearing, ${R.CONFIG.bearingCost} energy`;
    if (S.t < m.bear) text = 'Next bearing in ' + hours(m.bear - S.t);
    if (m.due) text = 'Bearing in ' + hours(m.due - S.t);
    ask = `<button class="line" data-bear="${i}" ${off ? 'disabled' : ''}>${text}</button>`;
  }
  return `<li class="mate"><i style="background:${crew.color}"></i><div><b>${crew.name}</b><br><span class="soft">List ${list} today</span></div><strong>${points}<small>points</small></strong>${ask}</li>`;
}

export function drawCrew() {
  const S = R.S;
  const ranking = R.CREW.map((crew, i) => [crew, i, S.score[i]]).sort((a, b) => b[2] - a[2]);
  put($('crew'), ranking.map(mateLine).join(''));
  put($('clues'), S.clues.slice().reverse().map(c => {
    const who = c.by === null ? '' : `<b style="color:${R.CREW[c.by].color}">${R.CREW[c.by].name}:</b> `;
    return `<li>${who}${esc(c.txt)}</li>`;
  }).join(''));
  const full = S.hull >= R.CONFIG.hull;
  $('bRepair').textContent = full ? 'Hull is intact' : `Repair ${R.CONFIG.repairHull} hull for ${R.CONFIG.repairCost} ore`;
  $('bRepair').disabled = !!S.over || full || S.ore < R.CONFIG.repairCost;
}

export function bindSheets() {
  const on = (id, selector, action) => $(id).addEventListener('click', e => {
    const b = e.target.closest(selector);
    if (b && !b.disabled) action(b);
  });
  on('shFleet', '[data-f]', b => {
    const id = +b.dataset.id;
    const s = R.S.ships[id];
    const k = b.dataset.f;
    if (k === 'rebuild') give('rebuild', {ship: id});
    if (k === 'home' && give('recall', {ship: id})) say(`${s.name} is coming home with ${s.data} data.`);
    if (k === 'arm') arm(id);
    if (k === 'garage') openGarage(id);
    if (k === 'probe') arm('probe');
    if (k === 'follow') {
      V.follow = V.follow === id ? null : id;
      V.goOver = 0;
      V.zoom = 1;
      if (V.follow === null) V.goAz = R.MID[0];
    }
  });
  $('tasks').onchange = e => {
    if (e.target.type === 'checkbox') give('task', {task: +e.target.dataset.i, done: e.target.checked});
  };
  // ONLINE: the solo page wrote the new text into S. It is not game state: it stays on this device
  $('tasks').oninput = e => {
    if (e.target.type === 'text') renameTask(+e.target.dataset.i, e.target.value);
  };
  on('shFleet', '[data-salvage]', b => give('salvage', {ship: +b.dataset.id, cell: +b.dataset.cell, choice: b.dataset.salvage}));
  on('boost', '[data-boost]', b => give('boost', {boost: b.dataset.boost}));
  on('crew', '[data-bear]', b => {
    give('bearing', {mate: +b.dataset.bear - 1});
  });
  $('bRepair').onclick = () => give('repair');
  $('bReveal').onclick = () => local.reveal = !local.reveal;
  $('bRestart').onclick = newSystem;
}
