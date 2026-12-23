/* The white hull around the window, drawn in SVG for the current screen size.
   It also places the panels that must sit above the console. */
import { $ } from '../dom.js';

export function drawHull(w, h, dashHeight) {
  const small = w < 700;
  const o = 14;
  const m = small ? 12 : 24;
  const t = small ? 12 : 18;
  const k = small ? 34 : 86;
  const L = o + m;
  const R = o + w - m;
  const U = o + t;
  const D = o + h - dashHeight + 30;
  const i = Math.min(46, w * 0.04);
  const pane = `M${L + k},${U} Q${o + w / 2},${U - 8} ${R - k},${U} Q${R - 6},${U + 2} ${R},${U + k * 0.8} L${R - i},${D} L${L + i},${D} L${L},${U + k * 0.8} Q${L + 6},${U + 2} ${L + k},${U}Z`;
  $('body').setAttribute('d', `M0,0H${w + 28}V${h + 28}H0Z ${pane}`);
  $('bevel').setAttribute('d', pane);
  $('strip').setAttribute('d', pane);
  $('glare').setAttribute('d', `M${L + w * 0.1},${U} L${L + w * 0.24},${U} L${L + w * 0.06},${D} L${L},${D} L${L},${U + h * 0.3}Z M${L + w * 0.27},${U} L${L + w * 0.3},${U} L${L + w * 0.12},${D} L${L + w * 0.09},${D}Z`);
  $('seams').setAttribute('d', small ? '' : `M0,${U + 4} L${L + 14},${U + 30} M${w + 28},${U + 4} L${R - 14},${U + 30} M0,${h * 0.5} H${L + i * 0.5} M${w + 28},${h * 0.5} H${R - i * 0.5}`);
  $('look').style.top = (h - dashHeight) * 0.56 + 'px';
  $('ask').style.bottom = dashHeight + 14 + 'px';
  $('say').style.bottom = dashHeight + 14 + 'px';
  $('end').style.bottom = dashHeight - 20 + 'px';
  document.querySelectorAll('.sheet').forEach(s => {
    s.style.bottom = dashHeight + 12 + 'px';
    s.style.maxHeight = h - dashHeight - (w < 561 ? 70 : 92) + 'px';
  });
}
