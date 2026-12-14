// ماسح المستمسكات: كاميرا حية، كشف الحواف، التقاط تلقائي عند الثبات، صفحات متعددة
import {$, $$, esc, icon, toast, sheet, closeSheet, ask, pickFiles, download, shareFiles, speak} from './ui.js';
import {S, save, DOCS, doc} from './store.js';
import {detect, quality, canvasFrom, loadFile, orient} from './imaging.js';
import {newSide, thumb, openEditor, renderAt, outDims} from './editor.js';

const pages = [];
let stream = null, loop = 0, app, lastMsg = '', lastSpoken = 0, stable = 0, prev = null, cooldown = 0;
let auto = true;

export function render(a) { app = a; stop(); draw(); }
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/scan')) stop(); });
function stop() { cancelAnimationFrame(loop); clearTimeout(loop); if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }

function draw() {
  app.innerHTML = `<div class="screen-head"><a class="back" href="#/">${icon('back')} رجوع</a><h2>ماسح المستمسكات</h2>
    <button class="listen" data-listen="ضع المستمسك على سطح لونه مختلف عنه، ووجّه الكاميرا من الأعلى. يلتقط الماسح الصورة تلقائياً عندما تثبت.">${icon('volume')}<span class="sr">استمع إلى التعليمات</span></button></div>
  <div class="stack">
    <div id="camBox">${stream ? '' : `<div class="card stack">
      <p style="margin:0">يستخدم الماسح كاميرا جهازك مباشرة، وتبقى الصور داخل جهازك ولا تُرسل إلى أي جهة.</p>
      <button class="btn main" id="start">${icon('camera')} تشغيل الكاميرا</button>
      <button class="btn main alt" id="file">${icon('image')} أو اختر صوراً من الاستوديو</button></div>`}</div>
    ${pages.length ? `<div class="card stack"><b>الصفحات الممسوحة (${pages.length})</b>
      <div class="thumbs">${pages.map((p, i) => `<button data-pg="${i}" style="border:0;background:none;padding:0" aria-label="تحسين الصفحة ${i + 1}"><img src="${p.thumb}" alt=""></button>`).join('')}</div>
      <div class="row"><button class="btn" id="pdf" style="flex:1">${icon('download')} حفظ PDF</button><button class="btn alt" id="share" style="flex:1">${icon('share')} مشاركة PDF</button></div>
      <div class="row"><button class="btn soft" id="imgs" style="flex:1">${icon('image')} حفظ الصور</button><button class="btn soft" id="prt" style="flex:1">${icon('printer')} طباعة</button></div>
      <button class="btn alt" id="toPrint">${icon('layers')} نقل إلى طباعة مستمسكاتي</button>
      <button class="btn soft" id="clear">${icon('trash')} حذف كل الصفحات</button></div>` : ''}
    <p class="small muted" style="margin:0">قراءة النصوص آلياً (OCR) غير متاحة في هذا الإصدار.</p>
  </div>`;
  $('#start') && ($('#start').onclick = startCam);
  $('#file') && ($('#file').onclick = () => pickFiles({multiple: true}).then(async fs => { for (const f of fs) { try { pages.push(newSide(await loadFile(f), null)); } catch (e) {} } draw(); }));
  if (stream) mountCam();
  $$('[data-pg]', app).forEach(b => b.onclick = () => { const i = +b.dataset.pg; openEditor(pages[i], {title: `الصفحة ${i + 1}`, onApply: s => { thumb(s, null); draw(); }, onDelete: () => { pages.splice(i, 1); draw(); }}); });
  $('#pdf') && ($('#pdf').onclick = async () => { try { download(await pdf(), 'مسح-المستمسكات.pdf'); } catch (e) { toast('تعذّر إنشاء PDF؛ تحقق من الاتصال أول مرة'); } });
  $('#share') && ($('#share').onclick = async () => { try { const b = await pdf(), f = new File([b], 'مسح-المستمسكات.pdf', {type: 'application/pdf'}); if (!await shareFiles([f], 'مسح المستمسكات')) download(b, f.name); } catch (e) { if (e.name !== 'AbortError') toast('تعذّرت المشاركة'); } });
  $('#imgs') && ($('#imgs').onclick = imgs);
  $('#prt') && ($('#prt').onclick = printPages);
  $('#toPrint') && ($('#toPrint').onclick = toPrint);
  $('#clear') && ($('#clear').onclick = async () => { if (await ask('حذف كل الصفحات؟', '', 'حذف', 'إلغاء', true)) { pages.length = 0; draw(); } });
}

