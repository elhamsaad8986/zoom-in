// Procedural, schematic human body with all 11 systems + flowing blood.
// Units ≈ metres, feet at y=0, facing +z. The person's right side is -x.
import { THREE, mat, ellipsoid, tube, capsuleBetween, part, dotTexture } from './stage.js';

export const SYS_COLORS = {
  skeletal: 0xe9dcc0, muscular: 0xd9575c, nervous: 0xf5b82e, circulatory: 0xe53950, respiratory: 0x6fb3ea,
  digestive: 0xf08a3c, urinary: 0xe8c13a, endocrine: 0xa66cff, lymphatic: 0x3dbf7a, integumentary: 0xf2b394, reproductive: 0xec6fa8,
};
export const SYSTEM_IDS = Object.keys(SYS_COLORS);
const ART = 0xe8304a, VEIN = 0x3f6fe0;

export function buildBody(stage, opts = {}) {
  const root = new THREE.Group(); root.name = 'body';
  const G = {}; SYSTEM_IDS.forEach(id => { G[id] = new THREE.Group(); G[id].name = id; root.add(G[id]); });
  const organs = {}; const labelSpecs = [];
  const add = (sys, obj, id, label) => { if (id !== 'skin') obj.traverse(c => { if (c.isMesh) c.material = c.material.clone(); }); part(obj, id); G[sys].add(obj); stage.pickables.push(obj); (organs[id] ||= []).push(obj); if (label) labelSpecs.push({ obj, id, sys, off: label === true ? [0, 0, 0] : label }); return obj; };

  // ---------- integumentary: skin shell ----------
  const skinMat = new THREE.MeshPhysicalMaterial({ color: SYS_COLORS.integumentary, roughness: 0.45, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, clearcoat: 0.3 });
  const skin = new THREE.Group();
  const torsoProfile = [[0.001, .80], [.10, .81], [.165, .86], [.15, .95], [.13, 1.04], [.14, 1.14], [.165, 1.26], [.185, 1.36], [.15, 1.43], [.06, 1.47], [.05, 1.5]].map(([r, y]) => new THREE.Vector2(r, y));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 40), skinMat); torso.scale.z = 0.62; skin.add(torso);
  const head = new THREE.Mesh(ellipsoid(1, .088, .112, .102, 32), skinMat); head.position.set(0, 1.635, 0.005); skin.add(head);
  skin.add(capsuleBetween([0, 1.46, 0], [0, 1.56, 0.005], .048, skinMat));
  for (const sx of [-1, 1]) {
    skin.add(capsuleBetween([sx * .19, 1.39, 0], [sx * .245, 1.12, 0], .046, skinMat));
    skin.add(capsuleBetween([sx * .245, 1.12, 0], [sx * .275, .87, .02], .037, skinMat));
    const hand = new THREE.Mesh(ellipsoid(1, .022, .055, .04), skinMat); hand.position.set(sx * .285, .80, .025); skin.add(hand);
    skin.add(capsuleBetween([sx * .09, .86, 0], [sx * .1, .48, 0.005], .068, skinMat));
    skin.add(capsuleBetween([sx * .1, .48, 0.005], [sx * .1, .09, -0.005], .048, skinMat));
    const foot = new THREE.Mesh(ellipsoid(1, .04, .025, .1), skinMat); foot.position.set(sx * .1, .03, .04); skin.add(foot);
  }
  add('integumentary', skin, 'skin', [0, .16, .1]);
  // keep the skin out of picking unless clicked directly at the very edge: lower priority
  stage.pickables.splice(stage.pickables.indexOf(skin), 1); stage.pickables.push(skin);

  // ---------- skeletal ----------
  const bone = mat(SYS_COLORS.skeletal, { rough: .7 });
  const skull = new THREE.Group();
  const cran = new THREE.Mesh(ellipsoid(1, .074, .085, .088, 28), bone); cran.position.set(0, 1.66, 0); skull.add(cran);
  const jaw = new THREE.Mesh(ellipsoid(1, .05, .03, .05), bone); jaw.position.set(0, 1.565, .03); skull.add(jaw);
  add('skeletal', skull, 'skull', [0, .1, 0]);
  const spine = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const y = .9 + i * .027, z = -.055 + .012 * Math.sin((i / 24) * Math.PI * 2);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .02, 10), bone); v.position.set(0, y, z); spine.add(v);
  }
  add('skeletal', spine, 'vertebral_column');
  const ribs = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const y = 1.37 - i * .026, r = .1 + Math.sin((i + 2) / 13 * Math.PI) * .045;
    const g = new THREE.TorusGeometry(r, .0055, 6, 30, Math.PI * (i < 7 ? 1.72 : 1.45));
    const rib = new THREE.Mesh(g, bone); rib.rotation.x = Math.PI / 2; rib.rotation.z = Math.PI / 2 + Math.PI * (i < 7 ? 0.14 : 0.275); rib.scale.set(1, .68, 1); rib.position.set(0, y, -.01); ribs.add(rib);
  }
  const sternum = new THREE.Mesh(new THREE.BoxGeometry(.025, .15, .012), bone); sternum.position.set(0, 1.28, .075); ribs.add(sternum);
  add('skeletal', ribs, 'rib_cage', [0, 0, .1]);
  for (const sx of [-1, 1]) {
    const cl = capsuleBetween([sx * .02, 1.425, .055], [sx * .17, 1.43, .0], .007, bone); add('skeletal', cl, 'clavicle');
  }
  const pelvis = new THREE.Mesh(new THREE.TorusGeometry(.085, .018, 8, 26), bone); pelvis.position.set(0, .9, 0); pelvis.rotation.x = Math.PI / 2.4; pelvis.scale.set(1.25, 1, .8);
  add('skeletal', pelvis, 'pelvis', [0, 0, .08]);
  for (const sx of [-1, 1]) {
    add('skeletal', capsuleBetween([sx * .19, 1.38, 0], [sx * .245, 1.13, 0], .012, bone), 'humerus', sx > 0 ? [0, 0, 0] : null);
    add('skeletal', capsuleBetween([sx * .247, 1.11, 0], [sx * .275, .875, .02], .009, bone), 'radius_ulna');
    add('skeletal', capsuleBetween([sx * .09, .85, 0], [sx * .1, .5, 0.005], .016, bone), 'femur', sx > 0 ? [0, 0, 0] : null);
    const knee = new THREE.Mesh(ellipsoid(1, .02, .02, .012), bone); knee.position.set(sx * .1, .48, .045); add('skeletal', knee, 'patella');
    add('skeletal', capsuleBetween([sx * .1, .46, 0.005], [sx * .1, .09, -0.005], .012, bone), 'tibia_fibula');
    const fb = new THREE.Mesh(ellipsoid(1, .028, .014, .08), bone); fb.position.set(sx * .1, .025, .04); add('skeletal', fb, 'foot_bones');
    const hb = new THREE.Mesh(ellipsoid(1, .014, .045, .03), bone); hb.position.set(sx * .285, .8, .025); add('skeletal', hb, 'hand_bones');
  }
  const scap = new THREE.Group();
  for (const sx of [-1, 1]) { const s = new THREE.Mesh(ellipsoid(1, .05, .065, .01), bone); s.position.set(sx * .1, 1.33, -.085); s.rotation.y = sx * .3; scap.add(s); }
  add('skeletal', scap, 'scapula');

  // ---------- muscular ----------
  const mus = mat(SYS_COLORS.muscular, { opacity: .72, rough: .5 });
  const M = (geo, pos, id, rot, label) => { const m = new THREE.Mesh(geo, mus); m.position.set(...pos); if (rot) m.rotation.set(...rot); return add('muscular', m, id, label); };
  for (const sx of [-1, 1]) {
    M(ellipsoid(1, .075, .055, .025), [sx * .075, 1.32, .085], 'pectoralis', [0, 0, sx * .2], sx > 0 ? true : null);
    M(ellipsoid(1, .05, .055, .05), [sx * .195, 1.38, 0], 'deltoid');
    add('muscular', capsuleBetween([sx * .205, 1.33, .028], [sx * .24, 1.16, .03], .022, mus), 'biceps', sx < 0 ? true : null);
    add('muscular', capsuleBetween([sx * .2, 1.33, -.03], [sx * .238, 1.15, -.028], .022, mus), 'triceps');
    add('muscular', capsuleBetween([sx * .25, 1.1, .015], [sx * .272, .9, .025], .022, mus), 'forearm_muscles');
    add('muscular', capsuleBetween([sx * .095, .82, .04], [sx * .1, .53, .04], .045, mus), 'quadriceps', sx > 0 ? true : null);
    add('muscular', capsuleBetween([sx * .095, .82, -.035], [sx * .1, .54, -.035], .04, mus), 'hamstrings');
    add('muscular', capsuleBetween([sx * .1, .42, -.03], [sx * .1, .2, -.025], .033, mus), 'gastrocnemius');
    M(ellipsoid(1, .07, .07, .045), [sx * .07, .84, -.075], 'gluteus');
  }
  M(ellipsoid(1, .065, .14, .02), [0, 1.04, .085], 'rectus_abdominis', null, true);
  M(ellipsoid(1, .14, .1, .022), [0, 1.4, -.085], 'trapezius', [-.2, 0, 0]);

  // ---------- nervous ----------
  const brainMat = mat(0xf2a3b5, { rough: .6 });
  const brain = new THREE.Group();
  const cer = new THREE.Mesh(ellipsoid(1, .066, .058, .08, 32), brainMat); cer.position.set(0, 1.675, 0); brain.add(cer);
  const fissure = new THREE.Mesh(new THREE.BoxGeometry(.003, .05, .15), mat(0xd27b92)); fissure.position.set(0, 1.71, 0); brain.add(fissure);
  const cbl = new THREE.Mesh(ellipsoid(1, .04, .025, .03), brainMat); cbl.position.set(0, 1.615, -.05); brain.add(cbl);
  add('nervous', brain, 'brain', [0, .08, 0]);
  const stem = capsuleBetween([0, 1.62, -.02], [0, 1.56, -.035], .011, mat(SYS_COLORS.nervous)); add('nervous', stem, 'brainstem');
  const ner = mat(SYS_COLORS.nervous, { ei: .3, emissive: 0x6a4a00 });
  add('nervous', tube([[0, 1.56, -.04], [0, 1.4, -.06], [0, 1.2, -.065], [0, 1.0, -.05], [0, .93, -.04]], .007, 0, { material: ner }), 'spinal_cord', [0, 0, -.02]);
  const nerves = new THREE.Group();
  for (const sx of [-1, 1]) {
    nerves.add(tube([[0, 1.42, -.05], [sx * .1, 1.4, -.02], [sx * .2, 1.36, 0], [sx * .24, 1.15, .01], [sx * .27, .9, .025], [sx * .285, .78, .03]], .0035, 0, { material: ner }));
    nerves.add(tube([[0, .95, -.05], [sx * .06, .86, -.05], [sx * .095, .7, -.04], [sx * .1, .48, -.02], [sx * .1, .2, -.02], [sx * .1, .04, .03]], .004, 0, { material: ner }));
    for (let i = 0; i < 5; i++) { const y = 1.32 - i * .045; nerves.add(tube([[0, y, -.06], [sx * .12, y - .01, -.02], [sx * .14, y - .02, .05]], .0018, 0, { material: ner })); }
  }
  add('nervous', nerves, 'nerves');
  for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.012, 16, 12), mat(0xffffff)); eye.position.set(sx * .03, 1.645, .082); add('nervous', eye, 'eye', sx > 0 ? [0, .015, 0] : null); }

  // ---------- respiratory ----------
  const lungMat = mat(SYS_COLORS.respiratory, { opacity: .85, rough: .7 });
  const lungs = new THREE.Group();
  const lr = new THREE.Mesh(ellipsoid(1, .075, .125, .07, 28), lungMat); lr.position.set(-.085, 1.265, 0); lungs.add(lr);
  const ll = new THREE.Mesh(ellipsoid(1, .066, .12, .068, 28), lungMat); ll.position.set(.09, 1.26, -.005); lungs.add(ll);
  add('respiratory', lungs, 'lungs', [0, .06, .06]);
  const airMat = mat(0x9fd0f5, { rough: .4 });
  add('respiratory', capsuleBetween([0, 1.51, .03], [0, 1.47, .03], .014, mat(0x7fb8e8)), 'larynx');
  add('respiratory', tube([[0, 1.47, .03], [0, 1.4, .025], [0, 1.35, .02]], .009, 0, { material: airMat }), 'trachea', [0, .05, 0]);
  const bron = new THREE.Group();
  for (const sx of [-1, 1]) { bron.add(tube([[0, 1.35, .02], [sx * .04, 1.32, .015], [sx * .07, 1.29, .01]], .006, 0, { material: airMat })); bron.add(tube([[sx * .05, 1.31, .015], [sx * .08, 1.24, .02], [sx * .085, 1.2, .02]], .004, 0, { material: airMat })); }
  add('respiratory', bron, 'bronchi');
  const dia = new THREE.Mesh(new THREE.SphereGeometry(.16, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2.6), mat(0xd96a78, { opacity: .55, side: THREE.DoubleSide, depthWrite: false }));
  dia.scale.set(1, .35, .65); dia.position.set(0, 1.12, 0); add('respiratory', dia, 'diaphragm');
  const nose = new THREE.Mesh(ellipsoid(1, .012, .02, .02), airMat); nose.position.set(0, 1.62, .085); add('respiratory', nose, 'nasal_cavity');

  // ---------- digestive ----------
  const dig = (c) => mat(c ?? SYS_COLORS.digestive, { rough: .5 });
  add('digestive', tube([[0, 1.55, .04], [0, 1.5, -.01], [0.005, 1.35, -.02], [.015, 1.2, -.01], [.03, 1.15, .01]], .007, 0, { material: dig(0xf3a56a) }), 'esophagus');
  add('digestive', tube([[.03, 1.155, .015], [.075, 1.15, .03], [.095, 1.1, .045], [.075, 1.05, .055], [.03, 1.045, .055], [-.005, 1.055, .05]], .03, 0, { material: dig(), seg: 40, radial: 14 }), 'stomach', [0, 0, .04]);
  const liver = new THREE.Mesh(ellipsoid(1, .11, .058, .075, 28), dig(0x9a3b2d)); liver.position.set(-.055, 1.15, .02); liver.rotation.z = -.22; add('digestive', liver, 'liver', [-.04, .02, .05]);
  const gb = new THREE.Mesh(ellipsoid(1, .012, .022, .012), dig(0x5c9a3a)); gb.position.set(-.06, 1.1, .075); add('digestive', gb, 'gallbladder');
  add('digestive', tube([[-.03, 1.075, .0], [.02, 1.08, -.005], [.07, 1.09, -.015], [.1, 1.1, -.02]], .012, 0, { material: dig(0xf7c87c) }), 'pancreas', [0.03, 0, 0]);
  // small intestine: winding coil
  const sip = []; for (let i = 0; i < 70; i++) { const a = i * .9, rr = .025 + .055 * ((i % 14) / 14); sip.push([Math.cos(a) * rr * 1.25, .975 + Math.sin(i * .21) * .045 - i * .0006, .04 + Math.sin(a) * rr * .5]); }
  add('digestive', tube(sip, .0115, 0, { material: dig(0xf6a8a0), seg: 420, radial: 8 }), 'small_intestine', [0, -.02, .06]);
  add('digestive', tube([[-.095, .9, .03], [-.105, .97, .035], [-.1, 1.06, .035], [-.04, 1.075, .05], [.04, 1.075, .05], [.1, 1.06, .035], [.105, .97, .03], [.09, .9, .03], [.04, .875, .02], [.005, .87, -.02], [0, .84, -.03]], .018, 0, { material: dig(0xd9876a), seg: 120, radial: 12 }), 'large_intestine', [.1, .02, .04]);
  const mouth = new THREE.Mesh(ellipsoid(1, .025, .009, .02), dig(0xe86a7a)); mouth.position.set(0, 1.58, .07); add('digestive', mouth, 'mouth');

  // ---------- urinary ----------
  const uri = mat(SYS_COLORS.urinary, { rough: .45 });
  const kid = new THREE.Group();
  for (const sx of [-1, 1]) { const k = new THREE.Mesh(ellipsoid(1, .028, .05, .024), mat(0xb5523d)); k.position.set(sx * .068, sx < 0 ? 1.035 : 1.05, -.05); k.rotation.z = sx * .15; kid.add(k); }
  add('urinary', kid, 'kidneys', [0.07, 0, 0]);
  const ure = new THREE.Group();
  for (const sx of [-1, 1]) ure.add(tube([[sx * .06, 1.03, -.04], [sx * .055, .95, -.02], [sx * .03, .88, .02], [sx * .01, .865, .035]], .003, 0, { material: uri }));
  add('urinary', ure, 'ureters');
  const bl = new THREE.Mesh(ellipsoid(1, .032, .028, .03), uri); bl.position.set(0, .86, .045); add('urinary', bl, 'bladder', [0, -.02, .03]);
  add('urinary', tube([[0, .835, .05], [0, .8, .06], [0, .78, .07]], .003, 0, { material: uri }), 'urethra');

  // ---------- endocrine ----------
  const endo = mat(SYS_COLORS.endocrine, { ei: .4, emissive: 0x3a1a77 });
  const E = (geo, pos, id, label) => { const m = new THREE.Mesh(geo, endo); m.position.set(...pos); return add('endocrine', m, id, label); };
  E(new THREE.SphereGeometry(.009, 12, 10), [0, 1.625, .02], 'pituitary', [0, -.01, .04]);
  E(new THREE.SphereGeometry(.006, 10, 8), [0, 1.66, -.02], 'pineal');
  const thy = new THREE.Group(); for (const sx of [-1, 1]) { const l = new THREE.Mesh(ellipsoid(1, .01, .02, .008), endo); l.position.set(sx * .015, 1.475, .042); thy.add(l); }
  const ist = new THREE.Mesh(new THREE.BoxGeometry(.02, .008, .006), endo); ist.position.set(0, 1.47, .046); thy.add(ist);
  add('endocrine', thy, 'thyroid', [0, 0, .03]);
  const adr = new THREE.Group(); for (const sx of [-1, 1]) { const a = new THREE.Mesh(new THREE.ConeGeometry(.016, .022, 10), endo); a.position.set(sx * .068, sx < 0 ? 1.095 : 1.11, -.05); adr.add(a); }
  add('endocrine', adr, 'adrenal', [.08, 0, 0]);
  const islets = new THREE.Group(); for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.005, 8, 6), endo); d.position.set(-.02 + i * .022, 1.08 + i * .004, .006); islets.add(d); }
  add('endocrine', islets, 'pancreatic_islets');

  // ---------- lymphatic & immune ----------
  const lym = mat(SYS_COLORS.lymphatic, { ei: .25, emissive: 0x0f4f2a });
  const nodes = new THREE.Group();
  const np = [[.04, 1.5, .03], [-.04, 1.5, .03], [.05, 1.46, .0], [-.05, 1.46, .0], [.15, 1.32, 0], [-.15, 1.32, 0], [.07, .86, .06], [-.07, .86, .06], [.03, 1.0, -.01], [-.03, .98, -.01], [.0, 1.02, .0]];
  np.forEach(p => { const n = new THREE.Mesh(new THREE.SphereGeometry(.009, 10, 8), lym); n.position.set(...p); nodes.add(n); });
  add('lymphatic', nodes, 'lymph_nodes', [.15, .02, 0]);
  const lv = new THREE.Group();
  for (const sx of [-1, 1]) {
    lv.add(tube([[sx * .1, .05, .03], [sx * .1, .45, .03], [sx * .08, .8, .05], [sx * .06, .88, .05], [0, 1.0, -.03]], .0022, 0, { material: lym }));
    lv.add(tube([[sx * .28, .82, .03], [sx * .25, 1.1, .02], [sx * .15, 1.32, 0], [sx * .05, 1.42, 0]], .0022, 0, { material: lym }));
  }
  lv.add(tube([[0, 1.0, -.03], [.005, 1.2, -.04], [.02, 1.38, -.02], [.05, 1.42, 0]], .003, 0, { material: lym }));
  add('lymphatic', lv, 'lymphatic_vessels');
  const spleen = new THREE.Mesh(ellipsoid(1, .025, .045, .02), mat(0x7a3d6a)); spleen.position.set(.115, 1.11, -.04); spleen.rotation.z = .4; add('lymphatic', spleen, 'spleen', [.04, 0, 0]);
  const thymus = new THREE.Mesh(ellipsoid(1, .025, .03, .012), lym); thymus.position.set(0, 1.36, .07); add('lymphatic', thymus, 'thymus', [0, .02, .03]);
  const tons = new THREE.Group(); for (const sx of [-1, 1]) { const t = new THREE.Mesh(new THREE.SphereGeometry(.006, 8, 6), lym); t.position.set(sx * .015, 1.56, .045); tons.add(t); }
  add('lymphatic', tons, 'tonsils');
  const marrow = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .26, 8), lym); marrow.position.set(.095, .68, 0); marrow.rotation.z = -0.03; add('lymphatic', marrow, 'bone_marrow');

  // ---------- reproductive (schematic) ----------
  const rep = mat(SYS_COLORS.reproductive, { rough: .5 });
  const fem = new THREE.Group(), mal = new THREE.Group();
  const ut = new THREE.Mesh(ellipsoid(1, .03, .036, .024), rep); ut.position.set(0, .895, .0); ut.scale.y = 1; fem.add(part(ut, 'uterus'));
  for (const sx of [-1, 1]) {
    const ov = new THREE.Mesh(ellipsoid(1, .012, .009, .009), mat(0xf7a6c8)); ov.position.set(sx * .058, .9, -.005); fem.add(part(ov, 'ovaries'));
    fem.add(part(tube([[sx * .02, .915, 0], [sx * .045, .925, 0], [sx * .062, .915, -.003]], .003, 0, { material: rep }), 'fallopian_tubes'));
    const ts = new THREE.Mesh(ellipsoid(1, .013, .018, .013), rep); ts.position.set(sx * .022, .77, .055); mal.add(part(ts, 'testes'));
    mal.add(part(tube([[sx * .022, .79, .055], [sx * .03, .84, .04], [sx * .015, .87, .0], [0, .855, -.0]], .0025, 0, { material: rep }), 'vas_deferens'));
  }
  const pr = new THREE.Mesh(new THREE.SphereGeometry(.012, 12, 10), rep); pr.position.set(0, .835, .03); mal.add(part(pr, 'prostate'));
  G.reproductive.add(fem, mal);
  [fem, mal].forEach(g => g.children.forEach(c => { stage.pickables.push(c); (organs[c.userData.part] ||= []).push(c); }));
  labelSpecs.push({ obj: ut, id: 'uterus', sys: 'reproductive', off: [0, .02, .03] }, { obj: fem.children[1], id: 'ovaries', sys: 'reproductive', off: [0, 0, 0] });
  labelSpecs.push({ obj: mal.children[0], id: 'testes', sys: 'reproductive', off: [0, -.01, .02] }, { obj: pr, id: 'prostate', sys: 'reproductive', off: [0, 0, .02] });
  function setSex(s) { fem.visible = s === 'female'; mal.visible = s === 'male'; }
  setSex(opts.sex || 'female');

  // ---------- circulatory: heart + vessels + flowing blood ----------
  const heart = new THREE.Group();
  const hm = mat(0xc8233c, { rough: .45 });
  const hb = new THREE.Mesh(ellipsoid(1, .045, .055, .04, 28), hm); hb.rotation.z = .55; heart.add(hb);
  const ha = new THREE.Mesh(ellipsoid(1, .03, .025, .03), mat(0xe0566a)); ha.position.set(-.02, .03, 0); heart.add(ha);
  const ha2 = new THREE.Mesh(ellipsoid(1, .028, .024, .028), mat(0xe0566a)); ha2.position.set(.022, .035, -.01); heart.add(ha2);
  heart.position.set(.022, 1.245, .045);
  add('circulatory', heart, 'heart', [0, .03, .04]);
  const vessels = []; // {mesh, curve, color, dir}
  const V = (pts, r, color, id, label) => { const m = tube(pts, r, color, { rough: .35, seg: 60 }); add('circulatory', m, id, label); vessels.push({ mesh: m, curve: m.userData.curve, color }); return m; };
  // arteries (from heart outward)
  V([[.02, 1.27, .05], [.025, 1.33, .04], [.0, 1.37, .0], [.03, 1.34, -.04], [.03, 1.2, -.045], [.02, 1.02, -.04], [0, .93, -.02]], .009, ART, 'aorta', [0, .02, 0]);
  for (const sx of [-1, 1]) {
    V([[0, .93, -.02], [sx * .06, .88, 0], [sx * .09, .8, .02], [sx * .1, .5, .02], [sx * .1, .2, .0], [sx * .1, .05, .05]], .0055, ART, 'arteries');
    V([[sx * .01, 1.36, .0], [sx * .025, 1.45, .02], [sx * .03, 1.55, .02], [sx * .03, 1.66, .0]], .0045, ART, 'arteries');
    V([[sx * .015, 1.36, 0], [sx * .1, 1.4, 0], [sx * .2, 1.35, .01], [sx * .245, 1.12, .02], [sx * .275, .87, .035], [sx * .285, .8, .04]], .004, ART, 'arteries');
    V([[.02, 1.0, -.04], [sx * .066, 1.04, -.04]], .003, ART, 'arteries');
  }
  // veins (toward heart)
  V([[-.02, 1.66, .02], [-.02, 1.5, .03], [-.015, 1.38, .02], [-.01, 1.3, .04]], .008, VEIN, 'vena_cava');
  V([[0, .9, .02], [-.025, 1.0, -.02], [-.03, 1.12, -.03], [-.02, 1.22, .03]], .0085, VEIN, 'vena_cava', [-.02, 0, 0]);
  for (const sx of [-1, 1]) {
    V([[sx * .11, .05, .02], [sx * .11, .2, -.01], [sx * .11, .5, .0], [sx * .1, .8, .0], [sx * .05, .88, .02], [0, .9, .02]], .005, VEIN, 'veins');
    V([[sx * .29, .8, .015], [sx * .28, .87, .015], [sx * .25, 1.12, -.01], [sx * .2, 1.36, -.01], [sx * .1, 1.41, .01], [-.015, 1.38, .02]], .0038, VEIN, 'veins');
    V([[sx * .04, 1.65, .02], [sx * .04, 1.5, .03], [-.015, 1.4, .02]], .004, VEIN, 'veins');
  }
  // pulmonary circuit
  for (const sx of [-1, 1]) {
    V([[.01, 1.27, .06], [.015, 1.31, .05], [sx * .04, 1.3, .03], [sx * .08, 1.28, .01]], .0045, VEIN, 'pulmonary_artery');
    V([[sx * .08, 1.24, .0], [sx * .04, 1.25, .01], [.03, 1.265, .02]], .0045, ART, 'pulmonary_veins');
  }
  // capillary beds (tiny loops) in limbs/organs, shown as faint purple mesh
  const capMat = mat(0x9d5bd0, { opacity: .55 });
  const caps = new THREE.Group();
  [[.285, .78, .04], [-.285, .78, .04], [.1, .05, .06], [-.1, .05, .06], [0, 1.68, .0], [.085, 1.22, .0], [-.085, 1.22, 0]].forEach(p => {
    for (let i = 0; i < 4; i++) caps.add(tube([[p[0] - .01, p[1] + i * .006, p[2]], [p[0], p[1] + .008 + i * .006, p[2] + .006], [p[0] + .01, p[1] + i * .006, p[2]]], .0012, 0, { material: capMat, seg: 10, radial: 4 }));
  });
  add('circulatory', caps, 'capillaries');

  // flowing particles
  const flow = { speed: opts.flowSpeed ?? 1, paused: false };
  const tex = dotTexture('#ffffff');
  const flows = vessels.map(v => {
    const len = v.curve.getLength(), n = Math.max(4, Math.round(len * 90));
    const g = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size: .014, map: tex, color: v.color === ART ? 0xff5a6e : 0x6f9bff, transparent: true, depthWrite: false, sizeAttenuation: true });
    const pts = new THREE.Points(g, m); pts.renderOrder = 3; v.mesh.parent.add(pts);
    const offs = Array.from({ length: n }, (_, i) => i / n);
    return { pts, pos, offs, curve: v.curve, len, mesh: v.mesh };
  });
  let beat = 0;
  stage.frame((dt, t) => {
    // heartbeat (≈ 72 bpm)
    const ph = (t * 1.2) % 1; const pulse = ph < .12 ? Math.sin(ph / .12 * Math.PI) : ph < .3 ? .5 * Math.sin((ph - .12) / .18 * Math.PI) : 0;
    heart.scale.setScalar(1 + pulse * .07);
    if (flow.paused) return;
    beat += dt * flow.speed * (0.6 + pulse * .8);
    for (const f of flows) {
      f.pts.visible = f.mesh.visible;
      const k = .09 / f.len;
      for (let i = 0; i < f.offs.length; i++) {
        const u = (f.offs[i] + beat * k) % 1; const p = f.curve.getPointAt(u);
        f.pos[i * 3] = p.x; f.pos[i * 3 + 1] = p.y; f.pos[i * 3 + 2] = p.z;
      }
      f.pts.geometry.attributes.position.needsUpdate = true;
    }
  });

  // selection highlight
  let lastSel = [];
  function highlight(id) {
    lastSel.forEach(([m, e]) => { m.emissive && m.emissive.setHex(e); });
    lastSel = [];
    (organs[id] || []).forEach(o => o.traverse(c => { if (c.isMesh && c.material.emissive) { lastSel.push([c.material, c.material.emissive.getHex()]); } }));
    lastSel.forEach(([m]) => m.emissive.setHex(0x664400));
    setTimeout(() => { lastSel.forEach(([m, e]) => m.emissive.setHex(e)); lastSel = []; }, 1600);
  }

  stage.scene.add(root);
  return {
    root, groups: G, organs, labelSpecs, flow, heart,
    setVisible(sys, on) { G[sys].visible = on; },
    setSex, highlight,
    setSkinOpacity(o) { skinMat.opacity = o; },
  };
}
