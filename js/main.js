// Starts the game, runs every frame, and looks after the menus.
import * as THREE from './vendor/three.module.min.js';
import { S, P, G, HOME, save, startOver, hooks, clamp, ease, angle } from './state.js';
import { buildWorld, sight, pushOut } from './world.js';
import { buildSky, updateSky, setShadows } from './sky.js';
import { buildFx, updateFx, clearPops, clearBanners, banner } from './fx.js';
import { unlock, quiet, updateMusic, sfx } from './audio.js';
import { look, letGo, setupControls } from './controls.js';
import { COATS, HATS, wear } from './actors.js';
import { dressCat, goHome, updatePlayer, drawPlayer, jump, paw, meow, zoom } from './player.js';
import { buildTown, updatePeople, updateCars } from './town.js';
import { buildCritters, updateBirds, updateFish, updateMice, updateDogs } from './critters.js';
import { buildProps, updateProps } from './props.js';
import { buildRivals, updateRivals } from './rivals.js';
import { startRewards, owns, drawRewards, updateRewards, dailyPresent } from './rewards.js';
import { QUESTS, buildArrow, updateArrow, buildMap, updateMap, updateFoe, drawHud } from './quests.js';

const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
const scene = G.scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .2, 500);
const sharpest = Math.min(devicePixelRatio || 1, 1.75);
let sharpness = sharpest, screen = 'start';
function resize() { renderer.setPixelRatio(sharpness); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); if (screen === 'pause' || screen === 'rewards') renderer.render(scene, cam); }

buildWorld(scene); buildSky(scene); buildFx(scene); buildArrow(scene); buildMap();
buildTown(scene); buildCritters(scene); buildProps(scene); buildRivals(scene); dressCat();
addEventListener('resize', resize); resize();

/* ---------- camera ---------- */
const eye = new THREE.Vector3(), dir = new THREE.Vector3(); let back = 6, eyeY = HOME.y, wide = 0, lift = 0;
function followCat(dt) {
  look.idle += dt;
  // Swing round behind the cat, unless you are looking around yourself
  if (P.speed > 1 && look.idle > 1.2 && P.mode !== 'climb') { const d = angle(P.yaw - look.yaw); if (Math.abs(d) < 2.4) look.yaw += d * Math.min(1, dt * 1.2); }
  if (look.idle > 2.5 && P.speed > 2) look.pitch += (.3 - look.pitch) * Math.min(1, dt * .9);
  eyeY += (P.y - eyeY) * ease(dt, 9); wide += ((P.zoom > 0 ? 13 : P.speed > 8 ? 3 : 0) - wide) * ease(dt, 4);
  eye.set(P.x, eyeY + 1.1, P.z); const flat = Math.cos(look.pitch), far = cam.aspect < 1 ? 8 : 6.3; dir.set(-Math.sin(look.yaw) * flat, Math.sin(look.pitch), -Math.cos(look.yaw) * flat);
  const room = sight(eye, dir, far); back += (room - back) * ease(dt, room < back ? 20 : 4); lift += (clamp(1 - back / 3.4, 0, 1) * 1.7 - lift) * ease(dt, 12);
  cam.position.copy(eye).addScaledVector(dir, back); cam.position.y = Math.max(.35, cam.position.y + lift); pushOut(cam.position, .28, 0, undefined, false); cam.lookAt(eye);
  const fov = (cam.aspect < 1 ? 70 : 58) + wide; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
function showOff() {   // the title screen
  const tall = innerWidth < innerHeight, a = Math.sin(G.time * .3) * .35, d = tall ? 4.9 : 3.7; cam.position.set(HOME.x + Math.sin(a) * d, 1.2, HOME.z + Math.cos(a) * d); cam.lookAt(HOME.x, tall ? .3 : innerHeight < 480 ? .5 : .28, HOME.z);
  const fov = tall ? 62 : 50; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}

/* ---------- if this device struggles, draw a little less ---------- */
// Sharpness, shadow detail, and how far away characters are drawn
const LEVELS = [[sharpest, 2048, 95], [Math.min(sharpest, 1.25), 2048, 95], [1, 1024, 95], [1, 1024, 55]];
export const quality = { level: 0, average: 1 / 60, slowest: 0, frames: 0, settled: false };
function useLevel(n) { const q = quality; q.level = n; q.average = 1 / 60; q.frames = 0; const [sharp, shadow, reach] = LEVELS[n]; sharpness = sharp; G.reach = reach; setShadows(shadow); resize(); }
export function keepUp(seconds) {
  const q = quality; if (q.settled || seconds > .3) return;
  q.average += (seconds - q.average) * .03; if (++q.frames < 120) return; q.frames = 0;
  if (q.average < .0245) { q.settled = q.level > 0; return; }
  if (q.level === 0) q.slowest = q.average;
  if (q.level < LEVELS.length - 1) return useLevel(q.level + 1);
  // Nothing helped, so the device is holding back on purpose (Low Power Mode): go back to full beauty.
  if (q.average > q.slowest * .9) useLevel(0); q.settled = true;
}

/* ---------- every frame ---------- */
export function advance(dt) { G.time += dt; updateCars(dt); if (G.playing) updatePlayer(dt); updatePeople(dt); updateDogs(dt); updateBirds(dt); updateFish(dt); updateMice(dt); updateProps(dt); updateRivals(dt); }
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = clamp(real, 0, .05); last = now; if (document.hidden) return;
  keepUp(real);
  if (screen === 'pause' || screen === 'rewards') return;
  advance(dt); drawPlayer(dt); if (G.playing) followCat(dt); else showOff();
  updateSky(cam.position); updateArrow(dt, cam); updateFx(dt, cam); renderer.render(scene, cam);
  if (G.playing) { updateMap(dt); updateFoe(); updateRewards(); updateMusic(dt); $('bZoom').classList.toggle('wait', P.zoomWait > 0); }
}

