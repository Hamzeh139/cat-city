// Shared state: your cat, your saved progress, and a few maths helpers.
export const TAU = Math.PI * 2;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = list => list[Math.floor(Math.random() * list.length)];
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const heading = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
// How far to move towards a target this frame, the same at any frame rate.
export const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
// Wraps an angle into -PI..PI, so turns always take the short way round.
export const angle = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
export const turn = (from, to, k) => from + angle(to - from) * Math.min(1, k);

/* ---------- saved progress (kept only on this device) ---------- */
const KEY = 'cat-city-save-2';
const empty = () => ({
  coat: 'ginger', hat: 'none', sound: true, music: true, quest: 0,
  fish: 0, birds: 0, mice: 0, pots: 0, meows: 0, rides: 0, naps: 0,
  trees: [], yarn: [], won: [],
  coins: 0, stars: [], owned: [], visited: [], trail: 'none', present: '', rewards: false, steals: 0, bounces: 0, kicks: 0
});
export const S = empty();
try {
  const old = JSON.parse(localStorage.getItem(KEY)) || {};
  for (const k in S) if (typeof old[k] === typeof S[k] && Array.isArray(old[k]) === Array.isArray(S[k])) S[k] = old[k];
} catch { /* private browsing, or nothing saved yet */ }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage is off */ } }
export function startOver() { Object.assign(S, empty(), { coat: S.coat, sound: S.sound, music: S.music }); save(); }

/* ---------- your cat ---------- */
export const HOME = { x: 0, y: .1, z: 14, yaw: Math.PI };
export const MAX_HP = 5;
export const P = {
  ...HOME, vx: 0, vy: 0, vz: 0, speed: 0, hp: MAX_HP,
  mode: 'ground',            // ground, air or climb
  on: null, tree: null,      // what the cat stands on or climbs
  air: 0, lift: 0, lean: 0,  // time off the ground, stair smoothing, leaning into turns
  swipe: 0, lunge: 0, hit: false, meow: 0, eat: 0, happy: 0, hurt: 0, zoom: 0, zoomWait: 0, noClimb: 0,
  calm: 9, idle: 0, ride: 0, box: null, cat: null
};

/* ---------- the game ---------- */
// reach: how far away characters are still drawn
export const G = { scene: null, time: 0, night: 0, playing: false, reach: 95 };
// quests.js fills these in, so any file can report progress without importing it.
export const hooks = { progress() { }, home() { } };
export function score(key, n = 1) { S[key] += n; hooks.progress(); }

// Puts a character's model where it is, and hides it when far away. Returns true if it is showing.
export function place(o, y = o.y, range = G.reach) {
  const seen = Math.hypot(o.x - P.x, o.z - P.z) < range;
  o.root.visible = seen;
  if (seen) { o.root.position.set(o.x, y, o.z); o.root.rotation.y = o.yaw; }
  return seen;
}
// How loud something sounds from where the cat is.
export const loudness = o => clamp(1.1 - Math.hypot(o.x - P.x, o.z - P.z) / 32, 0, 1);
