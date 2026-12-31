// Builds the city, and answers the two questions movement needs: what is under me, and what is in my way?
import { Builder, GLOW } from './build.js';

export const PITCH = 44;   // distance between the middles of two blocks
export const LOT = 16;     // half a block, sidewalk included
export const EDGE = 109.5; // how far out anyone can go
export const LAYOUT = [
  ['tower', 'house', 'play', 'shop', 'tower'],
  ['house', 'shop', 'plaza', 'grove', 'house'],
  ['shop', 'house', 'park', 'market', 'lagoon'],
  ['grove', 'tower', 'house', 'shop', 'house'],
  ['tower', 'shop', 'house', 'grove', 'tower']
];

/* Filled in while building, then used by the rest of the game. */
export const boxes = [], trees = [], ponds = [], territories = [], yarnSpots = [], birdSites = [], mouseHoles = [],
  potSpots = [], napSpots = [], ballSpots = [], stallFish = [], keepers = [];

// A fixed sequence of "random" numbers, so the city is the same every time.
let seed = 77;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const some = list => list[Math.floor(rnd() * list.length)];

/* ---------- solid things ---------- */
const CELL = 11, grid = new Map(), cellKey = (i, j) => i * 1000 + j, none = [];
function solid(x, z, w, d, top, extra) {
  const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top, ...extra };
  boxes.push(b);
  for (let i = Math.floor((b.x0 - 1) / CELL); i <= Math.floor((b.x1 + 1) / CELL); i++)
    for (let j = Math.floor((b.z0 - 1) / CELL); j <= Math.floor((b.z1 + 1) / CELL); j++) {
      const k = cellKey(i, j);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(b);
    }
  return b;
}
// A thin ledge you can jump up through and land on.
const ledge = (x, z, w, d, top) => solid(x, z, w, d, top, { thin: true });
const near = (x, z) => grid.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL))) || none;

/* ---------- colours ---------- */
const WALLS = ['#f8d2a4', '#f0936f', '#fdebcb', '#92cbbb', '#f3bb52', '#bfdbea', '#eca0ab', '#c0acd9'];
const ROOFS = ['#b9543f', '#41728a', '#80506a', '#3f806d'];
const LEAVES = [['#6fb24d', '#4f9142', '#97d05f'], ['#8abd4b', '#669e3e', '#b0db69'], ['#4fa364', '#3a8354', '#78c37e']];
const BLOSSOM = ['#f7b7cd', '#ea8fb0', '#fdd9e5'];
const PETALS = ['#ffd34d', '#ff7f96', '#ffffff', '#b78cff', '#ff9d4d'];
const FRAME = '#fff7e8', GLASS = '#78a9c4', LIT = '#ffd27a', WOOD = '#b9824e', DARKWOOD = '#8a5c37';

