// Shared Three.js stage: renderer, camera, orbit controls, picking, HTML labels.
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
export { THREE };

export function createStage(host, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, opts.maxDpr || 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov || 38, 1, 0.005, 200);
  camera.position.set(...(opts.camPos || [0, 1, 4]));
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = !!opts.pan;
  controls.rotateSpeed = 0.8;
  controls.zoomSpeed = 0.9;
  controls.target.set(...(opts.target || [0, 0, 0]));
  if (opts.minDistance) controls.minDistance = opts.minDistance;
  if (opts.maxDistance) controls.maxDistance = opts.maxDistance;
  controls.update();

  // lights
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c6e0, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(2, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd6ef, 0.9); rim.position.set(-3, 2, -3); scene.add(rim);

  const labelsLayer = document.createElement('div');
  labelsLayer.className = 'labels-layer';
  host.appendChild(labelsLayer);
  const labels = []; // {el, obj, offset}
  let labelsOn = true;

  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  const pickables = [];
  let onPick = null, onFrame = [];
  let down = null;

  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  el.addEventListener('pointerup', e => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (moved < 7 && performance.now() - down.t < 600) pickAt(e.clientX, e.clientY);
    down = null;
  });
  function pickAt(x, y) {
    const r = el.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const vis = pickables.filter(o => isVisible(o));
    const hit = ray.intersectObjects(vis, true)[0];
    if (!hit) return onPick && onPick(null);
    let o = hit.object; while (o && !o.userData.part) o = o.parent;
    onPick && onPick(o ? o.userData.part : null, o, hit);
  }
  function isVisible(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }

  function addLabel(obj, text, color, offset = [0, 0, 0], partId) {
    const d = document.createElement('div');
    d.className = 'lbl'; d.textContent = text;
    if (color) d.style.setProperty('--c', color);
    d.addEventListener('click', ev => { ev.stopPropagation(); onPick && onPick(partId || obj.userData.part, obj); });
    labelsLayer.appendChild(d);
    const L = { el: d, obj, offset: new THREE.Vector3(...offset) };
    labels.push(L); return L;
  }
  function clearLabels() { labels.forEach(l => l.el.remove()); labels.length = 0; }
  const tmp = new THREE.Vector3();
  function updateLabels() {
    const w = host.clientWidth, h = host.clientHeight;
    labelsLayer.style.display = labelsOn ? '' : 'none';
    if (!labelsOn) return;
    // project, then place greedily (nearest first) and hide labels that would overlap a placed one
    const cand = [];
    for (const L of labels) {
      if (!isVisible(L.obj)) { L.el.style.display = 'none'; continue; }
      L.obj.getWorldPosition(tmp); tmp.add(L.offset); tmp.project(camera);
      if (tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1) { L.el.style.display = 'none'; continue; }
      if (!L.w) { L.el.style.display = ''; L.w = L.el.offsetWidth || 60; L.h = L.el.offsetHeight || 18; }
      cand.push({ L, x: (tmp.x + 1) / 2 * w, y: (1 - tmp.y) / 2 * h, z: tmp.z });
    }
    cand.sort((a, b) => a.z - b.z);
    const placed = [];
    for (const c of cand) {
      // label box: centred on x, bottom at y - 20% of its height (matches translate(-50%,-120%))
      const bx = c.x - c.L.w / 2, by = c.y - c.L.h * 1.2, pad = 2;
      const hit = placed.some(p => bx < p.x + p.w + pad && bx + c.L.w + pad > p.x && by < p.y + p.h + pad && by + c.L.h + pad > p.y);
      if (hit) { c.L.el.style.display = 'none'; continue; }
      placed.push({ x: bx, y: by, w: c.L.w, h: c.L.h });
      c.L.el.style.display = '';
      c.L.el.style.left = c.x + 'px';
      c.L.el.style.top = c.y + 'px';
    }
  }

  function resize() {
    const w = host.clientWidth || 300, h = host.clientHeight || 300;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  // camera tween
  let tween = null;
  function flyTo(pos, target, ms = 900) {
    tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), start: performance.now(), ms };
  }
  const home = { pos: camera.position.clone(), target: controls.target.clone() };
  function reset(ms) { flyTo(home.pos.toArray(), home.target.toArray(), ms); }
  function setHome(pos, target) { home.pos.set(...pos); home.target.set(...target); }

  const clock = new THREE.Clock();
  let running = true, raf = 0, visible = true;
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(host);
  function loop() {
    raf = requestAnimationFrame(loop);
    if (!running || !visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.start) / tween.ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.t0, tween.t1, e);
      if (k >= 1) tween = null;
    }
    onFrame.forEach(f => f(dt, t));
    controls.update();
    renderer.render(scene, camera);
    updateLabels();
  }
  loop();

  return {
    THREE, renderer, scene, camera, controls, host, pickables, labels,
    addLabel, clearLabels, flyTo, reset, setHome,
    set onPick(fn) { onPick = fn; },
    frame(fn) { onFrame.push(fn); return () => { onFrame = onFrame.filter(f => f !== fn); }; },
    setLabels(on) { labelsOn = on; },
    get labelsOn() { return labelsOn; },
    pause(p) { running = !p; },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose();
      scene.traverse(o => { o.geometry && o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
      renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); host.innerHTML = '';
    },
  };
}

// ---------- geometry helpers ----------
export function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.55, metalness: 0, transparent: o.opacity != null && o.opacity < 1, opacity: o.opacity ?? 1, emissive: o.emissive || 0x000000, emissiveIntensity: o.ei ?? 0.15, side: o.side || THREE.FrontSide, depthWrite: o.depthWrite ?? true, flatShading: !!o.flat });
}
export function ellipsoid(r, sx = 1, sy = 1, sz = 1, seg = 24) {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * .75)); g.scale(sx, sy, sz); return g;
}
export function tube(points, radius, color, o = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
  const g = new THREE.TubeGeometry(curve, o.seg || Math.max(12, points.length * 10), radius, o.radial || 8, false);
  const m = new THREE.Mesh(g, o.material || mat(color, o)); m.userData.curve = curve; return m;
}
export function capsuleBetween(a, b, r, material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const g = new THREE.CapsuleGeometry(r, Math.max(0.001, len), 6, 14);
  const m = new THREE.Mesh(g, material);
  m.position.copy(A).add(B).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}
export function part(obj, id) { obj.userData.part = id; obj.traverse(c => { if (c.isMesh) c.userData.partOwner = id; }); return obj; }

// soft canvas-texture sprite (for glow particles)
export function dotTexture(color = '#ffffff') {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, color); gr.addColorStop(.5, color); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
