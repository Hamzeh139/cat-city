// Little bursts of dust, feathers and stars, words that float up, and the big messages.
import * as THREE from './vendor/three.module.min.js';
import { G, TAU, rand, pick } from './state.js';

const $ = id => document.getElementById(id);

/* ---------- particles ---------- */
const MAX = 280, bits = Array.from({ length: MAX }, () => ({ t: 1, life: 0 })), color = new THREE.Color();
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), at = new THREE.Vector3(), size = new THREE.Vector3();
let mesh, next = 0;
export function buildFx(scene) {
  mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), MAX);
  mesh.frustumCulled = false; size.setScalar(0); M.compose(at, Q, size);
  for (let i = 0; i < MAX; i++) { mesh.setMatrixAt(i, M); mesh.setColorAt(i, color.set('#fff')); }
  scene.add(mesh);
}
export function puff(x, y, z, colors, { n = 6, speed = 2, up = 2, size: s = .12, life = .6, gravity = 6, spread = .2, round = false, bright = false } = {}) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, tilt = round ? Math.acos(rand(-1, 1)) : Math.PI / 2, v = speed * (round ? rand(.85, 1.1) : rand(.4, 1)), b = bits[next];
    Object.assign(b, { x: x + rand(-spread, spread), y: y + rand(0, spread), z: z + rand(-spread, spread), vx: Math.cos(a) * Math.sin(tilt) * v, vy: (round ? Math.cos(tilt) * v : 0) + up * rand(.5, 1.1), vz: Math.sin(a) * Math.sin(tilt) * v, s: s * rand(.6, 1.2), life: life * rand(.7, 1.1), t: 0, gravity, spin: rand(-6, 6) });
    mesh.setColorAt(next, color.set(pick(colors)).multiplyScalar(bright ? 1 : 1 - G.night * .5)); next = (next + 1) % MAX;
  }
  mesh.instanceColor.needsUpdate = true;
}
export const firework = (x, y, z) => { const c = pick([['#ff5d7d', '#ffd1da'], ['#ffd93f', '#fff3b8'], ['#5bd1ff', '#d8f4ff'], ['#9dff7a', '#e3ffd6'], ['#c78bff', '#f0dcff']]); puff(x, y, z, c, { n: 50, speed: 12, up: 1.5, size: .5, life: 1.7, gravity: 5, spread: .1, round: true, bright: true }); };

/* ---------- floating words ---------- */
const words = [], spot = new THREE.Vector3();
export function pop(text, who, height = 1.6, life = 1.5) {
  if (words.some(w => w.who === who && w.text === text && w.t < .5)) return;
  const el = document.createElement('div'); el.className = 'pop'; el.textContent = text; el.style.display = 'none'; $('pops').append(el);
  words.push({ el, who, text, height, life, t: 0 }); if (words.length > 12) words.shift().el.remove();
}
export function clearPops() { for (const w of words) w.el.remove(); words.length = 0; }

export function updateFx(dt, cam) {
  let changed = false;
  bits.forEach((b, i) => {
    if (b.t >= b.life) return; b.t += dt; changed = true;
    b.vy -= b.gravity * dt; b.x += b.vx * dt; b.y = Math.max(.03, b.y + b.vy * dt); b.z += b.vz * dt; b.vx *= 1 - dt * 1.5; b.vz *= 1 - dt * 1.5;
    size.setScalar(b.t >= b.life ? 0 : b.s * Math.sqrt(1 - b.t / b.life)); M.compose(at.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.t * b.spin, b.t * b.spin * .7, 0)), size); mesh.setMatrixAt(i, M);
  });
  if (changed) mesh.instanceMatrix.needsUpdate = true;
  for (let i = words.length - 1; i >= 0; i--) {
    const w = words[i]; w.t += dt;
    if (w.t > w.life) { w.el.remove(); words.splice(i, 1); continue; }
    spot.set(w.who.x, (w.who.y || 0) + w.height + w.t * .5, w.who.z).project(cam);
    w.el.style.display = spot.z > 1 || Math.abs(spot.x) > 1.1 ? 'none' : '';
    w.el.style.transform = `translate(${((spot.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - spot.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%) scale(${Math.min(1, w.t * 7).toFixed(2)})`;
    w.el.style.opacity = Math.min(1, (w.life - w.t) * 4);
  }
}

/* ---------- big messages, one after another ---------- */
const queue = []; let busy = 0;
function nextBanner() {
  const el = $('banner'), b = queue.shift(); if (!b) { busy = 0; el.classList.remove('on'); return; }
  el.replaceChildren(b.title); if (b.text) { const s = document.createElement('small'); s.textContent = b.text; el.append(s); }
  el.classList.add('on'); busy = setTimeout(() => { el.classList.remove('on'); busy = setTimeout(nextBanner, 280); }, b.time);
}
export function banner(title, text = '', time = 2600) { if (queue.length > 2) queue.shift(); queue.push({ title, text, time }); if (!busy) nextBanner(); }
export function clearBanners() { queue.length = 0; clearTimeout(busy); busy = 0; $('banner').classList.remove('on'); }
