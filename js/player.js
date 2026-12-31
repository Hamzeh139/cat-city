// Your cat: running, jumping, climbing, pouncing, meowing and napping.
import * as THREE from './vendor/three.module.min.js';
import { P, S, G, HOME, MAX_HP, hooks, score, clamp, dist, ease, turn, angle, heading, pick } from './state.js';
import { floorAt, pushOut, trees, napSpots } from './world.js';
import { COATS, HATS, makeCat, poseCat, wear } from './actors.js';
import { TRAILS, owns } from './rewards.js';
import { look, steer } from './controls.js';
import { pop, puff, banner } from './fx.js';
import { sfx } from './audio.js';
import { carBoxes, meowAtPeople } from './town.js';
import { birds, fish, mice, dogs, meowAtAnimals } from './critters.js';
import { rivals, meowAtCats, strike } from './rivals.js';
import { stallFood, pots, balls, knock, kick, robbed } from './props.js';

const RUN = 9.6, ZOOM = 15, JUMP = 11.8, GRAVITY = 25;
let wish = 0, dust = 0, lastYaw = 0, boxTime = 0, snore = 0, stuck = 0;

export function dressCat() {
  if (P.cat) G.scene.remove(P.cat.root);
  if (!COATS[S.coat] || COATS[S.coat].price && !owns('coat', S.coat)) S.coat = 'ginger';
  if (!HATS[S.hat] || HATS[S.hat].price && !owns('hat', S.hat)) S.hat = 'none';
  P.cat = makeCat(COATS[S.coat]); wear(P.cat, S.hat); G.scene.add(P.cat.root);
}
export function goHome() { drop(); Object.assign(P, HOME, { vx: 0, vy: 0, vz: 0, speed: 0, mode: 'ground', on: null, tree: null, box: null, air: 0, lift: 0, idle: 0 }); lastYaw = P.yaw; look.yaw = HOME.yaw; look.pitch = .3; }
export function heal(n) { P.hp = Math.min(MAX_HP, P.hp + n); hooks.progress(); }

