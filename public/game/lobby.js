/* ==================================================================
   LOBBY: what the page shows before a game opens.
   No link: a "New game" button, then the link to send to the others.
   A link: one button per playing seat, the first time on this phone.
   Resolves with the game's row and the seat this phone plays.
   ================================================================== */
import * as R from '../rules.js';
import { $, esc } from './dom.js';
import { testing, linkCode, createGame, findGame, savedSeat, link } from './session.js';

const show = html => {
  $('lobby').hidden = false;
  $('lobbyBox').innerHTML = html;
  $('lobbyBox').onchange = $('lobbyBox').onclick = null; // the buttons of the page before are gone
};
const fail = e => show(`<h2>No connection</h2><p>${esc(e.message || e)}</p><p class="soft">Check your connection, then reload the page.</p>`);

// The ticked commanders, for example [0, 1] if Noa cannot come
const seats = () => [...document.querySelectorAll('[data-who]:checked')].map(b => +b.dataset.who);

// The page with no game code: make a game, then share its link
function newGamePage() {
  show(`<h2>Long Orbit</h2>
    <p>Three commanders, one station. Tick who plays, make the game, then send its link to the others.</p>
    <fieldset class="who"><legend>Who plays?</legend>${R.CREW.map((c, i) => `<label style="--c:${c.color}"><input type="checkbox" data-who="${i}" checked> ${c.name}</label>`).join('')}</fieldset>
    <p class="soft">This cannot change once the game has started.</p>
    ${testing ? '<p class="soft">Test speed: 1 game day = 30 real seconds.</p>' : ''}
    <button id="bNew">New game</button>`);
  $('lobbyBox').onchange = () => $('bNew').disabled = !seats().length;
  $('bNew').onclick = async () => {
    $('bNew').disabled = true;
    $('bNew').textContent = 'Sending…';
    try {
      const code = await createGame(seats());
      const url = link(code);
      show(`<h2>Your game is ready</h2>
        <p>Send this link to the others. Each of you opens it and taps their name.</p>
        <p class="link"><input id="lLink" readonly value="${esc(url)}"><button id="bCopy" class="line">Copy</button></p>
        <a class="button" href="${esc(url)}">Open the game</a>`);
      $('bCopy').onclick = () => {
        $('lLink').select();
        navigator.clipboard?.writeText(url).then(() => $('bCopy').textContent = 'Copied', () => {});
      };
    } catch (e) {
      fail(e);
    }
  };
}

// The first visit of a game on this phone: tap your name once
function seatPage(row) {
  return new Promise(done => {
    show(`<h2>Who are you?</h2>
      <p class="soft">This phone will remember it for this game.</p>
      <div class="seats">${row.seats.map(i => `<button data-seat="${i}" style="--c:${R.CREW[i].color}">${R.CREW[i].name}</button>`).join('')}</div>`);
    $('lobbyBox').onclick = e => {
      const b = e.target.closest('[data-seat]');
      if (b) done(+b.dataset.seat);
    };
  });
}

// Waits until this phone has a game and a seat
export async function lobby() {
  if (!linkCode) return newGamePage(), new Promise(() => {}); // the link page opens the game
  let row;
  try {
    row = await findGame(linkCode);
  } catch (e) {
    fail(e);
    return new Promise(() => {});
  }
  if (!row) {
    show(`<h2>No game with this code</h2><p>Check the link, or make a new game.</p><a class="button" href="${location.pathname}">New game</a>`);
    return new Promise(() => {});
  }
  const seat = savedSeat(row) ?? await seatPage(row);
  $('lobby').hidden = true;
  return {row, seat};
}
