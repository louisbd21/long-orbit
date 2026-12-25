/* ==================================================================
   LOBBY: what the page shows before a game opens.
   No link: a "New game" button, then the link to send to the others.
   A link: "Who are you?", one card per playing seat, the first time on this phone.
   A captain with no name yet joins by giving one (the order 'name').
   Resolves with the game's row and the seat this phone plays, once the game is open.
   ================================================================== */
import * as R from '../rules.js';
import { $, esc, put } from './dom.js';
import { captainCard, justTaken } from './ui/captain-card.js';
import { testing, linkCode, createGame, findGame, savedSeat, link, openGame, takeSeat, join, catchUp } from './session.js';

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

// Why a name cannot be given, in a few words. '' while the box is empty
const WHY = {
  type: () => '', empty: () => '', long: () => 'Too long', letters: () => 'Letters only',
  named: () => 'This captain already has a name',
  taken: (text, by) => `${esc(R.S.seats.filter(i => i !== by).map(i => R.S.names[i]).find(n => n.toLowerCase() === text.trim().toLowerCase()))} is already taken`
};

// One card per playing seat: the portrait in the seat's colour, the name under it.
// No picture: a circle of the colour with the name's first letter. Before the game is loaded
// (ready false), the starting names and "Loading…"
function cards(row, ready, picked) {
  return row.seats.map(i => {
    const {name, look, note} = captainCard(i, ready); // a taken captain is greyed
    return `<button data-seat="${i}" class="card ${look}${i === picked ? ' picked' : ''}" style="--c:${R.CREW[i].color}">
      <span class="face"><i>${esc(name[0])}</i><img src="game/art/captain-${i + 1}.png" alt="${esc(name)}"></span>
      <b>${esc(name)}</b><small>${note}</small></button>`;
  }).join('');
}

