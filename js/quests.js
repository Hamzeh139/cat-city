// The list of challenges, the arrow that points to the next one, the map and the counters.
import * as THREE from './vendor/three.module.min.js';
import { P, S, G, MAX_HP, hooks, save, dist, heading, angle } from './state.js';
import { LAYOUT, PITCH, trees, ponds, napSpots, yarnSpots } from './world.js';
import { people, cars } from './town.js';
import { birds, fish, mice, dogs } from './critters.js';
import { pots, yarn } from './props.js';
import { rivals, fight } from './rivals.js';
import { look } from './controls.js';
import { banner, puff } from './fx.js';
import { sfx } from './audio.js';
import { checkRewards } from './rewards.js';

const $ = id => document.getElementById(id);
const theirs = () => rivals.filter(r => !r.won).map(r => r.t), hidden = () => yarn.filter(y => !y.found);
// have: how many so far. from: what the arrow can point at. up: how high above it the arrow floats.
export const QUESTS = [
  { icon: '😺', text: 'Meow at 3 people or dogs', have: () => S.meows, need: 3, from: () => people.filter(h => h.wait <= 0), up: 3 },
  { icon: '🌳', text: 'Climb to the top of a tree', have: () => S.trees.length, need: 1, from: () => trees, up: 3.4 },
  { icon: '🐟', text: 'Catch 2 fish to eat', have: () => S.fish, need: 2, from: () => fish.filter(f => f.gone <= 0), up: 1.7 },
  { icon: '🪴', text: 'Knock over 3 flower pots', have: () => S.pots, need: 3, from: () => pots.filter(p => p.state === 'still' && p.y < 1.8), up: 1.7 },
  { icon: '🐦', text: 'Sneak up slowly and catch a bird', have: () => S.birds, need: 1, from: () => birds.filter(b => b.state === 'peck'), up: 1.6 },
  { icon: '🚩', text: 'Win a territory from a rival cat', have: () => S.won.length, need: 1, from: theirs, up: 5 },
  { icon: '🚗', text: 'Jump on a car and take a ride', have: () => S.rides, need: 1, from: () => cars, up: 3.2 },
  { icon: '📦', text: 'Sit in a cardboard box', have: () => S.naps, need: 1, from: () => napSpots, up: 1.7 },
  { icon: '🐭', text: 'Chase and catch a mouse', have: () => S.mice, need: 1, from: () => mice, up: 1.4 },
  { icon: '🧶', text: 'Find 4 balls of yarn up high', have: () => S.yarn.length, need: 4, from: hidden, up: 1.5 },
  { icon: '👑', text: 'Win all 6 territories', have: () => S.won.length, need: 6, from: theirs, up: 5 },
  { icon: '🧶', text: 'Find every ball of yarn', have: () => S.yarn.length, get need() { return yarnSpots.length; }, from: hidden, up: 1.5 }
];

// Drawn as shapes, because some devices turn a typed heart into a picture that cannot be greyed out.
const heart = full => `<svg class="heart${full ? '' : ' no'}" viewBox="0 0 24 22"><path d="M12 21C5 15 1 11 1 6.5A5.5 5.5 0 0 1 12 4a5.5 5.5 0 0 1 11 2.5C23 11 19 15 12 21z"/></svg>`;
const heartsFor = (have, all) => Array.from({ length: all }, (_, i) => heart(i < have)).join('');
let drawn = '';
export function drawHud() {
  const q = QUESTS[S.quest], hearts = heartsFor(P.hp, MAX_HP);
  const counts = [['🐟', S.fish], ['🐦', S.birds], ['🐭', S.mice], ['🧶', S.yarn.length + '/' + yarnSpots.length], ['🚩', S.won.length + '/6']].map(([i, n]) => `<span>${i} ${n}</span>`).join('') + `<span><i class="coin"></i>${S.coins}</span>`;
  const quest = q ? `<b>${q.icon}</b><span>${q.text}<small>${'●'.repeat(q.need > 6 ? 0 : Math.min(q.have(), q.need))}${q.need > 6 ? q.have() + ' of ' + q.need : '<i>' + '●'.repeat(Math.max(0, q.need - q.have())) + '</i>'}</small></span>` : '<b>👑</b><span>You rule Cat City!<small>Play any way you like</small></span>';
  if (hearts + counts + quest === drawn) return; drawn = hearts + counts + quest;
  $('hearts').innerHTML = hearts; $('counts').innerHTML = counts; $('quest').innerHTML = quest;
}
hooks.progress = () => {
  let done = false; while (S.quest < QUESTS.length && QUESTS[S.quest].have() >= QUESTS[S.quest].need) { S.quest++; done = true; }
  if (done && G.playing) {
    setTimeout(() => { const next = QUESTS[S.quest]; sfx.win(); puff(P.x, P.y + 1, P.z, ['#ff5d7d', '#ffd93f', '#5bd1ff', '#9dff7a', '#c78bff'], { n: 36, speed: 4, up: 6, size: .13, life: 1.6, gravity: 5 }); banner('You did it!', next ? 'Next: ' + next.text : 'That was the last challenge. The city is yours!', 3000); }, 650);
  }
  checkRewards(); save(); drawHud();
};

