// Touch, mouse and keyboard. The left thumb walks, the right thumb looks around.
import { G, HOME, clamp } from './state.js';
import { unlock } from './audio.js';

const $ = id => document.getElementById(id), keys = {}, thumb = { x: 0, y: 0 };
export const look = { yaw: HOME.yaw, pitch: .3, idle: 9 };
let walkId = null, lookId = null, startX = 0, startY = 0, lastX = 0, lastY = 0;
const REACH = 54;   // how far to slide the thumb for full speed

// Where the player is pushing: x to the right, y towards the player.
export function steer() {
  let x = thumb.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = thumb.y + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } if (keys.ShiftLeft || keys.ShiftRight) { x *= .5; y *= .5; }
  return { x, y };
}
export function letGo() {
  walkId = lookId = null; thumb.x = thumb.y = 0; for (const k in keys) keys[k] = false;
  $('knob').style.transform = ''; const s = $('stick'); s.classList.remove('live'); s.style.left = s.style.top = '';
}

export function setupControls(actions) {
  const canvas = $('c'), stick = $('stick'), knob = $('knob');
  canvas.addEventListener('pointerdown', e => {
    if (!G.playing) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger already lifted */ }
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && walkId === null) {
      walkId = e.pointerId; startX = e.clientX; startY = e.clientY; stick.style.left = startX + 'px'; stick.style.top = startY + 'px'; stick.classList.add('live'); $('hintMove').hidden = true;
    } else if (lookId === null) { lookId = e.pointerId; lastX = e.clientX; lastY = e.clientY; }
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === walkId) {
      let x = (e.clientX - startX) / REACH, y = (e.clientY - startY) / REACH; const m = Math.hypot(x, y);
      // Past the edge, the stick follows the thumb, so changing direction is always quick.
      if (m > 1) { x /= m; y /= m; startX = e.clientX - x * REACH; startY = e.clientY - y * REACH; stick.style.left = startX + 'px'; stick.style.top = startY + 'px'; }
      thumb.x = x; thumb.y = y; knob.style.transform = `translate(${x * 44}px,${y * 44}px)`;
    } else if (e.pointerId === lookId) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY; look.yaw -= dx * .0062; look.pitch = clamp(look.pitch + dy * .0045, -.12, 1.2); look.idle = 0; lastX = e.clientX; lastY = e.clientY;
      if (Math.abs(dx) > 2) $('hintLook').hidden = true;
    }
  });
  const lift = e => { if (e.pointerId === walkId) { const other = lookId; letGo(); lookId = other; } if (e.pointerId === lookId) lookId = null; };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, lift);

  for (const [id, action] of Object.entries({ bJump: actions.jump, bPaw: actions.paw, bMeow: actions.meow, bZoom: actions.zoom })) {
    const b = $(id), off = () => b.classList.remove('on');
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); if (G.playing) action(); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off);
  }
  addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey) return; keys[e.code] = true; unlock(); if (!G.playing) return;
    const action = { Space: actions.jump, KeyJ: actions.paw, KeyE: actions.paw, KeyM: actions.meow, KeyK: actions.zoom, KeyQ: actions.zoom, Escape: actions.pause }[e.code];
    if (action) { e.preventDefault(); action(); }
  });
  addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', letGo);
  // Sound may only start on the lift of a finger; dragging and pinching must never move the page.
  for (const n of ['touchend', 'pointerup', 'click']) addEventListener(n, unlock);
  for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (!e.target.closest?.('.screen')) e.preventDefault(); }, { passive: false });
}