/* ---------- small parts ---------- */
function tree(b, x, z, s = 1, pink = false) {
  const h = 4.1 * s, y = h + 1.1 * s, [mid, low, high] = pink ? BLOSSOM : some(LEAVES);
  const leaf = (px, py) => py > .4 ? high : py < -.3 ? low : mid;
  b.cyl(x, h / 2, z, .42 * s, h, '#8d6242', 9, .72);
  b.cyl(x, .16, z, .64 * s, .32, '#7a5338', 9, .66);
  b.blob(x, y, z, 2.2 * s, 1.65 * s, 2.2 * s, 0, rnd() * 6, leaf);
  for (const [dx, dy, dz, r] of [[1.15, -.6, .55, 1.35], [-1, -.5, -.7, 1.4], [-.55, -.65, 1.15, 1.2], [.6, -.35, -1.1, 1.3]])
    b.blob(x + dx * s, y + dy * s, z + dz * s, r * s, r * .8 * s, r * s, 0, rnd() * 6, leaf);
  trees.push({ id: trees.length, x, z, r: .42 * s, top: h + 2.75 * s, pr: 1.7 * s, leafY: y, leafR: 2.15 * s });
}
function bush(b, x, z, s = 1) {
  const [mid, low, high] = some(LEAVES), leaf = (px, py) => py > .35 ? high : py < 0 ? low : mid;
  b.blob(x, .35 * s, z, .8 * s, .62 * s, .7 * s, 0, rnd() * 6, leaf);
  b.blob(x + .6 * s, .26 * s, z + .2 * s, .55 * s, .45 * s, .55 * s, 0, rnd() * 6, leaf);
}
function flower(b, x, z, y = .08) {
  const h = .2 + rnd() * .1; b.cyl(x, y + h / 2, z, .018, h, '#4f9142', 4);
  b.cone(x, y + h, z, .12, .07, some(PETALS), 6); b.cone(x, y + h + .035, z, .048, .07, '#ffb52e', 5);
}
function crate(b, x, z, s, h = s) {
  b.box(x, h / 2, z, s, h, s, WOOD);
  for (const y of [.09, h - .09]) b.box(x, y, z, s + .1, .18, s + .1, DARKWOOD);
  for (const u of [-1, 1]) for (const v of [-1, 1]) b.box(x + u * s / 2, h / 2, z + v * s / 2, .14, h, .14, DARKWOOD);
  solid(x, z, s, s, h);
}
// An open cardboard box, for sitting in.
function carton(b, x, z) {
  const s = 1.5, h = .5, t = .07;
  b.box(x, .13, z, s, .06, s, '#b98d5c');
  for (const u of [-1, 1]) {
    b.box(x + u * s / 2, h / 2 + .06, z, t, h, s, '#d3a671'); b.box(x, h / 2 + .06, z + u * s / 2, s, h, t, '#c99b66');
    b.box(x + u * (s / 2 + .2), h + .02, z, .46, .05, s * .94, '#e0b683', 0, 0, -u * .5);
    b.box(x, h + .02, z + u * (s / 2 + .2), s * .94, .05, .46, '#e0b683', 0, u * .5);
  }
  napSpots.push({ x, z });
}
function bin(b, x, z, c = '#5d7d86') {
  b.cyl(x, .55, z, .42, 1.1, c, 12, 1.12); b.cyl(x, 1.16, z, .52, .12, '#48626a', 12); b.cyl(x, 1.26, z, .1, .1, '#48626a', 8);
  solid(x, z, .8, .8, 1.22);
}
function dumpster(b, x, z, c = '#3f8f7c') {
  b.box(x, .8, z, 2.7, 1.3, 1.5, c); b.box(x, 1.5, z, 2.8, .14, 1.6, '#2d6b5d');
  for (const u of [-1, 0, 1]) b.box(x + u * .9, .8, z, .12, 1.2, 1.58, '#357a69');
  for (const u of [-1, 1]) for (const v of [-1, 1]) b.ball(x + u * 1.1, .14, z + v * .6, .14, .14, .14, '#333', 7);
  solid(x, z, 2.8, 1.6, 1.57);
}
function bench(b, x, z, sideways) {
  const put = (u, y, v, w, h, d, c) => sideways ? b.box(x + v, y, z + u, d, h, w, c) : b.box(x + u, y, z + v, w, h, d, c);
  for (const v of [-.24, 0, .24]) put(0, .58, v, 2.5, .09, .2, '#c08145');
  for (const u of [-1, 1]) put(u, .28, 0, .14, .54, .6, '#4b565c');
  solid(x, z, sideways ? .8 : 2.5, sideways ? 2.5 : .8, .63);
}
function fence(b, x, z, len) {
  const n = Math.round(len / .55);
  for (let i = 0; i <= n; i++) { const u = x - len / 2 + i * len / n; b.box(u, .5, z, .17, .92, .08, FRAME); b.box(u, .99, z, .12, .12, .08, FRAME, 0, 0, Math.PI / 4); }
  for (const y of [.35, .78]) b.box(x, y, z + .06, len, .1, .06, '#efe2cb');
  solid(x, z, len + .1, .3, .98);
}
function lamp(b, glow, x, z) {
  b.cyl(x, .2, z, .2, .4, '#3c4a52', 8, .7); b.cyl(x, 2.2, z, .075, 4.2, '#3c4a52', 7); b.cyl(x, 4.32, z, .22, .12, '#3c4a52', 8);
  glow.ball(x, 4.6, z, .3, .3, .3, '#fff0b8', 10); b.cone(x, 4.95, z, .3, .2, '#3c4a52', 8);
}
function hydrant(b, x, z) {
  b.cyl(x, .35, z, .2, .7, '#e0503f', 10, .9); b.ball(x, .72, z, .19, .17, .19, '#e0503f', 10); b.cyl(x, .45, z, .09, .56, '#f3bb52', 8, 1, 0, Math.PI / 2);
  solid(x, z, .45, .45, .85);
}
function mailbox(b, x, z) {
  b.box(x, .3, z, .12, .6, .12, '#444'); b.box(x, .95, z, .62, .8, .55, '#3f78b5'); b.cyl(x, 1.35, z, .275, .62, '#3f78b5', 12, 1, 0, Math.PI / 2); b.box(x, 1.18, z + .285, .4, .07, .02, '#244b75');
  solid(x, z, .62, .55, 1.6);
}
// Windows along one wall. The wall is `out` from the middle of the building and faces ry.
function windows(b, glow, cx, cz, out, ry, along, heights, w = 1.15, h = 1.35, lit = .35) {
  const nx = Math.sin(ry), nz = Math.cos(ry);
  for (const y of heights) for (const u of along) {
    const x = cx + nx * out + nz * u, z = cz + nz * out - nx * u;
    b.quad(x + nx * .03, y, z + nz * .03, w + .26, h + .26, FRAME, ry);
    if (rnd() < lit) glow.quad(x + nx * .06, y, z + nz * .06, w, h, LIT, ry); else b.quad(x + nx * .06, y, z + nz * .06, w, h, GLASS, ry);
    b.box(x + nx * .1, y - h / 2 - .15, z + nz * .1, w + .4, .1, .2, FRAME, ry);
  }
}
const spread = (half, gap) => { const list = []; for (let u = -half; u <= half + .01; u += gap) list.push(u); return list; };
const WALLS4 = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

/* ---------- buildings ---------- */
function house(b, glow, x, z, f) {
  const w = 7.4, h = 3.5, wall = some(WALLS), roof = some(ROOFS), door = some(['#b04a3c', '#3f728a', '#477d5b', '#7d5590']), front = z + f * w / 2;
  b.box(x, h / 2, z, w, h, w, wall); b.box(x, .22, z, w + .14, .44, w + .14, '#b8a792');
  b.box(x, h + .12, z, w + .9, .3, w + .9, roof); b.box(x, h + .28, z, w + .2, .06, w + .2, '#dccbb2');
  solid(x, z, w + .5, w + .5, h + .31);
  for (const ry of WALLS4) windows(b, glow, x, z, w / 2, ry, ry === (f > 0 ? 0 : Math.PI) ? [-2.35, 2.35] : [-1.9, 1.9], [2.05]);
  for (const u of [-2.35, 2.35]) { b.box(x + u, 1.12, front + f * .22, 1.5, .26, .36, DARKWOOD); for (let q = -2; q < 3; q++) flower(b, x + u + q * .28, front + f * .24, 1.22); }
  b.box(x, 1.2, front + f * .05, 1.45, 2.4, .1, FRAME); b.box(x, 1.15, front + f * .09, 1.15, 2.2, .1, door); b.ball(x + .4, 1.15, front + f * .18, .07, .07, .07, '#ffd34d', 6);
  b.box(x, .13, front + f * .65, 2, .24, 1.2, '#d9cfbf'); solid(x, front + f * .65, 2, 1.2, .25);
  b.box(x, 2.72, front + f * .6, 2.3, .14, 1.3, roof); ledge(x, front + f * .6, 2.3, 1.3, 2.79);
  for (const u of [-1, 1]) b.box(x + u, 1.35, front + f * 1.12, .1, 2.6, .1, FRAME);
  b.box(x + 2, h + 1, z - f * 2, .95, 1.5, .95, '#a9614d'); b.box(x + 2, h + 1.78, z - f * 2, 1.2, .2, 1.2, '#7b4a3c'); solid(x + 2, z - f * 2, 1.1, 1.1, h + 1.88);
  crate(b, x - w / 2 - 1, z + 1.5, 1.5);
  potSpots.push({ x: x + .75, y: .25, z: front + f * .85 }, { x: x - 2.4, y: h + .31, z: front - f * .15 });
}

