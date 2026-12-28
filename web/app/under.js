// What lies under a turning page. The pages are clear, so between the cards of the one that lands one would see everything below it until the very end, above all the name, the figures and the
// cards of a first page, and then that would be gone at once. So a page is hidden exactly as far as the turning one covers it, and comes out the same way, complete, when that one is lifted.
import { $$ } from './base.js';

// The pages' own elements. from, to: the open pages and the next ones; gap: between the spine and a page's edge; whole: all of the page, not only its words (in 3D the rest is drawn by glass.js).
export function under({ from, to, dir, gap = 0, whole = false }) {
  const two = from.children.length === 2, list = [], right = (dir > 0 ? to : from).lastElementChild, left = two && (dir > 0 ? from : to).firstElementChild;
  for (const [page, side] of [[left, 0], [right, 1]]) if (page) for (const el of whole ? [page] : $$('.plate', page)) { const at = page.getBoundingClientRect(), r = el.getBoundingClientRect(); list.push({ el, side, near: side ? r.left - at.left : at.right - r.right }); }
  return {
    // far: how far the turning page reaches over the [left, right] one, from the spine.
    set(far) { for (const { el, side, near } of list) { const cut = far[side] - gap - near; el.style.clipPath = far[side] <= gap ? '' : side ? `inset(-999px -999px -999px ${cut.toFixed(1)}px)` : `inset(-999px ${cut.toFixed(1)}px -999px -999px)`; } },
    end() { for (const { el } of list) el.style.clipPath = ''; },
  };
}
