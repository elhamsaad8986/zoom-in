// The zoom journey: body > system > organ > tissue > cell > nucleus > chromosome > DNA > gene > nucleotide > parts > atoms.
import { createStage, THREE, mat, ellipsoid, tube, capsuleBetween, part } from './stage.js';
import { buildBody } from './body3d.js';

// which tissue / cell type each organ zooms into
const ORGAN_MAP = {
  heart: ['cardiac', 'cardiomyocyte'],
  brain: ['nervous', 'neuron'], brainstem: ['nervous', 'neuron'], spinal_cord: ['nervous', 'neuron'], nerves: ['nervous', 'neuron'], eye: ['nervous', 'neuron'],
  lungs: ['alveoli', 'pneumocyte'], bronchi: ['columnar', 'columnar_cell'], trachea: ['columnar', 'columnar_cell'], larynx: ['columnar', 'columnar_cell'], nasal_cavity: ['columnar', 'columnar_cell'], diaphragm: ['skeletal', 'muscle_fiber'],
  stomach: ['columnar', 'columnar_cell'], small_intestine: ['columnar', 'columnar_cell'], large_intestine: ['columnar', 'columnar_cell'], esophagus: ['stratified', 'squamous_cell'], mouth: ['stratified', 'squamous_cell'],
  liver: ['cuboidal', 'hepatocyte'], gallbladder: ['columnar', 'columnar_cell'], pancreas: ['cuboidal', 'cuboidal_cell'],
  kidneys: ['cuboidal', 'cuboidal_cell'], ureters: ['stratified', 'squamous_cell'], bladder: ['stratified', 'squamous_cell'], urethra: ['stratified', 'squamous_cell'],
  thyroid: ['cuboidal', 'cuboidal_cell'], pituitary: ['cuboidal', 'cuboidal_cell'], adrenal: ['cuboidal', 'cuboidal_cell'], pineal: ['cuboidal', 'cuboidal_cell'], pancreatic_islets: ['cuboidal', 'cuboidal_cell'],
  skin: ['stratified', 'squamous_cell'],
  lymph_nodes: ['connective', 'lymphocyte'], spleen: ['connective', 'lymphocyte'], thymus: ['connective', 'lymphocyte'], tonsils: ['connective', 'lymphocyte'], bone_marrow: ['connective', 'lymphocyte'], lymphatic_vessels: ['smooth', 'smooth_cell'],
  aorta: ['smooth', 'smooth_cell'], arteries: ['smooth', 'smooth_cell'], veins: ['smooth', 'smooth_cell'], vena_cava: ['smooth', 'smooth_cell'], pulmonary_artery: ['smooth', 'smooth_cell'], pulmonary_veins: ['smooth', 'smooth_cell'], capillaries: ['blood', 'lymphocyte'],
  uterus: ['smooth', 'smooth_cell'], ovaries: ['connective', 'oocyte'], fallopian_tubes: ['columnar', 'columnar_cell'], testes: ['cuboidal', 'sperm'], prostate: ['cuboidal', 'cuboidal_cell'], vas_deferens: ['smooth', 'smooth_cell'],
};
const BONES = ['skull', 'vertebral_column', 'rib_cage', 'clavicle', 'pelvis', 'humerus', 'radius_ulna', 'femur', 'patella', 'tibia_fibula', 'foot_bones', 'hand_bones', 'scapula'];
const MUSCLES = ['pectoralis', 'deltoid', 'biceps', 'triceps', 'forearm_muscles', 'quadriceps', 'hamstrings', 'gastrocnemius', 'gluteus', 'rectus_abdominis', 'trapezius'];
BONES.forEach(b => ORGAN_MAP[b] = ['bone', 'osteocyte']); MUSCLES.forEach(m => ORGAN_MAP[m] = ['skeletal', 'muscle_fiber']);
export const organMap = (id) => ORGAN_MAP[id] || ['connective', 'generic_cell'];

const TISSUE_PART = { cardiac: 'cardiac_muscle_tissue', nervous: 'nervous_tissue', alveoli: 'alveoli', columnar: 'epithelial_tissue', stratified: 'epithelial_tissue', cuboidal: 'epithelial_tissue', skeletal: 'skeletal_muscle_tissue', smooth: 'smooth_muscle_tissue', bone: 'compact_bone', connective: 'connective_tissue', blood: 'blood' };
const CELL_PART = { cardiomyocyte: 'cardiomyocyte', neuron: 'neuron', pneumocyte: 'squamous_cell', columnar_cell: 'columnar_cell', squamous_cell: 'squamous_cell', hepatocyte: 'hepatocyte', cuboidal_cell: 'cuboidal_cell', muscle_fiber: 'muscle_fiber', smooth_cell: 'smooth_muscle_cell', osteocyte: 'osteocyte', lymphocyte: 'lymphocyte', oocyte: 'oocyte', sperm: 'sperm', generic_cell: 'cell' };