async function startCam() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 1920}, height: {ideal: 1080}}, audio: false});
  } catch (e) {
    toast(e && e.name === 'NotAllowedError' ? 'لم يُسمح باستخدام الكاميرا. يمكنك اختيار صور من الاستوديو.' : 'تعذّر تشغيل الكاميرا في هذا المتصفح.', 6000);
    stream = null; return;
  }
  draw();
}
function mountCam() {
  const box = $('#camBox');
  const track = stream.getVideoTracks()[0], caps = track.getCapabilities ? track.getCapabilities() : {};
  box.innerHTML = `<div class="cam"><video id="vid" playsinline muted autoplay></video><canvas id="ov"></canvas><div class="hint" id="hint" aria-live="polite">جارٍ التشغيل…</div></div>
    <div class="row" style="margin-top:10px">
      <button class="btn main" id="shot" style="flex:2">${icon('camera')} التقاط</button>
      ${caps.torch ? `<button class="btn alt" id="torch" aria-pressed="false" style="flex:1">${icon('flash')} الفلاش</button>` : ''}
    </div>
    <div class="row" style="margin-top:6px">
      <label class="row"><input type="checkbox" id="auto" ${auto ? 'checked' : ''}> التقاط تلقائي عند الثبات</label>
      <label class="row"><input type="checkbox" id="voice" ${S.tts ? 'checked' : ''}> توجيه صوتي</label>
      <button class="btn sm soft" id="off">إيقاف الكاميرا</button>
    </div>`;
  const v = $('#vid'); v.srcObject = stream; v.play().catch(() => {});
  $('#shot').onclick = () => shoot(v);
  $('#auto').onchange = e => { auto = e.target.checked; };
  $('#voice').onchange = e => { S.tts = e.target.checked; save(); };
  $('#off').onclick = () => { stop(); draw(); };
  $('#torch') && ($('#torch').onclick = async e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; try { await track.applyConstraints({advanced: [{torch: on}]}); e.currentTarget.setAttribute('aria-pressed', on); } catch (x) { toast('تعذّر تشغيل الفلاش'); } });
  stable = 0; prev = null;
  const tick = () => {
    if (!stream) return;
    if (v.readyState >= 2 && v.videoWidth) analyse(v);
    loop = setTimeout(tick, 200);
  };
  tick();
}
function say(msg) {
  const h = $('#hint'); if (h) h.textContent = msg;
  if (S.tts && msg !== lastMsg && Date.now() - lastSpoken > 2500) { speak(msg); lastSpoken = Date.now(); }
  lastMsg = msg;
}
function analyse(v) {
  const det = detect(v, 220), q = quality(v, 200), W = v.videoWidth, H = v.videoHeight;
  const ov = $('#ov'); if (!ov) return;
  ov.width = W; ov.height = H; const x = ov.getContext('2d'); x.clearRect(0, 0, W, H);
  if (det.found) { x.strokeStyle = stable >= 4 ? '#3ad29f' : '#f2b705'; x.lineWidth = Math.max(4, W / 200); x.beginPath(); det.corners.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.stroke(); }
  let moved = 1;
  if (prev && det.found) moved = Math.max(...det.corners.map((p, i) => Math.hypot(p[0] - prev[i][0], p[1] - prev[i][1]))) / W;
  prev = det.found ? det.corners : null;
  let msg;
  if (q.brightness < 55) msg = 'الإضاءة ضعيفة';
  else if (!det.found) msg = 'ضع المستمسك على سطح لونه مختلف عنه';
  else if (det.frac < .22) msg = 'قرّب المستمسك قليلاً';
  else if (q.glare > .035) msg = 'يوجد انعكاس على المستمسك';
  else if (moved > .015 || q.sharpness < 40) msg = 'ثبّت الهاتف';
  else msg = 'الصورة جاهزة';
  stable = msg === 'الصورة جاهزة' ? stable + 1 : 0;
  say(msg);
  if (auto && stable >= 5 && Date.now() > cooldown) shoot(v);
}
function shoot(v) {
  if (!v.videoWidth) return;
  const src = canvasFrom(v, 2400), side = newSide(src, null);
  pages.push(side); cooldown = Date.now() + 3500; stable = 0;
  try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
  toast(`التُقطت الصفحة ${pages.length}. أبعد المستمسك وضع التالي، أو اضغط على الصورة لتحسينها.`);
  const t = $('.thumbs'); if (!t) { draw(); return; }
  draw();
}

