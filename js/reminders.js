// تذكير تجديد مستمسكات العائلة — محفوظ في الجهاز فقط
import {$, esc, icon, toast, sheet, closeSheet, ask, download, screenHead, notify} from './ui.js';
import {S, pushInbox, todayBaghdad, daysBetween, validISO, fmtDate, addDays} from './store.js';

export const TYPES = ['البطاقة الوطنية الموحدة', 'بطاقة السكن', 'البطاقة التموينية', 'شهادة الجنسية', 'هوية الأحوال المدنية', 'جواز السفر', 'إجازة السوق', 'بطاقة الإقامة', 'مستمسك آخر'];
export const RELS = ['أنا', 'زوج', 'زوجة', 'أب', 'أم', 'ابن', 'بنت', 'حفيد', 'حفيدة', 'أخ', 'أخت', 'جد', 'جدة', 'عم', 'خال', 'عمة', 'خالة', 'قريب آخر'];
const KEY = 'mustamsakat-reminders';
const MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];

export function all() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
function store(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { toast('تعذّر الحفظ في هذا المتصفح'); return false; } }

export function status(r, today = todayBaghdad()) {
  if (!r.expiry) return {k: 'nodate', t: 'دون تاريخ انتهاء محدد', ic: 'info', days: null};
  const d = daysBetween(today, r.expiry);
  if (d < 0) return {k: 'expired', t: 'منتهية الصلاحية', ic: 'x', days: d};
  if (d <= 7) return {k: 'week', t: d === 0 ? 'تنتهي اليوم' : 'تنتهي خلال أسبوع', ic: 'bell', days: d};
  if (d <= 30) return {k: 'soon', t: 'تنتهي قريباً', ic: 'bell', days: d};
  return {k: 'valid', t: 'سارية الصلاحية', ic: 'check', days: d};
}
const own = r => (['جواز السفر', 'مستمسك آخر'].includes(r.type) ? 'الخاص ب' : 'الخاصة ب') + r.first;
const rank = {expired: 0, week: 1, soon: 2, valid: 3, nodate: 4};

// فحص التذكيرات المستحقة: يُستدعى عند فتح التطبيق وعند العودة إليه
export function checkReminders() {
  const a = all(), today = todayBaghdad(); let changed = false;
  for (const r of a) {
    if (!r.expiry) continue;
    const d = daysBetween(today, r.expiry);
    r.sent = r.sent || {};
    const due = [...r.offsets].sort((x, y) => x - y).find(o => d <= o && d >= 0 && !r.sent[o]);
    let key = null, txt = null;
    if (d < 0 && !r.sent.exp) { key = 'exp'; txt = `انتهت صلاحية ${r.type} ${own(r)}.`; }
    else if (due !== undefined) { key = due; txt = d === 0 ? `تنتهي اليوم صلاحية ${r.type} ${own(r)}.` : `تبقى ${d} ${d === 1 ? 'يوم' : d <= 10 ? 'أيام' : 'يوماً'} على انتهاء صلاحية ${r.type} ${own(r)}.`; }
    if (key === null) continue;
    // تُعلَّم كل المواعيد الأبعد كمُرسَلة كي لا تتكرر التنبيهات
    r.offsets.forEach(o => { if (d <= o) r.sent[o] = true; }); if (key === 'exp') r.sent.exp = true;
    changed = true;
    pushInbox({key: `${r.id}:${r.expiry}:${key}`, title: 'تذكير بتجديد مستمسك', body: txt, link: '#/remind', icon: 'calendar'});
    notify('تذكير بتجديد مستمسك', S.privateNotif ? 'اقترب موعد تجديد أحد مستمسكات العائلة. افتح التطبيق للتفاصيل.' : txt);
  }
  if (changed) store(a);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkReminders(); });

