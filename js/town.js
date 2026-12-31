// People on the sidewalks and cars on the roads.
import { P, G, clamp, dist, turn, heading, angle, rand, pick, place, loudness } from './state.js';
import { LAYOUT, PITCH, keepers as keeperSpots } from './world.js';
import { makePerson, makeCar } from './actors.js';
import { pop } from './fx.js';
import { sfx } from './audio.js';
import { heal } from './player.js';
import { dogs } from './critters.js';

export const people = [], cars = [];
// A spot on the square path around a block. s goes from 0 to 4, one for each side.
export function around(cx, cz, half, s, out = {}) {
  s = (s % 4 + 4) % 4; const side = Math.floor(s), f = (s - side) * 2 - 1;
  out.x = cx + [f, 1, -f, -1][side] * half; out.z = cz + [1, -f, -1, f][side] * half; out.yaw = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side]; return out;
}
const middle = i => (i - 2) * PITCH;

export function buildTown(scene) {
  for (let i = 0; i < 28; i++) {   // the first few start near you
    const near = i < 4, m = makePerson(i), a = Math.floor(rand(0, 5)), b = Math.floor(rand(0, 5)); scene.add(m.root);
    people.push({ ...m, i, cx: near ? 0 : middle(a), cz: near ? 0 : middle(b), s: near ? [.2, .85, 1.7, 3.2][i] : rand(0, 4), way: i % 2 ? 1 : -1, pace: rand(1.3, 2.2), x: 0, y: .08, z: 0, yaw: 0, step: rand(0, 6), stop: 0, run: 0, wait: 0, mood: '' });
  }
  keeperSpots.forEach((k, i) => { const m = makePerson(i * 3 + 1, true); scene.add(m.root); people.push({ ...m, ...k, i, y: .08, keeper: true, home: k.yaw, step: 0, stop: 0, run: 0, wait: 0, mood: '' }); });
  const blocks = []; LAYOUT.forEach((r, j) => r.forEach((_, i) => blocks.push([i, j]))); blocks.sort(() => Math.random() - .5);
  for (let i = 0; i < 14; i++) {
    const m = makeCar(i), [a, b] = blocks[i]; scene.add(m.root);
    const c = { ...m, cx: middle(a), cz: middle(b), s: rand(0, 4), v: 0, max: rand(5, 8), x: 0, y: 0, z: 0, yaw: 0, px: 0, pz: 0, turned: 0, wait: 0, van: i % 4 === 3 };
    c.boxes = [{ top: 1.06, car: c }, { top: m.top, car: c }]; cars.push(c);
  }
  updateCars(0); for (const c of cars) { c.px = c.x; c.pz = c.z; c.turned = 0; }
}

/* ---------- people ---------- */
const HELLO = ['Aww, a cat!', 'Hello, kitty!', 'So fluffy!', 'What a cutie!', 'Here, kitty!'], PET = ['Good kitty! ♥', 'Who is a good cat? ♥', 'You are so soft! ♥'];
export function meowAtPeople() {
  let n = 0;
  for (const h of people) {
    if (h.wait > 0 || dist(h, P) > 7 || Math.abs(P.y - h.y) > 5) continue;
    n++; h.wait = 9; h.stop = 3.4; const luck = Math.random(); h.mood = h.keeper ? 'wave' : luck < .5 ? 'pet' : luck < .8 ? 'wave' : 'scare';
    if (h.mood === 'pet') { pop(pick(PET), h, 2.8, 2.4); P.happy = 2; heal(1); setTimeout(sfx.purr, 500); } else if (h.mood === 'wave') pop(pick(HELLO), h, 2.8, 2.3); else { pop('Eek! A cat!', h, 2.8, 2); h.stop = .5; h.run = 3; }
  }
  return n;
}
// Someone nearby shouts about what you just did.
export function complain(text, spot, only = () => true) { let best = null; for (const h of people) if (only(h) && dist(h, spot) < 13 && (!best || dist(h, spot) < dist(best, spot))) best = h; if (!best) return; best.stop = 2.6; best.mood = 'cross'; best.wait = Math.max(best.wait, 2.6); pop(text, best, 2.8, 2.2); }