const SHOPS = {
  fish: { trim: '#3f86b5', alt: '#fff6e6' }, bread: { trim: '#d98a3d', alt: '#fff1d6' }, flower: { trim: '#e0708f', alt: '#fff6e6' },
  cup: { trim: '#7a5a48', alt: '#f6e3c5' }, yarn: { trim: '#8f63b5', alt: '#fbe9ff' }, paw: { trim: '#2f9a86', alt: '#fff6e6' }
};
function shopSign(b, kind, x, y, z, f) {
  const at = (u, v, o = .16) => [x + u, y + v, z + f * o];
  b.cyl(x, y, z, 1.06, .16, SHOPS[kind].trim, 24, 1, Math.PI / 2); b.cyl(x, y, z + f * .05, .94, .16, '#fff6e6', 24, 1, Math.PI / 2);
  if (kind === 'fish') { b.ball(...at(.1, 0), .5, .29, .1, '#ff8c42', 14); b.cone(...at(-.5, 0), .27, .36, '#ff8c42', 3, 0, 0, -Math.PI / 2); b.ball(...at(.36, .07, .25), .055, .055, .04, '#222', 7); }
  if (kind === 'bread') { b.ball(...at(0, 0), .6, .33, .12, '#d08a45', 14); for (const u of [-.27, 0, .27]) b.box(...at(u, .03, .27), .07, .36, .04, '#f6d9a5', 0, 0, -.4); }
  if (kind === 'flower') { for (let i = 0; i < 6; i++) b.ball(...at(Math.cos(i * 1.047) * .36, Math.sin(i * 1.047) * .36), .24, .24, .08, '#ff7f9e', 9); b.ball(...at(0, 0, .2), .22, .22, .1, '#ffd34d', 10); }
  if (kind === 'cup') { b.cyl(...at(-.06, -.12), .34, .5, '#c9613f', 14, 1.15); b.ring(...at(.38, -.1), .18, .055, '#c9613f'); for (const u of [-.2, .06]) b.ball(...at(u, .38), .06, .15, .05, '#c7b9a8', 7); }
  if (kind === 'yarn') { b.ball(...at(0, 0), .5, .5, .16, '#e94f8a', 16); for (const r of [-.6, 0, .6]) b.box(...at(0, 0, .33), .92, .05, .03, '#ffb3cf', 0, 0, r + .5); }
  if (kind === 'paw') { b.ball(...at(0, -.18), .34, .28, .1, '#54423a', 12); for (const [u, v] of [[-.4, .12], [-.15, .36], [.15, .36], [.4, .12]]) b.ball(...at(u, v), .14, .17, .09, '#54423a', 9); }
}
function shop(b, glow, x, z, f, kind) {
  const w = 11, d = 7, h = 4.4, { trim, alt } = SHOPS[kind], front = z + f * d / 2, back = z - f * d / 2, side = x > Math.round(x / PITCH) * PITCH ? 1 : -1, face = f > 0 ? 0 : Math.PI;
  b.box(x, h / 2, z, w, h, d, some(WALLS)); b.box(x, .2, z, w + .12, .4, d + .12, '#b8a792');
  b.box(x, h + .1, z, w + .3, .3, d + .3, '#cdbba4');
  for (const u of [-1, 1]) { b.box(x + u * (w / 2 + .02), h + .3, z, .26, .22, d + .3, trim); b.box(x, h + .3, z + u * (d / 2 + .02), w + .3, .22, .26, trim); }
  solid(x, z, w, d, h + .26);
  // Shop window and door
  b.quad(x - 1.5, 1.5, front + f * .03, 6.5, 2.1, FRAME, face); glow.quad(x - 1.5, 1.5, front + f * .06, 6.1, 1.75, LIT, face);
  for (const u of [-1, 1]) b.box(x - 1.5 + u * 1.05, 1.5, front + f * .08, .1, 1.8, .06, FRAME);
  for (let q = 0; q < 7; q++) b.ball(x - 4.1 + q * .87, .86, front + f * .12, .2, .24, .09, q % 2 ? trim : some(PETALS), 7);
  b.box(x + 3.6, 1.2, front + f * .05, 1.6, 2.4, .1, FRAME); b.box(x + 3.6, 1.15, front + f * .09, 1.25, 2.2, .1, trim); glow.quad(x + 3.6, 1.5, front + f * .15, .85, 1.1, LIT, face);
  // Striped awning: soft enough to stand on
  for (let i = 0; i < 12; i++) b.box(x + (i - 5.5) * w / 12, 2.75, front + f * .82, w / 12, .12, 1.75, i % 2 ? alt : trim, 0, f * .16);
  ledge(x, front + f * .82, w, 1.7, 2.84);
  shopSign(b, kind, x - 1.5, 4.3, front + f * .12, f);
  // Back door, back windows and an air conditioner to climb on
  windows(b, glow, x, z, d / 2, face + Math.PI, [-3.6 * f, 3.6 * f], [2.6]); b.box(x, 1.1, back - f * .05, 1.2, 2.2, .1, '#7b8a8f');
  b.box(x + 1.9 * side, 2.15, back - f * .55, 1.5, 1, 1.05, '#c5ccce'); b.cyl(x + 1.9 * side, 2.15, back - f * 1.08, .36, .05, '#8b979b', 12, 1, Math.PI / 2); solid(x + 1.9 * side, back - f * .55, 1.5, 1.1, 2.65, { thin: true });
  // A giant paw print on the outside wall
  const wx = x + side * (w / 2 + .03), paint = rnd() < .5 ? '#fff6e6' : trim;
  b.ball(wx, 1.75, z, .05, .75, .85, paint, 14); for (const [u, v] of [[-1, 2.6], [-.38, 3.15], [.38, 3.15], [1, 2.6]]) b.ball(wx, v, z + u, .05, .38, .32, paint, 10);
  // Skylight on the roof
  b.box(x - 2.5 * side, h + .5, z, 2, .55, 1.6, '#e8ddc8'); glow.flat(x - 2.5 * side, h + .79, z, 1.7, 1.3, LIT); solid(x - 2.5 * side, z, 2, 1.6, h + .78);
}

