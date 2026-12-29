// Camera paths, hidden joins and lyric cards. You normally edit film.js, not this file.
import * as THREE from 'three';
import { V, lerp, clamp } from './kit.js';
import { loadFont, Cards } from './words.js';
const D2R = Math.PI / 180;
function sample(K, t) {
  const n = K.length; if (t <= K[0][0]) t = K[0][0]; if (t >= K[n - 1][0]) t = K[n - 1][0]; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const f = (k, c) => c === 6 ? Math.log(K[k][c]) : K[k][c], out = [t], h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h;
  const m = (k, c) => { if (k === 0 || k === n - 1) return 0; const a = (f(k, c) - f(k - 1, c)) / (K[k][0] - K[k - 1][0]), b = (f(k + 1, c) - f(k, c)) / (K[k + 1][0] - K[k][0]); if (a * b <= 0) return 0; const w1 = 2 * (K[k + 1][0] - K[k][0]) + (K[k][0] - K[k - 1][0]), w2 = (K[k + 1][0] - K[k][0]) + 2 * (K[k][0] - K[k - 1][0]); return (w1 + w2) / (w1 / a + w2 / b); };
  for (let c = 1; c < 10; c++) { const a = f(i, c), b = f(i + 1, c), v = (2 * u ** 3 - 3 * u ** 2 + 1) * a + (u ** 3 - 2 * u ** 2 + u) * h * m(i, c) + (-2 * u ** 3 + 3 * u ** 2) * b + (u ** 3 - u ** 2) * h * m(i + 1, c); out.push(c === 6 ? Math.exp(v) : v); } return out;
}
const smoothSample = (K, t) => { const o = Array(10).fill(0), W = [[-.09, .15], [-.045, .22], [0, .26], [.045, .22], [.09, .15]]; for (const [d, w] of W) sample(K, t + d).forEach((v, c) => o[c] += w * (c === 6 ? Math.log(v) : v)); o[6] = Math.exp(o[6]); return o; };
function pose(k) { const [, x, y, z, yaw, pit, d, fov, roll, fo] = k, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-pit * D2R, yaw * D2R, roll * D2R, 'YXZ')), pos = V(0, 0, d).applyQuaternion(q).add(V(x, y, z)); return { pos, quat: q, fov, dist: d, focus: Math.max(.02, d - fo), near: d > 70 ? d * .2 : Math.max(.004, d * .03), far: d > 70 ? d * 9 : 60 + d * 60 }; }


export const GRADE = { bloom: .4, expo: 1, sat: 1.1, sh: [1, 1, 1], li: [1, 1, 1] };
export const mixGrade = (a, b, k) => { a = { ...GRADE, ...a }; b = { ...GRADE, ...b }; return { bloom: lerp(a.bloom, b.bloom, k), expo: lerp(a.expo, b.expo, k), sat: lerp(a.sat, b.sat, k), sh: a.sh.map((v, i) => lerp(v, b.sh[i], k)), li: a.li.map((v, i) => lerp(v, b.li[i], k)) }; };

// A world seen through an opening (picture, window, heart, door) in another world.
// opening: Object3D in the outer world. anchor: the point of the inner world that sits at the opening. k: inner units per outer unit.
export function throughOpening(opening, anchor, k) {
  return p => { opening.updateWorldMatrix(true, false); const o = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); opening.matrixWorld.decompose(o, q, s); q.invert();
    return { pos: p.pos.clone().sub(o).applyQuaternion(q).multiplyScalar(k).add(anchor), quat: q.clone().multiply(p.quat), fov: p.fov, dist: p.dist * k, focus: p.focus * k, ap: p.ap * k, near: Math.max(.02, p.near * k), far: Math.max(200, p.far * k) }; };
}

// cfg: { worlds:{id:World}, paths:{id:[camera keys]}, shots:[{until, world, portals:[{slot, world, map, from, to}]}], aperture:[[t,value]...], grade:t=>grade, fast:[[from,to]...] }
export async function direct(E, cfg) {
  const font = await loadFont(), W = cfg.worlds, idOf = new Map(Object.entries(W).map(([k, w]) => [w, k]));
  const AP = cfg.aperture || [[0, .015], [1, .015]], ap = t => { let i = 0; while (i < AP.length - 2 && t > AP[i + 1][0]) i++; return lerp(AP[i][1], AP[i + 1][1], clamp((t - AP[i][0]) / (AP[i + 1][0] - AP[i][0]))); };
  const poseAt = (t, w) => { const p = pose(smoothSample(cfg.paths[idOf.get(w)], t)); p.ap = p.focus * ap(t); return p; };
  const cards = new Cards(font, poseAt); for (const w of Object.values(W)) w.lensShift = (o, f) => cards.shift(w, o, f);
  const shotAt = t => cfg.shots.find(s => t < s.until) || cfg.shots.at(-1), live = (p, t) => t >= (p.from ?? -1) && t < (p.to ?? 1e9);
  const film = {
    cards, poseAt, shutter: cfg.shutter ?? .5, duration: cfg.duration, boost: t => (cfg.fast || []).some(([a, b]) => t > a && t < b) ? 2 : 1,
    // words: [{w, s, show?}], o: { world, rows:[[0,1],[2]], y, h, tp, out, sty, style, size, follow }
    card(words, o) { cards.add({ words, tp: words[0].s + .5, out: words.at(-1).s + 1, rows: [words.map((_, i) => i)], y: -.55, h: .18, follow: 1, ...o, world: W[o.world] }); },
    update(t, first) { const s = shotAt(t), need = new Set([W[s.world], ...(s.portals || []).filter(p => live(p, t)).map(p => W[p.world])]); for (const w of need) w.update?.(t, first, poseAt); cards.update(t); },
    view(t) { const s = shotAt(t), p = poseAt(t, W[s.world]), portals = []; W[s.world].scene.updateMatrixWorld(true); for (const q of s.portals || []) if (live(q, t)) portals[q.slot || 0] = { world: W[q.world], pose: q.map(p, t) }; return { main: { world: W[s.world], pose: p }, portals, grade: { ...GRADE, ...(cfg.grade ? cfg.grade(t) : {}) } }; },
    // How well does the picture match where the main world changes? Large numbers mean a visible cut.
    joins() { return cfg.shots.slice(0, -1).map((s, i) => { const n = cfg.shots[i + 1], t = s.until, a = poseAt(t, W[s.world]), b0 = poseAt(t, W[n.world]); W[n.world].update?.(t, true, poseAt); W[s.world].update?.(t, true, poseAt);
      const inn = (n.portals || []).find(p => p.world === s.world && live(p, t)), out = (s.portals || []).find(p => p.world === n.world && live(p, t - .01)); if (!inn && !out) return { t, from: s.world, to: n.world, linked: false };
      const x = inn ? a : out.map(a, t), y = inn ? inn.map(b0, t) : b0; return { t, from: s.world, to: n.world, linked: true, positionErrorPct: +(100 * x.pos.distanceTo(y.pos) / Math.max(.01, x.dist)).toFixed(2), angleErrorDeg: +(x.quat.angleTo(y.quat) / D2R).toFixed(2), zoomErrorDeg: +Math.abs(x.fov - y.fov).toFixed(2) }; }); },
  };
  return film;
}
