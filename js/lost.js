// المفقودات: تصفح البلاغات، بلاغ فقدان خاص، طلب الاستلام، المحادثة المحمية، لوحة المشرف
import {$, $$, esc, icon, toast, sheet, closeSheet, ask, screenHead} from './ui.js';
import {ART} from './art.js';
import {S, todayBaghdad, validISO} from './store.js';
import {GOVS, gov as govOf, placeLabel} from './geo.js';
import {fb, user, googleSignIn, anyUser, isGoogle, isAdminUser, callNotify, signOut} from './fb.js';
import {RTYPES, typeName} from './found.js';
import {choosePlace} from './app.js';

export const STATUS = {pending: 'بانتظار مراجعة المشرف', found: 'تم العثور عليه', matching: 'قيد المطابقة', awaiting: 'بانتظار الاستلام', returned: 'تمت إعادته لصاحبه', expired: 'بلاغ منتهي', deleted: 'بلاغ محذوف', rejected: 'لم يُوافق على نشره'};
const CSTATUS = {pending: 'بانتظار رد العاثر', accepted: 'قبل العاثر التواصل', rejected: 'رفض العاثر الطلب', returned: 'تم التسليم', withdrawn: 'سُحب الطلب'};
const offline = () => `<div class="card stack"><p style="margin:0">${icon('info')} هذه الخدمة تحتاج إلى اتصال بالإنترنت. الطباعة والماسح والتذكير تعمل دون اتصال.</p><button class="btn" onclick="location.reload()">إعادة المحاولة</button></div>`;
const ts = v => v && v.toDate ? v.toDate().toLocaleDateString('ar-IQ-u-nu-latn', {timeZone: 'Asia/Baghdad'}) : '';
let unsub = [];
addEventListener('hashchange', () => { unsub.forEach(f => f()); unsub = []; });

async function guard(app, fn) {
  try { await fn(); } catch (e) { console.error(e); app.innerHTML = screenHead('المفقودات') + (navigator.onLine ? `<div class="card"><p style="margin:0">تعذّر تحميل البيانات. حاول لاحقاً.</p></div>` : offline()); }
}

