// Blood: whole-body circulation, a beating 4-chamber heart with valves, and the view inside a vessel.
import { createStage, THREE, mat, ellipsoid, tube, part } from './stage.js';
import { buildBody } from './body3d.js';
import { buildBloodCells } from './zoom3d.js';

const RED = 0xe8304a, BLUE = 0x3f6fe0;

function buildHeart() {
  const g = new THREE.Group(), pk = [], lb = [];
  const P = (o, id) => { part(o, id); pk.push(o); return o; };
  const wall = (c) => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: .38, roughness: .4, depthWrite: false, side: THREE.DoubleSide });
  // chambers (viewer sees the heart from the front: person's right = screen left)
  const ch = {
    ra: [ellipsoid(1, .42, .4, .38), [-.55, .45, 0], BLUE, 'right_atrium'],
    rv: [ellipsoid(1, .5, .7, .45), [-.4, -.45, .1], BLUE, 'right_ventricle'],
    la: [ellipsoid(1, .4, .38, .36), [.55, .5, -.15], RED, 'left_atrium'],
    lv: [ellipsoid(1, .55, .8, .5), [.38, -.5, -.05], RED, 'left_ventricle'],
  };
  const C = {};
  for (const [k, [geo, pos, col, id]] of Object.entries(ch)) {
    const m = new THREE.Mesh(geo, wall(col)); m.position.set(...pos); P(m, id); g.add(m); lb.push([m, id, [0, 0, .4]]); C[k] = m;
    const fill = new THREE.Mesh(geo.clone().scale(.86, .86, .86), mat(col, { opacity: .5, depthWrite: false })); fill.position.set(...pos); g.add(fill); m.userData.fill = fill;
  }
  C.lv.scale.set(1.08, 1, 1.08); // thicker left ventricle wall shown slightly larger
  const sep = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.3, .7), mat(0xb02040, { opacity: .6 })); sep.position.set(0, -.35, 0); sep.rotation.z = .12; P(sep, 'septum', pk); g.add(sep); lb.push([sep, 'septum', [0, -.4, .35]]);
  // great vessels
  const V = (pts, r, col, id, off) => { const m = tube(pts, r, col, { seg: 50, radial: 14 }); P(m, id); g.add(m); if (off) lb.push([m, id, off]); return m; };
  V([[.15, .1, .05], [.15, .8, .05], [.05, 1.25, 0], [-.25, 1.35, -.1], [-.45, 1.2, -.3], [-.4, .6, -.45], [-.35, -.6, -.5]], .14, RED, 'aorta', [0, 1.4, 0]);
  V([[-.25, .1, .2], [-.15, .7, .3], [.2, 1.0, .25], [.65, 1.0, .1], [.95, .95, 0]], .12, BLUE, 'pulmonary_artery', [.6, 1.1, .2]);
  V([[-.62, 1.5, 0], [-.6, 1.0, 0], [-.58, .7, 0]], .13, BLUE, 'vena_cava', [-.62, 1.55, 0]);
  V([[-.55, -1.4, -.1], [-.58, -.4, -.05], [-.58, .2, 0]], .13, BLUE, 'vena_cava');
  V([[1.25, .65, -.2], [.9, .6, -.18], [.75, .55, -.16]], .08, RED, 'pulmonary_veins', [1.2, .75, -.2]);
  V([[1.25, .35, -.25], [.95, .4, -.2], [.75, .45, -.18]], .08, RED, 'pulmonary_veins');
  // valves: flaps that open/close
  const valves = {};
  const valve = (id, pos, rot, col) => {
    const vg = new THREE.Group(); vg.position.set(...pos); vg.rotation.set(...rot);
    const flaps = [];
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(.12, 12, 0, Math.PI * 2 / 3), mat(col, { side: THREE.DoubleSide, ei: .3, emissive: 0x332200 })); f.rotation.z = i * Math.PI * 2 / 3; const piv = new THREE.Group(); piv.add(f); vg.add(piv); flaps.push(piv); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.13, .02, 8, 24), mat(0xfff0c0)); vg.add(ring);
    P(vg, id); g.add(vg); lb.push([vg, id, [0, .1, .15]]); valves[id] = flaps; return vg;
  };
  valve('tricuspid_valve', [-.5, .0, .15], [Math.PI / 2, 0, 0], 0xffe3a3);
  valve('pulmonary_valve', [-.2, .25, .25], [0, 0, 0], 0xffe3a3);
  valve('mitral_valve', [.48, .05, -.05], [Math.PI / 2, 0, 0], 0xffe3a3);
  valve('aortic_valve', [.15, .22, .05], [0, 0, 0], 0xffe3a3);
  g.scale.setScalar(.95);
  return { g, pk, lb, C, valves };
}