/* ---------- menus ---------- */
function show(name) {
  screen = name; G.playing = name === 'play'; if (name === 'start') { goHome(); P.yaw = 0; }
  $('start').hidden = name !== 'start'; $('pause').hidden = name !== 'pause'; $('rewards').hidden = name !== 'rewards'; $('hud').hidden = name !== 'play' && name !== 'pause'; document.body.dataset.screen = name; letGo();
}
let cameFrom = 'start';
function rewards() { unlock(); cameFrom = screen; show('rewards'); drawRewards(); }
function play() {
  unlock(); goHome(); show('play'); drawHud(); dailyPresent(); hooks.progress(); sfx.meow(COATS[S.coat].voice); const q = QUESTS[S.quest];
  if (q) setTimeout(() => banner(q.text, S.quest ? 'Welcome back! Follow the yellow arrow' : 'Follow the yellow arrow, then tap Meow', 3600), 500);
  $('hintMove').hidden = $('hintLook').hidden = S.quest > 0 || !matchMedia('(pointer: coarse)').matches;
}
function pause() { if (screen !== 'play') return; show('pause'); save(); labels(); }
function labels() { $('sound').textContent = 'Sound: ' + (S.sound ? 'on' : 'off'); $('music').textContent = 'Music: ' + (S.music ? 'on' : 'off'); $('reset').textContent = 'Start over'; }
setupControls({ jump, paw, meow, zoom, pause });