/* ---------- the bouncing arrow ---------- */
let arrow, target = null, search = 0; const spot = new THREE.Vector3();
export function buildArrow(scene) {
  arrow = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: '#ffd31f', fog: false }), dark = new THREE.MeshBasicMaterial({ color: '#4a2f1e', side: THREE.BackSide, fog: false }), g = new THREE.ConeGeometry(.34, .7, 4).rotateX(Math.PI);
  const edge = new THREE.Mesh(g, dark); edge.scale.setScalar(1.22); arrow.add(new THREE.Mesh(g, m), edge); scene.add(arrow);
}
export function updateArrow(dt, cam) {
  const q = QUESTS[S.quest], aim = $('aim'); search -= dt;
  if (search < 0) { search = .25; let best = null, least = 1e9; if (q) for (const o of q.from()) { const d = dist(o, P) * (o === target ? .7 : 1); if (d < least) { least = d; best = o; } } target = best; }
  if (!q || !target || fight.foe || !G.playing) { arrow.visible = false; aim.style.display = 'none'; return; }
  const away = dist(target, P), size = Math.max(1, away / 17), isTree = 'leafY' in target;
  const y = (isTree ? target.top - 2 : target.y || 0) + q.up + size * .3 + Math.sin(G.time * 5) * .16;
  arrow.visible = true; arrow.position.set(target.x, y, target.z); arrow.rotation.y = G.time * 2; arrow.scale.setScalar(size);
  // When it is off the screen, an arrow at the edge shows which way to turn
  spot.copy(arrow.position).project(cam); const showing = spot.z < 1 && Math.abs(spot.x) < .96 && Math.abs(spot.y) < 1;
  aim.style.display = showing ? 'none' : 'flex'; if (showing) return;
  const a = -angle(heading(P, target) - look.yaw), x = Math.sin(a), up = Math.cos(a); aim.style.transform = `translate(${(x * Math.min(innerWidth * .36, 420)).toFixed(0)}px,${(-up * innerHeight * .27).toFixed(0)}px) rotate(${(a * 180 / Math.PI).toFixed(0)}deg)`;
}

/* ---------- the map ---------- */
const SCALE = 2, SIZE = 460, city = document.createElement('canvas'); let map, wait = 0;
export function buildMap() {
  city.width = city.height = SIZE; const g = city.getContext('2d'), c = SIZE / 2; g.fillStyle = '#5d9b4b'; g.fillRect(0, 0, SIZE, SIZE); g.fillStyle = '#8b9099'; g.fillRect(5, 5, SIZE - 10, SIZE - 10);
  LAYOUT.forEach((row, j) => row.forEach((kind, i) => { g.fillStyle = { house: '#f0c39a', shop: '#ee9b86', tower: '#b7c7d0', plaza: '#ecd9b0', market: '#ecd9b0' }[kind] || '#93c868'; g.beginPath(); g.roundRect ? g.roundRect(c + ((i - 2) * PITCH - 16) * SCALE, c + ((j - 2) * PITCH - 16) * SCALE, 64, 64, 8) : g.rect(c + ((i - 2) * PITCH - 16) * SCALE, c + ((j - 2) * PITCH - 16) * SCALE, 64, 64); g.fill(); }));
  g.fillStyle = '#43a9cb'; for (const p of ponds) { g.beginPath(); g.arc(c + p.x * SCALE, c + p.z * SCALE, p.r * SCALE, 0, 7); g.fill(); } g.fillStyle = '#4f9142'; for (const t of trees) { g.beginPath(); g.arc(c + t.x * SCALE, c + t.z * SCALE, 3.6, 0, 7); g.fill(); }
  map = $('map').getContext('2d');
}
export function updateMap(dt) {
  wait -= dt; if (wait > 0) return; wait = .07; const turned = look.yaw - Math.PI, zoom = 1.15, cos = Math.cos(turned), sin = Math.sin(turned);
  map.setTransform(1, 0, 0, 1, 0, 0); map.fillStyle = '#86b562'; map.fillRect(0, 0, 256, 256); map.translate(128, 128); map.rotate(turned); map.scale(zoom, zoom); map.drawImage(city, -SIZE / 2 - P.x * SCALE, -SIZE / 2 - P.z * SCALE); map.setTransform(1, 0, 0, 1, 128, 128);
  const dot = (o, color, r, always) => { const a = (o.x - P.x) * SCALE * zoom, b = (o.z - P.z) * SCALE * zoom; let x = a * cos - b * sin, y = a * sin + b * cos; const m = Math.hypot(x, y); if (m > 106) { if (!always) return; x *= 106 / m; y *= 106 / m; } map.beginPath(); map.arc(x, y, r, 0, 7); map.fillStyle = color; map.fill(); map.lineWidth = 3; map.strokeStyle = '#fff6e6'; map.stroke(); };
  for (const d of dogs) dot(d, '#8a5c37', 6); for (const r of rivals) dot(r.t, r.won ? '#25a893' : '#e0503f', 10); if (target && !fight.foe) dot(target, '#ffc400', 11, true);
  map.rotate(look.yaw - P.yaw); map.beginPath(); map.moveTo(0, -18); map.lineTo(13, 14); map.lineTo(0, 7); map.lineTo(-13, 14); map.closePath(); map.fillStyle = '#4a2f1e'; map.strokeStyle = '#fff6e6'; map.lineWidth = 5; map.stroke(); map.fill();
}
export function updateFoe() {
  const el = $('foe'), f = fight.foe, text = f ? f.name + '|' + f.hp : ''; if (el.dataset.was === text) return; el.dataset.was = text; el.hidden = !f;
  if (f) el.innerHTML = `${f.name} <span>${heartsFor(f.hp, f.full)}</span>`;
}
