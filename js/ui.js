// أدوات الواجهة المشتركة
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// أيقونات خطية مرسومة لهذا التطبيق
const P = {
  printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  idcard: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><circle cx="12" cy="10" r="3"/><path d="M7.5 17c.8-2.2 2.5-3.2 4.5-3.2s3.7 1 4.5 3.2M9 3v2h6V3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><circle cx="16.5" cy="16" r="3.2"/><path d="M16.5 14.6V16l1 .8"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v14c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v14"/>',
  home: '<path d="m3 11 9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M10.3 2.6h3.4l.5 2.4 1.7.9 2.2-1.1 2.4 2.4-1.1 2.2.9 1.7 2.4.5v3.4l-2.4.5-.9 1.7 1.1 2.2-2.4 2.4-2.2-1.1-1.7.9-.5 2.4h-3.4l-.5-2.4-1.7-.9-2.2 1.1-2.4-2.4 1.1-2.2-.9-1.7-2.4-.5v-3.4l2.4-.5.9-1.7-1.1-2.2 2.4-2.4 2.2 1.1 1.7-.9z"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M9 5l7 7-7 7"/>',
  back: '<path d="M9 5l7 7-7 7"/>',
  undo: '<path d="M14 7h-6l3-3M8 7a7 7 0 1 1-1 7"/>',
  redo: '<path d="M10 7h6l-3-3M16 7a7 7 0 1 0 1 7"/>',
  volume: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.3 10.8 7.4-3.6M8.3 13.2l7.4 3.6"/>',
  refresh: '<path d="M20 11A8 8 0 0 0 5.5 6.5L4 8M4 13a8 8 0 0 0 14.5 4.5L20 16M4 4v4h4M20 20v-4h-4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z"/><path d="m8.5 12 2.5 2.5 4.5-4.5"/>',
  flash: '<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>',
  wand: '<path d="m4 20 11-11M14 4v2M18 6l-1.4 1.4M20 10h-2M12.5 7.5l4 4"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  logo: '<rect x="3" y="6" width="13" height="15" rx="3"/><path d="M8 6V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/>',
  ruler: '<path d="M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>'
};
export const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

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

// القراءة الصوتية بصوت الجهاز
export function canSpeak() { return 'speechSynthesis' in window; }
export function speak(text) {
  if (!canSpeak()) { toast('جهازك لا يدعم القراءة الصوتية'); return; }
  const s = window.speechSynthesis; s.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; u.rate = .92;
  const v = s.getVoices().find(v => v.lang && v.lang.startsWith('ar'));
  if (v) u.voice = v; else if (s.getVoices().length) toast('لا يوجد صوت عربي في جهازك؛ قد تُقرأ التعليمات بصوت آخر');
  s.speak(u);
}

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
  return `<div class="screen-head"><a class="back" href="${back}">${icon('back')} رجوع</a><h2>${esc(title)}</h2>${listen ? `<button class="listen" data-listen="${esc(listen)}">${icon('volume')}<span class="sr">استمع إلى التعليمات</span></button>` : ''}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-listen]'); if (b) speak(b.dataset.listen); });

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

