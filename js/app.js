import {$, $$, esc, icon, toast, sheet, closeSheet, ask, canSpeak, screenHead, notify, listenBtn, stopSpeak} from './ui.js';
import {S, save, DOCS, inbox, saveInbox, unread} from './store.js';
import {GOVS, gov, placeLabel, GEO_SOURCE} from './geo.js';
import {GUIDE, CHECKED} from './guide.js';
import {checkReminders, all as allReminders, status as remStatus} from './reminders.js';
import {ART, HEADER_BG} from './art.js';

const app = $('#app');
const root = document.documentElement;

/* ---------- المظهر ---------- */
export function applyLook() {
  const dark = S.theme === 'dark' || (S.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', dark);
  root.classList.toggle('big', !!S.elderly);
  root.classList.toggle('calm', S.motion === false);
  $$('meta[name=theme-color]').forEach(m => { m.content = dark ? '#080F19' : '#047857'; m.removeAttribute('media'); });
  const tb = $('#themeBtn'); if (tb) { tb.innerHTML = icon(dark ? 'sun' : 'moon'); tb.setAttribute('aria-label', dark ? 'التبديل إلى المظهر الفاتح' : 'التبديل إلى المظهر الداكن'); }
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyLook);

// عناصر الرأس والشريط: ترسم أيقوناتها مرة واحدة
$('#hbg').outerHTML = HEADER_BG;
$('#logoMk').innerHTML = icon('logo');
$('#gearBtn').insertAdjacentHTML('afterbegin', icon('gear'));
$('#bellBtn').insertAdjacentHTML('afterbegin', icon('bell'));
$$('#nav a').forEach(a => a.insertAdjacentHTML('afterbegin', icon(a.dataset.ic)));
$('#themeBtn').onclick = () => {
  S.theme = root.classList.contains('dark') ? 'light' : 'dark'; save();
  const go = () => applyLook();
  if (document.startViewTransition && S.motion !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go();
};
const NAV = ['home', 'my', 'lostfound', 'inbox', 'settings'];
function updateChrome(route) {
  const pb = $('#placeBtn');
  pb.hidden = !S.place;
  pb.innerHTML = `${icon('pin')}<span>${esc(placeLabel(S.place))}</span><span class="chev" aria-hidden="true">▾</span>`;
  pb.setAttribute('aria-label', `المنطقة: ${placeLabel(S.place)} — تغيير`);
  $('#top').hidden = route !== 'home';
  $('#nav').hidden = route === 'onboarding';
  document.body.classList.toggle('no-nav', route === 'onboarding');
  $$('#nav a').forEach(a => { if (a.dataset.nav === route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const i = NAV.indexOf(route), ind = $('#navInd');
  ind.style.opacity = i < 0 ? 0 : 1;
  if (i >= 0) ind.style.transform = `translateX(${-i * 100}%)`;
  const n = unread(), d = $('#dot'), c = $('#bellCnt');
  d.hidden = c.hidden = !n; d.textContent = c.textContent = n > 9 ? '9+' : n;
  $('#bellBtn').setAttribute('aria-label', n ? `التنبيهات، ${n} غير مقروءة` : 'التنبيهات');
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
const DOT = {expired: 'var(--red)', week: '#EA580C', soon: '#CA8A04', valid: 'var(--green)', nodate: 'var(--muted)'};
function upcoming(n = 2) {
  return allReminders().map(r => ({r, st: remStatus(r)})).filter(x => x.st.days !== null)
    .sort((x, y) => x.st.days - y.st.days).slice(0, n);
}
const nDays = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n <= 10 ? `${n} أيام` : `${n} يوماً`;
const daysTxt = d => d < 0 ? `انتهت منذ ${nDays(-d)}` : d === 0 ? 'تنتهي اليوم' : `تبقّى ${nDays(d)}`;
function home() {
  const up = upcoming(2), cnt = allReminders().length;
  const go = (t, ic = 'arrow') => `<span class="go">${t} ${icon(ic)}</span>`;
  app.innerHTML = `<div class="bento enter">
    <a class="tile hero t-print" href="#/print">
      <div class="txt">
        <span class="kick">${icon('printer')} طباعة مستمسكاتي</span>
        <h3>مستمسكاتك الأربعة في ورقة واحدة</h3>
        <p>اطبع مستمسكاتك بأبعادها الحقيقية خلال لحظات.</p>
        <span class="btn">ابدأ الطباعة ${icon('arrow')}</span>
      </div>
      ${ART.print()}
    </a>
    <a class="tile wide t-scan" href="#/scan">
      <div class="txt"><h3>ماسح المستمسكات الذكي</h3><p>صوّر، قصّ، حسّن، واحفظ.</p>${go('ابدأ المسح')}</div>
      ${ART.scan()}
    </a>
    <a class="tile sq t-found" href="#/found">${ART.found()}<h3>عثرت على مستمسك</h3><p>ساعد في إعادته إلى صاحبه.</p>${go('أبلغ الآن')}</a>
    <a class="tile sq t-lost" href="#/lost">${ART.lost()}<h3>فقدت مستمسكًا؟</h3><p>ابحث عن مستمسكاتك المفقودة.</p>${go('ابحث الآن')}</a>
    <a class="tile wide t-remind" href="#/remind">
      <div class="txt"><h3>تذكير التجديد</h3><p>تابع صلاحية مستمسكاتك ومستمسكات عائلتك.</p>
        ${up.length ? `<div class="rem-peek">${up.map(({r, st}) => `<span class="pk"><i class="dotc" style="background:${DOT[st.k]}"></i>${esc(r.type)} — ${esc(r.first)}: ${daysTxt(st.days)}</span>`).join('')}</div>`
          : cnt ? '' : '<p class="small" style="color:var(--a-remind);font-weight:600">لم تضف تذكيراً بعد.</p>'}
        ${go(cnt ? 'عرض التذكيرات' : 'أضف أول تذكير')}</div>
      ${ART.remind()}
    </a>
    <a class="tile wide t-guide" href="#/guide">
      <div class="txt"><h3>دليل المستمسكات</h3><p>كل ما تحتاج معرفته عن الإصدار والتجديد.</p>${go('افتح الدليل')}</div>
      ${ART.guide()}
    </a>
  </div>
  <div class="privacy-note">${icon('shield')}<span>صور مستمسكاتك تُعالَج داخل جهازك ولا تُرفع إلى أي خادم.</span></div>
  ${canSpeak() ? `<div class="row" style="margin-top:12px;justify-content:center">${listenBtn('مرحباً بك في مستمسكات. اختر الخدمة التي تريدها. لطباعة مستمسكاتك الأربعة في ورقة واحدة اضغط ابدأ الطباعة. ولمتابعة تجديد مستمسكات العائلة اضغط تذكير التجديد.')}</div>` : ''}`;
  watchArt();
}

// إيقاف حركة الرسوم التي خرجت من الشاشة
let io;
function watchArt() {
  if (!('IntersectionObserver' in window)) return;
  io && io.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off-screen', !e.isIntersecting)));
  $$('.tile', app).forEach(t => io.observe(t));
}

/* ---------- مستمسكاتي ---------- */
function my() {
  const rs = allReminders().map(r => ({r, st: remStatus(r)}));
  const c = k => rs.filter(x => x.st.k === k).length;
  const up = upcoming(4);
  const sd = window.__mstSides || {};
  const scans = Object.values(sd).reduce((n, x) => n + (x.front ? 1 : 0) + (x.back ? 1 : 0), 0);
  app.innerHTML = `${screenHead('مستمسكاتي', {back: '#/'})}
  <div class="enter stack">
    ${rs.length ? `<div class="mine-grid">
      <div class="card stat t-remind"><span class="ic">${icon('calendar')}</span><div><b>${rs.length}</b><div class="small muted">مستمسكات تتابع تجديدها</div></div></div>
      <div class="card stat t-lost"><span class="ic">${icon('bell')}</span><div><b>${c('expired') + c('week') + c('soon')}</b><div class="small muted">تحتاج انتباهك خلال ٣٠ يوماً (منها ${c('expired')} منتهية)</div></div></div>
    </div>
    ${up.length ? `<h3 class="sec-t">${icon('calendar')} أقرب مواعيد الانتهاء</h3>
    <div class="list">${up.map(({r, st}) => `<a class="card rem ${st.k}" href="#/remind" style="text-decoration:none;color:inherit">
      <span class="st">${icon(st.ic)}</span><div><b>${esc(r.type)}</b> — ${esc(r.first)}<div class="small muted">${st.t} · ${daysTxt(st.days)}</div></div></a>`).join('')}</div>` : ''}`
    : `<div class="card empty">${ART.remind()}<h3>لم تضف أي مستمسك بعد</h3><p class="muted">أضف تواريخ انتهاء مستمسكاتك ومستمسكات عائلتك ليذكّرك التطبيق قبل موعدها.</p><a class="btn" href="#/remind">${icon('plus')} أضف أول تذكير</a></div>`}
    <h3 class="sec-t">${icon('layers')} اختصارات</h3>
    <div class="mine-grid">
      <a class="card stat t-print" href="#/print" style="text-decoration:none;color:inherit"><span class="ic">${icon('printer')}</span><div><b style="font-size:1.05rem">طباعة مستمسكاتي</b><div class="small muted">${scans ? `لديك ${scans} صورة مجهزة في هذه الجلسة` : 'الأربعة في ورقة A4 واحدة'}</div></div></a>
      <a class="card stat t-scan" href="#/scan" style="text-decoration:none;color:inherit"><span class="ic">${icon('scan')}</span><div><b style="font-size:1.05rem">الماسح الذكي</b><div class="small muted">صوّر وحسّن واحفظ PDF</div></div></a>
      <a class="card stat t-found" href="#/mine" style="text-decoration:none;color:inherit"><span class="ic">${icon('idcard')}</span><div><b style="font-size:1.05rem">بلاغاتي وطلباتي</b><div class="small muted">المفقودات والمعثور عليها</div></div></a>
      <a class="card stat t-guide" href="#/guide" style="text-decoration:none;color:inherit"><span class="ic">${icon('book')}</span><div><b style="font-size:1.05rem">دليل المستمسكات</b><div class="small muted">الإصدار والتجديد</div></div></a>
    </div>
    <div class="privacy-note">${icon('shield')}<span>لا يحتفظ التطبيق بصور مستمسكاتك؛ تُمسح الصور عند إغلاق الصفحة. المحفوظ هنا هو تواريخ التذكير فقط، في هذا الجهاز.</span></div>
  </div>`;
}

/* ---------- الإشعارات ---------- */
function inboxScreen() {
  checkReminders();
  const a = inbox();
  a.forEach(x => x.read = true); saveInbox(a);
  app.innerHTML = `${screenHead('التنبيهات', {back: '#/'})}
  <div class="stack">
    ${a.length ? a.map(x => `<a class="card" href="${esc(x.link || '#/remind')}" style="text-decoration:none;color:inherit;display:grid;gap:4px">
      <b>${icon(x.icon || 'calendar')} ${esc(x.title)}</b><span>${esc(x.body)}</span><small class="muted">${new Date(x.at).toLocaleString('ar-IQ-u-nu-latn', {timeZone: 'Asia/Baghdad'})}</small></a>`).join('')
      : `<div class="card empty">${ART.remind()}<h3>لا توجد تنبيهات بعد</h3><p class="muted">تظهر هنا تذكيرات تجديد مستمسكات العائلة عند اقتراب موعدها، وإشعارات المستمسكات المعثور عليها في منطقتك إن فعّلتها.</p><a class="btn alt" href="#/remind">${icon('plus')} أضف تذكيراً</a></div>`}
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
  stopSpeak();
  app.focus({preventScroll: true}); scrollTo(0, 0);
  app.classList.remove('page'); void app.offsetWidth; if (r !== 'home') app.classList.add('page');
  document.body.classList.toggle('is-home', r === 'home');
  try {
    switch (r) {
      case 'home': return home();
      case 'my': return my();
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