// ---------------- textures ----------------
let stripeTex;
function stripes() {
  if (stripeTex) return stripeTex;
  const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#e46a6f'; g.fillRect(0, 0, 8, 64); g.fillStyle = '#b93a46'; g.fillRect(0, 0, 8, 18); g.fillStyle = '#f39a9c'; g.fillRect(0, 30, 8, 6);
  stripeTex = new THREE.CanvasTexture(c); stripeTex.wrapS = stripeTex.wrapT = THREE.RepeatWrapping; stripeTex.colorSpace = THREE.SRGBColorSpace; return stripeTex;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// ---------------- builders: each returns {group, pick:[...], labels:[[obj,id,off]], cam:{dist,min,max}, next?:obj} ----------------
function P(obj, id, list) { part(obj, id); list.push(obj); return obj; }

function nucleusMesh(r = .22, color = 0x8a6cf0) {
  const g = new THREE.Group();
  const env = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mat(color, { opacity: .75 })); g.add(env);
  const nl = new THREE.Mesh(new THREE.SphereGeometry(r * .32, 16, 12), mat(0x4a2fa8)); nl.position.set(r * .25, r * .15, r * .2); g.add(nl);
  return g;
}
function organelles(g, pk, lb, box, opts = {}) {
  // box: ellipsoid radii [x,y,z] around origin to scatter organelles; avoids nucleus at nucPos
  const R = seeded(opts.seed || 7), nucPos = opts.nucPos || new THREE.Vector3(), nucR = opts.nucR ?? .22;
  const inside = () => { for (let k = 0; k < 40; k++) { const v = new THREE.Vector3((R() * 2 - 1) * box[0] * .8, (R() * 2 - 1) * box[1] * .8, (R() * 2 - 1) * box[2] * .8); if ((v.x / box[0]) ** 2 + (v.y / box[1]) ** 2 + (v.z / box[2]) ** 2 < .62 && v.distanceTo(nucPos) > nucR * 1.35) return v; } return new THREE.Vector3(box[0] * .5, 0, 0); };
  const scale = opts.scale || 1, mito = new THREE.Group(), lys = new THREE.Group(), ribo = new THREE.Group();
  const mm = mat(0xff8a3d); const cristae = mat(0xffc58a);
  for (let i = 0; i < (opts.mito ?? 6); i++) {
    const p = inside(); const m = capsuleBetween([0, -.05 * scale, 0], [0, .05 * scale, 0], .028 * scale, mm); m.position.copy(p); m.rotation.set(R() * 3, R() * 3, R() * 3); mito.add(m);
    for (let k = -2; k <= 2; k++) { const c = new THREE.Mesh(new THREE.TorusGeometry(.02 * scale, .004 * scale, 4, 10), cristae); c.position.y = k * .02 * scale; c.rotation.x = Math.PI / 2; m.add(c); }
  }
  P(mito, 'mitochondria', pk); g.add(mito); lb.push([mito.children[0], 'mitochondria']);
  for (let i = 0; i < (opts.lys ?? 4); i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.025 * scale, 12, 10), mat(0x45c06e)); l.position.copy(inside()); lys.add(l); }
  P(lys, 'lysosome', pk); g.add(lys); lb.push([lys.children[0], 'lysosome']);
  // rough ER: folded sheets with ribosome dots near nucleus
  const rer = new THREE.Group(); const rm = mat(0x5aa9e6, { side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const sh = new THREE.Mesh(new THREE.TorusGeometry(nucR * (1.3 + i * .16), .012 * scale, 6, 40, Math.PI * 1.1), rm); sh.position.copy(nucPos); sh.rotation.set(Math.PI / 2 + .2, 0, 2.2 + i * .1); rer.add(sh);
    for (let k = 0; k < 18; k++) { const a = 2.2 + i * .1 + (k / 18) * Math.PI * 1.1; const d = new THREE.Mesh(new THREE.SphereGeometry(.007 * scale, 6, 4), mat(0x1e3f8a)); d.position.set(Math.cos(a) * nucR * (1.3 + i * .16), Math.sin(a) * nucR * (1.3 + i * .16), .016 * scale); sh.add(d); }
  }
  P(rer, 'rough_er', pk); g.add(rer); lb.push([rer.children[0], 'rough_er', [0, 0, 0]]);
  // smooth ER: wavy tubes
  const ser = new THREE.Group();
  for (let i = 0; i < 3; i++) { const o = inside(); const pts = []; for (let k = 0; k < 6; k++) pts.push([o.x + k * .03 * scale, o.y + Math.sin(k * 1.3) * .03 * scale, o.z + Math.cos(k) * .02 * scale]); ser.add(tube(pts, .01 * scale, 0x7fd0f0, { seg: 30, radial: 6 })); }
  P(ser, 'smooth_er', pk); g.add(ser); lb.push([ser.children[0], 'smooth_er']);
  // golgi: stack of curved discs
  const golgi = new THREE.Group(); const gp = opts.golgiPos || inside();
  for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.TorusGeometry(.06 * scale, .009 * scale, 6, 24, Math.PI * .9), mat(0xffc93d)); d.position.set(0, i * .018 * scale, 0); d.rotation.x = Math.PI / 2; d.scale.set(1 - i * .08, 1 - i * .08, 1); golgi.add(d); }
  for (let i = 0; i < 4; i++) { const ve = new THREE.Mesh(new THREE.SphereGeometry(.012 * scale, 8, 6), mat(0xffe08a)); ve.position.set(rnd(-.08, .08) * scale, rnd(.0, .1) * scale, rnd(-.03, .03) * scale); golgi.add(ve); }
  golgi.position.copy(gp); golgi.rotation.set(.4, .3, .2); P(golgi, 'golgi', pk); g.add(golgi); lb.push([golgi, 'golgi']);
  // centrosome: two perpendicular centrioles
  const cen = new THREE.Group(); const cm = mat(0x2fbfa8);
  const c1 = new THREE.Mesh(new THREE.CylinderGeometry(.012 * scale, .012 * scale, .05 * scale, 9), cm); cen.add(c1);
  const c2 = c1.clone(); c2.rotation.z = Math.PI / 2; c2.position.x = .03 * scale; cen.add(c2);
  cen.position.copy(opts.cenPos || nucPos.clone().add(new THREE.Vector3(nucR * 1.4, nucR * .9, .0))); P(cen, 'centrosome', pk); g.add(cen); lb.push([cen, 'centrosome']);
  // free ribosomes
  for (let i = 0; i < 40; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.006 * scale, 5, 4), mat(0x1e3f8a)); d.position.copy(inside()); ribo.add(d); }
  P(ribo, 'ribosome', pk); g.add(ribo); lb.push([ribo.children[0], 'ribosome']);
}
function cellShell(geo, color, pk, lb, id = 'cell_membrane') {
  const g = new THREE.Group();
  const mem = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: .22, roughness: .3, depthWrite: false, side: THREE.DoubleSide, clearcoat: .5 }));
  P(mem, id, pk); g.add(mem); lb.push([mem, id, [0, .05, 0]]);
  const cyto = new THREE.Mesh(geo.clone().scale(.97, .97, .97), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .06, depthWrite: false }));
  g.add(cyto); return { g, mem };
}

