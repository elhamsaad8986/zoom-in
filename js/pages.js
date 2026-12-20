// All app pages.
import {
  page, t, L, LV, other, rich, esc, DATA, settings, progress, set, saveProgress, markSeen, resetProgress,
  I, SYS_ICON, mascotSVG, levelSwitch, srcButton, bindCommon, showPart, partButtons, onLeave, toast, sfx, buzz,
  THEMES, FONTS, applySettings, renderNav, sysChip, install, APP_VERSION, LEVELS, openSheet, closeSheet,
} from './app.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const lazy = { stage: () => import('./stage.js'), body: () => import('./body3d.js'), zoom: () => import('./zoom3d.js'), blood: () => import('./blood3d.js'), div: () => import('./division.js') };

// ---------- shared viewer frame ----------
function viewerShell(id, extraTools = '') {
  return `<div class="viewer" id="${id}">
    <div class="vtools">
      <button class="icon-btn" data-v="reset" title="${t('reset')}" aria-label="${t('reset')}">${I.reset}</button>
      <button class="icon-btn ${settings.labels ? 'on' : ''}" data-v="labels" title="${t('showLabels')}" aria-label="${t('showLabels')}">${I.tag}</button>
      <button class="icon-btn" data-v="in" title="${t('zoomIn')}" aria-label="${t('zoomIn')}">${I.plus}</button>
      <button class="icon-btn" data-v="out" title="${t('zoomOut')}" aria-label="${t('zoomOut')}">${I.minus}</button>
      ${extraTools}
    </div>
    <div class="vhint">${t('dragHint')}</div>
  </div>`;
}
export function wireViewerTools(host, stage, { onIn, onOut } = {}) {
  stage.setLabels(settings.labels);
  host.querySelector('[data-v="reset"]').onclick = () => { stage.reset(); sfx('swoosh'); };
  const lb = host.querySelector('[data-v="labels"]');
  lb.onclick = () => { set('labels', !settings.labels); stage.setLabels(settings.labels); lb.classList.toggle('on', settings.labels); sfx('tap'); };
  const dolly = (f) => { const c = stage.camera, tg = stage.controls.target; const v = c.position.clone().sub(tg).multiplyScalar(f); const d = v.length(); const mn = stage.controls.minDistance, mx = stage.controls.maxDistance; if (d < mn || d > mx) return false; c.position.copy(tg).add(v); return true; };
  host.querySelector('[data-v="in"]').onclick = () => { if (!dolly(.75)) onIn && onIn(); };
  host.querySelector('[data-v="out"]').onclick = () => { if (!dolly(1.33)) onOut && onOut(); };
  setTimeout(() => { const h = host.querySelector('.vhint'); if (h) h.style.opacity = '0'; }, 5000);
}

