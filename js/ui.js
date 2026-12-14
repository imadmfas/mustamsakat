// أدوات الواجهة المشتركة
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// أيقونات ثنائية اللون مرسومة لهذا التطبيق: طبقة ملونة خفيفة + خط واضح
// كل أيقونة: [الطبقة الملونة، الخطوط]
const P = {
  printer: ['<rect x="3" y="9" width="18" height="8" rx="2.5"/>', '<path d="M7 9V4h10v5"/><rect x="3" y="9" width="18" height="8" rx="2.5"/><path d="M7 14h10v6H7z"/><path d="M17.5 12h.01"/>'],
  idcard: ['<rect x="3" y="5" width="18" height="14" rx="3"/>', '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8.5" cy="11" r="2"/><path d="M6 16c.6-1.4 1.5-2 2.5-2s1.9.6 2.5 2M14 10h4M14 13.5h3"/>'],
  search: ['<circle cx="11" cy="11" r="7"/>', '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'],
  calendar: ['<rect x="3" y="5" width="18" height="16" rx="3"/>', '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2"/>'],
  scan: ['<rect x="7" y="8" width="10" height="8" rx="1.5"/>', '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M4 12h16"/>'],
  book: ['<path d="M4 5.5C6.5 4.8 9.5 5 12 6.5v13c-2.5-1.5-5.5-1.7-8-1z"/>', '<path d="M12 6.5C9.5 5 6.5 4.8 4 5.5v13c2.5-.7 5.5-.5 8 1 2.5-1.5 5.5-1.7 8-1v-13c-2.5-.7-5.5-.5-8 1zM12 6.5v13"/>'],
  home: ['<path d="M5 10.5 12 5l7 5.5V20h-5v-5h-4v5H5z"/>', '<path d="m3 11 9-7 9 7M5 9.5V20h5v-5h4v5h5V9.5"/>'],
  bell: ['<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/>', '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>'],
  gear: ['<circle cx="12" cy="12" r="7"/>', '<circle cx="12" cy="12" r="3"/><path d="M10.3 2.6h3.4l.5 2.4 1.7.9 2.2-1.1 2.4 2.4-1.1 2.2.9 1.7 2.4.5v3.4l-2.4.5-.9 1.7 1.1 2.2-2.4 2.4-2.2-1.1-1.7.9-.5 2.4h-3.4l-.5-2.4-1.7-.9-2.2 1.1-2.4-2.4 1.1-2.2-.9-1.7-2.4-.5v-3.4l2.4-.5.9-1.7-1.1-2.2 2.4-2.4 2.2 1.1 1.7-.9z"/>'],
  pin: ['<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/>', '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'],
  camera: ['<rect x="3" y="7" width="18" height="13" rx="3"/>', '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>'],
  image: ['<rect x="3" y="4" width="18" height="16" rx="3"/>', '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'],
  check: ['', '<path d="m5 12.5 4.5 4.5L19 7.5"/>'],
  x: ['', '<path d="M6 6l12 12M18 6 6 18"/>'],
  arrow: ['', '<path d="M15 5l-7 7 7 7"/>'],
  back: ['', '<path d="M9 5l7 7-7 7"/>'],
  undo: ['', '<path d="M14 7H8l3-3M8 7a7 7 0 1 1-1 7"/>'],
  redo: ['', '<path d="M10 7h6l-3-3M16 7a7 7 0 1 0 1 7"/>'],
  volume: ['<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/>', '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'],
  pause: ['<rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/>', '<rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/>'],
  play: ['<path d="M8 5v14l11-7z"/>', '<path d="M8 5v14l11-7z"/>'],
  replay: ['', '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5"/>'],
  trash: ['<path d="M6.5 7h11l-1 13h-9z"/>', '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>'],
  edit: ['<path d="M4 20h4L19 9l-4-4L4 16z"/>', '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>'],
  plus: ['', '<path d="M12 5v14M5 12h14"/>'],
  download: ['<rect x="4" y="16" width="16" height="4" rx="1.5"/>', '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>'],
  share: ['<circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18" r="2.5"/>', '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.3 10.8 7.4-3.6M8.3 13.2l7.4 3.6"/>'],
  refresh: ['', '<path d="M20 11A8 8 0 0 0 5.5 6.5L4 8M4 13a8 8 0 0 0 14.5 4.5L20 16M4 4v4h4M20 20v-4h-4"/>'],
  sun: ['<circle cx="12" cy="12" r="4.5"/>', '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'],
  moon: ['<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'],
  shield: ['<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z"/>', '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z"/><path d="m8.5 12 2.5 2.5 4.5-4.5"/>'],
  flash: ['<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>', '<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>'],
  wand: ['<path d="M15 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>', '<path d="m4 20 10-10M15 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM18 13l.6 1.2 1.2.6-1.2.6-.6 1.2-.6-1.2-1.2-.6 1.2-.6z"/>'],
  eye: ['<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/>', '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'],
  logo: ['<rect x="3" y="7" width="13" height="14" rx="3"/>', '<rect x="3" y="7" width="13" height="14" rx="3"/><path d="M8 7V5.5A2.5 2.5 0 0 1 10.5 3H18a3 3 0 0 1 3 3v9.5a2.5 2.5 0 0 1-2.5 2.5H16"/>'],
  ruler: ['<path d="M3 17 17 3l4 4L7 21z"/>', '<path d="M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>'],
  info: ['<circle cx="12" cy="12" r="9"/>', '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'],
  layers: ['<path d="m12 3 9 5-9 5-9-5z"/>', '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>'],
  folder: ['<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 13h8"/>'],
  pdf: ['<path d="M6 3h8l5 5v13H6z"/>', '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 16.5h4"/>'],
  wifi: ['', '<path d="M3 9a14 14 0 0 1 18 0M6 12.5a9 9 0 0 1 12 0M9 16a4 4 0 0 1 6 0M12 19.5h.01M3 3l18 18"/>']
};
export const icon = (n, cls = '') => {
  const d = P[n] || ['', ''];
  return `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d[0] ? `<g class="tone">${d[0]}</g>` : ''}<g class="line">${d[1]}</g></svg>`;
};

