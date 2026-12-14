// محرر صور المستمسكات: غير متلف — الصورة الأصلية تبقى في الذاكرة ونحفظ الإعدادات فقط
import {$, esc, icon, sheet, closeSheet, toast} from './ui.js';
import {warp, detect, orient, rot, fullCorners, PRESETS, presetParams, DEFAULTS, glareRatio, quadSize, sourcePxPerMm} from './imaging.js';

const SLIDERS = [
  ['exposure', 'التعريض', -1, 1, .05], ['bri', 'السطوع', -60, 60, 1], ['con', 'التباين', .6, 1.6, .01],
  ['highlights', 'الإضاءات', -1, 1, .05], ['shadows', 'الظلال', -1, 1, .05], ['gamma', 'جاما', .5, 2, .01],
  ['temp', 'حرارة اللون', -40, 40, 1], ['sat', 'تشبّع الألوان', 0, 2, .01], ['sharp', 'الحدة', 0, 2, .05],
  ['clarity', 'الوضوح', 0, 1.5, .05], ['denoise', 'تقليل التشويش', 0, 1, .05], ['deshadow', 'إزالة الظلال', 0, 1, .05],
  ['angle', 'تدوير دقيق (°)', -15, 15, .1]
];
// أبعاد الإخراج بالملم: من المستمسك، أو من شكل الصورة نفسها في الماسح
export function outDims(side, dims) {
  if (dims) return dims;
  const [qw, qh] = quadSize(side.corners), r = qw / qh;
  return r >= 1 ? {w: 210, h: 210 / r} : {w: 297 * r, h: 297};
}
export function renderAt(side, dims, longPx, enh = true) {
  const d = outDims(side, dims), k = longPx / Math.max(d.w, d.h);
  return warp(side, Math.max(8, Math.round(d.w * k)), Math.max(8, Math.round(d.h * k)), enh ? side.p : {...DEFAULTS, auto: false});
}
export function thumb(side, dims) { side.thumb = renderAt(side, dims, 480).toDataURL('image/jpeg', .85); return side.thumb; }
export function newSide(src, dims) {
  const det = detect(src);
  const corners = dims ? orient(det.corners, dims) : det.corners;
  const side = {src, corners, p: presetParams('auto'), preset: 'auto', found: det.found, hist: [], fut: []};
  thumb(side, dims);
  return side;
}
export function sideWarnings(side, dims) {
  const w = [];
  if (!side.found) w.push('لم تُكتشف حواف المستمسك تلقائياً؛ اضبط الزوايا يدوياً من «تحسين الصورة».');
  try { const c = renderAt(side, dims, 300, false); if (glareRatio(c) > .03) w.push('يوجد انعكاس ضوء على المستمسك؛ أعد التصوير بعيداً عن الضوء المباشر إن أمكن.'); } catch (e) {}
  if (dims && sourcePxPerMm(side, dims) < 150 / 25.4) w.push('دقة الصورة منخفضة؛ ستُطبع بدقتها الحقيقية دون تحسين وهمي. صوّر من مسافة أقرب للحصول على طباعة أوضح.');
  return w;
}