// ============ HOME ============
page('home', (v) => {
  const facts = DATA.ui[settings.lang].facts || DATA.topic.facts?.items?.map(x => L(x)) || [];
  const fact = facts.length ? pick(facts) : '';
  const card = (href, cls, title, sub, art) => `<a class="big-card" href="${href}" style="--bgc:${cls}"><div class="art">${art}</div><h3>${title}</h3><p>${sub}</p></a>`;
  v.innerHTML = `
  <section class="hero">
    <div class="mascot" id="homeMascot">${mascotSVG('happy')}</div>
    <div class="bubble"><small>${t('hello')}</small><span id="factTxt">${esc(fact)}</span>
      <div style="margin-top:.35rem"><button class="src-btn" id="nextFact">${I.sparkle}${t('factTitle')}</button></div></div>
  </section>
  <form class="search-box" id="homeSearch" role="search">${I.search}<input type="search" name="q" placeholder="${t('searchPh')}" aria-label="${t('search')}"><button class="btn small" type="submit">${t('search')}</button></form>
  <div class="big-cards">
    ${card('#/explore', 'linear-gradient(140deg,#4f7cff,#2fd3c6)', t('cardExplore'), t('cardExploreSub'), artBody())}
    ${card('#/study', 'linear-gradient(140deg,#ff7ab8,#b99bff)', t('cardStudy'), t('cardStudySub'), artBook())}
    ${card('#/blood', 'linear-gradient(140deg,#ff5d6c,#ff9f7a)', t('cardBlood'), t('cardBloodSub'), artHeart())}
    ${card('#/progress', 'linear-gradient(140deg,#8b6cf0,#5fb8ff)', t('cardProgress'), t('cardProgressSub'), artStar())}
  </div>
  <div class="section-title"><h2>${t('zoomJourney')}</h2></div>
  <div class="grid three">
    ${[['#/zoom', SYS_ICON.zoom, t('zoomJourney'), t('zoomJourneySub'), '#7c6cff'], ['#/topic/cell', SYS_ICON.cell, t('cellWorld'), L(DATA.topic.cell?.sub), '#ec6fa8'], ['#/topic/tissues', SYS_ICON.tissue, t('tissues'), L(DATA.topic.tissues?.sub), '#f08a3c'], ['#/topic/genetics', SYS_ICON.dna, t('genetics'), L(DATA.topic.genetics?.sub), '#14b8b0'], ['#/division', SYS_ICON.division, t('division'), L(DATA.topic.division?.sub), '#5aa9e6']]
      .map(([h, ic, n, s, c]) => `<a class="lesson-item" href="${h}"><span class="num" style="background:${c};color:#fff">${ic.replace('<svg', '<svg width="24" height="24"')}</span><span class="meta"><b>${esc(n)}</b><small>${esc(s || '')}</small></span>${I.fwd.replace('<svg', '<svg width="20" height="20" class="flipx"')}</a>`).join('')}
  </div>
  <div class="section-title"><h2>${t('systems')}</h2></div>
  <div class="sys-grid">${DATA.systems.map(sysChip).join('')}</div>`;
  v.querySelector('#homeSearch').onsubmit = (e) => { e.preventDefault(); location.hash = '#/search/' + encodeURIComponent(e.target.q.value.trim()); };
  v.querySelector('#nextFact').onclick = () => { v.querySelector('#factTxt').textContent = pick(facts); const m = v.querySelector('#homeMascot'); m.innerHTML = mascotSVG('cheer'); m.classList.remove('cheer'); void m.offsetWidth; m.classList.add('cheer'); sfx('pop'); };
});
const artBody = () => `<svg viewBox="0 0 100 100"><circle cx="50" cy="18" r="11" fill="#fff" opacity=".9"/><rect x="36" y="31" width="28" height="36" rx="13" fill="#fff" opacity=".85"/><rect x="24" y="34" width="9" height="30" rx="4.5" fill="#fff" opacity=".7"/><rect x="67" y="34" width="9" height="30" rx="4.5" fill="#fff" opacity=".7"/><rect x="39" y="64" width="9" height="30" rx="4.5" fill="#fff" opacity=".75"/><rect x="52" y="64" width="9" height="30" rx="4.5" fill="#fff" opacity=".75"/><path d="M50 44c-3-4-9-1-6 4l6 5 6-5c3-5-3-8-6-4z" fill="#ff5d7a"/></svg>`;
const artBook = () => `<svg viewBox="0 0 100 100"><path d="M18 24c12-6 22-4 32 3v58c-10-7-20-9-32-3z" fill="#fff" opacity=".9"/><path d="M82 24c-12-6-22-4-32 3v58c10-7 20-9 32-3z" fill="#fff" opacity=".7"/><path d="M60 40l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#ffd35c"/></svg>`;
const artHeart = () => `<svg viewBox="0 0 100 100"><path d="M50 84S16 64 16 38a17 17 0 0 1 34-6 17 17 0 0 1 34 6c0 26-34 46-34 46z" fill="#fff" opacity=".9"/><path d="M24 50h14l5-10 7 20 6-14 4 4h16" stroke="#ff5d6c" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const artStar = () => `<svg viewBox="0 0 100 100"><path d="M50 12l11 23 25 3-18 17 5 25-23-12-23 12 5-25-18-17 25-3z" fill="#fff" opacity=".92"/><circle cx="80" cy="76" r="9" fill="#ffd35c"/><circle cx="20" cy="80" r="6" fill="#fff" opacity=".7"/></svg>`;

// ============ EXPLORE (whole body) ============
page('explore', async (v) => {
  v.innerHTML = `<div class="page-head"><h1>${t('cardExplore')}</h1>${levelSwitch()}</div>
  ${viewerShell('exViewer')}
  <div class="card" style="margin-top:1rem"><h3>${t('systemToggles')}</h3>
    <div class="toggles" id="exToggles"></div>
    <div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center">
      <button class="btn small ghost" id="exAll">${t('all')}</button><button class="btn small ghost" id="exNone">${t('none')}</button>
      <span class="seg" id="exSex"><button data-sx="female" class="${settings.sex === 'female' ? 'on' : ''}">♀ ${t('female')}</button><button data-sx="male" class="${settings.sex === 'male' ? 'on' : ''}">♂ ${t('male')}</button></span>
      <label class="chip" style="gap:.5rem">${t('skin')} <input type="range" id="exSkin" min="0" max="0.6" step="0.02" value="0.16" style="width:110px;accent-color:var(--primary)"></label>
    </div>
    <div class="ctrl-bar" style="margin-top:.8rem"><button class="icon-btn" id="exPlay" aria-label="${t('pause')}">${I.pause}</button><span class="chip">${SYS_ICON.blood.replace('<svg', '<svg width="16" height="16"')} ${t('speed')}</span><input type="range" id="exSpeed" min="0.2" max="3" step="0.1" value="${settings.flowSpeed}" aria-label="${t('speed')}"></div>
    <p class="lead" style="margin:.4rem 0 0">${t('pick')}</p>
  </div>`;
  bindCommon(v, () => route2('explore'));
  const host = v.querySelector('#exViewer');
  const { createStage } = await lazy.stage(); const { buildBody, SYSTEM_IDS } = await lazy.body();
  const stage = createStage(host, { camPos: [0, 1.05, 3.1], target: [0, .95, 0], minDistance: .25, maxDistance: 6, pan: true });
  onLeave(() => stage.dispose());
  const body = buildBody(stage, { sex: settings.sex, flowSpeed: settings.flowSpeed });
  const vis = Object.fromEntries(SYSTEM_IDS.map(s => [s, s !== 'muscular']));
  SYSTEM_IDS.forEach(s => body.setVisible(s, vis[s]));
  body.labelSpecs.forEach(ls => { const p = DATA.parts[ls.id]; if (p) stage.addLabel(ls.obj, L(p.n), DATA.sys[ls.sys]?.color, ls.off, ls.id); });
  wireViewerTools(host, stage);
  stage.onPick = (id) => { if (!id) return; body.highlight(id); showPart(id, partButtons(id)); buzz(); };
  const tg = v.querySelector('#exToggles');
  const drawT = () => { tg.innerHTML = DATA.systems.map(s => `<button class="tg ${vis[s.id] ? '' : 'off'}" style="--c:${s.color}" data-s="${s.id}" aria-pressed="${vis[s.id]}"><span class="dot"></span>${esc(L(s.name))}</button>`).join(''); tg.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { vis[b.dataset.s] = !vis[b.dataset.s]; body.setVisible(b.dataset.s, vis[b.dataset.s]); drawT(); sfx('tap'); }); };
  drawT();
  v.querySelector('#exAll').onclick = () => { SYSTEM_IDS.forEach(s => { vis[s] = true; body.setVisible(s, true); }); drawT(); };
  v.querySelector('#exNone').onclick = () => { SYSTEM_IDS.forEach(s => { vis[s] = false; body.setVisible(s, false); }); drawT(); };
  v.querySelectorAll('[data-sx]').forEach(b => b.onclick = () => { set('sex', b.dataset.sx); body.setSex(b.dataset.sx); v.querySelectorAll('[data-sx]').forEach(x => x.classList.toggle('on', x === b)); });
  v.querySelector('#exSkin').oninput = (e) => body.setSkinOpacity(+e.target.value);
  flowControls(v, body, '#exPlay', '#exSpeed');
});
function flowControls(v, body, playSel, speedSel) {
  const pb = v.querySelector(playSel), sp = v.querySelector(speedSel);
  body.flow.speed = settings.flowSpeed;
  pb.onclick = () => { body.flow.paused = !body.flow.paused; pb.innerHTML = body.flow.paused ? I.play : I.pause; pb.setAttribute('aria-label', body.flow.paused ? t('play') : t('pause')); sfx('tap'); };
  sp.oninput = () => { body.flow.speed = +sp.value; set('flowSpeed', +sp.value); };
}
// re-render only text parts on level change for pages with 3D (keep the scene alive)
function route2(name) { const fn = rerenders[name]; fn ? fn() : dispatchEvent(new HashChangeEvent('hashchange')); }
const rerenders = {};

// ============ SYSTEM PAGE ============
page('system', async (v, id) => {
  const s = DATA.sys[id]; if (!s) { location.hash = '#/explore'; return; }
  markSeen('sys:' + id);
  v.innerHTML = `<div class="page-head"><span class="sys-chip" style="--c:${s.color};padding:0;background:none;border:none"><span class="ic">${SYS_ICON[id]}</span></span><h1>${esc(L(s.name))}<div class="en-name" style="font-size:.85rem;color:var(--muted)">${esc(other(s.name))}</div></h1><span id="lvHost">${levelSwitch()}</span></div>
  ${viewerShell('sysViewer')}
  <div id="sysBody" style="margin-top:1rem"></div>`;
  const draw = () => {
    v.querySelector('#lvHost').innerHTML = levelSwitch();
    const sec = (k, o, src) => o ? `<div class="card content-block"><h3>${t(k)}</h3>${rich(LV(o))}${srcButton(src || s.src)}</div>` : '';
    v.querySelector('#sysBody').innerHTML = `
      ${sec('whatIs', s.intro)}
      <div class="card"><h3>${t('organs')}</h3><div class="tags">${s.organs.filter(o => DATA.parts[o]).map(o => `<button class="tag" style="--c:${s.color}" data-part="${o}">${esc(L(DATA.parts[o].n))}</button>`).join('')}</div></div>
      ${sec('tissuesOf', s.tissues)}${sec('cells', s.cells)}${sec('relations', s.relations)}
      ${s.extra ? s.extra.map(x => `<div class="card content-block"><h3>${esc(L(x.h))}</h3>${rich(LV(x.t))}${x.note ? `<div class="note">${esc(L(x.note))}</div>` : ''}${srcButton(x.src || s.src)}</div>`).join('') : ''}
      <div class="card"><h3>${t('lessons')}</h3>${DATA.lessons.filter(l => l.ref === 'sys:' + id).map(lessonItem).join('') || ''}<a class="btn small ghost" href="#/study">${t('study')}</a></div>`;
    bindCommon(v, draw);
  };
  rerenders.system = draw; draw();
  const host = v.querySelector('#sysViewer');
  const { createStage } = await lazy.stage(); const { buildBody, SYSTEM_IDS } = await lazy.body();
  const cam = s.cam || { pos: [0, 1.1, 2.6], target: [0, 1.0, 0] };
  const stage = createStage(host, { camPos: cam.pos, target: cam.target, minDistance: .15, maxDistance: 6, pan: true });
  onLeave(() => { stage.dispose(); delete rerenders.system; });
  const body = buildBody(stage, { sex: settings.sex, flowSpeed: settings.flowSpeed });
  SYSTEM_IDS.forEach(x => body.setVisible(x, x === id || x === 'integumentary'));
  if (id === 'circulatory') body.setVisible('circulatory', true);
  if (id !== 'integumentary') body.setSkinOpacity(.08); else body.setSkinOpacity(.55);
  body.labelSpecs.filter(ls => ls.sys === id).forEach(ls => { const p = DATA.parts[ls.id]; if (p) stage.addLabel(ls.obj, L(p.n), s.color, ls.off, ls.id); });
  wireViewerTools(host, stage);
  stage.onPick = (pid) => { if (!pid) return; body.highlight(pid); showPart(pid, partButtons(pid)); buzz(); };
});

// ============ ZOOM JOURNEY ============
page('zoom', async (v, organ) => {
  v.innerHTML = `<div class="page-head"><h1>${t('zoomJourney')}</h1>${levelSwitch()}</div>
  <div class="viewer" id="zViewer" style="height:min(72vh,660px)">
    <div class="crumbs" id="zCrumbs"></div>
    <div class="level-name" id="zLevel"></div>
    <div class="vtools">
      <button class="icon-btn" id="zBack" title="${t('back')}" aria-label="${t('back')}">${I.back}</button>
      <button class="icon-btn" data-v="reset" title="${t('reset')}" aria-label="${t('reset')}">${I.reset}</button>
      <button class="icon-btn ${settings.labels ? 'on' : ''}" data-v="labels" title="${t('showLabels')}" aria-label="${t('showLabels')}">${I.tag}</button>
      <button class="icon-btn" data-v="in" title="${t('nextLevel')}" aria-label="${t('nextLevel')}">${I.plus}</button>
      <button class="icon-btn" data-v="out" title="${t('prevLevel')}" aria-label="${t('prevLevel')}">${I.minus}</button>
    </div>
    <div class="zoom-flash" id="zFlash"></div>
    <div class="vhint">${t('zoomHint')}</div>
  </div>
  <div class="card content-block" id="zInfo" style="margin-top:1rem"></div>`;
  const { createZoom } = await lazy.zoom();
  const z = await createZoom(v.querySelector('#zViewer'), { organ: organ || 'heart', DATA, t, L, settings, onLevel: info, onPick: (pid) => showPart(pid, partButtons(pid).replace(/<a class="btn small" href="#\/zoom[^<]*<\/a>/, '')) });
  onLeave(() => { z.dispose(); delete rerenders.zoom; });
  function info(lv) {
    const tp = DATA.topic['z_' + lv.id] || null; const p = lv.part && DATA.parts[lv.part];
    v.querySelector('#zInfo').innerHTML = `<h3>${t('level_' + lv.id)}: ${esc(lv.title)}</h3>${p ? rich(settings.level === 'easy' ? L(p.e) : L(p.d) + '\n' + L(p.f)) : ''}${tp ? rich(LV(tp.t)) : ''}
      <p class="lead">${t('zoomHint')} — ${t('pickInside')}</p>
      ${lv.id === 'body' ? `<div class="tags">${['heart', 'lungs', 'brain', 'stomach', 'liver', 'kidneys', 'skin', 'femur', 'biceps', 'small_intestine', 'thyroid', 'spleen'].filter(x => DATA.parts[x]).map(x => `<a class="tag" href="#/zoom/${x}">${esc(L(DATA.parts[x].n))}</a>`).join('')}</div>` : ''}
      ${srcButton((p && p.src) || (tp && tp.src))}`;
    bindCommon(v.querySelector('#zInfo'));
  }
  rerenders.zoom = () => { v.querySelector('.levels').outerHTML = levelSwitch(); bindCommon(v, rerenders.zoom); z.refresh(); };
  bindCommon(v, rerenders.zoom);
});

// ============ TOPIC PAGES (cell, tissues, genetics, blood topics …) ============
page('topic', async (v, id) => {
  const tp = DATA.topic[id]; if (!tp) { location.hash = '#/home'; return; }
  markSeen('topic:' + id);
  const draw = () => {
    v.querySelector('#tpLv').innerHTML = levelSwitch();
    v.querySelector('#tpBody').innerHTML = (tp.sections || []).map(sc => `<div class="card content-block"><h3>${esc(L(sc.h))}</h3>${rich(LV(sc.t))}
      ${sc.parts ? `<div class="tags">${sc.parts.filter(p => DATA.parts[p]).map(p => `<button class="tag" data-part="${p}">${esc(L(DATA.parts[p].n))}</button>`).join('')}</div>` : ''}
      ${sc.table ? tableHTML(sc.table) : ''}${sc.note ? `<div class="note">${esc(L(sc.note))}</div>` : ''}${srcButton(sc.src || tp.src)}</div>`).join('')
      + `<div class="card"><h3>${t('lessons')}</h3>${DATA.lessons.filter(l => l.ref === 'topic:' + id).map(lessonItem).join('')}<a class="btn small ghost" href="#/study">${t('study')}</a></div>`;
    bindCommon(v, draw);
  };
  v.innerHTML = `<div class="page-head"><h1>${esc(L(tp.title))}</h1><span id="tpLv"></span></div>
    ${tp.viewer ? `<div class="viewer" id="tpViewer" style="height:min(56vh,520px)"><div class="vtools"><button class="icon-btn" data-v="reset" aria-label="${t('reset')}">${I.reset}</button><button class="icon-btn ${settings.labels ? 'on' : ''}" data-v="labels" aria-label="${t('showLabels')}">${I.tag}</button><button class="icon-btn" data-v="in" aria-label="${t('zoomIn')}">${I.plus}</button><button class="icon-btn" data-v="out" aria-label="${t('zoomOut')}">${I.minus}</button></div><div class="vhint">${t('pick')}</div></div>
      ${tp.viewerChoices ? `<div class="toggles" id="tpChoices">${tp.viewerChoices.map((c, i) => `<button class="tg ${i ? 'off' : ''}" style="--c:var(--primary)" data-ch="${c.id}"><span class="dot"></span>${esc(L(c.name))}</button>`).join('')}</div>` : ''}
      <div style="margin:.6rem 0 1rem"><a class="btn small" href="#/zoom/${tp.zoomFrom || 'heart'}">${I.zoom}${t('zoomJourney')}</a></div>` : ''}
    <div id="tpBody"></div>`;
  rerenders.topic = draw; draw();
  if (tp.viewer) {
    const { createLevelViewer } = await lazy.zoom();
    const host = v.querySelector('#tpViewer');
    const lvv = await createLevelViewer(host, tp.viewer, { DATA, L, settings });
    onLeave(() => { lvv.dispose(); delete rerenders.topic; });
    wireViewerTools(host, lvv.stage);
    lvv.stage.onPick = (pid) => pid && showPart(pid, partButtons(pid));
    v.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { v.querySelectorAll('[data-ch]').forEach(x => x.classList.toggle('off', x !== b)); lvv.show(b.dataset.ch); sfx('tap'); });
  } else onLeave(() => delete rerenders.topic);
});
function tableHTML(tb) {
  const rows = L(tb); if (!rows || !rows.length) return '';
  return `<div style="overflow-x:auto"><table class="t"><thead><tr>${rows[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// ============ CELL DIVISION ============
page('division', async (v) => {
  const tp = DATA.topic.division;
  v.innerHTML = `<div class="page-head"><h1>${esc(L(tp.title))}</h1><span id="dvLv">${levelSwitch()}</span></div>
  <div class="seg" id="dvKind" style="margin-bottom:.7rem"><button data-k="mitosis" class="on">${t('mitosis')}</button><button data-k="meiosis">${t('meiosis')}</button></div>
  <div class="card"><div class="anim-stage" id="dvStage"></div>
    <div class="ctrl-bar"><button class="icon-btn" id="dvPrev" aria-label="${t('prev')}">${I.back}</button><button class="icon-btn" id="dvPlay" aria-label="${t('auto')}">${I.play}</button><button class="icon-btn" id="dvNext" aria-label="${t('next')}">${I.fwd}</button><b id="dvName" style="flex:1"></b></div>
    <div id="dvText" class="content-block"></div></div>
  <div id="dvBody"></div>`;
  const { createDivision } = await lazy.div();
  const dv = createDivision(v.querySelector('#dvStage'), { onStage: (st) => { v.querySelector('#dvName').textContent = `${t('stage')} ${st.i + 1}/${st.n}: ${L(st.name)}`; v.querySelector('#dvText').innerHTML = rich(LV(st.text)); } , L, settings, data: DATA.topic.division });
  onLeave(() => { dv.dispose(); delete rerenders.division; });
  v.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { v.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); dv.setKind(b.dataset.k); sfx('tap'); });
  v.querySelector('#dvPrev').onclick = () => dv.step(-1); v.querySelector('#dvNext').onclick = () => dv.step(1);
  const pb = v.querySelector('#dvPlay'); pb.onclick = () => { const on = dv.toggleAuto(); pb.innerHTML = on ? I.pause : I.play; };
  const draw = () => {
    v.querySelector('#dvLv').innerHTML = levelSwitch(); dv.refresh();
    v.querySelector('#dvBody').innerHTML = tp.sections.map(sc => `<div class="card content-block"><h3>${esc(L(sc.h))}</h3>${rich(LV(sc.t))}${sc.table ? tableHTML(sc.table) : ''}${srcButton(sc.src || tp.src)}</div>`).join('')
      + `<div class="card"><h3>${t('lessons')}</h3>${DATA.lessons.filter(l => l.ref === 'topic:division').map(lessonItem).join('')}</div>`;
    bindCommon(v, draw);
  };
  rerenders.division = draw; draw();
});

