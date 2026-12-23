/* ==================================================================
   NET: the only file that talks to the database (Supabase).
   It never touches S and never draws. session.js calls it.
   Tables and rights: database/games.sql
   ================================================================== */

// Both values are public: every visitor can read them.
// NEVER paste the key that starts with "sb_secret_": it ignores all the rules in games.sql.
const URL = 'https://yukywbdhniasckhgczjh.supabase.co';
const KEY = 'sb_publishable_y4SXgwdJyBfdaGLdyNIrHw_3mUsxL6_';
const PAGE = 1000; // Supabase gives at most 1000 rows at a time

let db = null;

// The client is made only when needed, so Node can import this file for the tests
function client() {
  if (db) return db;
  if (!globalThis.supabase) throw new Error('The Supabase library did not load.');
  db = globalThis.supabase.createClient(URL, KEY);
  return db;
}

// A row of the table "orders" becomes an order for replay().
// The details come from a phone: they go FIRST, so they can never say who or when.
export const toOrder = row => ({...row.details, id: row.id, tick: row.tick, by: row.by, type: row.type});

// The database clock, in ms, and how far this device's clock is from it
export async function clockOffset() {
  const before = Date.now();
  const { data, error } = await client().rpc('clock_ms');
  if (error) throw error;
  const after = Date.now();
  return Number(data) - (before + after) / 2; // the answer was written about halfway through the trip
}

// A short code, hard to guess: 5 characters out of 31 (no 0, o, 1, i, l), about 29 million codes
function newCode() {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint32Array(5)), n => letters[n % letters.length]).join('');
}

export async function createGame({seed, seats, tasks, step_ms}) {
  for (let tries = 0; tries < 5; tries++) {
    const { data, error } = await client().from('games').insert({code: newCode(), seed, seats, tasks, step_ms}).select().single();
    if (!error) return data;
    if (error.code !== '23505') throw error; // 23505: this code is taken, try another one
  }
  throw new Error('Could not find a free game code.');
}

// The game of a code, or null if there is none
export async function loadGame(code) {
  const { data, error } = await client().from('games').select('*').eq('code', code).maybeSingle();
  if (error) throw error;
  return data;
}

// Every order of a game, as orders for replay()
export async function loadOrders(code) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await client().from('orders').select('id, by, type, details, tick, created_at')
      .eq('game', code).order('id').range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) return rows.map(row => ({...toOrder(row), at: row.created_at}));
  }
}

// Sends an order. Returns it as the database stored it, with its id and its step
export async function sendOrder(code, by, type, details) {
  const { data, error } = await client().from('orders').insert({game: code, by, type, details})
    .select('id, by, type, details, tick, created_at').single();
  if (error) throw error;
  return {...toOrder(data), at: data.created_at};
}

// Calls onOrder for each new order of this game, and onLive(true or false) when the connection changes
export function watchOrders(code, onOrder, onLive) {
  client().channel('orders-' + code)
    .on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'orders', filter: 'game=eq.' + code},
      payload => onOrder({...toOrder(payload.new), at: payload.new.created_at}))
    .subscribe(status => onLive(status === 'SUBSCRIBED'));
}