export function toast(t, ms = 3400) {
  const e = $('#toast'); e.textContent = t; e.style.display = 'block';
  clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', ms);
}

// نافذة سفلية عامة
let lastFocus = null;
export function sheet(html, {onClose} = {}) {
  const m = $('#modal'), b = $('#modalBox');
  lastFocus = document.activeElement;
  b.innerHTML = html; m.classList.add('on'); m.onclick = e => { if (e.target === m) closeSheet(); };
  sheet.onClose = onClose;
  setTimeout(() => (b.querySelector('[autofocus]') || b.querySelector('button,input,select'))?.focus(), 30);
  return b;
}
export function closeSheet() {
  const m = $('#modal'); if (!m.classList.contains('on')) return;
  m.classList.remove('on'); $('#modalBox').innerHTML = '';
  const f = sheet.onClose; sheet.onClose = null; f && f();
  lastFocus && lastFocus.focus && lastFocus.focus();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

// سؤال تأكيد بأزرار كبيرة
export function ask(title, body, yes = 'نعم', no = 'إلغاء', danger = false) {
  return new Promise(res => {
    const b = sheet(`<h3 style="margin:0">${esc(title)}</h3>${body ? `<p style="margin:0">${esc(body)}</p>` : ''}
      <div class="stack"><button class="btn main ${danger ? 'red' : ''}" data-y>${esc(yes)}</button><button class="btn main soft" data-n>${esc(no)}</button></div>`, {onClose: () => res(false)});
    b.querySelector('[data-y]').onclick = () => { sheet.onClose = null; closeSheet(); res(true); };
    b.querySelector('[data-n]').onclick = () => closeSheet();
  });
}

// القراءة الصوتية بصوت الجهاز: تشغيل، إيقاف مؤقت، استئناف، ومن البداية — لا تبدأ إلا بضغطة المستخدم
export function canSpeak() { return 'speechSynthesis' in window; }
let V = {text: '', state: 'idle'};
function syncListen() {
  document.querySelectorAll('.listen').forEach(b => {
    const mine = b.dataset.listen === V.text, st = mine ? V.state : 'idle';
    b.dataset.state = st;
    b.setAttribute('aria-pressed', st === 'playing');
    b.querySelector('.lt') && (b.querySelector('.lt').textContent = st === 'playing' ? 'إيقاف مؤقت' : st === 'paused' ? 'متابعة' : 'استمع');
    b.querySelector('.li') && (b.querySelector('.li').innerHTML = icon(st === 'playing' ? 'pause' : st === 'paused' ? 'play' : 'volume'));
    const r = b.parentElement && b.parentElement.querySelector('.relisten'); if (r) r.hidden = !(mine && st !== 'idle');
  });
}
export function speak(text, restart = false) {
  if (!canSpeak()) { toast('جهازك لا يدعم القراءة الصوتية'); return; }
  const s = window.speechSynthesis;
  if (!restart && V.text === text && V.state === 'playing') { s.pause(); V.state = 'paused'; return syncListen(); }
  if (!restart && V.text === text && V.state === 'paused') { s.resume(); V.state = 'playing'; return syncListen(); }
  s.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; u.rate = .92;
  const v = s.getVoices().find(v => v.lang && v.lang.startsWith('ar'));
  if (v) u.voice = v; else if (s.getVoices().length) toast('لا يوجد صوت عربي في جهازك؛ قد تُقرأ التعليمات بصوت آخر');
  u.onend = u.onerror = () => { if (V.text === text) { V.state = 'idle'; syncListen(); } };
  V = {text, state: 'playing'}; s.speak(u); syncListen();
}
export function stopSpeak() { if (canSpeak()) speechSynthesis.cancel(); V = {text: '', state: 'idle'}; syncListen(); }
export const listenBtn = (text, label = true) => canSpeak() ? `<span class="lgrp"><button class="listen" data-listen="${esc(text)}" aria-pressed="false"><span class="li">${icon('volume')}</span>${label ? '<span class="lt">استمع</span>' : '<span class="lt sr">استمع إلى التعليمات</span>'}</button><button class="relisten" hidden aria-label="من البداية">${icon('replay')}</button></span>` : '';

// اختيار ملفات الصور: الكاميرا أو الاستوديو
export function pickFiles({camera = false, multiple = false} = {}) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = multiple;
    if (camera) i.setAttribute('capture', 'environment');
    i.onchange = () => res([...i.files]); i.click();
  });
}

