// «عثرت على مستمسك»: تصوير ← حجب داخل الجهاز ← معلومات عامة ← معاينة الخصوصية ← إرسال للمراجعة
import {$, $$, esc, icon, toast, sheet, closeSheet, pickFiles, screenHead} from './ui.js';
import {S, DOCS, doc, todayBaghdad, validISO} from './store.js';
import {loadFile, detect, quadRatio, orient} from './imaging.js';
import {newSide, renderAt, openEditor, thumb} from './editor.js';
import {placeLabel, gov as govOf, district as distOf} from './geo.js';
import {fb, googleSignIn, refCode} from './fb.js';
import {choosePlace} from './app.js';

export const RTYPES = [...DOCS.map(d => ({id: d.id, name: d.name})), {id: 'passport', name: 'جواز السفر'}, {id: 'driving', name: 'إجازة السوق'}, {id: 'other', name: 'مستمسك آخر'}];
export const typeName = id => (RTYPES.find(t => t.id === id) || {name: 'مستمسك'}).name;

let F = null, app;
const reset = () => { F = {step: 1, side: null, type: null, keep: 0.1, flip: false, boxes: [], noImage: false, place: S.place ? {...S.place} : null, area: '', date: todayBaghdad(), note: '', redacted: null}; };

export function render(a) { app = a; if (!F || location.hash.includes('new')) reset(); draw(); }
function draw() {
  ({1: s1, 2: s2, 3: s3, 4: s4, 5: done})[F.step]();
  const bk = $('#fBack'); if (bk && F.step > 1 && F.step < 5) bk.onclick = e => { e.preventDefault(); F.step = F.step === 3 && F.noImage ? 1 : F.step - 1; draw(); };
}
function head(title, sub) {
  return `<div class="screen-head"><a class="back" href="#/" id="fBack">${icon('back')} ${F.step > 1 ? 'السابق' : 'رجوع'}</a><h2>عثرت على مستمسك</h2>
  <button class="listen" data-listen="شكراً لأمانتك. صوّر المستمسك، ثم يحجب التطبيق الصورة والأرقام قبل الإرسال، ثم اكتب المنطقة العامة التي وجدته فيها.">${icon('volume')}<span class="sr">استمع إلى التعليمات</span></button></div>
  <div class="steps">${[1, 2, 3, 4].map(i => `<span class="${i <= F.step ? 'on' : ''}"></span>`).join('')}</div>
  <h3 class="step-title">${title}</h3>${sub ? `<p class="muted" style="margin:0 0 12px">${sub}</p>` : ''}`;
}

/* ١. التصوير */
function s1() {
  app.innerHTML = `${head('١. صوّر المستمسك', 'شكراً لأمانتك. الصورة الأصلية لا تُرفع أبداً؛ يُحجب كل ما فيها داخل جهازك قبل الإرسال.')}
  <div class="stack">
    <button class="btn main" id="cam">${icon('camera')} تصوير المستمسك</button>
    <button class="btn main alt" id="gal">${icon('image')} اختيار صورة من الاستوديو</button>
    <button class="btn main soft" id="noimg">إرسال بلاغ بلا صورة</button>
    <div class="okbox small">${icon('shield')} يمكنك أيضاً تسليم المستمسك إلى أقرب مركز شرطة أو الجهة التي أصدرته.</div>
  </div>`;
  const go = async files => {
    if (!files[0]) return; toast('جارٍ المعالجة…', 20000);
    try {
      const src = await loadFile(files[0]);
      const c = detect(src).corners, r = Math.max(quadRatio(c), 1 / quadRatio(c));
      const guess = DOCS.map(d => ({d, e: Math.abs(Math.log(r / (Math.max(d.w, d.h) / Math.min(d.w, d.h))))})).sort((a, b) => a.e - b.e)[0].d;
      F.type = guess.id; F.side = newSide(src, guess); F.noImage = false; F.boxes = []; F.flip = false;
      toast('', 1); F.step = 2; draw();
    } catch (e) { toast('تعذّر فتح الصورة'); }
  };
  $('#cam').onclick = () => pickFiles({camera: true}).then(go);
  $('#gal').onclick = () => pickFiles().then(go);
  $('#noimg').onclick = () => { F.noImage = true; F.side = null; F.step = 3; draw(); };
}

