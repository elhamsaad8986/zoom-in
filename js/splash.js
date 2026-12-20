// Opening: the icon zooms in -> name -> rotating 3D body -> Start + language + theme.
import { t, THEMES, L, applySettings, renderNav, set, settings, sfx } from './app.js';

export function runSplash(done) {
  const sp = document.getElementById('splash');
  const icon = `<img class="zoomicon" src="icons/icon.svg" alt="">`;
  const finish = () => { sp.classList.add('gone'); setTimeout(() => { sp.innerHTML = ''; sp.style.display = 'none'; }, 550); done(); };

  if (settings.onboarded) { // quick version on later launches
    sp.innerHTML = icon; setTimeout(finish, 1250); return;
  }
  sp.innerHTML = icon + `<button class="btn ghost small skip" id="spSkip">${t('skip')}</button><div class="stage" id="spStage"></div>`;
  let stageApi = null;
  const st = document.getElementById('spStage');
  st.innerHTML = `<span class="wordmark big"><span class="z">Z</span><span class="o"></span><span class="o"></span><span class="m">m</span><span class="sp"></span><span class="z">In</span></span>
      <p class="tagline" id="spTag"></p><div class="body3d" id="spBody"></div><div class="opts" id="spOpts"></div>`;
  const render = () => {
    document.getElementById('spTag').textContent = t('tagline');
    document.getElementById('spSkip').textContent = t('skip');
    const o = document.getElementById('spOpts');
    o.innerHTML = `
        <div class="row seg" role="radiogroup" aria-label="${t('language')}">
          <button class="${settings.lang === 'ar' ? 'on' : ''}" data-l="ar">العربية</button>
          <button class="${settings.lang === 'en' ? 'on' : ''}" data-l="en">English</button>
        </div>
        <div class="row">${THEMES.slice(0, 4).map(th => `<button class="theme-card ${settings.theme === th.id ? 'on' : ''}" data-th="${th.id}" style="width:92px;padding:.35rem"><div class="sw" style="height:30px;background:linear-gradient(135deg,${th.sw[0]},${th.sw[1]})"></div>${L(th.name)}</button>`).join('')}</div>
        <button class="btn" id="spStart" style="min-width:200px;font-size:1.15rem">${t('start')} ✨</button>`;
    o.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { set('lang', b.dataset.l); applySettings(); renderNav(); render(); sfx('tap'); });
    o.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { set('theme', b.dataset.th); applySettings(); render(); sfx('tap'); });
    document.getElementById('spStart').onclick = start;
  };
  const start = () => { sfx('zoom'); set('onboarded', true); stageApi && stageApi.dispose(); finish(); };
  document.getElementById('spSkip').onclick = start;
  render();
  setTimeout(async () => {
    document.getElementById('spStage').classList.add('show');
    try {
      const { createStage } = await import('./stage.js');
      const { buildBody } = await import('./body3d.js');
      const host = document.getElementById('spBody');
      stageApi = createStage(host, { camPos: [0, 1.0, 2.6], target: [0, .92, 0], maxDpr: 1.5 });
      stageApi.controls.enableZoom = false; stageApi.controls.autoRotate = true; stageApi.controls.autoRotateSpeed = 3;
      const b = buildBody(stageApi, { sex: settings.sex });
      ['muscular', 'lymphatic', 'endocrine', 'urinary', 'reproductive'].forEach(s => b.setVisible(s, false));
      b.setSkinOpacity(.22);
    } catch (e) { console.warn('3D unavailable', e); }
  }, 1500);
}
