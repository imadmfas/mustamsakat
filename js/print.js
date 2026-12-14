// معالج الطباعة: اختر ← صوّر/ارفع ← راجع وحسّن ← عاين واطبع
import {$, $$, esc, icon, toast, sheet, closeSheet, ask, pickFiles, download, shareFiles} from './ui.js';
import {S, save, DOCS, doc} from './store.js';
import {loadFile, detect, quadRatio, orient, sourcePxPerMm} from './imaging.js';
import {newSide, thumb, openEditor, renderAt, sideWarnings} from './editor.js';

// الحالة في الذاكرة فقط؛ تُفقد الصور عند إغلاق الصفحة عمداً حفاظاً على الخصوصية
export const sides = {}; DOCS.forEach(d => sides[d.id] = {front: null, back: null, noBack: false});
let step = 1, app;
const QUALITY = {eco: {t: 'جودة اقتصادية', dpi: 150, q: .8}, standard: {t: 'جودة قياسية', dpi: 200, q: .88}, high: {t: 'جودة عالية', dpi: 300, q: .92}};
const selDocs = () => DOCS.filter(d => S.sel.includes(d.id));
const sideName = w => w === 'front' ? 'الوجه' : 'الظهر';

export function render(a) { app = a; draw(); }
function head(title, sub) {
  return `<div class="screen-head"><a class="back" href="#/" id="pBack">${icon('back')} ${step > 1 ? 'السابق' : 'رجوع'}</a><h2>طباعة مستمسكاتي</h2>
    <button class="listen" data-listen="${esc(LISTEN[step])}">${icon('volume')}<span class="sr">استمع إلى التعليمات</span></button></div>
    <div class="steps" aria-label="الخطوة ${step} من 4">${[1, 2, 3, 4].map(i => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}</div>
    <h3 class="step-title">${step}. ${title}</h3>${sub ? `<p class="muted" style="margin:0 0 12px">${sub}</p>` : ''}`;
}
const LISTEN = {
  1: 'الخطوة الأولى: اختر المستمسكات التي تريد طباعتها، ثم اضغط التالي.',
  2: 'الخطوة الثانية: صوّر وجه كل مستمسك ثم ظهره، أو اخترهما من الاستوديو. ضع المستمسك على سطح لونه مختلف عنه.',
  3: 'الخطوة الثالثة: راجع الصور. اضغط تحسين الصورة لتعديل أي صورة، أو اضغط التالي إذا كانت جيدة.',
  4: 'الخطوة الرابعة: هذه شكل الورقة. اضغط طباعة مباشرة، أو حفظ ملف بي دي اف. في الطابعة اختر الحجم الفعلي، وفعّل الطباعة على الوجهين.'
};
function draw() {
  ({1: step1, 2: step2, 3: step3, 4: step4})[step]();
  const bk = $('#pBack'); if (step > 1) bk.onclick = e => { e.preventDefault(); step--; draw(); };
}
const nav = (nextOk = true, nextTxt = 'التالي') => `<div class="stack" style="margin-top:16px"><button class="btn main" id="next" ${nextOk ? '' : 'disabled'}>${nextTxt} ${icon('arrow')}</button></div>`;

/* ---------- ١. اختيار المستمسكات ---------- */
function step1() {
  app.innerHTML = `${head('اختر المستمسكات', 'اختر ما تريد طباعته؛ يمكن طباعة مستمسك واحد أو أكثر.')}
  <div class="doc-pick">${DOCS.map(d => `<label><input type="checkbox" data-d="${d.id}" ${S.sel.includes(d.id) ? 'checked' : ''}>
    <span>${esc(d.name)}<small>${d.w} × ${d.h} ملم — ${esc(d.note)}</small></span></label>`).join('')}</div>
  <p class="small muted">تُعدَّل الأبعاد من الإعدادات إن اختلف مستمسكك.</p>${nav(S.sel.length > 0)}`;
  $$('[data-d]', app).forEach(c => c.onchange = () => {
    S.sel = DOCS.map(d => d.id).filter(id => id === c.dataset.d ? c.checked : S.sel.includes(id)); save();
    $('#next').disabled = !S.sel.length;
  });
  $('#next').onclick = () => { step = 2; draw(); };
}

