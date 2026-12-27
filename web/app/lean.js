// Tilting a phone moves the light over the opened card, like a real one in the hand. Only while a card is open, and only on https. iPhones would ask the visitor first, so there it stays as it was: without that question no movement is ever reported.
// To take it out: this file and the three places in engine.js that name lean.
import { clamp, rest } from './base.js';

export const lean = { x: .5, y: .4, at: -1e9, live: () => performance.now() - lean.at < 1500 };
const turn = (a, b) => ((a - b + 540) % 360) - 180; // the shorter way between two angles
let from = null, last = null, on = false;
// How it's held when the card opens is the middle, and the middle slowly follows.
export function leaning(angle, beta, gamma, now = performance.now()) {
  if (beta === null || gamma === null || beta === undefined) return;
  const [a, b] = angle === 90 ? [beta, -gamma] : angle === 270 ? [-beta, gamma] : angle === 180 ? [-gamma, -beta] : [gamma, beta];
  // Standing upright the angles can jump: start again from there.
  if (!from || Math.abs(turn(a, last[0])) > 40 || Math.abs(turn(b, last[1])) > 40) { from = [a, b]; last = [a, b]; return; }
  const da = turn(a, from[0]), db = turn(b, from[1]); from[0] += da * .002; from[1] += db * .002;
  if (Math.abs(turn(a, last[0])) + Math.abs(turn(b, last[1])) > .35) { last = [a, b]; lean.at = now; rest.wake?.(); }
  lean.x = clamp(.5 + da / 44); lean.y = clamp(.4 + db / 56);
}
const heard = e => leaning(screen.orientation?.angle ?? 0, e.beta, e.gamma);
export function listen(yes) {
  if (yes === on || yes && (typeof DeviceOrientationEvent === 'undefined' || !matchMedia('(pointer:coarse)').matches)) return; // a tablet can get a keyboard while a card is open
  on = yes; from = null; lean.at = -1e9; if (on) addEventListener('deviceorientation', heard); else removeEventListener('deviceorientation', heard);
}
