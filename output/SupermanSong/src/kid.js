// Two original toy-like characters: a girl in a pattu pavada and a boy in shirt and mundu.
import * as THREE from 'three';
import { V, lerp, clamp, ss, rng, mat, mesh, sph, cap, lathe, deform, tint, tube, T, rose, inst } from './kit.js';

const HR = .36, HS = [1.04, .95, .97];
const headShape = (v) => { const y = v.y / HR; if (y < 0) { v.x *= 1 + .07 * Math.sin(clamp(-y) * Math.PI); v.z *= 1 + .04 * Math.sin(clamp(-y) * Math.PI); } };
// z on the face surface for a given x,y (head-local)
export function faceZ(x, y) { const yy = y / HS[1], w = yy < 0 ? 1 + .07 * Math.sin(clamp(-yy / HR) * Math.PI) : 1, wz = yy < 0 ? 1 + .04 * Math.sin(clamp(-yy / HR) * Math.PI) : 1, xx = x / HS[0] / w; return Math.sqrt(Math.max(0, HR * HR - xx * xx - yy * yy)) * HS[2] * wz; }

function hairCap(line, thick, groove) {
  return deform(new THREE.SphereGeometry(HR, 180, 130), (v) => {
    const n = v.clone().normalize(); headShape(v); v.multiply(V(...HS));
    const d = line(n), k = ss(-.05, .07, d), g = groove(n) * k; v.multiplyScalar(lerp(.9, 1 + thick + g, k));
  });
}
// kind: 'girl' | 'boy' | 'moon' (a face without hair). look: { skin, hair, top, bottom, border, trim, rose:false }
export function buildKid(kind, look = {}) {
  const moon = kind === 'moon', girl = kind === 'girl' || moon, G = new THREE.Group(), body = new THREE.Group(), neck = new THREE.Group(), head = new THREE.Group();
  G.add(body); const r = rng(girl ? 11 : 12);
  const skinC = look.skin || (moon ? '#fff0cf' : girl ? '#a96a45' : '#8a5238');
  const skin = mat(skinC, { skin: moon ? .3 : .26, roughness: moon ? .8 : .5, ...(moon ? { emissive: new THREE.Color('#ffc978'), emissiveIntensity: .6 } : {}), sheen: .4, sheenRoughness: .5, sheenColor: new THREE.Color('#ffb48a'), bump: T.clay(3), bumpScale: moon ? 5 : .25 });
  const hair = mat(look.hair || '#140b0a', { roughness: .38, clearcoat: .35, clearcoatRoughness: .35, sheen: .6, sheenColor: new THREE.Color('#6b4030'), sheenRoughness: .4 });
  const ink = mat('#0d0706', { roughness: .08, clearcoat: 1, clearcoatRoughness: .03 }), white = mat('#ffffff', { emissive: 0xffffff, emissiveIntensity: .7, roughness: .3 });
  const gold = mat('#ffc65c', { metalness: 1, roughness: .24 });
  const add = (p, o) => (p.add(o), o);
  // --- head
  body.add(neck); neck.position.y = .72; neck.add(head); head.position.y = .3;
  const hg = deform(new THREE.SphereGeometry(HR, 96, 72), v => { headShape(v); v.multiply(V(...HS)); }); add(head, mesh(hg, skin));
  if (!girl) for (const s of [-1, 1]) { add(head, mesh(sph(.075, 24), skin, s * .375, -.03, -.01, [.6, 1, .8])); }
  add(head, mesh(sph(.03, 20), skin, 0, -.055, faceZ(0, -.055) + .006, [1.1, .85, .9]));
  const blushM = new THREE.MeshBasicMaterial({ color: '#ff4a5a', transparent: true, opacity: .34, depthWrite: false, alphaMap: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() });
  for (const s of [-1, 1]) { const x = s * .205, y = -.1, b = mesh(new THREE.PlaneGeometry(.13, .095, 8, 8), blushM, 0, 0, 0, undefined, false); deform(b.geometry, v => { v.x += x; v.y += y; v.z = faceZ(v.x, v.y) + .004; }); b.userData.noDissolve = false; head.add(b); }
  // eyes
  const eyes = [], EX = .128, EY = .005;
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * EX, EY, faceZ(EX, EY) - .012); e.rotation.y = s * .36; head.add(e);
    const ball = new THREE.Group(); e.add(ball); add(ball, mesh(sph(1, 36), ink, 0, 0, 0, [.05, .069, .03]));
    const iris = add(ball, mesh(sph(1, 24), mat(girl ? '#5a2a12' : '#4a2410', { emissive: new THREE.Color('#7a3a14'), emissiveIntensity: .35, roughness: .15 }), 0, -.024, .0115, [.032, .034, .019]));
    const hl = new THREE.Group(); ball.add(hl); add(hl, mesh(sph(.0155, 16), white, -.015, .027, .0245, [1, 1.15, .5], false)); add(hl, mesh(sph(.0075, 12), white, .017, -.02, .026, [1, 1, .5], false));
    const lid = add(e, mesh(tube([V(-.055, .006, .012), V(-.03, -.016, .026), V(0, -.024, .031), V(.03, -.016, .026), V(.055, .006, .012)], .0085, 24, false, k => .35 + .65 * Math.sin(Math.PI * k)), ink));
    const lashes = new THREE.Group(); e.add(lashes);
    if (girl) for (const [a, l] of [[.55, .034], [.15, .03]]) { const q = mesh(tube([V(0, 0, 0), V(l * .6, l * .25, 0), V(l, l * .75, 0)], .006, 8, false, k => 1.1 - k), ink, .036, .035 + a * .02, .016); q.rotation.z = a * .6; if (s < 0) { q.position.x *= -1; q.rotation.y = Math.PI; } lashes.add(q); }
    const brow = add(head, mesh(tube([V(-.05, -.008, 0), V(0, .008, .006), V(.05, -.006, 0)], girl ? .0085 : .0125, 16, false, k => .4 + .6 * Math.sin(Math.PI * k)), hair, s * EX, .125, faceZ(EX, .125) + .004)); brow.rotation.y = s * .36;
    eyes.push({ s, ball, lid, lashes, brow, hl, iris });
  }
  // mouth: a curve whose shape changes, plus an open laughing mouth
  const lipM = mat(girl ? '#7a1526' : '#5c1a18', { roughness: .4 }), SG = 28, lip = mesh(new THREE.TubeGeometry(new THREE.LineCurve3(V(0, 0, 0), V(1, 0, 0)), SG, .01, 8), lipM); lip.frustumCulled = false; head.add(lip);
  const open = new THREE.Group(); head.add(open);
  const mouthPt = (u, w, c, y) => { const x = u * w, yy = y + c * (u * u - .45); return V(x, yy, faceZ(x, yy) + .003); };
  const oG = new THREE.BufferGeometry(), NN = 24, MM = 8; oG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NN + 1) * (MM + 1) * 3), 3)); { const id = []; for (let i = 0; i < NN; i++) for (let j = 0; j < MM; j++) { const a = i * (MM + 1) + j, b = a + MM + 1; id.push(a, b, a + 1, b, b + 1, a + 1); } oG.setIndex(id); }
  const colr = new Float32Array((NN + 1) * (MM + 1) * 3); oG.setAttribute('color', new THREE.BufferAttribute(colr, 3)); const openM = mesh(oG, mat(0xffffff, { vertexColors: true, roughness: .35, side: THREE.DoubleSide })); openM.frustumCulled = false; open.add(openM);
  function setMouth(smile, op, w = 1) {
    const ww = lerp(.045, .115, clamp(smile)) * w, c = lerp(-.01, .062, clamp((smile + .3) / 1.3)), y = -.135, pts = []; for (let i = 0; i <= 8; i++) pts.push(mouthPt(i / 4 - 1, ww, c, y));
    const g = tube(pts, .0095, SG, false, k => .55 + .45 * Math.sin(Math.PI * k)); lip.geometry.dispose(); lip.geometry = g;
    openM.visible = op > .02; if (!openM.visible) return; const P = oG.attributes.position, col = oG.attributes.color;
    for (let i = 0; i <= NN; i++) for (let j = 0; j <= MM; j++) { const u = i / NN * 2 - 1, v = j / MM, top = mouthPt(u, ww, c, y), d = Math.sqrt(Math.max(0, 1 - u * u)) * .11 * op, yy = top.y + (c * .25 * (1 - u * u)) * op - v * d, x = top.x, n = i * (MM + 1) + j; P.setXYZ(n, x, yy, faceZ(x, yy) + .005); const teeth = v < .24 && Math.abs(u) < .86, tongue = v > .5 && v < .88 && Math.abs(u) < .6; col.setXYZ(n, teeth ? .95 : tongue ? .75 : .16, teeth ? .9 : tongue ? .16 : .02, teeth ? .85 : tongue ? .2 : .025); }
    P.needsUpdate = col.needsUpdate = true; oG.computeVertexNormals();
  }
  // hair
  const extras = {};
  if (girl) {
    if (!moon) head.add(mesh(hairCap(n => { const yy = n.y + .22, e = Math.hypot(n.x / .84, yy / (yy > 0 ? .8 : 1.7)) - 1; return Math.max(e * .75, -n.z - .12 + (n.y < -.55 ? (n.y + .55) * 3 : 0)); }, .085, n => { const p = Math.abs(n.x) < .05 && n.z > -.5 ? -.045 * (1 - Math.abs(n.x) / .05) : 0; return p + .0022 * Math.sin(Math.atan2(n.y, Math.abs(n.x)) * 46); }), hair));
    extras.braids = [];
    if (!moon) for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(s * .33, -.16, -.1); head.add(b); for (let i = 0; i < 9; i++) { const k = i / 8, q = mesh(sph(1, 22), hair, s * (.035 + .05 * Math.sin(k * 2.4)) + (i % 2 ? .016 : -.016), -.05 - i * .058, .02 + .03 * Math.sin(k * 3), [.062 - .02 * k, .05, .055 - .016 * k]); q.rotation.z = (i % 2 ? .5 : -.5); b.add(q); } const bow = mat('#e8204c', { roughness: .4, sheen: 1, sheenColor: new THREE.Color('#ff9ab0') }), y = -.55; for (const k of [-1, 1]) b.add(mesh(sph(1, 20), bow, s * .07 + k * .045, y, .045, [.045, .03, .022])); b.add(mesh(sph(.02, 16), bow, s * .07, y, .06)); b.add(mesh(sph(1, 20), hair, s * .07, y - .07, .04, [.03, .055, .03])); extras.braids.push(b); }
    const R = rose({ n: 26, dew: 26, seg: 22 }); R.scale.setScalar(.155); R.position.set(-.235, .245, .2); R.rotation.set(.95, 0, .62); if (look.rose !== false) head.add(R); extras.rose = R;
    if (look.rose !== false) for (const [a, z] of [[1.7, .3], [2.9, -.3]]) { const l = mesh(deform(new THREE.SphereGeometry(1, 24, 16), v => { v.set(v.x * .085, v.y * .035 * (1 - Math.abs(v.x) * .3), v.z * .012 + v.x * v.x * .02); }), mat('#4f8a3c', { trans: .5, bump: T.veins(1) }), -.235 + Math.cos(a) * .15, .235 + Math.sin(a) * .11, .2); l.rotation.set(0, z, a); head.add(l); }
    add(head, mesh(sph(.012, 14), mat('#c0102c', { roughness: .3 }), 0, .1, faceZ(0, .1) + .002, [1, 1, .5]));
    for (const s of [-1, 1]) { add(head, mesh(sph(.022, 18), gold, s * .372, -.135, .085)); add(head, mesh(new THREE.ConeGeometry(.026, .035, 20, 1, true), gold, s * .372, -.166, .085)); }
  } else {
    if (!moon) head.add(mesh(hairCap(n => { const lineY = .36 + .08 * Math.sin(n.x * 5 + 1) - (Math.abs(n.x) > .7 ? (Math.abs(n.x) - .7) * 2.6 : 0); return Math.max(n.y - lineY, -n.z - .22 + (n.y < -.35 ? (n.y + .35) * 3 : 0)); }, .06, () => 0), hair));
    const c = []; for (let i = 0; i < 210; i++) { const y = 1 - 1.15 * (i + .5) / 210, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), x = q * Math.cos(a), z = q * Math.sin(a); if (z > .25 && y < .4 + .07 * Math.sin(x * 9)) continue; if (y < .12 && z > -.12) continue; const R = HR * (1.09 + .05 * r()), s = .052 + r() * .03; c.push({ p: [x * R * 1.04, y * R + .01, z * R], r: [r() * 6, r() * 6, r() * 6], s: [s, s * .82, s] }); }
    const cg = deform(sph(1, 22), v => { const a = Math.atan2(v.z, v.x) + v.y * 3.2; v.multiplyScalar(1 + .035 * Math.sin(a * 3)); }); const im = inst(cg, hair, c); head.add(im);
  }
  // --- body
  neck.add(mesh(cap(.075, .06), skin, 0, -.02, 0));
  const limbs = {};
  const cloth = (c, o = {}) => mat(c, { roughness: .72, sheen: 1, sheenRoughness: .45, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), .5), bump: T.weave(3), bumpScale: .5, side: THREE.DoubleSide, ...o });
  if (girl) {
    body.add(mesh(lathe([[.001, .74], [.09, .73], [.15, .67], [.165, .56], [.15, .46], [.13, .42]], 48), cloth(look.top || '#0f7a5a')));
    const sk = deform(lathe([[.13, .47], [.2, .42], [.29, .28], [.37, .12], [.4, .06], [.385, .05]], 160), v => { const a = Math.atan2(v.z, v.x), k = clamp((.47 - v.y) / .4), w = 1 + .055 * k * Math.sin(a * 20); v.x *= w; v.z *= w; });
    const R = new THREE.Color(look.bottom || '#d0123f'), D = R.clone().multiplyScalar(.5), O = new THREE.Color(look.border || '#ffbe4a'); tint(sk, (c, x, y, z) => { const a = Math.atan2(z, x); c.copy(R).lerp(D, .5 + .5 * Math.sin(a * 20 + Math.PI)); if (y < .125 && y > .07) c.copy(O); if (Math.abs(y - .15) < .006) c.copy(O); });
    extras.skirt = add(body, mesh(sk, cloth('#ffffff', { vertexColors: true, roughness: .45, sheenColor: new THREE.Color('#ff7a90') })));
    body.add(mesh(new THREE.TorusGeometry(.142, .017, 14, 48), gold, 0, .455, 0)); body.children.at(-1).rotation.x = Math.PI / 2;
    for (let i = 0; i < 15; i++) { const a = (i / 14 - .5) * 2.5; body.add(mesh(sph(.0115, 12), gold, Math.sin(a) * .125, .705 - Math.cos(a) * .06, Math.cos(a) * .09 + .075)); }
  } else {
    body.add(mesh(lathe([[.001, .75], [.1, .735], [.175, .67], [.19, .54], [.185, .42], [.18, .38]], 48), cloth(look.top || '#2aa198')));
    body.add(mesh(tube([V(-.095, .735, .085), V(-.05, .69, .16), V(0, .635, .188), V(.05, .69, .16), V(.095, .735, .085)], .013, 20), cloth('#f3efe2')));
    const sk = deform(lathe([[.175, .42], [.2, .38], [.215, .25], [.225, .13], [.215, .125]], 120), v => { const a = Math.atan2(v.z, v.x), k = clamp((.42 - v.y) / .3); v.multiply(V(1 + .03 * k * Math.sin(a * 11), 1, 1 + .03 * k * Math.sin(a * 11))); });
    const Wt = new THREE.Color(look.bottom || '#f6f0e0'), O = new THREE.Color(look.border || '#e0a63a'); tint(sk, (c, x, y, z) => { c.copy(Wt); const a = Math.atan2(x, z); if (y < .175 && y > .14) c.copy(O); if (Math.abs(a - .35) < .07) c.copy(O); }); body.add(mesh(sk, cloth('#ffffff', { vertexColors: true })));
  }
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * .085, .3, 0); body.add(leg); leg.add(mesh(cap(.052, .16), skin, 0, -.13, 0)); leg.add(mesh(sph(1, 24), skin, 0, -.262, .03, [.056, .04, .085])); if (girl) { const a = mesh(new THREE.TorusGeometry(.052, .008, 10, 30), gold, 0, -.21, 0); a.rotation.x = Math.PI / 2; leg.add(a); }
    const sh = new THREE.Group(); sh.position.set(s * .15, .645, 0); body.add(sh); sh.add(mesh(sph(.068, 24), cloth(look.top || (girl ? '#0f7a5a' : '#2aa198')), s * .012, -.012, 0, [1, 1.12, 1])); sh.add(mesh(cap(.043, .1), skin, 0, -.09, 0));
    const el = new THREE.Group(); el.position.y = -.16; sh.add(el); el.add(mesh(cap(.039, .09), skin, 0, -.065, 0)); el.add(mesh(sph(.052, 24), skin, 0, -.15, .004, [1, 1.05, .85])); el.add(mesh(cap(.016, .02, 12), skin, -s * .04, -.14, .025)); el.children.at(-1).rotation.z = s * .7;
    if (girl) for (let i = 0; i < 3; i++) { const b = mesh(new THREE.TorusGeometry(.043, .0065, 10, 30), i === 1 ? mat('#c8143c', { roughness: .15, clearcoat: 1 }) : gold, 0, -.088 - i * .015, 0); b.rotation.x = Math.PI / 2; el.add(b); }
    limbs[s < 0 ? 'L' : 'R'] = { sh, el, leg };
  }
  // pose: arms [raise forward, raise side, elbow]; legs; head [x,y,z]; eyes 0..1; look [x,y]; smile; mouth
  const P0 = { AL: [0, .18, .15], AR: [0, .18, .15], LL: 0, LR: 0, head: [0, 0, 0], eye: 1, look: [0, 0], smile: .6, mouth: 0, brow: 0, lean: 0 };
  if (moon) { for (const c of [...body.children]) if (c !== neck) body.remove(c); for (const c of [...neck.children]) if (c !== head) neck.remove(c); neck.position.set(0, 0, 0); head.position.set(0, 0, 0); lip.visible = false; }
  G.userData = { extras, body, head, neck, limbs, eyes, pose(p) {
    p = { ...P0, ...p }; const L = limbs.L, R = limbs.R; L.sh.rotation.set(-p.AL[0], 0, -p.AL[1]); L.el.rotation.set(-p.AL[2], 0, p.AL[3] || 0); R.sh.rotation.set(-p.AR[0], 0, p.AR[1]); R.el.rotation.set(-p.AR[2], 0, -(p.AR[3] || 0));
    L.leg.rotation.x = -p.LL; R.leg.rotation.x = -p.LR; neck.rotation.set(...p.head); body.rotation.z = p.lean;
    for (const e of eyes) { const o = clamp(p.eye, 0, 1.25), shut = o < .16; e.ball.visible = !shut; e.lid.visible = shut; e.lashes.visible = !shut; e.ball.scale.set(1 + (o > 1 ? (o - 1) * .5 : 0), Math.max(.16, o), 1); e.lashes.position.y = (o - 1) * .045; e.ball.position.set(p.look[0] * .012, p.look[1] * .012, 0); e.brow.position.y = .125 + p.brow * .03 + (o - 1) * .012; e.brow.rotation.z = -e.s * p.brow * .25; }
    setMouth(p.smile, p.mouth); if (extras.braids) extras.braids.forEach((b, i) => { b.rotation.z = -(p.head[2]) * .7 + (p.sway || 0); b.rotation.x = -p.head[0] * .6; });
  } };
  G.userData.pose({}); return G;
}