/* ---------- الشاشة ---------- */
export function render(app) {
  const a = all(), today = todayBaghdad();
  const list = a.map(r => ({r, s: status(r, today)})).sort((x, y) => rank[x.s.k] - rank[y.s.k] || (x.s.days ?? 1e9) - (y.s.days ?? 1e9));
  const cnt = k => list.filter(x => x.s.k === k).length;
  app.innerHTML = `${screenHead('تذكير التجديد', {listen: 'أضف مستمسكات عائلتك بالاسم الأول ونوع المستمسك وتاريخ انتهاء الصلاحية، ويذكّرك التطبيق قبل الموعد بثلاثين يوماً وأربعة عشر يوماً وسبعة أيام.'})}
  <div class="stack">
    <button class="btn main" id="add">${icon('plus')} إضافة مستمسك جديد</button>
    ${a.length ? `<div class="row small">
      <span class="badge">منتهية: ${cnt('expired')}</span><span class="badge">خلال أسبوع: ${cnt('week')}</span>
      <span class="badge">قريباً: ${cnt('soon')}</span><span class="badge">سارية: ${cnt('valid')}</span><span class="badge">دون تاريخ: ${cnt('nodate')}</span></div>` : ''}
    <div class="list">${list.length ? list.map(({r, s}) => `
      <div class="card rem ${s.k}">
        <div style="text-align:center;min-width:4.5em">${s.days !== null ? `<div class="days">${Math.abs(s.days)}</div><small>${s.days < 0 ? 'يوماً مضت' : 'يوماً باقية'}</small>` : icon('info')}</div>
        <div style="display:grid;gap:2px">
          <span class="st">${icon(s.ic)} ${s.t}</span>
          <b style="font-size:1.1rem">${esc(r.first)} <span class="muted" style="font-weight:400">(${esc(r.rel)})</span></b>
          <span>${esc(r.type)}</span>
          <span class="muted small">${r.expiry ? 'تنتهي في ' + fmtDate(r.expiry) : 'لا يوجد تاريخ انتهاء'}</span>
        </div>
        <div class="row" style="grid-column:1/-1">
          <button class="btn sm alt" data-ed="${r.id}">${icon('edit')} تعديل</button>
          <button class="btn sm" data-rn="${r.id}">${icon('refresh')} تم التجديد</button>
          <button class="btn sm soft" data-del="${r.id}">${icon('trash')} حذف</button>
        </div>
      </div>`).join('') : `<div class="card"><p style="margin:0">لا توجد مستمسكات بعد. اضغط «إضافة مستمسك جديد» لتبدأ.</p><p class="small muted" style="margin:8px 0 0">لا نطلب أرقاماً أو صوراً أو تواريخ ميلاد. تُحفظ البيانات في هذا الجهاز فقط.</p></div>`}</div>
    ${a.some(r => r.expiry) ? `<div class="card stack">
      <b>${icon('calendar')} أضفها إلى تقويم هاتفك</b>
      <p class="small muted" style="margin:0">التنبيهات داخل المتصفح تظهر عند فتح التطبيق. لتنبيه مؤكد حتى والتطبيق مغلق، احفظ التذكيرات في تقويم هاتفك مع مواعيد التنبيه نفسها.</p>
      <button class="btn alt" id="ics">${icon('download')} حفظ التذكيرات في التقويم</button></div>` : ''}
  </div>`;
  $('#add').onclick = () => form(null, () => render(app));
  $('#ics') && ($('#ics').onclick = () => download(new Blob([ics(all())], {type: 'text/calendar'}), 'تذكيرات-المستمسكات.ics'));
  app.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => form(all().find(r => r.id === b.dataset.ed), () => render(app)));
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    const r = all().find(x => x.id === b.dataset.del);
    if (!await ask('حذف هذا التذكير؟', `${r.type} — ${r.first}`, 'حذف', 'إلغاء', true)) return;
    store(all().filter(x => x.id !== r.id)); toast('حُذف التذكير وأُلغيت تنبيهاته'); render(app);
  });
  app.querySelectorAll('[data-rn]').forEach(b => b.onclick = () => renewed(all().find(r => r.id === b.dataset.rn), () => render(app)));
}