const t = {};
export function updatePeople(dt) {
  for (const h of people) {
    h.wait -= dt; h.stop -= dt; h.run = Math.max(0, h.run - dt); const walking = h.stop <= 0 && !h.keeper, v = h.run > 0 ? 5.5 : h.pace;
    if (h.keeper) h.yaw = turn(h.yaw, h.stop > 0 ? heading(h, P) : h.home, dt * 6);
    else { if (walking) h.s += h.way * v * dt / 29; around(h.cx, h.cz, 14.5, h.s, t); h.x = t.x; h.z = t.z; h.yaw = turn(h.yaw, walking ? h.way > 0 ? t.yaw : t.yaw + Math.PI : heading(h, P), dt * 6); }
    if (!place(h)) continue;
    h.step += dt * v * 3.1; const swing = walking ? Math.sin(h.step) * (h.run > 0 ? .9 : .55) : 0, wiggle = Math.sin(G.time * 11); let left = -swing, right = swing, bend = walking ? .03 : 0;
    if (h.run > 0) left = right = -2.8 + wiggle * .15; else if (h.stop > 0) { if (h.mood === 'wave') right = -2.7 + wiggle * .3; if (h.mood === 'pet') { bend = .55; right = -1.3 + wiggle * .12; left = -.4; } if (h.mood === 'cross') { left = right = -2.5 + wiggle * .35; } }
    const k = Math.min(1, dt * 12), to = (o, a) => { o.rotation.x += (a - o.rotation.x) * k; };
    to(h.legs[0], swing); to(h.legs[1], -swing); to(h.arms[0], left); to(h.arms[1], right); to(h.torso, bend);
  }
}

/* ---------- cars ---------- */
const near = [];
export function carBoxes(o) { near.length = 0; for (const c of cars) if (dist(c, o) < 7) near.push(c.boxes[0], c.boxes[1]); return near; }
function fit(b, x, z, w, d, yaw) { const s = Math.abs(Math.sin(yaw)), c = Math.abs(Math.cos(yaw)), a = w * c + d * s, e = w * s + d * c; b.x0 = x - a; b.x1 = x + a; b.z0 = z - e; b.z1 = z + e; }
const a = {}, b = {};
export function updateCars(dt) {
  for (const c of cars) {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); c.wait -= dt;
    // Always stop for animals
    const blocked = o => { const rx = o.x - c.x, rz = o.z - c.z, ahead = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx); return o.y < 1 && ahead > 0 && ahead < 8.5 && side < 1.9; };
    const cat = blocked(P), stop = cat || dogs.some(blocked);
    if (cat && c.wait <= 0 && dist(c, P) < 7) { c.wait = 4; sfx.honk(loudness(c)); pop('Beep beep!', c, 2.8); }
    const corner = Math.min((c.s % 1 + 1) % 1, 1 - (c.s % 1 + 1) % 1), want = stop ? 0 : corner < .1 ? 3.2 : c.max; c.v += clamp(want - c.v, -24 * dt, 5 * dt); c.s -= c.v * dt / 39;
    // Steering by two points on the path makes the corners smooth
    around(c.cx, c.cz, 19.5, c.s + .06, a); around(c.cx, c.cz, 19.5, c.s - .06, b); const yaw = heading(a, b);
    c.px = c.x; c.pz = c.z; c.turned = angle(yaw - c.yaw); c.x = (a.x + b.x) / 2; c.z = (a.z + b.z) / 2; c.yaw = yaw;
    const back = c.van ? -.45 : -.25; fit(c.boxes[0], c.x, c.z, 1.03, 2.2, yaw); fit(c.boxes[1], c.x + Math.sin(yaw) * back, c.z + Math.cos(yaw) * back, .95, c.van ? 1.65 : 1.12, yaw); place(c);
  }
}
