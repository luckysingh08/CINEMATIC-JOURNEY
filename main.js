/* Camera, stages and transitions. Stages: 0 field -> 1 girl -> 2 run -> 3 mountains -> 4 desert */
(() => {
  const $ = s => document.querySelector(s), V = CONFIG.views;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: !CONFIG.mobile, powerPreference: 'high-performance' }); }
  catch (e) { $('#fallback').classList.add('on'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, CONFIG.mobile ? 1.5 : 2));
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(V.field.hor, 30, 1900);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, 4500), W = buildWorld(scene, CONFIG);
  const P = new THREE.Vector3(...V.field.pos), L = new THREE.Vector3(...V.field.look), F = { v: 55 };
  const girl = makePerson({ dress: '#f5f0e8', hair: '#2a1a12' }); girl.root.visible = false; scene.add(girl.root);

  // Desert crew + sprouts
  const crew = new THREE.Group(); crew.visible = false; scene.add(crew);
  const people = [['plant', -8, -1262, '#b5472f', 1.9, .5], ['plant', 4, -1270, '#2f6f8f', -1.2, 2], ['water', 9, -1278, '#d9a441', 1.5, 4], ['stand', -3, -1286, '#6b4f8a', .4, 1], ['plant', -11, -1296, '#3f8f6b', -1.9, 3]]
    .map(([k, x, z, c, ry, ph]) => { const p = makePerson({ dress: c, scale: .95 + Math.random() * .1 }); p.root.position.set(x, 0, z); p.root.rotation.y = ry; crew.add(p.root); return { p, k, ph }; });
  const heads = ['#e0245e', '#f7d046', '#fff4e6', '#ff8c42', '#9b5de5'].map(c => new THREE.MeshLambertMaterial({ color: c })), stemM = new THREE.MeshLambertMaterial({ color: '#4f8f3a' });
  const stemG = new THREE.CylinderGeometry(.012, .015, .5, 3).translate(0, .25, 0), headG = new THREE.IcosahedronGeometry(.1, 0).translate(0, .52, 0), sprouts = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(); g.add(new THREE.Mesh(stemG, stemM), new THREE.Mesh(headG, heads[(i + r) % 5]));
    g.position.set(-14 + i * 3.5 + Math.random(), 0, -1260 - r * 9 + Math.random()); g.scale.setScalar(.001); crew.add(g); sprouts.push(g);
  }

  let st = 0, busy = false, gk = 'open';
  const show = (s, on, d = 1.2) => gsap.to(s, { autoAlpha: on ? 1 : 0, duration: d });
  gsap.set(['#prev', '#next', '#hint', '#msg', '#beyond', '#final'], { autoAlpha: 0 });

  // Tween camera/sky/sun/light to a preset view; returns the timeline.
  function view(key, d, ease = 'power2.inOut', cam = true) {
    const v = V[key], hor = new THREE.Color(v.hor), top = new THREE.Color(v.top), tl = gsap.timeline({ defaults: { duration: d, ease } });
    if (cam) tl.to(P, { x: v.pos[0], y: v.pos[1], z: v.pos[2] }, 0).to(L, { x: v.look[0], y: v.look[1], z: v.look[2] }, 0);
    tl.to(scene.fog.color, { r: hor.r, g: hor.g, b: hor.b }, 0).to(W.top, { r: top.r, g: top.g, b: top.b }, 0)
      .to(W.sun.position, { x: v.sun[0], y: v.sun[1], z: v.sun[2] }, 0).to(U.uTint.value, { x: v.tint[0], y: v.tint[1], z: v.tint[2] }, 0)
      .to(W.rays.material, { opacity: v.glow * .4 }, 0);
    return tl;
  }
  const toGirl = () => {
    if (busy) return; busy = true; girl.root.visible = true; show('#next', false, .5); show('#prev', false, .5);
    view('girl', 7).eventCallback('onComplete', () => { st = 1; busy = false; show('#prev', true); show('#next', true); show('#hint', true, 2); });
  };
  const toField = () => {
    if (busy || st !== 1) return; busy = true; show('#hint', false, .5); show('#prev', false, .5);
    view('field', 6).eventCallback('onComplete', () => { st = 0; busy = false; girl.root.visible = false; show('#next', true); });
  };
  const run = () => {
    if (st !== 1 || busy) return; st = 2; gk = 'run'; ['#hint', '#prev', '#next'].forEach(s => show(s, false, .6));
    const D = 15, tl = gsap.timeline({ onComplete: arrive });
    tl.to(girl.root.position, { z: -632, duration: D, ease: 'power1.inOut' }, 0)
      .to(P, { y: 6, z: -588, duration: D, ease: 'power2.inOut' }, 0)
      .to(L, { x: 0, y: 26, z: -690, duration: D, ease: 'power2.inOut' }, 0)
      .to(F, { v: 42, duration: D, ease: 'power1.inOut' }, 0);
  };
  function arrive() {
    st = 3; gk = 'open'; const m = $('#msg'); m.textContent = '';
    CONFIG.text.mountain.split(' ').forEach(w => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; m.appendChild(s); });
    gsap.timeline().to(m, { autoAlpha: 1, duration: .1 }, 1.4)
      .fromTo('#msg .w', { opacity: 0, y: 18, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.6, stagger: .18, ease: 'power2.out' }, 1.4)
      .add(() => show('#beyond', true, 2.5), '+=1.4');
  }
  const cross = () => {
    if (st !== 3) return; st = 4; show('#beyond', false, .8); show('#msg', false, 1.5); crew.visible = true;
    const tl = gsap.timeline({ onComplete: finale });
    view('desert', 9, 'sine.inOut', false);
    tl.to(U.uField, { value: 0, duration: 3 }, 0)
      .to(P, { x: 0, y: 330, z: -820, duration: 4.5, ease: 'power2.in' }, 0).to(L, { x: 0, y: 40, z: -1150, duration: 4.5, ease: 'power2.in' }, 0).to(F, { v: 55, duration: 4.5 }, 0)
      .add(() => { girl.root.visible = false; }, 4.5)
      .to(P, { x: V.desert.pos[0], y: V.desert.pos[1], z: V.desert.pos[2], duration: 5.5, ease: 'power2.out' }, 4.5)
      .to(L, { x: V.desert.look[0], y: V.desert.look[1], z: V.desert.look[2], duration: 5.5, ease: 'power2.out' }, 4.5);
  };
  function finale() {
    sprouts.forEach(s => { if (Math.random() < .4) gsap.to(s.scale, { x: 1, y: 1, z: 1, duration: 4, delay: 1 + Math.random() * 25, ease: 'back.out(1.7)' }); });
    const f = $('#final'); f.textContent = CONFIG.text.final;
    gsap.fromTo(f, { xPercent: -50, y: 0, scale: .2, autoAlpha: 0, filter: 'blur(8px)' }, { xPercent: -50, y: '-36vh', scale: 1, autoAlpha: 1, filter: 'blur(0px)', duration: 11, ease: 'power2.out' });
  }

  $('#next').onclick = () => st === 0 ? toGirl() : run();
  $('#prev').onclick = toField; $('#beyond').onclick = cross; $('#c').onclick = () => st === 1 && run();
  addEventListener('wheel', e => { if (st === 1 && Math.abs(e.deltaY) > 4) run(); }, { passive: true });
  let ty = 0; addEventListener('touchstart', e => ty = e.touches[0].clientY, { passive: true });
  addEventListener('touchmove', e => { if (st === 1 && Math.abs(e.touches[0].clientY - ty) > 30) run(); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') st === 0 ? toGirl() : run(); else if (e.key === 'ArrowLeft') toField(); else if (e.key === 'ArrowUp') cross();
  });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; };
  addEventListener('resize', resize); resize();

  gsap.fromTo('#c', { opacity: 0 }, { opacity: 1, duration: 2.5 });
  gsap.to(U.uGrow, { value: 1, duration: 10, ease: 'sine.inOut', delay: .8 });
  show('#next', true, 2.5).delay(3);

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime(), tint = U.uTint.value;
    camera.position.set(P.x + Math.sin(t * .3) * .12, P.y + Math.sin(t * .45) * .06, P.z);
    camera.fov = F.v * (camera.aspect < 1 ? 1.3 : 1); camera.updateProjectionMatrix(); camera.lookAt(L);
    U.uT.value = t; U.uCamX.value = camera.position.x; U.uCamZ.value = camera.position.z;
    W.sky.position.copy(camera.position); W.rays.material.rotation = t * .01;
    W.dl.position.copy(W.sun.position); W.dl.color.setRGB(tint.x, tint.y, tint.z);
    pose(girl, gk, t); people.forEach(o => pose(o.p, o.k, t, o.ph));
    renderer.render(scene, camera);
  });
})();
