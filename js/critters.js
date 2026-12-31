// Birds, fish, mice and dogs.
import { P, G, dist, turn, heading, rand, pick, place, loudness } from './state.js';
import { birdSites, ponds, mouseHoles, floorAt, pushOut, PITCH } from './world.js';
import { makeBird, makeFish, makeMouse, makeDog } from './actors.js';
import { pop, puff } from './fx.js';
import { sfx } from './audio.js';
import { hurt } from './player.js';
import { around } from './town.js';

export const birds = [], fish = [], mice = [], dogs = [];

export function buildCritters(scene) {
  birdSites.forEach((spot, k) => {
    if (k % 5 === 4) return;   // some spots start empty, so birds have somewhere to go
    for (let i = 0; i < 2 + k % 2; i++) {
      const m = makeBird(birds.length); scene.add(m.root);
      birds.push({ ...m, spot, x: spot.x + rand(-1.6, 1.6), y: .1, z: spot.z + rand(-1.6, 1.6), yaw: rand(0, 6), state: 'peck', t: rand(0, 3), alarm: 0, ox: 0, oz: 0, held: false, escape() { this.y = P.y + .6; flee(this, P.yaw + rand(-.8, .8)); pop('Flap flap!', this, 1); } });
    }
  });
  for (const pond of ponds) for (let i = 0; i < 8; i++) {
    const m = makeFish(i); scene.add(m.root);
    fish.push({ ...m, pond, a: rand(0, 6.28), r: pond.r * rand(.5, .95), v: rand(.7, 1.3) * (i % 2 ? 1 : -1), t: rand(2, 10), hop: 0, gone: 0, held: false, x: pond.x, y: .2, z: pond.z, yaw: 0 });
  }
  mouseHoles.forEach((home, i) => {
    const m = makeMouse(i); scene.add(m.root);
    mice.push({ ...m, home, x: home.x, y: .08, z: home.z, yaw: rand(0, 6), t: rand(0, 2), run: 0, dash: 0, zig: 0, held: false, escape() { this.y = .08; this.run = 2.6; this.yaw = P.yaw + rand(-1, 1); sfx.squeak(); pop('Eek!', this, .8); } });
  });
  [[-1, 0], [1, -1], [0, 1], [-1, 2], [2, 0]].forEach(([a, b], i) => {
    const m = makeDog(i), d = { ...m, i, cx: a * PITCH, cz: b * PITCH, s: rand(0, 4), x: 0, y: .08, z: 0, yaw: 0, chase: 0, wait: 0, bark: 0, lost: 0, step: 0, home: true };
    around(d.cx, d.cz, 15.2, d.s, d); scene.add(m.root); dogs.push(d);
  });
}

export function meowAtAnimals() {
  let n = 0;
  for (const d of dogs) if (dist(d, P) < 11 && d.chase <= 0 && d.wait <= 2) { n++; d.chase = 7; pop('Woof!', d, 2); setTimeout(() => sfx.bark(loudness(d)), 350); }
  for (const b of birds) if (b.state === 'peck' && !b.held && dist(b, P) < 8) flee(b, heading(P, b));
  for (const m of mice) if (!m.held && dist(m, P) < 7) m.run = 1.6;
  return n;
}

/* ---------- birds: sneak up slowly, or they fly ---------- */
function flee(b, yaw) { if (dist(b, P) < 12) sfx.flap(loudness(b) * .8); b.state = 'fly'; b.t = 0; b.yaw = yaw + rand(-.5, .5); b.alarm = 0; }
export function updateBirds(dt) {
  for (const b of birds) {
    if (b.held) continue;
    b.t += dt; const near = dist(b, P);
    if (b.state === 'peck') {
      const nervous = P.speed > 6 ? 6.5 : P.speed > 3 ? 4 : 1.5;
      if (near < nervous && P.swipe <= 0) { b.alarm += dt; if (b.alarm > .28) flee(b, heading(P, b)); } else b.alarm = 0;
      const beat = b.t % 2.4; b.root.rotation.x = beat > 1.6 ? .7 * Math.abs(Math.sin(beat * 9)) : 0;
      if (beat < .4) { b.x += Math.sin(b.yaw) * dt; b.z += Math.cos(b.yaw) * dt; } else if (beat - dt < .4) b.yaw = dist(b, b.spot) > 2.2 ? heading(b, b.spot) : b.yaw + rand(-1.6, 1.6);
      b.y = .1;
    } else if (b.state === 'fly') {
      b.root.rotation.x = -.25; b.y += dt * (b.t < .5 ? 2.8 : 5.6); b.yaw += dt * .4; b.x += Math.sin(b.yaw) * 6.5 * dt; b.z += Math.cos(b.yaw) * 6.5 * dt;
      if (b.t > 3.4) { b.state = 'land'; b.spot = pick(birdSites); b.ox = rand(-1.6, 1.6); b.oz = rand(-1.6, 1.6); }
    } else {
      const x = b.spot.x + b.ox - b.x, z = b.spot.z + b.oz - b.z, d = Math.hypot(x, z); b.root.rotation.x = 0;
      if (d > .1) { b.yaw = turn(b.yaw, Math.atan2(x, z), dt * 3); const step = Math.min(d, Math.min(9, 2 + d) * dt); b.x += x / d * step; b.z += z / d * step; }
      b.y += ((d > 14 ? 18 : .1 + d * .9) - b.y) * Math.min(1, dt * 2); if (d < .4 && b.y < .5) { b.state = 'peck'; b.t = rand(0, 1); }
    }
    if (place(b)) b.wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.z = b.state === 'peck' ? -s * 1.2 : s * Math.sin(b.t * 26 + b.ox) * .95; });
  }
}