function tower(b, glow, x, z, w, h, escape = 0) {
  const c = some(WALLS), rows = []; for (let y = 3.6; y < h - .9; y += 2.4) rows.push(y);
  b.box(x, h / 2, z, w, h, w, c); b.box(x, .7, z, w + .24, 1.4, w + .24, '#8b7a6d'); b.box(x, h + .2, z, w + .5, .5, w + .5, '#8b7a6d'); b.box(x, h + .43, z, w + .1, .05, w + .1, '#d8c7ae');
  solid(x, z, w + .3, w + .3, h + .45);
  WALLS4.forEach((ry, i) => windows(b, glow, x, z, w / 2, ry, spread(w / 2 - 1.35, (w - 2.7) / Math.max(1, Math.round((w - 2.7) / 2.1))), i === 0 && escape ? rows.filter((_, q) => q % 2 === 0) : rows, 1.1, 1.35, .42));
  for (const s of [-1, 1]) { b.box(x, 1.25, z + s * (w / 2 + .12), 1.7, 2.5, .14, FRAME); glow.quad(x, 1.2, z + s * (w / 2 + .21), 1.35, 2.2, LIT, s > 0 ? 0 : Math.PI); }
  const tx = x + w * .24, tz = z - w * .24; b.cyl(tx, h + 1.5, tz, .95, 1.7, '#b9543f', 12); b.cone(tx, h + 2.65, tz, 1.1, .7, '#80402f', 12); for (const u of [-.6, .6]) for (const v of [-.6, .6]) b.box(tx + u, h + .55, tz + v, .1, .4, .1, '#4b565c');
  solid(tx, tz, 1.7, 1.7, h + 2.6);
  // Fire escape: platforms that zigzag up to the roof
  const fz = z + w / 2 + .9;
  for (let i = 0; i < escape; i++) {
    const y = 2.4 * (i + 1), u = i % 2 ? 1.35 : -1.35;
    b.box(x + u, y - .07, fz, 2.5, .14, 1.6, '#4b5b66'); ledge(x + u, fz, 2.5, 1.6, y);
    for (const v of [-1.2, 0, 1.2]) b.box(x + u + v, y + .32, fz + .78, .07, .7, .07, '#e0503f'); b.box(x + u, y + .66, fz + .78, 2.5, .08, .08, '#e0503f');
    for (const v of [-1.1, 1.1]) b.box(x + u + v, y - .42, fz - .1, .08, .08, 1.75, '#4b5b66', 0, -.5);
    if (i) { const lx = x + (i % 2 ? .28 : -.28), low = y - 2.4; for (const v of [-.24, .24]) b.box(lx + v, low + 1.2, fz - .62, .06, 2.4, .06, '#e0503f'); for (let q = .3; q < 2.4; q += .35) b.box(lx, low + q, fz - .62, .48, .05, .05, '#e0503f'); }
  }
}

