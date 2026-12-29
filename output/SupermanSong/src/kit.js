import * as THREE from 'three';
import { mergeGeometries } from './../vendor/jsm/utils/BufferGeometryUtils.js';
export { mergeGeometries };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// 0 before, overshoots, settles at 1
export const pop = (t, d = .34) => { const x = t / d; if (x <= 0) return 0; if (x > 4) return 1; return 1 - Math.exp(-4.2 * x) * Math.cos(5.2 * x); };
export const pulse = (t, d = .5) => t < 0 ? 0 : Math.exp(-t / d * 3) * Math.sin(Math.min(t / .05, 1) * Math.PI / 2);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

const noise2 = (() => { const r = rng(7), p = Array.from({ length: 65536 }, () => r()); return (x, y, n) => { const xi = Math.floor(x), yi = Math.floor(y), f = (a, b) => p[(((a % n) + n) % n) + (((b % n) + n) % n) * 256], u = x - xi, v = y - yi, s = q => q * q * (3 - 2 * q); return lerp(lerp(f(xi, yi), f(xi + 1, yi), s(u)), lerp(f(xi, yi + 1), f(xi + 1, yi + 1), s(u)), s(v)); }; })();
export const fbm = (x, y, n = 8, o = 5) => { let s = 0, a = .5, k = 1; for (let i = 0; i < o; i++) { s += a * noise2(x * k, y * k, n * k); a *= .5; k *= 2; } return s; };
const texCache = {};
export function tex(name, fn, size = 512, repeat = 1, srgb = false) {
  const key = name + repeat; if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const v = fn(x / size, y / size), i = (y * size + x) * 4; const a = Array.isArray(v) ? v : [v, v, v]; im.data[i] = a[0] * 255; im.data[i + 1] = a[1] * 255; im.data[i + 2] = a[2] * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return texCache[key] = t;
}
export const T = {
  clay: r => tex('clay', (u, v) => clamp(.25 + fbm(u * 8, v * 8, 8, 6) * .6), 512, r),
  weave: r => tex('weave', (u, v) => .5 + .25 * Math.sin(u * 402.1) * (Math.sin(v * 201) > 0 ? 1 : .3) + .25 * Math.sin(v * 402.1), 512, r),
  veins: r => tex('veins', (u, v) => { const a = (u - .5) / (.25 + v), s = Math.pow(Math.abs(Math.sin(a * 15 + fbm(u * 6, v * 6, 8, 3) * 3)), .5); return clamp(s * .55 + fbm(u * 8, v * 8, 8, 5) * .45); }, 512, r),
  wood: r => tex('wood', (u, v) => { const g = fbm(u * 4, v * 40, 64, 4), k = .55 + g * .55 - (Math.abs((v * 6) % 1 - .5) > .485 ? .3 : 0); return [.62 * k, .36 * k, .2 * k]; }, 512, r, true),
};
export function mat(color, o = {}) {
  const { trans, skin, bump, bumpScale = 1, ...rest } = o;
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: .55, ...rest });
  if (bump) { m.bumpMap = bump; m.bumpScale = bumpScale; }
  m.defines = { ...m.defines }; if (trans) m.defines.TRANS = trans.toFixed(3); if (skin) m.defines.SKIN = skin.toFixed(3);
  return m;
}
export const glow = (color, i = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i) });
export function mesh(g, m, x = 0, y = 0, z = 0, s, shadow = true) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (s !== undefined) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.castShadow = o.receiveShadow = shadow; return o; }
export const sph = (r = 1, d = 40) => new THREE.SphereGeometry(r, d, Math.round(d * .7));
export const cap = (r, l, d = 20) => new THREE.CapsuleGeometry(r, l, 10, d);
export const lathe = (pts, seg = 64) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(48), seg);
export function deform(g, fn) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, i); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
export function tint(g, fn) { const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(), uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { fn(c, p.getX(i), p.getY(i), p.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
export const tube = (pts, r, seg = 40, closed = false, taper) => { const c = new THREE.CatmullRomCurve3(pts, closed), g = new THREE.TubeGeometry(c, seg, r, 12, closed); if (taper) { const p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, q); const k = taper(i / seg); for (let j = 0; j <= 12; j++) { const n = i * 13 + j; v.fromBufferAttribute(p, n).sub(q).multiplyScalar(k).add(q); p.setXYZ(n, v.x, v.y, v.z); } } g.computeVertexNormals(); } return g; };
export function heartShape(s = 1) { const h = new THREE.Shape(); h.moveTo(0, -.95 * s); h.bezierCurveTo(-.35 * s, -.55 * s, -1.05 * s, -.15 * s, -1.05 * s, .4 * s); h.bezierCurveTo(-1.05 * s, .85 * s, -.7 * s, 1 * s, -.5 * s, 1 * s); h.bezierCurveTo(-.25 * s, 1 * s, -.07 * s, .83 * s, 0, .62 * s); h.bezierCurveTo(.07 * s, .83 * s, .25 * s, 1 * s, .5 * s, 1 * s); h.bezierCurveTo(.7 * s, 1 * s, 1.05 * s, .85 * s, 1.05 * s, .4 * s); h.bezierCurveTo(1.05 * s, -.15 * s, .35 * s, -.55 * s, 0, -.95 * s); return h; }
export const extrude = (sh, depth, bevel, seg = 5, cs = 24) => new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: cs });
// thick crescent = a smile, lying in XY, opening upwards. width 2 (x -1..1)
export function crescent(depth = .3) {
  const n = 72, m = 28, pos = [], idx = [], uv = [];
  for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, th = u * 1.18, w = Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.4), .62) * .27 + .012, R = 1.08, cx = R * Math.sin(th), cy = -R * Math.cos(th) + .72;
    for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, nr = Math.cos(a) * w, nz = Math.sin(a) * w * depth / .27; pos.push(cx + Math.sin(th) * nr, cy - Math.cos(th) * nr, nz); uv.push(i / n * 3, j / m); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function inst(geo, material, items, shadow = true) { const m = new THREE.InstancedMesh(geo, material, items.length), o = new THREE.Object3D(), c = new THREE.Color(); items.forEach((it, i) => { o.position.set(...it.p); o.rotation.set(...(it.r || [0, 0, 0])); Array.isArray(it.s) ? o.scale.set(...it.s) : o.scale.setScalar(it.s ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (it.c) m.setColorAt(i, c.set(it.c)); }); m.castShadow = m.receiveShadow = shadow; m.frustumCulled = false; return m; }

// ---------- rose ----------
function petalGeo(f, r0, h, W, seg = 22) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) {
    const u = i / seg * 2 - 1, v0 = j / seg, v = v0 * (1 - .17 * Math.pow(Math.abs(u), 2.6)), w = Math.pow(Math.sin(Math.PI * (.1 + .74 * v0)), .55), a = u * W / 2 * w;
    const curl = Math.pow(clamp((v - .62) / .38), 2) * (.1 + .3 * f), bulge = Math.sin(Math.PI * Math.min(v * 1.05, 1)) * (.1 + .13 * f), wave = Math.sin(u * 5 + f * 40) * .018 * v * v;
    const rho = r0 + bulge + curl + wave + Math.abs(u) ** 3 * .05 * v, y = v * h - curl * .35 - .02 * Math.cos(u * 3.2) * v;
    pos.push(rho * Math.sin(a), y, rho * Math.cos(a)); uv.push(i / seg, v0);
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function rose({ n = 30, base = '#5c0016', tip = '#ff3f68', from = 0, trans = .7, seg = 22, sepals = true, dew = 0 } = {}) {
  const g = new THREE.Group(), petals = [], A = new THREE.Color(base), B = new THREE.Color(tip), r = rng(3);
  const m = mat(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: .5, sheen: 1, sheenRoughness: .35, sheenColor: new THREE.Color('#ff8fa8'), trans, bump: T.veins(1), bumpScale: .45 });
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1); if (f < from) continue;
    const r0 = .035 + .36 * Math.pow(f, .85), h = .92 - .12 * f + r() * .05, W = lerp(3.3, 1.75, Math.pow(f, .6));
    const geo = tint(petalGeo(f, r0, h, W, seg), (c, x, y, z, u, v) => c.copy(A).lerp(B, clamp(Math.pow(v, 1.5) * (.55 + .5 * f) + .06)));
    const hinge = new THREE.Group(), p = mesh(geo, m); hinge.position.y = f * -.05; hinge.rotation.order = 'YXZ'; hinge.rotation.y = i * 2.39996 + r() * .2; hinge.add(p); g.add(hinge); petals.push({ hinge, f, ph: r() });
  }
  if (sepals) { const gm = mat('#4d7a35', { side: THREE.DoubleSide, trans: .4, bump: T.clay(2) }); for (let i = 0; i < 5; i++) { const s = mesh(petalGeo(.5, .1, .6, 1.3, 10), gm); const q = new THREE.Group(); q.rotation.order = 'YXZ'; q.rotation.set(1.55, i * 1.2566, 0); q.position.y = -.02; q.add(s); g.add(q); } }
  if (dew) { const dm = mat('#ffffff', { roughness: .02, transmission: 0, transparent: true, opacity: .42, clearcoat: 1, envMapIntensity: 2.2, specularIntensity: 1 }); for (let i = 0; i < dew; i++) { const P = petals[Math.floor(petals.length * (.25 + .7 * r()))], pg = P.hinge.children[0].geometry.attributes, k = Math.floor((.55 + r() * .3) * seg) * (seg + 1) + Math.floor((.25 + r() * .5) * seg); const s = .012 + r() * .022, d = mesh(sph(1, 20), dm, pg.position.getX(k) - pg.normal.getX(k) * 0, pg.position.getY(k), pg.position.getZ(k), [s, s, s]); d.castShadow = false; P.hinge.add(d); } }
  g.userData.open = (o) => { for (const p of petals) p.hinge.rotation.x = (lerp(-.1, 1.12, Math.pow(p.f, 1.35)) * o) + (1 - o) * -.1 * (1 - p.f) + .012 * Math.sin(o * 9 + p.ph * 6); };
  g.userData.open(1); return g;
}

