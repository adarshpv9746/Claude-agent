// Offline-quality renderer on top of three.js.
// Each frame is the average of N full renders. Every sub-render moves the lens (true depth of field),
// the lights (soft shadows, sky light with real occlusion), the pixel grid (anti-aliasing) and time (motion blur).
import * as THREE from 'three';

const C = THREE.ShaderChunk;
function patch(chunk, a, b) {
  if (!C[chunk].includes(a)) throw new Error('shader patch failed: ' + chunk);
  C[chunk] = C[chunk].replace(a, b);
}
// Sky light is sampled with shadows, so the flat ambient part of the environment map is reduced.
patch('lights_fragment_maps', 'iblIrradiance += getIBLIrradiance( geometryNormal );', 'iblIrradiance += 0.22 * getIBLIrradiance( geometryNormal );');
// Light passing through petals / leaves (TRANS) and soft skin falloff (SKIN).
patch('lights_physical_pars_fragment', 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  #ifdef TRANS
    reflectedLight.directDiffuse += TRANS * saturate( dot( -geometryNormal, directLight.direction ) * 0.75 + 0.25 ) * directLight.color * BRDF_Lambert( pow( material.diffuseColor, vec3( 0.8 ) ) );
  #endif
  #ifdef SKIN
    float wrapNL = saturate( ( dot( geometryNormal, directLight.direction ) + 0.45 ) / 1.45 );
    reflectedLight.directDiffuse += SKIN * wrapNL * directLight.color * vec3( 1.0, 0.36, 0.22 ) * BRDF_Lambert( material.diffuseColor );
  #endif
`);

export const W = 1080, H = 1920;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const fsq = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });

export class Engine {
  constructor(canvas, scale = 1) {
    this.w = Math.round(W * scale); this.h = Math.round(H * scale);
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.setSize(this.w, this.h, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.getContext().getExtension('EXT_float_blend');
    const rt = (w, h, type, depth) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.rtMain = rt(this.w, this.h, THREE.HalfFloatType, true);
    this.rtPortal = [0, 1].map(() => rt(this.w, this.h, THREE.HalfFloatType, true));
    this.acc = rt(this.w, this.h, THREE.FloatType, false);
    this.mips = []; for (let i = 1; i <= 6; i++) this.mips.push([rt(this.w >> i, this.h >> i, THREE.HalfFloatType, false), rt(this.w >> i, this.h >> i, THREE.HalfFloatType, false)]);
    this.cam = new THREE.PerspectiveCamera(40, this.w / this.h, 0.05, 400);
    this.qs = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs.add(this.quad);
    this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mAdd = fsq('varying vec2 vUv; uniform sampler2D t; uniform float w; void main(){ vec3 c=texture2D(t,vUv).rgb; gl_FragColor=vec4(clamp(c,vec3(0.),vec3(14.))*w,1.); }', { t: { value: null }, w: { value: 1 } });
    this.mAdd.blending = THREE.CustomBlending; this.mAdd.blendSrc = this.mAdd.blendDst = THREE.OneFactor; this.mAdd.transparent = true;
    this.mBlur = fsq(`varying vec2 vUv; uniform sampler2D t; uniform vec2 d; uniform float th; void main(){ vec3 s=vec3(0.); float g[5]; g[0]=.227;g[1]=.1946;g[2]=.1216;g[3]=.054;g[4]=.0162;
      for(int i=-4;i<=4;i++){ vec3 c=texture2D(t,vUv+d*float(i)*1.35).rgb; float l=max(c.r,max(c.g,c.b)); c*=th>0.?smoothstep(th,th*2.6,l):1.; s+=c*g[i<0?-i:i]; } gl_FragColor=vec4(s,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.mOut = fsq(`varying vec2 vUv; uniform sampler2D t,b0,b1,b2,b3,b4,b5; uniform float bloom,expo,seed,sat,fade; uniform vec3 shadowTint,lightTint;
      vec3 aces(vec3 x){ mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777); mat3 b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
        x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(b*x,0.,1.); }
      float hash(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
      void main(){ vec2 q=vUv-.5;
        vec3 c=vec3(texture2D(t,vUv+q*.0011).r,texture2D(t,vUv).g,texture2D(t,vUv-q*.0011).b);
        vec3 b=texture2D(b0,vUv).rgb*.22+texture2D(b1,vUv).rgb*.2+texture2D(b2,vUv).rgb*.18+texture2D(b3,vUv).rgb*.16+texture2D(b4,vUv).rgb*.13+texture2D(b5,vUv).rgb*.11;
        c+=b*bloom; c*=expo*(1.-dot(q,q)*.55);
        float l=dot(c,vec3(.2126,.7152,.0722)); c*=mix(shadowTint,lightTint,smoothstep(.02,.75,l));
        c=max(mix(vec3(l),c,sat),0.); c=aces(c*1.35);
        c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
        c+=(hash(vUv*vec2(1080.,1920.)+seed)-.5)*.016; gl_FragColor=vec4(c*fade,1.); }`,
      { t: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, b4: { value: null }, b5: { value: null }, bloom: { value: .5 }, expo: { value: 1 }, seed: { value: 0 }, sat: { value: 1.08 }, fade: { value: 1 }, shadowTint: { value: new THREE.Color(1, 1, 1) }, lightTint: { value: new THREE.Color(1, 1, 1) } });
    this.res = { value: new THREE.Vector2(this.w, this.h) };
  }
  portalMaterial(slot = 0) {
    return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: this.rtPortal[slot].texture }, res: this.res, gain: { value: 1 } },
      vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform sampler2D t; uniform vec2 res; uniform float gain; void main(){ gl_FragColor=vec4(texture2D(t,gl_FragCoord.xy/res).rgb*gain,1.); }' });
  }
  pass(mat, target, clear) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.autoClear = !!clear; this.r.render(this.qs, this.qc); this.r.autoClear = true; }
  // pose: {pos, quat, fov, focus, ap, near, far}
  setCam(p, lx, ly, jx, jy) {
    const c = this.cam; c.fov = p.fov; c.near = p.near; c.far = p.far; c.updateProjectionMatrix();
    c.quaternion.copy(p.quat); c.position.set(lx * p.ap, ly * p.ap, 0).applyQuaternion(p.quat).add(p.pos); c.updateMatrixWorld(true);
    const e = c.projectionMatrix.elements;
    e[8] = -e[0] * lx * p.ap / p.focus + jx * 2 / this.w; e[9] = -e[5] * ly * p.ap / p.focus + jy * 2 / this.h;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }
  // film: { update(t, first) , view(t) -> {main:{world,pose}, portal?:{world,pose}, grade} }
  frame(film, t, N, shutter = 0.45, fps = 30) {
    const r = this.r;
    r.setRenderTarget(this.acc); r.setClearColor(0, 0); r.clear();
    for (let i = 0; i < N; i++) {
      const a = halton(i + 1, 2), b = halton(i + 1, 3), k = halton(i + 1, 5), u = halton(i + 1, 7), v = halton(i + 1, 11);
      const tt = Math.max(0, t + (N > 1 ? (k - .5) * shutter / fps : 0));
      film.update(tt, i === 0);
      const V = film.view(tt), R = Math.sqrt(a), th = b * Math.PI * 2, lx = N > 1 ? R * Math.cos(th) : 0, ly = N > 1 ? R * Math.sin(th) : 0;
      const jx = N > 1 ? u - .5 : 0, jy = N > 1 ? v - .5 : 0;
      const draw = (o, target) => { o.world.sampleLights(halton(i + 1, 13), halton(i + 1, 17), a, b, N); this.setCam(o.pose, lx, ly, jx, jy); o.world.lensShift?.(new THREE.Vector3(lx * o.pose.ap, ly * o.pose.ap, 0).applyQuaternion(o.pose.quat), o.pose.focus); r.setRenderTarget(target); r.render(o.world.scene, this.cam); };
      (V.portals || []).forEach((p, s) => p && draw(p, this.rtPortal[s]));
      draw(V.main, this.rtMain);
      this.mAdd.uniforms.t.value = this.rtMain.texture; this.mAdd.uniforms.w.value = 1 / N; this.pass(this.mAdd, this.acc, false);
      this.grade = V.grade;
    }
    let src = this.acc.texture;
    this.mips.forEach(([p, q], i) => {
      const B = this.mBlur.uniforms; B.t.value = src; B.th.value = i ? 0 : 1.0; B.d.value.set(1 / p.width, 0); this.pass(this.mBlur, p, true);
      B.t.value = p.texture; B.th.value = 0; B.d.value.set(0, 1 / p.height); this.pass(this.mBlur, q, true); src = q.texture;
    });
    const O = this.mOut.uniforms, g = this.grade || {}; O.t.value = this.acc.texture; this.mips.forEach((m, i) => O['b' + i].value = m[1].texture);
    O.bloom.value = g.bloom ?? .5; O.expo.value = g.expo ?? 1; O.sat.value = g.sat ?? 1.08; O.fade.value = g.fade ?? 1; O.seed.value = (t * 37.7) % 11;
    O.shadowTint.value.set(...(g.sh || [1, 1, 1])); O.lightTint.value.set(...(g.li || [1, 1, 1]));
    this.pass(this.mOut, null, true);
  }
}