// ---------- TISSUES ----------
function buildTissue(kind) {
  const g = new THREE.Group(), pk = [], lb = []; const R = seeded(11);
  const nm = mat(0x6a4fd8);
  const addNuc = (parent, pos, r = .05) => { const n = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), nm); n.position.copy(pos); parent.add(n); return n; };
  if (kind === 'columnar' || kind === 'cuboidal' || kind === 'stratified') {
    const cells = new THREE.Group(); const h = kind === 'columnar' ? .55 : kind === 'cuboidal' ? .28 : .14;
    const layers = kind === 'stratified' ? 4 : 1; const col = kind === 'cuboidal' ? 0xffb37a : 0xff9cc0;
    for (let L = 0; L < layers; L++) for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) {
      const flat = kind === 'stratified' ? 1 + L * .35 : 1; const r = .12 * (kind === 'stratified' ? flat : 1);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h / (kind === 'stratified' ? flat : 1), 6), mat(col, { opacity: .85 }));
      c.position.set(i * .21 + (j % 2) * .105, L * h * .9 + h / 2, j * .18); cells.add(c);
      addNuc(c, new THREE.Vector3(0, kind === 'columnar' ? -h * .25 : 0, 0), kind === 'stratified' ? .035 : .05);
      if (kind === 'columnar' && R() > .3) for (let k = 0; k < 5; k++) { const ci = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .07, 4), mat(0xffe0ef)); ci.position.set(rnd(-.06, .06), h / 2 + .035, rnd(-.06, .06)); c.add(ci); }
    }
    P(cells, 'epithelial_tissue', pk); g.add(cells); lb.push([cells.children[30], 'epithelial_tissue', [0, .3, 0]]);
    const bm = new THREE.Mesh(new THREE.BoxGeometry(2.2, .03, 1.6), mat(0xc9a6ff)); bm.position.y = -.02; P(bm, 'basement_membrane', pk); g.add(bm); lb.push([bm, 'basement_membrane', [.9, 0, .6]]);
    const ct = new THREE.Mesh(new THREE.BoxGeometry(2.2, .25, 1.6), mat(0xf6d7c3, { opacity: .7 })); ct.position.y = -.16; P(ct, 'connective_tissue', pk); g.add(ct);
    g.position.y = -.25; return { g, pk, lb, cam: { dist: 2.6, min: 1.0, max: 5 }, next: cells.children[31] };
  }
  if (kind === 'alveoli') {
    const al = new THREE.Group(); const am = new THREE.MeshPhysicalMaterial({ color: 0xffb3c8, transparent: true, opacity: .45, roughness: .4, side: THREE.DoubleSide, depthWrite: false });
    const centers = []; for (let i = 0; i < 14; i++) { const p = new THREE.Vector3(rnd(-.6, .6), rnd(-.5, .5), rnd(-.5, .5)); centers.push(p); const s = new THREE.Mesh(new THREE.SphereGeometry(rnd(.18, .26), 20, 16), am); s.position.copy(p); al.add(s); }
    P(al, 'alveoli', pk); g.add(al); lb.push([al.children[0], 'alveoli']);
    const cap = new THREE.Group(); centers.forEach((c, i) => { const pts = []; for (let k = 0; k < 8; k++) { const a = k / 7 * Math.PI * 1.6; pts.push([c.x + Math.cos(a) * .23, c.y + Math.sin(a) * .23, c.z + Math.sin(a * 2) * .05]); } cap.add(tube(pts, .012, i % 2 ? 0xe8304a : 0x7a4fd6, { seg: 40, radial: 6 })); });
    P(cap, 'capillaries', pk); g.add(cap); lb.push([cap.children[0], 'capillaries']);
    const br = tube([[0, 1.2, 0], [0, .7, 0], [.1, .4, .1]], .07, 0x9fd0f5); P(br, 'bronchi', pk); g.add(br);
    return { g, pk, lb, cam: { dist: 3, min: 1.1, max: 6 }, next: al.children[0] };
  }
  if (kind === 'cardiac' || kind === 'skeletal' || kind === 'smooth') {
    const fibers = new THREE.Group();
    if (kind === 'smooth') {
      for (let i = 0; i < 26; i++) { const c = new THREE.Mesh(ellipsoid(1, .06, .06, .42, 16), mat(0xf08a8a, { opacity: .9 })); c.position.set(rnd(-.7, .7), rnd(-.4, .4), rnd(-.5, .5)); c.rotation.y = rnd(-.15, .15); addNuc(c, new THREE.Vector3(), .025).scale.set(1, 1, 3); fibers.add(c); }
      P(fibers, 'smooth_muscle_tissue', pk); g.add(fibers); lb.push([fibers.children[0], 'smooth_muscle_tissue']);
    } else {
      const sm = new THREE.MeshStandardMaterial({ map: stripes(), roughness: .5 }); sm.map.repeat.set(1, kind === 'cardiac' ? 10 : 22);
      const n = kind === 'cardiac' ? 7 : 9;
      for (let i = 0; i < n; i++) {
        const r = kind === 'cardiac' ? .1 : .085, y = (i - (n - 1) / 2) * r * 2.3;
        const f = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.2, 18, 1, true), sm); f.rotation.z = Math.PI / 2; f.position.set(0, y, rnd(-.05, .05)); fibers.add(f);
        if (kind === 'skeletal') for (let k = 0; k < 6; k++) { const nn = addNuc(f, new THREE.Vector3(r * .92, -1 + k * .38, 0), .025); nn.scale.set(.6, 2, .6); }
        else {
          addNuc(f, new THREE.Vector3(0, rnd(-.5, .5), 0), .035).scale.set(1, 1.8, 1);
          for (const yy of [-.7, .3]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, .02, 18), mat(0x7a1f3a)); d.position.y = yy + rnd(-.1, .1); f.add(d); if (i === 2 && yy > 0) { P(d, 'intercalated_disc', pk); lb.push([d, 'intercalated_disc']); } }
          if (i < n - 1 && i % 2 === 0) { const b = capsuleBetween([rnd(-.6, .6), y, 0], [rnd(-.6, .6), y + r * 2.3, 0], r * .7, sm); fibers.add(b); }
        }
      }
      P(fibers, kind === 'cardiac' ? 'cardiac_muscle_tissue' : 'skeletal_muscle_tissue', pk); g.add(fibers); lb.push([fibers.children[0], kind === 'cardiac' ? 'cardiac_muscle_tissue' : 'skeletal_muscle_tissue', [0, .2, .1]]);
    }
    return { g, pk, lb, cam: { dist: 2.8, min: 1.0, max: 6 }, next: fibers.children[Math.floor(fibers.children.length / 2)] };
  }
  if (kind === 'nervous') {
    const ns = new THREE.Group(), glia = new THREE.Group();
    const somas = [[-.6, .2, 0], [.5, .35, -.2], [0, -.4, .2], [.7, -.5, .1], [-.5, -.5, -.3]];
    somas.forEach(([x, y, z], i) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), mat(0xffc04d)); s.position.set(x, y, z); ns.add(s); addNuc(s, new THREE.Vector3(), .04);
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ns.add(tube([[x, y, z], [x + Math.cos(a) * .15, y + Math.sin(a) * .15, z + .03], [x + Math.cos(a + .4) * .28, y + Math.sin(a + .4) * .28, z - .03]], .012, 0xffd27a, { seg: 16, radial: 5 })); }
      const nx = somas[(i + 1) % somas.length]; ns.add(tube([[x, y, z], [(x + nx[0]) / 2 + .1, (y + nx[1]) / 2 - .1, (z + nx[2]) / 2], [nx[0] - .1, nx[1], nx[2]]], .016, 0xf5b82e, { seg: 30, radial: 6 }));
    });
    for (let i = 0; i < 14; i++) { const gl = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), mat(0x8fd6ff)); gl.position.set(rnd(-.9, .9), rnd(-.7, .7), rnd(-.4, .4)); glia.add(gl); }
    P(ns, 'neuron', pk); P(glia, 'neuroglia', pk); g.add(ns, glia); lb.push([ns.children[0], 'neuron'], [glia.children[0], 'neuroglia']);
    return { g, pk, lb, cam: { dist: 3, min: 1.1, max: 6 }, next: ns.children[0] };
  }
  if (kind === 'bone') {
    const os = new THREE.Group(), ocy = new THREE.Group();
    for (const [cx, cz] of [[0, 0], [.62, .2], [-.6, .25], [.1, -.62]]) {
      const ost = new THREE.Group();
      for (let k = 1; k <= 5; k++) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(k * .055, k * .055, 1.2, 32, 1, true), mat(k % 2 ? 0xf1e6cc : 0xe2d2ad, { side: THREE.DoubleSide, opacity: k === 5 ? .95 : .55 })); ost.add(ring); }
      const canal = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.25, 12), mat(0xe8304a)); ost.add(canal);
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, rr = .11 + (k % 3) * .055; const oc = new THREE.Mesh(ellipsoid(1, .018, .01, .01), mat(0x7a5bd8)); oc.position.set(Math.cos(a) * rr + cx, rnd(-.4, .4), Math.sin(a) * rr + cz); ocy.add(oc); }
      ost.position.set(cx, 0, cz); os.add(ost);
    }
    P(os, 'osteon', pk); P(ocy, 'osteocyte', pk); g.add(os, ocy); lb.push([os.children[0], 'osteon', [0, .65, 0]], [ocy.children[0], 'osteocyte']);
    return { g, pk, lb, cam: { dist: 2.8, min: 1.0, max: 6 }, next: ocy.children[0] };
  }
  if (kind === 'blood') {
    const { group, pk: p2, lb: l2 } = buildBloodCells(60); return { g: group, pk: p2, lb: l2, cam: { dist: 2.6, min: 1.0, max: 5 }, next: group.userData.wbc };
  }
  // loose connective
  const fib = new THREE.Group(), cells = new THREE.Group(), fat = new THREE.Group();
  for (let i = 0; i < 26; i++) { const a = new THREE.Vector3(rnd(-1, 1), rnd(-.7, .7), rnd(-.5, .5)); fib.add(tube([a.toArray(), [a.x + rnd(-.4, .4), a.y + rnd(-.3, .3), a.z + rnd(-.2, .2)], [a.x + rnd(-.8, .8), a.y + rnd(-.5, .5), a.z + rnd(-.3, .3)]], i % 3 ? .012 : .006, i % 3 ? 0xf4b6c2 : 0xffe49a, { seg: 20, radial: 5 })); }
  for (let i = 0; i < 16; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 10), mat(0x8f7bff)); c.position.set(rnd(-.9, .9), rnd(-.6, .6), rnd(-.4, .4)); addNuc(c, new THREE.Vector3(), .03); cells.add(c); }
  for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 12), mat(0xffe7a3, { opacity: .8 })); f.position.set(rnd(-.8, .8), rnd(-.5, .5), rnd(-.3, .3)); fat.add(f); }
  P(fib, 'collagen', pk); P(cells, 'lymphocyte', pk); P(fat, 'adipocyte', pk); g.add(fib, cells, fat);
  lb.push([fib.children[0], 'collagen'], [cells.children[0], 'lymphocyte'], [fat.children[0], 'adipocyte']);
  return { g, pk, lb, cam: { dist: 2.8, min: 1.0, max: 6 }, next: cells.children[0] };
}