// ============ BLOOD ============
page('blood', async (v) => {
  const tp = DATA.topic.blood;
  v.innerHTML = `<div class="page-head"><h1>${t('cardBlood')}</h1><span id="blLv">${levelSwitch()}</span></div>
  <div class="seg" id="blTabs" style="margin-bottom:.7rem"><button data-tab="body" class="on">${t('explore')}</button><button data-tab="heart">${t('heart')}</button><button data-tab="vessel">${t('insideVessel')}</button></div>
  <div class="viewer" id="blViewer">
    <div class="vtools"><button class="icon-btn" data-v="reset" aria-label="${t('reset')}">${I.reset}</button><button class="icon-btn ${settings.labels ? 'on' : ''}" data-v="labels" aria-label="${t('showLabels')}">${I.tag}</button><button class="icon-btn" data-v="in" aria-label="${t('zoomIn')}">${I.plus}</button><button class="icon-btn" data-v="out" aria-label="${t('zoomOut')}">${I.minus}</button></div>
    <div class="vhint">${t('pick')}</div>
  </div>
  <div class="ctrl-bar"><button class="icon-btn" id="blPlay" aria-label="${t('pause')}">${I.pause}</button><span class="chip">${t('speed')}</span><input type="range" id="blSpeed" min="0.2" max="3" step="0.1" value="${settings.flowSpeed}" aria-label="${t('speed')}">
    <div class="legend"><span><i style="background:#e8304a"></i>${t('oxy')}</span><span><i style="background:#3f6fe0"></i>${t('deoxy')}</span></div></div>
  <div class="note">${t('blueNote')}</div>
  <div class="card" id="blPath"></div>
  <div id="blBody"></div>`;
  const { createBlood } = await lazy.blood();
  const bl = await createBlood(v.querySelector('#blViewer'), { DATA, L, settings, t });
  onLeave(() => { bl.dispose(); delete rerenders.blood; });
  wireViewerTools(v.querySelector('#blViewer'), bl.stage);
  bl.onPick = (pid) => pid && showPart(pid, partButtons(pid));
  const pb = v.querySelector('#blPlay'), sp = v.querySelector('#blSpeed');
  pb.onclick = () => { const p = bl.togglePause(); pb.innerHTML = p ? I.play : I.pause; sfx('tap'); };
  sp.oninput = () => { bl.setSpeed(+sp.value); set('flowSpeed', +sp.value); };
  v.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { v.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); bl.setMode(b.dataset.tab); wireViewerTools(v.querySelector('#blViewer'), bl.stage); drawPath(); sfx('swoosh'); });
  let stepI = -1;
  const steps = tp.path;
  function drawPath() {
    const pe = v.querySelector('#blPath');
    pe.innerHTML = `<h3>${t('heartPath')}</h3><div class="flow-steps">${steps.map((s, i) => `${i ? '<span class="ar">' + (settings.lang === 'ar' ? '←' : '→') + '</span>' : ''}<button class="fs ${i === stepI ? 'cur' : ''}" data-st="${i}" style="${s.c ? `border-inline-start:4px solid ${s.c}` : ''}">${esc(L(s.n))}</button>`).join('')}</div>
      <div id="stepTxt">${stepI >= 0 ? rich(LV(steps[stepI].t)) : `<p class="lead">${esc(L(tp.pathHint))}</p>`}</div>
      <div style="display:flex;gap:.5rem"><button class="btn small ghost" id="stPrev">${t('prev')}</button><button class="btn small" id="stNext">${t('next')}</button></div>`;
    pe.querySelectorAll('[data-st]').forEach(b => b.onclick = () => go(+b.dataset.st));
    pe.querySelector('#stPrev').onclick = () => go(Math.max(0, stepI - 1));
    pe.querySelector('#stNext').onclick = () => go((stepI + 1) % steps.length);
  }
  function go(i) { stepI = i; if (bl.mode !== 'heart') { v.querySelector('[data-tab="heart"]').click(); } bl.showStep(steps[i].k); drawPath(); sfx('tap'); }
  const draw = () => {
    v.querySelector('#blLv').innerHTML = levelSwitch(); drawPath();
    v.querySelector('#blBody').innerHTML = tp.sections.map(sc => `<div class="card content-block"><h3>${esc(L(sc.h))}</h3>${rich(LV(sc.t))}${sc.parts ? `<div class="tags">${sc.parts.filter(p => DATA.parts[p]).map(p => `<button class="tag" data-part="${p}">${esc(L(DATA.parts[p].n))}</button>`).join('')}</div>` : ''}${sc.table ? tableHTML(sc.table) : ''}${sc.note ? `<div class="note">${esc(L(sc.note))}</div>` : ''}${srcButton(sc.src || tp.src)}</div>`).join('')
      + `<div class="card"><h3>${t('lessons')}</h3>${DATA.lessons.filter(l => l.ref === 'topic:blood').map(lessonItem).join('')}</div>`;
    bindCommon(v, draw);
  };
  rerenders.blood = draw; draw();
});

