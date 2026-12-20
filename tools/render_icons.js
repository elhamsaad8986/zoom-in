// Renders icons/*.svg to PNGs at all needed sizes (uses pre-installed Playwright).
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const dir = path.resolve(__dirname, '..', 'icons');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const jobs = [];
  for (const s of [16, 32, 48, 72, 96, 128, 144, 152, 167, 180, 192, 256, 384, 512]) jobs.push(['icon.svg', `icon-${s}.png`, s, true]);
  for (const s of [192, 512]) jobs.push(['icon-maskable.svg', `maskable-${s}.png`, s, false]);
  jobs.push(['icon-maskable.svg', 'apple-touch-icon.png', 180, false]);
  for (const [src, out, s, transparent] of jobs) {
    const svg = fs.readFileSync(path.join(dir, src), 'utf8');
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg style="width:${s}px;height:${s}px;display:block" `)}</body></html>`);
    await p.screenshot({ path: path.join(dir, out), omitBackground: transparent });
  }
  await b.close();
})();
