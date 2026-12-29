// Lyric cards: real 3D letters placed in the world, each word popping in when it is sung.
import * as THREE from 'three';
import { TTFLoader } from '../vendor/jsm/loaders/TTFLoader.js'; import { FontLoader } from '../vendor/jsm/loaders/FontLoader.js';
import { mat, pop, ss, clamp } from './kit.js';
export async function loadFont() { return new FontLoader().parse(await new TTFLoader().loadAsync('./fonts/Anek800.ttf')); }
const cache = {};
function letter(font, ch, depth) { const k = ch + depth; if (cache[k]) return cache[k]; const g = new THREE.ExtrudeGeometry(font.generateShapes(ch, 1), { depth, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 4, curveSegments: 10 }); g.computeBoundingBox(); const b = g.boundingBox, cx = (b.min.x + b.max.x) / 2; g.translate(-cx, -.36, -depth / 2); const gl = font.data.glyphs[ch]; return cache[k] = { g, cx, adv: gl.ha / font.data.resolution + .07 }; }
const STY = {
  cream: ['#fff6e2', '#a30d35', .5], amber: ['#ffdc94', '#6e160c', .7], night: ['#fff6e0', '#43207c', 1.0], milk: ['#ffffff', '#c01850', .8], red: ['#f01440', '#fff4e8', .35], gold: ['#ffcb3d', '#9c1c0a', .45],
};
// Malayalam, Tamil, Hindi, Arabic and so on: the browser shapes the word, and stacked layers give it thickness.
const NATIVE = '"Nirmala UI","Malayalam Sangam MN","Tamil Sangam MN","Kohinoor Devanagari","Noto Sans Malayalam","Noto Sans Tamil","Noto Sans Devanagari",sans-serif';
export const isLatin = w => /^[\x20-\x7e]+$/.test(w);
function nativeWord(text) {
  if (cache['n' + text]) return cache['n' + text]; const px = 220, c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `800 ${px}px ${NATIVE}`; const w = Math.ceil(g.measureText(text).width) + 70; c.width = w; c.height = px * 1.75;
  const draw = (stroke) => { g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px ${NATIVE}`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = '#fff'; if (stroke) { g.lineWidth = 26; g.strokeText(text, 35, px * 1.2); } g.fillText(text, 35, px * 1.2); const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); const t = new THREE.CanvasTexture(k); t.anisotropy = 8; return t; };
  const k = .92 / px; return cache['n' + text] = { thin: draw(false), fat: draw(true), g: new THREE.PlaneGeometry(c.width * k, c.height * k), adv: (w - 40) * k };
}
function layered(n, [front, side]) { const g = new THREE.Group(), mk = (m, map, z, i) => { const q = m.clone(); q.alphaMap = map; q.alphaTest = .5; const o = new THREE.Mesh(n.g, q); o.position.z = z; o.renderOrder = 1000 + i; o.frustumCulled = false; g.add(o); }; for (let i = 0; i < 9; i++) mk(side, n.fat, -.13 + i * .025, i); mk(front, n.thin, .1, 10); return g; }
export class Cards {
  constructor(font, poseAt) { this.font = font; this.poseAt = poseAt; this.cards = []; }
  // c: {world, words:[{w,s}], rows:[[0,1],[2]], y, h, style:[..per word], tp, follow, out, d, rot}
  add(c) {
    const root = new THREE.Group(); root.renderOrder = 5; const items = [], hot = c.words.map((w, i) => c.style?.[i] || c.sty || 'cream'); let maxW = 0; const rows = c.rows.map(r => { let x = 0; const L = []; r.forEach((wi, q) => { if (q) x += .3; const sz = c.size?.[wi] || 1; const word = c.words[wi].show || c.words[wi].w; if (!isLatin(word)) { const n = nativeWord(word); L.push({ native: n, l: { g: n.g }, wi, x: x + n.adv * sz / 2, sz }); x += n.adv * sz; return; } for (const ch of word.toUpperCase()) { const l = letter(this.font, ch, .22); L.push({ l, wi, x: x + l.cx * sz, sz }); x += l.adv * sz; } }); maxW = Math.max(maxW, x); return { L, w: x, h: Math.max(...r.map(wi => c.size?.[wi] || 1)) }; });
    let y = 0; rows.forEach(r => { r.y = y - r.h * .5; y -= r.h * 1.0 + .2; }); const H = -y;
    const mats = {}; for (const s of new Set(hot)) { const [f, sd, e] = STY[s]; mats[s] = [mat(f, { roughness: .28, clearcoat: .8, clearcoatRoughness: .15, emissive: new THREE.Color(f), emissiveIntensity: e, fog: false }), mat(sd, { roughness: .4, clearcoat: .5, emissive: new THREE.Color(sd), emissiveIntensity: e * .35, fog: false })]; }
    for (const a of Object.values(mats)) a.forEach(m => { m.transparent = true; }); const wipe = new THREE.Mesh(new THREE.PlaneGeometry(1e-4, 1e-4), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); wipe.renderOrder = 999; wipe.frustumCulled = false; wipe.onBeforeRender = r => { r.state.buffers.depth.setMask(true); r.clearDepth(); }; root.add(wipe);
    rows.forEach(r => r.L.forEach(o => { const m = o.native ? layered(o.native, mats[hot[o.wi]]) : new THREE.Mesh(o.l.g, mats[hot[o.wi]]), k = r.L.filter(q => q.wi === o.wi).indexOf(o); m.castShadow = false; m.renderOrder = 1000; m.frustumCulled = false; m.receiveShadow = false; m.position.set(o.x - r.w / 2, r.y + H / 2, 0); root.add(m); items.push({ m, s: c.words[o.wi].s, k, sz: o.sz, x: m.position.x, y: m.position.y }); }));
    c.world.scene.add(root); root.visible = false; this.cards.push({ ...c, root, items, maxW, H, t0: Math.min(...c.words.map(w => w.s)) });
  }
  update(t) {
    for (const c of this.cards) {
      const on = t > c.t0 - .06 && t < c.out + .3; c.root.visible = on; if (!on) continue;
      const te = c.tp + (c.follow ?? .9) * (t - c.tp), P = this.poseAt(te, c.world), d = P.dist * (c.d ?? .72), hh = Math.tan(P.fov * Math.PI / 360) * d, hw = hh * 1080 / 1920;
      const s = Math.min(hw * 2 * (c.fit ?? .84) / c.maxW, hh * 2 * (c.h ?? .2) / c.H);
      c.root.quaternion.copy(P.quat).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...(c.rot || [-.06, 0, 0])))); c.home = new THREE.Vector3((c.x || 0) * hw, c.y * hh, -d).applyQuaternion(P.quat).add(P.pos); c.root.position.copy(c.home); c.root.scale.setScalar(s); c.depth = d;
      const ex = clamp((t - c.out) / .26);
      for (const i of c.items) { const q = pop(t - i.s + .05 - i.k * .014, .2), z = q * (1 - ex * ex * ex), bob = .025 * Math.sin(t * 5.2 + i.x * 1.6); i.m.scale.setScalar(Math.max(1e-4, z * i.sz)); i.m.position.set(i.x, i.y + bob - ex * ex * 1.1, (1 - Math.min(q, 1)) * 1.2); i.m.rotation.set((1 - q) * 1.1, 0, ex * .8 * (i.k % 2 ? 1 : -1) + (1 - q) * .3); }
    }
  }
  shift(world, o, focus) { for (const c of this.cards) if (c.root.visible && c.world === world) c.root.position.copy(c.home).addScaledVector(o, 1 - c.depth / focus); }
}