/* ---------- ٢. التصوير والرفع ---------- */
function step2() {
  const ds = selDocs();
  const missing = ds.filter(d => !sides[d.id].front).length;
  app.innerHTML = `${head('صوّر أو ارفع المستمسكات', 'ضع المستمسك على سطح لونه مختلف عنه، وصوّره من الأعلى بإضاءة جيدة.')}
  <div class="drop" id="drop">
    <p style="margin:0 0 8px;font-weight:700">ارفع عدة صور دفعة واحدة ويضعها التطبيق في خاناتها</p>
    <div class="row" style="justify-content:center"><button class="btn" id="bulkF">${icon('image')} الوجوه من الاستوديو</button><button class="btn alt" id="bulkB">${icon('image')} الظهور من الاستوديو</button></div>
    <p class="small muted" style="margin:8px 0 0">أو اسحب الصور وأفلتها هنا على الحاسوب.</p>
  </div>
  <div class="stack" style="margin-top:14px">${ds.map(d => `<div class="card stack">
    <b>${esc(d.name)}</b>
    <div class="sides">${['front', 'back'].map(w => slot(d, w)).join('')}</div>
  </div>`).join('')}</div>
  ${missing ? `<div class="warnbox" style="margin-top:12px">${icon('info')}<span>بقي ${missing} ${missing === 1 ? 'مستمسك بلا وجه' : 'مستمسكات بلا وجه'}. يمكنك المتابعة وتبقى خانته فارغة.</span></div>` : ''}
  ${nav(ds.some(d => sides[d.id].front || sides[d.id].back))}`;
  $('#bulkF').onclick = () => pickFiles({multiple: true}).then(f => bulk('front', f));
  $('#bulkB').onclick = () => pickFiles({multiple: true}).then(f => bulk('back', f));
  const dz = $('#drop');
  dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); };
  dz.ondragleave = () => dz.classList.remove('over');
  dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); const f = [...e.dataTransfer.files].filter(x => x.type.startsWith('image/')); if (!f.length) return;
    const which = ds.every(d => sides[d.id].front) ? 'back' : 'front'; bulk(which, f); };
  $$('[data-cam]', app).forEach(b => b.onclick = () => { const [id, w] = b.dataset.cam.split('|'); pickFiles({camera: true}).then(f => f[0] && capture(id, w, f[0])); });
  $$('[data-gal]', app).forEach(b => b.onclick = () => { const [id, w] = b.dataset.gal.split('|'); pickFiles().then(f => f[0] && capture(id, w, f[0])); });
  $$('[data-ed]', app).forEach(b => b.onclick = () => { const [id, w] = b.dataset.ed.split('|'); edit(id, w, draw); });
  $$('[data-skip]', app).forEach(b => b.onclick = () => { const id = b.dataset.skip; sides[id].noBack = !sides[id].noBack; draw(); });
  $('#next').onclick = () => { step = 3; draw(); };
}
function slot(d, w) {
  const s = sides[d.id][w], key = `${d.id}|${w}`;
  if (w === 'back' && sides[d.id].noBack) return `<div class="side skip"><div><b>الظهر</b><small class="muted" style="display:block">لن يُطبع ظهر لهذا المستمسك</small><button class="btn sm soft" data-skip="${d.id}" style="margin-top:6px">تراجع</button></div></div>`;
  if (s) return `<div class="side ok"><div><img src="${s.thumb}" alt="${sideName(w)} ${esc(d.name)}"><span class="small" style="color:var(--em2);font-weight:700">${icon('check')} ${sideName(w)}</span>
    <div class="row" style="justify-content:center;margin-top:4px"><button class="btn sm alt" data-ed="${key}">تحسين</button><button class="btn sm soft" data-cam="${key}">إعادة التصوير</button></div></div></div>`;
  return `<div class="side"><div class="stack" style="gap:6px"><b>${sideName(w)}</b>
    <button class="btn sm" data-cam="${key}">${icon('camera')} تصوير</button><button class="btn sm alt" data-gal="${key}">${icon('image')} من الاستوديو</button>
    ${w === 'back' ? `<button class="btn sm soft" data-skip="${d.id}">لا أحتاج الظهر</button>` : ''}</div></div>`;
}
// بعد كل تصوير: معاينة بثلاثة أزرار كبيرة
async function capture(id, w, file) {
  toast('جارٍ المعالجة…', 20000);
  let src; try { src = await loadFile(file); } catch (e) { toast('تعذّر فتح الصورة'); return; }
  const d = doc(id), side = newSide(src, d); toast('', 1);
  const warn = sideWarnings(side, d);
  const b = sheet(`<h3 style="margin:0">${sideName(w)} ${esc(d.name)}</h3>
    <img class="outimg" src="${side.thumb}" alt="الصورة بعد القص والتحسين">
    ${warn.map(x => `<div class="warnbox">${icon('info')}<span>${esc(x)}</span></div>`).join('')}
    <button class="btn main" id="ok">${icon('check')} اعتماد الصورة</button>
    <button class="btn main alt" id="im">${icon('wand')} تحسين الصورة</button>
    <button class="btn main soft" id="re">${icon('camera')} إعادة التصوير</button>`);
  b.querySelector('#ok').onclick = () => { sides[id][w] = side; closeSheet(); draw(); };
  b.querySelector('#im').onclick = () => { sides[id][w] = side; closeSheet(); edit(id, w, draw); };
  b.querySelector('#re').onclick = () => { closeSheet(); pickFiles({camera: true}).then(f => f[0] && capture(id, w, f[0])); };
}
function edit(id, w, after) {
  const s = sides[id][w], d = doc(id);
  openEditor(s, {dims: d, title: `${sideName(w)} ${d.name}`, moves: selDocs().map(x => ({id: x.id, name: x.name})), current: id,
    onApply: (side, to) => {
      if (to && to !== id) { const other = sides[to][w]; sides[to][w] = side; sides[id][w] = other;
        side.corners = orient(side.corners, doc(to)); thumb(side, doc(to)); if (other) { other.corners = orient(other.corners, d); thumb(other, d); } }
      else thumb(side, d);
      after();
    },
    onDelete: () => { sides[id][w] = null; after(); }});
}
// تصنيف آلي للصور المرفوعة دفعة واحدة حسب شكلها (نسبة الطول إلى العرض)
async function bulk(which, files) {
  files = files.slice(0, 8); if (!files.length) return;
  toast('جارٍ التعرّف على المستمسكات…', 60000);
  await new Promise(r => setTimeout(r, 30));
  const items = [];
  for (const f of files) { try { const src = await loadFile(f); const c = detect(src).corners, r = quadRatio(c); items.push({src, r: Math.max(r, 1 / r)}); } catch (e) {} }
  const slots = selDocs();
  let best = null, bestCost = 1e9; const used = new Set();
  (function go(i, map, cost) {
    if (cost >= bestCost) return;
    if (i === Math.min(items.length, slots.length)) { bestCost = cost; best = map.slice(); return; }
    for (const d of slots) {
      if (used.has(d.id)) continue;
      const dr = Math.max(d.w, d.h) / Math.min(d.w, d.h);
      let c = Math.abs(Math.log(items[i].r / dr));
      if (sides[d.id][which]) c += .25;
      if (which === 'back' && !sides[d.id].front) c += .25;
      used.add(d.id); map.push(d.id); go(i + 1, map, cost + c); map.pop(); used.delete(d.id);
    }
  })(0, [], 0);
  if (!best) { toast('لم أتمكن من قراءة الصور'); return; }
  best.forEach((id, i) => { sides[id][which] = newSide(items[i].src, doc(id)); });
  draw();
  toast(`${best.length} صورة وُضعت في خاناتها. راجعها، وصحّح أي خانة من «تحسين» ثم «هذه الصورة تخص».`, 6000);
}