// ============ STUDY ============
function lessonDone(id) { return !!progress.lessons[id]; }
function stars(score) { const n = score == null ? 0 : score >= .9 ? 3 : score >= .6 ? 2 : score > 0 ? 1 : 0; return '★'.repeat(n) + '☆'.repeat(3 - n); }
function lessonItem(l) {
  const i = DATA.lessons.indexOf(l) + 1, q = progress.quizzes[l.id];
  return `<a class="lesson-item ${lessonDone(l.id) ? 'done' : ''}" href="#/lesson/${l.id}"><span class="num">${lessonDone(l.id) ? I.check.replace('<svg', '<svg width="22" height="22"') : i}</span><span class="meta"><b>${esc(L(l.title))}</b><small>${esc(L(l.unit))}</small></span><span class="stars">${stars(q?.best)}</span></a>`;
}
page('study', (v) => {
  const units = []; DATA.lessons.forEach(l => { const u = L(l.unit); if (!units.includes(u)) units.push(u); });
  const done = DATA.lessons.filter(l => lessonDone(l.id)).length;
  v.innerHTML = `<div class="page-head"><h1>${t('cardStudy')}</h1></div>
  <div class="hero"><div class="mascot" style="width:72px">${mascotSVG(done ? 'cheer' : 'happy')}</div><div style="flex:1"><b>${done} ${t('of')} ${DATA.lessons.length} ${t('lessonsDone')}</b><div class="progress-bar" style="margin-top:.4rem"><i style="width:${done / DATA.lessons.length * 100}%"></i></div></div></div>
  ${units.map(u => `<div class="section-title"><h2>${esc(u)}</h2></div>${DATA.lessons.filter(l => L(l.unit) === u).map(lessonItem).join('')}`).join('')}`;
});
page('lesson', (v, id) => {
  const l = DATA.lessons.find(x => x.id === id); if (!l) { location.hash = '#/study'; return; }
  const idx = DATA.lessons.indexOf(l), next = DATA.lessons[idx + 1], prev = DATA.lessons[idx - 1];
  const draw = () => {
    const [kind, ref] = l.ref.split(':');
    let content = '';
    if (kind === 'sys') {
      const s = DATA.sys[ref];
      content = [['whatIs', s.intro], ['tissuesOf', s.tissues], ['cells', s.cells], ['relations', s.relations]].map(([k, o]) => `<div class="card content-block"><h3>${t(k)}</h3>${rich(LV(o))}${srcButton(s.src)}</div>`).join('')
        + `<div class="card"><h3>${t('organs')}</h3><div class="tags">${s.organs.filter(o => DATA.parts[o]).map(o => `<button class="tag" style="--c:${s.color}" data-part="${o}">${esc(L(DATA.parts[o].n))}</button>`).join('')}</div><a class="btn small" href="#/system/${ref}">${I.cube}${t('inThe3D')}</a></div>`;
    } else {
      const tp = DATA.topic[ref]; const secs = l.sections ? tp.sections.filter((_, i) => l.sections.includes(i)) : tp.sections;
      content = secs.map(sc => `<div class="card content-block"><h3>${esc(L(sc.h))}</h3>${rich(LV(sc.t))}${sc.parts ? `<div class="tags">${sc.parts.filter(p => DATA.parts[p]).map(p => `<button class="tag" data-part="${p}">${esc(L(DATA.parts[p].n))}</button>`).join('')}</div>` : ''}${sc.table ? tableHTML(sc.table) : ''}${sc.note ? `<div class="note">${esc(L(sc.note))}</div>` : ''}${srcButton(sc.src || tp.src)}</div>`).join('')
        + `<a class="btn small ghost" href="${ref === 'blood' ? '#/blood' : ref === 'division' ? '#/division' : '#/topic/' + ref}" style="margin-bottom:1rem">${I.cube}${t('inThe3D')}</a>`;
    }
    v.innerHTML = `<div class="page-head"><a class="icon-btn" href="#/study" aria-label="${t('back')}">${I.back.replace('<svg', '<svg class="flipx"')}</a><h1>${esc(L(l.title))}<div style="font-size:.8rem;color:var(--muted)">${t('lesson')} ${idx + 1} • ${esc(L(l.unit))}</div></h1>${levelSwitch()}</div>
      ${content}
      <div class="q-card" style="text-align:center"><div class="mascot" style="width:70px;margin:0 auto">${mascotSVG('think')}</div><h3>${t('quiz')}</h3><p class="lead">${l.quiz.length} • ${t('mcq')} / ${t('why')} / ${t('whatIf')}</p><a class="btn" href="#/quiz/${l.id}">${t('startQuiz')}</a></div>
      <div style="display:flex;justify-content:space-between;gap:.5rem;margin-bottom:1rem">${prev ? `<a class="btn small ghost" href="#/lesson/${prev.id}">${t('prev')}</a>` : '<span></span>'}${next ? `<a class="btn small ghost" href="#/lesson/${next.id}">${t('next')}</a>` : ''}</div>`;
    bindCommon(v, draw);
  };
  draw();
});
page('quiz', (v, id) => {
  const l = DATA.lessons.find(x => x.id === id); if (!l) { location.hash = '#/study'; return; }
  let qi = 0, score = 0, answered = false; const total = l.quiz.filter(q => q.type === 'mcq').length;
  const typeName = { mcq: t('mcq'), why: t('why'), whatif: t('whatIf') };
  const draw = () => {
    if (qi >= l.quiz.length) return finish();
    const q = l.quiz[qi]; answered = false;
    v.innerHTML = `<div class="page-head"><a class="icon-btn" href="#/lesson/${l.id}" aria-label="${t('back')}">${I.back.replace('<svg', '<svg class="flipx"')}</a><h1>${t('quiz')}</h1><span class="chip">${qi + 1} / ${l.quiz.length}</span></div>
    <div class="progress-bar" style="margin-bottom:1rem"><i style="width:${qi / l.quiz.length * 100}%"></i></div>
    <div class="q-card"><div class="q-type">${typeName[q.type]}</div><h3>${esc(L(q.q))}</h3>
      ${q.type === 'mcq' ? L(q.o).map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('') : `<button class="btn ghost" id="showAns">${t('showAnswer')}</button>`}
      <div id="qEx"></div></div>
    <div style="display:flex;gap:.8rem;align-items:center"><div class="mascot" id="qMascot" style="width:64px">${mascotSVG('happy')}</div><div class="bubble hidden" id="qBubble"></div><span style="flex:1"></span><button class="btn hidden" id="qNext">${qi + 1 < l.quiz.length ? t('next') : t('finish')}</button></div>`;
    const ex = v.querySelector('#qEx'), nx = v.querySelector('#qNext');
    const cheer = (ok) => { const m = v.querySelector('#qMascot'); m.innerHTML = mascotSVG(ok ? 'cheer' : 'think'); m.classList.remove('cheer'); void m.offsetWidth; if (ok) m.classList.add('cheer'); const b = v.querySelector('#qBubble'); b.textContent = pick(t(ok ? 'goodJob' : 'tryAgain')); b.classList.remove('hidden'); };
    if (q.type === 'mcq') v.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      if (answered) return; answered = true; const i = +b.dataset.i, ok = i === q.a;
      if (ok) score++; b.classList.add(ok ? 'right' : 'wrong'); v.querySelectorAll('.opt')[q.a].classList.add('right');
      ex.innerHTML = `<div class="explain"><b>${ok ? t('correct') : t('wrong')}</b>${rich(L(q.ex))}</div>`; nx.classList.remove('hidden'); cheer(ok); sfx(ok ? 'right' : 'wrong'); buzz(ok ? 15 : 40);
    });
    else v.querySelector('#showAns').onclick = (e) => { e.target.remove(); ex.innerHTML = `<div class="explain"><b>${t('answer')}:</b>${rich(L(q.ans))}</div>`; nx.classList.remove('hidden'); cheer(true); sfx('pop'); };
    nx.onclick = () => { qi++; draw(); };
  };
  const finish = () => {
    const r = total ? score / total : 1; const prevQ = progress.quizzes[l.id] || {};
    progress.quizzes[l.id] = { best: Math.max(prevQ.best || 0, r), last: r, at: Date.now() }; progress.lessons[l.id] = Date.now(); saveProgress(); awardBadges();
    sfx('win');
    v.innerHTML = `<div class="q-card" style="text-align:center"><div class="mascot cheer" style="width:110px;margin:0 auto">${mascotSVG('cheer')}</div><h2>${t('yourScore')}: ${score} / ${total}</h2><div class="stars" style="font-size:2rem">${stars(r)}</div><p>${pick(t(r >= .6 ? 'goodJob' : 'tryAgain'))}</p>
      <div style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap"><a class="btn ghost" href="#/quiz/${l.id}" id="again">${t('retry')}</a>${DATA.lessons[DATA.lessons.indexOf(l) + 1] ? `<a class="btn" href="#/lesson/${DATA.lessons[DATA.lessons.indexOf(l) + 1].id}">${t('next')}</a>` : `<a class="btn" href="#/progress">${t('progress')}</a>`}</div></div>`;
    v.querySelector('#again').onclick = (e) => { e.preventDefault(); qi = 0; score = 0; draw(); };
  };
  draw();
});