/* ---------- special places ---------- */
function pond(b, x, z, r) {
  b.disc(x, .1, z, r + .2, '#dcc792', 40); b.disc(x, .13, z, r - .2, '#5cc3d8', 40); b.disc(x, .145, z, r * .72, '#43a9cb', 36); b.disc(x, .16, z, r * .4, '#358fbb', 30);
  const n = Math.round(r * 3.4);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; b.blob(x + Math.cos(a) * r, .14, z + Math.sin(a) * r, .44 + rnd() * .26, .24, .4, some(['#b9b6aa', '#cbc6b7', '#9a9b93']), a); }
  for (let i = 0; i < 7; i++) { const a = rnd() * 6.28, q = r * (.35 + rnd() * .45), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; b.disc(px, .18, pz, .42, '#62ad5a', 9); if (i % 2) b.cone(px, .3, pz, .15, .2, '#ffb3cf', 6, Math.PI); }
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28; for (let k = 0; k < 3; k++) b.cyl(x + Math.cos(a + k * .05) * (r - .5), .6, z + Math.sin(a + k * .05) * (r - .5), .035, 1.1 + rnd() * .3, '#5d9b52', 4); }
  ponds.push({ x, z, r: r - .35 });
}
function catTower(b, x, z) {
  b.box(x, .2, z, 4.4, .3, 4.4, '#d9b88a'); solid(x, z, 4.4, 4.4, .35);
  [[-1, 1, 1.9, '#e0708f'], [1, 1, 3.6, '#58b5a5'], [1, -1, 5.3, '#f3bb52'], [-1, -1, 7, '#8f7fd0']].forEach(([u, v, y, c]) => {
    b.cyl(x + u, y / 2, z + v, .24, y, '#e6d2a4', 12); for (let q = .6; q < y - .2; q += .36) b.cyl(x + u, q, z + v, .265, .12, '#c9ad76', 12);
    b.box(x + u, y - .11, z + v, 2, .22, 2, c); b.box(x + u, y, z + v, 1.8, .04, 1.8, '#fff1dc'); ledge(x + u, z + v, 2, 2, y);
  });
  b.cyl(x + 1.8, 3, z + 1.8, .015, 1, '#888', 4); b.ball(x + 1.8, 2.45, z + 1.8, .16, .16, .16, '#ff7f50', 10);
  yarnSpots.push([x - 1, 7.7, z - 1]);
}
function slide(b, x, z) {
  b.box(x, 2.3, z, 1.8, .2, 1.8, '#e0503f'); for (const u of [-.8, .8]) for (const v of [-.8, .8]) b.box(x + u, 1.6, z + v, .14, 3.2, .14, '#3f78b5');
  b.box(x, 3.3, z, 2.1, .14, 2.1, '#f3bb52'); solid(x, z, 1.8, 1.8, 2.4, { thin: true });
  b.box(x, 1.28, z + 3.3, 1.5, .12, 5.35, '#f3bb52', 0, .447); for (const u of [-.75, .75]) b.box(x + u, 1.45, z + 3.3, .1, .36, 5.35, '#e0503f', 0, .447);
  for (let i = 0; i < 6; i++) solid(x, z + 1.3 + i * .8, 1.5, .8, 2.4 - i * .4);
}
const stallColors = ['#e0503f', '#2f9a86', '#f0a63a', '#4a78b5'];
function stall(b, x, z, k, f) {
  const fishy = k % 2 === 1;
  b.box(x, .5, z, 4.6, .96, 2, '#a5714a'); b.box(x, 1.02, z, 4.8, .1, 2.2, '#8a5c37'); solid(x, z, 4.7, 2.1, 1.07);
  for (const u of [-2.1, 2.1]) for (const v of [-1, 1]) b.box(x + u, 1.6, z + v, .12, 3.1, .12, '#6b4a30');
  for (let q = 0; q < 6; q++) b.box(x - 2.1 + q * .84, 3.1, z, .84, .14, 3, q % 2 ? '#fff4e2' : stallColors[k % 4]);
  ledge(x, z, 5, 3, 3.17);
  if (fishy) {
    b.box(x, 1.13, z, 4.3, .14, 1.7, '#dceef5'); for (let q = 0; q < 4; q++) stallFish.push({ x: x - 1.6 + q * 1.05, y: 1.32, z: z + f * .15, yaw: .5 + q * .3 });
    keepers.push({ x, z: z - f * 1.9, yaw: f > 0 ? 0 : Math.PI });
  } else for (let q = 0; q < 15; q++) b.ball(x - 1.9 + (q % 5) * .95, 1.22, z - .6 + Math.floor(q / 5) * .6, .24, .22, .24, ['#f0a63a', '#e0503f', '#8abd4b'][Math.floor(q / 5)], 9);
}
let groves = 0;
function territory(x, z, kind) { const i = { play: 0, plaza: 1, market: 3 }[kind] ?? [2, 4, 5][groves++]; territories[i] = { i, x, z, r: 6.5 }; }
function lawnDetails(b, X, Z, keepOut, flowers = 24, tufts = 40) {
  for (let q = 0; q < flowers + tufts; q++) {
    const x = (rnd() - .5) * 25.4, z = (rnd() - .5) * 25.4; if (keepOut(x, z)) continue;
    if (q < flowers) flower(b, X + x, Z + z); else for (const [u, a] of [[-.07, .3], [0, 0], [.07, -.3]]) b.cone(X + x + u, .19, Z + z, .035, .24, '#6da843', 3, 0, 0, a);
  }
}