/* ---------- ٣. المراجعة والتحسين ---------- */
function step3() {
  const ds = selDocs();
  const list = ds.flatMap(d => ['front', 'back'].map(w => ({d, w, s: sides[d.id][w]})));
  const miss = list.filter(x => !x.s && !(x.w === 'back' && sides[x.d.id].noBack));
  app.innerHTML = `${head('راجع الصور وحسّنها', 'اضغط على أي صورة لتحسينها، أو طبّق تحسيناً واحداً على الكل.')}
  <div class="row" style="margin-bottom:12px"><span class="muted">تحسين الكل:</span>
    ${[['auto', 'تحسين تلقائي'], ['text', 'توضيح الكتابة'], ['deshadow', 'إزالة الظلال'], ['bw', 'أبيض وأسود'], ['orig', 'الأصل']].map(([id, t]) => `<button class="btn sm soft" data-all="${id}">${t}</button>`).join('')}</div>
  ${miss.length ? `<div class="warnbox" style="margin-bottom:12px">${icon('info')}<span>صور ناقصة: ${miss.map(x => `${sideName(x.w)} ${esc(x.d.short)}`).join('، ')}. ستبقى مواضعها فارغة في الورقة، ويمكنك العودة لإضافتها.</span></div>` : ''}
  <div class="stack">${list.filter(x => x.s).map(({d, w, s}) => `<div class="card row" style="flex-wrap:nowrap">
    <img src="${s.thumb}" alt="" style="width:110px;max-height:120px;object-fit:contain;border-radius:6px;box-shadow:0 1px 4px #0003">
    <div style="flex:1;display:grid;gap:6px"><b>${sideName(w)} — ${esc(d.name)}</b>
      ${sideWarnings(s, d).map(x => `<small style="color:var(--orange)">${esc(x)}</small>`).join('')}
      <button class="btn sm alt" data-ed="${d.id}|${w}">${icon('wand')} تحسين الصورة</button></div></div>`).join('')}</div>
  ${nav(list.some(x => x.s), 'معاينة الورقة')}`;
  $$('[data-ed]', app).forEach(b => b.onclick = () => { const [id, w] = b.dataset.ed.split('|'); edit(id, w, draw); });
  $$('[data-all]', app).forEach(b => b.onclick = async () => {
    const {presetParams} = await import('./imaging.js');
    toast('جارٍ التطبيق…', 20000); await new Promise(r => setTimeout(r, 30));
    list.filter(x => x.s).forEach(({d, s}) => { s.p = {...presetParams(b.dataset.all), angle: s.p.angle}; s.preset = b.dataset.all; thumb(s, d); });
    toast('طُبّق التحسين على كل الصور'); draw();
  });
  $('#next').onclick = () => { step = 4; draw(); };
}