// ============ PROGRESS & BADGES ============
const BADGES = [
  { id: 'first', ic: '🌱', n: { ar: 'أول خطوة', en: 'First step' }, d: { ar: 'خلّص أول درس', en: 'Finish your first lesson' }, ok: () => Object.keys(progress.lessons).length >= 1 },
  { id: 'cell', ic: '🧫', n: { ar: 'صاحب الخلية', en: 'Cell buddy' }, d: { ar: 'خلّص دروس الخلية والوراثة', en: 'Finish the cell & genetics unit' }, ok: () => unitDone(0) },
  { id: 'tissue', ic: '🧵', n: { ar: 'خبير الأنسجة', en: 'Tissue expert' }, d: { ar: 'خلّص درس الأنسجة', en: 'Finish the tissues unit' }, ok: () => unitDone(1) },
  { id: 'organs', ic: '🫀', n: { ar: 'عارف الأعضاء', en: 'Organ explorer' }, d: { ar: 'خلّص وحدة الأعضاء والدم', en: 'Finish the organs & blood unit' }, ok: () => unitDone(2) },
  { id: 'systems', ic: '🧠', n: { ar: 'سيد الأجهزة', en: 'Systems master' }, d: { ar: 'خلّص كل الأجهزة', en: 'Finish all body systems' }, ok: () => unitDone(3) },
  { id: 'perfect', ic: '💯', n: { ar: 'العلامة الكاملة', en: 'Perfect score' }, d: { ar: 'جيب الدرجة النهائية في اختبار', en: 'Get full marks on a quiz' }, ok: () => Object.values(progress.quizzes).some(q => q.best >= 1) },
  { id: 'explorer', ic: '🔍', n: { ar: 'مستكشف فضولي', en: 'Curious explorer' }, d: { ar: 'افتح 25 جزء مختلف', en: 'Open 25 different parts' }, ok: () => Object.keys(progress.seen).filter(k => k.startsWith('part:')).length >= 25 },
  { id: 'streak', ic: '🔥', n: { ar: 'مواظب', en: 'On a streak' }, d: { ar: 'افتح التطبيق 3 أيام ورا بعض', en: 'Open the app 3 days in a row' }, ok: () => (progress.streak || 0) >= 3 },
  { id: 'all', ic: '🏆', n: { ar: 'بطل Zoom In', en: 'Zoom In champion' }, d: { ar: 'خلّص كل الدروس', en: 'Finish every lesson' }, ok: () => DATA.lessons.every(l => progress.lessons[l.id]) },
];
function unitDone(n) { const units = [...new Set(DATA.lessons.map(l => l.unit.en))]; const u = units[n]; return !!u && DATA.lessons.filter(l => l.unit.en === u).every(l => progress.lessons[l.id]); }
function awardBadges() { BADGES.forEach(b => { if (!progress.badges[b.id] && b.ok()) { progress.badges[b.id] = Date.now(); saveProgress(); setTimeout(() => toast(`${b.ic} ${L(b.n)}`), 600); } }); }
page('progress', (v) => {
  awardBadges();
  const done = DATA.lessons.filter(l => lessonDone(l.id)).length, qs = Object.values(progress.quizzes);
  const avg = qs.length ? Math.round(qs.reduce((a, q) => a + q.best, 0) / qs.length * 100) : 0;
  const starsTotal = DATA.lessons.reduce((a, l) => a + (stars(progress.quizzes[l.id]?.best).match(/★/g) || []).length, 0);
  v.innerHTML = `<div class="page-head"><h1>${t('cardProgress')}</h1></div>
  <div class="hero"><div class="mascot" style="width:84px">${mascotSVG(done ? 'cheer' : 'happy')}</div><div class="grid" style="flex:1;grid-template-columns:repeat(3,1fr);gap:.5rem;text-align:center">
    <div class="bubble"><b style="font-size:1.4rem">${done}/${DATA.lessons.length}</b><small>${t('lessonsDone')}</small></div>
    <div class="bubble"><b style="font-size:1.4rem">${avg}%</b><small>${t('bestScore')}</small></div>
    <div class="bubble"><b style="font-size:1.4rem;color:#ffb400">★ ${starsTotal}</b><small>${t('quiz')}</small></div></div></div>
  <div class="section-title"><h2>${t('badges')}</h2></div>
  <div class="badges">${BADGES.map(b => `<div class="badge ${progress.badges[b.id] ? 'got' : ''}"><div class="b-ic">${b.ic}</div>${esc(L(b.n))}<small>${esc(L(b.d))}</small></div>`).join('')}</div>
  <div class="section-title"><h2>${t('lessons')}</h2></div>${DATA.lessons.map(lessonItem).join('')}`;
});

