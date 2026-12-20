// Zoom In: app shell, router and pages.
import { I, SYS_ICON } from './icons.js';
import { mascotSVG } from './mascot.js';
import { settings, progress, set, saveProgress, markSeen, resetProgress } from './store.js';
import { sfx, buzz } from './sound.js';

export const APP_VERSION = '1.0.0';
const $ = (s, r = document) => r.querySelector(s);
const view = $('#view');
const LEVELS = ['easy', 'normal', 'hard', 'expert'];
export const DATA = {};
let cleanup = [];

// ---------- i18n ----------
export const t = (k) => { const v = DATA.ui?.[settings.lang]?.[k]; return v ?? DATA.ui?.en?.[k] ?? k; };
export const L = (o) => o == null ? '' : typeof o === 'string' ? o : (o[settings.lang] ?? o.en ?? o.ar ?? '');
export const other = (o) => o == null ? '' : (settings.lang === 'ar' ? o.en : o.ar) || '';
// level text: {e,n,h,x} each {ar,en}
export const LV = (o, lv = settings.level) => { if (!o) return ''; const k = { easy: 'e', normal: 'n', hard: 'h', expert: 'x' }[lv]; return L(o[k] ?? o.n ?? o.e); };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// rich text: paragraphs separated by \n, "- " bullets, **bold**
export function rich(s) {
  if (!s) return '';
  const lines = String(s).split('\n'); let out = '', inList = false;
  for (const ln of lines) {
    const b = ln.trim(); if (!b) continue;
    const fmt = esc(b.replace(/^- /, '')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    if (b.startsWith('- ')) { if (!inList) { out += '<ul>'; inList = true; } out += `<li>${fmt}</li>`; }
    else { if (inList) { out += '</ul>'; inList = false; } out += `<p>${fmt}</p>`; }
  }
  return out + (inList ? '</ul>' : '');
}

// ---------- data ----------
async function loadData() {
  const files = ['ui', 'systems', 'topics', 'lessons', 'sources', 'parts-body', 'parts-cell'];
  await Promise.all(files.map(async f => { DATA[f] = await (await fetch(`content/${f}.json`)).json(); }));
  DATA.parts = Object.assign({}, DATA['parts-body'], DATA['parts-cell']);
  DATA.sys = Object.fromEntries(DATA.systems.map(s => [s.id, s]));
  DATA.topic = Object.fromEntries(DATA.topics.map(s => [s.id, s]));
}

// ---------- look & feel ----------
function applySettings() {
  const d = document.documentElement;
  d.lang = settings.lang; d.dir = settings.lang === 'ar' ? 'rtl' : 'ltr';
  d.dataset.theme = settings.theme; d.dataset.mode = settings.mode; d.dataset.size = settings.size;
  if (settings.font && settings.font !== 'auto') d.dataset.font = settings.font; else delete d.dataset.font;
  const bg = getComputedStyle(d).getPropertyValue('--bg').trim();
  document.querySelector('meta[name="theme-color"]').setAttribute('content', bg || '#f6fbff');
  $('#langBtn').textContent = settings.lang === 'ar' ? 'EN' : 'ع';
}
export const THEMES = [
  { id: 'classic', name: { ar: 'الأساسي', en: 'Classic' }, sw: ['#2f6fec', '#14b8b0', '#ffffff'] },
  { id: 'candy', name: { ar: 'كاندي (بناتي)', en: 'Candy (girly)' }, sw: ['#ff7ab8', '#b99bff', '#ffb38a'] },
  { id: 'blossom', name: { ar: 'وردي', en: 'Blossom' }, sw: ['#f0508a', '#ff8fb5', '#ffe0eb'] },
  { id: 'lavender', name: { ar: 'لافندر', en: 'Lavender' }, sw: ['#8b6cf0', '#c3a8ff', '#ff9cc9'] },
  { id: 'peach', name: { ar: 'خوخي', en: 'Peach' }, sw: ['#f27a54', '#ffb38a', '#ff8fb5'] },
  { id: 'mint', name: { ar: 'نعناعي', en: 'Mint' }, sw: ['#1fa67a', '#7fdcc0', '#ffb3c7'] },
  { id: 'galaxy', name: { ar: 'مجرّة', en: 'Galaxy' }, sw: ['#6c7bff', '#2fd3c6', '#ff7ab8'] },
];
export const FONTS = [
  { id: 'auto', fam: 'inherit', name: { ar: 'خط الثيم', en: 'Theme font' } },
  { id: 'cairo', fam: 'Cairo', name: { ar: 'القاهرة', en: 'Cairo' } },
  { id: 'baloo', fam: 'Baloo Bhaijaan 2', name: { ar: 'بالو (كيوت)', en: 'Baloo (cute)' } },
  { id: 'lemonada', fam: 'Lemonada', name: { ar: 'ليمونادة (مرح)', en: 'Lemonada (playful)' } },
  { id: 'readex', fam: 'Readex Pro', name: { ar: 'ريدكس (ناعم)', en: 'Readex (soft)' } },
  { id: 'tajawal', fam: 'Tajawal', name: { ar: 'تجوّل', en: 'Tajawal' } },
  { id: 'messiri', fam: 'El Messiri', name: { ar: 'المسيري (أنيق)', en: 'El Messiri (elegant)' } },
  { id: 'changa', fam: 'Changa', name: { ar: 'شنجا (عصري)', en: 'Changa (modern)' } },
  { id: 'fredoka', fam: 'Fredoka', name: { ar: 'فريدوكا (للإنجليزي)', en: 'Fredoka (rounded)' } },
];

// ---------- toast / sheet ----------
let toastT;
export function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2400); }
export function openSheet(html, onMount) {
  const sh = $('#sheet'); sh.innerHTML = `<div class="grab"></div>${html}`; sh.classList.add('open'); $('#scrim').classList.add('show');
  sh.scrollTop = 0; sh.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheet); onMount && onMount(sh);
  let y0 = null; sh.ontouchstart = e => { y0 = sh.scrollTop <= 0 ? e.touches[0].clientY : null; };
  sh.ontouchend = e => { if (y0 != null && e.changedTouches[0].clientY - y0 > 90) closeSheet(); };
}
export function closeSheet() { $('#sheet').classList.remove('open'); if (!$('#sidebar').classList.contains('open')) $('#scrim').classList.remove('show'); }