/* ---------- one block of each kind ---------- */
const BUILD = {
  house(b, g, glow, X, Z) {
    for (const u of [-6.8, 8.4]) for (const f of [-1, 1]) {
      house(b, glow, X + u, Z + f * 7.2, f); g.flat(X + u, .085, Z + f * 12.7, 1.6, 1.2, '#dfd3c0');
      if (rnd() < .6) fence(b, X + u + (rnd() < .5 ? -2.9 : 2.9), Z + f * 12.75, 3.2);
    }
    tree(b, X + 1, Z, .9, rnd() < .4); bush(b, X - 2.2, Z + 5); bush(b, X + 12.3, Z - 2); bush(b, X - 12, Z - 8, .8);
    // Trampoline: bounces you onto the roofs
    const tx = X - 7.6; b.cyl(tx, .55, Z, 1.65, .16, '#3f78b5', 24); b.cyl(tx, .59, Z, 1.38, .14, '#2b2f3a', 24); for (let i = 0; i < 6; i++) b.box(tx + Math.cos(i * 1.047) * 1.5, .28, Z + Math.sin(i * 1.047) * 1.5, .09, .55, .09, '#c5ccce');
    solid(tx, Z, 2.7, 2.7, .66, { bouncy: true });
    lawnDetails(b, X, Z, (x, z) => Math.abs(z) > 2.6 || Math.abs(x + 7.6) < 2.2, 26, 40);
    birdSites.push({ x: X + 7.5, z: Z });
  },
  shop(b, g, glow, X, Z) {
    const kinds = Object.keys(SHOPS), k = Math.floor(rnd() * 6);
    [[-6.6, -7.5, -1], [6.6, -7.5, -1], [-6.6, 7.5, 1], [6.6, 7.5, 1]].forEach(([x, z, f], i) => shop(b, glow, X + x, Z + z, f, kinds[(k + i * (i > 1 ? 1 : 1)) % 6]));
    dumpster(b, X - 9.4, Z - 3.1); crate(b, X + 11.4, Z - 2.9, 1.6); crate(b, X + 9.6, Z - 3.2, 1.1); bin(b, X - 11.8, Z + 3.4); bin(b, X + 4.4, Z + 3.4, '#8a6f9c'); carton(b, X + 9.4, Z + 2.6);
    // Washing line across the alley
    for (const [u, y] of [[-3.2, 4.3], [7.4, 4.1]]) { b.box(X + u, y, Z, .04, .04, 8, '#777'); for (let q = 0; q < 5; q++) { const z = Z - 3 + q * 1.45, c = some(['#e0708f', '#58b5a5', '#f3bb52', '#fff6e6', '#6f8fd0']); b.box(X + u, y - .45, z, .05, .8, .72, c); if (q % 2) b.box(X + u, y - .2, z, .05, .3, 1.1, c); } }
    potSpots.push({ x: X + 11.4, y: 1.6, z: Z - 2.9 }, { x: X - 9.9, y: 1.57, z: Z - 3.1 }, { x: X - 8.6, y: 4.66, z: Z + 10.7 }, { x: X + 8.6, y: 4.66, z: Z - 10.7 });
    yarnSpots.push([X - 6.6, 5.3, Z + 9.6]); birdSites.push({ x: X, z: Z - 12.3 }); mouseHoles.push({ x: X + 2, z: Z }, { x: X - 7, z: Z + 1.2 });
  },
  tower(b, g, glow, X, Z) {
    const n = 3 + Math.floor(rnd() * 3), h = 2.4 * n + 2;
    tower(b, glow, X - 7, Z - 7, 9, 13 + Math.floor(rnd() * 4) * 2.4); tower(b, glow, X + 7.2, Z + 7, 9, 11 + Math.floor(rnd() * 5) * 2.4); tower(b, glow, X + 7.4, Z - 7.6, 7.6, h, n);
    tree(b, X - 7.4, Z + 7, 1.1, rnd() < .3); bench(b, X - 11.6, Z + 7, true); crate(b, X - 1.4, Z + 9.6, 1.5); crate(b, X - 3.1, Z + 10.4, 1.1); bush(b, X - 11, Z + 11.4); bush(b, X - 3.6, Z + 3.2, .9); carton(b, X - 11, Z + 2);
    potSpots.push({ x: X - 1.4, y: 1.5, z: Z + 9.6 }, { x: X + 5, y: h + .45, z: Z - 4.4 }, { x: X - 11.6, y: .63, z: Z + 6.2 });
    yarnSpots.push([X + 6, h + 1.15, Z - 7]); birdSites.push({ x: X - 1.5, z: Z + 1.5 });
  },
  plaza(b, g, glow, X, Z) {
    for (const u of [-1, 1]) for (const v of [-1, 1]) tower(b, glow, X + u * 10.2, Z + v * 10.2, 5.8, 9.4 + Math.floor(rnd() * 5) * 2.4);
    for (let i = 0; i < 12; i++) g.flat(X, .085 + i * .0001, Z, .3, 13 - i * .001, '#d5c19c');
    tree(b, X, Z - 10.4, .8, true); tree(b, X, Z + 10.4, .8, true); bench(b, X - 10.6, Z, true); bench(b, X + 10.6, Z, true); bush(b, X - 5, Z - 11); bush(b, X + 5, Z + 11);
    potSpots.push({ x: X - 10.6, y: .63, z: Z - .8 }, { x: X + 10.6, y: .63, z: Z + .8 }); territory(X, Z, 'plaza');
  },
  market(b, g, glow, X, Z) {
    [[-9, -10], [0, -10.6], [9, -10], [-9, 10], [0, 10.6], [9, 10]].forEach(([x, z], k) => stall(b, X + x, Z + z, k, z < 0 ? 1 : -1));
    crate(b, X - 12, Z + 6.6, 1.2); crate(b, X + 12, Z - 6.4, 1.2); carton(b, X + 11.6, Z + 1); bin(b, X - 12.2, Z - 5.6);
    potSpots.push({ x: X - 10.6, y: 1.07, z: Z - 9.4 }, { x: X + 7.3, y: 1.07, z: Z - 9.4 }, { x: X - 12, y: 1.2, z: Z + 6.6 }, { x: X + 1.6, y: 3.17, z: Z - 9.5 });
    yarnSpots.push([X + 9, 3.9, Z + 10]); mouseHoles.push({ x: X - 10.5, z: Z + 1 }); birdSites.push({ x: X + 4.6, z: Z + 12.6 }); territory(X, Z, 'market');
  },
  park(b, g, glow, X, Z) {
    g.disc(X, .088, Z - 1, 9.1, '#ecd9b0', 48); for (const [x, z, w, d] of [[0, 11, 2.6, 5], [0, -12, 2.6, 4], [-11.2, -1, 4.6, 2.4], [11.2, -1, 4.6, 2.4]]) g.flat(X + x, .086, Z + z, w, d, '#ecd9b0');
    pond(b, X, Z - 1, 7);
    for (const [u, v] of [[-2.8, 2.2], [-.9, 1], [1.2, .2], [3, -1.4]]) { b.blob(X + u, .1, Z - 1 + v, .78, .26, .7, '#b9b6aa', u); solid(X + u, Z - 1 + v, 1.3, 1.2, .33); }
    bench(b, X - 10.3, Z + 4.6, true); bench(b, X + 10.3, Z + 4.6, true); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tree(b, X + u * 11, Z + v * 11, .85 + rnd() * .3, u * v > 0);
    for (const [u, v] of [[-7.5, 10], [7.5, 10.6], [-6, -11.6], [6, -11.4]]) bush(b, X + u, Z + v); carton(b, X + 6.2, Z + 8.8);
    lawnDetails(b, X, Z, (x, z) => Math.hypot(x, z + 1) < 9.6 || Math.abs(x) < 1.7 || Math.abs(z + 1) < 1.6, 40, 60);
    potSpots.push({ x: X - 10.3, y: .63, z: Z + 5.4 }, { x: X + 10.3, y: .63, z: Z + 3.8 }); birdSites.push({ x: X + 7.4, z: Z + 7.2 - 14.6 }, { x: X - 7, z: Z + 7.4 }); ballSpots.push({ x: X + 3.6, z: Z + 10.2 });
  },
  lagoon(b, g, glow, X, Z) {
    pond(b, X, Z, 9); b.box(X - 8, .42, Z, 6.6, .14, 2, '#c08145'); for (let q = 0; q < 6; q++) b.box(X - 10.8 + q * 1.1, .495, Z, .06, .02, 2, DARKWOOD); for (const u of [-5, -7.4]) for (const v of [-.95, .95]) b.cyl(X + u, .45, Z + v, .12, .9, DARKWOOD, 7); solid(X - 8, Z, 6.6, 2, .5);
    b.box(X + 2.6, .32, Z + 2.4, 3.2, .42, 1.5, '#e0503f'); b.box(X + 2.6, .54, Z + 2.4, 2.8, .04, 1.15, '#8a5c37'); for (const u of [-.8, .7]) b.box(X + 2.6 + u, .6, Z + 2.4, .4, .1, 1.3, '#f6e3c5'); solid(X + 2.6, Z + 2.4, 3.2, 1.5, .56);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tree(b, X + u * 11.2, Z + v * 11.2, .85 + rnd() * .3, rnd() < .3);
    lawnDetails(b, X, Z, (x, z) => Math.hypot(x, z) < 9.8 || (x < 0 && Math.abs(z) < 1.4), 34, 50); birdSites.push({ x: X + 10.8, z: Z - 5 }); yarnSpots.push([X + 2.6, 1.2, Z + 2.4]);
  },
  grove(b, g, glow, X, Z) {
    for (const [x, z, s] of [[-11, -11, 1.1], [11, -11, .95], [-11, 11, .9], [11, 11, 1.2], [0, -11, 1.25], [11.2, 1, 1.05]]) tree(b, X + x, Z + z, s, rnd() < .15);
    const T = trees[trees.length - 2]; yarnSpots.push([T.x, T.top + .6, T.z]);
    b.cyl(X - 9.6, .5, Z + 5, .48, 4, '#8d6242', 10, 1, Math.PI / 2); for (const v of [-2, 2]) b.cyl(X - 9.6, .5, Z + 5 + v, .4, .04, '#dcb98a', 10, 1, Math.PI / 2); solid(X - 9.6, Z + 5, .8, 4, .96);
    b.cyl(X + 4, .32, Z + 10.8, .6, .6, '#8d6242', 10, .9); b.disc(X + 4, .63, Z + 10.8, .53, '#dcb98a', 12); solid(X + 4, Z + 10.8, 1, 1, .63);
    for (const [u, v] of [[-8.6, 7.8], [-8.3, 8.3], [5.2, 11.3], [8.8, -8], [-3, -10]]) { b.cyl(X + u, .2, Z + v, .07, .3, '#fff1dc', 7); b.ball(X + u, .36, Z + v, .22, .15, .22, '#e0503f', 9); b.ball(X + u + .07, .49, Z + v + .05, .04, .03, .04, '#fff', 5); }
    for (const [u, v] of [[-4.5, 11.5], [8.4, 6.6], [-12, -3]]) bush(b, X + u, Z + v);
    lawnDetails(b, X, Z, (x, z) => Math.hypot(x, z) < 7, 40, 60); birdSites.push({ x: X - 10, z: Z - 5 }); potSpots.push({ x: X + 4, y: .63, z: Z + 10.8 }); territory(X, Z, 'grove');
  },
  play(b, g, glow, X, Z) {
    catTower(b, X - 9.6, Z - 9.6); slide(b, X + 9.6, Z - 10.6);
    b.cyl(X, .2, Z - 10.4, 2.4, .3, DARKWOOD, 20); b.disc(X, .36, Z - 10.4, 2.15, '#f4dfa6', 20); b.cone(X + .6, .7, Z - 10.2, .5, .7, '#ecd08a', 10); b.cyl(X - .8, .5, Z - 10.8, .22, .32, '#e0503f', 9, 1.2); solid(X, Z - 10.4, 3.6, 3.6, .36);
    tree(b, X - 11, Z + 11, 1); tree(b, X + 11, Z + 11, 1.1, true); bench(b, X, Z + 11.4, false); bush(b, X + 4.5, Z + 11.6); bush(b, X - 5, Z + 11.4); carton(b, X - 11.4, Z + 3.6);
    lawnDetails(b, X, Z, (x, z) => Math.hypot(x, z) < 7 || z < -7, 26, 46); birdSites.push({ x: X + 10.6, z: Z + 4 }); ballSpots.push({ x: X + 9.2, z: Z + .4 }); potSpots.push({ x: X + .8, y: .63, z: Z + 11.4 }); territory(X, Z, 'play');
  }
};