// ============ SEARCH ============
function norm(s) { return String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }
page('search', (v, q0 = '') => {
  v.innerHTML = `<div class="page-head"><h1>${t('search')}</h1></div>
  <form class="search-box" id="sForm" role="search">${I.search}<input type="search" id="sQ" value="${esc(q0)}" placeholder="${t('searchPh')}" aria-label="${t('search')}" autofocus></form>
  <div id="sChips" class="tags">${DATA.systems.map(s => `<a class="tag" style="--c:${s.color}" href="#/system/${s.id}">${esc(L(s.name))}</a>`).join('')}<a class="tag" style="--c:#e53950" href="#/blood">${t('blood')}</a></div>
  <div id="sRes"></div>`;
  const idx = [];
  Object.entries(DATA.parts).forEach(([id, p]) => idx.push({ k: 'part', id, title: L(p.n), sub: other(p.n), hay: norm([p.n.ar, p.n.en, p.d?.ar, p.d?.en, p.e?.ar, p.e?.en].join(' ')) }));
  DATA.systems.forEach(s => idx.push({ k: 'sys', id: s.id, title: L(s.name), sub: other(s.name), hay: norm([s.name.ar, s.name.en, s.intro?.n?.ar, s.intro?.n?.en].join(' ')), href: '#/system/' + s.id }));
  DATA.topics.forEach(tp => idx.push({ k: 'topic', id: tp.id, title: L(tp.title), sub: other(tp.title), hay: norm([tp.title.ar, tp.title.en, ...(tp.sections || []).flatMap(s => [s.h?.ar, s.h?.en])].join(' ')), href: tp.id === 'blood' ? '#/blood' : tp.id === 'division' ? '#/division' : '#/topic/' + tp.id }));
  DATA.lessons.forEach(l => idx.push({ k: 'lesson', id: l.id, title: L(l.title), sub: t('lesson'), hay: norm([l.title.ar, l.title.en].join(' ')), href: '#/lesson/' + l.id }));
  const run = () => {
    const q = norm(v.querySelector('#sQ').value.trim()), out = v.querySelector('#sRes');
    if (!q) { out.innerHTML = ''; return; }
    const words = q.split(/\s+/);
    const res = idx.map(x => ({ x, sc: words.every(w => x.hay.includes(w)) ? (norm(x.title).includes(q) ? 2 : 1) : 0 })).filter(r => r.sc).sort((a, b) => b.sc - a.sc).slice(0, 40);
    out.innerHTML = res.length ? `<h3>${t('results')} (${res.length})</h3>` + res.map(({ x }) => x.k === 'part'
      ? `<button class="lesson-item" style="width:100%;border:none;text-align:start;cursor:pointer" data-part="${x.id}"><span class="num">${SYS_ICON[DATA.parts[x.id].s] ? SYS_ICON[DATA.parts[x.id].s].replace('<svg', '<svg width="22" height="22"') : '•'}</span><span class="meta"><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></span></button>`
      : `<a class="lesson-item" href="${x.href}"><span class="num">${x.k === 'sys' ? SYS_ICON[x.id].replace('<svg', '<svg width="22" height="22"') : x.k === 'lesson' ? I.book.replace('<svg', '<svg width="22" height="22"') : I.layers.replace('<svg', '<svg width="22" height="22"')}</span><span class="meta"><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></span></a>`).join('')
      : `<div class="hero"><div class="mascot" style="width:64px">${mascotSVG('think')}</div><p>${t('noResults')}</p></div>`;
    bindCommon(out);
  };
  v.querySelector('#sQ').oninput = run; v.querySelector('#sForm').onsubmit = e => { e.preventDefault(); run(); };
  run(); setTimeout(() => v.querySelector('#sQ').focus(), 100);
});