export function buildBloodCells(n = 60, area = [2.4, 1, 1]) {
  const group = new THREE.Group(), pk = [], lb = [];
  const rbcGeo = new THREE.LatheGeometry([[.001, -.02], [.06, -.03], [.11, -.03], [.13, 0], [.11, .03], [.06, .03], [.001, .02]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const rbcs = new THREE.Group(), wbcs = new THREE.Group(), plts = new THREE.Group();
  const rm = mat(0xd8283d, { rough: .35 });
  for (let i = 0; i < n; i++) { const r = new THREE.Mesh(rbcGeo, rm); r.position.set(rnd(-area[0] / 2, area[0] / 2), rnd(-area[1] / 2, area[1] / 2), rnd(-area[2] / 2, area[2] / 2)); r.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); r.userData.v = rnd(.6, 1.2); rbcs.add(r); }
  for (let i = 0; i < 4; i++) { const w = new THREE.Mesh(new THREE.IcosahedronGeometry(.16, 3), mat(0xf4f1ff, { rough: .8 })); const p = w.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(p, k); v.multiplyScalar(1 + Math.sin(v.x * 40) * .04 + Math.cos(v.y * 35) * .04); p.setXYZ(k, v.x, v.y, v.z); } w.geometry.computeVertexNormals(); const nu = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), mat(0x7a4fd6)); nu.scale.set(1, .8, .9); w.add(nu); w.material.transparent = true; w.material.opacity = .8; w.position.set(rnd(-1, 1), rnd(-.3, .3), rnd(-.3, .3)); w.userData.v = .4; wbcs.add(w); }
  for (let i = 0; i < 18; i++) { const p = new THREE.Mesh(ellipsoid(1, .035, .012, .028, 10), mat(0xf6c36b)); p.position.set(rnd(-1.2, 1.2), rnd(-.45, .45), rnd(-.45, .45)); p.rotation.set(rnd(0, 3), rnd(0, 3), 0); p.userData.v = rnd(.8, 1.3); plts.add(p); }
  P(rbcs, 'rbc', pk); P(wbcs, 'wbc', pk); P(plts, 'platelets', pk); group.add(rbcs, wbcs, plts);
  lb.push([rbcs.children[0], 'rbc'], [wbcs.children[0], 'wbc'], [plts.children[0], 'platelets']);
  group.userData.wbc = wbcs.children[0];
  group.userData.flow = (dt, speed) => {
    for (const set of [rbcs, wbcs, plts]) for (const c of set.children) { c.position.x += dt * speed * c.userData.v * .35; if (c.position.x > area[0] / 2) c.position.x = -area[0] / 2; c.rotation.x += dt * .5 * c.userData.v; }
  };
  return { group, pk, lb };
}

// ---------- CELLS ----------
function buildCell(type) {
  const pk = [], lb = []; let shell, nucPos = new THREE.Vector3(), nucR = .22, box = [.6, .45, .45], col = 0xff9cc0, extra = null, noNucleus = false;
  const G = new THREE.Group();
  const geo = {
    neuron: () => { col = 0xffc04d; box = [.38, .38, .38]; const g = new THREE.SphereGeometry(.45, 32, 24); return g; },
    cardiomyocyte: () => { col = 0xe46a6f; box = [.75, .32, .32]; nucR = .16; return new THREE.CapsuleGeometry(.36, 1.1, 8, 24).rotateZ(Math.PI / 2); },
    muscle_fiber: () => { col = 0xe46a6f; box = [1.1, .3, .3]; nucR = .1; nucPos.set(0, .27, 0); return new THREE.CylinderGeometry(.35, .35, 2.6, 28, 1, true).rotateZ(Math.PI / 2); },
    smooth_cell: () => { col = 0xf08a8a; box = [.9, .2, .2]; nucR = .12; return ellipsoid(1, 1.1, .3, .3, 32); },
    columnar_cell: () => { col = 0xff9cc0; box = [.3, .7, .3]; nucPos.set(0, -.3, 0); nucR = .17; return new THREE.CylinderGeometry(.38, .38, 1.6, 6); },
    squamous_cell: () => { col = 0xffb3c8; box = [.85, .14, .85]; nucR = .14; return ellipsoid(1, 1, .22, 1, 32); },
    pneumocyte: () => geo.squamous_cell(),
    cuboidal_cell: () => { col = 0xffb37a; box = [.48, .48, .48]; nucR = .2; return new THREE.BoxGeometry(1.05, 1.05, 1.05, 2, 2, 2); },
    hepatocyte: () => { col = 0xc97a5a; box = [.48, .48, .48]; nucR = .2; return new THREE.BoxGeometry(1.05, 1, 1.05); },
    osteocyte: () => { col = 0xe9dcc0; box = [.42, .25, .3]; nucR = .16; return ellipsoid(1, .6, .35, .42, 28); },
    lymphocyte: () => { col = 0xece6ff; box = [.4, .4, .4]; nucR = .34; return new THREE.SphereGeometry(.5, 32, 24); },
    oocyte: () => { col = 0xffd6e8; box = [.65, .65, .65]; nucR = .2; nucPos.set(.15, .1, 0); return new THREE.SphereGeometry(.85, 36, 28); },
    sperm: () => { col = 0xbfe6ff; box = [.14, .1, .1]; nucR = .1; return ellipsoid(1, .24, .15, .15, 24); },
    generic_cell: () => { col = 0xff9cc0; return ellipsoid(1, .75, .58, .6, 40); },
  };
  const gg = (geo[type] || geo.generic_cell)();
  const sh = cellShell(gg, col, pk, lb); G.add(sh.g);
  if (type === 'neuron') {
    const dn = new THREE.Group(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .3; dn.add(tube([[Math.cos(a) * .4, Math.sin(a) * .4, 0], [Math.cos(a) * .75, Math.sin(a) * .75, .1], [Math.cos(a + .3) * 1.05, Math.sin(a + .3) * 1.05, -.1]], .04, 0xffd27a, { seg: 20, radial: 8 })); }
    P(dn, 'dendrite', pk); G.add(dn); lb.push([dn.children[1], 'dendrite']);
    const ax = tube([[.42, -.1, 0], [1.1, -.3, 0], [1.9, -.2, .1], [2.5, -.4, 0]], .05, 0xf5b82e, { seg: 40, radial: 8 }); P(ax, 'axon', pk); G.add(ax); lb.push([ax, 'axon', [.6, .1, 0]]);
    const my = new THREE.Group(); for (let k = 0; k < 4; k++) { const m = capsuleBetween([1.0 + k * .38, -.27 - k * .01, 0], [1.25 + k * .38, -.27, 0], .085, mat(0xf2f2ff, { opacity: .85 })); my.add(m); } P(my, 'myelin', pk); G.add(my); lb.push([my.children[1], 'myelin']);
    G.position.x = -.5;
  }
  if (type === 'sperm') { const tl = tube([[-.22, 0, 0], [-.5, .05, 0], [-.9, -.05, .02], [-1.4, .06, 0], [-1.9, -.03, 0]], .02, 0xbfe6ff, { seg: 40, radial: 6 }); P(tl, 'flagellum', pk); G.add(tl); lb.push([tl, 'flagellum']); box = [.1, .06, .06]; }
  if (type === 'columnar_cell') { const mv = new THREE.Group(); for (let i = 0; i < 24; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .16, 4), mat(0xffe0ef)); c.position.set(rnd(-.3, .3), .88, rnd(-.3, .3)); mv.add(c); } P(mv, 'cilia', pk); G.add(mv); lb.push([mv.children[0], 'cilia']); }
  if (type === 'oocyte') { const zp = new THREE.Mesh(new THREE.SphereGeometry(.92, 36, 28), mat(0xfff0f6, { opacity: .18, depthWrite: false })); G.add(zp); }
  // nucleus (the doorway to the next level)
  const nuc = nucleusMesh(nucR); nuc.position.copy(nucPos); P(nuc, 'nucleus', pk); G.add(nuc); lb.push([nuc, 'nucleus', [0, nucR * 1.2, 0]]);
  if (type === 'muscle_fiber') { for (let k = -3; k <= 3; k++) if (k) { const n2 = nucleusMesh(.08); n2.position.set(k * .35, .3, (k % 2) * .1); G.add(n2); } }
  if (type !== 'sperm') organelles(G, pk, lb, box, { nucPos, nucR, scale: type === 'muscle_fiber' || type === 'smooth_cell' ? 1.2 : type === 'oocyte' ? 1.6 : 1.4, mito: type === 'cardiomyocyte' || type === 'muscle_fiber' ? 12 : 6 });
  else { const mid = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(.05, .02, 6, 14), mat(0xff8a3d)); m.rotation.y = Math.PI / 2; m.position.x = -.25 - i * .045; mid.add(m); } P(mid, 'mitochondria', pk); G.add(mid); lb.push([mid, 'mitochondria']); }
  return { g: G, pk, lb, cam: { dist: type === 'neuron' ? 4.2 : 3.0, min: 1.0, max: 7 }, next: nuc };
}