export async function createBlood(host, { DATA, L, settings }) {
  const stage = createStage(host, { camPos: [0, 1.05, 3.1], target: [0, .95, 0], minDistance: .2, maxDistance: 6, pan: true });
  const api = { stage, mode: 'body', onPick: null };
  let speed = settings.flowSpeed || 1, paused = false;
  const body = buildBody(stage, { sex: settings.sex, flowSpeed: speed });
  Object.keys(body.groups).forEach(s => body.setVisible(s, s === 'circulatory' || s === 'integumentary' || s === 'respiratory'));
  body.setSkinOpacity(.1);
  const bodyPick = stage.pickables.slice();
  const heart = buildHeart(); heart.g.visible = false; stage.scene.add(heart.g);
  const blood = buildBloodCells(110, [3.2, .9, .9]);
  const vessel = new THREE.Group(); vessel.add(blood.group);
  const wallM = new THREE.MeshPhysicalMaterial({ color: 0xff8a9a, transparent: true, opacity: .2, side: THREE.BackSide, roughness: .5, depthWrite: false });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, 3.4, 40, 1, true), wallM); wall.rotation.z = Math.PI / 2; part(wall, 'arteries'); vessel.add(wall);
  const plasma = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 3.4, 30, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: .08, side: THREE.DoubleSide, depthWrite: false })); plasma.rotation.z = Math.PI / 2; part(plasma, 'plasma'); vessel.add(plasma);
  const endo = new THREE.Group(); for (let i = 0; i < 40; i++) { const a = (i % 10) / 10 * Math.PI * 2, x = -1.6 + Math.floor(i / 10) * 1.05; const c = new THREE.Mesh(ellipsoid(1, .25, .015, .12, 10), mat(0xffb3c0, { opacity: .5 })); c.position.set(x, Math.cos(a) * .63, Math.sin(a) * .63); c.lookAt(x, 0, 0); endo.add(c); }
  part(endo, 'endothelium'); vessel.add(endo);
  vessel.visible = false; stage.scene.add(vessel);
  const vesselPick = [...blood.pk, plasma, endo];

  function labelsFor(list) { stage.clearLabels(); list.forEach(([o, id, off]) => { const p = DATA.parts[id]; if (p) stage.addLabel(o, L(p.n), null, off || [0, 0, 0], id); }); }
  function setMode(m) {
    api.mode = m; body.root.visible = m === 'body'; heart.g.visible = m === 'heart'; vessel.visible = m === 'vessel';
    stage.pickables.length = 0;
    if (m === 'body') { stage.pickables.push(...bodyPick); labelsFor(body.labelSpecs.filter(l => l.sys === 'circulatory' || l.sys === 'respiratory').map(l => [l.obj, l.id, l.off])); setCam([0, 1.05, 3.1], [0, .95, 0], .2, 6); }
    if (m === 'heart') { stage.pickables.push(...heart.pk); labelsFor(heart.lb); setCam([0, .2, 4.2], [0, .1, 0], 1.6, 9); }
    if (m === 'vessel') { stage.pickables.push(...vesselPick); labelsFor([...blood.lb, [plasma, 'plasma', [0, .45, 0]], [endo.children[3], 'endothelium']]); setCam([0, .05, 2.2], [0, 0, 0], .5, 3.2); }
  }
  function setCam(pos, tg, min, max) { stage.controls.minDistance = min; stage.controls.maxDistance = max; stage.camera.position.set(...pos); stage.controls.target.set(...tg); stage.setHome(pos, tg); }

  // heart cycle: atria contract → AV valves open; ventricles contract → semilunar valves open
  let hl = null;
  stage.frame((dt, t) => {
    if (paused) { body.flow.paused = true; return; }
    body.flow.paused = false; body.flow.speed = speed;
    if (heart.g.visible) {
      const ph = (t * .8 * speed) % 1; // one beat
      const atrial = ph < .25 ? Math.sin(ph / .25 * Math.PI) : 0, vent = ph >= .25 && ph < .65 ? Math.sin((ph - .25) / .4 * Math.PI) : 0;
      heart.C.ra.scale.setScalar(1 - atrial * .1); heart.C.la.scale.setScalar(1 - atrial * .1);
      heart.C.rv.scale.setScalar(1 - vent * .1); heart.C.lv.scale.set(1.08 - vent * .1, 1 - vent * .1, 1.08 - vent * .1);
      ['ra', 'la', 'rv', 'lv'].forEach(k => heart.C[k].userData.fill.scale.copy(heart.C[k].scale));
      const av = ph < .3 ? 1 : 0, sl = ph >= .28 && ph < .65 ? 1 : 0;
      const open = (id, o) => heart.valves[id].forEach(f => { f.rotation.x += ((o ? -1.2 : 0) - f.rotation.x) * Math.min(1, dt * 14); });
      open('tricuspid_valve', av); open('mitral_valve', av); open('pulmonary_valve', sl); open('aortic_valve', sl);
      if (hl) { const k = .5 + .5 * Math.sin(t * 6); hl.forEach(m => { m.material.emissive && m.material.emissive.setRGB(k * .5, k * .4, 0); }); }
    }
    if (vessel.visible) blood.group.userData.flow(dt, speed * 1.4);
  });
  stage.onPick = (id) => api.onPick && api.onPick(id);
  setMode('body');

  const STEP_PARTS = { body: ['vena_cava'], ra: ['right_atrium'], tv: ['tricuspid_valve'], rv: ['right_ventricle'], pv: ['pulmonary_valve', 'pulmonary_artery'], lungs: ['pulmonary_artery', 'pulmonary_veins'], la: ['left_atrium', 'pulmonary_veins'], mv: ['mitral_valve'], lv: ['left_ventricle'], av: ['aortic_valve'], aorta: ['aorta'] };
  api.showStep = (k) => {
    if (hl) hl.forEach(m => m.material.emissive && m.material.emissive.setRGB(0, 0, 0));
    hl = [];
    (STEP_PARTS[k] || []).forEach(id => heart.pk.filter(o => o.userData.part === id).forEach(o => o.traverse(c => c.isMesh && hl.push(c))));
  };
  api.setMode = setMode;
  api.setSpeed = (s) => { speed = s; };
  api.togglePause = () => (paused = !paused);
  api.dispose = () => stage.dispose();
  return api;
}