// ---------- sources ----------
export function srcButton(ids) {
  if (!ids || !ids.length) return '';
  const items = ids.map(id => DATA.sources[id]).filter(Boolean);
  if (!items.length) return '';
  return `<button class="src-btn" data-src="${ids.join(',')}">${I.link}<span>${t('source')}</span></button>`;
}
function bindSources(root) {
  root.querySelectorAll('[data-src]').forEach(b => b.onclick = () => {
    const nx = b.nextElementSibling;
    if (nx && nx.classList.contains('src-list')) { nx.remove(); return; }
    const list = document.createElement('div'); list.className = 'src-list';
    list.innerHTML = b.dataset.src.split(',').map(id => DATA.sources[id]).filter(Boolean).map(s => `<div>• <a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a> <span class="chip">${esc(s.org)}</span></div>`).join('');
    b.after(list);
  });
}

// ---------- level switch ----------
export function levelSwitch() {
  return `<div class="levels" role="radiogroup" aria-label="${t('level')}">${LEVELS.map(l => `<button role="radio" aria-checked="${settings.level === l}" class="${settings.level === l ? 'on' : ''}" data-level="${l}" title="${esc(t('levelHint')[l])}">${t('levels')[l]}</button>`).join('')}</div>`;
}
function bindLevels(root, rerender) {
  root.querySelectorAll('[data-level]').forEach(b => b.onclick = () => { set('level', b.dataset.level); sfx('tap'); rerender(); toast(`${t('level')}: ${t('levels')[b.dataset.level]} — ${t('levelHint')[b.dataset.level]}`); });
}