/* ---------- نافذة المحرر ---------- */
export function openEditor(side, {dims, title = 'تحسين الصورة', moves = null, current = null, onApply, onDelete} = {}) {
  let st = {corners: side.corners.map(p => p.slice()), p: {...side.p}, preset: side.preset};
  const hist = [], fut = [];
  const snap = () => { hist.push(JSON.stringify(st)); if (hist.length > 50) hist.shift(); fut.length = 0; upd(); };
  let showBefore = false;
  const b = sheet(`<div class="row"><h3 style="margin:0;flex:1">${esc(title)}</h3>
      <button class="btn sm soft" id="eU" aria-label="تراجع">${icon('undo')} تراجع</button><button class="btn sm soft" id="eR" aria-label="إعادة">${icon('redo')} إعادة</button></div>
    <div class="ed">
      <div class="stack">
        <img class="outimg" id="eOut" alt="النتيجة بعد التحسين">
        <button class="btn soft" id="eBA" aria-pressed="false">${icon('eye')} عرض الصورة قبل التحسين</button>
        <div class="presets" role="group" aria-label="تحسينات جاهزة">${PRESETS.map(x => `<button data-pr="${x.id}" aria-pressed="${st.preset === x.id}">${x.name}</button>`).join('')}</div>
      </div>
      <div class="stack">
        <div class="stage" id="stage"><canvas id="eCv"></canvas></div>
        <p class="small muted" style="margin:0">اسحب النقاط الصفراء إلى زوايا المستمسك.</p>
        <div class="row">
          <button class="btn sm alt" id="eRot">${icon('refresh')} تدوير ٩٠°</button>
          <button class="btn sm alt" id="eDet">${icon('wand')} كشف الحواف</button>
          <button class="btn sm alt" id="eFull">الصورة كاملة</button>
        </div>
        <details class="adv"><summary>إعدادات متقدمة</summary>
          <div class="stack" style="margin-top:8px">
            <label class="row"><input type="checkbox" id="eAuto"> ضبط تلقائي للمستويات</label>
            <label class="row"><input type="checkbox" id="eWb"> توازن الأبيض التلقائي</label>
            <label class="f">الوضع<select id="eMode"><option value="color">ألوان</option><option value="gray">رمادي</option><option value="bw">أبيض وأسود</option></select></label>
            ${SLIDERS.map(([k, t, mn, mx, s]) => `<label class="sl"><span>${t}</span><input type="range" min="${mn}" max="${mx}" step="${s}" data-k="${k}"><output data-o="${k}"></output></label>`).join('')}
          </div>
        </details>
        ${moves ? `<label class="f">هذه الصورة تخص<select id="eMove">${moves.map(m => `<option value="${m.id}" ${m.id === current ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>` : ''}
      </div>
    </div>
    <div class="stack">
      <button class="btn main" id="eOk">${icon('check')} اعتماد</button>
      <div class="row"><button class="btn soft" id="eReset" style="flex:1">استعادة الأصل</button><button class="btn soft" id="eCancel" style="flex:1">إغلاق دون حفظ</button>
      ${onDelete ? `<button class="btn red" id="eDel" style="flex:1">${icon('trash')} حذف</button>` : ''}</div>
    </div>`);
  const cv = b.querySelector('#eCv'), stage = b.querySelector('#stage');
  const k = Math.min((stage.parentElement.clientWidth || 360) / side.src.width, innerHeight * .42 / side.src.height, 1);
  cv.width = Math.round(side.src.width * k); cv.height = Math.round(side.src.height * k);
  const hs = [0, 1, 2, 3].map(i => { const h = document.createElement('div'); h.className = 'hd'; h.dataset.i = i; h.tabIndex = 0; h.setAttribute('aria-label', 'زاوية ' + (i + 1)); stage.appendChild(h); return h; });
  const draw = () => {
    const x = cv.getContext('2d'); x.drawImage(side.src, 0, 0, cv.width, cv.height);
    x.strokeStyle = '#f2b705'; x.lineWidth = 2; x.beginPath();
    st.corners.forEach((p, i) => { const X = p[0] * k, Y = p[1] * k; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.closePath(); x.stroke();
    x.fillStyle = '#f2b705'; x.font = 'bold 14px Tajawal'; x.fillText('أعلى', st.corners[0][0] * k + 8, st.corners[0][1] * k + 20);
    hs.forEach((h, i) => { h.style.left = st.corners[i][0] * k + 'px'; h.style.top = st.corners[i][1] * k + 'px'; });
  };
  let tmr = 0;
  const preview = () => { clearTimeout(tmr); tmr = setTimeout(() => {
    const tmp = {src: side.src, sd: side.sd, corners: st.corners, p: showBefore ? {...DEFAULTS, auto: false} : st.p};
    b.querySelector('#eOut').src = renderAt(tmp, dims, 560).toDataURL('image/jpeg', .85); side.sd = tmp.sd;
  }, 50); };
  const syncCtl = () => {
    b.querySelector('#eAuto').checked = st.p.auto; b.querySelector('#eWb').checked = st.p.wb; b.querySelector('#eMode').value = st.p.mode;
    b.querySelectorAll('[data-k]').forEach(i => { i.value = st.p[i.dataset.k]; b.querySelector(`[data-o="${i.dataset.k}"]`).textContent = (+st.p[i.dataset.k]).toFixed(i.step < 1 ? 2 : 0); });
    b.querySelectorAll('[data-pr]').forEach(x => x.setAttribute('aria-pressed', x.dataset.pr === st.preset));
    b.querySelector('#eU').disabled = !hist.length; b.querySelector('#eR').disabled = !fut.length;
  };
  function upd() { draw(); syncCtl(); preview(); }
  // سحب الزوايا
  let drag = -1;
  stage.addEventListener('pointerdown', e => { const h = e.target.closest('.hd'); if (!h) return; snap(); drag = +h.dataset.i; h.setPointerCapture(e.pointerId); e.preventDefault(); });
  stage.addEventListener('pointermove', e => {
    if (drag < 0) return;
    const r = cv.getBoundingClientRect(), s = cv.width / r.width;
    st.corners[drag] = [Math.max(0, Math.min(side.src.width, (e.clientX - r.left) * s / k)), Math.max(0, Math.min(side.src.height, (e.clientY - r.top) * s / k))];
    draw(); preview();
  });
  const up = () => { drag = -1; }; stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  // تحريك الزوايا بلوحة المفاتيح
  stage.addEventListener('keydown', e => {
    const h = e.target.closest('.hd'); if (!h) return; const i = +h.dataset.i, step = 4 / k;
    const mv = {ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step]}[e.key]; if (!mv) return;
    e.preventDefault(); snap(); st.corners[i] = [st.corners[i][0] + mv[0], st.corners[i][1] + mv[1]]; upd();
  });
  b.querySelector('#eRot').onclick = () => { snap(); st.corners = rot(st.corners); upd(); };
  b.querySelector('#eDet').onclick = () => { snap(); const d = detect(side.src); st.corners = dims ? orient(d.corners, dims) : d.corners; upd(); if (!d.found) toast('لم تُكتشف الحواف؛ اسحب الزوايا يدوياً'); };
  b.querySelector('#eFull').onclick = () => { snap(); const f = fullCorners(side.src); st.corners = dims ? orient(f, dims) : f; upd(); };
  b.querySelectorAll('[data-pr]').forEach(x => x.onclick = () => { snap(); st.p = {...presetParams(x.dataset.pr), angle: st.p.angle}; st.preset = x.dataset.pr; upd(); });
  b.querySelector('#eAuto').onchange = e => { snap(); st.p.auto = e.target.checked; st.preset = null; upd(); };
  b.querySelector('#eWb').onchange = e => { snap(); st.p.wb = e.target.checked; st.preset = null; upd(); };
  b.querySelector('#eMode').onchange = e => { snap(); st.p.mode = e.target.value; st.preset = null; upd(); };
  b.querySelectorAll('[data-k]').forEach(i => {
    i.addEventListener('pointerdown', () => snap(), {once: false});
    i.addEventListener('keydown', () => { if (!i._s) { snap(); i._s = 1; setTimeout(() => i._s = 0, 600); } });
    i.oninput = () => { st.p[i.dataset.k] = +i.value; st.preset = null; b.querySelector(`[data-o="${i.dataset.k}"]`).textContent = (+i.value).toFixed(i.step < 1 ? 2 : 0); b.querySelectorAll('[data-pr]').forEach(x => x.setAttribute('aria-pressed', false)); preview(); };
  });
  b.querySelector('#eU').onclick = () => { if (!hist.length) return; fut.push(JSON.stringify(st)); st = JSON.parse(hist.pop()); upd(); };
  b.querySelector('#eR').onclick = () => { if (!fut.length) return; hist.push(JSON.stringify(st)); st = JSON.parse(fut.pop()); upd(); };
  const ba = b.querySelector('#eBA');
  ba.onclick = () => { showBefore = !showBefore; ba.setAttribute('aria-pressed', showBefore); ba.lastChild.textContent = showBefore ? ' عرض الصورة بعد التحسين' : ' عرض الصورة قبل التحسين'; preview(); };
  b.querySelector('#eReset').onclick = () => { snap(); const d = detect(side.src); st = {corners: dims ? orient(d.corners, dims) : d.corners, p: presetParams('orig'), preset: 'orig'}; upd(); };
  b.querySelector('#eCancel').onclick = closeSheet;
  b.querySelector('#eDel') && (b.querySelector('#eDel').onclick = () => { closeSheet(); onDelete(); });
  b.querySelector('#eOk').onclick = () => {
    side.corners = st.corners; side.p = st.p; side.preset = st.preset;
    const mv = b.querySelector('#eMove'); closeSheet(); onApply && onApply(side, mv ? mv.value : null);
  };
  upd();
}
