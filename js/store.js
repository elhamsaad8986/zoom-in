// Settings + progress persisted on the device (localStorage).
const SK = 'zi.settings', PK = 'zi.progress';
const defaults = { lang: 'ar', theme: 'classic', mode: null, font: 'auto', size: 'm', level: 'normal', sound: false, vibrate: true, labels: true, sex: 'female', onboarded: false, flowSpeed: 1 };
const read = (k, d) => { try { return Object.assign({}, d, JSON.parse(localStorage.getItem(k) || '{}')); } catch { return { ...d }; } };

export const settings = read(SK, defaults);
if (!settings.mode) settings.mode = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
export const progress = read(PK, { lessons: {}, quizzes: {}, seen: {}, badges: {}, streak: 0, lastDay: '' });

const listeners = new Set();
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function set(key, val) {
  settings[key] = val;
  localStorage.setItem(SK, JSON.stringify(settings));
  listeners.forEach(f => f(key, val));
}
export function saveProgress() { localStorage.setItem(PK, JSON.stringify(progress)); }
export function markSeen(id) { if (!progress.seen[id]) { progress.seen[id] = Date.now(); saveProgress(); } }
export function resetProgress() {
  for (const k of ['lessons', 'quizzes', 'seen', 'badges']) progress[k] = {};
  progress.streak = 0; progress.lastDay = ''; saveProgress();
}
