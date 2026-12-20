// Animated (SVG) mitosis & meiosis with 2n = 4 chromosomes (2 pairs) for clarity.
// Maternal chromosomes pink, paternal blue. Each chromosome has 2 sister chromatids once duplicated.
const MAT = '#ff6fae', PAT = '#4f8cff';
// chromatid ids: pair p (0 long,1 short), homolog h (0 maternal, 1 paternal), sister s → index p*4+h*2+s
const ids = []; for (let p = 0; p < 2; p++) for (let h = 0; h < 2; h++) for (let s = 0; s < 2; s++) ids.push({ p, h, s });
const LEN = [38, 24];

const cell = (cx, cy, rx, ry = rx, op = 1) => ({ cx, cy, rx, ry, op });
const nuc = (cx, cy, r, op) => ({ cx, cy, r, op });
const OFF = cell(200, 130, 1, 1, 0), NOFF = nuc(200, 130, 1, 0);
function chromsBy(fn) { return ids.map((c, i) => Object.assign({ x: 200, y: 130, rot: 0, op: 1, len: LEN[c.p] }, fn(c, i))); }

// ---------- mitosis stages ----------
const scatter = [[-40, -30], [30, -35], [-25, 30], [40, 25]]; // per chromosome (p*2+h)
const MITOSIS = [
  () => ({ cells: [cell(200, 130, 110), OFF, OFF, OFF], nuclei: [nuc(200, 130, 62, 1), NOFF, NOFF, NOFF], poles: 0, chroms: chromsBy(({ p, h, s }) => { const [dx, dy] = scatter[p * 2 + h]; return { x: 200 + dx * .8 + s * 2, y: 130 + dy * .8, rot: 30 + p * 50 + h * 70, op: .35, len: LEN[p] * 1.4 }; }) }),
  () => ({ cells: [cell(200, 130, 110), OFF, OFF, OFF], nuclei: [nuc(200, 130, 66, .35), NOFF, NOFF, NOFF], poles: .6, chroms: chromsBy(({ p, h, s }) => { const [dx, dy] = scatter[p * 2 + h]; return { x: 200 + dx + (s ? 4 : -4), y: 130 + dy, rot: (s ? 12 : -12) + p * 30 + h * 40 }; }) }),
  () => ({ cells: [cell(200, 130, 110), OFF, OFF, OFF], nuclei: [NOFF, NOFF, NOFF, NOFF], poles: 1, chroms: chromsBy(({ p, h, s }) => ({ x: 200 + (s ? 5 : -5), y: 65 + (p * 2 + h) * 43, rot: s ? 8 : -8 })) }),
  () => ({ cells: [cell(200, 130, 140, 100), OFF, OFF, OFF], nuclei: [NOFF, NOFF, NOFF, NOFF], poles: 1, chroms: chromsBy(({ p, h, s }) => ({ x: s ? 285 : 115, y: 70 + (p * 2 + h) * 40, rot: s ? -90 : 90 })) }),
  () => ({ cells: [cell(200, 130, 150, 80), OFF, OFF, OFF], nuclei: [NOFF, nuc(110, 130, 48, .5), nuc(290, 130, 48, .5), NOFF], poles: .4, chroms: chromsBy(({ p, h, s }) => ({ x: (s ? 290 : 110) + (h ? 12 : -12), y: 110 + p * 40, rot: s ? -70 : 70, len: LEN[p] * .9 })) }),
  () => ({ cells: [OFF, cell(105, 130, 85), cell(295, 130, 85), OFF], nuclei: [NOFF, nuc(105, 130, 48, 1), nuc(295, 130, 48, 1), NOFF], poles: 0, chroms: chromsBy(({ p, h, s }) => { const [dx, dy] = scatter[p * 2 + h]; return { x: (s ? 295 : 105) + dx * .6, y: 130 + dy * .6, rot: 30 + p * 50 + h * 70, op: .4, len: LEN[p] * 1.3 }; }) }),
];
// ---------- meiosis stages ----------
const left = (p, h) => (p === 0 ? h === 0 : h === 1); // independent assortment: which homolog goes left
const MEIOSIS = [
  () => MITOSIS[0](),
  () => ({ cells: [cell(200, 130, 110), OFF, OFF, OFF], nuclei: [nuc(200, 130, 66, .35), NOFF, NOFF, NOFF], poles: .6, cross: 1, chroms: chromsBy(({ p, h, s }) => ({ x: 170 + p * 60 + (h * 2 + s - 1.5) * 7, y: 130 + (p ? 20 : -15), rot: (p ? 20 : -15) })) }),
  () => ({ cells: [cell(200, 130, 110), OFF, OFF, OFF], nuclei: [NOFF, NOFF, NOFF, NOFF], poles: 1, cross: 1, chroms: chromsBy(({ p, h, s }) => ({ x: 200 + (left(p, h) ? -14 : 14) + (s ? 4 : -4), y: 95 + p * 75, rot: s ? 8 : -8 })) }),
  () => ({ cells: [cell(200, 130, 140, 100), OFF, OFF, OFF], nuclei: [NOFF, NOFF, NOFF, NOFF], poles: 1, cross: 1, chroms: chromsBy(({ p, h, s }) => ({ x: (left(p, h) ? 110 : 290) + (s ? 5 : -5), y: 95 + p * 75, rot: (s ? 12 : -12) })) }),
  () => ({ cells: [OFF, cell(105, 130, 85), cell(295, 130, 85), OFF], nuclei: [NOFF, nuc(105, 130, 50, .4), nuc(295, 130, 50, .4), NOFF], poles: 0, cross: 1, chroms: chromsBy(({ p, h, s }) => ({ x: (left(p, h) ? 105 : 295) + (s ? 5 : -5), y: 105 + p * 50, rot: (s ? 12 : -12) })) }),
  () => ({ cells: [OFF, cell(105, 130, 85), cell(295, 130, 85), OFF], nuclei: [NOFF, NOFF, NOFF, NOFF], poles: 1, two: 1, cross: 1, chroms: chromsBy(({ p, h, s }) => ({ x: (left(p, h) ? 105 : 295) + (s ? 5 : -5), y: 100 + p * 55, rot: s ? 6 : -6 })) }),
  () => ({ cells: [OFF, cell(105, 130, 95, 75), cell(295, 130, 95, 75), OFF], nuclei: [NOFF, NOFF, NOFF, NOFF], poles: 1, two: 1, cross: 1, chroms: chromsBy(({ p, h, s }) => ({ x: (left(p, h) ? 105 : 295) + (s ? 45 : -45), y: 105 + p * 45, rot: s ? -90 : 90 })) }),
  () => ({ quad: 1, cross: 1, cells: [cell(60, 130, 52), cell(150, 130, 52), cell(250, 130, 52), cell(340, 130, 52)], nuclei: [nuc(60, 130, 30, 1), nuc(150, 130, 30, 1), nuc(250, 130, 30, 1), nuc(340, 130, 30, 1)], poles: 0, chroms: chromsBy(({ p, h, s }) => { const L = left(p, h); const cx = L ? (s ? 150 : 60) : (s ? 340 : 250); return { x: cx + (p ? 8 : -8), y: 130 + (p ? 6 : -6), rot: 20 + p * 60, len: LEN[p] * .9 }; }) }),
];