export function buildWorld(scene) {
  const base = new Builder();
  base.flat(0, -.12, 0, 900, 900, '#8fc065'); base.flat(0, -.01, 0, 225, 225, '#70747e'); scene.add(base.mesh({ shadow: false }));

  LAYOUT.forEach((row, j) => row.forEach((kind, i) => {
    const X = (i - 2) * PITCH, Z = (j - 2) * PITCH, ground = new Builder(), b = new Builder(), glow = new Builder();
    const grass = !['shop', 'tower', 'plaza', 'market'].includes(kind);
    // Curb, sidewalk with paving lines, then the middle of the block
    ground.box(X, 0, Z, 32.3, .1, 32.3, '#b7aa98'); ground.box(X, 0, Z, 31.8, .12, 31.8, '#e3d8c6');
    for (let q = -14; q <= 14; q += 2.8) for (const s of [-1, 1]) { ground.flat(X + q, .066, Z + s * 14.55, .07, 2.6, '#cbbeaa'); ground.flat(X + s * 14.55, .066, Z + q, 2.6, .07, '#cbbeaa'); }
    ground.box(X, .02, Z, 26.4, .12, 26.4, grass ? '#93c868' : '#ecdcbd');
    if (grass) for (let q = 0; q < 14; q++) { const r = 1.2 + rnd() * 2.6; ground.disc(X + (rnd() - .5) * (26 - r * 2), .0815 + q * .0002, Z + (rnd() - .5) * (26 - r * 2), r, some(['#9ed173', '#8ac160', '#a5d67b']), 14); }
    if (!grass) for (let q = -11; q <= 11; q += 2.2) { ground.flat(X + q, .083, Z, .05, 26.4, '#dcc9a6'); ground.flat(X, .084, Z + q, 26.4, .05, '#dcc9a6'); }
    // Lane lines and zebra crossings on the roads to the south and east
    for (let q = -18; q <= 18; q += 4) { ground.flat(X + q, .01, Z + 22, 1.8, .2, '#f7efd9'); ground.flat(X + 22, .01, Z + q, .2, 1.8, '#f7efd9'); }
    for (let q = -4.8; q <= 4.8; q += 1.6) { ground.flat(X, .012, Z + 22 + q, 3.6, .8, '#f7efd9'); ground.flat(X + 22 + q, .012, Z, .8, 3.6, '#f7efd9'); }
    for (const s of [-1, 1]) { lamp(b, glow, X + s * 15.5, Z - s * 8.5); lamp(b, glow, X + s * 8.5, Z + s * 15.5); }
    hydrant(b, X - 12.4, Z + 15.4); mailbox(b, X + 12.2, Z - 15.4);
    BUILD[kind](b, ground, glow, X, Z);
    scene.add(ground.mesh({ shadow: false }), b.mesh(), glow.mesh({ shadow: false, material: GLOW }));
  }));

  // A hedge around the city, with hills beyond it
  const far = new Builder(), hedge = (x, y) => y > .35 ? '#74bd58' : '#4f9142';
  for (let q = -112; q <= 112; q += 3.6) for (const s of [-1, 1]) { far.blob(q, .8, s * 113, 2.3, 1.7, 1.4, 0, q, hedge); far.blob(s * 113, .8, q, 1.4, 1.7, 2.3, 0, q, hedge); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = 210 + rnd() * 45; far.ball(Math.cos(a) * r, -5, Math.sin(a) * r, 42, 16 + rnd() * 24, 42, some(['#86bd7c', '#93c98a', '#7bb079']), 14); }
  scene.add(far.mesh({ shadow: false }));
}