// ---------- NUCLEUS ----------
function buildNucleus() {
  const g = new THREE.Group(), pk = [], lb = [];
  const env = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 36), new THREE.MeshPhysicalMaterial({ color: 0x8a6cf0, transparent: true, opacity: .2, roughness: .3, side: THREE.DoubleSide, depthWrite: false, clearcoat: .6 }));
  P(env, 'nuclear_envelope', pk); g.add(env); lb.push([env, 'nuclear_envelope', [0, 1.02, 0]]);
  const pores = new THREE.Group(); for (let i = 0; i < 60; i++) { const v = new THREE.Vector3().randomDirection(); const p = new THREE.Mesh(new THREE.TorusGeometry(.035, .012, 6, 12), mat(0x4a2fa8)); p.position.copy(v); p.lookAt(v.clone().multiplyScalar(2)); pores.add(p); }
  P(pores, 'nuclear_pore', pk); g.add(pores); lb.push([pores.children[0], 'nuclear_pore']);
  const nl = new THREE.Mesh(new THREE.SphereGeometry(.24, 24, 18), mat(0x4a2fa8)); nl.position.set(.3, .25, .1); P(nl, 'nucleolus', pk); g.add(nl); lb.push([nl, 'nucleolus', [0, .26, 0]]);
  // 46 chromosomes (23 pairs, colour by pair), shown condensed as in a dividing cell
  const chs = new THREE.Group(); const R = seeded(5);
  for (let p = 0; p < 23; p++) for (let k = 0; k < 2; k++) {
    const col = new THREE.Color().setHSL(p / 23, .65, .55); const len = .2 - p * .005;
    const x = chromX(len, .028, col.getHex()); let pos;
    for (let tries = 0; tries < 30; tries++) { pos = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).multiplyScalar(.7); if (pos.length() < .78 && pos.distanceTo(nl.position) > .35) break; }
    x.position.copy(pos); x.rotation.set(R() * 3, R() * 3, R() * 3); chs.add(x);
  }
  P(chs, 'chromosome', pk); g.add(chs); lb.push([chs.children[0], 'chromosome']);
  return { g, pk, lb, cam: { dist: 3.2, min: 1.3, max: 7 }, next: chs.children[1] };
}
function chromX(len, r, color) {
  const g = new THREE.Group(); const m = mat(color, { rough: .5 });
  for (const s of [-1, 1]) { g.add(capsuleBetween([s * r * 1.1, -len, 0], [s * r * .4, 0, 0], r, m)); g.add(capsuleBetween([s * r * .4, 0, 0], [s * r * 1.1, len * .8, 0], r, m)); }
  return g;
}

// ---------- CHROMOSOME ----------
function buildChromosome() {
  const g = new THREE.Group(), pk = [], lb = [];
  const m1 = mat(0xa66cff, { rough: .5 }), m2 = mat(0xc49bff, { rough: .5 });
  const chromatid = (side, m) => {
    const grp = new THREE.Group();
    const pts = []; for (let i = 0; i <= 160; i++) { const tt = i / 160, y = -1.1 + tt * 2.1, a = tt * 70; const bend = side * (.12 + .1 * Math.abs(y + .1) ** 1.2); pts.push([bend + Math.cos(a) * .08, y, Math.sin(a) * .08]); }
    grp.add(tube(pts, .055, 0, { material: m, seg: 600, radial: 8 }));
    for (const y of [-1.12, 1.02]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), mat(0xffd35c)); const bend = side * (.12 + .1 * Math.abs(y + .1) ** 1.2); cap.position.set(bend, y, 0); grp.add(cap); if (side > 0 && y > 0) { P(cap, 'telomere', pk); lb.push([cap, 'telomere']); } }
    return grp;
  };
  const a = chromatid(-1, m1), b = chromatid(1, m2); P(a, 'chromatid', pk); P(b, 'chromatid', pk); g.add(a, b); lb.push([a, 'chromatid', [-.35, .5, 0]]);
  const cen = new THREE.Mesh(new THREE.SphereGeometry(.16, 20, 16), mat(0xff6fae)); cen.position.y = -.1; cen.scale.set(1.4, .8, 1); P(cen, 'centromere', pk); g.add(cen); lb.push([cen, 'centromere', [.2, 0, 0]]);
  return { g, pk, lb, cam: { dist: 3.6, min: 1.3, max: 7 }, next: a };
}

// ---------- DNA (nucleosomes + double helix) ----------
const BASE_COL = { A: 0x3dbf7a, T: 0xff6b6b, C: 0x4f8cff, G: 0xffc23d };
function helix(nBp = 30, rise = .1, radius = .3, seq) {
  const g = new THREE.Group(); const back1 = [], back2 = [];
  const bases = { A: new THREE.Group(), T: new THREE.Group(), C: new THREE.Group(), G: new THREE.Group() };
  const bb = new THREE.Group(), pairs = [];
  const sq = seq || Array.from({ length: nBp }, (_, i) => 'ATCGGATCCATGCATTAGC'[i % 19]);
  const comp = { A: 'T', T: 'A', C: 'G', G: 'C' };
  for (let i = 0; i < nBp; i++) {
    const y = (i - nBp / 2) * rise, a = i * (Math.PI * 2 / 10);
    const p1 = new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius), p2 = new THREE.Vector3(Math.cos(a + Math.PI * .8) * radius, y, Math.sin(a + Math.PI * .8) * radius);
    back1.push(p1.toArray()); back2.push(p2.toArray());
    const mid = p1.clone().lerp(p2, .5);
    const b1 = sq[i], b2 = comp[b1];
    const c1 = capsuleBetween(p1.toArray(), mid.toArray(), .035, mat(BASE_COL[b1])); bases[b1].add(c1);
    const c2 = capsuleBetween(mid.toArray(), p2.toArray(), .035, mat(BASE_COL[b2])); bases[b2].add(c2);
    pairs.push({ i, b1, b2, y });
  }
  const t1 = tube(back1, .045, 0xd7dbe8, { seg: nBp * 8 }), t2 = tube(back2, .045, 0xb9c0d6, { seg: nBp * 8 });
  bb.add(t1, t2);
  g.add(bb, bases.A, bases.T, bases.C, bases.G);
  return { g, bb, bases, pairs };
}
function buildDNA() {
  const g = new THREE.Group(), pk = [], lb = [];
  const h = helix(34, .09, .28); g.add(h.g);
  P(h.bb, 'sugar_phosphate_backbone', pk); lb.push([h.bb.children[0], 'sugar_phosphate_backbone', [0, .6, 0]]);
  ['A', 'T', 'C', 'G'].forEach(b => { P(h.bases[b], 'base_' + b, pk); lb.push([h.bases[b].children[0], 'base_' + b]); });
  // nucleosomes at the top: DNA wrapped around histone octamers
  const nucs = new THREE.Group();
  for (let k = 0; k < 2; k++) {
    const his = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .26, 24), mat(0x6fb3ea)); his.rotation.z = Math.PI / 2; const y = 1.9 + k * .75; his.position.set(k ? .25 : -.25, y, 0); nucs.add(his);
    const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2 * 1.65; pts.push([his.position.x + (i / 60 - .5) * .3, y + Math.cos(a) * .27, Math.sin(a) * .27]); }
    nucs.add(tube(pts, .03, 0xd7dbe8, { seg: 160 }));
  }
  nucs.add(tube([[0, 1.53, 0], [-.2, 1.65, 0], [-.25, 1.75, .27]], .03, 0xd7dbe8));
  P(nucs, 'histone', pk); g.add(nucs); lb.push([nucs.children[0], 'histone']);
  g.position.y = -.5;
  return { g, pk, lb, cam: { dist: 4.2, min: 1.4, max: 8 }, next: h.bases.A.children[5] };
}

