// The six rival cats. Win a territory and its cat becomes your friend.
import * as THREE from './vendor/three.module.min.js';
import { P, S, G, dist, turn, heading, rand, pick, place, hooks } from './state.js';
import { territories, pushOut } from './world.js';
import { RIVALS, makeCat, poseCat, wear } from './actors.js';
import { Builder } from './build.js';
import { pop, puff, banner, firework } from './fx.js';
import { sfx } from './audio.js';
import { hurt, heal } from './player.js';
import { look } from './controls.js';

export const rivals = [];
export const fight = { foe: null, party: 0 };
const paint = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), THEIRS = paint('#e0503f'), YOURS = paint('#25a893');

export function buildRivals(scene) {
  for (const t of territories) {
    const c = RIVALS[t.i], cat = makeCat({ ...c, collar: '#3a3f4c' }, 1.06 + t.i * .05), b = new Builder();
    // A scratching post with a flag on top
    b.cyl(t.x, .16, t.z, .62, .16, '#8a5c37', 18); b.cyl(t.x, 1.1, t.z, .17, 2, '#e6d2a4', 12); for (let q = 0; q < 9; q++) b.cyl(t.x, .34 + q * .2, t.z, .2, .09, '#c4a56d', 12); b.cyl(t.x, 2.9, t.z, .05, 1.7, '#fff6e6', 7); b.ball(t.x, 3.78, t.z, .1, .1, .1, '#ffd34d', 9);
    const flag = new THREE.Group(), cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .85, 8, 1), THEIRS), ring = new THREE.Mesh(new THREE.RingGeometry(t.r - .3, t.r, 56).rotateX(-Math.PI / 2), THEIRS);
    cloth.position.x = .72; cloth.castShadow = true; flag.position.set(t.x, 3.25, t.z); flag.add(cloth); ring.position.set(t.x, .125, t.z); ring.receiveShadow = true; scene.add(b.mesh(), cat.root, flag, ring);
    const r = { ...c, i: t.i, t, cat, root: cat.root, cloth, flag, ring, x: t.x + 2.4, y: .08, z: t.z + 2.4, yaw: 0, full: c.hp, state: 'idle', timer: 1, hurt: 0, swipe: 0, hop: 0, aim: 0, orbit: rand(0, 6), kx: 0, kz: 0, meow: 0, won: false };
    rivals.push(r); if (S.won.includes(t.i)) befriend(r);
  }
  // Knocked out: everyone rests, and the cat that won gets one heart weaker, so nobody stays stuck.
  hooks.home = winner => { for (const r of rivals) if (!r.won) { if (r === winner) r.full = Math.max(2, r.full - 1); r.hp = r.full; r.state = 'idle'; } };
}
function befriend(r) { r.won = true; r.state = 'friend'; r.cloth.material = r.ring.material = YOURS; }

export function meowAtCats() {
  for (const r of rivals) if (dist(r, P) < 9) setTimeout(() => { r.meow = .6; if (r.won) { pop(pick(['Purr ♥', 'Meow, friend!']), r); sfx.meow(r.voice, .3); } else { pop('Hisss!', r); sfx.hiss(); } }, 480);
}
// Tougher cats recover faster and wait less before they pounce, so later fights need dodging.
const guard = r => .85 + r.i * .11, windup = r => .9 - r.i * .08;
// Your paw landed.
export function strike(r) {
  const d = dist(r, P) || 1; r.hp--; r.hurt = guard(r); r.state = 'back'; r.timer = .75; r.hop = .4; r.kx = (r.x - P.x) / d * 9; r.kz = (r.z - P.z) / d * 9;
  sfx.hit(); pop(pick(['Bop!', 'Swat!', 'Pow!', 'Biff!']), r); puff(r.x, r.y + .6, r.z, ['#ffd93f', '#fff', '#ff9d4d'], { n: 14, speed: 4.5, up: 3, size: .14 });
  if (r.hp > 0) return;
  befriend(r); S.won.push(r.i); sfx.win(); heal(5); pop('Friends? ♥', r, 1.7, 2.4); banner('This territory is yours!', r.name + ' is your friend now'); for (let i = 0; i < 3; i++) puff(r.t.x, 3.2, r.t.z, ['#25a893', '#ffd93f', '#ff7f96', '#fff'], { n: 14, speed: 4, up: 5, size: .16, life: 1.4, gravity: 5 });
  if (S.won.length >= 6) { S.hat = 'crown'; wear(P.cat, 'crown'); fight.party = 24; banner('You rule Cat City!', 'All six territories are yours', 4200); }
  hooks.progress();
}

