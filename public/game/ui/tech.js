/* The tech tree: pick a goal, the data brought home flows into it. */
import * as R from '../../rules.js';
import { $, put } from '../dom.js';
import { give } from '../session.js';
import { ICONS } from '../icons.js';

function techButton(id, t, queue) {
  const S = R.S;
  const at = queue.indexOf(id);
  let state = t.needs.every(R.has) ? 'open' : 'later';
  if (at > 0) state = 'path';
  if (at === 0) state = 'now';
  if (R.has(id)) state = 'done';
  const progress = S.prog[id] || 0;
  let small = progress ? `${progress} of ${t.cost} data` : t.cost + ' data';
  if (at > 0) small = `Step ${at + 1}, ${t.cost} data`;
  if (state === 'done') small = 'Done';
  return `<button class="tn ${state}" id="tn_${id}" data-tech="${id}" style="grid-column:${t.col};grid-row:${t.row}" ${state === 'done' ? 'disabled' : ''}><i>${ICONS[t.icon]}</i><span><b>${t.name}</b>${t.t}<small>${small}</small></span></button>`;
}

// The lines between technologies, measured from the buttons once they are on the page
function drawLinks(queue) {
  const layer = $('treeL');
  const tree = $('tree');
  // The path to the goal is drawn last, so it stays on top
  const ordered = Object.entries(R.TECH).sort((a, b) => queue.includes(a[0]) - queue.includes(b[0]));
  const paths = ordered.flatMap(([id, t]) => t.needs.map(n => {
    const a = $('tn_' + n);
    const b = $('tn_' + id);
    const x1 = a.offsetLeft + a.offsetWidth;
    const y1 = a.offsetTop + a.offsetHeight / 2;
    const x2 = b.offsetLeft;
    const y2 = b.offsetTop + b.offsetHeight / 2;
    const m = (x1 + x2) / 2;
    const kind = (R.has(n) ? R.has(id) ? 'done' : 'ready' : '') + (queue.includes(id) ? ' path' : '');
    return `<path class="${kind}" d="M${x1},${y1} H${m} V${y2} H${x2}"/>`;
  })).join('');
  if (layer._d === paths) return;
  layer._d = paths;
  layer.innerHTML = paths;
  layer.setAttribute('width', tree.scrollWidth);
  layer.setAttribute('height', tree.scrollHeight);
}

export function drawTech() {
  const S = R.S;
  const queue = R.queue(S.goal);
  const k = queue[0];
  const all = Object.keys(R.TECH).every(R.has);
  $('tData').innerHTML = `<b>${S.data}</b> data`;
  $('techT').textContent = k ? `Researching ${R.TECH[k].name}` : all ? 'Everything is researched' : 'Choose what to research';
  $('techB').hidden = !k;
  if (k) {
    $('techBi').style.width = (S.prog[k] || 0) / R.TECH[k].cost * 100 + '%';
    const then = queue.length > 1 ? ' Then ' + queue.slice(1).map(i => R.TECH[i].name).join(', then ') + '.' : '';
    const who = S.goalBy !== null ? ` (set by ${S.names[S.goalBy]})` : ''; // textContent: no esc()
    $('techP').textContent = `Goal: ${R.TECH[S.goal].name}${who}. ${S.prog[k] || 0} of ${R.TECH[k].cost} data.${then} Ships bring data when they come home.`;
  } else {
    $('techP').textContent = `Pick any technology. The data your ships bring home goes to it${S.data ? `, starting with the ${S.data} in store` : ''}.`;
  }
  put($('tree'), '<svg id="treeL" aria-hidden="true"></svg>' + Object.entries(R.TECH).map(([id, t]) => techButton(id, t, queue)).join(''));
  drawLinks(queue);
}

export function bindTech() {
  $('shTech').addEventListener('click', e => {
    const b = e.target.closest('[data-tech]');
    if (!b || b.disabled) return;
    give('tech', {tech: b.dataset.tech});
    drawTech();
  });
}
