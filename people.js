/* Procedural people (no external model needed). Swap in a glTF later if you wish. */
function makePerson(o) {
  const M = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), sk = M(o.skin || '#dda585'), dr = M(o.dress), hr = M(o.hair || '#1f1510');
  const root = new THREE.Group(), up = new THREE.Group(); up.position.y = .95; root.add(up);
  const cyl = (a, b, h, s = 8, open) => new THREE.CylinderGeometry(a, b, h, s, 1, open);
  const add = (g, m, p, par = root) => { const x = new THREE.Mesh(g, m); x.position.set(...p); par.add(x); return x; };
  const piv = (par, p) => { const g = new THREE.Group(); g.position.set(...p); par.add(g); return g; };
  const dress = add(cyl(.16, .46, .78, 16, true), dr, [0, .74, 0]);
  const legs = [-1, 1].map(s => { const l = piv(root, [s * .08, .95, 0]); add(cyl(.05, .04, .9), sk, [0, -.45, 0], l); return l; });
  add(cyl(.13, .16, .42, 10), dr, [0, .38, 0], up);
  add(new THREE.SphereGeometry(.115, 12, 10), sk, [0, .68, 0], up);
  add(new THREE.SphereGeometry(.128, 12, 10), hr, [0, .7, .025], up).scale.set(1, 1.05, 1.05);
  const hair = piv(up, [0, .66, .1]); add(cyl(.09, .04, .5), hr, [0, -.25, 0], hair);
  const arms = [-1, 1].map(s => { const a = piv(up, [s * .19, .5, 0]); add(cyl(.04, .032, .62), sk, [0, -.31, 0], a); return a; });
  root.scale.setScalar(o.scale || 1);
  return { root, up, legs, arms, hair, dress };
}
function pose(p, k, t, ph = 0) {
  const [L, R] = p.arms, [a, b] = p.legs, s = Math.sin, w = t * 9 + ph;
  [L, R, a, b].forEach(x => x.rotation.set(0, 0, 0)); p.up.rotation.set(0, 0, 0); p.root.position.y = 0;
  if (k == 'open') { L.rotation.z = -1.62 - s(t * 1.2 + ph) * .05; R.rotation.z = 1.62 + s(t * 1.2 + ph + 1) * .05; p.up.rotation.x = .04; }
  else if (k == 'run') { a.rotation.x = s(w) * .9; b.rotation.x = -s(w) * .9; L.rotation.set(-s(w) * .9, 0, -.25); R.rotation.set(s(w) * .9, 0, .25); p.up.rotation.x = -.18; p.root.position.y = Math.abs(s(w)) * .06; }
  else if (k == 'plant') { p.up.rotation.x = -.95; L.rotation.x = R.rotation.x = 1.3 + s(t * 2.2 + ph) * .25; }
  else if (k == 'water') { p.up.rotation.x = -.1; R.rotation.set(1.3, 0, .12); L.rotation.z = -.12; }
  else { L.rotation.z = -.1; R.rotation.z = .1; L.rotation.x = s(t + ph) * .05; }
  p.hair.rotation.x = -(k == 'run' ? .55 : .1) - s(t * 1.7 + ph) * .07; p.dress.scale.x = 1 + s(t * 1.5 + ph) * .03;
}