/* ---------- ٤. المعاينة والطباعة ---------- */
const PW = 210, PH = 297, GAP = 6;
export function layout() {
  const M = Math.max(0, Math.min(20, +S.margin || 0));
  const items = selDocs().filter(d => sides[d.id].front || sides[d.id].back).map(d => ({id: d.id, w: d.w, h: d.h}));
  if (!items.length) return {items: [], scale: 1};
  const cols = [], stack = [];
  items.forEach(it => (it.h > 150 || it.h / it.w > 2) ? cols.push([it]) : stack.push(it));
  let cur = [], hh = 0;
  stack.forEach(it => { if (cur.length && hh + GAP + it.h > PH - 2 * M) { cols.push(cur); cur = []; hh = 0; } hh += (cur.length ? GAP : 0) + it.h; cur.push(it); });
  if (cur.length) cols.unshift(cur);
  const cw = cols.map(c => Math.max(...c.map(i => i.w)));
  const ch = cols.map(c => c.reduce((a, i) => a + i.h, 0) + GAP * (c.length - 1));
  const totW = cw.reduce((a, b) => a + b, 0) + GAP * (cols.length - 1);
  const scale = Math.min(1, (PW - 2 * M) / totW, (PH - 2 * M) / Math.max(...ch));
  const out = []; let x = PW - (PW - totW * scale) / 2;
  cols.forEach((c, k) => {
    const w = cw[k] * scale; x -= w; let y = (PH - ch[k] * scale) / 2;
    c.forEach(it => { out.push({id: it.id, x: x + (w - it.w * scale) / 2, y, w: it.w * scale, h: it.h * scale}); y += (it.h + GAP) * scale; });
    x -= GAP * scale;
  });
  return {items: out, scale};
}
export function backPos(p) {
  const r = S.flip === 'long' ? {x: PW - p.x - p.w, y: p.y} : {x: p.x, y: PH - p.y - p.h};
  return {...p, x: r.x + (+S.dx || 0), y: r.y + (+S.dy || 0)};
}
const hasBack = L => L.items.some(p => sides[p.id].back && !sides[p.id].noBack);
const backOf = id => sides[id].noBack ? null : sides[id].back;
function step4() {
  const L = layout(), pct = (v, t) => (v / t * 100) + '%';
  const page = which => L.items.map(p0 => {
    const p = which === 'front' ? p0 : backPos(p0), s = which === 'front' ? sides[p.id].front : backOf(p.id), d = doc(p.id);
    return `<div class="it ${S.guides && which === 'front' ? 'gd' : ''}" style="left:${pct(p.x, PW)};top:${pct(p.y, PH)};width:${pct(p.w, PW)};height:${pct(p.h, PH)}">${s ? `<img src="${s.thumb}" alt="">` : esc(d.short)}</div>`;
  }).join('');
  app.innerHTML = `${head('عاين الورقة واطبع')}
  <div class="prev"><div class="stack" style="gap:4px;text-align:center"><div class="sheet">${page('front')}</div><small>الصفحة الأولى: الوجوه</small></div>
    ${hasBack(L) ? `<div class="stack" style="gap:4px;text-align:center"><div class="sheet">${page('back')}</div><small>الصفحة الثانية: الظهور</small></div>` : `<div class="card"><p style="margin:0">لا توجد ظهور، فسيُطبع الملف في صفحة واحدة.</p></div>`}</div>
  ${L.scale < .999 ? `<div class="warnbox" style="margin-top:12px">${icon('info')}<span>المستمسكات لا تتسع بحجمها الحقيقي، فصُغّرت إلى ${Math.round(L.scale * 100)}%. ألغِ أحدها أو قلّل الهامش.</span></div>` : `<div class="okbox" style="margin-top:12px">${icon('check')} كل المستمسكات بحجمها الحقيقي بالملم.</div>`}
  <div class="stack" style="margin-top:14px">
    <button class="btn main" id="bPrint">${icon('printer')} طباعة مباشرة</button>
    <div class="row"><button class="btn alt" id="bPdf" style="flex:1">${icon('download')} حفظ PDF</button><button class="btn alt" id="bShare" style="flex:1">${icon('share')} مشاركة PDF</button></div>
    <button class="btn soft" id="bImg">${icon('image')} حفظ الصور</button>
  </div>
  <div class="note warnbox" style="margin-top:14px">${icon('printer')}<span><b>قبل الطباعة:</b> اختر «الحجم الفعلي» أو المقياس 100% وألغِ «ملاءمة الصفحة»، وفعّل الطباعة على الوجهين. إذا كانت طابعتك تطبع وجهاً واحداً: اطبع الصفحة الأولى، ثم أعد الورقة إلى الدرج مقلوبة ${S.flip === 'long' ? 'من جهة الحافة الطويلة' : 'من جهة الحافة القصيرة'} واطبع الصفحة الثانية.</span></div>
  <details class="card adv" style="margin-top:14px"><summary>إعدادات الطباعة المتقدمة</summary>
    <div class="stack" style="margin-top:10px">
      <label class="f">الجودة<select id="q">${Object.entries(QUALITY).map(([k, v]) => `<option value="${k}" ${S.quality === k ? 'selected' : ''}>${v.t} (${v.dpi} نقطة/إنش)</option>`).join('')}</select><small>لا تتجاوز الدقة ما تسمح به الصورة الأصلية.</small></label>
      <label class="f">الطباعة على الوجهين<select id="flip"><option value="long">القلب على الحافة الطويلة (الأشيع)</option><option value="short">القلب على الحافة القصيرة</option></select></label>
      <label class="f">الهامش (ملم)<input type="number" id="mg" min="0" max="20" step="1" value="${S.margin}"></label>
      <label class="row"><input type="checkbox" id="gd" ${S.guides ? 'checked' : ''}> خطوط قص منقطة حول الوجوه</label>
      <fieldset style="border:1px solid var(--line);border-radius:12px;padding:10px"><legend>معايرة الطابعة (إزاحة الظهر بالملم)</legend>
        <p class="small muted" style="margin:0 0 8px">اطبع صفحة المعايرة على الوجهين، وانظر إليها أمام الضوء: إن لم تنطبق علامات الظهر على علامات الوجه فقِس الفرق بالمسطرة وأدخله هنا. الموجب يحرّك الظهر يساراً وإلى الأسفل.</p>
        <div class="row"><label class="f" style="flex:1">أفقي<input type="number" id="dx" step="0.5" value="${S.dx}"></label><label class="f" style="flex:1">عمودي<input type="number" id="dy" step="0.5" value="${S.dy}"></label></div>
        <div class="row" style="margin-top:8px"><button class="btn sm alt" id="calP">${icon('printer')} طباعة صفحة المعايرة</button><button class="btn sm soft" id="calD">${icon('download')} صفحة المعايرة PDF</button></div>
      </fieldset>
    </div>
  </details>`;
  $('#flip').value = S.flip;
  const set = (k, v) => { S[k] = v; save(); draw(); };
  $('#q').onchange = e => { S.quality = e.target.value; save(); };
  $('#flip').onchange = e => set('flip', e.target.value);
  $('#mg').onchange = e => set('margin', Math.max(0, Math.min(20, parseFloat(e.target.value) || 0)));
  $('#gd').onchange = e => set('guides', e.target.checked);
  $('#dx').onchange = e => set('dx', parseFloat(e.target.value) || 0);
  $('#dy').onchange = e => set('dy', parseFloat(e.target.value) || 0);
  $('#bPrint').onclick = () => doPrint();
  $('#bPdf').onclick = async () => { try { const b = await makePdf(); download(b, PDF_NAME); toast('حُفظ الملف ' + PDF_NAME); } catch (e) { pdfErr(e); } };
  $('#bShare').onclick = async () => { try { const b = await makePdf(), f = new File([b], PDF_NAME, {type: 'application/pdf'}); if (!await shareFiles([f], 'مستمسكاتي')) { download(b, PDF_NAME); toast('متصفحك لا يدعم المشاركة المباشرة، فحُفظ الملف لترسله يدوياً'); } } catch (e) { if (e && e.name !== 'AbortError') pdfErr(e); } };
  $('#bImg').onclick = saveImages;
  $('#calP').onclick = () => printCal();
  $('#calD').onclick = async () => { try { download(await calPdf(), 'صفحة-المعايرة.pdf'); } catch (e) { pdfErr(e); } };
}
const PDF_NAME = 'المستمسكات.pdf';
const pdfErr = e => { console.error(e); toast('تعذّر إنشاء PDF. إن كانت هذه أول مرة فتحقق من الاتصال بالإنترنت ثم أعد المحاولة.'); };

