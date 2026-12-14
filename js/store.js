// الحالة المحفوظة محلياً في الجهاز فقط
export const DOC_ORDER = ['wataniya', 'sakan', 'tamween', 'jins'];
// الأبعاد بالملم؛ البطاقة الموحدة وفق المقياس الدولي ID-1، والباقي أبعاد قاسها صاحب المشروع ويمكن تعديلها
export const DOCS = [
  {id: 'wataniya', name: 'البطاقة الوطنية الموحدة', short: 'الموحدة', w: 85.6, h: 53.98, note: 'المقياس الدولي ID-1'},
  {id: 'sakan', name: 'بطاقة السكن', short: 'السكن', w: 92.4, h: 62.8, note: 'قياس يدوي — يمكن تعديله'},
  {id: 'tamween', name: 'البطاقة التموينية', short: 'التموينية', w: 78, h: 255, note: 'البطاقة الورقية الطويلة — قياس يدوي'},
  {id: 'jins', name: 'شهادة الجنسية / هوية الأحوال المدنية القديمة', short: 'الجنسية / الأحوال', w: 105, h: 80, note: 'قياس تقريبي — تختلف الإصدارات القديمة'}
];
export const doc = id => DOCS.find(d => d.id === id);

const KEY = 'mustamsakat-v2';
const OLD = 'mustamsakat-settings-v1';
const DEF = {
  onboarded: false, place: null, elderly: false, theme: 'system', motion: true, tts: false,
  dims: {}, sel: ['wataniya', 'sakan', 'tamween', 'jins'],
  flip: 'long', dx: 0, dy: 0, guides: false, margin: 6, quality: 'standard',
  privateNotif: true, notifOn: false
};
export const S = (() => {
  let s = {...DEF};
  try {
    const old = JSON.parse(localStorage.getItem(OLD) || 'null');
    if (old) { ['dims', 'flip', 'dx', 'dy', 'guides'].forEach(k => { if (old[k] !== undefined) s[k] = old[k]; }); }
    Object.assign(s, JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch (e) {}
  return s;
})();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
DOCS.forEach(d => { const v = S.dims[d.id]; if (v) { d.w = +v.w || d.w; d.h = +v.h || d.h; } });
export function setDims(id, w, h) { const d = doc(id); d.w = w; d.h = h; S.dims[id] = {w, h}; save(); }

/* ---------- قائمة التنبيهات داخل التطبيق ---------- */
const IN = 'mustamsakat-inbox';
export function inbox() { try { return JSON.parse(localStorage.getItem(IN) || '[]'); } catch (e) { return []; } }
export function saveInbox(a) { try { localStorage.setItem(IN, JSON.stringify(a.slice(0, 200))); } catch (e) {} }
export function pushInbox(item) { const a = inbox(); if (a.some(x => x.key === item.key)) return false; a.unshift({...item, at: Date.now(), read: false}); saveInbox(a); return true; }
export const unread = () => inbox().filter(x => !x.read).length;

/* ---------- التاريخ بتوقيت بغداد ---------- */
export function todayBaghdad() {
  const p = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Baghdad', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
  return p; // YYYY-MM-DD
}
export function daysBetween(a, b) { // b - a بالأيام التقويمية
  const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5);
}
export function addDays(iso, n) { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return t.toISOString().slice(0, 10); }
export function validISO(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d));
  return y >= 1950 && y <= 2100 && t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}
const AR = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', {year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'});
export const fmtDate = iso => { const [y, m, d] = iso.split('-').map(Number); return AR.format(new Date(Date.UTC(y, m - 1, d))); };