/* ---------- buttons ---------- */
export const jump = () => { wish = .16; };
export function zoom() {
  if (P.zoomWait > 0) return;
  P.zoom = 3; P.zoomWait = 7; P.idle = 0; pop('Zoomies!', P); sfx.zoom(); puff(P.x, P.y + .3, P.z, ['#ffd93f', '#fff'], { n: 14, speed: 5, up: 2 });
}
export function meow() {
  if (P.meow > 0) return;
  P.meow = .6; P.idle = 0; sfx.meow(COATS[S.coat].voice); pop('Meow!', P);
  const heard = meowAtPeople() + meowAtAnimals(); meowAtCats();
  if (heard) score('meows', heard);
}
// Swipes at the closest thing worth swiping at, leaping towards it.
export function paw() {
  if (P.swipe > 0 || P.mode === 'climb' || P.holding) return;
  P.swipe = 1; P.hit = false; P.idle = 0; sfx.swipe();
  let best = null, bestScore = 99;
  const consider = (list, reach, handicap, ok) => { for (const o of list) { if (ok && !ok(o)) continue; const d = dist(o, P); if (d < reach && d + handicap < bestScore && Math.abs((o.y || 0) - P.y) < 2.6) { best = o; bestScore = d + handicap; } } };
  consider(rivals, 5, 0, r => !r.won); consider(birds, 5, 0, b => !b.gone && !b.held); consider(mice, 4.5, 0, m => !m.held); consider(fish, 5, .3, f => !f.gone); consider(stallFood, 3.6, .3, f => !f.gone); consider(pots, 2.2, 1, p => p.state === 'still'); consider(balls, 2.4, 1);
  const d = best ? dist(best, P) : 0, v = best ? clamp((d - .5) * 3.6, 1.5, 13) : 5.5;
  if (best) P.yaw = heading(P, best);
  P.vx = Math.sin(P.yaw) * v; P.vz = Math.cos(P.yaw) * v; P.lunge = .28;
}
const front = { x: 0, z: 0 };
function reachOut() {
  if (P.swipe < .2 || P.hit || P.holding) return;
  front.x = P.x + Math.sin(P.yaw) * .65; front.z = P.z + Math.cos(P.yaw) * .65;
  const touching = (o, r, tall = 1.5) => dist(o, front) < r && Math.abs((o.y || 0) - P.y) < tall;
  for (const r of rivals) if (!r.won && r.hurt <= 0 && touching(r, 1.45)) { P.hit = true; P.calm = 0; return strike(r); }
  for (const b of birds) if (!b.gone && !b.held && touching(b, 1.3, 1.9)) return grab(b, 'birds', 'Got a bird!', 1.3);
  for (const m of mice) if (!m.held && touching(m, 1.25)) { sfx.squeak(); return grab(m, 'mice', 'Got a mouse!', 1.3); }
  for (const f of fish) if (!f.gone && touching(f, 1.4, 1.9)) { sfx.splash(); puff(f.x, .3, f.z, ['#8fdcf0', '#fff'], { n: 14, speed: 3, up: 4 }); return grab(f, 'fish', 'Yum, fish!', 1.2, true); }
  for (const f of stallFood) if (!f.gone && touching(f, 1.5, 2.2)) { robbed(f); return grab(f, 'fish', 'Fish snack!', 1.2, true); }
  for (const p of pots) if (p.state === 'still' && touching(p, 1)) { P.hit = true; return knock(p, Math.sin(P.yaw), Math.cos(P.yaw)); }
  for (const b of balls) if (touching(b, 1.1)) { P.hit = true; return kick(b, Math.sin(P.yaw) * 11, Math.cos(P.yaw) * 11, 4.5); }
}
// Carries something in the mouth. Fish get eaten; birds and mice always wriggle free.
function grab(o, kind, text, time, tasty = false) {
  P.hit = true; P.holding = { o, time, tasty }; o.held = true; pop(text, P, 1.8, 1.7);
  if (kind === 'birds') { sfx.flap(); puff(o.x, o.y + .3, o.z, ['#fff', '#c3cad3', '#98a5b6'], { n: 12, speed: 2, up: 2, gravity: 1.6, life: 1.3, size: .1 }); }
  if (tasty) { P.eat = time; setTimeout(sfx.crunch, 200); heal(2); }
  score(kind);
}
const mouth = new THREE.Vector3();
function carry(dt) {
  const h = P.holding; if (!h) return;
  P.cat.root.updateMatrixWorld(true); P.cat.mouth.getWorldPosition(mouth);
  Object.assign(h.o, { x: mouth.x, y: mouth.y - .08, z: mouth.z, yaw: P.yaw + Math.PI / 2 }); h.o.root.visible = true; h.o.root.position.set(h.o.x, h.o.y, h.o.z); h.o.root.rotation.set(0, h.o.yaw, 0); h.o.root.scale.setScalar(h.tasty ? clamp(h.time / .7, .25, 1) : .9);
  if (h.tasty && Math.random() < dt * 14) puff(mouth.x, mouth.y, mouth.z, ['#ffd9b0', '#ff8c42'], { n: 2, speed: 1, up: 1, size: .05, life: .5 });
}
function drop() {
  const h = P.holding; if (!h) return;
  P.holding = null; h.o.held = false; h.o.root.scale.setScalar(1);
  if (h.tasty) { h.o.gone = 14; h.o.root.visible = false; pop('♥', P); } else h.o.escape();
}
// `least` is the fewest hearts this can leave: dogs only ever play rough.
export function hurt(from, least = 0) {
  if (P.hurt > 0) return;
  const a = heading(from, P); P.hurt = 1.2; P.calm = 0; P.idle = 0; P.vx = Math.sin(a) * 9; P.vz = Math.cos(a) * 9; P.vy = 5; P.mode = 'air'; P.tree = null; P.hp = Math.max(least, P.hp - 1);
  sfx.hit(); puff(P.x, P.y + .5, P.z, ['#ffd93f', '#fff', '#ff9d4d'], { n: 12, speed: 4, up: 3 }); hooks.progress();
  if (P.hp <= 0) { sfx.lose(); banner('Time for a cat nap', 'You are home again, with all your hearts'); goHome(); P.hp = MAX_HP; P.idle = 20; hooks.home(from); hooks.progress(); }
}