// الإخراج بالدقة المطلوبة دون تجاوز دقة المصدر
function finalImage(id, s) {
  const d = doc(id), Q = QUALITY[S.quality] || QUALITY.standard;
  const ppm = Math.min(Q.dpi / 25.4, Math.max(2, sourcePxPerMm(s, d)));
  return renderAt(s, d, Math.max(d.w, d.h) * ppm).toDataURL('image/jpeg', Q.q);
}
async function progress(fn) {
  const b = sheet(`<h3 style="margin:0">جارٍ تجهيز الورقة…</h3><progress id="pg" max="100" value="0" style="width:100%;height:20px"></progress><p class="muted" id="pt" style="margin:0"></p>`);
  await new Promise(r => setTimeout(r, 40));
  try { return await fn((v, t) => { const p = b.querySelector('#pg'); if (p) { p.value = v; b.querySelector('#pt').textContent = t || ''; } return new Promise(r => setTimeout(r, 0)); }); }
  finally { closeSheet(); }
}
async function finals() {
  const L = layout(), jobs = [];
  L.items.forEach(p => { if (sides[p.id].front) jobs.push([p.id, 'front']); if (backOf(p.id)) jobs.push([p.id, 'back']); });
  const out = {};
  await progress(async tick => { for (let i = 0; i < jobs.length; i++) { const [id, w] = jobs[i]; await tick(i / jobs.length * 100, `${sideName(w)} ${doc(id).short}`); out[id + w] = finalImage(id, sides[id][w]); } await tick(100); });
  return {L, out};
}
async function doPrint() {
  const {L, out} = await finals(), pa = $('#printArea');
  const page = which => `<div class="pp">${L.items.map(p0 => { const p = which === 'front' ? p0 : backPos(p0), u = out[p.id + which];
    return u ? `<img class="${S.guides && which === 'front' ? 'gd' : ''}" src="${u}" style="left:${p.x}mm;top:${p.y}mm;width:${p.w}mm;height:${p.h}mm" alt="">` : ''; }).join('')}</div>`;
  pa.innerHTML = page('front') + (hasBack(L) ? page('back') : '');
  await Promise.all([...pa.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  window.print();
}
let jsPDFP = null;
export function loadPdfLib() {
  if (window.jspdf) return Promise.resolve();
  if (!jsPDFP) jsPDFP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = res; s.onerror = () => { jsPDFP = null; rej(new Error('lib')); }; document.head.appendChild(s); });
  return jsPDFP;
}
async function makePdf() {
  await loadPdfLib();
  const {L, out} = await finals();
  const pdf = new window.jspdf.jsPDF({unit: 'mm', format: 'a4', orientation: 'portrait', compress: true});
  const put = which => L.items.forEach(p0 => { const p = which === 'front' ? p0 : backPos(p0), u = out[p.id + which]; if (!u) return;
    pdf.addImage(u, 'JPEG', p.x, p.y, p.w, p.h, p.id + which, 'FAST');
    if (S.guides && which === 'front') { pdf.setDrawColor(150); pdf.setLineWidth(.15); pdf.setLineDashPattern([1, 1], 0); pdf.rect(p.x, p.y, p.w, p.h); pdf.setLineDashPattern([], 0); } });
  put('front');
  if (hasBack(L)) { pdf.addPage('a4', 'portrait'); put('back'); }
  pdf.setProperties({title: 'المستمسكات', creator: 'مستمسكات — مرشدك'});
  return pdf.output('blob');
}
async function saveImages() {
  const {out} = await finals(), files = [];
  for (const [k, u] of Object.entries(out)) { const b = await (await fetch(u)).blob(); const id = k.replace(/(front|back)$/, ''), w = k.endsWith('front') ? 'الوجه' : 'الظهر'; files.push(new File([b], `${doc(id).short}-${w}.jpg`.replace(/[\/]/g, '-'), {type: 'image/jpeg'})); }
  try { if (await shareFiles(files, 'صور المستمسكات')) return; } catch (e) { if (e.name === 'AbortError') return; }
  files.forEach((f, i) => setTimeout(() => download(f, f.name), i * 400));
  toast('حُفظت الصور');
}