/* ---------- fish: they circle, wander and sometimes leap ---------- */
export function updateFish(dt) {
  for (const f of fish) {
    if (f.held) continue; if (f.gone > 0) { f.gone -= dt; f.root.visible = false; continue; }
    f.t -= dt; f.a += f.v * dt / f.r * 1.7; const r = Math.min(f.r + Math.sin(G.time * .6 + f.v * 9) * .9, f.pond.r - .5);
    f.x = f.pond.x + Math.cos(f.a) * r; f.z = f.pond.z + Math.sin(f.a) * r; f.yaw = f.v > 0 ? -f.a : Math.PI - f.a;
    if (f.t < 0) { f.t = rand(5, 13); f.hop = 1; if (dist(f, P) < 18) { sfx.splash(loudness(f) * .5); puff(f.x, .2, f.z, ['#c9f0fa', '#fff'], { n: 7, speed: 1.6, up: 3, size: .09 }); } }
    const was = f.hop; f.hop = Math.max(0, f.hop - dt * 1.2); f.y = .2 + (f.hop ? Math.sin(f.hop * Math.PI) * 1.5 : 0); if (was && !f.hop && dist(f, P) < 18) puff(f.x, .2, f.z, ['#c9f0fa', '#fff'], { n: 6, speed: 1.4, up: 2.4, size: .08 });
    if (place(f)) { f.root.rotation.x = f.hop ? (.5 - f.hop) * 2.2 : 0; f.tail.rotation.y = Math.sin(G.time * 9 + f.r * 5) * .5; }
  }
}

/* ---------- mice: quick and wiggly, but slower than you ---------- */
export function updateMice(dt) {
  for (const m of mice) {
    if (m.held) continue;
    const near = dist(m, P), far = dist(m, m.home); m.t -= dt; m.run = Math.max(0, m.run - dt);
    if (near < (P.speed > 3 ? 5 : 2) && P.y < 2) { if (m.run <= 0 && near < 5) sfx.squeak(loudness(m)); m.run = Math.max(m.run, .7); }
    let speed = 0;
    if (m.run > 0) {
      if (m.t < 0) { m.t = rand(.2, .45); m.zig = rand(-1.1, 1.1); }
      m.yaw = turn(m.yaw, far > 11 ? heading(m, m.home) : heading(P, m) + m.zig, dt * 9); speed = 7;
    } else if (m.dash > 0) { m.dash -= dt; speed = 2.4; } else if (m.t < 0) { m.t = rand(.6, 2.2); m.dash = rand(.2, .7); m.yaw = far > 3.5 ? heading(m, m.home) : rand(0, 6.28); }
    if (speed) { m.x += Math.sin(m.yaw) * speed * dt; m.z += Math.cos(m.yaw) * speed * dt; if (pushOut(m, .2, .1)) { m.zig = -m.zig; m.yaw += rand(.4, 1.2) * (m.zig > 0 ? 1 : -1); } }
    if (place(m, .08 + (speed > 3 ? Math.abs(Math.sin(G.time * 22 + m.home.x)) * .06 : 0), 60)) { m.root.rotation.x = speed ? 0 : -.12 + Math.sin(G.time * 13 + m.home.z) * .05; m.tail.rotation.y = Math.sin(G.time * (speed ? 20 : 4)) * .4; }
  }
}

/* ---------- dogs: they chase, but cannot climb ---------- */
const path = {};
export function updateDogs(dt) {
  for (const d of dogs) {
    const near = dist(d, P); let speed = 0; d.wait -= dt; d.bark -= dt;
    if (d.chase <= 0 && d.wait <= 0 && near < 4.5 && P.y < 1.4) { d.chase = 6; pop('Woof!', d, 2); sfx.bark(); }
    if (d.chase > 0) {
      d.chase -= dt; d.home = false; d.yaw = turn(d.yaw, heading(d, P), dt * 7);
      if (P.y > 1.5 && near < 3.2) { if (d.bark < 0) { d.bark = 1.7; sfx.bark(loudness(d)); pop(pick(['Woof!', 'Come down!', 'Arf!']), d, 2); } } else speed = 7.6;
      if (near < 1.35 && P.y < 1.4 && P.hurt <= 0) { hurt(d, 1); pop('Slobber!', P); d.chase = 0; d.wait = 7; }
      if (d.chase <= 0) d.wait = Math.max(d.wait, 5);
    } else {
      if (d.home) d.s += dt * 1.9 / 30; around(d.cx, d.cz, 15.2, d.s, path); const away = dist(path, d); if (away < .9) { d.home = true; d.lost = 0; }
      speed = d.home ? Math.min(3, away * 4) : 4.2; if (!d.home) { d.lost += dt; if (d.lost > 10 && near > 40) { d.x = path.x; d.z = path.z; } } d.yaw = turn(d.yaw, heading(d, path), dt * 5);
    }
    d.x += Math.sin(d.yaw) * speed * dt; d.z += Math.cos(d.yaw) * speed * dt; pushOut(d, .5, .4); d.y = Math.max(0, floorAt(d.x, d.z, d.y, .4).y);
    if (!place(d)) continue; d.step += dt * (2 + speed * 1.8); const swing = speed > .4 ? speed > 5 ? .85 : .5 : 0; d.legs.forEach((l, i) => { l.rotation.x = Math.sin(d.step + (i % 3 ? Math.PI : 0)) * swing; }); d.tail.rotation.z = Math.sin(d.step * 2.4) * .7; d.root.rotation.x = d.chase > 0 && P.y > 1.5 && near < 3.2 ? -.35 - Math.abs(Math.sin(G.time * 6)) * .2 : 0;
  }
}
