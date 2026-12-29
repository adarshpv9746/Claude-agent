// THE WORLD for this film: a quiet rooftop at night, a city far away, and two original characters.
// Everything is a function of the time t, so frames stay steady.
import * as THREE from 'three';
import { World } from './engine.js';
import { V, lerp, ss, rng, pop, pulse, mat, glow, mesh, sph, T, inst, deform } from './kit.js';
import { buildKid } from './kid.js';

export function rooftop(E, cue) {
  const w = new World(E, {
    zenith: '#0b1034', horizon: '#3b2a6e', ground: '#1a1530', sky: .6,
    key: { dir: [-.5, .9, .6], color: '#ffe6c2', i: 2.6, soft: .2 },
    fog: ['#2b1f55', .012],
    soft: [[[-1, .7, .8], 12, 16, '#ffe9c8', 2.5]],
  });
  w.dome.material.uniforms.stars.value = 1;
  w.bakeEnv(); w.extent = 9; w.focus.set(0, 1.1, 0);
  const S = w.scene, r = rng(11);

  // The rooftop and its low edges
  S.add(mesh(new THREE.BoxGeometry(16, .4, 16), mat('#3a2f4f', { bump: T.clay(4), roughness: .9 }), 0, -.2, 0));
  for (const [x, z, a, b] of [[0, -8, 16, .5], [0, 8, 16, .5], [-8, 0, .5, 16], [8, 0, .5, 16]])
    S.add(mesh(new THREE.BoxGeometry(a, .6, b), mat('#2b2340', { roughness: .8 }), x, .3, z));

  // A far city: towers with warm windows
  const towers = [], windows = [];
  for (let i = 0; i < 26; i++) {
    const x = (r() - .5) * 46, z = -14 - r() * 10, h = 3 + r() * 9;
    towers.push({ p: [x, h / 2, z], s: [1.6 + r() * 1.3, h, 1.5] });
    for (let k = 0; k < 5; k++) windows.push({ p: [x + (r() - .5) * 1.2, .8 + r() * h, z + .8], s: .05 });
  }
  S.add(inst(new THREE.BoxGeometry(1, 1, 1), mat('#1f1a3a', { roughness: .9 }), towers), inst(sph(1, 10), glow('#ffb45a', 4), windows, false));

  // A large soft moon in the sky
  const moon = new THREE.Group();
  moon.add(mesh(sph(2.4, 64), mat('#ffedc0', { emissive: new THREE.Color('#ffcf80'), emissiveIntensity: .7, roughness: .8, bump: T.clay(4), bumpScale: 3, fog: false }), 0, 0, 0));
  moon.position.set(-1.5, 10.5, -26); S.add(moon);
  const moonLight = new THREE.PointLight('#ffd08a', 10, 20, 1.6); moonLight.position.set(-3, 3, 2); S.add(moonLight);

  // The girl (walks in from the back-right) and the boy (stays at the centre, with a cape)
  const girl = buildKid('girl', { top: '#e0527a', bottom: '#f3c26b', border: '#fff1d0', rose: false });
  S.add(girl);
  const boy = buildKid('boy', { top: '#3b6fb5', bottom: '#2b2b4a', skin: '#a96a45', rose: false });
  S.add(boy);
  const capeGeo = deform(new THREE.PlaneGeometry(1.2, 1.7, 12, 12), v => { v.x *= .55 + .45 * (v.y + .85) / 1.7; v.z += .05 * Math.sin(v.x * 5 + v.y * 2.5); });
  const cape = mesh(capeGeo, mat('#d8322e', { sheen: 1, sheenColor: new THREE.Color('#ffb0a0'), bump: T.weave(3), side: THREE.DoubleSide, roughness: .6 }), 0, .6, -.18);
  cape.rotation.x = .08; boy.add(cape);

  w.update = t => {
    // The girl walks from far away to close, during the first line
    const g = ss(.2, 3.3, t);
    girl.position.set(lerp(-5.2, -1.6, g), 0, lerp(-6, -1.6, g));
    girl.rotation.y = .5 * (1 - g);
    girl.userData.pose({
      eye: Math.abs(t % 3.1 - 2.5) < .05 ? .08 : 1, smile: .4 + .5 * g, mouth: .3 * g, brow: .2, look: [0, 0], head: [0, -.1 * g, 0],
      AL: [.8, .2, .9], AR: [.8, .2, .9], lean: 0, LL: 0, LR: 0,
    });

    // The boy: turns away (line 2), hand on chest (line 3), then lifts into the air with the cape (line 4)
    const turn = ss(3.7, 4.2, t) * (1 - ss(7.0, 7.5, t));
    const chest = ss(7.5, 8.0, t) * (1 - ss(10.9, 11.3, t));
    const lift = ss(11.4, 12.2, t);
    const wingsUp = pop(t - 11.5, .36);
    boy.position.y = lift * 1.25 + .04 * Math.sin(t * 2.2) * lift;
    boy.rotation.y = turn * 1.1 - .2 * lift;
    boy.userData.pose({
      eye: Math.abs(t % 2.9 - 2.2) < .05 ? .08 : 1, smile: .7 + .25 * lift, mouth: .5 * lift + .2, brow: .3,
      look: [-.5 * turn, 0], head: [-.1 * turn, .2 * turn, 0],
      AL: [lerp(.9, 2.6, wingsUp * lift), .3, lerp(.9, .25, wingsUp * lift)],
      AR: [lerp(.9, 2.6, wingsUp * lift), .3, lerp(.9, .25, wingsUp * lift)],
      LL: 0, LR: 0, lean: 0,
    });
    // a hand over the heart during the chest line
    if (chest > 0) boy.userData.pose({ eye: 1, smile: .9, mouth: .4, brow: .4, look: [0, 0], head: [0, 0, .05], AL: [1.2, .4, 1.6], AR: [.8, .2, .9], LL: 0, LR: 0, lean: 0 });
    cape.rotation.x = .08 + .25 * lift + .12 * Math.sin(t * 5) * lift;
    cape.rotation.y = .2 * Math.sin(t * 4) * (.3 + lift);
    cape.position.z = -.18 - .25 * lift;

    // Moon, and a gentle lift in its light when the boy flies
    moon.rotation.y = t * .05;
    moonLight.intensity = 10 + 4 * pulse(t - 12.5, .9);
  };
  return w;
}