// ---------- part info sheet ----------
export function partInfoHTML(id) {
  const p = DATA.parts[id]; if (!p) return '';
  const lv = settings.level; const sys = DATA.sys[p.s];
  const sec = (k, txt) => txt ? `<div class="sec"><h4>${t(k)}</h4>${rich(txt)}</div>` : '';
  let body = '';
  if (lv === 'easy') body = sec('simple', L(p.e));
  else {
    body = sec('definition', L(p.d)) + sec('structure', L(p.st)) + sec('function', L(p.f));
    if (lv === 'hard' || lv === 'expert') body += sec('detail', L(p.h));
    if (lv === 'expert') body += sec('expertNote', L(p.x));
  }
  return `<div class="sheet-head"><div style="flex:1"><h2>${esc(L(p.n))}</h2><div class="en-name">${esc(other(p.n))}</div></div><button class="icon-btn" data-close aria-label="${t('close')}">${I.close}</button></div>
  <div style="display:flex;gap:.4rem;flex-wrap:wrap;margin:.5rem 0">${sys ? `<span class="chip"><span class="badge-dot" style="--c:${sys.color}"></span>${esc(L(sys.name))}</span>` : ''}${levelSwitch()}</div>
  <div class="content-block">${body}</div>${srcButton(p.src)}`;
}
export function showPart(id, extraButtons = '') {
  if (!DATA.parts[id]) return;
  markSeen('part:' + id); sfx('pop');
  const render = () => openSheet(partInfoHTML(id) + (extraButtons ? `<div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.9rem">${extraButtons}</div>` : ''), sh => { bindSources(sh); bindLevels(sh, render); sh.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', closeSheet)); });
  render();
}
export function partButtons(id) {
  const p = DATA.parts[id]; if (!p) return '';
  let b = '';
  if (p.z) b += `<a class="btn small" href="#/zoom/${id}">${I.zoom}${t('zoomInside')}</a>`;
  if (p.s && DATA.sys[p.s]) b += `<a class="btn small ghost" href="#/system/${p.s}">${t('openSystem')}</a>`;
  if (p.topic && DATA.topic[p.topic]) b += `<a class="btn small ghost" href="#/topic/${p.topic}">${t('openPage')}</a>`;
  return b;
}

// ---------- shell: nav, sidebar ----------
function renderNav() {
  const items = [['home', I.home, '#/home'], ['explore', I.cube, '#/explore'], ['study', I.book, '#/study'], ['blood', I.drop, '#/blood'], ['progress', I.chart, '#/progress']];
  $('#bottomnav').innerHTML = items.map(([k, ic, h]) => `<a href="${h}" data-nav="${k}">${ic}<span>${t(k)}</span></a>`).join('');
  $('#menuBtn').innerHTML = I.menu; $('#menuBtn').setAttribute('aria-label', t('menu'));
  $('#searchBtn').innerHTML = I.search; $('#searchBtn').setAttribute('aria-label', t('search'));
}
function sysChip(s) { return `<a class="sys-chip" style="--c:${s.color}" href="#/system/${s.id}"><span class="ic">${SYS_ICON[s.id] || ''}</span>${esc(L(s.name))}</a>`; }
function renderSidebar() {
  const sb = $('#sidebar');
  const extra = [
    ['#/blood', SYS_ICON.blood, t('cardBlood'), '#e53950'], ['#/zoom', SYS_ICON.zoom, t('zoomJourney'), '#7c6cff'], ['#/topic/cell', SYS_ICON.cell, t('cellWorld'), '#ec6fa8'],
    ['#/topic/tissues', SYS_ICON.tissue, t('tissues'), '#f08a3c'], ['#/topic/genetics', SYS_ICON.dna, t('genetics'), '#14b8b0'], ['#/division', SYS_ICON.division, t('division'), '#5aa9e6'],
  ];
  sb.innerHTML = `<div class="side-head"><span class="wordmark"><span class="z">Z</span><span class="o"></span><span class="o"></span><span class="m">m</span><span class="sp"></span><span class="z">In</span></span><button class="icon-btn" id="sbClose" aria-label="${t('close')}">${I.close}</button></div>
  <div class="side-scroll">
    <div class="side-quick">
      <button class="pill-btn" id="sbLang">${I.globe}${settings.lang === 'ar' ? 'English' : 'العربية'}</button>
      <button class="pill-btn" id="sbMode">${settings.mode === 'dark' ? I.sun : I.moon}${settings.mode === 'dark' ? t('lightMode') : t('darkMode')}</button>
      <a class="pill-btn" href="#/search" style="text-decoration:none">${I.search}${t('search')}</a>
      <a class="pill-btn" href="#/settings" style="text-decoration:none">${I.gear}${t('settings')}</a>
    </div>
    <div class="side-title">${t('shortcuts')}</div>
    <div class="side-grid">${extra.map(([h, ic, n, c]) => `<a class="sys-chip" style="--c:${c}" href="${h}"><span class="ic">${ic}</span>${esc(n)}</a>`).join('')}</div>
    <div class="side-title">${t('systems')}</div>
    <div class="side-grid">${DATA.systems.map(sysChip).join('')}</div>
    <div class="side-title">${t('more')}</div>
    <div class="side-list">
      <a href="#/study">${I.book}${t('study')}</a><a href="#/progress">${I.chart}${t('progress')}</a>
      <a href="#/install">${I.download}${t('install')}</a><a href="#/sources">${I.link}${t('sources')}</a><a href="#/about">${I.info}${t('about')}</a>
    </div>
  </div>`;
  $('#sbClose').onclick = closeSidebar;
  $('#sbLang').onclick = toggleLang;
  $('#sbMode').onclick = () => { set('mode', settings.mode === 'dark' ? 'light' : 'dark'); applySettings(); renderSidebar(); sfx('tap'); };
  sb.querySelectorAll('a').forEach(a => a.addEventListener('click', closeSidebar));
}
function openSidebar() { renderSidebar(); $('#sidebar').classList.add('open'); $('#sidebar').setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('show'); sfx('swoosh'); }
function closeSidebar() { $('#sidebar').classList.remove('open'); $('#sidebar').setAttribute('aria-hidden', 'true'); if (!$('#sheet').classList.contains('open')) $('#scrim').classList.remove('show'); }
function toggleLang() { set('lang', settings.lang === 'ar' ? 'en' : 'ar'); applySettings(); renderNav(); if ($('#sidebar').classList.contains('open')) renderSidebar(); route(); sfx('tap'); }

// ---------- router ----------
const routes = {};
export function page(name, fn) { routes[name] = fn; }
async function route() {
  cleanup.forEach(f => { try { f(); } catch (e) { console.warn(e); } }); cleanup = [];
  closeSheet();
  const parts = (location.hash.replace(/^#\/?/, '') || 'home').split('/');
  const name = parts[0] in routes ? parts[0] : 'home';
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === name || (name === 'lesson' && a.dataset.nav === 'study') || (name === 'system' && a.dataset.nav === 'explore')));
  view.style.animation = 'none'; void view.offsetWidth; view.style.animation = '';
  try { await routes[name](view, ...parts.slice(1).map(decodeURIComponent)); }
  catch (e) { console.error(e); view.innerHTML = `<div class="card"><h2>⚠️</h2><p>${esc(e.message)}</p><a class="btn" href="#/home">${t('home')}</a></div>`; }
  window.scrollTo(0, 0);
}
export function onLeave(fn) { cleanup.push(fn); }
export function bindCommon(root, rerender) { bindSources(root); if (rerender) bindLevels(root, rerender); root.querySelectorAll('[data-part]').forEach(el => el.onclick = () => showPart(el.dataset.part, partButtons(el.dataset.part))); }
export { esc, LEVELS, sysChip };

// ---------- install prompt ----------
export const install = { evt: null, standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install.evt = e; document.dispatchEvent(new Event('zi-installable')); });
addEventListener('appinstalled', () => { install.evt = null; install.standalone = true; toast(t('installed')); });

// ---------- service worker (auto update) ----------
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) { if (!hadController) setTimeout(() => toast(t('offlineReady')), 1500); return; }
    reloaded = true; sessionStorage.setItem('zi.updated', '1'); location.reload();
  });
}

// ---------- boot ----------
async function boot() {
  await loadData();
  applySettings(); renderNav();
  $('#menuBtn').onclick = openSidebar; $('#scrim').onclick = () => { closeSidebar(); closeSheet(); };
  $('#langBtn').onclick = toggleLang; $('#searchBtn').onclick = () => { location.hash = '#/search'; };
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeSidebar(); closeSheet(); } });
  await import('./pages.js');
  addEventListener('hashchange', route);
  const { runSplash } = await import('./splash.js');
  runSplash(() => { route(); if (sessionStorage.getItem('zi.updated')) { sessionStorage.removeItem('zi.updated'); toast(t('updated')); } });
  // daily streak
  const today = new Date().toISOString().slice(0, 10);
  if (progress.lastDay !== today) { const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); progress.streak = progress.lastDay === y ? (progress.streak || 0) + 1 : 1; progress.lastDay = today; saveProgress(); }
  registerSW();
}
export { applySettings, renderNav, renderSidebar, toggleLang, route, mascotSVG, sfx, buzz, set, settings, progress, saveProgress, markSeen, resetProgress, I, SYS_ICON };
boot();
