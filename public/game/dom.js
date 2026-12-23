/* Small page helpers shared by every panel. */

export const $ = id => document.getElementById(id);

// Rewrites an element only when its HTML really changed.
// Rewriting every frame would make buttons lose their hover and focus.
export function put(el, html) {
  if (el._html === html) return;
  el._html = html;
  el.innerHTML = html;
}

// Text typed by a player must never be read as HTML.
export const esc = text => String(text).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