// A world = scene + sky + sampled lights.
export class World {
  constructor(engine, { zenith, horizon, ground, sky = 1, key, fog, soft = [] }) {
    this.scene = new THREE.Scene(); this.c = { z: new THREE.Color(zenith), h: new THREE.Color(horizon), g: new THREE.Color(ground) };
    this.sky = sky; this.engine = engine; this.focus = new THREE.Vector3(); this.extent = 3;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      uniforms: { z: { value: this.c.z }, h: { value: this.c.h }, g: { value: this.c.g }, stars: { value: 0 }, sun: { value: new THREE.Vector3(0, 0, -1) }, sunC: { value: new THREE.Color(0) } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 z,h,g,sun,sunC; uniform float stars; float hs(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        void main(){ vec3 n=normalize(d); vec3 c=n.y>0.?mix(h,z,pow(n.y,.55)):mix(h,g,pow(-n.y,.4)); float s=max(dot(n,normalize(sun)),0.); c+=sunC*(pow(s,6.)*.35+pow(s,60.)*.8);
          if(stars>0.){ vec3 q=n*90.; vec3 i=floor(q); float k=hs(i); if(k>.965){ float r=length(fract(q)-.5); c+=stars*vec3(1.,.93,.82)*smoothstep(.42,.0,r)*(k-.965)*26.; } } gl_FragColor=vec4(c,1.); }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.scene.add(this.dome);
    if (fog) this.scene.fog = new THREE.FogExp2(fog[0], fog[1]);
    const mk = (size) => { const l = new THREE.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; this.scene.add(l, l.target); return l; };
    this.key = mk(2048); this.skyL = mk(1024);
    this.keyDir = new THREE.Vector3(...key.dir).normalize(); this.key.color.set(key.color); this.keyI = key.i; this.keySoft = key.soft ?? .12;
    this.soft = soft; this.extra = [];
  }
  bakeEnv(extraFn) {
    const s = new THREE.Scene(), d = this.dome.clone(); d.material = this.dome.material; d.scale.setScalar(50);
    const m = d.material.clone(); m.vertexShader = 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'; d.material = m; s.add(d);
    for (const [dir, w, h, col, i] of this.soft) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide })); q.position.set(...dir).normalize().multiplyScalar(20); q.lookAt(0, 0, 0); s.add(q); }
    const p = new THREE.PMREMGenerator(this.engine.r); this.scene.environment = p.fromScene(s, 0.01, .1, 100).texture; p.dispose();
  }
  frustum(l, e) { const c = l.shadow.camera; if (c.right !== e) { c.left = c.bottom = -e; c.right = c.top = e; c.near = .1; c.far = e * 8; c.updateProjectionMatrix(); } l.shadow.normalBias = e * .005; }
  sampleLights(a, b, c, d) {
    const e = this.extent, P = this.focus, R = Math.sqrt(a) * this.keySoft, th = b * Math.PI * 2;
    const z = this.keyDir, x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
    const k = z.clone().addScaledVector(x, R * Math.cos(th)).addScaledVector(y, R * Math.sin(th)).normalize();
    this.frustum(this.key, e); this.key.position.copy(P).addScaledVector(k, e * 4); this.key.target.position.copy(P); this.key.intensity = this.keyI;
    const sy = .06 + .94 * c, sr = Math.sqrt(1 - sy * sy), sp = d * Math.PI * 2;
    this.frustum(this.skyL, e * 1.15); this.skyL.position.set(sr * Math.cos(sp), sy, sr * Math.sin(sp)).multiplyScalar(e * 4).add(P); this.skyL.target.position.copy(P);
    this.skyL.color.copy(this.c.h).lerp(this.c.z, Math.pow(sy, .55)); this.skyL.intensity = this.sky * Math.PI * 2;
    for (const f of this.extra) f(a, b, c, d);
  }
}