// ============ SETTINGS ============
page('settings', (v) => {
  const draw = () => {
    v.innerHTML = `<div class="page-head"><h1>${I.gear.replace('<svg', '<svg width="28" height="28" style="vertical-align:middle;color:var(--primary)"')} ${t('settings')}</h1></div>
    <div class="card">
      <div class="set-row"><div class="lbl2">${I.globe.replace('<svg', '<svg width="20" height="20" style="vertical-align:middle"')} ${t('language')}</div><div class="seg"><button data-set="lang:ar" class="${settings.lang === 'ar' ? 'on' : ''}">العربية</button><button data-set="lang:en" class="${settings.lang === 'en' ? 'on' : ''}">English</button></div></div>
      <div class="set-row"><div class="lbl2">${t('mode')}</div><div class="seg"><button data-set="mode:light" class="${settings.mode === 'light' ? 'on' : ''}">${I.sun.replace('<svg', '<svg width="18" height="18" style="vertical-align:middle"')} ${t('lightMode')}</button><button data-set="mode:dark" class="${settings.mode === 'dark' ? 'on' : ''}">${I.moon.replace('<svg', '<svg width="18" height="18" style="vertical-align:middle"')} ${t('darkMode')}</button></div></div>
      <div class="set-row"><div class="lbl2">${t('level')}<small>${t('levelHint')[settings.level]}</small></div>${levelSwitch()}</div>
      <div class="set-row"><div class="lbl2">${t('textSize')}</div><div class="seg"><button data-set="size:s" class="${settings.size === 's' ? 'on' : ''}">${t('sizeS')}</button><button data-set="size:m" class="${settings.size === 'm' ? 'on' : ''}">${t('sizeM')}</button><button data-set="size:l" class="${settings.size === 'l' ? 'on' : ''}">${t('sizeL')}</button></div></div>
      <div class="set-row"><div class="lbl2">${t('sounds')}<small>${t('soundsHint')}</small></div><button class="switch ${settings.sound ? 'on' : ''}" data-tog="sound" role="switch" aria-checked="${settings.sound}" aria-label="${t('sounds')}"></button></div>
      <div class="set-row"><div class="lbl2">${t('vibration')}</div><button class="switch ${settings.vibrate ? 'on' : ''}" data-tog="vibrate" role="switch" aria-checked="${settings.vibrate}" aria-label="${t('vibration')}"></button></div>
      <div class="set-row"><div class="lbl2">${t('labels')}</div><button class="switch ${settings.labels ? 'on' : ''}" data-tog="labels" role="switch" aria-checked="${settings.labels}" aria-label="${t('labels')}"></button></div>
    </div>
    <div class="card"><h3>${I.palette.replace('<svg', '<svg width="22" height="22" style="vertical-align:middle;color:var(--primary)"')} ${t('theme')}</h3>
      <div class="theme-grid">${THEMES.map(th => `<button class="theme-card ${settings.theme === th.id ? 'on' : ''}" data-set="theme:${th.id}"><div class="sw" style="background:linear-gradient(135deg,${th.sw[0]},${th.sw[1]})">${th.sw.map(c => `<i style="background:${c}"></i>`).join('')}</div>${esc(L(th.name))}</button>`).join('')}</div></div>
    <div class="card"><h3>${I.type.replace('<svg', '<svg width="22" height="22" style="vertical-align:middle;color:var(--primary)"')} ${t('font')}</h3>
      <div class="font-grid">${FONTS.map(f => `<button class="font-card ${settings.font === f.id ? 'on' : ''}" data-set="font:${f.id}"><div class="sample" style="font-family:${f.id === 'auto' ? 'var(--font-ui)' : `'${f.fam}'`}">${settings.lang === 'ar' && f.id !== 'fredoka' ? 'زووم إن' : 'Zoom In'} Aa</div><div class="nm">${esc(L(f.name))}</div></button>`).join('')}</div></div>
    <div class="card">
      <div class="set-row"><a href="#/install" class="lbl2" style="text-decoration:none;color:inherit">${I.download.replace('<svg', '<svg width="20" height="20" style="vertical-align:middle"')} ${t('install')}</a></div>
      <div class="set-row"><a href="#/sources" class="lbl2" style="text-decoration:none;color:inherit">${I.link.replace('<svg', '<svg width="20" height="20" style="vertical-align:middle"')} ${t('sources')}</a></div>
      <div class="set-row"><a href="#/about" class="lbl2" style="text-decoration:none;color:inherit">${I.info.replace('<svg', '<svg width="20" height="20" style="vertical-align:middle"')} ${t('about')}</a></div>
      <div class="set-row"><div class="lbl2">${t('resetProgress')}</div><button class="btn small ghost" id="rsP" style="color:var(--danger)">${t('resetProgress')}</button></div>
    </div>`;
    v.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { const [k, val] = b.dataset.set.split(':'); set(k, val); applySettings(); if (k === 'lang') renderNav(); sfx('tap'); draw(); });
    v.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => { const k = b.dataset.tog; set(k, !settings[k]); sfx('tap'); draw(); });
    v.querySelector('#rsP').onclick = () => { if (confirm(t('resetConfirm'))) { resetProgress(); toast(t('done')); } };
    bindCommon(v, draw);
  };
  draw();
});

