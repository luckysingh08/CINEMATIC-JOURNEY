/* The continuous world: sky, ground (meadow -> desert), instanced grass + flowers, mountains, sun. */
const U = { uT: { value: 0 }, uGrow: { value: 0 }, uCamX: { value: 0 }, uCamZ: { value: 0 }, uField: { value: 1 }, uTint: { value: new THREE.Vector3(.82, .9, 1) } };
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
const PLANT_VS = `attribute vec4 aD;attribute vec3 aC;attribute float aH;
uniform float uT,uGrow,uCamX,uCamZ,uField;uniform vec3 uTint;varying vec3 vC;
#include <fog_pars_vertex>
void main(){
  float rel=mod(aD.y-uCamZ+120.,150.)-120.;
  vec3 w=vec3(aD.x,0.,uCamZ+rel);
  float d=length(vec2(w.x-uCamX,rel));
  float g=clamp((uGrow*1.8-aD.z*.8)/.8,0.,1.);g=g*g*(3.-2.*g);
  float s=g*uField*(1.-smoothstep(65.,115.,d))*SCALE*(.7+.6*aD.w);
  float a=aD.w*40.;vec3 p=position;
  p.xz=vec2(cos(a)*p.x-sin(a)*p.z,sin(a)*p.x+cos(a)*p.z);
  p*=s;
  p.x+=position.y*position.y*s*(sin(uT*1.4+w.x*.2+w.z*.13+aD.w*9.)*.16+sin(uT*.7+w.z*.05)*.12)*SWAY;
  vec4 mvPosition=viewMatrix*vec4(w+p,1.);
  gl_Position=projectionMatrix*mvPosition;
  #ifdef FLOWER
  vC=(aH>.5?aC*(.7+.5*position.y):vec3(.1,.32,.07))*uTint;
  #else
  vC=mix(vec3(.06,.2,.04),vec3(.5,.7,.2),position.y)*(.75+.5*aD.z)*uTint;
  #endif
  #include <fog_vertex>
}`;
const PLANT_FS = `varying vec3 vC;
#include <fog_pars_fragment>
void main(){gl_FragColor=vec4(vC,1.);
#include <fog_fragment>
}`;
const GROUND_VS = `varying vec3 vW;
#include <fog_pars_vertex>
void main(){vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const GROUND_FS = `uniform vec3 uTint;varying vec3 vW;
${NOISE}
#include <fog_pars_fragment>
void main(){
  vec2 p=vW.xz;
  float t=n(p*.05)*.5+n(p*.4)*.3+n(p*3.)*.2;
  vec3 gr=mix(vec3(.07,.22,.04),vec3(.3,.48,.13),t);
  vec2 q=p*1.6,id=floor(q),f=fract(q)-.5+(vec2(h(id+3.),h(id+9.))-.5)*.4;
  float dot_=step(.9,h(id))*step(length(f),.22);
  gr=mix(gr,.5+.5*sin(vec3(0.,2.,4.)+h(id+7.)*20.),dot_*.85);
  vec3 sd=mix(vec3(.64,.43,.25),vec3(.85,.65,.41),n(p*.02+n(p*.1)*2.)*.7+n(p*1.5)*.3);
  sd*=.85+.3*n(vec2(p.x*.05,p.y*.6));
  vec2 s2=(p-vec2(0.,-1285.))/vec2(40.,50.);sd*=1.-.32*exp(-dot(s2,s2));
  float m=1.-smoothstep(-900.,-820.,vW.z);
  gl_FragColor=vec4(mix(sd,gr,m)*uTint,1.);
#include <fog_fragment>
}`;

function mat(vs, fs, defines) {
  return new THREE.ShaderMaterial({ uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), U), vertexShader: vs, fragmentShader: fs, defines: defines || {}, fog: true, side: THREE.DoubleSide });
}
function noise2(x, y) {
  const r = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, s = t => t * t * (3 - 2 * t), u = s(fx), v = s(fy);
  const a = r(xi, yi), b = r(xi + 1, yi), c = r(xi, yi + 1), d = r(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function ridge(x, z) { let a = 1, f = 1, s = 0, w = 0; for (let o = 0; o < 5; o++) { const r = 1 - Math.abs(noise2(x * f, z * f) * 2 - 1); s += r * r * a; w += a; a *= .5; f *= 2.07; } return s / w; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function buildWorld(scene, C) {
  const k = C.mobile ? .4 : 1, W = {};
  W.top = new THREE.Color(C.views.field.top);
  W.sky = new THREE.Mesh(new THREE.SphereGeometry(3400, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTop: { value: W.top }, uHor: { value: scene.fog.color } },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 uTop,uHor;varying vec3 v;void main(){gl_FragColor=vec4(mix(uHor,uTop,pow(clamp(normalize(v).y,0.,1.),.45)),1.);}'
  }));
  W.sky.renderOrder = -1; scene.add(W.sky);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2).translate(0, 0, -1000), mat(GROUND_VS, GROUND_FS));
  scene.add(ground);

  // Instanced plants: positions wrap around the camera so the meadow is endless at constant density.
  function plants(flower, count) {
    let pos = [], head = [];
    if (!flower) { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, x = Math.cos(a) * .06, z = Math.sin(a) * .06; pos.push(-x, 0, -z, x, 0, z, 0, 1, 0); head.push(0, 0, 0); } }
    else {
      const st = new THREE.CylinderGeometry(.012, .02, .85, 3).translate(0, .425, 0).toNonIndexed().attributes.position.array;
      const hd = new THREE.IcosahedronGeometry(.14, 0).scale(1, .75, 1).translate(0, .9, 0).toNonIndexed().attributes.position.array;
      pos = [...st, ...hd]; head = [...Array(st.length / 3).fill(0), ...Array(hd.length / 3).fill(1)];
    }
    const g = new THREE.InstancedBufferGeometry(); g.instanceCount = count;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aH', new THREE.Float32BufferAttribute(head, 1));
    const D = new Float32Array(count * 4), Cc = new Float32Array(count * 3), cols = C.flowerColors.map(c => new THREE.Color(c));
    for (let i = 0; i < count; i++) {
      D.set([(Math.random() - .5) * 180, Math.random() * 150, Math.random(), Math.random()], i * 4);
      const c = cols[Math.random() * cols.length | 0]; Cc.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4));
    g.setAttribute('aC', new THREE.InstancedBufferAttribute(Cc, 3));
    const m = new THREE.Mesh(g, mat(PLANT_VS, PLANT_FS, flower ? { FLOWER: '1', SCALE: '0.95', SWAY: '0.55' } : { SCALE: '0.55', SWAY: '1.0' }));
    m.frustumCulled = false; scene.add(m); return m;
  }
  W.grass = plants(false, Math.round(C.grass * k));
  W.flowers = plants(true, Math.round(C.flowers * k));

  // Mountain range (ridged noise, vertex-coloured: forest -> rock -> snow)
  const g = new THREE.PlaneGeometry(3400, 240, 300, 64).rotateX(-Math.PI / 2), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), wz = p.getZ(i) - 740;
    const env = Math.pow(Math.max(0, 1 - Math.pow((wz + 740) / 95, 2)), .7);
    const h = env * (40 + 330 * ridge(x * .004, wz * .006) * (.55 + .45 * noise2(x * .0012 + 9, 3)));
    p.setY(i, h - 2);
    const rock = sstep(40, 110, h), snow = sstep(150, 200, h + noise2(x * .05, wz * .05) * 30);
    const c = new THREE.Color('#38492a').lerp(new THREE.Color('#756a5f'), rock).lerp(new THREE.Color('#f1f3f8'), snow);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  W.mount = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  W.mount.position.z = -740; scene.add(W.mount);

  // Sun: glow + light rays as additive sprites. Depth-tested, so peaks cut the rays naturally.
  const tex = d => { const c = document.createElement('canvas'); c.width = c.height = 512; d(c.getContext('2d')); return new THREE.CanvasTexture(c); };
  const glow = tex(x => { const r = x.createRadialGradient(256, 256, 0, 256, 256, 256); [[0, '255,250,230,1'], [.08, '255,236,180,.95'], [.25, '255,196,110,.35'], [1, '255,170,80,0']].forEach(s => r.addColorStop(s[0], `rgba(${s[1]})`)); x.fillStyle = r; x.fillRect(0, 0, 512, 512); });
  const rays = tex(x => { x.translate(256, 256); for (let i = 0; i < 48; i++) { x.rotate(Math.PI / 24); const r = x.createLinearGradient(0, 0, 250, 0); r.addColorStop(0, 'rgba(255,225,160,.5)'); r.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = r; x.beginPath(); x.moveTo(0, 0); x.lineTo(250, -5 - Math.random() * 10); x.lineTo(250, 5 + Math.random() * 10); x.fill(); } });
  const spr = (t, s, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: o })); m.scale.set(s, s, 1); return m; };
  W.glow = spr(glow, 800, 1); W.rays = spr(rays, 4200, C.views.field.glow * .4);
  W.sun = new THREE.Group(); W.sun.add(W.glow, W.rays); W.sun.position.set(...C.views.field.sun); scene.add(W.sun);

  W.dl = new THREE.DirectionalLight(0xffffff, 1.1); W.fill = new THREE.DirectionalLight(0xffe0b5, .65); W.fill.position.set(0, 150, 500);
  scene.add(W.dl, W.fill, new THREE.HemisphereLight(0xdbe8ff, 0x55663a, .8));
  return W;
}
