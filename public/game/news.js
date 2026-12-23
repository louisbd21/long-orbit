/* ==================================================================
   NEWS: the "New" tags of THIS phone.
   Two lists of tech ids: techs not yet seen in the Tech sheet,
   and techs whose part card was not yet seen in the garage.
   No page and no storage here, so Node can test it.
   ================================================================== */
import * as R from '../rules.js';

export const news = {tech: [], part: []};

// session.js asks to hear of each change, to write the lists down on the phone
let changed = () => {};
export const whenChanged = f => changed = f;

// The lists as the phone writes them down (session.js), and read back. Missing or broken: no tag
export const dump = () => JSON.stringify(news);
export function load(text) {
  let saved = null;
  try {
    saved = JSON.parse(text);
  } catch (e) {
    // Written by an older page, or by hand: start again with no tag
  }
  news.tech = Array.isArray(saved?.tech) ? saved.tech : [];
  news.part = Array.isArray(saved?.part) ? saved.part : [];
}

// The techs researched now, in the order of TECH
export const researched = () => Object.keys(R.TECH).filter(R.has);

// Called with the techs researched before a change: the new ones get their tags
export function found(before) {
  for (const id of researched()) {
    if (before.includes(id) || news.tech.includes(id)) continue;
    news.tech.push(id);
    if (partCat(id)) news.part.push(id); // Strong frames and Third ship have no part card
    changed();
  }
}

// The garage categories, in the order the garage looks for a new part
const CATS = ['tank', 'engine', 'hull', 'bay'];

// The category of the part card a tech unlocks, or null
export const partCat = id => CATS.find(k => R.MODS[k].list.some(x => x.tech === id)) || null;

// The techs whose new part card waits in the garage
export const waiting = () => news.part.filter(R.has);

// The category the garage opens on while a new part waits, or null
export const firstCat = () => CATS.find(k => waiting().some(id => partCat(id) === k)) || null;

// A tag shows only if the tech is researched now: a late order can rebuild a past without it
export const isNew = (kind, id) => R.has(id) && news[kind].includes(id);

// These tags were shown, and the player moved on: they go
export function seen(kind, ids) {
  if (!ids.some(id => news[kind].includes(id))) return;
  news[kind] = news[kind].filter(id => !ids.includes(id));
  changed();
}

// Drops the tags of techs that are no longer researched
export function prune() {
  const gone = [...news.tech, ...news.part].filter(id => !R.has(id));
  seen('tech', gone);
  seen('part', gone);
}
