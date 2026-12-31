// Sun, moon, sky and clouds, going slowly round from day to night and back.
import * as THREE from './vendor/three.module.min.js';
import { Builder, GLOW } from './build.js';
import { G, P, clamp } from './state.js';

const DAY = 420;   // seconds from one morning to the next
// at: when each look is reached, from 0 to 1. Between two looks, everything blends.
const LOOKS = [
  { at: 0, top: '#4aa8e6', low: '#d9f1f7', fog: '#cfe8ee', sun: '#fff0d0', power: 2.65, air: '#e6f3ff', earth: '#bdb789', glowing: 1.72, night: 0 },
  { at: .5, top: '#4aa8e6', low: '#d9f1f7', fog: '#cfe8ee', sun: '#fff0d0', power: 2.65, air: '#e6f3ff', earth: '#bdb789', glowing: 1.72, night: 0 },
  { at: .6, top: '#7f86cf', low: '#ffbd80', fog: '#f5c79f', sun: '#ffb46e', power: 2.7, air: '#ffdcc6', earth: '#a88a78', glowing: 1.35, night: .45 },
  { at: .69, top: '#1d2560', low: '#4f5fae', fog: '#3b4a8d', sun: '#a9bcff', power: 1.45, air: '#92a4ea', earth: '#4d5688', glowing: 1.35, night: 1 },
  { at: .89, top: '#1d2560', low: '#4f5fae', fog: '#3b4a8d', sun: '#a9bcff', power: 1.45, air: '#92a4ea', earth: '#4d5688', glowing: 1.35, night: 1 },
  { at: .95, top: '#7fa7e0', low: '#ffd3ba', fog: '#f0d3c8', sun: '#ffd0a5', power: 2.3, air: '#f7dfe0', earth: '#a39480', glowing: 1.4, night: .35 },
  { at: 1, top: '#4aa8e6', low: '#d9f1f7', fog: '#cfe8ee', sun: '#fff0d0', power: 2.65, air: '#e6f3ff', earth: '#bdb789', glowing: 1.72, night: 0 }
].map(l => ({ ...l, ...Object.fromEntries(['top', 'low', 'fog', 'sun', 'air', 'earth'].map(k => [k, new THREE.Color(l[k])])) }));

let sun, air, dome, stars, disc, clouds, scene;
const TOWARDS = new THREE.Vector3(28, 46, 24).normalize(), RIGHT = new THREE.Vector3(0, 1, 0).cross(TOWARDS).normalize(), UP = TOWARDS.clone().cross(RIGHT), spot = new THREE.Vector3();
const glassTint = new THREE.Color('#8fbdd6'), lit = new THREE.Color('#ffd27a'), glow = new THREE.Color(1.15, 1.08, .95), white = new THREE.Color('#ffffff'), dusk = new THREE.Color('#7f8fd0');
glassTint.setRGB(glassTint.r / lit.r, glassTint.g / lit.g, glassTint.b / lit.b);   // makes unlit windows look like glass by day
export const SHADOW = { size: 2048, reach: 34 };

export function buildSky(s) {
  scene = s; scene.fog = new THREE.Fog('#cfe8ee', 75, 250);
  air = new THREE.HemisphereLight('#fff', '#888', 1.5); sun = new THREE.DirectionalLight('#fff', 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(SHADOW.size, SHADOW.size); sun.shadow.normalBias = .05; sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left: -SHADOW.reach, right: SHADOW.reach, top: SHADOW.reach, bottom: -SHADOW.reach, near: 1, far: 140 });
  dome = new THREE.Mesh(new THREE.SphereGeometry(360, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
    vertexShader: 'varying float h; void main() { h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 low; varying float h; void main() { gl_FragColor = vec4(mix(low, top, smoothstep(-0.02, 0.5, h)), 1.0);\n#include <colorspace_fragment>\n}'
  }));
  dome.renderOrder = -2;
  const pos = []; for (let i = 0; i < 260; i++) { const a = Math.random() * 6.283, y = .08 + Math.random() * .9, r = Math.sqrt(1 - Math.min(1, y * y)); pos.push(Math.cos(a) * r * 340, y * 340, Math.sin(a) * r * 340); }
  stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: '#fffbe6', size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
  disc = new THREE.Mesh(new THREE.CircleGeometry(15, 32), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false })); disc.renderOrder = -1;
  const c = new Builder(); for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 + Math.random() * .3, r = 110 + Math.random() * 130, y = 58 + Math.random() * 34; for (let k = 0; k < 5; k++) c.ball(Math.cos(a) * r + (k - 2) * 6.5, y + (k % 2) * 2.4, Math.sin(a) * r + (k % 3) * 3, 7.5 - Math.abs(k - 2) * 1.6, 3.9 - Math.abs(k - 2) * .7, 5.4, '#fff', 12); }
  clouds = c.mesh({ shadow: false, material: new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#8f9aa8', fog: false }) }); clouds.receiveShadow = false;
  scene.add(air, sun, sun.target, dome, stars, disc, clouds);
}

const mix = { sun: new THREE.Color() };
export function updateSky(eye) {
  const t = (G.time / DAY + .06) % 1; let i = 0; while (LOOKS[i + 1].at < t) i++;
  const a = LOOKS[i], b = LOOKS[i + 1], k = clamp((t - a.at) / (b.at - a.at), 0, 1), num = key => a[key] + (b[key] - a[key]) * k;
  dome.material.uniforms.top.value.lerpColors(a.top, b.top, k); dome.material.uniforms.low.value.lerpColors(a.low, b.low, k);
  scene.fog.color.lerpColors(a.fog, b.fog, k); air.color.lerpColors(a.air, b.air, k); air.groundColor.lerpColors(a.earth, b.earth, k); air.intensity = num('glowing');
  sun.color.lerpColors(a.sun, b.sun, k); sun.intensity = num('power'); G.night = num('night');
  GLOW.color.lerpColors(glassTint, glow, clamp(G.night * 1.6, 0, 1)); stars.material.opacity = clamp(G.night * 2 - 1, 0, 1); stars.visible = G.night > .5;
  clouds.material.color.lerpColors(white, dusk, G.night); clouds.material.emissive.setRGB(.42 - G.night * .38, .45 - G.night * .39, .5 - G.night * .37); clouds.rotation.y = G.time * .004;
  dome.position.copy(eye); stars.position.copy(eye); disc.position.copy(eye).addScaledVector(TOWARDS, 330); disc.lookAt(eye);
  disc.material.color.copy(mix.sun.lerpColors(a.sun, b.sun, k)).multiplyScalar(1.15); disc.scale.setScalar(1 - G.night * .3);
  // Move the shadow area with the cat in whole pixels, so shadows do not shimmer.
  const px = SHADOW.reach * 2 / sun.shadow.mapSize.x, u = Math.round((P.x * RIGHT.x + P.y * RIGHT.y + P.z * RIGHT.z) / px) * px, v = Math.round((P.x * UP.x + P.y * UP.y + P.z * UP.z) / px) * px, w = P.x * TOWARDS.x + P.y * TOWARDS.y + P.z * TOWARDS.z;
  spot.set(0, 0, 0).addScaledVector(RIGHT, u).addScaledVector(UP, v).addScaledVector(TOWARDS, w); sun.target.position.copy(spot); sun.position.copy(spot).addScaledVector(TOWARDS, 70);
}
export function setShadows(size) { if (sun.shadow.mapSize.x === size) return; sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