const swatch = c => `linear-gradient(120deg, ${c.base} 52%, ${c.fur === 'plain' ? c.eye : c.dark} 52%)`, HATICON = { none: '🐱', bow: '🎀', party: '🥳', shades: '😎', flowers: '🌸', wizard: '🧙', crown: '👑', cowboy: '🤠', pirate: '🏴‍☠️', headphones: '🎧', unicorn: '🦄' };
const unlocked = k => S.yarn.length >= (HATS[k].yarn || 0) && S.won.length >= (HATS[k].won || 0);
function wardrobe() {
  $('coats').replaceChildren(...Object.entries(COATS).filter(([k, c]) => !c.price || owns('coat', k)).map(([k, c]) => { const b = document.createElement('button'), i = document.createElement('i'); b.className = 'card' + (k === S.coat ? ' sel' : ''); i.style.background = swatch(c); b.append(i, c.name); b.onclick = () => { unlock(); S.coat = k; dressCat(); P.meow = .5; sfx.meow(c.voice, .35); save(); wardrobe(); }; return b; }));
  $('hats').replaceChildren(...Object.entries(HATS).filter(([k, h]) => !h.price || owns('hat', k)).map(([k, h]) => {
    const b = document.createElement('button'), open = unlocked(k); b.className = 'card' + (k === S.hat ? ' sel' : '') + (open ? '' : ' locked'); b.setAttribute('aria-label', h.name); b.append(HATICON[k]);
    if (!open) { const s = document.createElement('small'); s.textContent = h.won ? '🚩' + h.won : '🧶' + h.yarn; b.append(s); }
    b.onclick = () => { unlock(); if (!open) { tell(h.won ? `Win all ${h.won} territories to wear the crown` : `Find ${h.yarn} balls of yarn to unlock: ${h.name}`); return; } S.hat = k; wear(P.cat, k); sfx.coin(); save(); wardrobe(); }; return b;
  }));
}
let tipText = '', tipTimer; function tell(text) { clearTimeout(tipTimer); $('tip').hidden = false; $('tip').textContent = text; tipTimer = setTimeout(() => { $('tip').textContent = tipText; $('tip').hidden = !tipText; }, 2800); }
async function share(button) {
  const url = location.origin + location.pathname, was = button.textContent;
  try { if (navigator.share) await navigator.share({ title: 'Cat City', text: 'Be a cat! Climb trees, catch fish and rule the city.', url }); else { await navigator.clipboard.writeText(url); button.textContent = 'Link copied'; setTimeout(() => { button.textContent = was; }, 1800); } } catch { /* closed without sharing */ }
}
$('play').onclick = play; $('pauseb').onclick = pause; $('share').onclick = e => share(e.currentTarget); $('share2').onclick = e => share(e.currentTarget);
$('prizes').onclick = $('prizes2').onclick = rewards; 
// On touch as well as on click, because a browser spends the first tap on stopping a list that is still gliding.
for (const [id, tab] of [['tabStars', 'stars'], ['tabShop', 'shop']]) $(id).onpointerdown = $(id).onclick = () => drawRewards(tab);
$('rewardsBack').onclick = () => { if (cameFrom === 'start') wardrobe(); show(cameFrom); if (cameFrom === 'pause') { labels(); drawHud(); drawPlayer(.016); renderer.render(scene, cam); } };
$('resume').onclick = () => { unlock(); show('play'); };
$('sound').onclick = () => { S.sound = !S.sound; unlock(); save(); labels(); }; $('music').onclick = () => { S.music = !S.music; save(); labels(); };
$('looks').onclick = () => { clearPops(); clearBanners(); wardrobe(); show('start'); };
$('reset').onclick = e => { if (e.currentTarget.textContent === 'Start over') { e.currentTarget.textContent = 'Tap again to erase everything'; return; } startOver(); location.reload(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); save(); quiet(); } });

/* ---------- on the title screen: how to install, or which keys to use ---------- */
const iPad = /iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, installed = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
if (iPad && !installed) tipText = 'To install: tap Share in Safari, then Add to Home Screen'; else if (matchMedia('(hover: hover) and (pointer: fine)').matches) tipText = 'W A S D to move, Shift to sneak, Space to jump, J paw, M meow, K zoom. Drag to look around.';
$('tip').textContent = tipText; $('tip').hidden = !tipText; $('silent').hidden = !iPad;
// Keep a copy on the device, so the game also works with no internet.
if ('serviceWorker' in navigator && (!/^(localhost|127\.)/.test(location.hostname) || location.search.includes('offline'))) navigator.serviceWorker.register('sw.js').catch(() => { });

startRewards(); wardrobe(); labels(); advance(0); show('start'); $('play').disabled = false; $('play').textContent = 'Play'; window.catCityReady = true; requestAnimationFrame(frame);
export { cam, renderer, followCat, play };