// ---------- GENE (+ transcription) ----------
function buildGene() {
  const g = new THREE.Group(), pk = [], lb = [];
  const h = helix(60, .07, .22); h.g.rotation.z = Math.PI / 2; g.add(h.g);
  P(h.bb, 'dna', pk);
  ['A', 'T', 'C', 'G'].forEach(b => P(h.bases[b], 'base_' + b, pk));
  const geneBox = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, 2.0, 24, 1, true), mat(0xffd35c, { opacity: .22, depthWrite: false, side: THREE.DoubleSide }));
  geneBox.rotation.z = Math.PI / 2; geneBox.position.x = .3; P(geneBox, 'gene', pk); g.add(geneBox); lb.push([geneBox, 'gene', [0, .45, 0]]);
  const pol = new THREE.Mesh(new THREE.SphereGeometry(.3, 24, 18), mat(0x3dbf7a, { opacity: .75 })); pol.position.set(-.2, 0, 0); P(pol, 'rna_polymerase', pk); g.add(pol); lb.push([pol, 'rna_polymerase', [0, .35, 0]]);
  const mrna = tube([[-.2, .1, .2], [-.5, .35, .35], [-.9, .45, .2], [-1.3, .7, .4], [-1.7, .8, .2]], .035, 0xff6fae, { seg: 60 }); P(mrna, 'mrna', pk); g.add(mrna); lb.push([mrna, 'mrna', [-.4, .3, 0]]);
  const rib = new THREE.Group(); const big = new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 12), mat(0x1e3f8a)); const small = new THREE.Mesh(ellipsoid(1, .13, .08, .1), mat(0x4f6fd0)); small.position.y = -.14; rib.add(big, small); rib.position.set(-1.5, .85, .3); P(rib, 'ribosome', pk); g.add(rib); lb.push([rib, 'ribosome']);
  const prot = new THREE.Group(); let p = new THREE.Vector3(-1.5, 1.05, .3); for (let i = 0; i < 9; i++) { const aa = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), mat(new THREE.Color().setHSL(i / 9, .7, .6).getHex())); p = p.clone().add(new THREE.Vector3(rnd(-.08, .08), .08, rnd(-.05, .05))); aa.position.copy(p); prot.add(aa); }
  P(prot, 'protein', pk); g.add(prot); lb.push([prot.children[8], 'protein']);
  g.userData.anim = (dt, t) => { pol.position.x = -.6 + ((t * .25) % 1.8); };
  return { g, pk, lb, cam: { dist: 4.2, min: 1.4, max: 8 }, next: h.bases.G.children[20] };
}

// ---------- NUCLEOTIDE / PARTS / ATOMS ----------
const ATOM_COL = { C: 0x555b66, H: 0xf4f6fa, O: 0xe5484d, N: 0x3d6fe8, P: 0xff9f1c };
const ATOM_R = { C: .17, H: .1, O: .16, N: .16, P: .21 };
// schematic coordinates (not to scale) for deoxyadenosine monophosphate (dAMP)
function dAMP() {
  const A = []; const B = []; const add = (el, x, y, z = 0) => { A.push({ el, p: new THREE.Vector3(x, y, z) }); return A.length - 1; }; const bond = (a, b) => B.push([a, b]);
  // phosphate
  const P0 = add('P', -1.9, .9), O1 = add('O', -2.5, 1.4), O2 = add('O', -2.3, .2), O3 = add('O', -1.6, 1.6), O5 = add('O', -1.2, .4);
  [O1, O2, O3, O5].forEach(o => bond(P0, o)); const H1 = add('H', -2.7, -.2); bond(O2, H1);
  // deoxyribose ring: C1'-C4' + O4'
  const C5 = add('C', -.6, .7), C4 = add('C', 0, .1), O4 = add('O', .7, .5), C1 = add('C', 1.1, -.2), C2 = add('C', .6, -.9), C3 = add('C', -.2, -.7);
  bond(O5, C5); bond(C5, C4); bond(C4, O4); bond(O4, C1); bond(C1, C2); bond(C2, C3); bond(C3, C4);
  const O3p = add('O', -.8, -1.3); bond(C3, O3p); const H3 = add('H', -1.3, -1.7); bond(O3p, H3);
  [[C5, -.9, 1.3, .3], [C5, -.5, 1.0, -.6], [C4, -.2, .4, -.8], [C1, 1.3, -.1, -.9], [C2, .9, -1.5, .5], [C2, .4, -1.2, -.8], [C3, -.2, -.9, .9]].forEach(([c, x, y, z]) => { const h = add('H', x, y, z); bond(c, h); });
  // adenine (purine) attached at N9 to C1'
  const N9 = add('N', 1.9, .2), C8 = add('C', 2.1, 1.0), N7 = add('N', 2.9, 1.2), C5b = add('C', 3.3, .4), C4b = add('C', 2.6, -.2);
  bond(C1, N9); bond(N9, C8); bond(C8, N7); bond(N7, C5b); bond(C5b, C4b); bond(C4b, N9);
  const N3 = add('N', 2.8, -1.0), C2b = add('C', 3.6, -1.3), N1 = add('N', 4.3, -.7), C6 = add('C', 4.1, .2), N6 = add('N', 4.8, .8);
  bond(C4b, N3); bond(N3, C2b); bond(C2b, N1); bond(N1, C6); bond(C6, C5b); bond(C6, N6);
  [[C8, 1.6, 1.6, 0], [C2b, 3.8, -2.1, 0], [N6, 5.5, .5, 0], [N6, 4.7, 1.6, 0]].forEach(([c, x, y, z]) => { const h = add('H', x, y, z); bond(c, h); });
  return { A, B, groups: { phosphate: [P0, O1, O2, O3, O5, H1], sugar: [C5, C4, O4, C1, C2, C3, O3p, H3, 13, 14, 15, 16, 17, 18, 19], base: A.map((_, i) => i).filter(i => i >= 20) } };
}
function buildNucleotide() {
  const g = new THREE.Group(), pk = [], lb = [];
  // a short strand segment with one nucleotide highlighted
  const seg = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const y = (i - 1) * 1.1, hl = i === 1;
    const ph = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 16), mat(0xff9f1c, { opacity: hl ? 1 : .35 })); ph.position.set(-1.2, y + .4, 0);
    const sugar = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .12, 5), mat(0xf4f1ff, { opacity: hl ? 1 : .35 })); sugar.rotation.x = Math.PI / 2; sugar.position.set(-.4, y, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.0, .22, .12), mat(BASE_COL['ATC'[i]], { opacity: hl ? 1 : .35 })); base.position.set(.5, y, 0);
    const b1 = capsuleBetween([-1.2, y + .4, 0], [-.4, y, 0], .04, mat(0xb9c0d6)); seg.add(b1);
    if (i < 2) seg.add(capsuleBetween([-.4, y, 0], [-1.2, y + 1.5, 0], .04, mat(0xb9c0d6)));
    if (hl) { P(ph, 'phosphate', pk); P(sugar, 'deoxyribose', pk); P(base, 'nitrogenous_base', pk); lb.push([ph, 'phosphate', [0, .25, 0]], [sugar, 'deoxyribose', [0, .3, 0]], [base, 'nitrogenous_base', [.2, .2, 0]]); }
    seg.add(ph, sugar, base);
  }
  const hb = new THREE.Group(); for (let k = 0; k < 2; k++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .5, 6), mat(0x9aa3b8, { opacity: .7 })); d.rotation.z = Math.PI / 2; d.position.set(1.25, .06 - k * .12, 0); hb.add(d); }
  const partner = new THREE.Mesh(new THREE.BoxGeometry(.9, .22, .12), mat(BASE_COL.A, { opacity: .5 })); partner.position.set(1.95, 0, 0); hb.add(partner);
  P(hb, 'hydrogen_bond', pk); lb.push([hb.children[0], 'hydrogen_bond', [0, .2, 0]]);
  g.add(seg, hb); g.position.x = -.2;
  P(seg, 'nucleotide', pk);
  return { g, pk, lb, cam: { dist: 4.4, min: 1.6, max: 9 }, next: pk[0] };
}
function buildParts() {
  const g = new THREE.Group(), pk = [], lb = []; const m = dAMP();
  const centers = { phosphate: new THREE.Vector3(-2.2, .2, 0), sugar: new THREE.Vector3(0, 0, 0), base: new THREE.Vector3(2.2, 0, 0) };
  const ids = { phosphate: 'phosphate', sugar: 'deoxyribose', base: 'nitrogenous_base' };
  for (const [k, idxs] of Object.entries(m.groups)) {
    const grp = new THREE.Group(); const c = new THREE.Vector3(); idxs.forEach(i => c.add(m.A[i].p)); c.divideScalar(idxs.length);
    const s = new Set(idxs);
    idxs.forEach(i => { const a = m.A[i]; const sp = new THREE.Mesh(new THREE.SphereGeometry(ATOM_R[a.el] * .9, 16, 12), mat(ATOM_COL[a.el])); sp.position.copy(a.p).sub(c).multiplyScalar(.6); grp.add(sp); });
    m.B.forEach(([a, b]) => { if (s.has(a) && s.has(b)) grp.add(capsuleBetween(m.A[a].p.clone().sub(c).multiplyScalar(.6).toArray(), m.A[b].p.clone().sub(c).multiplyScalar(.6).toArray(), .035, mat(0xb9c0d6))); });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(.95, 24, 18), mat(k === 'phosphate' ? 0xff9f1c : k === 'sugar' ? 0xd7c9ff : 0x3dbf7a, { opacity: .12, depthWrite: false })); grp.add(halo);
    grp.position.copy(centers[k]); P(grp, ids[k], pk); g.add(grp); lb.push([grp, ids[k], [0, 1.0, 0]]);
  }
  // the other bases, small, for comparison
  const others = new THREE.Group(); ['A', 'T', 'C', 'G'].forEach((b, i) => { const box = new THREE.Mesh(new THREE.BoxGeometry(.5, .16, .1), mat(BASE_COL[b])); box.position.set(-1.5 + i, -1.6, 0); const sid = 'base_' + b; P(box, sid, pk); others.add(box); lb.push([box, sid, [0, .15, 0]]); });
  g.add(others);
  return { g, pk, lb, cam: { dist: 6, min: 2.2, max: 11 }, next: pk[1] };
}
function buildAtoms() {
  const g = new THREE.Group(), pk = [], lb = []; const m = dAMP(); const c = new THREE.Vector3(1.2, 0, 0);
  const byEl = { C: new THREE.Group(), H: new THREE.Group(), O: new THREE.Group(), N: new THREE.Group(), P: new THREE.Group() };
  m.A.forEach(a => { const sp = new THREE.Mesh(new THREE.SphereGeometry(ATOM_R[a.el], 20, 16), mat(ATOM_COL[a.el], { rough: .3 })); sp.position.copy(a.p).sub(c); byEl[a.el].add(sp); });
  const bonds = new THREE.Group(); m.B.forEach(([a, b]) => bonds.add(capsuleBetween(m.A[a].p.clone().sub(c).toArray(), m.A[b].p.clone().sub(c).toArray(), .045, mat(0xb9c0d6))));
  g.add(bonds); P(bonds, 'covalent_bond', pk);
  Object.entries(byEl).forEach(([el, grp]) => { P(grp, 'atom_' + el, pk); g.add(grp); lb.push([grp.children[0], 'atom_' + el, [0, .2, 0]]); });
  return { g, pk, lb, cam: { dist: 8.5, min: 3, max: 14 }, next: null };
}

