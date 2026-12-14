import {$, $$, esc, icon, toast, sheet, closeSheet, ask, canSpeak, screenHead, notify} from './ui.js';
import {S, save, DOCS, inbox, saveInbox, unread} from './store.js';
import {GOVS, gov, placeLabel, GEO_SOURCE} from './geo.js';
import {GUIDE, CHECKED} from './guide.js';
import {checkReminders} from './reminders.js';

const app = $('#app');
const root = document.documentElement;

/* ---------- المظهر ---------- */
export function applyLook() {
  const dark = S.theme === 'dark' || (S.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', dark);
  root.classList.toggle('big', !!S.elderly);
  root.classList.toggle('calm', S.motion === false);
  $('meta[name=theme-color]').content = dark ? '#0f1513' : '#105B4B';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyLook);

function updateChrome(route) {
  const pb = $('#placeBtn');
  pb.hidden = !S.place;
  pb.innerHTML = `${icon('pin')} ${esc(placeLabel(S.place))}`;
  $('#top').hidden = !['home', 'onboarding'].includes(route);
  $('#nav').hidden = route === 'onboarding';
  $$('#nav a').forEach(a => { if (a.dataset.nav === route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const n = unread(), d = $('#dot'); d.hidden = !n; d.textContent = n;
}
$('#placeBtn').onclick = () => pickPlace().then(() => route());

/* ---------- اختيار المحافظة والقضاء ---------- */
export function choosePlace(init = null) {
  return new Promise(res => {
    let g = init ? init.gov : null, out = null;
    const b = sheet('<div id="pp"></div>', {onClose: () => res(out)});
    const draw = () => {
      const G = gov(g);
      b.querySelector('#pp').innerHTML = !G ? `
        <h3 style="margin:0">اختر المحافظة</h3>
        <input type="search" id="q" placeholder="ابحث عن محافظتك" aria-label="ابحث عن المحافظة" autofocus>
        <div class="opt-list" id="ol" role="listbox" aria-label="المحافظات">${GOVS.map(x => `<button role="option" data-g="${x.id}" aria-selected="${!!init && init.gov === x.id}">${esc(x.name)}</button>`).join('')}</div>
        <p class="small muted" style="margin:0">لا نطلب موقعك الدقيق ولا عنوانك، ويُحفظ اختيارك في جهازك فقط.</p>` : `
        <div class="row"><button class="back" id="bk">${icon('back')} المحافظات</button><h3 style="margin:0">${esc(G.name)}: اختر القضاء</h3></div>
        <input type="search" id="q" placeholder="ابحث عن قضائك" aria-label="ابحث عن القضاء" autofocus>
        <div class="opt-list" id="ol" role="listbox" aria-label="الأقضية">${G.districts.map(x => `<button role="option" data-d="${x.id}" aria-selected="${!!init && init.district === x.id}">${esc(x.name)}</button>`).join('')}
          <button data-d="custom">قضائي غير موجود في القائمة</button></div>
        <p class="small muted" style="margin:0">المصدر: ${esc(GEO_SOURCE.title)}، تاريخ التحقق ${GEO_SOURCE.checked}.</p>`;
      const q = b.querySelector('#q');
      q.oninput = () => $$('#ol button', b).forEach(x => x.hidden = !x.textContent.includes(q.value.trim()));
      b.querySelector('#bk') && (b.querySelector('#bk').onclick = () => { g = null; draw(); });
      b.querySelector('#ol').onclick = e => {
        const x = e.target.closest('button'); if (!x) return;
        if (x.dataset.g) { g = x.dataset.g; draw(); return; }
        if (x.dataset.d === 'custom') {
          b.querySelector('#pp').innerHTML = `<h3 style="margin:0">اكتب اسم قضائك</h3><input type="text" id="cd" maxlength="40" autofocus aria-label="اسم القضاء">
            <button class="btn main" id="ok">حفظ</button><button class="btn main soft" id="cn">رجوع</button>`;
          b.querySelector('#cn').onclick = draw;
          b.querySelector('#ok').onclick = () => {
            const v = b.querySelector('#cd').value.trim().slice(0, 40); if (!v) return;
            out = {gov: g, district: 'custom', customDistrict: v}; closeSheet();
          };
          return;
        }
        out = {gov: g, district: x.dataset.d}; closeSheet();
      };
    };
    draw();
  });
}

export async function pickPlace() {
  const p = await choosePlace(S.place);
  if (!p) return;
  S.place = p; save();
  if (S.notifFound) enableFoundAlerts(true).catch(() => {});
}

/* ---------- إشعارات المستمسكات المعثور عليها في منطقتي ---------- */
export async function enableFoundAlerts(silent = false) {
  if (!S.place) { if (!silent) toast('اختر محافظتك وقضاءك أولاً'); return false; }
  try {
    const fbm = await import('./fb.js');
    await fbm.anyUser();
    const r = await fbm.pushToken();
    if (r.err) { if (!silent) toast(r.err === 'denied' ? 'التنبيهات مرفوضة في المتصفح؛ فعّلها من إعداداته.' : 'متصفحك لا يدعم إشعارات الويب. على آيفون: أضف التطبيق إلى الشاشة الرئيسية أولاً.', 6000); return false; }
    await fbm.callNotify('/subscribe', {token: r.token, areas: [S.place, ...(S.extraAreas || [])].map(p => ({gov: p.gov, district: p.district})), on: true});
    S.notifFound = true; save();
    if (!silent) toast('ستصلك إشعارات المستمسكات المعثور عليها في منطقتك');
    return true;
  } catch (e) { console.error(e); if (!silent) toast(navigator.onLine ? 'تعذّر تفعيل الإشعارات الآن.' : 'يحتاج التفعيل إلى اتصال بالإنترنت.'); return false; }
}
export async function disableFoundAlerts() {
  try { const fbm = await import('./fb.js'); await fbm.anyUser(); await fbm.callNotify('/subscribe', {token: '', areas: [], on: false}); } catch (e) {}
  S.notifFound = false; save();
}

/* ---------- الإعداد الأول ---------- */
function onboarding() {
  app.innerHTML = `<div class="stack">
    <div class="card stack">
      <h2 style="margin:0">أهلاً بك في «مستمسكات»</h2>
      <p style="margin:0">طباعة مستمسكاتك بحجمها الحقيقي، وتذكير بتجديدها، وماسح ودليل. تعمل صور مستمسكاتك داخل جهازك ولا تُرفع إلى أي خادم.</p>
      <p class="small muted" style="margin:0">تطبيق خدمي مستقل من «مرشدك»، وليس جهة حكومية.</p>
    </div>
    <div class="card stack">
      <h3 style="margin:0">١. محافظتك وقضاؤك</h3>
      <p class="muted" style="margin:0">لتصلك لاحقاً بلاغات المستمسكات المعثور عليها في منطقتك فقط.</p>
      <button class="btn main alt" id="pl">${icon('pin')} ${S.place ? esc(placeLabel(S.place)) : 'اختر المحافظة والقضاء'}</button>
    </div>
    <div class="card stack">
      <h3 style="margin:0">٢. حجم الخط والأزرار</h3>
      <label class="row" style="font-weight:700"><input type="checkbox" id="el" ${S.elderly ? 'checked' : ''}> الوضع المبسط لكبار السن (خط وأزرار أكبر)</label>
    </div>
    <button class="btn main" id="go" ${S.place ? '' : 'disabled'}>ابدأ</button>
  </div>`;
  $('#pl').onclick = () => pickPlace().then(onboarding);
  $('#el').onchange = e => { S.elderly = e.target.checked; save(); applyLook(); };
  $('#go').onclick = () => { S.onboarded = true; save(); location.hash = '#/'; };
}

/* ---------- الرئيسية ---------- */
const SERVICES = [
  {id: 'print', cls: 's-print', ic: 'printer', t: 'طباعة مستمسكاتي', s: 'طباعة وحفظ PDF'},
  {id: 'found', cls: 's-found', ic: 'idcard', t: 'عثرت على مستمسك', s: 'ساعد في إعادته لصاحبه'},
  {id: 'lost', cls: 's-lost', ic: 'search', t: 'فقدت مستمسكاً', s: 'ابحث عن مستمسكاتك'},
  {id: 'remind', cls: 's-remind', ic: 'calendar', t: 'تذكير التجديد', s: 'تابع صلاحية مستمسكات العائلة'},
  {id: 'scan', cls: 's-scan', ic: 'scan', t: 'ماسح المستمسكات', s: 'تصوير وتحسين وقص'},
  {id: 'guide', cls: 's-guide', ic: 'book', t: 'دليل المستمسكات', s: 'إرشادات الإصدار والتجديد'}
];
function home() {
  app.innerHTML = `<div class="services">${SERVICES.map(x => `
    <a class="svc ${x.cls}" href="#/${x.id}">${icon(x.ic)}<b>${x.t}</b><span>${x.s}</span>${x.soon ? '<em class="badge">قريباً</em>' : ''}</a>`).join('')}</div>
    ${canSpeak() ? `<button class="btn main soft" style="margin-top:14px" data-listen="مرحباً بك في مستمسكات. اختر الخدمة التي تريدها. لطباعة مستمسكاتك اضغط طباعة مستمسكاتي. ولمتابعة تجديد مستمسكات العائلة اضغط تذكير التجديد.">${icon('volume')} استمع إلى التعليمات</button>` : ''}`;
}

/* ---------- الإشعارات ---------- */
function inboxScreen() {
  checkReminders();
  const a = inbox();
  a.forEach(x => x.read = true); saveInbox(a);
  app.innerHTML = `${screenHead('الإشعارات')}
  <div class="stack">
    ${a.length ? a.map(x => `<a class="card" href="${esc(x.link || '#/remind')}" style="text-decoration:none;color:inherit;display:grid;gap:4px">
      <b>${icon(x.icon || 'calendar')} ${esc(x.title)}</b><span>${esc(x.body)}</span><small class="muted">${new Date(x.at).toLocaleString('ar-IQ-u-nu-latn', {timeZone: 'Asia/Baghdad'})}</small></a>`).join('')
      : `<div class="card"><p style="margin:0">لا توجد إشعارات بعد. تظهر هنا تذكيرات تجديد مستمسكات العائلة عند اقتراب موعدها.</p></div>`}
    ${a.length ? '<button class="btn soft" id="clr">مسح الإشعارات</button>' : ''}
  </div>`;
  $('#clr') && ($('#clr').onclick = async () => { if (await ask('مسح كل الإشعارات؟', '', 'مسح', 'إلغاء', true)) { saveInbox([]); inboxScreen(); } });
  updateChrome('inbox');
}

/* ---------- الإعدادات ---------- */
function settings() {
  const notifState = !('Notification' in window) ? 'unsupported' : Notification.permission;
  app.innerHTML = `${screenHead('الإعدادات')}
  <div class="stack">
    <div class="card stack">
      <h3 style="margin:0">${icon('pin')} منطقتي</h3>
      <button class="btn alt" id="pl">${S.place ? esc(placeLabel(S.place)) : 'اختر المحافظة والقضاء'}</button>
    </div>
    <div class="card stack">
      <h3 style="margin:0">العرض</h3>
      <label class="row"><input type="checkbox" id="el" ${S.elderly ? 'checked' : ''}> الوضع المبسط لكبار السن</label>
      <label class="f">المظهر<select id="th"><option value="system">حسب الجهاز</option><option value="light">فاتح</option><option value="dark">داكن</option></select></label>
      <label class="row"><input type="checkbox" id="mo" ${S.motion === false ? 'checked' : ''}> إيقاف الحركات</label>
    </div>
    <div class="card stack">
      <h3 style="margin:0">${icon('bell')} تنبيهات التجديد</h3>
      <p class="small muted" style="margin:0">${notifState === 'granted' ? 'التنبيهات مسموح بها في هذا المتصفح.' : notifState === 'denied' ? 'التنبيهات مرفوضة؛ فعّلها من إعدادات المتصفح.' : notifState === 'unsupported' ? 'متصفحك لا يدعم التنبيهات؛ تظهر التذكيرات داخل التطبيق.' : 'لم تُسمح التنبيهات بعد.'}</p>
      ${notifState === 'default' ? '<button class="btn alt" id="np">السماح بالتنبيهات</button>' : ''}
      ${notifState === 'granted' ? '<button class="btn soft" id="nt">إرسال تنبيه تجريبي</button>' : ''}
      <label class="row"><input type="checkbox" id="pv" ${S.privateNotif ? 'checked' : ''}> إخفاء الاسم ونوع المستمسك في نص التنبيه</label>
    </div>
    <div class="card stack">
      <h3 style="margin:0">${icon('idcard')} المستمسكات المعثور عليها</h3>
      <label class="row"><input type="checkbox" id="nf" ${S.notifFound ? 'checked' : ''}> أرسل لي إشعاراً عند العثور على مستمسك في قضائي</label>
      <p class="small muted" style="margin:0">يصلك الإشعار لقضائك فقط${S.place ? ` (${esc(placeLabel(S.place))})` : ''}، ونصه لا يحمل أي اسم أو رقم. التسليم مرهون بإذن المتصفح والجهاز ولا يمكن ضمانه دائماً.</p>
      ${(S.extraAreas || []).map((p, i) => `<div class="row"><span style="flex:1">${icon('pin')} ${esc(placeLabel(p))}</span><button class="btn sm soft" data-xa="${i}">${icon('trash')} إزالة</button></div>`).join('')}
      ${(S.extraAreas || []).length < 4 ? '<button class="btn sm alt" id="xa">' + icon('plus') + ' إضافة منطقة أخرى (اختياري)</button>' : ''}
    </div>
    <div class="card stack">
      <h3 style="margin:0">${icon('ruler')} أبعاد المستمسكات (ملم)</h3>
      ${DOCS.map(d => `<div class="row"><span style="flex:1 1 12em">${esc(d.name)}<br><small class="muted">${esc(d.note)}</small></span>
        <input type="number" step="0.1" min="20" max="290" value="${d.w}" data-w="${d.id}" aria-label="عرض ${esc(d.name)}" style="width:6.5em"> ×
        <input type="number" step="0.1" min="20" max="290" value="${d.h}" data-h="${d.id}" aria-label="ارتفاع ${esc(d.name)}" style="width:6.5em"></div>`).join('')}
    </div>
    <div class="card stack">
      <h3 style="margin:0">${icon('shield')} الخصوصية والبيانات</h3>
      <p style="margin:0">صور المستمسكات تُعالج داخل جهازك ولا تُحفظ ولا تُرفع. التذكيرات والإعدادات محفوظة في هذا المتصفح فقط.</p>
      <a class="btn soft" href="privacy.html">سياسة الخصوصية</a>
      <button class="btn red" id="wipe">${icon('trash')} حذف كل بياناتي من هذا الجهاز</button>
    </div>
    <p class="small muted">مستمسكات — من أدوات <a href="https://murshiduk.com">مرشدك</a>. إعداد الأستاذ الدكتور عماد محمد فرحان. تطبيق مستقل وليس جهة حكومية.</p>
  </div>`;
  $('#th').value = S.theme;
  $('#pl').onclick = () => pickPlace().then(settings);
  $('#el').onchange = e => { S.elderly = e.target.checked; save(); applyLook(); };
  $('#th').onchange = e => { S.theme = e.target.value; save(); applyLook(); };
  $('#mo').onchange = e => { S.motion = !e.target.checked; save(); applyLook(); };
  $('#pv').onchange = e => { S.privateNotif = e.target.checked; save(); };
  $('#nf').onchange = async e => { if (e.target.checked) { if (!await enableFoundAlerts()) e.target.checked = false; } else { await disableFoundAlerts(); toast('أُوقفت إشعارات المستمسكات المعثور عليها'); } };
  $('#xa') && ($('#xa').onclick = async () => { const p = await choosePlace(null); if (p) { S.extraAreas = [...(S.extraAreas || []), p].slice(0, 4); save(); if (S.notifFound) await enableFoundAlerts(true); } settings(); });
  app.querySelectorAll('[data-xa]').forEach(b => b.onclick = async () => { S.extraAreas.splice(+b.dataset.xa, 1); save(); if (S.notifFound) await enableFoundAlerts(true); settings(); });
  $('#np') && ($('#np').onclick = async () => { await Notification.requestPermission(); settings(); });
  $('#nt') && ($('#nt').onclick = () => notify('تنبيه تجريبي', 'تصل تنبيهات التجديد بهذا الشكل.'));
  app.querySelectorAll('[data-w],[data-h]').forEach(i => i.onchange = async () => {
    const {setDims, doc} = await import('./store.js');
    const id = i.dataset.w || i.dataset.h, d = doc(id), v = parseFloat(i.value);
    if (!(v >= 20 && v <= 290)) { i.value = i.dataset.w ? d.w : d.h; return; }
    setDims(id, i.dataset.w ? v : d.w, i.dataset.h ? v : d.h); toast('حُفظت الأبعاد');
  });
  $('#wipe').onclick = async () => {
    if (!await ask('حذف كل البيانات؟', 'تُحذف التذكيرات والإعدادات والإشعارات من هذا الجهاز ولا يمكن استرجاعها.', 'حذف نهائي', 'إلغاء', true)) return;
    try { ['mustamsakat-v2', 'mustamsakat-settings-v1', 'mustamsakat-inbox', 'mustamsakat-reminders'].forEach(k => localStorage.removeItem(k)); } catch (e) {}
    try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) {}
    location.replace(location.pathname);
  };
}
/* ---------- الدليل ---------- */
function guide() {
  app.innerHTML = `${screenHead('دليل المستمسكات العراقية')}
  <div class="stack">
    <div class="warnbox">${icon('info')}<span>معلومات عامة مأخوذة من مصادر منشورة، وتاريخ التحقق منها ${CHECKED}. الإجراءات والرسوم تتغير؛ تأكد دائماً من الجهة المختصة قبل المراجعة.</span></div>
    ${GUIDE.map(g => `<details class="card"><summary style="font-weight:800;font-size:1.1rem;min-height:44px;display:flex;align-items:center;cursor:pointer">${esc(g.doc)}</summary>
      <ul style="padding-inline-start:20px">${g.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      ${g.links.length ? `<p style="margin:0 0 4px;font-weight:700">روابط مفيدة:</p><ul style="margin:0;padding-inline-start:20px">${g.links.map(l => `<li><a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)}</a></li>`).join('')}</ul>` : ''}
      ${g.src.length ? `<div class="guide-src">المصادر (تاريخ التحقق ${CHECKED}): ${g.src.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join('، ')}</div>` : ''}
    </details>`).join('')}
  </div>`;
}

/* ---------- الموجّه ---------- */
async function route() {
  const h = location.hash.replace(/^#\/?/, '') || '', r = h.split('?')[0] || 'home', q = new URLSearchParams(h.split('?')[1] || '');
  if (!S.onboarded && r !== 'privacy') { updateChrome('onboarding'); return onboarding(); }
  updateChrome(['report', 'claim', 'mine', 'lost', 'found', 'admin'].includes(r) ? 'lostfound' : r);
  window.speechSynthesis && speechSynthesis.cancel();
  app.focus({preventScroll: true}); scrollTo(0, 0);
  try {
    switch (r) {
      case 'home': return home();
      case 'print': return (await import('./print.js')).render(app);
      case 'remind': return (await import('./reminders.js')).render(app);
      case 'scan': return (await import('./scanner.js')).render(app);
      case 'guide': return guide();
      case 'found': return (await import('./found.js')).render(app);
      case 'lostfound': return (await import('./lost.js')).hub(app);
      case 'lost': return (await import('./lost.js')).hub(app, 'lost');
      case 'report': return (await import('./lost.js')).report(app, q.get('id') || '');
      case 'claim': return (await import('./lost.js')).claim(app, q.get('id') || '');
      case 'mine': return (await import('./lost.js')).mine(app);
      case 'admin': return (await import('./lost.js')).admin(app);
      case 'inbox': return inboxScreen();
      case 'settings': return settings();
      default: location.hash = '#/';
    }
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="card stack"><p style="margin:0">تعذّر فتح هذه الصفحة. تحقق من الاتصال إن كانت هذه أول زيارة، ثم أعد المحاولة.</p><a class="btn" href="#/">الرئيسية</a></div>`;
  }
}
addEventListener('hashchange', route);
export const refreshChrome = () => updateChrome((location.hash.replace(/^#\/?/, '') || 'home').split('?')[0] || 'home');

// إشعارات وصلت والتطبيق مغلق: يخزنها عامل الخدمة ثم تُدمج هنا
async function mergePushInbox() {
  try {
    const c = await caches.open('mst-inbox'), ks = await c.keys(); if (!ks.length) return;
    const {pushInbox} = await import('./store.js');
    for (const k of ks) { const d = await (await c.match(k)).json(); pushInbox({key: d.tag || k.url, title: d.title, body: d.body, link: d.link ? '#' + (d.link.split('#')[1] || '/') : '#/lostfound', icon: 'idcard'}); await c.delete(k); }
    refreshChrome();
  } catch (e) {}
}
addEventListener('fcm', async e => {
  const p = e.detail || {}, n = p.notification || {}, d = p.data || {};
  const {pushInbox} = await import('./store.js');
  pushInbox({key: d.tag || String(Date.now()), title: n.title || 'مستمسكات', body: n.body || '', link: d.link ? '#' + (d.link.split('#')[1] || '/') : '#/lostfound', icon: 'idcard'});
  toast(n.title || 'إشعار جديد'); refreshChrome();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) mergePushInbox(); });

applyLook();
mergePushInbox();
checkReminders();
route();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