/* ---------- المركز: البلاغات في منطقتي ---------- */
const SKEL = `<div class="skel" aria-hidden="true"></div><div class="skel" aria-hidden="true"></div><div class="skel" aria-hidden="true"></div><span class="sr">جارٍ التحميل</span>`;
export function hub(app, mode = 'lostfound') {
  const f = {type: '', gov: S.place ? S.place.gov : '', district: S.place && S.place.district !== 'custom' ? S.place.district : '', from: ''};
  const title = mode === 'lost' ? 'فقدت مستمسكاً' : 'المفقودات';
  app.innerHTML = `${screenHead(title, {listen: 'هنا تجد بلاغات المستمسكات المعثور عليها في منطقتك. إذا وجدت مستمسكك اضغط عليه ثم اضغط هذا مستمسكي.'})}
  <div class="stack">
    <div class="row"><a class="btn" href="#/found?new" style="flex:1 1 10em">${icon('idcard')} عثرت على مستمسك</a><button class="btn alt" id="lostBtn" style="flex:1 1 10em">${icon('search')} سجّل مستمسكاً فقدته</button></div>
    <a class="btn soft" href="#/mine">${icon('layers')} بلاغاتي وطلباتي</a>
    <details class="card adv" ${mode === 'lost' ? 'open' : ''}><summary>تصفية البلاغات</summary>
      <div class="stack" style="margin-top:8px">
        <label class="f">نوع المستمسك<select id="ft"><option value="">كل الأنواع</option>${RTYPES.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label>
        <label class="f">المحافظة<select id="fg"><option value="">كل المحافظات</option>${GOVS.map(g => `<option value="${g.id}" ${g.id === f.gov ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>
        <label class="f">القضاء<select id="fd"></select></label>
        <label class="f">منذ تاريخ<input type="date" id="ff" max="${todayBaghdad()}"></label>
      </div></details>
    <div id="list" class="list" aria-live="polite">${SKEL}</div>
  </div>`;
  const fd = $('#fd');
  const fillD = () => { const g = govOf(f.gov); fd.innerHTML = `<option value="">كل الأقضية</option>` + (g ? g.districts.map(d => `<option value="${d.id}" ${d.id === f.district ? 'selected' : ''}>${esc(d.name)}</option>`).join('') : ''); fd.disabled = !g; };
  fillD();
  $('#ft').onchange = e => { f.type = e.target.value; load(); };
  $('#fg').onchange = e => { f.gov = e.target.value; f.district = ''; fillD(); load(); };
  fd.onchange = e => { f.district = e.target.value; load(); };
  $('#ff').onchange = e => { f.from = e.target.value; load(); };
  $('#lostBtn').onclick = () => lostForm();
  const load = () => guard(app, async () => {
    const L = $('#list'); L.innerHTML = SKEL;
    const {db, F} = await fb();
    const w = [F.where('pub', '==', true)];
    if (f.gov) w.push(F.where('gov', '==', f.gov));
    if (f.district) w.push(F.where('district', '==', f.district));
    if (f.type) w.push(F.where('type', '==', f.type));
    const snap = await F.getDocs(F.query(F.collection(db, 'reports'), ...w, F.limit(200)));
    let rows = snap.docs.map(d => ({id: d.id, ...d.data()})).filter(r => !f.from || r.foundDate >= f.from);
    rows.sort((a, b) => (b.approvedAt?.seconds || 0) - (a.approvedAt?.seconds || 0));
    L.innerHTML = rows.length ? rows.map(card).join('') : `<div class="card empty">${ART.lost()}<h3>لا توجد بلاغات منشورة${f.district ? ' في هذا القضاء' : ''} بعد</h3><p class="muted">سجّل مستمسكك المفقود ليصلك إشعار إذا عُثر على مثله في قضائك.</p></div>`;
  });
  load();
}
const card = r => `<a class="card" href="#/report?id=${esc(r.id)}" style="text-decoration:none;color:inherit;display:grid;gap:4px">
  <b style="font-size:1.08rem;display:flex;align-items:center;gap:6px;color:var(--a-found)">${icon('idcard')} <span style="color:var(--ink)">${esc(typeName(r.type))}</span></b>
  <span>${icon('pin')} ${esc((govOf(r.gov) || {}).name || '')} — ${esc(r.districtName)}، ${esc(r.area)}</span>
  <span class="muted small">عُثر عليه في ${esc(r.foundDate)} · ${esc(STATUS[r.status] || '')}</span></a>`;

/* ---------- بلاغ فقدان خاص (للمطابقة فقط، لا يُنشر) ---------- */
async function lostForm(place = S.place ? {...S.place} : null, type = 'wataniya', date = todayBaghdad()) {
  const b = sheet(`<h3 style="margin:0">سجّل مستمسكاً فقدته</h3>
    <p class="muted" style="margin:0">لا يُنشر هذا البلاغ. يصلك إشعار إذا نُشر بلاغ عثور على مستمسك من النوع نفسه في القضاء نفسه.</p>
    <label class="f">نوع المستمسك<select id="lt">${RTYPES.map(t => `<option value="${t.id}" ${t.id === type ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
    <div class="f"><span style="font-weight:700">أين فقدته؟</span><button class="btn alt" id="lp">${icon('pin')} ${place ? esc(placeLabel(place)) : 'اختر المحافظة والقضاء'}</button></div>
    <label class="f">تاريخ الفقدان التقريبي<input type="date" id="ld" max="${todayBaghdad()}" value="${date}"></label>
    <p id="er" role="alert" style="color:var(--red);margin:0;min-height:1em"></p>
    <button class="btn main" id="ok">${icon('check')} حفظ وتفعيل التنبيه</button><button class="btn main soft" id="cn">إلغاء</button>`);
  b.querySelector('#cn').onclick = closeSheet;
  b.querySelector('#lp').onclick = async () => {
    const t = b.querySelector('#lt').value, d = b.querySelector('#ld').value;
    const p = await choosePlace(place); lostForm(p || place, t, d);
  };
  b.querySelector('#ok').onclick = async () => {
    const d = b.querySelector('#ld').value, er = b.querySelector('#er');
    if (!place) return er.textContent = 'اختر المحافظة والقضاء.';
    if (!validISO(d) || d > todayBaghdad()) return er.textContent = 'التاريخ غير صحيح.';
    try {
      const u = await anyUser(); const {db, F} = await fb();
      await F.addDoc(F.collection(db, 'lost'), {type: b.querySelector('#lt').value, gov: place.gov, district: place.district, lostDate: d, ownerUid: u.uid, status: 'open', createdAt: F.serverTimestamp()});
      closeSheet(); toast('حُفظ بلاغك الخاص');
      const {enableFoundAlerts} = await import('./app.js'); await enableFoundAlerts(true);
    } catch (e) { console.error(e); er.textContent = navigator.onLine ? 'تعذّر الحفظ.' : 'يحتاج الحفظ إلى اتصال بالإنترنت.'; }
  };
}

/* ---------- تفاصيل البلاغ ---------- */
export function report(app, id) {
  guard(app, async () => {
    app.innerHTML = screenHead('بلاغ عثور', {back: '#/lostfound'}) + SKEL;
    const {db, F} = await fb(); const u = await user();
    const s = await F.getDoc(F.doc(db, 'reports', id));
    if (!s.exists()) { app.innerHTML = screenHead('بلاغ عثور', {back: '#/lostfound'}) + '<div class="card"><p style="margin:0">البلاغ غير موجود أو لم يُنشر بعد.</p></div>'; return; }
    const r = {id, ...s.data()}, mine = u && u.uid === r.ownerUid, admin = isAdminUser(u);
    let img = null; if (r.hasImage) { try { const i = await F.getDoc(F.doc(db, 'reportImages', id)); img = i.exists() ? i.data().jpeg : null; } catch (e) {} }
    app.innerHTML = `${screenHead('بلاغ عثور', {back: '#/lostfound'})}
    <div class="stack">
      <div class="card stack">
        ${img && /^data:image\/jpeg;base64,/.test(img) ? `<img src="${img}" alt="صورة محجوبة للمستمسك" style="width:100%;border-radius:8px">` : ''}
        <b style="font-size:1.2rem">${esc(typeName(r.type))}</b>
        <span>${icon('pin')} ${esc((govOf(r.gov) || {}).name || '')} — ${esc(r.districtName)}، ${esc(r.area)}</span>
        <span>تاريخ العثور: ${esc(r.foundDate)}</span>
        ${r.note ? `<span>${esc(r.note)}</span>` : ''}
        <span class="badge" style="justify-self:start">${esc(STATUS[r.status] || r.status)}</span>
        ${mine ? `<span class="small muted">رقم البلاغ: <b dir="ltr">${esc(r.ref)}</b></span>` : ''}
      </div>
      ${!mine && r.pub ? `<button class="btn main" id="claim">${icon('check')} هذا مستمسكي</button>
        <p class="small muted" style="margin:0">سيُطلب منك ما يثبت ملكيتك، ولا يراه إلا العاثر والمشرف.</p>` : ''}
      ${mine && r.pub ? `<div class="card stack"><b>حالة المستمسك</b>
        <div class="row">${['found', 'matching', 'awaiting', 'returned'].map(k => `<button class="btn sm ${r.status === k ? '' : 'soft'}" data-st="${k}">${STATUS[k]}</button>`).join('')}</div></div>` : ''}
      ${mine ? `<div id="claims" class="stack"></div><button class="btn soft" id="del">${icon('trash')} حذف البلاغ</button>` : ''}
      ${!mine && r.pub ? `<button class="btn sm soft" id="abuse">الإبلاغ عن بلاغ مسيء أو كاذب</button>` : ''}
      ${admin ? `<a class="btn alt" href="#/admin">لوحة المشرف</a>` : ''}
    </div>`;
    $('#claim') && ($('#claim').onclick = () => claimForm(r));
    $('#abuse') && ($('#abuse').onclick = () => abuseForm(r));
    $$('[data-st]', app).forEach(b => b.onclick = async () => { await F.updateDoc(F.doc(db, 'reports', id), {status: b.dataset.st, pub: true, updatedAt: F.serverTimestamp()}); toast('حُدّثت الحالة'); report(app, id); });
    $('#del') && ($('#del').onclick = async () => { if (!await ask('حذف البلاغ؟', 'يختفي من القائمة العامة ومن الإشعارات.', 'حذف', 'إلغاء', true)) return;
      await F.updateDoc(F.doc(db, 'reports', id), {status: 'deleted', pub: false, updatedAt: F.serverTimestamp()}); try { await F.deleteDoc(F.doc(db, 'reportImages', id)); } catch (e) {} toast('حُذف البلاغ'); location.hash = '#/mine'; });
    if (mine) {
      const cs = await F.getDocs(F.query(F.collection(db, 'claims'), F.where('finderUid', '==', u.uid), F.where('reportId', '==', id)));
      $('#claims').innerHTML = cs.size ? `<b>طلبات الاستلام (${cs.size})</b>` + cs.docs.map(d => `<a class="card" href="#/claim?id=${d.id}" style="text-decoration:none;color:inherit">${icon('idcard')} طلب بتاريخ ${ts(d.data().createdAt)} — ${esc(CSTATUS[d.data().status] || '')}</a>`).join('') : '<p class="muted small" style="margin:0">لا توجد طلبات استلام بعد.</p>';
    }
  });
}
function claimForm(r) {
  const b = sheet(`<h3 style="margin:0">هذا مستمسكي</h3>
    <p style="margin:0">اكتب ما يثبت أن المستمسك لك، مثل الاسم الثلاثي كما هو مكتوب فيه. <b>لا يراه إلا العاثر والمشرف.</b></p>
    <label class="f">إثبات الملكية<textarea id="pf" maxlength="300" rows="3"></textarea></label>
    <div class="warnbox small">${icon('shield')}<span>للتسليم: التقِ بالعاثر في مكان عام، أو اطلب تسليمه عبر أقرب مركز شرطة. لا ترسل رقم المستمسك أو صورته في المحادثة.</span></div>
    <p class="small muted" style="margin:0">يلزم تسجيل الدخول بحساب جوجل. لا يظهر بريدك للعاثر.</p>
    <p id="er" role="alert" style="color:var(--red);margin:0;min-height:1em"></p>
    <button class="btn main" id="ok">إرسال الطلب</button><button class="btn main soft" id="cn">إلغاء</button>`);
  b.querySelector('#cn').onclick = closeSheet;
  b.querySelector('#ok').onclick = async () => {
    const proof = b.querySelector('#pf').value.trim(), er = b.querySelector('#er');
    if (proof.length < 5) return er.textContent = 'اكتب ما يثبت ملكيتك.';
    try {
      const u = await googleSignIn(); if (!u) return;
      if (u.uid === r.ownerUid) return er.textContent = 'أنت من نشر هذا البلاغ.';
      const {db, F} = await fb();
      const c = await F.addDoc(F.collection(db, 'claims'), {reportId: r.id, claimantUid: u.uid, finderUid: r.ownerUid, proof: proof.slice(0, 300), status: 'pending', createdAt: F.serverTimestamp()});
      callNotify('/claim', {id: c.id}).catch(() => {});
      closeSheet(); toast('أُرسل طلبك إلى العاثر'); location.hash = '#/claim?id=' + c.id;
    } catch (e) { console.error(e); er.textContent = 'تعذّر الإرسال. حاول مرة أخرى.'; }
  };
}
function abuseForm(r) {
  const b = sheet(`<h3 style="margin:0">الإبلاغ عن هذا البلاغ</h3>
    <label class="f">السبب<select id="rs"><option>يكشف بيانات شخصية</option><option>بلاغ كاذب أو احتيال</option><option>محتوى مسيء</option><option>سبب آخر</option></select></label>
    <button class="btn main red" id="ok">إرسال</button><button class="btn main soft" id="cn">إلغاء</button>`);
  b.querySelector('#cn').onclick = closeSheet;
  b.querySelector('#ok').onclick = async () => {
    try { const u = await anyUser(); const {db, F} = await fb();
      await F.addDoc(F.collection(db, 'abuse'), {reportId: r.id, reason: b.querySelector('#rs').value, uid: u.uid, createdAt: F.serverTimestamp()});
      closeSheet(); toast('شكراً، سيراجعه المشرف'); } catch (e) { toast('تعذّر الإرسال'); }
  };
}

/* ---------- طلب الاستلام والمحادثة ---------- */
export function claim(app, id) {
  guard(app, async () => {
    const {db, F} = await fb(); const u = await user();
    if (!u) { app.innerHTML = screenHead('طلب استلام', {back: '#/mine'}) + `<div class="card stack"><p style="margin:0">سجّل الدخول لعرض الطلب.</p><button class="btn" id="si">تسجيل الدخول بحساب جوجل</button></div>`; $('#si').onclick = async () => { await googleSignIn(); claim(app, id); }; return; }
    const cref = F.doc(db, 'claims', id), cs = await F.getDoc(cref);
    if (!cs.exists()) { app.innerHTML = screenHead('طلب استلام', {back: '#/mine'}) + '<div class="card"><p style="margin:0">الطلب غير موجود.</p></div>'; return; }
    const c = cs.data(), finder = u.uid === c.finderUid, open = ['pending', 'accepted'].includes(c.status);
    app.innerHTML = `${screenHead('طلب استلام', {back: '#/mine'})}
    <div class="stack">
      <div class="card stack">
        <span class="badge" style="justify-self:start">${esc(CSTATUS[c.status] || c.status)}</span>
        ${finder ? `<b>ما كتبه صاحب الطلب لإثبات ملكيته:</b><p style="margin:0;white-space:pre-wrap">${esc(c.proof)}</p><p class="small muted" style="margin:0">قارنه بما في المستمسك قبل الاتفاق على التسليم.</p>` : '<p style="margin:0">أُرسل طلبك إلى العاثر. تابع المحادثة هنا.</p>'}
        <a href="#/report?id=${esc(c.reportId)}">عرض البلاغ</a>
      </div>
      <div class="warnbox small">${icon('shield')}<span>سلّموا المستمسك في مكان عام أو عبر أقرب مركز شرطة. لا ترسلوا أرقام المستمسكات أو صورها هنا.</span></div>
      ${finder && c.status === 'pending' ? `<div class="row"><button class="btn" id="acc" style="flex:1">${icon('check')} الإثبات صحيح</button><button class="btn soft" id="rej" style="flex:1">${icon('x')} الإثبات غير صحيح</button></div>` : ''}
      ${c.status === 'accepted' ? `<button class="btn main" id="ret">${icon('check')} تم تسليم المستمسك لصاحبه</button>` : ''}
      ${!finder && open ? `<button class="btn sm soft" id="wd">سحب الطلب</button>` : ''}
      <div class="card stack"><b>المحادثة</b><div id="msgs" class="stack" style="max-height:50vh;overflow:auto"></div>
        ${open ? `<div class="row" style="flex-wrap:nowrap"><input type="text" id="mt" maxlength="500" placeholder="اكتب رسالتك" aria-label="الرسالة"><button class="btn" id="snd">إرسال</button></div>` : '<p class="muted small" style="margin:0">المحادثة مغلقة.</p>'}
      </div>
    </div>`;
    const set = async st => { await F.updateDoc(cref, {status: st, updatedAt: F.serverTimestamp()}); if (st === 'returned' && finder) { try { await F.updateDoc(F.doc(db, 'reports', c.reportId), {status: 'returned', pub: true, updatedAt: F.serverTimestamp()}); } catch (e) {} } claim(app, id); };
    $('#acc') && ($('#acc').onclick = () => set('accepted'));
    $('#rej') && ($('#rej').onclick = async () => { if (await ask('رفض الطلب؟', 'لن يستطيع صاحب الطلب مراسلتك بعد الرفض.', 'رفض', 'إلغاء', true)) set('rejected'); });
    $('#ret') && ($('#ret').onclick = async () => { if (await ask('تأكيد التسليم؟', 'ستُعلَّم الحالة: تمت إعادته لصاحبه.', 'نعم، تم التسليم', 'إلغاء')) { await set('returned'); toast('شكراً لأمانتكم! أُعيد المستمسك لصاحبه', 5000); } });
    $('#wd') && ($('#wd').onclick = () => set('withdrawn'));
    const box = $('#msgs');
    unsub.push(F.onSnapshot(F.query(F.collection(db, 'claims', id, 'messages'), F.orderBy('at'), F.limit(300)), snap => {
      box.innerHTML = snap.size ? snap.docs.map(d => { const m = d.data(), me = m.from === u.uid; return `<div style="justify-self:${me ? 'start' : 'end'};max-width:85%;background:${me ? 'var(--c-print)' : 'var(--surface2)'};border-radius:12px;padding:8px 12px"><span style="white-space:pre-wrap">${esc(m.text)}</span><br><small class="muted">${me ? 'أنت' : finder ? 'صاحب الطلب' : 'العاثر'}</small></div>`; }).join('') : '<p class="muted small" style="margin:0">لا رسائل بعد.</p>';
      box.scrollTop = box.scrollHeight;
    }, () => {}));
    const send = async () => {
      const t = $('#mt'), v = t.value.trim(); if (!v) return;
      if (/\d{8,}/.test(v.replace(/\s/g, '')) && !await ask('يبدو أن الرسالة فيها رقم طويل', 'لا ترسل أرقام المستمسكات. إن كان رقم هاتف فتأكد أنك تريد مشاركته.', 'إرسال على أي حال', 'تعديل')) return;
      t.value = ''; await F.addDoc(F.collection(db, 'claims', id, 'messages'), {from: u.uid, text: v.slice(0, 500), at: F.serverTimestamp()});
      callNotify('/message', {id}).catch(() => {});
    };
    $('#snd') && ($('#snd').onclick = send);
    $('#mt') && ($('#mt').onkeydown = e => { if (e.key === 'Enter') send(); });
  });
}

/* ---------- بلاغاتي وطلباتي ---------- */
export function mine(app) {
  guard(app, async () => {
    const {db, F} = await fb(); const u = await user();
    app.innerHTML = `${screenHead('بلاغاتي وطلباتي', {back: '#/lostfound'})}<div id="mn" class="stack">${SKEL}</div>`;
    if (!u) { $('#mn').innerHTML = `<div class="card stack"><p style="margin:0">لا توجد بلاغات على هذا الجهاز بعد.</p></div>`; return; }
    const q = (c, f, v) => F.getDocs(F.query(F.collection(db, c), F.where(f, '==', v)));
    const [rs, ls, c1, c2] = await Promise.all([q('reports', 'ownerUid', u.uid), q('lost', 'ownerUid', u.uid), isGoogle(u) ? q('claims', 'claimantUid', u.uid) : null, isGoogle(u) ? q('claims', 'finderUid', u.uid) : null]);
    const sec = (t, h) => `<div class="stack"><h3 style="margin:8px 0 0">${t}</h3>${h}</div>`;
    $('#mn').innerHTML =
      sec('مستمسكات عثرت عليها', rs.size ? rs.docs.map(d => ({id: d.id, ...d.data()})).map(r => `<a class="card" href="#/report?id=${r.id}" style="text-decoration:none;color:inherit;display:grid;gap:2px"><b>${esc(typeName(r.type))} — <span dir="ltr">${esc(r.ref)}</span></b><span>${esc(r.districtName)}، ${esc(r.area)}</span><span class="badge" style="justify-self:start">${esc(STATUS[r.status] || '')}</span></a>`).join('') : '<p class="muted small" style="margin:0">لا شيء.</p>') +
      sec('مستمسكات فقدتها (خاصة بك)', ls.size ? ls.docs.map(d => ({id: d.id, ...d.data()})).map(l => `<div class="card row"><span style="flex:1">${esc(typeName(l.type))} — ${esc(placeLabel({gov: l.gov, district: l.district}))}<br><small class="muted">${l.status === 'open' ? 'التنبيه مفعّل' : l.status === 'recovered' ? 'استُعيد' : 'مغلق'}</small></span>${l.status === 'open' ? `<button class="btn sm" data-rec="${l.id}">${icon('check')} استعدته</button>` : ''}<button class="btn sm soft" data-ldel="${l.id}" aria-label="حذف">${icon('trash')}</button></div>`).join('') : '<p class="muted small" style="margin:0">لا شيء.</p>') +
      sec('طلبات الاستلام', [...(c1 ? c1.docs : []), ...(c2 ? c2.docs : [])].map(d => `<a class="card" href="#/claim?id=${d.id}" style="text-decoration:none;color:inherit">${d.data().finderUid === u.uid ? 'طلب على مستمسك عثرت عليه' : 'طلبك لاستلام مستمسك'} — ${esc(CSTATUS[d.data().status] || '')}</a>`).join('') || '<p class="muted small" style="margin:0">لا شيء.</p>') +
      (isGoogle(u) ? `<button class="btn soft" id="so">تسجيل الخروج من حساب جوجل</button>` : '');
    $$('[data-rec]', app).forEach(b => b.onclick = async () => { await F.updateDoc(F.doc(db, 'lost', b.dataset.rec), {status: 'recovered'}); toast('الحمد لله على السلامة'); mine(app); });
    $$('[data-ldel]', app).forEach(b => b.onclick = async () => { if (await ask('حذف هذا البلاغ الخاص؟', '', 'حذف', 'إلغاء', true)) { await F.deleteDoc(F.doc(db, 'lost', b.dataset.ldel)); mine(app); } });
    $('#so') && ($('#so').onclick = async () => { await signOut(); toast('خرجت من الحساب'); mine(app); });
  });
}

/* ---------- لوحة المشرف ---------- */
export function admin(app) {
  guard(app, async () => {
    const {db, F} = await fb(); let u = await user();
    if (!isAdminUser(u)) {
      app.innerHTML = `${screenHead('لوحة المشرف')}<div class="card stack"><p style="margin:0">هذه الصفحة للمشرف فقط.</p><button class="btn" id="si">تسجيل الدخول بحساب المشرف</button></div>`;
      $('#si').onclick = async () => { u = await googleSignIn(); if (isAdminUser(u)) admin(app); else toast('هذا الحساب ليس حساب المشرف'); };
      return;
    }
    const audit = (action, target) => F.addDoc(F.collection(db, 'audit'), {action, target, by: u.uid, at: F.serverTimestamp()}).catch(() => {});
    const [pend, ab, ...counts] = await Promise.all([
      F.getDocs(F.query(F.collection(db, 'reports'), F.where('status', '==', 'pending'), F.limit(100))),
      F.getDocs(F.query(F.collection(db, 'abuse'), F.limit(100))),
      ...['pending', 'found', 'returned', 'rejected', 'expired'].map(s => F.getCountFromServer(F.query(F.collection(db, 'reports'), F.where('status', '==', s))).then(x => [s, x.data().count]).catch(() => [s, '؟']))
    ]);
    app.innerHTML = `${screenHead('لوحة المشرف')}
    <div class="stack">
      <div class="row small">${counts.map(([s, n]) => `<span class="badge">${STATUS[s]}: ${n}</span>`).join('')}</div>
      <h3 style="margin:8px 0 0">بلاغات بانتظار المراجعة (${pend.size})</h3>
      <p class="small muted" style="margin:0">تحقق أن الصورة لا تُظهر وجهاً أو اسماً أو رقماً أو رمزاً، وأن النص خالٍ من البيانات الشخصية.</p>
      <div id="pd" class="stack"></div>
      <h3 style="margin:8px 0 0">بلاغات الإساءة (${ab.size})</h3>
      <div class="stack">${ab.docs.map(d => `<div class="card row"><span style="flex:1">${esc(d.data().reason)} — <a href="#/report?id=${esc(d.data().reportId)}">البلاغ</a></span>
        <button class="btn sm red" data-rm="${esc(d.data().reportId)}" data-ab="${d.id}">إزالة البلاغ</button><button class="btn sm soft" data-dis="${d.id}">تجاهل</button></div>`).join('') || '<p class="muted small" style="margin:0">لا شيء.</p>'}</div>
    </div>`;
    const pd = $('#pd');
    for (const d of pend.docs) {
      const r = {id: d.id, ...d.data()};
      let img = null; if (r.hasImage) { try { const i = await F.getDoc(F.doc(db, 'reportImages', r.id)); img = i.exists() ? i.data().jpeg : null; } catch (e) {} }
      const el = document.createElement('div'); el.className = 'card stack';
      el.innerHTML = `${img && /^data:image\/jpeg;base64,/.test(img) ? `<img src="${img}" alt="" style="width:100%;border-radius:8px">` : '<span class="muted small">بلا صورة</span>'}
        <b>${esc(typeName(r.type))} — <span dir="ltr">${esc(r.ref)}</span></b><span>${esc((govOf(r.gov) || {}).name || r.gov)} — ${esc(r.districtName)}، ${esc(r.area)}</span>
        <span class="muted small">عُثر عليه ${esc(r.foundDate)} · أُرسل ${ts(r.createdAt)}</span>${r.note ? `<span>${esc(r.note)}</span>` : ''}
        <div class="row"><button class="btn" data-ap="${r.id}" style="flex:1">${icon('check')} موافقة ونشر</button><button class="btn soft" data-rj="${r.id}" style="flex:1">${icon('x')} رفض</button></div>`;
      pd.appendChild(el);
    }
    if (!pend.size) pd.innerHTML = '<p class="muted small" style="margin:0">لا توجد بلاغات بانتظار المراجعة.</p>';
    $$('[data-ap]', app).forEach(b => b.onclick = async () => {
      b.disabled = true; const id = b.dataset.ap;
      await F.updateDoc(F.doc(db, 'reports', id), {status: 'found', pub: true, approvedAt: F.serverTimestamp(), reviewedBy: u.uid});
      audit('approve', id);
      try { const res = await callNotify('/approved', {id}); toast(`نُشر البلاغ وأُرسل الإشعار${res && res.matched ? ` (ومطابقة ${res.matched})` : ''}`); } catch (e) { toast('نُشر البلاغ، لكن تعذّر إرسال الإشعار'); }
      admin(app);
    });
    $$('[data-rj]', app).forEach(b => b.onclick = async () => {
      if (!await ask('رفض البلاغ؟', 'لن يُنشر، وتُحذف صورته.', 'رفض', 'إلغاء', true)) return;
      await F.updateDoc(F.doc(db, 'reports', b.dataset.rj), {status: 'rejected', pub: false, reviewedBy: u.uid});
      try { await F.deleteDoc(F.doc(db, 'reportImages', b.dataset.rj)); } catch (e) {}
      audit('reject', b.dataset.rj); admin(app);
    });
    $$('[data-rm]', app).forEach(b => b.onclick = async () => {
      if (!await ask('إزالة البلاغ المُبلَّغ عنه؟', '', 'إزالة', 'إلغاء', true)) return;
      await F.updateDoc(F.doc(db, 'reports', b.dataset.rm), {status: 'deleted', pub: false, reviewedBy: u.uid});
      try { await F.deleteDoc(F.doc(db, 'reportImages', b.dataset.rm)); } catch (e) {}
      await F.deleteDoc(F.doc(db, 'abuse', b.dataset.ab)); audit('remove', b.dataset.rm); admin(app);
    });
    $$('[data-dis]', app).forEach(b => b.onclick = async () => { await F.deleteDoc(F.doc(db, 'abuse', b.dataset.dis)); audit('dismiss-abuse', b.dataset.dis); admin(app); });
  });
}