// ---------------- public: level viewer for topic pages ----------------
const LEVEL_BUILDERS = { nucleus: buildNucleus, chromosome: buildChromosome, dna: buildDNA, gene: buildGene, nucleotide: buildNucleotide, parts: buildParts, atoms: buildAtoms };
export async function createLevelViewer(host, spec, { DATA, L, settings }) {
  const stage = createStage(host, { camPos: [0, .3, 3], target: [0, 0, 0], minDistance: .8, maxDistance: 9 });
  let cur = null;
  function show(id) {
    if (cur) { stage.scene.remove(cur.g); }
    stage.pickables.length = 0; stage.clearLabels();
    const [kind, arg] = id.split(':');
    cur = kind === 'cell' ? buildCell(arg) : kind === 'tissue' ? buildTissue(arg) : kind === 'blood' ? (() => { const b = buildBloodCells(70); return { g: b.group, pk: b.pk, lb: b.lb, cam: { dist: 2.6, min: 1, max: 5 } }; })() : LEVEL_BUILDERS[kind]();
    stage.scene.add(cur.g); stage.pickables.push(...cur.pk);
    cur.lb.forEach(([o, pid, off]) => { const p = DATA.parts[pid]; if (p) stage.addLabel(o, L(p.n), null, off || [0, 0, 0], pid); });
    stage.controls.minDistance = cur.cam.min; stage.controls.maxDistance = cur.cam.max;
    stage.camera.position.set(0, cur.cam.dist * .15, cur.cam.dist); stage.controls.target.set(0, 0, 0); stage.setHome([0, cur.cam.dist * .15, cur.cam.dist], [0, 0, 0]);
  }
  stage.frame((dt, t) => { if (cur?.g.userData.anim) cur.g.userData.anim(dt, t); if (cur?.g.userData.flow) cur.g.userData.flow(dt, 1); cur && !cur.g.userData.flow && (cur.g.rotation.y += dt * .05); });
  show(spec);
  return { stage, show, dispose: () => stage.dispose() };
}

