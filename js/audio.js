// Every sound and the music are made on the spot, so there are no audio files to download.
import { S, G, rand, pick } from './state.js';

let ac, out, music, hiss;
// iPads only allow sound after a touch, so this runs on every tap until sound is on.
export function unlock() {
  if (!ac) {
    const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
    ac = new Audio();
    const soft = ac.createDynamicsCompressor(); soft.threshold.value = -14; soft.connect(ac.destination);
    out = ac.createGain(); out.gain.value = 1.25; out.connect(soft); music = ac.createGain(); music.gain.value = .75; music.connect(soft);
    hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => { });
}
export function quiet() { if (ac && ac.state === 'running') ac.suspend().catch(() => { }); }
const ready = v => ac && S.sound && ac.state === 'running' && v > .02;

function shape(volume, length, attack, t, to = out) { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(volume, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + length); g.connect(to); return g; }
function tone(type, from, to, length, volume, wait = 0) {
  if (!ready(volume)) return; const t = ac.currentTime + wait, o = ac.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length); o.connect(shape(volume, length, .008, t)); o.start(t); o.stop(t + length + .02);
}
function noise(from, to, length, volume, wait = 0, q = 1) {
  if (!ready(volume)) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = hiss; f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length); s.connect(f); f.connect(shape(volume, length, .006, t)); s.start(t, Math.random() * .4, length + .02);
}

export const sfx = {
  meow(voice = 1, v = .9) {
    if (!ready(v)) return;
    const t = ac.currentTime, long = rand(.45, .8), p = voice * rand(.93, 1.08), o = ac.createOscillator(), o2 = ac.createOscillator(), mouth = ac.createBiquadFilter(), nose = ac.createBiquadFilter(), g = shape(v, long, .06, t), wobble = ac.createOscillator(), depth = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'triangle';
    for (const x of [o, o2]) { x.frequency.setValueAtTime(440 * p, t); x.frequency.linearRampToValueAtTime(720 * p, t + long * .32); x.frequency.linearRampToValueAtTime(620 * p, t + long * .6); x.frequency.linearRampToValueAtTime(370 * p, t + long); }
    // Opening and closing the mouth is what turns a buzz into "mee-ow"
    mouth.type = 'bandpass'; mouth.Q.value = 2.4; mouth.frequency.setValueAtTime(800, t); mouth.frequency.linearRampToValueAtTime(2300, t + long * .3); mouth.frequency.linearRampToValueAtTime(1300, t + long * .65); mouth.frequency.linearRampToValueAtTime(650, t + long);
    nose.type = 'lowpass'; nose.frequency.value = 3600; wobble.frequency.value = 6.5; depth.gain.value = 10; wobble.connect(depth); depth.connect(o.frequency);
    o.connect(mouth); o2.connect(mouth); mouth.connect(nose); nose.connect(g); for (const x of [o, o2, wobble]) { x.start(t); x.stop(t + long + .02); }
  },
  // A real purr is a low flutter. This one rides on a higher rumble, so small speakers can play it too.
  purr(v = .9) {
    if (!ready(v)) return; const t = ac.currentTime, breath = shape(v, 1.7, .5, t), flutter = ac.createGain(), beat = ac.createOscillator(), depth = ac.createGain(), rumble = ac.createBufferSource(), throat = ac.createBiquadFilter(), hum = ac.createOscillator(), humming = ac.createGain();
    beat.type = 'sawtooth'; beat.frequency.value = 25; depth.gain.value = .5; flutter.gain.value = .5; beat.connect(depth); depth.connect(flutter.gain); rumble.buffer = hiss; rumble.loop = true; throat.type = 'bandpass'; throat.frequency.value = 300; throat.Q.value = 1.1; hum.type = 'triangle'; hum.frequency.value = 125; humming.gain.value = .25;
    rumble.connect(throat); throat.connect(flutter); hum.connect(humming); humming.connect(flutter); flutter.connect(breath); for (const x of [beat, rumble, hum]) { x.start(t); x.stop(t + 1.75); }
  },
  jump() { tone('sine', 280, 540, .15, .14); }, land() { noise(320, 120, .1, .3); }, swipe() { noise(1200, 3600, .15, .26); }, boing() { tone('sine', 150, 620, .3, .34); tone('triangle', 300, 900, .22, .12, .03); },
  hit() { noise(900, 220, .15, .5); tone('square', 240, 90, .13, .1); }, hiss(v = 1) { noise(4200, 6200, .55, .32 * v, 0, .6); }, zoom() { noise(500, 3000, .45, .3); tone('sawtooth', 180, 720, .4, .07); },
  splash(v = 1) { noise(1700, 480, .4, .42 * v, 0, .7); }, crunch() { for (let i = 0; i < 4; i++) noise(1500, 500, .09, .42, i * .19); }, flap(v = 1) { for (let i = 0; i < 5; i++) noise(700, 1200, .06, .2 * v, i * .065); },
  squeak(v = 1) { tone('sine', 1900, 2700, .07, .14 * v); tone('sine', 2100, 2900, .08, .14 * v, .1); }, bark(v = 1) { for (const w of [0, .2]) { tone('sawtooth', 340, 150, .13, .28 * v, w); noise(900, 400, .1, .25 * v, w); } },
  honk(v = 1) { for (const f of [392, 494]) { tone('square', f, f * .99, .14, .09 * v); tone('square', f, f * .99, .24, .09 * v, .2); } }, crash() { noise(2600, 1200, .22, .5); for (let i = 0; i < 5; i++) tone('triangle', rand(1400, 3200), rand(900, 1500), .1, .1, i * .035); },
  kick() { tone('sine', 190, 70, .14, .42); }, coin() { tone('sine', 880, 880, .1, .2); tone('sine', 1320, 1320, .28, .2, .09); },
  win() { [523, 659, 784, 1047].forEach((f, i) => { tone('triangle', f, f, .34, .26, i * .12); tone('sine', f * 2, f * 2, .3, .07, i * .12); }); }, lose() { [440, 370, 294].forEach((f, i) => tone('triangle', f, f, .3, .22, i * .17)); }, boom(v = 1) { noise(260, 60, .7, .5 * v, 0, .5); noise(5200, 2600, .8, .12 * v, .15); },
  chirp(v = 1) { const f = rand(2300, 3300); for (let i = 0; i < 3; i++) tone('sine', f, f * rand(1.1, 1.3), .07, .045 * v, i * .11); }, cricket() { for (let i = 0; i < 5; i++) tone('sine', 4300, 4350, .035, .03, i * .055); }
};

