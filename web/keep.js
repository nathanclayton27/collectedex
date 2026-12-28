// Safari, on iPhones, iPads and Macs, deletes what a website has saved once it's been used for seven days without opening the site (https://webkit.org/tracking-prevention/). Someone with cards here and no account is told so, with both ways out right there.
const AWAY = 30; // days it stays away once it's closed
export const forgets = ({ userAgent: ua, standalone }) => /Safari/.test(ua) && /iPhone|iPad|Macintosh/.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\//.test(ua) && standalone !== true; // added to the home screen the site isn't part of Safari anymore
export const due = (told, now) => !(Number.isInteger(told) && now - told >= 0 && now - told < AWAY);

// box: the empty section. account: whether there are any on this site. draw(cards, user) shows or hides it.
export function keep(box, { read, write, account, signIn, save }) {
  const today = Math.floor(Date.now() / 864e5), here = forgets(navigator); let closed = !due(read('told'), today);
  const close = () => { closed = true; write('told', today); box.hidden = true; };
  return function draw(cards, user) {
    const on = here && !closed && cards > 0 && !user; if (on && !box.firstChild) {
      box.innerHTML = `<button type="button" class="x" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button><div><h2>Keep your cards safe</h2><p>They’re only in Safari on this device, and Safari deletes them once you’ve used it for seven days without opening this site.</p><p class="under">${account ? '<button type="button" class="big" data-keep="in">Sign in with Google</button>' : ''}<button type="button" class="big${account ? ' plain' : ''}" data-keep="save">Save a copy</button></p></div>`;
      box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.keep === 'in') signIn(); else { if (b.dataset.keep === 'save') save(); close(); } });
    }
    box.hidden = !on;
  };
}