/* ---------- صفحة المعايرة ---------- */
const CAL_MARKS = [[25, 25], [185, 25], [25, 272], [185, 272], [105, 148.5]];
function calMarks(which) { return CAL_MARKS.map(([x, y]) => which === 'front' ? [x, y] : (S.flip === 'long' ? [PW - x + (+S.dx || 0), y + (+S.dy || 0)] : [x + (+S.dx || 0), PH - y + (+S.dy || 0)])); }
async function calPdf() {
  await loadPdfLib();
  const pdf = new window.jspdf.jsPDF({unit: 'mm', format: 'a4'});
  const cross = (x, y) => { pdf.setLineWidth(.2); pdf.line(x - 8, y, x + 8, y); pdf.line(x, y - 8, x, y + 8); pdf.circle(x, y, 3); };
  const ruler = () => { pdf.setLineWidth(.2); pdf.line(55, 60, 155, 60); for (let i = 0; i <= 100; i++) pdf.line(55 + i, 60, 55 + i, 60 - (i % 10 ? (i % 5 ? 1.5 : 2.5) : 4));
    pdf.line(30, 90, 30, 190); for (let i = 0; i <= 100; i++) pdf.line(30, 90 + i, 30 + (i % 10 ? (i % 5 ? 1.5 : 2.5) : 4), 90 + i);
    pdf.rect(60, 100, 85.6, 53.98); };
  calMarks('front').forEach(([x, y]) => cross(x, y)); ruler();
  pdf.setFontSize(9); pdf.text('100 mm', 98, 66); pdf.text('ID-1 85.6 x 53.98 mm', 70, 160);
  pdf.addPage('a4'); calMarks('back').forEach(([x, y]) => cross(x, y));
  return pdf.output('blob');
}
async function printCal() {
  const svg = which => {
    const m = calMarks(which).map(([x, y]) => `<line x1="${x - 8}" y1="${y}" x2="${x + 8}" y2="${y}"/><line x1="${x}" y1="${y - 8}" x2="${x}" y2="${y + 8}"/><circle cx="${x}" cy="${y}" r="3"/>`).join('');
    let r = '';
    if (which === 'front') {
      r += '<line x1="55" y1="60" x2="155" y2="60"/>'; for (let i = 0; i <= 100; i++) r += `<line x1="${55 + i}" y1="60" x2="${55 + i}" y2="${60 - (i % 10 ? (i % 5 ? 1.5 : 2.5) : 4)}"/>`;
      r += '<line x1="30" y1="90" x2="30" y2="190"/>'; for (let i = 0; i <= 100; i++) r += `<line x1="30" y1="${90 + i}" x2="${30 + (i % 10 ? (i % 5 ? 1.5 : 2.5) : 4)}" y2="${90 + i}"/>`;
      r += '<rect x="60" y="100" width="85.6" height="53.98"/><text x="98" y="66" font-size="3" stroke="none" fill="#000">100 mm</text><text x="70" y="160" font-size="3" stroke="none" fill="#000">ID-1 85.6 × 53.98 mm</text>';
    }
    return `<div class="pp"><svg viewBox="0 0 210 297" style="left:0;top:0;width:210mm;height:297mm" fill="none" stroke="#000" stroke-width=".2">${m}${r}</svg></div>`;
  };
  $('#printArea').innerHTML = svg('front') + svg('back');
  window.print();
}
