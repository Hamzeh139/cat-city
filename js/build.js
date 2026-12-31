// Merges many simple coloured shapes into one mesh, so an iPad can draw a whole block in one go.
import * as THREE from './vendor/three.module.min.js';

export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
export const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });   // lamps and lit windows; sky.js tints it

const cache = new Map();
const shape = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const a = new THREE.Vector3(), b = new THREE.Vector3(), C = new THREE.Color();

export class Builder {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; }

  // paint(x, y, z) can colour each point of the shape, for stripes, patches and shading.
  add(g, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0, paint = null) {
    M.compose(a.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), b.set(sx, sy, sz));
    N.getNormalMatrix(M);
    const p = g.attributes.position, n = g.attributes.normal, start = this.pos.length / 3;
    if (!paint) C.set(color);
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      if (paint) C.set(paint(a.x, a.y, a.z));
      a.applyMatrix4(M); b.fromBufferAttribute(n, i).applyMatrix3(N).normalize();
      this.pos.push(a.x, a.y, a.z); this.nor.push(b.x, b.y, b.z); this.col.push(C.r, C.g, C.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(start + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(start + i);
    return this;
  }
  box(x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) { return this.add(shape('box', () => new THREE.BoxGeometry(1, 1, 1)), x, y, z, w, h, d, c, rx, ry, rz); }
  ball(x, y, z, sx, sy, sz, c, seg = 12, paint = null) { return this.add(shape('ball' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(5, Math.round(seg * .7)))), x, y, z, sx, sy, sz, c, 0, 0, 0, paint); }
  blob(x, y, z, sx, sy, sz, c, ry = 0, paint = null) { return this.add(shape('blob', () => new THREE.IcosahedronGeometry(1, 1)), x, y, z, sx, sy, sz, c, 0, ry, 0, paint); }
  cyl(x, y, z, r, h, c, seg = 10, top = 1, rx = 0, rz = 0) { return this.add(shape('cyl' + seg + '/' + top, () => new THREE.CylinderGeometry(top, 1, 1, seg)), x, y, z, r, h, r, c, rx, 0, rz); }
  cone(x, y, z, r, h, c, seg = 8, rx = 0, ry = 0, rz = 0, paint = null) { return this.add(shape('cone' + seg, () => new THREE.ConeGeometry(1, 1, seg, paint ? 6 : 1)), x, y, z, r, h, r, c, rx, ry, rz, paint); }
  ring(x, y, z, R, r, c, rx = 0, ry = 0, seg = 18) { return this.add(shape('ring' + (r / R).toFixed(3) + seg, () => new THREE.TorusGeometry(1, r / R, 6, seg)), x, y, z, R, R, R, c, rx, ry); }
  // A flat panel on a wall. It faces +z, turned by ry.
  quad(x, y, z, w, h, c, ry = 0) { return this.add(shape('quad', () => new THREE.PlaneGeometry(1, 1)), x, y, z, w, h, 1, c, 0, ry); }
  // A flat panel on the ground.
  flat(x, y, z, w, d, c) { return this.add(shape('flat', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), x, y, z, w, 1, d, c); }
  disc(x, y, z, r, c, seg = 32) { return this.add(shape('disc' + seg, () => new THREE.CircleGeometry(1, seg).rotateX(-Math.PI / 2)), x, y, z, r, 1, r, c); }

  mesh({ shadow = true, material = MAT } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, material);
    m.castShadow = shadow; m.receiveShadow = material === MAT;
    return m;
  }
}