// The first visit of a game on this phone. opening: the game being loaded.
// saved: the seat this phone remembers, if it has no name yet (test games made before names)
function seatPage(row, opening, saved) {
  return new Promise(done => {
    let ready = false, picked = saved, sending = false;
    let asking = null, back = null; // the taken captain of "Are you Zed?", and where the focus was before it
    let before = null; // the focus just before a tap: a click moves it onto the card first
    let lostLine = ''; // "Ivy was just taken. Pick another captain.": stays until the next tap on a card
    show(`<h2>Who are you?</h2>
      <p class="soft">Tap your captain. This phone will remember it for this game. <i>Taken</i> means a friend already plays it.</p>
      <div class="pick">
        <div class="seats" id="lCards"></div>
        <div class="ask" id="lAsk" role="dialog" aria-labelledby="lAskQ" hidden>
          <p id="lAskQ"></p>
          <p class="two"><button id="bMe">It’s me</button><button id="bBack" class="line">Back</button></p>
        </div>
      </div>
      <p class="soft" id="lNote"></p>
      <form id="lName" hidden>
        <label for="lText">Your captain’s name</label>
        <input id="lText" maxlength="${R.CONFIG.nameMax}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go">
        <p class="soft" id="lWhy"></p>
        <button id="bJoin" disabled>Join</button>
        <p class="soft" id="lSaid" aria-live="polite"></p>
      </form>`);
    $('lCards').addEventListener('error', e => e.target.remove(), true); // a missing picture: the letter shows
    const go = i => { clearInterval(timer); done(i); };
    const text = () => $('lText').value;
    // Join is grey until the rules would accept the name. Asked again each second: a friend may take it meanwhile
    function check() {
      if (sending || picked === null) return;
      const problem = R.nameProblem(picked, text());
      $('bJoin').disabled = !!problem;
      $('lWhy').innerHTML = problem ? WHY[problem](text(), picked) : '';
    }
    function draw() {
      // A friend named this captain first: it is not ours, this phone has no captain picked any more.
      // While sending, the name may already be ours: the box and its "Sending…" stay until join() answers
      const lost = ready && !sending && justTaken(picked);
      if (lost) { lostLine = lost; picked = null; $('lText').value = ''; } // the typed name was for that captain: not for the next one
      if (ready && R.S.over) lostLine = ''; // every card says "Look": there is nothing to pick any more. Before ready, S does not exist yet
      put($('lCards'), cards(row, ready, picked));
      $('lName').hidden = !ready || picked === null || !!R.S.over;
      put($('lNote'), esc(lostLine));
      // "Are you Zed?": drawn outside the cards, so their redraw keeps it. A game that ends closes it
      if (asking !== null && R.S.over) asking = null;
      $('lAsk').hidden = asking === null;
      $('lCards').inert = $('lName').inert = asking !== null; // nothing behind it can be tapped, focused or sent
      if (asking !== null) {
        $('lAsk').style.setProperty('--c', R.CREW[asking].color);
        put($('lAskQ'), `Are you ${esc(R.S.names[asking])}?`);
      }
      check();
    }
    // A taken captain: ask first, so a wrong tap cannot play a friend's captain
    function ask(i, focus) {
      back = focus;
      document.activeElement?.blur(); // the phone keyboard closes, it never covers the question
      asking = i;
      draw();
      $('bBack').focus(); // a keyboard lands in the box. On Back, not It's me: a stray Enter changes nothing
    }
    $('bMe').onclick = () => go(asking); // nothing is sent: this phone only remembers the seat
    $('bBack').onclick = () => {
      asking = null;
      draw();
      // The focus goes back where it was. A card may have been redrawn meanwhile: the same captain's new card
      const card = back?.dataset?.seat && $('lCards').querySelector(`[data-seat="${back.dataset.seat}"]`);
      (back?.isConnected ? back : card)?.focus();
    };
    $('lCards').onpointerdown = () => before = document.activeElement;
    $('lCards').onclick = e => {
      const focus = e.detail ? before : document.activeElement; // detail 0: a keyboard Enter, with no pointerdown
      const b = e.target.closest('[data-seat]');
      if (!b || !ready || sending || asking !== null) return; // while loading, only a phone that remembers its seat goes in
      const i = +b.dataset.seat;
      lostLine = '';
      if (R.S.over) return go(i); // a finished game: anyone can look
      if (R.S.named[i]) return ask(i, focus);
      picked = i;
      $('lSaid').textContent = '';
      draw();
      $('lText').focus();
    };
    $('lText').oninput = () => { $('lSaid').textContent = ''; check(); }; // the last answer stays until the next key
    $('lName').onsubmit = async e => { // Join, or Enter on the phone keyboard
      e.preventDefault();
      if (sending || asking !== null || picked === null || R.nameProblem(picked, text())) return;
      sending = true;
      $('bJoin').disabled = $('lText').disabled = true;
      $('bJoin').textContent = 'Sending…';
      const i = picked, accepted = await join(i, text());
      sending = false;
      $('bJoin').textContent = 'Join';
      $('lText').disabled = false;
      if (accepted) return go(i);
      draw(); // a friend was faster: the cards and the reason come from the state as it is now
      // Its own line: check() rewrites the reason every second, this answer must stay
      if (accepted === null) $('lSaid').textContent = 'No connection, try again.';
      else if (!R.nameProblem(i, text())) $('lSaid').textContent = 'Refused, try again.';
    };
    const timer = setInterval(() => { if (ready) { catchUp(); draw(); } }, 1000);
    draw();
    opening.then(() => { ready = true; draw(); if (picked !== null) $('lText').focus(); },
      e => { clearInterval(timer); fail(e); });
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
  const saved = savedSeat(row);
  const opening = openGame(row);
  if (saved !== null) { // this phone knows its seat: straight in if it has a name, or the game is over
    try {
      await opening;
    } catch (e) {
      fail(e);
      return new Promise(() => {});
    }
    if (R.S.named[saved] || R.S.over) return enter(row, saved);
  }
  return enter(row, await seatPage(row, opening, saved));
}

function enter(row, seat) {
  takeSeat(seat);
  $('lobby').hidden = true;
  return {row, seat};
}
