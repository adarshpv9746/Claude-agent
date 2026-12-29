// STARTER WORLDS: a night river and a bedroom. Replace these with places that fit YOUR lyrics.
// Every world is: scene + sky + sampled lights, and an update(t) that sets everything from the time t only.
import * as THREE from 'three';
import { World } from './engine.js';
import { V, lerp, clamp, ss, rng, pop, pulse, mat, glow, mesh, sph, lathe, deform, tint, tube, T, inst } from './kit.js';
import { buildKid } from './kid.js';
const TAU = Math.PI * 2;

export function river(E, cue) {
  const w = new World(E, { zenith: '#0e1447', horizon: '#5a4a9c', ground: '#141236', sky: .7, key: { dir: [-.35, .7, .5], color: '#ffe2b0', i: 1.7, soft: .16 }, fog: ['#4a4090', .012], soft: [[[-.9, .8, .7], 10, 14, '#ffe6bd', 2.2], [[1, .4, .6], 10, 24, '#7f86ff', 2]] });
  w.dome.material.uniforms.stars.value = 1; w.bakeEnv(); w.extent = 9; w.focus.set(0, 1, 1);
  const S = w.scene, r = rng(4), rim = new THREE.DirectionalLight('#8f9bff', 1.6); rim.position.set(.8, .6, -1); S.add(rim);
  // water: waves and ripples are pure functions of time
  const u = { tt: { value: 0 }, rr: { value: 0 }, ra: { value: 0 } }, wm = mat('#0c2a5c', { roughness: .07, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.1 });
  wm.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    uniform float tt,rr,ra; float hh(vec2 p){ float d=length(p-vec2(0.,-1.)),q=d-rr; return .035*sin(p.x*1.7+tt*1.5)+.03*sin(p.y*2.3-tt*1.9)+.015*sin((p.x+p.y)*4.1+tt*2.6)+ra*exp(-q*q*1.6)*cos(q*5.); }`)
    .replace('#include <beginnormal_vertex>', 'vec2 P=position.xz; float e=.04,H=hh(P); vec3 objectNormal=normalize(vec3(H-hh(P+vec2(e,0.)),e,H-hh(P+vec2(0.,e))));').replace('#include <begin_vertex>', 'vec3 transformed=position+vec3(0.,H,0.);'); };
  const wg = new THREE.PlaneGeometry(26, 34, 260, 340); wg.rotateX(-Math.PI / 2); const water = mesh(wg, wm); water.castShadow = false; S.add(water);
  // banks, trees, houses
  const bank = mat('#3f6b3a', { bump: T.clay(6), bumpScale: 2 }), wall = ['#e9d3b0', '#d98f6a', '#7fb0a6', '#e0b24f'];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) S.add(mesh(sph(1, 40), bank, s * (5.5 + r() * 1.3), -.35, 7 - i * 3 + r(), [2.7 + r(), .9 + r() * .6, 2.3]));
  const fol = [], trunk = [], win = [];
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = s * (4.4 + r() * 4.8), z = 7 - r() * 22, h = 1 + r() * 1.4; trunk.push({ p: [x, .5 + h * .5, z], s: [.09, h, .09] }); for (let k = 0; k < 6; k++) fol.push({ p: [x + (r() - .5) * .9, .7 + h + r() * .8, z + (r() - .5) * .9], s: .38 + r() * .32, r: [r() * 6, r() * 6, 0], c: ['#3e7a46', '#57924a', '#2d6047'][k % 3] }); }
  S.add(inst(new THREE.CylinderGeometry(1, 1.3, 1, 10), mat('#5a3a26'), trunk), inst(deform(sph(1, 20), v => v.multiplyScalar(1 + .08 * Math.sin(v.x * 7 + v.y * 9))), mat(0xffffff, { trans: .4, roughness: .8 }), fol));
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, g = new THREE.Group(); g.position.set(s * (3.35 + r() * .7), .3, 5 - i * 1.9); g.rotation.y = -s * .5; g.add(mesh(new THREE.BoxGeometry(1.1, 1, .95), mat(wall[i % 4], { bump: T.clay(3), roughness: .85 }), 0, .5, 0)); const roof = mesh(new THREE.ConeGeometry(1.02, .75, 4), mat('#a5432e', { bump: T.wood(2) }), 0, 1.36, 0); roof.rotation.y = Math.PI / 4; g.add(roof, mesh(new THREE.BoxGeometry(.24, .5, .06), mat('#5b2e1a'), 0, .27, .48)); for (const x of [-.32, .32]) g.add(mesh(new THREE.BoxGeometry(.2, .24, .05), glow('#ffb75a', 3.2), x, .6, .48, undefined, false)); S.add(g); win.push(g); }
  const lamps = [], strings = []; for (let i = 0; i < 26; i++) lamps.push({ p: [(r() - .5) * 8, .07, 5 - r() * 13], s: .05 }); S.add(inst(sph(1, 12), glow('#ffb45a', 5), lamps, false));
  // the moon that comes down
  const moon = new THREE.Group(), ms = mesh(deform(sph(1.15, 64), v => { const n = v.clone().normalize(); for (const [x, y, z, q] of [[.3, .5, .8, .3], [-.5, .1, .85, .24], [.45, -.35, .8, .2], [-.15, -.6, .75, .16]]) { const d = n.distanceTo(V(x, y, z).normalize()); if (d < q) v.multiplyScalar(1 - .05 * (1 - d / q)); } }), mat('#ffedc0', { emissive: new THREE.Color('#ffcf80'), emissiveIntensity: .7, roughness: .8, bump: T.clay(4), bumpScale: 3, fog: false })); moon.add(ms); const ml = new THREE.PointLight('#ffd08a', 9, 14, 1.7); ml.position.set(0, .3, 2.6); moon.add(ml); S.add(moon);
  w.update = t => {
    const k = ss(cue.start, cue.land, t), rt = t - cue.land; u.tt.value = t; u.rr.value = Math.max(0, rt) * 3.2; u.ra.value = rt > 0 ? .16 * Math.exp(-rt * .8) : 0;
    moon.position.set(0, lerp(8.2, 1.25, k) + pulse(rt, .7) * -.25 + .05 * Math.sin(t * 1.3), -1); moon.rotation.y = t * .12;
  };
  return w;
}

export function bedroom(E, cue) {
  const w = new World(E, { zenith: '#33265c', horizon: '#6a4566', ground: '#2a1822', sky: .6, key: { dir: [.7, .95, .9], color: '#ffc88c', i: 3.4, soft: .3 }, soft: [[[1, .8, .8], 14, 14, '#ffd09a', 7], [[-1, .4, .2], 8, 22, '#6f7dff', 4]] });
  w.bakeEnv(); w.extent = 2.6; w.focus.set(0, .9, -.8); const S = w.scene, r = rng(8), B = (x, y, z, a, b, c, m, p = S) => { const o = mesh(new THREE.BoxGeometry(a, b, c), m, x, y, z); p.add(o); return o; };
  const wood = mat('#ffffff', { map: T.wood(1), bump: T.wood(1), roughness: .5 }), dark = mat('#6b3a1e', { bump: T.wood(1), roughness: .4, clearcoat: .4 }), wall = mat('#33707f', { roughness: .85, bump: T.clay(4), bumpScale: 1.5 });
  B(0, -.05, 0, 8, .1, 6, wood); B(0, 2, -2.1, 8, 4.2, .1, wall); B(-3.6, 2, 0, .1, 4.2, 6, wall); B(3.6, 2, 0, .1, 4.2, 6, wall); B(0, .09, -2.02, 7.2, .18, .06, dark);
  // the picture on the wall is a real opening into the river world
  const FW = 1.1, FH = 1.45, pic = new THREE.Group(); pic.position.set(0, 1.95, -2.02); S.add(pic); pic.add(new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), E.portalMaterial(0)));
  const gold = mat('#e2ad55', { metalness: .9, roughness: .3, bump: T.wood(2) }); for (const [x, y, a, b] of [[-FW / 2, 0, .09, FH + .18], [FW / 2, 0, .09, FH + .18], [0, -FH / 2, FW + .18, .09], [0, FH / 2, FW + .18, .09]]) B(x, y, .04, a, b, .09, gold, pic);
  // bed with a child
  const soft = (a, b, c, m, p) => mesh(deform(new THREE.SphereGeometry(1, 60, 40), v => { const f = q => Math.sign(q) * Math.pow(Math.abs(q), .4); v.set(f(v.x) * a, f(v.y) * b, f(v.z) * c); }), m, ...p);
  B(0, .2, -.9, 2.1, .2, 1.7, dark); B(0, .55, -1.78, 2.1, .9, .09, dark); S.add(soft(1.02, .16, .84, mat('#f3e6d2', { bump: T.weave(4) }), [0, .42, -.9]), soft(1.05, .17, .5, mat('#d9822b', { bump: T.weave(3), bumpScale: 2, sheen: 1, sheenColor: new THREE.Color('#ffd9a0') }), [0, .45, -.55]), soft(.42, .13, .2, mat('#fffaf0', { bump: T.weave(3) }), [-.45, .66, -1.45]));
  const kid = buildKid('girl', { top: '#3b6fb5', bottom: '#f0a93a', border: '#fff1d0', rose: false }); kid.position.set(.12, .38, -.78); kid.scale.setScalar(.72); S.add(kid); kid.userData.limbs.L.leg.visible = kid.userData.limbs.R.leg.visible = false;
  // the moon's glow becomes this lamp: the thing that carries across the join
  B(1.55, .3, -1.5, .55, .6, .5, wood); const lamp = new THREE.Group(); lamp.position.set(1.55, .6, -1.5); S.add(lamp); lamp.add(mesh(lathe([[.001, 0], [.13, .01], [.12, .04], [.03, .07], [.025, .22]]), gold)); const lm = mat('#ffedc0', { emissive: new THREE.Color('#ffcf80'), emissiveIntensity: 1.3, roughness: .8, bump: T.clay(4) }); lamp.add(mesh(sph(.24, 48), lm, 0, .43, 0, undefined, false)); const pl = new THREE.PointLight('#ffb765', 5, 6, 1.6); pl.position.set(0, .45, .35); lamp.add(pl);
  const books = ['#d8413f', '#2f6fb0', '#f0b13c', '#3c9a6a']; books.forEach((c, i) => { const b = B(-1.75 + (r() - .5) * .06, .06 + i * .085, -1.3, .42, .075, .3, mat(c, { bump: T.weave(2) })); b.rotation.y = r() * .5; });
  const pts = [], lights = []; for (let i = 0; i <= 60; i++) { const x = -3.4 + i / 60 * 6.8, y = 3.15 - .3 * Math.abs(Math.sin(i / 60 * Math.PI * 4)); pts.push(V(x, y, -1.98)); if (i % 3 === 1) lights.push({ p: [x, y - .05, -1.96], s: .035 }); } S.add(mesh(tube(pts, .007, 120), dark), inst(sph(1, 14), glow('#ffb45a', 5), lights, false));
  w.picture = pic; w.update = t => { const on = pop(t - cue.lamp, .4), beat = Math.sin(t / .6 * Math.PI); lm.emissiveIntensity = .15 + 1.5 * on; pl.intensity = 5.5 * on; kid.userData.pose({ eye: Math.abs(t % 3 - 2.4) < .05 ? .08 : 1, smile: 1, mouth: .45 * ss(cue.lamp, cue.lamp + .3, t), head: [-.08, .1 * Math.sin(t), .05 * beat], AL: [.9, .3, .9], AR: [1.0 + 1.3 * ss(cue.lamp, cue.lamp + .3, t), .5, .6 + .3 * Math.sin(t * 9)], brow: .4 }); };
  return w;
}