/* ٢. الحجب داخل الجهاز */
function dimsFor() { return doc(F.type) || {w: 85.6, h: 53.98}; }
export function redact(side, dims, keep, flip, boxes, maxW = 640) {
  const c = renderAt(side, dims, 900, true);
  const W = Math.min(maxW, c.width), H = Math.round(c.height * W / c.width);
  const o = document.createElement('canvas'); o.width = W; o.height = H;
  const x = o.getContext('2d');
  if (flip) { x.translate(W, H); x.rotate(Math.PI); }
  x.drawImage(c, 0, 0, W, H); x.setTransform(1, 0, 0, 1, 0, 0);
  // حجب معتم لكل ما تحت الشريط العلوي، ولكل مربع يضيفه المستخدم
  x.fillStyle = '#2b2f2d';
  x.fillRect(0, Math.round(H * keep), W, H);
  boxes.forEach(b => x.fillRect(b[0] * W, b[1] * H, b[2] * W, b[3] * H));
  x.fillStyle = '#ffffffcc'; x.font = `bold ${Math.round(W / 18)}px Tajawal, sans-serif`; x.textAlign = 'center';
  x.fillText('محجوب لحماية صاحب المستمسك', W / 2, H * keep + (H * (1 - keep)) / 2);
  return o;
}
function s2() {
  app.innerHTML = `${head('٢. راجع الحجب', 'يظهر للناس الشريط العلوي فقط (اسم الجهة ونوع المستمسك)، وكل ما سواه محجوب حجباً معتماً لا يمكن إزالته.')}
  <div class="stack">
    <label class="f">نوع المستمسك<select id="ty">${RTYPES.map(t => `<option value="${t.id}" ${t.id === F.type ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
    <div class="card" style="padding:8px"><canvas id="rc" style="width:100%;display:block;touch-action:none;border-radius:6px"></canvas></div>
    <p class="small muted" style="margin:0">إن ظهر في الشريط أي اسم أو رقم أو جزء من صورة شخصية، اسحب بإصبعك فوقه لحجبه، أو صغّر الشريط.</p>
    <label class="sl"><span>الشريط الظاهر</span><input type="range" id="kp" min="0" max="0.2" step="0.01" value="${F.keep}"><output id="kpo">${Math.round(F.keep * 100)}%</output></label>
    <div class="row">
      <button class="btn sm alt" id="fl">${icon('refresh')} تدوير ١٨٠°</button>
      <button class="btn sm alt" id="crop">${icon('wand')} ضبط القص</button>
      <button class="btn sm soft" id="ub" ${F.boxes.length ? '' : 'disabled'}>${icon('undo')} إزالة آخر حجب</button>
    </div>
    <button class="btn main" id="next">${icon('check')} الحجب مناسب — التالي</button>
    <button class="btn main soft" id="hideall">إخفاء الصورة كلها وإرسال بلاغ نصي</button>
  </div>`;
  const cv = $('#rc');
  const paint = () => { const r = redact(F.side, dimsFor(), F.keep, F.flip, F.boxes); cv.width = r.width; cv.height = r.height; cv.getContext('2d').drawImage(r, 0, 0); };
  paint();
  $('#ty').onchange = e => { F.type = e.target.value; const d = doc(F.type); if (d) { F.side.corners = orient(F.side.corners, d); thumb(F.side, d); } paint(); };
  $('#kp').oninput = e => { F.keep = +e.target.value; $('#kpo').textContent = Math.round(F.keep * 100) + '%'; paint(); };
  $('#fl').onclick = () => { F.flip = !F.flip; F.boxes = []; paint(); };
  $('#crop').onclick = () => openEditor(F.side, {dims: dimsFor(), title: 'ضبط قص المستمسك', onApply: () => paint()});
  $('#ub').onclick = () => { F.boxes.pop(); paint(); $('#ub').disabled = !F.boxes.length; };
  let st = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); st = pos(e); };
  cv.onpointermove = e => { if (!st) return; const p = pos(e); paint(); const x = cv.getContext('2d'); x.fillStyle = '#2b2f2dcc'; x.fillRect(Math.min(st[0], p[0]) * cv.width, Math.min(st[1], p[1]) * cv.height, Math.abs(p[0] - st[0]) * cv.width, Math.abs(p[1] - st[1]) * cv.height); };
  cv.onpointerup = e => { if (!st) return; const p = pos(e); const b = [Math.min(st[0], p[0]), Math.min(st[1], p[1]), Math.abs(p[0] - st[0]), Math.abs(p[1] - st[1])]; st = null; if (b[2] > .01 && b[3] > .01) F.boxes.push(b); else if (b[2] <= .01) F.boxes.push([Math.max(0, p[0] - .06), Math.max(0, p[1] - .05), .12, .1]); paint(); $('#ub').disabled = false; };
  $('#next').onclick = () => { F.redacted = redact(F.side, dimsFor(), F.keep, F.flip, F.boxes).toDataURL('image/jpeg', .72); F.step = 3; draw(); };
  $('#hideall').onclick = () => { F.noImage = true; F.redacted = null; F.step = 3; draw(); };
}

/* ٣. المعلومات العامة */
function dateSelects(v) {
  const [y, m, d] = v.split('-').map(Number), ty = +todayBaghdad().slice(0, 4);
  return `<div class="row" style="flex-wrap:nowrap"><label class="f" style="flex:1">اليوم<select id="dd">${Array.from({length: 31}, (_, i) => `<option ${d === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
  <label class="f" style="flex:1">الشهر<select id="dm">${Array.from({length: 12}, (_, i) => `<option ${m === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
  <label class="f" style="flex:1.3">السنة<select id="dy">${[ty - 1, ty].map(v2 => `<option ${y === v2 ? 'selected' : ''}>${v2}</option>`).join('')}</select></label></div>`;
}
function s3() {
  app.innerHTML = `${head('٣. أين وجدته؟', 'معلومات عامة فقط تساعد صاحبه في التعرف عليه. لا تكتب الاسم أو الرقم أو العنوان.')}
  <div class="stack">
    ${F.noImage ? `<label class="f">نوع المستمسك<select id="ty">${RTYPES.map(t => `<option value="${t.id}" ${t.id === F.type ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>` : ''}
    <div class="f"><span style="font-weight:700">المحافظة والقضاء الذي وجدته فيه</span><button class="btn alt" id="pl">${icon('pin')} ${F.place ? esc(placeLabel(F.place)) : 'اختر المحافظة والقضاء'}</button></div>
    <label class="f">المنطقة العامة<input type="text" id="ar" maxlength="60" value="${esc(F.area)}" placeholder="مثال: قرب السوق الكبير"><small>اكتب منطقة عامة، لا عنواناً دقيقاً.</small></label>
    <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:700;margin-bottom:6px">تاريخ العثور</legend>${dateSelects(F.date)}</fieldset>
    <label class="f">ملاحظات غير حساسة (اختياري)<textarea id="nt" maxlength="140" rows="2" placeholder="مثال: المستمسك داخل غلاف أزرق">${esc(F.note)}</textarea><small>لا تكتب الاسم أو الرقم أو تاريخ الميلاد.</small></label>
    <p id="er" role="alert" style="color:var(--red);margin:0;min-height:1em"></p>
    <button class="btn main" id="next">التالي ${icon('arrow')}</button>
  </div>`;
  $('#ty') && ($('#ty').onchange = e => F.type = e.target.value);
  if (F.noImage && !F.type) F.type = 'wataniya';
  $('#pl').onclick = async () => { const p = await choosePlace(F.place); if (p) { F.place = p; s3(); } };
  $('#next').onclick = () => {
    F.area = $('#ar').value.trim(); F.note = $('#nt').value.trim();
    const dt = `${$('#dy').value}-${String($('#dm').value).padStart(2, '0')}-${String($('#dd').value).padStart(2, '0')}`;
    const er = $('#er');
    if (!F.place) return er.textContent = 'اختر المحافظة والقضاء.';
    if (F.area.length < 2) return er.textContent = 'اكتب المنطقة العامة.';
    if (!validISO(dt) || dt > todayBaghdad()) return er.textContent = 'تاريخ العثور غير صحيح.';
    if (/\d{5,}/.test(F.area + ' ' + F.note)) return er.textContent = 'يبدو أنك كتبت رقماً طويلاً؛ احذفه حفاظاً على خصوصية صاحب المستمسك.';
    F.date = dt; F.step = 4; draw();
  };
}

/* ٤. معاينة الخصوصية والإرسال */
function s4() {
  const dName = F.place.district === 'custom' ? F.place.customDistrict : (distOf(F.place.district) || {}).name;
  app.innerHTML = `${head('٤. هذا ما سيراه الناس', 'راجع البلاغ كما سيُنشر بعد موافقة المشرف.')}
  <div class="stack">
    <div class="card stack">
      ${F.redacted ? `<img src="${F.redacted}" alt="الصورة المحجوبة" style="width:100%;border-radius:8px">` : '<p class="muted" style="margin:0">بلاغ نصي بلا صورة.</p>'}
      <b style="font-size:1.15rem">${esc(typeName(F.type))}</b>
      <span>${icon('pin')} ${esc(govOf(F.place.gov).name)} — ${esc(dName)}، ${esc(F.area)}</span>
      <span class="muted">تاريخ العثور: ${F.date}</span>
      ${F.note ? `<span>${esc(F.note)}</span>` : ''}
    </div>
    <label class="row" style="font-weight:700"><input type="checkbox" id="ok1"> راجعت المعاينة، ولا تظهر فيها صورة شخصية أو اسم أو رقم.</label>
    <p class="small muted" style="margin:0">يلزم تسجيل الدخول بحساب جوجل للإرسال، لحماية الخدمة من البلاغات الكاذبة. لا يظهر اسمك أو بريدك لأحد.</p>
    <p id="er" role="alert" style="color:var(--red);margin:0;min-height:1em"></p>
    <button class="btn main" id="send" disabled>${icon('check')} إرسال البلاغ للمراجعة</button>
  </div>`;
  $('#ok1').onchange = e => $('#send').disabled = !e.target.checked;
  $('#send').onclick = async () => {
    const b = $('#send'); b.disabled = true; b.textContent = 'جارٍ الإرسال…';
    try {
      const u = await googleSignIn(); if (!u) return;
      const {db, F: fs} = await fb();
      const ref = refCode(), r = fs.doc(fs.collection(db, 'reports')), batch = fs.writeBatch(db);
      batch.set(r, {type: F.type, gov: F.place.gov, district: F.place.district, districtName: dName.slice(0, 40), area: F.area.slice(0, 60), foundDate: F.date, note: F.note.slice(0, 140), ownerUid: u.uid, status: 'pending', pub: false, hasImage: !!F.redacted, ref, createdAt: fs.serverTimestamp()});
      if (F.redacted) { const im = new Image(); im.src = F.redacted; await im.decode(); batch.set(fs.doc(db, 'reportImages', r.id), {jpeg: F.redacted, w: im.naturalWidth, h: im.naturalHeight}); }
      await batch.commit();
      F.ref = ref; F.id = r.id; F.side = null; F.step = 5; draw();
    } catch (e) {
      console.error(e); b.disabled = false; b.innerHTML = `${icon('check')} إرسال البلاغ للمراجعة`;
      $('#er').textContent = navigator.onLine ? 'تعذّر الإرسال. حاول مرة أخرى.' : 'لا يوجد اتصال بالإنترنت. يحتاج الإرسال إلى اتصال.';
    }
  };
}
function done() {
  app.innerHTML = `${screenHead('عثرت على مستمسك')}
  <div class="card stack" style="text-align:center">
    <div style="font-size:3rem;color:var(--green)">${icon('check')}</div>
    <h3 style="margin:0">تم إرسال بلاغ العثور على المستمسك.</h3>
    <p style="margin:0">رقم البلاغ: <b dir="ltr" style="font-size:1.3rem;letter-spacing:2px">${esc(F.ref)}</b></p>
    <p class="muted" style="margin:0">سيراجعه المشرف قبل نشره، ثم يصل إشعار إلى أهل القضاء. احتفظ بالمستمسك في مكان آمن، أو سلّمه إلى أقرب مركز شرطة.</p>
    <a class="btn main" href="#/report?id=${esc(F.id)}">متابعة البلاغ</a>
    <a class="btn main soft" href="#/">الرئيسية</a>
  </div>`;
  F = null;
}