/* ---------- music: a sneaky little walking bass ---------- */
const NOTES = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25], ROOTS = [110, 110, 146.83, 110, 110, 146.83, 164.81, 110], WALK = [[1, 1.189, 1.335, 1.498], [1, 1.498, 1.782, 2], [2, 1.782, 1.498, 1.189], [1, 1.335, 1.498, 1.782]], BEAT = 60 / 100;
let at = 0, beat = 0, line = WALK[0], note = 4, chirp = 3;
function pluck(type, f, length, volume, t) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(shape(volume, length, .006, t, music)); o.start(t); o.stop(t + length + .02); }
function snap(t) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = hiss; f.type = 'highpass'; f.frequency.value = 2400; s.connect(f); f.connect(shape(.09, .055, .002, t, music)); s.start(t, .1, .07); }
export function updateMusic(dt) {
  if (!ac || ac.state !== 'running') return;
  chirp -= dt; if (chirp < 0) { chirp = G.night > .7 ? rand(1.2, 2.6) : rand(3, 8); G.night > .7 ? sfx.cricket() : sfx.chirp(rand(.5, 1)); }
  if (!S.music) { at = 0; return; }
  if (at < ac.currentTime - .5) at = ac.currentTime + .1;
  while (at < ac.currentTime + .3) {
    const bar = Math.floor(beat / 4), step = beat % 4; if (step === 0) line = pick(WALK);
    const bass = ROOTS[bar % 8] * line[step]; pluck('triangle', bass, .3, .3, at); pluck('sine', bass * 2, .24, .12, at); if (step % 2) snap(at);
    if (bar % 4 !== 3 || step < 2) for (const swing of [0, .64]) if (Math.random() < .34) { note = Math.max(0, Math.min(8, note + pick([-2, -1, -1, 1, 1, 2]))); const f = NOTES[note] * 2; pluck('sine', f, .5, .1, at + swing * BEAT); pluck('sine', f * 3, .16, .018, at + swing * BEAT); }
    beat++; at += BEAT;
  }
}
