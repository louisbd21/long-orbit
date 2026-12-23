/* The console at the bottom and the time plate at the top. Reads S, never changes it. */
import * as R from '../../rules.js';
import { $, put } from '../dom.js';
import { local } from '../local.js';
import { dial, shipIcon, PROBE_ICON } from '../icons.js';
import { hours, signed, myShips, shipState } from './text.js';

function drawTime() {
  const S = R.S;
  $('vDay').textContent = 'Day ' + R.day();
  $('vHour').textContent = String(Math.floor(S.t % 24)).padStart(2, '0') + ':00';
  document.querySelectorAll('[data-sp]').forEach(b => b.setAttribute('aria-pressed', local.speed === +b.dataset.sp));
}

function drawGauges() {
  const S = R.S;
  const r = R.rates();
  // name, value, how full, colour, line below, shown in red
  const gauges = [
    ['Energy', Math.ceil(S.energy), S.energy / 200, S.energy < 40 ? '#ff6f59' : '#ffd35c', signed(r.energy) + ' a day', S.energy < 40],
    ['Ore', Math.floor(S.ore), S.ore / 120, '#e3c3a6', signed(r.ore) + ' a day', false],
    ['Hull', S.hull, S.hull / 100, S.hull < 40 ? '#ff6f59' : '#8fdcf5', 'of 100', S.hull < 40],
    ['Noise', Math.floor(S.noise), S.noise / 100, '#ff6f59', 'raid at 100', S.noise > 80]
  ];
  put($('gauges'), gauges.map(([name, value, share, color, below, low]) =>
    `<div class="g${low ? ' low' : ''}">${dial(value, share, color)}<b>${name}<em>${value}</em></b><span>${below}</span></div>`).join(''));
}

function drawBays() {
  const S = R.S;
  const ships = myShips().map(s => {
    const usable = R.free(s) || s.st === 'out';
    const label = local.armed === s.id ? 'Pick a hex' : shipState(s);
    return `<button class="bay${usable ? '' : ' out'}${s.ask ? ' ask' : ''}" data-bay="${s.id}" id="bay${s.id}" aria-pressed="${local.armed === s.id}">${shipIcon(s)}<b>${s.name}</b><span>${label}</span></button>`;
  });
  const probeLabel = local.armed === 'probe' ? 'Pick a way' : S.rack ? S.rack + ' ready' : 'In ' + hours(S.reload - S.t);
  const probe = `<button class="bay${S.rack ? '' : ' out'}" data-bay="probe" id="bayP" aria-pressed="${local.armed === 'probe'}">${PROBE_ICON}<b>Probe</b><span>${probeLabel}</span></button>`;
  put($('bays'), ships.join('') + probe);
}

function drawKeys() {
  const S = R.S;
  const done = S.todo.filter(t => t.done).length;
  $('kT').textContent = done + '/' + S.todo.length;
  $('kTodo').classList.toggle('ping', S.boost && local.sheet !== 'shTodo');
  $('kP').textContent = S.score[0];
}

function drawMessage() {
  $('say').textContent = R.S.log[R.S.log.length - 1] || '';
  $('say').hidden = !!R.S.over;
}

export function drawConsole() {
  drawTime();
  drawGauges();
  drawBays();
  drawKeys();
  drawMessage();
}

export function bindConsole() {
  $('speed').addEventListener('click', e => {
    const b = e.target.closest('[data-sp]');
    if (!b || R.S.over) return;
    local.speed = +b.dataset.sp;
    if (local.speed) local.begun = true;
  });
}