/* ---------- moving ---------- */
export function updatePlayer(dt) {
  const { x: sx, y: sy } = steer(), fx = Math.sin(look.yaw), fz = Math.cos(look.yaw);
  let push = Math.min(1, Math.hypot(sx, sy)); if (push < .12) push = 0;
  let dx = -fx * sy - fz * sx, dz = -fz * sy + fx * sx; const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
  P.swipe = Math.max(0, P.swipe - dt * 3);
  for (const k of ['lunge', 'meow', 'eat', 'happy', 'hurt', 'zoom', 'zoomWait', 'noClimb']) P[k] = Math.max(0, P[k] - dt);
  wish -= dt; P.calm += dt; P.idle = push || P.mode !== 'ground' || P.meow > 0 || P.holding ? 0 : P.idle + dt;
  if (P.calm > 7 && P.hp < MAX_HP) { P.calm = 4; heal(1); }

  if (P.mode === 'climb') climbing(dt, push, dx, dz); else walking(dt, push, dx, dz);
  reachOut(); resting(dt); if (P.holding && (P.holding.time -= dt) <= 0) drop();
  P.lean = clamp(-angle(P.yaw - lastYaw) / Math.max(dt, .001) * P.speed * .006, -.32, .32); lastYaw = P.yaw; P.lift *= 1 - ease(dt, 16);
}

function climbing(dt, push, dx, dz) {
  const T = P.tree, towards = dx * (T.x - P.x) + dz * (T.z - P.z);
  P.y += (push ? towards > -.1 ? 4.8 : -4.8 : 0) * dt; P.yaw = heading(P, T); P.speed = push ? 4 : 0; P.vx = P.vz = 0; stuck = push ? 0 : stuck + dt;
  if (stuck > 1.5) { stuck = -4; pop('Push up to climb', P, 1.9, 1.8); }
  if (push && Math.random() < dt * 7) puff(P.x, P.y + .3, P.z, ['#8d6242', '#a97b55'], { n: 1, speed: 1, up: 0, size: .07 });
  if (P.y > T.top - .9) {   // out through the leaves, onto the top
    Object.assign(P, { x: T.x, z: T.z, y: T.top, vy: 0, mode: 'ground', air: 0, lift: -.9 }); puff(P.x, P.y, P.z, ['#97d05f', '#6fb24d'], { n: 14, speed: 3, up: 3, gravity: 4, life: 1 });
    if (!S.trees.includes(T.id)) { S.trees.push(T.id); sfx.coin(); pop('Top of the tree!', P); hooks.progress(); }
  } else if (wish > 0) { wish = 0; Object.assign(P, { mode: 'air', vx: -Math.sin(P.yaw) * 6, vz: -Math.cos(P.yaw) * 6, vy: 7, noClimb: .5, air: 1 }); sfx.jump(); }
  else if (P.y < .1) { P.mode = 'ground'; P.noClimb = .4; }
}

