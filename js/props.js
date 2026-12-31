// Things to find, knock over, kick and steal.
import { Vector3 } from './vendor/three.module.min.js';
import { P, S, G, dist, rand, pick, place, score, hooks } from './state.js';
import { potSpots, yarnSpots, ballSpots, stallFish, floorAt, pushOut } from './world.js';
import { POTS, HATS, makePot, makeYarn, makeBall, makeFish, wear } from './actors.js';
import { pop, puff, banner } from './fx.js';
import { sfx } from './audio.js';
import { complain } from './town.js';

export const pots = [], yarn = [], balls = [], stallFood = [];
const axis = new Vector3();

export function buildProps(scene) {
  potSpots.forEach((spot, i) => { const root = makePot(i); scene.add(root); pots.push({ root, i, spot, ...spot, yaw: i, state: 'still', vx: 0, vy: 0, vz: 0, wait: 0 }); });
  yarnSpots.forEach(([x, y, z], i) => { const root = makeYarn(); scene.add(root); yarn.push({ root, i, x, y, z, yaw: 0, found: S.yarn.includes(i) }); });
  for (const spot of ballSpots) { const root = makeBall(); scene.add(root); balls.push({ root, spot, x: spot.x, y: .5, z: spot.z, yaw: 0, vx: 0, vy: 0, vz: 0, touch: 0 }); }
  stallFish.forEach((spot, i) => { const m = makeFish(i, true); scene.add(m.root); stallFood.push({ ...m, ...spot, spot, gone: 0, held: false }); });
}

/* ---------- flower pots: cats cannot resist ---------- */
export function knock(p, dx, dz) { if (p.state !== 'still') return; p.state = 'fall'; p.vx = dx * rand(3, 4.5); p.vz = dz * rand(3, 4.5); p.vy = 2.6; sfx.hit(); }
function smash(p) {
  sfx.crash(); puff(p.x, p.y + .1, p.z, [POTS[p.i % 4], '#5a4030', '#5a4030', '#4f9142', '#ff7f96'], { n: 20, speed: 3.4, up: 3.4, size: .11, life: .9, gravity: 10 });
  pop(pick(['Crash!', 'Oops!', 'Smash!']), p, 1.1); p.state = 'gone'; p.wait = 45; p.root.visible = false; score('pots'); complain(pick(['My flowers!', 'Hey, kitty!', 'Not again!']), p, h => !h.keeper || dist(h, p) < 6);
}
/* ---------- a ball to chase ---------- */
export function kick(b, vx, vz, vy) { b.vx = vx; b.vz = vz; b.vy = vy; b.touch = .25; sfx.kick(); score('kicks'); }
export function robbed(f) { score('steals'); complain(pick(['Hey! My fish!', 'Come back here!', 'Thief!']), f, h => h.keeper); }

export function updateProps(dt) {
  for (const p of pots) {
    if (p.state === 'gone') { p.wait -= dt; if (p.wait < 0 && dist(p.spot, P) > 30) { Object.assign(p, p.spot, { state: 'still' }); p.root.rotation.set(0, 0, 0); } else continue; }
    if (p.state === 'still') { if (Math.abs(p.y - P.y) < .8 && P.speed > 4.5 && dist(p, P) < .62) knock(p, P.vx / P.speed, P.vz / P.speed); place(p, p.y, 48); continue; }
    p.vy -= 20 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; place(p, p.y, 60); p.root.rotation.x += dt * 9;
    if (p.vy < 0) { const floor = floorAt(p.x, p.z, p.y + .1, .3).y; if (p.y <= Math.max(0, floor)) { p.y = Math.max(0, floor); smash(p); } }
  }
  for (const y of yarn) {
    if (y.found) { y.root.visible = false; continue; } y.yaw = G.time * 1.4; place(y, y.y + Math.sin(G.time * 2 + y.i) * .12, 130);
    if (dist(y, P) < 1.35 && Math.abs(y.y - P.y - .5) < 1.5) foundYarn(y);
  }
  for (const f of stallFood) { if (f.held) continue; if (f.gone > 0) { f.gone -= dt; if (f.gone <= 0) Object.assign(f, f.spot); f.root.visible = false; } else place(f, f.y, 50); }
  for (const b of balls) rolling(b, dt);
}
function foundYarn(y) {
  y.found = true; S.yarn.push(y.i); sfx.coin(); pop('Yarn!', P); puff(y.x, y.y, y.z, ['#f0528f', '#ffb3cf', '#fff'], { n: 18, speed: 3.5, up: 3, life: .9 });
  const hat = Object.keys(HATS).find(k => HATS[k].yarn === S.yarn.length); if (hat) { S.hat = hat; wear(P.cat, hat); banner('New look: ' + HATS[hat].name, 'You can change it from the pause button'); }
  hooks.progress();
}
function rolling(b, dt) {
  b.touch -= dt; const d = dist(b, P), was = { x: 0, z: 0 };
  if (d < .85 && Math.abs(b.y - P.y - .35) < .9 && b.touch < 0 && P.speed > .5) { const s = Math.max(4, P.speed * 1.35); kick(b, (b.x - P.x) / d * s, (b.z - P.z) / d * s, P.speed > 6 ? 3.6 : 1.2); }
  b.vy -= 18 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; was.x = b.x; was.z = b.z;
  if (pushOut(b, .42, -.2)) { if (Math.abs(b.x - was.x) > .001) b.vx *= -.65; if (Math.abs(b.z - was.z) > .001) b.vz *= -.65; }
  const floor = floorAt(b.x, b.z, b.y, .1).y, rest = Math.max(.02, floor) + .42;   // it floats on water
  if (b.y < rest) { b.y = rest; b.vy = b.vy < -2 ? -b.vy * .55 : 0; const drag = Math.exp(-dt * (floor < 0 ? 2.2 : .9)); b.vx *= drag; b.vz *= drag; }
  if (dist(b, b.spot) > 34 && d > 38) Object.assign(b, { x: b.spot.x, y: 1, z: b.spot.z, vx: 0, vy: 0, vz: 0 });
  if (place(b, b.y, 70)) { b.root.rotation.y = 0; b.root.children[0].rotateOnWorldAxis(axis.set(b.vz, 0, -b.vx).normalize(), Math.hypot(b.vx, b.vz) * dt / .42); }
}