// ============ SOURCES / ABOUT / INSTALL ============
page('sources', (v) => {
  const groups = {}; Object.entries(DATA.sources).forEach(([id, s]) => (groups[s.org] ||= []).push(s));
  v.innerHTML = `<div class="page-head"><h1>${t('sources')}</h1></div>
  <div class="card"><p>${esc(L(DATA.ui[settings.lang].sourcesIntro ? { ar: DATA.ui.ar.sourcesIntro, en: DATA.ui.en.sourcesIntro } : ''))}</p></div>
  ${Object.entries(groups).map(([org, list]) => `<div class="card"><h3>${esc(org)}</h3><ul>${list.map(s => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join('')}</ul></div>`).join('')}`;
});
page('about', (v) => {
  v.innerHTML = `<div class="page-head"><h1>${t('about')}</h1></div>
  <div class="card" style="text-align:center"><img src="icons/icon.svg" alt="" width="96" height="96" style="border-radius:24px"><div><span class="wordmark big"><span class="z">Z</span><span class="o"></span><span class="o"></span><span class="m">m</span><span class="sp"></span><span class="z">In</span></span></div><p class="lead">${t('tagline')}</p><span class="chip">${t('version')} ${APP_VERSION}</span></div>
  <div class="card content-block"><p>${esc(DATA.ui[settings.lang].aboutText || '')}</p>
    <ul><li>${t('aboutModels')}</li><li>${t('threeCredit')}</li><li>${t('fontsCredit')}</li><li>${t('privacy')}</li><li>${t('disclaimer')}</li></ul>
    <a class="btn small" href="#/sources">${I.link}${t('sources')}</a></div>`;
});
const phone = (inner, bar = '') => `<svg viewBox="0 0 96 150" class="shot"><rect x="3" y="3" width="90" height="144" rx="16" fill="var(--surface)" stroke="var(--muted)" stroke-width="3"/><rect x="34" y="8" width="28" height="5" rx="2.5" fill="var(--line)"/>${bar}${inner}</svg>`;
page('install', (v) => {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const canPrompt = !!install.evt;
  const aStep = [
    [phone('<rect x="10" y="18" width="76" height="12" rx="6" fill="var(--line)"/><circle cx="78" cy="24" r="6" fill="var(--primary)"/><circle cx="78" cy="21" r="1.2" fill="#fff"/><circle cx="78" cy="24" r="1.2" fill="#fff"/><circle cx="78" cy="27" r="1.2" fill="#fff"/>'), { ar: 'افتح اللينك في Chrome ودوس على النقط التلاتة ⋮ فوق.', en: 'Open the link in Chrome and tap the three dots ⋮ at the top.' }],
    [phone('<rect x="30" y="20" width="58" height="80" rx="8" fill="var(--surface2)" stroke="var(--line)"/><rect x="36" y="30" width="46" height="8" rx="4" fill="var(--line)"/><rect x="36" y="44" width="46" height="10" rx="5" fill="var(--primary)"/><rect x="36" y="60" width="46" height="8" rx="4" fill="var(--line)"/>'), { ar: 'اختار "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".', en: 'Choose "Install app" or "Add to Home screen".' }],
    [phone('<rect x="16" y="40" width="64" height="60" rx="10" fill="var(--surface2)" stroke="var(--line)"/><image href="icons/icon-96.png" x="36" y="48" width="24" height="24"/><rect x="24" y="80" width="22" height="10" rx="5" fill="var(--line)"/><rect x="50" y="80" width="22" height="10" rx="5" fill="var(--primary)"/>'), { ar: 'دوس "تثبيت". الأيقونة هتظهر على الشاشة وهيفتح شاشة كاملة.', en: 'Tap "Install". The icon appears on your home screen and opens full-screen.' }],
  ];
  const iStep = [
    [phone('<rect x="10" y="128" width="76" height="14" rx="4" fill="var(--surface2)"/><path d="M48 131v8M44.5 134.5 48 131l3.5 3.5" stroke="var(--primary)" stroke-width="2" fill="none"/><rect x="43" y="135" width="10" height="7" rx="1.5" stroke="var(--primary)" stroke-width="1.6" fill="none"/>'), { ar: 'افتح اللينك في Safari ودوس زرار المشاركة (المربع اللي فيه سهم).', en: 'Open the link in Safari and tap the Share button (square with an arrow).' }],
    [phone('<rect x="10" y="60" width="76" height="80" rx="10" fill="var(--surface2)"/><rect x="16" y="70" width="64" height="12" rx="6" fill="var(--line)"/><rect x="16" y="88" width="64" height="12" rx="6" fill="var(--primary)"/><path d="M24 94h6M27 91v6" stroke="#fff" stroke-width="2"/><rect x="16" y="106" width="64" height="12" rx="6" fill="var(--line)"/>'), { ar: 'انزل لتحت واختار "إضافة إلى الشاشة الرئيسية" Add to Home Screen.', en: 'Scroll down and choose "Add to Home Screen".' }],
    [phone('<image href="icons/icon-96.png" x="14" y="24" width="20" height="20"/><rect x="40" y="24" width="20" height="20" rx="5" fill="var(--line)"/><rect x="66" y="24" width="20" height="20" rx="5" fill="var(--line)"/><text x="12" y="54" font-size="7" fill="var(--text)">Zoom In</text>'), { ar: 'دوس "إضافة" Add فوق. افتحه من الأيقونة وهيشتغل شاشة كاملة ومن غير نت.', en: 'Tap "Add". Open it from the icon: full-screen and offline.' }],
  ];
  const steps = (arr) => `<div class="steps">${arr.map(([img, txt], i) => `<div class="step">${img}<span class="n">${i + 1}</span><span>${esc(L(txt))}</span></div>`).join('')}</div>`;
  v.innerHTML = `<div class="page-head"><h1>${t('installTitle')}</h1></div>
  ${install.standalone ? `<div class="hero"><div class="mascot" style="width:70px">${mascotSVG('cheer')}</div><b>${t('installed')}</b></div>` : ''}
  <div class="card" style="text-align:center"><img src="icons/icon-192.png" width="88" height="88" alt="" style="border-radius:22px"><p class="lead">${esc(DATA.ui[settings.lang].installWhy || '')}</p>
    <button class="btn" id="doInstall" ${canPrompt ? '' : 'hidden'}>${I.download}${t('installBtn')}</button></div>
  <div class="seg" style="margin-bottom:.8rem"><button data-os="a" class="${ios ? '' : 'on'}">🤖 ${t('android')}</button><button data-os="i" class="${ios ? 'on' : ''}">🍎 ${t('iphone')}</button></div>
  <div class="card" id="osSteps">${steps(ios ? iStep : aStep)}</div>`;
  const b = v.querySelector('#doInstall');
  b.onclick = async () => { if (!install.evt) return; install.evt.prompt(); await install.evt.userChoice; install.evt = null; b.hidden = true; };
  const onAvail = () => { b.hidden = false; }; document.addEventListener('zi-installable', onAvail); onLeave(() => document.removeEventListener('zi-installable', onAvail));
  v.querySelectorAll('[data-os]').forEach(x => x.onclick = () => { v.querySelectorAll('[data-os]').forEach(y => y.classList.toggle('on', y === x)); v.querySelector('#osSteps').innerHTML = steps(x.dataset.os === 'i' ? iStep : aStep); });
});
