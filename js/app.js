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
export function pickPlace() {
  return new Promise(res => {
    let g = S.place ? S.place.gov : null;
    const b = sheet('<div id="pp"></div>', {onClose: () => res()});
    const draw = () => {
      const G = gov(g);
      b.querySelector('#pp').innerHTML = !G ? `
        <h3 style="margin:0">اختر المحافظة</h3>
        <input type="search" id="q" placeholder="ابحث عن محافظتك" aria-label="ابحث عن المحافظة" autofocus>
        <div class="opt-list" id="ol" role="listbox" aria-label="المحافظات">${GOVS.map(x => `<button role="option" data-g="${x.id}" aria-selected="${S.place && S.place.gov === x.id}">${esc(x.name)}</button>`).join('')}</div>
        <p class="small muted" style="margin:0">لا نطلب موقعك الدقيق ولا عنوانك، ويُحفظ اختيارك في جهازك فقط.</p>` : `
        <div class="row"><button class="back" id="bk">${icon('back')} المحافظات</button><h3 style="margin:0">${esc(G.name)}: اختر القضاء</h3></div>
        <input type="search" id="q" placeholder="ابحث عن قضائك" aria-label="ابحث عن القضاء" autofocus>
        <div class="opt-list" id="ol" role="listbox" aria-label="الأقضية">${G.districts.map(x => `<button role="option" data-d="${x.id}" aria-selected="${S.place && S.place.district === x.id}">${esc(x.name)}</button>`).join('')}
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
            S.place = {gov: g, district: 'custom', customDistrict: v}; save(); closeSheet();
          };
          return;
        }
        S.place = {gov: g, district: x.dataset.d}; save(); closeSheet();
      };
    };
    draw();
  });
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
  {id: 'found', cls: 's-found', ic: 'idcard', t: 'عثرت على مستمسك', s: 'ساعد في إعادته لصاحبه', soon: true},
  {id: 'lost', cls: 's-lost', ic: 'search', t: 'فقدت مستمسكاً', s: 'ابحث عن مستمسكاتك', soon: true},
  {id: 'remind', cls: 's-remind', ic: 'calendar', t: 'تذكير التجديد', s: 'تابع صلاحية مستمسكات العائلة'},
  {id: 'scan', cls: 's-scan', ic: 'scan', t: 'ماسح المستمسكات', s: 'تصوير وتحسين وقص'},
  {id: 'guide', cls: 's-guide', ic: 'book', t: 'دليل المستمسكات', s: 'إرشادات الإصدار والتجديد'}
];
function home() {
  app.innerHTML = `<div class="services">${SERVICES.map(x => `
    <a class="svc ${x.cls}" href="#/${x.id}">${icon(x.ic)}<b>${x.t}</b><span>${x.s}</span>${x.soon ? '<em class="badge">قريباً</em>' : ''}</a>`).join('')}</div>
    ${canSpeak() ? `<button class="btn main soft" style="margin-top:14px" data-listen="مرحباً بك في مستمسكات. اختر الخدمة التي تريدها. لطباعة مستمسكاتك اضغط طباعة مستمسكاتي. ولمتابعة تجديد مستمسكات العائلة اضغط تذكير التجديد.">${icon('volume')} استمع إلى التعليمات</button>` : ''}`;
}

/* ---------- المفقودات (المرحلة الثانية) ---------- */
function comingSoon(kind) {
  const found = kind === 'found';
  const title = kind === 'lostfound' ? 'المفقودات' : found ? 'عثرت على مستمسك' : 'فقدت مستمسكاً';
  app.innerHTML = `${screenHead(title)}
  <div class="stack">
    <div class="card stack">
      <span class="badge" style="justify-self:start">قيد الإنشاء — المرحلة الثانية</span>
      <p style="margin:0">${found ? 'ستتيح هذه الخدمة الإبلاغ عن مستمسك وجدته لتصل إلى صاحبه.' : 'ستتيح هذه الخدمة البحث في بلاغات المستمسكات المعثور عليها في منطقتك، وطلب استلامها بأمان.'}
      لم تُفعّل بعد لأنها تحتاج إلى خادم ومشرفين للمراجعة، ولن نطلقها قبل اكتمال حماية الخصوصية.</p>
    </div>
    <div class="card stack">
      <h3 style="margin:0">${icon('shield')} كيف ستحمي خصوصية صاحب المستمسك</h3>
      <ul style="margin:0;padding-inline-start:20px">
        <li>تُحجب الصورة الشخصية والأرقام والرموز والتواقيع داخل جهاز الناشر قبل أي رفع، بحجب معتم غير قابل للإزالة.</li>
        <li>لا تُرفع الصورة الأصلية أبداً، وتُحذف بيانات الموقع المخفية من الصورة.</li>
        <li>يراجع مشرف كل بلاغ قبل نشره، ولا يُنشر الاسم الكامل أو الرقم أو العنوان.</li>
        <li>تصل الإشعارات إلى أهل المحافظة والقضاء المحددين فقط.</li>
      </ul>
    </div>
    ${S.place ? `<p class="muted" style="margin:0">${icon('pin')} منطقتك المحفوظة للإشعارات: ${esc(placeLabel(S.place))}</p>` : ''}
    <a class="btn main alt" href="#/guide">${icon('book')} ماذا أفعل إذا فقدت مستمسكاً؟</a>
  </div>`;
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
  const r = (location.hash.replace(/^#\/?/, '') || '').split('?')[0] || 'home';
  if (!S.onboarded && r !== 'privacy') { updateChrome('onboarding'); return onboarding(); }
  updateChrome(r);
  window.speechSynthesis && speechSynthesis.cancel();
  app.focus({preventScroll: true}); scrollTo(0, 0);
  try {
    switch (r) {
      case 'home': return home();
      case 'print': return (await import('./print.js')).render(app);
      case 'remind': return (await import('./reminders.js')).render(app);
      case 'scan': return (await import('./scanner.js')).render(app);
      case 'guide': return guide();
      case 'found': case 'lost': case 'lostfound': return comingSoon(r);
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

applyLook();
checkReminders();
route();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
