// Signing in with Google. Google sends people back to this site itself, so its page names the site's own address and not the database's.
// They come back with a signed note that says who they are (an ID token). It only works together with a secret number this browser made before it left, so nobody else can use it, and no link can sign anyone in as someone else.
import { outside, within } from './inside.js';

const GOOGLE = 'https://accounts.google.com/o/oauth2/v2/auth', KEY = 'binder-google';
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join(''), random = () => hex(crypto.getRandomValues(new Uint8Array(32)));

// google: the number of the site's client there. home: the site's address, the only one Google sends people back to (with "collection" behind it).
// → false when they stay here, because the browser is one that Google refuses (inside.js).
export async function toGoogle({ google, home }, sure = false) {
  const app = !sure && within(); if (app) { await outside(app, () => toGoogle({ google, home }, true)); return false; }
  if (new URL(home).origin !== location.origin) return location.assign(home + 'collection'); // a copy of the site somewhere else
  const nonce = random(), state = random(), proof = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)));
  sessionStorage.setItem(KEY, JSON.stringify({ nonce, state }));
  // Only who it is and the email address: no name, no picture. And always which account, since several people can use one browser.
  location.assign(`${GOOGLE}?${new URLSearchParams({ client_id: google, redirect_uri: home + 'collection', response_type: 'id_token', scope: 'openid email', nonce: proof, state, prompt: 'select_account' })}`);
}

export const isBack = () => /[#&](id_token|error)=/.test(location.hash);

// What someone came back with: { token, nonce }, or { problem }: cancelled or failed. Works once, and leaves nothing in the address.
export function fromGoogle() {
  if (!/[#&](id_token|error)=/.test(location.hash)) return;
  const said = new URLSearchParams(location.hash.slice(1)); let sent;
  history.replaceState(history.state, '', location.pathname + location.search);
  try { sent = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch {}
  if (!sent || said.get('state') !== sent.state) return { problem: 'failed' }; // not what this browser asked for
  if (said.get('id_token')) return { token: said.get('id_token'), nonce: sent.nonce };
  return { problem: said.get('error') === 'access_denied' ? 'cancelled' : 'failed' };
}