const ready = r => { r.state = 'ready'; r.timer = windup(r); pop('!', r, 1.7, .7); };
export function updateRivals(dt) {
  fight.foe = null;
  for (const r of rivals) {
    const d = dist(r, P), out = dist(P, r.t); let speed = 0, face = null, mode = 'ground', crouch = false;
    r.timer -= dt; r.hurt = Math.max(0, r.hurt - dt); r.swipe = Math.max(0, r.swipe - dt * 3); r.hop = Math.max(0, r.hop - dt); r.meow = Math.max(0, r.meow - dt);
    const wander = pace => { r.orbit += dt * pace / 3.6; const spot = { x: r.t.x + Math.cos(r.orbit) * 3.6, z: r.t.z + Math.sin(r.orbit) * 3.6 }; face = spot; speed = Math.min(pace * 1.6, dist(spot, r) * 3); };
    if (r.won) { if (d < 6) { face = P; mode = 'sit'; } else wander(1); }
    else {
      if (out < r.t.r + 1 && P.y < 3) { fight.foe = r; if (r.state === 'idle') { r.state = 'stalk'; r.timer = 1.3; sfx.hiss(); pop('Hisss!', r); if (!fight.met) { fight.met = true; banner(r.name + "'s territory", 'When you see ! jump away, then tap Paw'); } } }
      else if (r.state !== 'idle' && out > r.t.r + 4) { r.state = 'idle'; r.hp = r.full; }
      if (r.state === 'idle') wander(1.7);
      else if (r.state === 'stalk') { face = P; speed = d > 3.2 ? 4 : d < 1.9 ? -2.2 : 0; if (r.timer < 0 && d < 4.4 && P.y < 1.5) { ready(r); } }
      else if (r.state === 'ready') { face = P; crouch = true; if (r.timer < 0) { r.state = 'leap'; r.timer = .42; r.hop = .42; r.swipe = 1; r.aim = heading(r, P); sfx.swipe(); } }
      else if (r.state === 'leap') { r.yaw = r.aim; speed = 11; mode = 'air'; if (d < 1.2 && Math.abs(P.y - r.y) < 1.1) { hurt(r); r.state = 'rest'; r.timer = 1.3; } else if (r.timer < 0) { r.state = 'rest'; r.timer = 1.25 - r.i * .06; } }
      else if (r.state === 'rest') { face = P; if (Math.random() < dt * 9) puff(r.x, r.y + 1.25, r.z, ['#ffd93f', '#fff3b8'], { n: 1, speed: .9, up: .5, gravity: 0, size: .09, life: .6, bright: true }); if (r.timer < 0) { r.state = 'stalk'; r.timer = rand(.5, 1.2); } }
      else if (r.state === 'back') { r.x += r.kx * dt; r.z += r.kz * dt; r.kx *= 1 - Math.min(1, dt * 5); r.kz *= 1 - Math.min(1, dt * 5); face = P; mode = 'air'; if (r.timer < 0) { if (r.i > 1 && d < 5.5 && P.y < 1.5) ready(r); else { r.state = 'stalk'; r.timer = .7; } } }
    }
    if (face) r.yaw = turn(r.yaw, heading(r, face), dt * 8);
    r.x += Math.sin(r.yaw) * speed * dt; r.z += Math.cos(r.yaw) * speed * dt;
    const reach = dist(r, r.t); if (reach > r.t.r) { r.x = r.t.x + (r.x - r.t.x) / reach * r.t.r; r.z = r.t.z + (r.z - r.t.z) / reach * r.t.r; } else if (reach < .9) { const k = .9 / Math.max(reach, .05); r.x = r.t.x + (r.x - r.t.x) * k; r.z = r.t.z + (r.z - r.t.z) * k; } pushOut(r, .4);
    if (place(r, r.y + Math.sin(r.hop / .42 * Math.PI) * .75 * (r.hop > 0 ? 1 : 0))) { r.root.visible = !(r.hurt > 0 && Math.sin(G.time * 38) > .35); poseCat(r.cat, dt, Math.abs(speed), mode, G.time + r.i * 2, { swipe: r.swipe, crouch, meow: r.meow, happy: r.won && d < 6 ? 1 : 0 }); }
    if (Math.hypot(r.t.x - P.x, r.t.z - P.z) < 90) { const p = r.cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4 - G.time * 5) * .1 * (p.getX(i) + .7)); p.needsUpdate = true; r.flag.rotation.y = Math.sin(G.time * .4 + r.i) * .5; }
  }
  if (fight.party > 0) { const before = Math.floor(fight.party * 1.6); fight.party -= dt; if (Math.floor(fight.party * 1.6) !== before) { const a = look.yaw + rand(-.55, .55), far = rand(20, 38); firework(P.x + Math.sin(a) * far, P.y + rand(9, 21), P.z + Math.cos(a) * far); setTimeout(() => sfx.boom(rand(.4, .9)), 250); } }
}