/* ---------- اختيار التاريخ: يوم وشهر وسنة بقوائم كبيرة ---------- */
function datePicker(val) {
  const [y, m, d] = val ? val.split('-').map(Number) : [0, 0, 0], ty = +todayBaghdad().slice(0, 4);
  return `<div class="row" style="flex-wrap:nowrap">
    <label class="f" style="flex:1">اليوم<select id="dd"><option value="">--</option>${Array.from({length: 31}, (_, i) => `<option ${d === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
    <label class="f" style="flex:2">الشهر<select id="dm"><option value="">--</option>${MONTHS.map((n, i) => `<option value="${i + 1}" ${m === i + 1 ? 'selected' : ''}>${i + 1} — ${n}</option>`).join('')}</select></label>
    <label class="f" style="flex:1.4">السنة<select id="dy"><option value="">--</option>${Array.from({length: 41}, (_, i) => ty - 10 + i).map(v => `<option ${y === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
  </div>`;
}
function readDate(b) {
  const d = b.querySelector('#dd').value, m = b.querySelector('#dm').value, y = b.querySelector('#dy').value;
  if (!d || !m || !y) return '';
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function form(r, done) {
  const isNew = !r;
  r = r || {offsets: [30, 14, 7], rel: 'أنا', type: TYPES[0]};
  const opt = [30, 14, 7, 1, 0], custom = (r.offsets || []).filter(o => !opt.includes(o));
  const b = sheet(`<h3 style="margin:0">${isNew ? 'إضافة مستمسك' : 'تعديل التذكير'}</h3>
    <label class="f">الاسم الأول فقط<input type="text" id="fn" maxlength="30" value="${esc(r.first || '')}" autocomplete="off" autofocus><small>لا حاجة إلى الاسم الكامل</small></label>
    <label class="f">نوع المستمسك<select id="ty">${TYPES.map(t => `<option ${t === r.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="f">صلة القرابة<select id="rl">${RELS.map(t => `<option ${t === r.rel ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <fieldset style="border:0;padding:0;margin:0;display:grid;gap:8px"><legend style="font-weight:700;margin-bottom:6px">تاريخ انتهاء الصلاحية</legend>
      <div id="dp">${datePicker(r.expiry)}</div>
      <label class="row"><input type="checkbox" id="nd" ${isNew || r.expiry ? '' : 'checked'}> لا يوجد تاريخ انتهاء محدد لهذا المستمسك</label>
    </fieldset>
    <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:700;margin-bottom:6px">ذكّرني قبل الموعد بـ</legend>
      <div class="chips">${[[30, '٣٠ يوماً'], [14, '١٤ يوماً'], [7, '٧ أيام'], [1, 'يوم واحد'], [0, 'يوم الانتهاء']].map(([v, t]) => `<label><input type="checkbox" value="${v}" class="of" ${(r.offsets || []).includes(v) ? 'checked' : ''}> ${t}</label>`).join('')}</div>
      <label class="f" style="margin-top:8px">مدة أخرى بالأيام (اختياري)<input type="number" id="cu" min="1" max="365" value="${custom[0] || ''}" inputmode="numeric"></label>
    </fieldset>
    <p class="warn small" id="er" style="color:var(--red);margin:0;min-height:1em" role="alert"></p>
    <button class="btn main" id="ok">${icon('check')} حفظ</button><button class="btn main soft" id="cn">إلغاء</button>`);
  const nd = b.querySelector('#nd'), dp = b.querySelector('#dp');
  const sync = () => dp.style.opacity = nd.checked ? .4 : 1; nd.onchange = sync; sync();
  b.querySelector('#cn').onclick = closeSheet;
  b.querySelector('#ok').onclick = () => {
    const er = b.querySelector('#er'), first = b.querySelector('#fn').value.trim().slice(0, 30);
    if (!first) { er.textContent = 'اكتب الاسم الأول.'; return; }
    let expiry = null;
    if (!nd.checked) {
      expiry = readDate(b);
      if (!expiry) { er.textContent = 'اختر اليوم والشهر والسنة، أو اختر «لا يوجد تاريخ انتهاء».'; return; }
      if (!validISO(expiry)) { er.textContent = 'هذا التاريخ غير موجود في التقويم؛ راجع اليوم والشهر.'; return; }
    }
    const offs = [...b.querySelectorAll('.of:checked')].map(x => +x.value);
    const cu = parseInt(b.querySelector('#cu').value, 10); if (cu >= 1 && cu <= 365 && !offs.includes(cu)) offs.push(cu);
    const a = all(), rec = {id: r.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), first, type: b.querySelector('#ty').value, rel: b.querySelector('#rl').value, expiry, offsets: offs.sort((x, y) => y - x), created: r.created || Date.now(), sent: expiry === r.expiry && offs.join() === (r.offsets || []).join() ? (r.sent || {}) : {}};
    const i = a.findIndex(x => x.id === rec.id); if (i >= 0) a[i] = rec; else a.push(rec);
    if (store(a)) { closeSheet(); toast(isNew ? 'أُضيف المستمسك وجُدولت تذكيراته' : 'حُفظ التعديل وأُعيدت جدولة التذكيرات'); askPermission(); checkReminders(); done(); }
  };
}
function renewed(r, done) {
  const b = sheet(`<h3 style="margin:0">تم تجديد ${esc(r.type)} — ${esc(r.first)}</h3>
    <p style="margin:0">أدخل تاريخ الانتهاء الجديد، فتُستبدل التذكيرات القديمة بتذكيرات جديدة.</p>
    ${datePicker(null)}<p id="er" style="color:var(--red);margin:0;min-height:1em" role="alert"></p>
    <button class="btn main" id="ok">${icon('check')} حفظ التاريخ الجديد</button><button class="btn main soft" id="cn">إلغاء</button>`);
  b.querySelector('#cn').onclick = closeSheet;
  b.querySelector('#ok').onclick = () => {
    const v = readDate(b), er = b.querySelector('#er');
    if (!v || !validISO(v)) { er.textContent = 'اختر تاريخاً صحيحاً.'; return; }
    if (daysBetween(todayBaghdad(), v) < 0) { er.textContent = 'التاريخ الجديد في الماضي؛ راجعه.'; return; }
    const a = all(), x = a.find(z => z.id === r.id); x.expiry = v; x.sent = {}; store(a);
    closeSheet(); toast('مبروك التجديد. جُدولت التذكيرات الجديدة'); done();
  };
}
async function askPermission() {
  if (!('Notification' in window) || Notification.permission !== 'default') return;
  if (await ask('هل تريد تنبيهات التجديد؟', 'يظهر التنبيه على جهازك عند اقتراب موعد التجديد حين تفتح التطبيق. يمكنك تغيير ذلك من الإعدادات.', 'نعم، فعّل التنبيهات', 'ليس الآن')) {
    await Notification.requestPermission();
  }
}

/* ---------- ملف التقويم ICS ---------- */
function ics(a) {
  const esc2 = s => s.replace(/[\\;,]/g, m => '\\' + m);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const ev = a.filter(r => r.expiry).map(r => {
    const dt = r.expiry.replace(/-/g, ''), nx = addDays(r.expiry, 1).replace(/-/g, '');
    const alarms = r.offsets.map(o => `BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${esc2('تذكير بتجديد ' + r.type)}\r\nTRIGGER;RELATED=START:${o ? `-P${o}D` : 'PT9H'}\r\nEND:VALARM`).join('\r\n');
    return `BEGIN:VEVENT\r\nUID:${r.id}@mustamsakat.murshiduk.com\r\nDTSTAMP:${stamp}\r\nDTSTART;VALUE=DATE:${dt}\r\nDTEND;VALUE=DATE:${nx}\r\nSUMMARY:${esc2(`انتهاء ${r.type} — ${r.first}`)}\r\nDESCRIPTION:${esc2('من تطبيق مستمسكات')}\r\n${alarms}\r\nEND:VEVENT`;
  });
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//murshiduk//mustamsakat//AR\r\nCALSCALE:GREGORIAN\r\n${ev.join('\r\n')}\r\nEND:VCALENDAR\r\n`;
}