// ---------------- public: the full zoom journey ----------------
export async function createZoom(host, { organ, DATA, t, L, settings, onLevel, onPick }) {
  const stage = createStage(host, { camPos: [0, 1.05, 3.1], target: [0, .95, 0], minDistance: .2, maxDistance: 7 });
  const body = buildBody(stage, { sex: settings.sex });
  const bodyPick = stage.pickables.slice();
  const orgObj = (body.organs[organ] || body.organs.heart)[0];
  const sysId = DATA.parts[organ]?.s || 'circulatory';
  const [tissueKind, cellKind] = organMap(organ);
  const bb = new THREE.Box3().setFromObject(orgObj); const oc = bb.getCenter(new THREE.Vector3()); const os = Math.max(.04, bb.getSize(new THREE.Vector3()).length());

  const levels = [
    { id: 'body', title: L({ ar: 'جسم الإنسان', en: 'The human body' }), part: null },
    { id: 'system', title: L(DATA.sys[sysId]?.name), part: null },
    { id: 'organ', title: L(DATA.parts[organ]?.n), part: organ },
    { id: 'tissue', title: L(DATA.parts[TISSUE_PART[tissueKind]]?.n), part: TISSUE_PART[tissueKind], build: () => buildTissue(tissueKind) },
    { id: 'cell', title: L(DATA.parts[CELL_PART[cellKind]]?.n), part: CELL_PART[cellKind], build: () => buildCell(cellKind) },
    { id: 'nucleus', title: L(DATA.parts.nucleus?.n), part: 'nucleus', build: buildNucleus },
    { id: 'chromosome', title: L(DATA.parts.chromosome?.n), part: 'chromosome', build: buildChromosome },
    { id: 'dna', title: 'DNA', part: 'dna', build: buildDNA },
    { id: 'gene', title: L(DATA.parts.gene?.n), part: 'gene', build: buildGene },
    { id: 'nucleotide', title: L(DATA.parts.nucleotide?.n), part: 'nucleotide', build: buildNucleotide },
    { id: 'parts', title: L({ ar: 'سكر + فوسفات + قاعدة', en: 'Sugar + phosphate + base' }), part: null, build: buildParts },
    { id: 'atoms', title: 'C · H · O · N · P', part: null, build: buildAtoms },
  ];
  let li = 0, cur = null, busy = false;
  const flash = host.querySelector('#zFlash'), crumbs = host.querySelector('#zCrumbs'), lvName = host.querySelector('#zLevel');

  function bodyLevel(i, instant) {
    if (cur) { stage.scene.remove(cur.g); cur = null; }
    body.root.visible = true; stage.pickables.length = 0; stage.pickables.push(...bodyPick); stage.clearLabels();
    const ms = instant ? 0 : 1100;
    if (i === 0) {
      Object.keys(body.groups).forEach(s => body.setVisible(s, s !== 'muscular')); body.setSkinOpacity(.16); body.root.traverse(o => { if (o.userData.part) o.visible = true; });
      body.labelSpecs.forEach(ls => { const p = DATA.parts[ls.id]; if (p) stage.addLabel(ls.obj, L(p.n), DATA.sys[ls.sys]?.color, ls.off, ls.id); });
      setCam([0, 1.05, 3.1], [0, .95, 0], .9, 7, ms);
    } else if (i === 1) {
      Object.keys(body.groups).forEach(s => body.setVisible(s, s === sysId || s === 'integumentary')); body.setSkinOpacity(sysId === 'integumentary' ? .5 : .06); body.root.traverse(o => { if (o.userData.part) o.visible = true; });
      body.labelSpecs.filter(ls => ls.sys === sysId).forEach(ls => { const p = DATA.parts[ls.id]; if (p) stage.addLabel(ls.obj, L(p.n), DATA.sys[ls.sys]?.color, ls.off, ls.id); });
      setCam([oc.x, oc.y + .1, oc.z + 1.3], [oc.x, oc.y, oc.z], .35, 3.2, ms);
    } else {
      Object.keys(body.groups).forEach(s => body.setVisible(s, s === sysId)); body.setSkinOpacity(0);
      body.groups[sysId].traverse(o => { if (o.userData.part) o.visible = o.userData.part === organ || (orgObj.parent !== body.groups[sysId] && o === orgObj.parent); });
      if (sysId === 'reproductive') body.setSex(['testes', 'prostate', 'vas_deferens'].includes(organ) ? 'male' : 'female');
      stage.pickables.length = 0; stage.pickables.push(...(body.organs[organ] || []));
      stage.addLabel(orgObj, L(DATA.parts[organ]?.n), DATA.sys[sysId]?.color, [0, os * .3, 0], organ);
      setCam([oc.x, oc.y + os * .2, oc.z + os * 2.6], [oc.x, oc.y, oc.z], os * 1.2, os * 9, ms);
    }
  }
  function setCam(pos, target, min, max, ms) {
    stage.controls.minDistance = 0.001; stage.controls.maxDistance = 100;
    if (ms) stage.flyTo(pos, target, ms); else { stage.camera.position.set(...pos); stage.controls.target.set(...target); }
    stage.setHome(pos, target);
    setTimeout(() => { stage.controls.minDistance = min; stage.controls.maxDistance = max; }, ms + 30);
  }
  function micro(i) {
    if (cur) stage.scene.remove(cur.g);
    body.root.visible = false;
    cur = levels[i].build(); cur.g.scale.setScalar(.25); stage.scene.add(cur.g);
    stage.pickables.length = 0; stage.pickables.push(...cur.pk); stage.clearLabels();
    cur.lb.forEach(([o, pid, off]) => { const p = DATA.parts[pid]; if (p) stage.addLabel(o, L(p.n), null, off || [0, 0, 0], pid); });
    const d = cur.cam.dist; setCam([0, d * .15, d], [0, 0, 0], cur.cam.min, cur.cam.max, 0);
    // grow in
    const t0 = performance.now(); const grow = () => { const k = Math.min(1, (performance.now() - t0) / 700); cur && cur.g.scale.setScalar(.25 + .75 * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(grow); }; grow();
  }
  function go(i, dir = 1) {
    if (busy || i < 0 || i >= levels.length || i === li && cur) return;
    busy = true; flash.classList.add('on');
    if (cur && cur.next && dir > 0) { const p = cur.next.getWorldPosition(new THREE.Vector3()); stage.flyTo(p.clone().add(new THREE.Vector3(0, 0, .3)).toArray(), p.toArray(), 380); }
    setTimeout(() => {
      li = i; (i <= 2 ? bodyLevel(i, dir > 0 && i > 0 ? false : true) : micro(i));
      if (i <= 2 && dir > 0 && i > 0) { /* fly within body */ }
      flash.classList.remove('on'); busy = false; drawCrumbs(); onLevel && onLevel(levels[i]);
    }, 360);
  }
  function drawCrumbs() {
    crumbs.innerHTML = levels.map((l, i) => `${i ? '<span class="sep">›</span>' : ''}<button class="crumb ${i === li ? 'cur' : ''}" data-i="${i}">${t('level_' + l.id)}</button>`).join('');
    crumbs.querySelectorAll('[data-i]').forEach(b => b.onclick = () => go(+b.dataset.i, +b.dataset.i > li ? 1 : -1));
    lvName.textContent = levels[li].title || '';
    const cc = crumbs.querySelector('.cur'); cc && cc.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  // continuous zoom → next/prev level
  let acc = 0; const el = stage.renderer.domElement;
  const dist = () => stage.camera.position.distanceTo(stage.controls.target);
  el.addEventListener('wheel', (e) => {
    const d = dist();
    if (e.deltaY < 0 && d <= stage.controls.minDistance * 1.04) { acc += -e.deltaY; if (acc > 220) { acc = 0; go(li + 1, 1); } }
    else if (e.deltaY > 0 && d >= stage.controls.maxDistance * .96) { acc += e.deltaY; if (acc > 260) { acc = 0; go(li - 1, -1); } }
    else acc = 0;
  }, { passive: true });
  let pinch = null;
  el.addEventListener('touchstart', e => { if (e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (e.touches.length !== 2 || pinch == null) return;
    const p = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); const d = dist();
    if (p - pinch > 70 && d <= stage.controls.minDistance * 1.05) { pinch = p; go(li + 1, 1); }
    else if (pinch - p > 70 && d >= stage.controls.maxDistance * .95) { pinch = p; go(li - 1, -1); }
  }, { passive: true });
  el.addEventListener('touchend', () => { pinch = null; }, { passive: true });

  stage.onPick = (pid) => { if (pid) onPick && onPick(pid); };
  stage.setLabels(settings.labels);
  host.querySelector('#zBack').onclick = () => go(li - 1, -1);
  host.querySelector('[data-v="reset"]').onclick = () => stage.reset();
  const lb = host.querySelector('[data-v="labels"]'); lb.onclick = () => { settings.labels = !settings.labels; localStorage.setItem('zi.settings', JSON.stringify(settings)); stage.setLabels(settings.labels); lb.classList.toggle('on', settings.labels); };
  host.querySelector('[data-v="in"]').onclick = () => go(li + 1, 1);
  host.querySelector('[data-v="out"]').onclick = () => go(li - 1, -1);
  stage.frame((dt, tm) => { if (cur?.g.userData.anim) cur.g.userData.anim(dt, tm); if (cur?.g.userData.flow) cur.g.userData.flow(dt, 1); });

  // start: body level then glide toward the chosen organ's system
  bodyLevel(0, true); drawCrumbs(); onLevel && onLevel(levels[0]);
  return {
    dispose: () => stage.dispose(),
    refresh: () => { onLevel && onLevel(levels[li]); drawCrumbs(); },
  };
}
