// Who's signed in, for the circle with their letter: in the bar, on the front page and on Profile (.me-o, .me-s in places.css). It's read from what the account has left in this browser, so nothing is loaded and nobody is asked.
// It also stands in the head of every page that has the bar (build.js), so the circle is there with the first paint. That's why it uses nothing from outside. key: where the browser keeps it (SESSION in pages.js). user: who it is, where that's known already.
export function me(key, user) {
  const html = document.documentElement; try { user ??= JSON.parse(localStorage.getItem(key)).user; } catch {}
  if (!user) { delete html.dataset.me; html.style.removeProperty('--me'); return null; }
  const said = user.user_metadata ?? {}, first = String(said.given_name ?? said.full_name ?? said.name ?? '').trim().split(/\s+/)[0], letter = (/[\p{L}\p{N}]/u.exec(first || user.email || '')?.[0] ?? '').toUpperCase();
  html.dataset.me = first; html.style.setProperty('--me', `"${letter}"`); return { first, letter };
}
