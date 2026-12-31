// Coins, achievements, the daily present and the shop. Coins are only ever earned by playing.
import * as THREE from './vendor/three.module.min.js';
import { P, S, G, hooks, save } from './state.js';
import { trees, yarnSpots, LAYOUT, PITCH } from './world.js';
import { COATS, HATS, makeCat, poseCat, wear } from './actors.js';
import { pop, puff } from './fx.js';
import { sfx } from './audio.js';
import { dressCat } from './player.js';

const $ = id => document.getElementById(id);
const make = (tag, className = '', text = '') => { const e = document.createElement(tag); e.className = className; e.textContent = text; return e; };

/* ---------- what things pay ---------- */
const PAY = { meows: 1, fish: 2, birds: 3, mice: 3, pots: 1, rides: 2, naps: 1, trees: 3, yarn: 10, won: 30, quest: 20 };
const STAR_PAY = [10, 25, 60], PRESENT = 25;
const amount = key => Array.isArray(S[key]) ? S[key].length : S[key];

/* ---------- achievements: three stars each ---------- */
export const ACHIEVEMENTS = [
  { id: 'meows', icon: '😺', name: 'Chatterbox', text: 'Meow at people and dogs', goals: [5, 25, 100] },
  { id: 'fish', icon: '🐟', name: 'Fish fan', text: 'Eat fish', goals: [3, 15, 50] },
  { id: 'steals', icon: '🥷', name: 'Fish thief', text: 'Steal fish from the market', goals: [1, 5, 20] },
  { id: 'birds', icon: '🐦', name: 'Silent paws', text: 'Catch birds', goals: [1, 8, 25] },
  { id: 'mice', icon: '🐭', name: 'Mouse chaser', text: 'Catch mice', goals: [1, 8, 25] },
  { id: 'pots', icon: '🪴', name: 'Oops!', text: 'Knock over flower pots', goals: [5, 20, 60] },
  { id: 'trees', icon: '🌳', name: 'Tree climber', text: 'Climb different trees', get goals() { return [3, 15, trees.length]; } },
  { id: 'yarn', icon: '🧶', name: 'Yarn hunter', text: 'Find balls of yarn', get goals() { return [3, 8, yarnSpots.length]; } },
  { id: 'won', icon: '🚩', name: 'Top cat', text: 'Win territories', goals: [1, 3, 6] },
  { id: 'rides', icon: '🚗', name: 'Road trip', text: 'Ride on cars', goals: [1, 5, 20] },
  { id: 'naps', icon: '📦', name: 'Box inspector', text: 'Sit in cardboard boxes', goals: [1, 5, 15] },
  { id: 'bounces', icon: '🤸', name: 'Boing!', text: 'Bounce on trampolines', goals: [5, 25, 100] },
  { id: 'kicks', icon: '⚽', name: 'Football star', text: 'Kick a ball', goals: [5, 25, 100] },
  { id: 'visited', icon: '🗺️', name: 'Explorer', text: 'Visit parts of the city', goals: [5, 15, LAYOUT.length * LAYOUT[0].length] },
  { id: 'owned', icon: '🛍️', name: 'Collector', text: 'Get things from the shop', get goals() { return [1, 4, SHOP.length]; } }
];
export const STARS = ACHIEVEMENTS.length * 3;

/* ---------- the shop ---------- */
export const TRAILS = {
  bubbles: { name: 'Bubbles', price: 50, colors: ['#8fdcf0', '#d8f6ff', '#5bb4e8'], gravity: -2 },
  hearts: { name: 'Pink sparkle', price: 50, colors: ['#ff7fb0', '#ffc2da', '#ffffff'], gravity: .5 },
  fire: { name: 'Fire', price: 100, colors: ['#ff5a2e', '#ffb02e', '#ffe45c'], gravity: -3 },
  rainbow: { name: 'Rainbow', price: 150, colors: ['#ff5d5d', '#ffa53f', '#ffe14d', '#6fdc6f', '#5bb4ff', '#b57bff'], gravity: .3 }
};
const priced = (kind, list) => Object.entries(list).filter(([, v]) => v.price).map(([key, v]) => ({ id: kind + ':' + key, kind, key, ...v }));
export const SHOP = [...priced('coat', COATS), ...priced('hat', HATS), ...priced('trail', TRAILS)];
export const owns = (kind, key) => S.owned.includes(kind + ':' + key);
export function choose(item) {
  if (item.kind === 'coat') { S.coat = item.key; dressCat(); }
  if (item.kind === 'hat') { S.hat = S.hat === item.key ? 'none' : item.key; wear(P.cat, S.hat); }
  if (item.kind === 'trail') S.trail = S.trail === item.key ? 'none' : item.key;
  save();
}
export function buy(item) {
  if (S.owned.includes(item.id) || S.coins < item.price) return false;
  S.coins -= item.price; S.owned.push(item.id); choose(item); sfx.win(); hooks.progress(); return true;
}

/* ---------- earning ---------- */
let before = null;
const snapshot = () => { before = {}; for (const k in PAY) before[k] = amount(k); };
function newStars() {
  const list = [];
  for (const a of ACHIEVEMENTS) a.goals.forEach((goal, i) => { const id = a.id + (i + 1); if (amount(a.id) >= goal && !S.stars.includes(id)) { S.stars.push(id); S.coins += STAR_PAY[i]; list.push({ a, i }); } });
  return list;
}
// Runs whenever anything is counted, and pays for whatever is new.
export function checkRewards() {
  if (!before) snapshot();
  let coins = 0; for (const k in PAY) coins += Math.max(0, amount(k) - before[k]) * PAY[k];
  snapshot(); S.coins += coins; if (coins && G.playing) pop(`+${coins} coin${coins > 1 ? 's' : ''}`, P, 2.5, 1.6);
  for (const { a, i } of newStars()) toast(a.icon, a.name, ['First star', 'Second star', 'All three stars!'][i], STAR_PAY[i], i === 2);
}
// The first time this version runs, stars already earned are paid in one go. Needs the city to be built first.
export function startRewards() { if (S.rewards) return; S.rewards = true; const n = newStars().length; S.coins += S.quest * PAY.quest; if (n) toast('🏆', 'Achievements are here!', `You already have ${n} star${n > 1 ? 's' : ''}`, S.coins); save(); }

const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
export function dailyPresent() { if (S.present === today()) return; S.present = today(); S.coins += PRESENT; save(); toast('🎁', 'Daily present', 'Come and play again any day', PRESENT); }

export function updateRewards() {
  const i = Math.round(P.x / PITCH) + 2, j = Math.round(P.z / PITCH) + 2, id = j * 5 + i;
  if (LAYOUT[j]?.[i] && !S.visited.includes(id)) { S.visited.push(id); hooks.progress(); }
  nextToast();
}

/* ---------- little cards that slide in while playing ---------- */
const waiting = []; let showing = false;
function toast(icon, title, text, coins, big = false) { waiting.push({ icon, title, text, coins, big }); }
function nextToast() {
  if (showing || !waiting.length) return; showing = true; const t = waiting.shift(), el = $('toast'), words = make('span', '', t.title);
  words.append(make('small', '', t.text)); const pay = make('em', '', '+' + t.coins); pay.prepend(make('i', 'coin')); el.replaceChildren(make('b', '', t.icon), words, pay); el.classList.add('on'); sfx.coin();
  if (t.big) { sfx.win(); puff(P.x, P.y + 1, P.z, ['#ffd93f', '#fff3b8', '#ff9d4d'], { n: 40, speed: 5, up: 6, size: .14, life: 1.6, gravity: 5 }); }
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => { showing = false; }, 350); }, 2700);
}

/* ---------- the rewards screen ---------- */
let tab = 'stars', pictures = null;
// Photographs a real cat in each coat and hat, once, for the shop shelves.
function takePictures() {
  pictures = {};
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 20), sun = new THREE.DirectionalLight('#fff0d0', 2.4); r.setSize(220, 220, false);
    sun.position.set(3, 5, 5); scene.add(new THREE.HemisphereLight('#eaf6ff', '#c9bd92', 2), sun); cam.position.set(.2, 1.15, 3.7); cam.lookAt(.05, .84, .3);
    for (const item of SHOP) {
      if (item.kind === 'trail') continue; const cat = makeCat(item.kind === 'coat' ? item : COATS.ginger); if (item.kind === 'hat') wear(cat, item.key);
      for (let i = 0; i < 90; i++) poseCat(cat, 1 / 60, 0, 'ground', 1.2); cat.lids.visible = false; cat.head.rotation.set(0, 0, 0); cat.root.rotation.y = .3; scene.add(cat.root); r.render(scene, cam); pictures[item.id] = r.domElement.toDataURL(); scene.remove(cat.root); cat.root.traverse(o => o.geometry?.dispose());
    }
    r.dispose(); r.forceContextLoss();
  } catch { /* no pictures, the names still work */ }
}
function achievementCard(a) {
  const goals = a.goals, have = amount(a.id), stars = goals.filter((_, i) => S.stars.includes(a.id + (i + 1))).length, goal = goals[Math.min(stars, 2)], card = make('div', 'award' + (stars === 3 ? ' full' : '')), words = make('div'), bar = make('div', 'bar'), fill = make('div'), top = make('p', 'stars');
  for (let i = 0; i < 3; i++) top.append(make('span', i < stars ? 'got' : '', '★')); top.setAttribute('aria-label', stars + ' of 3 stars');
  fill.style.width = Math.min(100, have / goal * 100) + '%'; bar.append(fill); words.append(make('h3', '', a.name), make('p', '', a.text), bar);
  const side = make('div', 'side2'); side.append(top, make('small', '', stars === 3 ? 'Done!' : `${have} of ${goal}`)); card.append(make('b', '', a.icon), words, side); return card;
}
function shopCard(item) {
  const mine = S.owned.includes(item.id), on = S[item.kind] === item.key, short = item.price - S.coins, card = make('div', 'item' + (on ? ' on' : '')), b = make('button');
  if (item.kind === 'trail') { const p = make('div', 'dots'); for (const c of [...item.colors, ...item.colors].slice(0, 6)) { const d = make('i'); d.style.background = c; p.append(d); } card.append(p); } else if (pictures[item.id]) { const img = make('img'); img.src = pictures[item.id]; img.alt = ''; card.append(img); }
  if (mine) b.textContent = on ? item.kind === 'coat' ? 'Wearing' : 'Take off' : 'Use'; else { b.append(make('i', 'coin'), String(item.price)); if (short > 0) b.disabled = true; }
  b.setAttribute('aria-label', mine ? `${b.textContent}: ${item.name}` : `Buy ${item.name} for ${item.price} coins`);
  b.onclick = () => { if (mine) { if (on && item.kind === 'coat') return; choose(item); sfx.coin(); } else if (!buy(item)) return; drawRewards(); };
  card.append(make('h3', '', item.name), b, make('small', '', mine ? '' : short > 0 ? `${short} more to go` : 'You can get this!')); return card;
}
export function drawRewards(which = tab) {
  tab = which; if (tab === 'shop' && !pictures) takePictures();
  $('purse').textContent = S.coins; $('tabStars').textContent = `Achievements ${S.stars.length}/${STARS}`;
  $('tabStars').setAttribute('aria-pressed', tab === 'stars'); $('tabShop').setAttribute('aria-pressed', tab === 'shop');
  const list = $('shelf'), at = list.dataset.tab === tab ? list.scrollTop : 0; list.dataset.tab = tab; list.className = tab;
  list.replaceChildren(...(tab === 'stars' ? ACHIEVEMENTS.map(achievementCard) : SHOP.map(shopCard))); list.scrollTop = at;
}
