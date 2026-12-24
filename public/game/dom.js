/* Small page helpers shared by every panel. */

export const $ = id => document.getElementById(id);

// Rewrites an element only when its HTML really changed.
// Rewriting every frame would make buttons lose their hover and focus.
// Says whether it rewrote.
export function put(el, html) {
  if (el._html === html) return false;
  el._html = html;
  el.innerHTML = html;
  return true;
}

// The "New" tags inside box that are fully on screen: a card scrolled away was not seen
export function tagsInView(box) {
  const b = box.getBoundingClientRect();
  return [...box.querySelectorAll('.newtag')].filter(t => {
    const r = t.getBoundingClientRect();
    return r.width > 0 && r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom
      && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight;
  });
}

// Text typed by a player must never be read as HTML.
export const esc = text => String(text).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