// ---------- petals flying ----------
export function petalSwarm(count, path, { color = ['#ff4a70', '#ff8aa4', '#d81e48', '#ffc1cc'], size = .05, seed = 5, emissive = 0 } = {}) {
  const r = rng(seed), g = petalGeo(.6, .12, 1, 1.9, 6); g.translate(0, -.5, -.2);
  const m = mat(0xffffff, { side: THREE.DoubleSide, trans: .8, roughness: .5, emissive: new THREE.Color('#ff5a78'), emissiveIntensity: emissive });
  const it = Array.from({ length: count }, () => ({ p: [0, 0, 0], c: color[Math.floor(r() * color.length)] })), im = inst(g, m, it), o = new THREE.Object3D();
  const rnd = it.map(() => [r(), r(), r(), r(), r(), r()]);
  im.userData.update = (t) => { rnd.forEach((q, i) => { const s = path(o.position, q, t, i, o); o.rotation.set(q[3] * 6 + t * (1 + q[4] * 2.5), q[4] * 6 + t * (.6 + q[5] * 2), q[5] * 6 + t * q[3]); o.scale.setScalar(Math.max(1e-5, s * size * (.6 + q[2] * .8))); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; };
  return im;
}

// ---------- dissolve: hides a character bit by bit with a glowing edge ----------
export function dissolvable(root) {
  const u = { cut: { value: -10 }, edgeC: { value: new THREE.Color('#ff9a6a').multiplyScalar(5) }, sc: { value: 1 } }, seen = new Map();
  const hook = (m) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 dW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n dW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 dW; uniform float cut,sc; uniform vec3 edgeC;
      float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float dd=dW.y+(n3(dW*sc*14.)-.5)*.42/sc-cut; if(dd<0.) discard;');
    if (s.fragmentShader.includes('#include <opaque_fragment>')) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb+=edgeC*smoothstep(.045/sc,0.,dd);'); }; m.customProgramCacheKey = () => 'dissolve'; };
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); hook(dm);
  root.traverse(o => { if (o.isMesh && !o.userData.noDissolve) { if (!seen.has(o.material)) { const c = o.material.clone(); c.defines = { ...o.material.defines }; hook(c); seen.set(o.material, c); } o.material = seen.get(o.material); if (!o.isInstancedMesh) o.customDepthMaterial = dm; } });
  return u;
}
