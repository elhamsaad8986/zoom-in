// Soft synthesized sounds (off by default) + light haptics.
import { settings } from './store.js';
let ctx;
function tone(freq, dur = .08, type = 'sine', vol = .06, slide = 0, delay = 0) {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  const t0 = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + .02);
}
const S = {
  tap: () => tone(660, .05, 'sine', .04),
  pop: () => tone(520, .09, 'triangle', .05, 1.6),
  swoosh: () => tone(300, .18, 'sine', .03, 2.2),
  zoom: () => { tone(260, .35, 'sine', .04, 3); tone(520, .3, 'triangle', .02, 2, .05); },
  right: () => { tone(660, .1, 'triangle', .06); tone(880, .14, 'triangle', .06, 1, .09); },
  wrong: () => tone(220, .2, 'sine', .05, .7),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, 'triangle', .05, 1, i * .1)),
};
export function sfx(name) { if (!settings.sound) return; try { S[name] && S[name](); } catch (e) { /* audio not available */ } }
export function buzz(ms = 12) { if (settings.vibrate && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } }
