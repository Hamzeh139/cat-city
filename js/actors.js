// The looks of everyone in the city: cats, people, dogs, birds, fish, mice and cars.
import * as THREE from './vendor/three.module.min.js';
import { Builder } from './build.js';
import { ease } from './state.js';

const joint = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const make = (parent, draw, options) => { const b = new Builder(); draw(b); const m = b.mesh(options); parent.add(m); return m; };

/* ---------- cats ---------- */
export const COATS = {
  ginger: { name: 'Ginger', base: '#f0994a', dark: '#cb6a28', belly: '#fff3e0', eye: '#8fd14f', fur: 'tabby', collar: '#3f86d6', voice: 1 },
  midnight: { name: 'Midnight', base: '#3a3745', dark: '#3a3745', belly: '#575366', eye: '#ffd93f', fur: 'plain', collar: '#e0506a', voice: .85 },
  smoky: { name: 'Smoky', base: '#98a3b1', dark: '#6a7584', belly: '#f0f3f5', eye: '#ffc23f', fur: 'tabby', collar: '#8f63c5', voice: .95 },
  patches: { name: 'Patches', base: '#fdf6ea', dark: '#ea8b40', belly: '#fffdf8', eye: '#5bb4e8', fur: 'calico', collar: '#2f9a86', voice: 1.12 },
  cocoa: { name: 'Cocoa', base: '#f2e3c9', dark: '#5f4638', belly: '#fbf1de', eye: '#4fb0f0', fur: 'points', collar: '#e0506a', voice: 1.2 },
  // From the shop
  bubblegum: { name: 'Bubblegum', price: 80, base: '#ff9ecb', dark: '#ee6aa9', belly: '#fff0f7', eye: '#6fd6e8', fur: 'tabby', collar: '#8f63c5', voice: 1.3 },
  snowtiger: { name: 'Snow Tiger', price: 120, base: '#fafaf6', dark: '#3b3f4c', belly: '#ffffff', eye: '#5bc0f0', fur: 'tabby', collar: '#3f86d6', voice: .75 },
  galaxy: { name: 'Galaxy', price: 200, base: '#5145b5', dark: '#e76fd3', belly: '#8d84e8', eye: '#7dffe0', fur: 'calico', collar: '#ffd34d', voice: 1.05 },
  golden: { name: 'Golden', price: 300, base: '#ffcb3d', dark: '#e59a10', belly: '#fff4c8', eye: '#4fae5a', fur: 'tabby', collar: '#e0506a', voice: .95 }
};
export const RIVALS = [
  { name: 'Boots', base: '#54525e', dark: '#54525e', belly: '#ffffff', eye: '#a6da55', fur: 'plain', hp: 4, voice: .9 },
  { name: 'Pepper', base: '#b5b0a5', dark: '#65625e', belly: '#f3f1ec', eye: '#f2c03a', fur: 'tabby', hp: 4, voice: 1.05 },
  { name: 'Mango', base: '#f5bb62', dark: '#df9034', belly: '#fff5df', eye: '#76bd4e', fur: 'tabby', hp: 5, voice: 1.15 },
  { name: 'Captain', base: '#faf4e9', dark: '#5f554d', belly: '#ffffff', eye: '#5fb2e6', fur: 'calico', hp: 5, voice: .8 },
  { name: 'Duchess', base: '#ecdcc1', dark: '#503b31', belly: '#fbf0dc', eye: '#62bdf5', fur: 'points', hp: 6, voice: 1.25 },
  { name: 'Tiger', base: '#d6732e', dark: '#43291a', belly: '#fdeacb', eye: '#ffd93f', fur: 'tabby', hp: 7, voice: .7 }
];

export function makeCat(c, scale = 1) {
  const root = new THREE.Group(), body = joint(root), { base, dark, belly, fur } = c;
  const points = fur === 'points', tips = points ? dark : base, socks = points ? dark : belly;
  // Fur patterns, by position on a round body (each value runs from -1 to 1)
  const torso = (x, y, z) => {
    if (y < -.55) return belly;
    if (fur === 'tabby') return y > -.3 && Math.sin(z * 12.5 + Math.abs(x) * 1.6) > .3 ? dark : base;
    if (fur === 'calico') return Math.sin(x * 3.1 + 1.2) + Math.sin(z * 4.4 + y * 2) > .8 ? dark : Math.sin(z * 5 - x * 4 + 2) > .8 ? '#423b37' : base;
    return base;
  };
  const face = (x, y, z) => {
    if (points) return z > .35 && y < .5 && Math.abs(x) < .72 ? dark : base;
    if (y < -.12 && z > .25) return belly;
    if (fur === 'tabby') return y > .32 && Math.abs(Math.sin(x * 8.5)) < .36 || Math.abs(x) > .8 && Math.sin(y * 16) > .3 ? dark : base;
    if (fur === 'calico') return x > .12 && y > -.05 ? dark : base;
    return base;
  };
  make(body, b => {
    b.ball(0, .54, -.02, .265, .265, .55, 0, 30, torso);
    b.ball(0, .56, .33, .225, .25, .24, 0, 22, (x, y, z) => z > .3 && y < .25 ? belly : points ? base : torso(x, y, z * .4));
    b.ball(0, .525, -.33, .275, .275, .27, 0, 22, (x, y, z) => torso(x, y, z * .45));
    b.ring(0, .7, .46, .185, .034, c.collar || '#444', .9, 0, 22); b.ball(0, .555, .6, .055, .055, .055, '#ffd34d', 9);
  });
  const head = joint(body, 0, .8, .56);
  make(head, b => {
    b.ball(0, .03, .04, .285, .25, .25, 0, 30, face);
    for (const s of [-1, 1]) {
      b.cone(s * .17, .285, .02, .12, .24, tips, 4, 0, Math.PI / 4, -s * .2); b.cone(s * .168, .268, .056, .072, .16, '#f5aca8', 4, 0, Math.PI / 4, -s * .2);
      b.ball(s * .066, -.055, .262, .088, .067, .064, points ? dark : belly, 12);
      b.ball(s * .117, .068, .236, .076, .082, .05, '#fffdf4', 14); b.ball(s * .117, .068, .245, .068, .074, .048, c.eye, 14);
      b.ball(s * .116, .066, .281, .03, .058, .017, '#15131a', 10); b.ball(s * .1, .097, .296, .017, .017, .01, '#ffffff', 7);
      for (const k of [-1, 0, 1]) b.box(s * .235, -.052 + k * .03, .262, .25, .007, .007, base === '#3a3745' ? '#c9c5d6' : '#fffdf5', s * .28, 0, s * k * .14);
    }
    b.ball(0, -.008, .318, .036, .025, .024, '#ea7c84', 9);
  });
  // Eyelids: shown for blinks, naps and happy purring
  const lids = make(head, b => {
    for (const s of [-1, 1]) { b.ball(s * .117, .068, .243, .082, .088, .058, points || fur === 'calico' && s > 0 ? dark : base, 14); b.box(s * .117, .05, .303, .11, .014, .012, '#2a2026', s * .3); }
  }, { shadow: false });
  lids.visible = false;
  const mouth = joint(head, 0, -.115, .34), hat = joint(head);
  const legs = [[-.14, .33], [.14, .33], [-.15, -.35], [.15, -.35]].map(([x, z]) => {
    const leg = joint(body, x, .46, z);
    make(leg, b => { b.cyl(0, -.17, 0, .082, .38, points ? dark : base, 12, 1.25); b.ball(0, -.385, .035, .098, .076, .128, socks, 12); });
    return leg;
  });
  const tail = []; let part = joint(body, 0, .64, -.52);
  for (let i = 0; i < 8; i++) {
    const c2 = points || fur === 'tabby' && i % 2 || fur !== 'plain' && i > 5 ? dark : base, r = .068 - i * .002;
    make(part, b => { b.cyl(0, 0, -.06, r, .125, c2, 10, .97, -Math.PI / 2); b.ball(0, 0, -.12, r * .97, r * .97, i === 7 ? r * 1.3 : r * .97, c2, 10); });
    tail.push(part); part = joint(part, 0, 0, -.118);
  }
  root.scale.setScalar(scale);
  return { root, body, head, lids, mouth, hat, legs, tail, phase: Math.random() * 6, blink: 2 };
}

/* mode: ground, air, climb, sit or nap. `act` holds timers that run from 1 down to 0. */
const LEGS = { air: [-1, -.8, .85, 1], sit: [.5, .5, -1.25, -1.25], nap: [1.5, 1.5, -1.5, -1.5] };
export function poseCat(cat, dt, speed, mode, time, act = {}) {
  const k = ease(dt, 14), to = (o, axis, v, rate = k) => { o[axis] += (v - o[axis]) * rate; }, run = speed > 6, resting = mode === 'sit' || mode === 'nap';
  cat.phase += dt * (2.5 + speed * 1.7);
  let pitch = 0, y = 0, nod = Math.sin(time * 1.3 + cat.blink) * .04, look = speed < .5 ? Math.sin(time * .7) * Math.sin(time * .31) * .6 : 0;
  const stride = mode === 'climb' ? .7 : Math.min(1, speed / 7) * .9, beat = run ? [0, .5, Math.PI, Math.PI + .5] : [0, Math.PI, Math.PI, 0];
  cat.legs.forEach((leg, i) => to(leg.rotation, 'x', LEGS[mode] ? LEGS[mode][i] : speed > .2 ? Math.sin(cat.phase + beat[i]) * stride : 0));
  if (mode === 'air') pitch = act.falling ? .22 : -.25;
  if (mode === 'climb') { pitch = -Math.PI / 2; y = .12; nod = -.2; }
  if (mode === 'sit') { pitch = -.5; y = -.09; nod = .45; }
  if (mode === 'nap') { y = -.275; nod = .3; look = .5; }
  if (mode === 'ground' && run) { pitch = Math.sin(cat.phase + .6) * .11; y = Math.abs(Math.sin(cat.phase * .5)) * .1; }
  if (mode === 'ground' && speed < .3) y = Math.sin(time * 2.4) * .008;
  if (act.crouch) { y = -.12; pitch = .1; nod = -.15; }
  if (act.swipe > 0) { cat.legs[1].rotation.x = -1.9 + (1 - act.swipe) * 1.5; cat.legs[0].rotation.x = -1.2 + (1 - act.swipe) * 1.1; nod += .1; }
  if (act.meow > 0) nod = -.42;
  if (act.eat > 0) nod = .3 + Math.sin(time * 22) * .16;
  to(cat.body.rotation, 'x', pitch); to(cat.body.rotation, 'z', act.lean || 0, ease(dt, 8)); to(cat.body.position, 'y', y);
  to(cat.head.rotation, 'x', nod); to(cat.head.rotation, 'y', look, ease(dt, 5));
  const lift = mode === 'climb' ? .12 : mode === 'nap' ? -.02 : run ? .1 : act.meow > 0 ? .4 : .3;
  cat.tail.forEach((part, i) => {
    to(part.rotation, 'x', i === 0 ? lift + (resting ? .1 : .5) : resting ? (i < 3 ? -.12 : .02) : lift * (i < 4 ? .85 : -.6), ease(dt, 9));
    to(part.rotation, 'y', mode === 'nap' ? .38 : mode === 'sit' ? .2 + Math.sin(time * 2 - i * .5) * .08 : Math.sin(time * 2.6 - i * .6) * .15, ease(dt, 9));
  });
  cat.blink -= dt; if (cat.blink < 0) cat.blink = 2 + Math.random() * 4;
  cat.lids.visible = cat.blink < .13 || mode === 'nap' || act.happy > 0;
}

/* ---------- things to wear, unlocked with yarn ---------- */
export const HATS = {
  none: { name: 'No hat' }, bow: { name: 'Bow', yarn: 2 }, party: { name: 'Party hat', yarn: 4 }, shades: { name: 'Shades', yarn: 7 },
  flowers: { name: 'Flowers', yarn: 10 }, wizard: { name: 'Wizard', yarn: 13 }, crown: { name: 'Crown', won: 6 },
  cowboy: { name: 'Cowboy', price: 60 }, pirate: { name: 'Pirate', price: 90 }, headphones: { name: 'Headphones', price: 100 }, unicorn: { name: 'Unicorn', price: 120 }
};
const ARC = new THREE.TorusGeometry(1, .09, 7, 20, Math.PI);
export function wear(cat, kind) {
  cat.hat.clear(); if (!HATS[kind] || kind === 'none') return;
  make(cat.hat, b => {
    if (kind === 'bow') { for (const s of [-1, 1]) b.cone(-.16 + s * .085, .31, .13, .085, .15, '#e8405e', 8, 0, 0, s * Math.PI / 2); b.ball(-.16, .31, .14, .042, .042, .042, '#ff8fa3', 9); }
    if (kind === 'party') { b.cone(0, .44, .03, .135, .36, 0, 18, 0, 0, 0, (x, y) => Math.sin(y * 19 + x * 2) > 0 ? '#5bb4e8' : '#ffd93f'); b.ball(0, .63, .03, .05, .05, .05, '#ff7f9e', 9); }
    if (kind === 'shades') { for (const s of [-1, 1]) { b.cyl(s * .12, .07, .3, .1, .03, '#1d1a26', 18, 1, Math.PI / 2); b.box(s * .255, .085, .17, .02, .03, .28, '#1d1a26', s * .28); b.box(s * .1, .1, .318, .05, .015, .005, '#8fa3c5', 0, 0, .6); } b.box(0, .09, .305, .08, .028, .025, '#1d1a26'); }
    if (kind === 'flowers') for (let i = 0; i < 11; i++) { const t = i / 11 * Math.PI * 2, x = Math.cos(t) * .215, z = .02 + Math.sin(t) * .19; b.ball(x, .235, z, .066, .05, .066, ['#ff7f9e', '#ffffff', '#ffd34d', '#b78cff'][i % 4], 8); b.ball(x * 1.12, .265, z * 1.12, .027, .027, .027, '#ffb52e', 6); }
    if (kind === 'wizard') { b.cyl(0, .275, .02, .29, .03, '#5a3fa8', 22); b.cone(0, .52, .02, .175, .5, '#6b4cc4', 16); b.cyl(0, .315, .02, .172, .06, '#ffd34d', 16, .94); for (const [x, y, z] of [[.07, .46, .11], [-.08, .52, .08], [.02, .61, .07]]) b.ball(x, y, z, .025, .025, .02, '#ffe680', 6); }
    if (kind === 'cowboy') { b.cyl(0, .275, .02, .33, .03, '#a8693a', 24); b.cyl(0, .37, .02, .19, .19, '#b97643', 18, .82); b.cyl(0, .3, .02, .195, .045, '#5f3a22', 18); b.ball(0, .3, .21, .03, .03, .015, '#ffd34d', 8); }
    if (kind === 'pirate') { b.ball(0, .3, .02, .33, .12, .17, '#2c2934', 20); b.ball(0, .36, .02, .2, .13, .15, '#2c2934', 16); b.ball(0, .34, .165, .05, .05, .025, '#fff6e6', 10); for (const s of [-1, 1]) b.box(0, .335, .18, .15, .02, .015, '#fff6e6', 0, 0, s * .6); b.cyl(-.12, .07, .3, .09, .03, '#1d1a26', 16, 1, Math.PI / 2); b.box(-.04, .17, .265, .4, .02, .015, '#1d1a26', 0, 0, -.5); }
    if (kind === 'headphones') { b.add(ARC, 0, .06, .03, .31, .31, .31, '#39425a'); for (const s of [-1, 1]) { b.cyl(s * .3, .05, .03, .11, .08, '#e0506a', 18, 1, 0, Math.PI / 2); b.cyl(s * .35, .05, .03, .06, .03, '#ffd34d', 14, 1, 0, Math.PI / 2); } }
    if (kind === 'unicorn') { b.cone(0, .4, .17, .055, .36, 0, 14, .35, 0, 0, (x, y) => Math.sin(y * 26 + x * 3) > 0 ? '#ffd34d' : '#fff3c4'); for (const [x, c] of [[-.12, '#ff7fb0'], [-.06, '#ffd34d'], [.06, '#7fd6f5'], [.12, '#b78cff']]) b.ball(x, .25, .13, .05, .045, .05, c, 9); }
    if (kind === 'crown') { b.cyl(0, .3, .02, .155, .1, '#ffcf3f', 16, 1.08); for (let i = 0; i < 7; i++) { const t = i / 7 * Math.PI * 2; b.cone(Math.cos(t) * .145, .4, .02 + Math.sin(t) * .145, .045, .13, '#ffcf3f', 5); b.ball(Math.cos(t) * .16, .3, .02 + Math.sin(t) * .16, .024, .024, .024, i % 2 ? '#e8405e' : '#3fa7e8', 6); } }
  });
}

/* ---------- people ---------- */
const SKIN = ['#f5cdaa', '#cf966a', '#8f5f40', '#ecba92', '#6f4832'], SHIRT = ['#e0503f', '#2f9a86', '#f0a63a', '#5a7fd0', '#9a68b8', '#f090aa', '#fff6e6', '#4aa3c7'];
const TROUSERS = ['#3f4d68', '#73604f', '#335550', '#8d7d66'], HAIR = ['#33261f', '#70472b', '#e0ad5c', '#9a9a9a', '#a3492c'];
const SMILE = new THREE.TorusGeometry(1, .2, 5, 9, Math.PI);
export function makePerson(i, apron = false) {
  const root = new THREE.Group(), skin = SKIN[i % 5], shirt = SHIRT[i % 8], legs = TROUSERS[i % 4], hair = HAIR[(i * 3) % 5], torso = joint(root, 0, .9, 0);
  make(torso, b => {
    b.cyl(0, .38, 0, .3, .8, shirt, 12, .8); b.ball(0, .77, 0, .245, .12, .2, shirt, 12); b.ball(0, 1.09, 0, .235, .26, .235, skin, 18); b.ball(0, 1.17, -.05, .255, .24, .235, hair, 16);
    for (const s of [-1, 1]) { b.ball(s * .085, 1.1, .218, .03, .038, .02, '#1d1a20', 7); b.ball(s * .15, 1.03, .175, .045, .03, .03, '#f2a08c', 7); }
    b.add(SMILE, 0, 1.035, .212, .06, .045, .06, '#a3483c', .25, 0, Math.PI);
    if (apron) { b.box(0, .3, .22, .44, .72, .16, '#fff6e6'); b.cyl(0, 1.38, 0, .25, .2, '#fff6e6', 14, 1.15); }
    else if (i % 4 === 0) { b.cyl(0, 1.33, 0, .27, .16, shirt, 14); b.box(0, 1.27, .26, .36, .04, .24, shirt); }
    else if (i % 4 === 1) b.ball(0, .96, -.2, .21, .36, .12, hair, 12);
    else if (i % 4 === 2) b.ball(0, 1.42, -.08, .12, .12, .12, hair, 10);
    if (i % 5 === 1) b.box(0, .4, -.32, .4, .5, .2, '#e0708f');
  });
  const limb = (parent, x, y, len, r, color, end, foot) => { const g = joint(parent, x, y); make(g, b => { b.cyl(0, -len / 2, 0, r, len, color, 9, 1.12); b.ball(0, -len, foot ? .05 : 0, r * 1.2, r, foot ? r * 1.8 : r * 1.1, end, 9); }); return g; };
  const L = [-1, 1].map(s => limb(root, s * .13, .92, .84, .11, legs, '#3f3532', true)), A = [-1, 1].map(s => limb(torso, s * .345, .7, .64, .08, shirt, skin, false));
  root.scale.setScalar(i % 5 === 4 && !apron ? .74 : 1 + (i % 3) * .05);
  return { root, torso, legs: L, arms: A };
}

/* ---------- animals ---------- */
export function makeDog(i) {
  const [coat, dark] = [['#c4935c', '#86592f'], ['#f7efdf', '#a37c52'], ['#74523c', '#45301f']][i % 3], root = new THREE.Group();
  make(root, b => {
    b.ball(0, .82, -.05, .33, .34, .74, coat, 18); b.ball(0, .9, .42, .29, .33, .34, coat, 16); b.ring(0, 1.02, .56, .23, .04, '#e0506a', .9, 0, 18);
    b.ball(0, 1.2, .74, .3, .29, .3, coat, 18); b.ball(0, 1.1, 1.02, .17, .14, .24, i % 3 === 1 ? '#fff' : dark, 14); b.ball(0, 1.18, 1.22, .07, .055, .05, '#1b181d', 9); b.ball(0, .98, 1.1, .075, .03, .14, '#f07f8f', 9);
    for (const s of [-1, 1]) { b.ball(s * .3, 1.16, .68, .075, .25, .15, dark, 10); b.ball(s * .12, 1.29, .98, .05, .055, .03, '#1b181d', 9); b.ball(s * .11, 1.31, 1.005, .015, .015, .01, '#fff', 5); }
  });
  const legs = [[-.2, .42], [.2, .42], [-.2, -.52], [.2, -.52]].map(([x, z]) => { const g = joint(root, x, .7, z); make(g, b => { b.cyl(0, -.3, 0, .095, .62, coat, 10, 1.15); b.ball(0, -.61, .05, .125, .09, .17, dark, 9); }); return g; });
  const tail = joint(root, 0, 1.02, -.7); make(tail, b => { b.cyl(0, .22, -.06, .07, .5, dark, 9, .6, -.3); b.ball(0, .46, -.13, .06, .08, .06, dark, 8); });
  return { root, legs, tail };
}
const winged = (root, x, y, draw) => [-1, 1].map(s => { const g = joint(root, s * x, y); make(g, b => draw(b, s)); return g; });
export function paintBird(b, i) {
  const c = ['#98a5b6', '#c3cad3', '#8290a1', '#b59a85'][i % 4];
  b.ball(0, .25, 0, .15, .15, .25, c, 12); b.ball(0, .3, .14, .1, .13, .1, '#6f8f88', 10); b.ball(0, .45, .18, .1, .1, .1, '#61798c', 12); b.cone(0, .44, .31, .03, .1, '#f0a63a', 6, Math.PI / 2); b.box(0, .27, -.28, .13, .03, .24, '#5f6975');
  for (const s of [-1, 1]) { b.ball(s * .085, .47, .23, .02, .02, .02, '#ff6a3a', 6); b.box(s * .05, .06, 0, .02, .14, .02, '#f0903f'); b.box(s * .05, .01, .03, .06, .015, .09, '#f0903f'); }
}
export function makeBird(i) {
  const root = new THREE.Group(), c = ['#98a5b6', '#c3cad3', '#8290a1', '#b59a85'][i % 4]; make(root, b => paintBird(b, i));
  return { root, wings: winged(root, .1, .32, (b, s) => { b.box(s * .2, 0, -.02, .4, .03, .24, c); b.box(s * .45, 0, -.05, .16, .025, .16, '#5f6975'); }) };
}
const KOI = ['#ff8c42', '#ffd166', '#f2605c', '#f4f7f7'];
export function paintFish(b, i, tail = true) {
  b.ball(0, 0, 0, .12, .15, .32, 0, 14, (x, y, z) => i % 4 === 3 && Math.sin(z * 6 + x * 3) > .4 ? '#ff7a3d' : y < -.4 ? '#fff3e0' : KOI[i % 4]); b.box(0, .15, -.02, .025, .12, .2, '#fff0d0'); for (const s of [-1, 1]) { b.ball(s * .098, .045, .2, .032, .032, .032, '#1b181d', 7); b.box(s * .14, -.03, .06, .12, .02, .09, '#fff0d0', 0, 0, -s * .5); }
  if (tail) { b.box(0, .06, -.4, .025, .16, .18, '#fff0d0', 0, -.5); b.box(0, -.06, -.4, .025, .16, .18, '#fff0d0', 0, .5); }
}
export function makeFish(i, still = false) {
  const root = new THREE.Group(); make(root, b => paintFish(b, i, still)); const tail = joint(root, 0, 0, -.28);
  if (!still) make(tail, b => { b.box(0, .06, -.1, .025, .16, .2, '#fff0d0', 0, -.5); b.box(0, -.06, -.1, .025, .16, .2, '#fff0d0', 0, .5); });
  return { root, tail };
}
export function paintMouse(b, i) {
  const c = ['#a79c94', '#d5ccc2', '#8a7566'][i % 3]; b.ball(0, .13, 0, .11, .12, .19, c, 12); b.ball(0, .15, .17, .085, .08, .11, c, 12); b.ball(0, .145, .285, .022, .02, .02, '#f0889a', 6);
  for (const s of [-1, 1]) { b.ball(s * .075, .235, .13, .055, .06, .02, '#f2b3b3', 9); b.ball(s * .045, .185, .245, .016, .018, .014, '#17141a', 6); b.ball(s * .07, .03, .08, .03, .025, .05, '#f0a8a8', 6); b.ball(s * .07, .03, -.09, .03, .025, .05, '#f0a8a8', 6); }
}
export function makeMouse(i) {
  const root = new THREE.Group(); make(root, b => paintMouse(b, i)); const tail = joint(root, 0, .1, -.17); make(tail, b => b.cyl(0, .02, -.16, .013, .34, '#f0a8a8', 5, 1, Math.PI / 2 - .1)); return { root, tail };
}

/* ---------- things ---------- */
export function makeCar(i) {
  const color = ['#e0503f', '#f3bb52', '#4a93c2', '#f8f1e3', '#5bab82', '#eb91a5', '#8f7fd0'][i % 7], van = i % 4 === 3, root = new THREE.Group(), y = van ? 1.72 : 1.42, len = van ? 3.3 : 2.2, z = van ? -.45 : -.25, top = van ? 2.36 : 1.86;
  make(root, b => {
    b.box(0, .72, 0, 2.05, .66, 4.4, color); b.box(0, .98, 0, 1.95, .16, 4.2, color); b.box(0, .42, 0, 2.1, .16, 4.5, '#3d4249'); b.box(0, y, z, 1.8, van ? 1.2 : .74, len, '#4f7284');
    b.box(0, top - .07, z, 1.9, .14, len + .05, color); for (const u of [-1, 1]) for (const v of [-1, 0, 1]) b.box(u * .9, y, z + v * (len / 2 - .05), .09, van ? 1.2 : .74, .12, color);
    for (const u of [-1, 1]) {
      for (const v of [-1.4, 1.4]) { b.cyl(u * .96, .42, v, .42, .28, '#2b2d33', 16, 1, 0, Math.PI / 2); b.cyl(u * 1.09, .42, v, .22, .06, '#dfe3e5', 12, 1, 0, Math.PI / 2); }
      b.ball(u * .72, .82, 2.19, .19, .15, .07, '#fff5c4', 10); b.box(u * .75, .84, -2.21, .34, .18, .05, '#c23a3a'); b.box(u * 1.05, 1.12, .75, .16, .12, .1, color);
    }
    b.box(0, .62, 2.22, .7, .16, .04, '#2b2d33');
  });
  return { root, top };
}
export const POTS = ['#d2693f', '#5b9bc7', '#e6b04a', '#c96a8c'];
export function makePot(i) {
  const root = new THREE.Group(), c = POTS[i % 4];
  make(root, b => {
    b.cyl(0, .17, 0, .15, .34, c, 12, 1.4); b.cyl(0, .35, 0, .23, .07, c, 12); b.disc(0, .388, 0, .2, '#5a4030', 12);
    for (const [x, z, h] of [[0, 0, .36], [.09, .05, .26], [-.08, .06, .28], [0, -.1, .24]]) { b.cyl(x, .38 + h / 2, z, .014, h, '#4f9142', 4); b.ball(x, .4 + h, z, .085, .06, .085, ['#ff7f96', '#ffd34d', '#ffffff', '#b78cff'][(i + (x > 0 ? 1 : 0)) % 4], 8); b.ball(x, .45 + h, z, .035, .025, .035, '#ffb52e', 6); }
  });
  return root;
}
export function makeBall() { const root = new THREE.Group(); make(root, b => b.ball(0, 0, 0, .42, .42, .42, 0, 26, (x, y, z) => { const s = Math.sin(x * 5) * Math.sin(y * 5 + 1) * Math.sin(z * 5 + 2); return s > .25 ? '#3a3f4c' : '#fffaf0'; })); return root; }
export function makeYarn() {
  const root = new THREE.Group();
  make(root, b => { b.ball(0, 0, 0, .34, .34, .34, 0, 22, (x, y, z) => Math.sin(x * 16 + y * 9) > 0 ? '#f0528f' : '#ff94bc'); for (let i = 0; i < 4; i++) b.ring(0, 0, 0, .335, .026, i % 2 ? '#d13a76' : '#ffb3cf', i * .8, i * 1.3, 24); });
  return root;
}
