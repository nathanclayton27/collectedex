// The browser inside another app: a link in Instagram or TikTok opens in the app itself. Google doesn't let anyone sign in there (it shows "disallowed_useragent"), most have no camera, none can print, and what's saved stays in the app.
import { style } from './get.js';
import { have } from './pages.js';

// The app's name, "this app" for one that doesn't say, or null for a real browser. Safari's home screen apps look like an unknown app on an iPhone, and signing in works there, so an iPhone's are only told by name.
const APPS = [[/Instagram/, 'Instagram'], [/Barcelona/, 'Threads'], [/Messenger|MessengerLite|Orca-Android/i, 'Messenger'], [/FBAN|FBAV|FB_IAB/, 'Facebook'], [/musical_ly|trill_|TikTok|BytedanceWebview|AppName\/ultralite/i, 'TikTok'], [/Snapchat/, 'Snapchat'], [/Pinterest\/|\[Pinterest/, 'Pinterest'], [/LinkedInApp/, 'LinkedIn'], [/Twitter for|TwitterAndroid/, 'X'], [/MicroMessenger/, 'WeChat'], [/ Line\//, 'LINE'], [/Discord\//, 'Discord'], [/Reddit\//, 'Reddit'], [/; wv\)/, 'this app']];
export const within = (ua = navigator.userAgent) => APPS.find(([is]) => is.test(ua))?.[1] ?? null;

let box, css;
// Done when it's closed. anyway: what to do if they try in spite of it. Only for an app that isn't known: it may be a browser after all.
export async function outside(name, anyway, print = false) {
  await (css ??= style(new URL('./inside.css', import.meta.url)).catch(e => { css = null; console.warn(e); })); const from = document.querySelector('button:disabled:is(.google,[data-in])') ?? document.activeElement; // the button that was pressed
 
  if (!box) { box = document.createElement('dialog'); box.id = 'inside'; box.setAttribute('aria-labelledby', 'inside-name'); document.body.append(box); }
  box.innerHTML = `<h2 id="inside-name">Open this page in your browser</h2><p>${print ? `Printing doesn’t work in ${name}.` : `Google doesn’t let anyone sign in inside ${name}.`} Look for “Open in browser” in the menu at the top, or copy the link.</p>${have.any() ? `<p>The cards you marked here stay in ${name}.</p>` : ''}<div><button type="button" class="copy">Copy link</button>${name === 'this app' ? '<button type="button" class="try">Try anyway</button>' : ''}<button type="button" class="shut">Close</button></div>`;
  const $ = q => box.querySelector(q), copy = $('.copy');
  copy.onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(location.href); ok = true; } catch { const t = Object.assign(document.createElement('textarea'), { value: location.href, readOnly: true }); t.style.cssText = 'position:fixed;opacity:0'; box.append(t); t.select(); try { ok = document.execCommand('copy'); } catch {} t.remove(); } copy.textContent = ok ? 'Copied' : 'That didn’t work'; copy.classList.toggle('ok', ok); };
  $('.shut').onclick = () => box.close(); if ($('.try')) $('.try').onclick = () => { box.close(); anyway(); }; box.onclick = e => { if (e.target === box) box.close(); }; if (!box.open) box.showModal(); copy.focus({ preventScroll: true });
  await new Promise(ok => { box.onclose = ok; }); setTimeout(() => { if (from?.isConnected) from.focus({ preventScroll: true }); }, 60);
}

// Before anything is printed. → false when they stay here, because nothing comes out of a printer in this browser.
export async function printable(anyway) {
  const name = within() ?? (typeof globalThis.print === 'function' ? null : 'this browser'); if (!name) return true;
  await outside(name, anyway, true); return false;
}