/* ---------- الإخراج ---------- */
function pageImg(s, mm) { const d = outDims(s, null), k = Math.min(1, mm.w / d.w, mm.h / d.h); return {w: d.w * k, h: d.h * k, u: renderAt(s, null, Math.max(d.w, d.h) * k * (200 / 25.4)).toDataURL('image/jpeg', .88)}; }
async function pdf() {
  const {loadPdfLib} = await import('./print.js'); await loadPdfLib();
  const p = new window.jspdf.jsPDF({unit: 'mm', format: 'a4'});
  pages.forEach((s, i) => { if (i) p.addPage('a4'); const im = pageImg(s, {w: 190, h: 277}); p.addImage(im.u, 'JPEG', (210 - im.w) / 2, (297 - im.h) / 2, im.w, im.h, 'p' + i, 'FAST'); });
  return p.output('blob');
}
async function imgs() {
  const files = [];
  for (let i = 0; i < pages.length; i++) { const u = renderAt(pages[i], null, 2000).toDataURL('image/jpeg', .9); files.push(new File([await (await fetch(u)).blob()], `صفحة-${i + 1}.jpg`, {type: 'image/jpeg'})); }
  try { if (await shareFiles(files, 'صور المسح')) return; } catch (e) { if (e.name === 'AbortError') return; }
  files.forEach((f, i) => setTimeout(() => download(f, f.name), i * 400));
}
async function printPages() {
  const pa = $('#printArea');
  pa.innerHTML = pages.map(s => { const im = pageImg(s, {w: 190, h: 277}); return `<div class="pp"><img src="${im.u}" style="left:${(210 - im.w) / 2}mm;top:${(297 - im.h) / 2}mm;width:${im.w}mm;height:${im.h}mm" alt=""></div>`; }).join('');
  await Promise.all([...pa.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  window.print();
}
function toPrint() {
  const opts = pages.map((p, i) => `<div class="card row" style="flex-wrap:nowrap"><img src="${p.thumb}" alt="" style="width:80px;border-radius:6px">
    <div class="stack" style="flex:1;gap:6px"><select data-pd="${i}" aria-label="المستمسك"><option value="">لا تنقل هذه الصفحة</option>${DOCS.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select>
    <select data-pw="${i}" aria-label="الوجه أو الظهر"><option value="front">الوجه</option><option value="back">الظهر</option></select></div></div>`).join('');
  const b = sheet(`<h3 style="margin:0">نقل إلى طباعة مستمسكاتي</h3><p class="muted" style="margin:0">اختر لكل صفحة المستمسك الذي تخصه ووجهه.</p>${opts}
    <button class="btn main" id="ok">${icon('check')} نقل وفتح الطباعة</button><button class="btn main soft" id="cn">إلغاء</button>`);
  b.querySelector('#cn').onclick = closeSheet;
  b.querySelector('#ok').onclick = async () => {
    const {sides} = await import('./print.js'); let n = 0;
    pages.forEach((p, i) => { const id = b.querySelector(`[data-pd="${i}"]`).value, w = b.querySelector(`[data-pw="${i}"]`).value; if (!id) return;
      const d = doc(id), s = {...p, corners: orient(p.corners, d), hist: [], fut: []}; thumb(s, d); sides[id][w] = s; if (!S.sel.includes(id)) S.sel.push(id); n++; });
    save(); closeSheet(); if (n) { toast(`نُقلت ${n} صفحة`); location.hash = '#/print'; }
  };
}