/* ---------- movement ---------- */
const onRoad = v => { v = Math.abs(v % PITCH); return v > LOT && v < PITCH - LOT; };

// The highest surface something at height y can stand on. `step` is how far up it may step.
const found = { y: 0, on: null };
export function floorAt(x, z, y, step = .45, extra = none) {
  let top = onRoad(x) || onRoad(z) ? 0 : .08, on = null;
  for (const p of ponds) if (Math.hypot(x - p.x, z - p.z) < p.r) top = -.3;
  const pad = .22;
  for (const list of [near(x, z), extra]) for (const b of list)
    if (b.top <= y + step && b.top > top && x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) { top = b.top; on = b; }
  for (const t of trees) if (y >= t.top - .4 && t.top > top && Math.hypot(x - t.x, z - t.z) < t.pr) { top = t.top; on = t; }
  found.y = top; found.on = on;
  return found;
}

// Moves p out of walls and tree trunks. Returns true if it touched something.
export function pushOut(p, r, step = .45, extra = none, stayInCity = true) {
  let hit = false;
  for (const list of [near(p.x, p.z), extra]) for (const b of list) {
    if (b.thin || b.top <= p.y + step) continue;
    const dx = Math.min(p.x - b.x0 + r, b.x1 + r - p.x), dz = Math.min(p.z - b.z0 + r, b.z1 + r - p.z);
    if (dx <= 0 || dz <= 0) continue;
    if (dx < dz) p.x += p.x < (b.x0 + b.x1) / 2 ? -dx : dx; else p.z += p.z < (b.z0 + b.z1) / 2 ? -dz : dz;
    hit = true;
  }
  for (const t of trees) if (p.y < t.top - 3) {
    const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz) || .01, gap = t.r + r;
    if (d < gap) { p.x = t.x + dx / d * gap; p.z = t.z + dz / d * gap; hit = true; }
  }
  if (!stayInCity) return hit;
  const x = p.x, z = p.z;
  p.x = Math.max(-EDGE, Math.min(EDGE, x)); p.z = Math.max(-EDGE, Math.min(EDGE, z));
  return hit || x !== p.x || z !== p.z;
}

// How far back the camera can sit before a wall or some leaves get in the way.
export function sight(from, dir, max) {
  for (let t = .7; t < max; t += .25) {
    const x = from.x + dir.x * t, y = from.y + dir.y * t, z = from.z + dir.z * t;
    if (y < 2.8 && (Math.abs(x) > 111 || Math.abs(z) > 111)) return Math.max(.9, t - .35);   // the hedge
    for (const b of near(x, z)) if (!b.thin && y < b.top + .2 && x > b.x0 - .25 && x < b.x1 + .25 && z > b.z0 - .25 && z < b.z1 + .25) return Math.max(.9, t - .35);
    for (const t2 of trees) if (Math.abs(x - t2.x) < t2.leafR && Math.abs(z - t2.z) < t2.leafR && Math.hypot(x - t2.x, (y - t2.leafY) * 1.25, z - t2.z) < t2.leafR) {
      if (Math.hypot(from.x - t2.x, (from.y - t2.leafY) * 1.25, from.z - t2.z) > t2.leafR) return Math.max(.9, t - .35);
    }
  }
  return max;
}