// حفظ ملف ومشاركته
export function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function shareFiles(files, title) {
  if (navigator.canShare && navigator.canShare({files})) { await navigator.share({files, title}); return true; }
  return false;
}
export function screenHead(title, {back = '#/', listen = ''} = {}) {
  return `<div class="screen-head"><a class="back" href="${back}" aria-label="رجوع">${icon('back')}</a><h2>${esc(title)}</h2>${listen ? listenBtn(listen) : ''}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-listen]'); if (b) return speak(b.dataset.listen);
  const r = e.target.closest('.relisten'); if (r) { const l = r.parentElement.querySelector('[data-listen]'); if (l) speak(l.dataset.listen, true); }
});

// تنبيه النظام عبر عامل الخدمة إن أمكن
export async function notify(title, body) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, {body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'ar', dir: 'rtl', tag: title + body});
    else new Notification(title, {body});
    return true;
  } catch (e) { return false; }
}


// مؤشر خطوات بأسماء واضحة
export const stepper = (labels, cur) => `<ol class="stepper" aria-label="الخطوة ${cur} من ${labels.length}">${labels.map((l, i) => `<li class="${i + 1 < cur ? 'done' : i + 1 === cur ? 'cur' : ''}" ${i + 1 === cur ? 'aria-current="step"' : ''}><span class="n">${i + 1 < cur ? icon('check') : i + 1}</span><span class="t">${l}</span></li>`).join('')}</ol>`;