function walking(dt, push, dx, dz) {
  const wet = P.y < -.1, top = (P.zoom > 0 ? ZOOM : RUN) * (wet ? .4 : 1), want = push < .55 ? push / .55 * 2.6 : 2.6 + (push - .55) / .45 * (top - 2.6);
  if (P.lunge <= 0 && P.hurt < .85) {
    const k = ease(dt, P.mode === 'air' ? 4.5 : 11); P.vx += ((push ? dx * want : 0) - P.vx) * k; P.vz += ((push ? dz * want : 0) - P.vz) * k;
    if (push) P.yaw = turn(P.yaw, Math.atan2(dx, dz), ease(dt, 12));
  }
  P.speed = Math.hypot(P.vx, P.vz); P.x += P.vx * dt; P.z += P.vz * dt;

  const car = P.mode === 'ground' && P.on && P.on.car;
  if (car) {   // carried along, turning with the car
    const rx = P.x - car.px, rz = P.z - car.pz, s = Math.sin(car.turned), c = Math.cos(car.turned); P.x = car.x + rx * c + rz * s; P.z = car.z + rz * c - rx * s; P.yaw += car.turned; lastYaw += car.turned; look.yaw += car.turned;
    P.ride += dt; if (P.ride > 1.2 && !P.rode) { P.rode = true; pop('Free ride!', P); sfx.coin(); score('rides'); }
  } else if (P.mode === 'ground') { P.ride = 0; P.rode = false; }

  const extra = carBoxes(P); pushOut(P, .36, P.mode === 'air' ? .75 : .45, extra);
  if (P.mode === 'ground' && P.air < .12 && wish > 0) { wish = 0; P.vy = JUMP * (wet ? .75 : 1); P.mode = 'air'; P.air = 1; P.lift = 0; sfx.jump(); puff(P.x, P.y, P.z, ['#fff6e6'], { n: 4, speed: 2, up: .5 }); }
  P.vy -= GRAVITY * dt;
  // Near the top of a jump, the front paws can pull the cat up onto an edge.
  const floor = floorAt(P.x, P.z, P.y, P.mode === 'air' ? P.vy < 3 ? .75 : 0 : .45, extra); P.y += P.vy * dt;
  if (P.y <= floor.y || P.mode === 'ground' && P.y - floor.y < .46 && P.vy <= 0) {
    const fall = P.vy, landed = P.mode === 'air';
    if (landed && fall < -6 && floor.y > -.1) { sfx.land(); puff(P.x, floor.y, P.z, ['#fff6e6', '#e9dfce'], { n: 8, speed: 3, up: .8 }); }
    if (floor.y < -.1 && !wet) { sfx.splash(); pop('Brrr!', P); puff(P.x, .2, P.z, ['#8fdcf0', '#fff'], { n: 16, speed: 3, up: 4 }); }
    P.lift = landed && fall < -3 ? 0 : clamp(P.lift + P.y - floor.y, -.8, .6); P.y = floor.y; P.vy = 0; P.mode = 'ground'; P.air = 0; P.on = floor.on;
    if (P.on && P.on.bouncy && landed) { P.vy = wish > 0 ? 20 : 17.5; wish = 0; P.mode = 'air'; P.air = 1; P.lift = 0; sfx.boing(); pop('Boing!', P); score('bounces'); }
  } else { P.air += dt; if (P.air > .12) { P.mode = 'air'; P.on = null; } }

  if (push > .3 && P.noClimb <= 0 && P.lunge <= 0) for (const T of trees) {
    const d = dist(T, P); if (d > T.r + .7 || P.y > T.top - 2.4 || (dx * (T.x - P.x) + dz * (T.z - P.z)) / d < .5) continue;
    Object.assign(P, { mode: 'climb', tree: T, on: null, x: T.x + (P.x - T.x) / d * (T.r + .1), z: T.z + (P.z - T.z) / d * (T.r + .1), y: Math.max(P.y, .5), vy: 0, lift: 0 }); stuck = 0; break;
  }
  const trail = !wet && TRAILS[S.trail];
  dust -= dt; if (trail && dust < 0 && P.speed > 4) { dust = .05; puff(P.x - Math.sin(P.yaw) * .5, P.y + .2, P.z - Math.cos(P.yaw) * .5, trail.colors, { n: 2, speed: .7, up: .9, size: .13, life: .9, gravity: trail.gravity, bright: true }); }
  if (dust < 0 && P.mode === 'ground' && P.speed > (wet ? 1 : 7)) { dust = P.zoom > 0 ? .04 : .11; puff(P.x - Math.sin(P.yaw) * .5, P.y + .05, P.z - Math.cos(P.yaw) * .5, wet ? ['#8fdcf0', '#fff'] : P.zoom > 0 ? ['#ffd93f', '#fff', '#ff9d4d'] : ['#f6eedd', '#e2d7c2'], { n: 1, speed: .6, up: wet ? 2.5 : 1.1, size: P.zoom > 0 ? .15 : .12, life: .5, gravity: wet ? 7 : .5 }); }
}

// If it fits, I sits.
function resting(dt) {
  const box = P.idle > 0 && P.y < .5 ? napSpots.find(b => dist(b, P) < .75) : null;
  if (!box) { P.box = null; boxTime = 0; } else {
    P.box = box; P.x += (box.x - P.x) * ease(dt, 8); P.z += (box.z - P.z) * ease(dt, 8); boxTime += dt;
    if (boxTime > .7 && boxTime - dt <= .7) { pop('If it fits, I sits.', P, 1.5, 2.4); sfx.purr(); score('naps'); }
  }
  if (P.box || P.idle > 14) { snore -= dt; if (snore < 0) { snore = 1.9; pop(P.box ? '♥' : pick(['z', 'zz', 'Zzz']), P, 1.1, 1.7); if (P.hp < MAX_HP) heal(1); if (Math.random() < .4) sfx.purr(); } }
}

export function drawPlayer(dt) {
  const c = P.cat, nap = P.box && boxTime > .25 || P.idle > 14, mode = P.mode !== 'ground' ? P.mode : nap ? 'nap' : P.idle > 4 ? 'sit' : 'ground';
  c.root.position.set(P.x, P.y + P.lift, P.z); c.root.rotation.y = P.yaw; c.root.visible = !(P.hurt > 0 && Math.sin(G.time * 38) > .35);
  poseCat(c, dt, P.speed, mode, G.time, { swipe: P.swipe, meow: P.meow, eat: P.eat, happy: P.happy, lean: P.lean, falling: P.vy < -3 }); carry(dt);
}