const lerp = (a, b, k) => a + (b - a) * k;
function mix(A, B, k) {
  const m = (x, y) => { const o = {}; for (const key in x) o[key] = typeof x[key] === 'number' ? lerp(x[key], y[key], k) : y[key]; return o; };
  return { cells: A.cells.map((c, i) => m(c, B.cells[i])), nuclei: A.nuclei.map((c, i) => m(c, B.nuclei[i])), chroms: A.chroms.map((c, i) => m(c, B.chroms[i])), poles: lerp(A.poles, B.poles, k), cross: lerp(A.cross || 0, B.cross || 0, k), two: lerp(A.two || 0, B.two || 0, k) };
}

export function createDivision(host, { onStage, L, settings, data }) {
  let kind = 'mitosis', i = 0, from = null, to = null, t0 = 0, raf = 0, auto = null;
  const stagesOf = () => kind === 'mitosis' ? MITOSIS : MEIOSIS;
  const textsOf = () => data[kind];
  host.innerHTML = `<svg viewBox="0 0 400 260" role="img" aria-label="cell division"><defs>
    <radialGradient id="dvCell" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff6fb"/><stop offset="1" stop-color="#ffd9ec"/></radialGradient></defs><g id="dvG"></g></svg>`;
  const G = host.querySelector('#dvG');
  function draw(S) {
    let h = '';
    S.cells.forEach(c => { if (c.op > .02) h += `<ellipse cx="${c.cx}" cy="${c.cy}" rx="${c.rx}" ry="${c.ry}" fill="url(#dvCell)" stroke="#e98fbf" stroke-width="3" opacity="${c.op}"/>`; });
    S.nuclei.forEach(n => { if (n.op > .02) h += `<circle cx="${n.cx}" cy="${n.cy}" r="${n.r}" fill="#efe6ff" stroke="#a68dff" stroke-width="2.5" stroke-dasharray="${n.op < .9 ? '6 5' : '0'}" opacity="${n.op}"/>`; });
    if (S.poles > .02) {
      const poles = S.two > .5 ? [[105, 50], [105, 210], [295, 50], [295, 210]] : [[200 - 120, 130], [200 + 120, 130]];
      const pairs = S.two > .5 ? [[0, 1], [2, 3]] : [[0, 1]];
      pairs.forEach(([a, b]) => { const [x1, y1] = poles[a], [x2, y2] = poles[b]; for (let k = -3; k <= 3; k++) { const mx = (x1 + x2) / 2 + (S.two > .5 ? k * 12 : 0), my = (y1 + y2) / 2 + (S.two > .5 ? 0 : k * 16); h += `<path d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" stroke="#9fd6c8" stroke-width="1.4" fill="none" opacity="${S.poles * .8}"/>`; } });
      poles.forEach(([x, y]) => { h += `<g opacity="${S.poles}"><circle cx="${x}" cy="${y}" r="6" fill="#2fbfa8"/><circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#2fbfa8" stroke-width="1" stroke-dasharray="2 3"/></g>`; });
    }
    S.chroms.forEach((c, idx) => {
      const id = ids[idx]; const col = id.h ? PAT : MAT; const crossed = S.cross > .5 && id.p === 0 && ((id.h === 0 && id.s === 1) || (id.h === 1 && id.s === 0));
      const tip = crossed ? (id.h ? MAT : PAT) : col;
      h += `<g transform="translate(${c.x.toFixed(1)},${c.y.toFixed(1)}) rotate(${c.rot.toFixed(1)})" opacity="${c.op.toFixed(2)}"><rect x="-4.5" y="${-c.len / 2}" width="9" height="${c.len}" rx="4.5" fill="${col}"/>${crossed ? `<rect x="-4.5" y="${c.len / 2 - 11}" width="9" height="11" rx="4.5" fill="${tip}"/>` : ''}<circle cx="0" cy="0" r="3" fill="#fff" opacity=".8"/></g>`;
    });
    G.innerHTML = h;
  }
  function anim() {
    const k = Math.min(1, (performance.now() - t0) / 900), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    draw(from ? mix(from, to, e) : to);
    if (k < 1) raf = requestAnimationFrame(anim);
  }
  function goTo(n, instant) {
    const st = stagesOf(); n = (n + st.length) % st.length;
    from = instant ? null : (to || st[i]()); i = n; to = st[i](); t0 = performance.now(); cancelAnimationFrame(raf); anim();
    const tx = textsOf()[i]; onStage && onStage({ i, n: st.length, name: tx.n, text: tx.t });
  }
  goTo(0, true);
  return {
    setKind(k) { kind = k; to = null; goTo(0, true); },
    step(d) { goTo(i + d); },
    toggleAuto() { if (auto) { clearInterval(auto); auto = null; return false; } auto = setInterval(() => goTo(i + 1), 2600); goTo(i + 1); return true; },
    refresh() { const tx = textsOf()[i]; onStage && onStage({ i, n: stagesOf().length, name: tx.n, text: tx.t }); },
    dispose() { cancelAnimationFrame(raf); clearInterval(auto); },
  };
}
