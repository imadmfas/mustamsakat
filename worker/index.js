// خادم إشعارات «مستمسكات» على Cloudflare Workers (مجاني)
//   /subscribe   اشتراك الجهاز في إشعارات قضائه (أو إلغاؤه)
//   /approved    بعد موافقة المشرف: إشعار لأهل القضاء + مطابقة بلاغات الفقدان
//   /claim       طلب استلام جديد ← إشعار للعاثر
//   /message     رسالة جديدة في المحادثة ← إشعار للطرف الآخر
//   cron يومي    إنهاء البلاغات التي تجاوزت مدتها وحذف صورها
// السر المطلوب: FIREBASE_SERVICE_ACCOUNT (محتوى ملف مفتاح حساب الخدمة JSON كاملاً)
// لا تحمل الإشعارات أي اسم أو رقم أو صورة؛ نوع المستمسك والقضاء فقط.

const ADMIN = 'imad982@gmail.com';
const MAX_AREAS = 5;
const REPORT_DAYS = 60;
const TYPES = { wataniya: 'بطاقة وطنية موحدة', sakan: 'بطاقة سكن', tamween: 'بطاقة تموينية', jins: 'شهادة جنسية / هوية أحوال', passport: 'جواز سفر', driving: 'إجازة سوق', other: 'مستمسك' };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json', ...CORS } });

// ───────── التشفير والتحقق ─────────
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlStr = (s) => b64url(new TextEncoder().encode(s));
const fromB64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
let jwk = { keys: null, exp: 0 };
async function googleKeys() {
  if (jwk.keys && Date.now() < jwk.exp) return jwk.keys;
  const d = await (await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')).json();
  jwk = { keys: d.keys, exp: Date.now() + 3600e3 }; return d.keys;
}
async function verify(token, project) {
  const [h, p, s] = (token || '').split('.');
  if (!h || !p || !s) throw new Error('bad token');
  const header = JSON.parse(new TextDecoder().decode(fromB64url(h))), pl = JSON.parse(new TextDecoder().decode(fromB64url(p)));
  const k = (await googleKeys()).find((x) => x.kid === header.kid);
  if (!k || header.alg !== 'RS256') throw new Error('unknown key');
  const key = await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, fromB64url(s), new TextEncoder().encode(`${h}.${p}`));
  const now = Math.floor(Date.now() / 1000);
  if (!ok || pl.aud !== project || pl.iss !== `https://securetoken.google.com/${project}` || pl.exp < now || !pl.sub) throw new Error('invalid token');
  return pl;
}
const isAdmin = (pl) => pl.email === ADMIN && pl.email_verified === true && pl.firebase && pl.firebase.sign_in_provider === 'google.com';

let access = { token: null, exp: 0 };
async function accessToken(env) {
  if (access.token && Date.now() < access.exp) return access.token;
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT), now = Math.floor(Date.now() / 1000);
  const claims = { iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 };
  const unsigned = `${b64urlStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64urlStr(JSON.stringify(claims))}`;
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const d = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${unsigned}.${b64url(sig)}` })).json();
  if (!d.access_token) throw new Error('token exchange failed');
  access = { token: d.access_token, exp: Date.now() + (d.expires_in - 120) * 1000 };
  return d.access_token;
}

// ───────── Firestore REST ─────────
function plain(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return v.timestampValue; if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain);
  if ('mapValue' in v) return fields(v.mapValue.fields || {});
  return null;
}
const fields = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, plain(v)]));
const val = (v) => v instanceof Date ? { timestampValue: v.toISOString() } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) }
  : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { stringValue: String(v) };
function fs(env, token) {
  const base = `https://firestore.googleapis.com/v1/projects/${env.PROJECT_ID}/databases/(default)/documents`;
  const H = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  return {
    async get(path) { const r = await fetch(`${base}/${path}`, { headers: H }); if (r.status === 404) return null; if (!r.ok) throw new Error(`firestore ${r.status}`); return fields((await r.json()).fields); },
    async patch(path, values) {
      const f = {}, mask = [];
      for (const [k, v] of Object.entries(values)) { mask.push(`updateMask.fieldPaths=${encodeURIComponent(k)}`); f[k] = val(v); }
      const r = await fetch(`${base}/${path}?${mask.join('&')}`, { method: 'PATCH', headers: H, body: JSON.stringify({ fields: f }) });
      if (!r.ok) throw new Error(`patch ${r.status}`);
    },
    async del(path) { await fetch(`${base}/${path}`, { method: 'DELETE', headers: H }); },
    async query(collection, filters, limit = 200) {
      const ff = filters.map(([f, op, v]) => ({ fieldFilter: { field: { fieldPath: f }, op, value: val(v) } }));
      const where = ff.length === 1 ? ff[0] : { compositeFilter: { op: 'AND', filters: ff } };
      const r = await fetch(`${base}:runQuery`, { method: 'POST', headers: H, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where, limit } }) });
      if (!r.ok) throw new Error(`query ${r.status}`);
      return (await r.json()).filter((x) => x.document).map((x) => ({ id: x.document.name.split('/').pop(), ...fields(x.document.fields) }));
    },
  };
}

// ───────── الإشعارات ─────────
const topicOf = (gov, district) => district && district !== 'custom' ? `d.${district}` : `g.${gov}`;
async function send(env, token, target, title, body, link, tag) {
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${env.PROJECT_ID}/messages:send`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: { ...target, notification: { title, body }, data: { link, tag },
      webpush: { fcm_options: { link }, notification: { tag, lang: 'ar', dir: 'rtl', icon: `${env.SITE}/icons/icon-192.png` } },
      android: { priority: 'HIGH', notification: { tag, channel_id: 'found' } } } }),
  });
  return r.status;
}
async function iid(token, op, topic, regs) {
  if (!regs.length) return;
  await fetch(`https://iid.googleapis.com/iid/v1:${op}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', access_token_auth: 'true' },
    body: JSON.stringify({ to: `/topics/${topic}`, registration_tokens: regs }) });
}
async function userToken(db, uid) { const u = await db.get(`users/${uid}`); return u && u.on !== false && u.token ? u.token : null; }

// قيم افتراضية كي يعمل الخادم دون ضبط متغيرات في لوحة Cloudflare
const withDefaults = (env) => ({ PROJECT_ID: 'mustamsakat', SITE: 'https://mustamsakat.murshiduk.com', ...env });

export default {
  async fetch(req, env0) {
    const env = withDefaults(env0);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'POST') return json({ ok: true, service: 'mustamsakat-notify' });
    const url = new URL(req.url);
    if (!env.FIREBASE_SERVICE_ACCOUNT) return json({ error: 'not configured' }, 503);
    let pl; try { pl = await verify((req.headers.get('Authorization') || '').replace('Bearer ', ''), env.PROJECT_ID); } catch (e) { return json({ error: 'unauthorized' }, 401); }
    let body; try { body = await req.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
    const at = await accessToken(env), db = fs(env, at);
    try {
      if (url.pathname === '/subscribe') {
        const token = String(body.token || '').slice(0, 400), on = body.on !== false;
        const areas = (Array.isArray(body.areas) ? body.areas : []).slice(0, MAX_AREAS)
          .filter((a) => a && /^[a-z]{3,14}$/.test(a.gov) && (a.district === 'custom' || /^[a-z]{3,14}\.[a-z0-9]{2,16}$/.test(a.district)));
        const topics = [...new Set(areas.map((a) => topicOf(a.gov, a.district)))];
        const old = (await db.get(`users/${pl.sub}`)) || {};
        if (old.token) for (const t of old.topics || []) await iid(at, 'batchRemove', t, [old.token]);
        if (token && on) for (const t of topics) await iid(at, 'batchAdd', t, [token]);
        await db.patch(`users/${pl.sub}`, { token, topics: on ? topics : [], on, updatedAt: new Date() });
        return json({ ok: true, topics: on ? topics : [] });
      }
      if (url.pathname === '/approved') {
        if (!isAdmin(pl)) return json({ error: 'forbidden' }, 403);
        const id = String(body.id || ''); if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return json({ error: 'bad id' }, 400);
        const r = await db.get(`reports/${id}`);
        if (!r || r.pub !== true) return json({ error: 'not public' }, 409);
        if (r.notified) return json({ ok: true, duplicate: true });
        await db.patch(`reports/${id}`, { notified: true });
        const link = `${env.SITE}/#/report?id=${id}`, typeName = TYPES[r.type] || 'مستمسك';
        const st = await send(env, at, { topic: topicOf(r.gov, r.district) }, 'العثور على مستمسك في منطقتك', `تم العثور على ${typeName} في ${r.districtName}. افتح التطبيق للاطلاع على البلاغ.`, link, `r-${id}`);
        // مطابقة خاصة: أصحاب بلاغات الفقدان من النوع نفسه في القضاء نفسه
        const lost = await db.query('lost', [['type', 'EQUAL', r.type], ['district', 'EQUAL', r.district], ['status', 'EQUAL', 'open']]);
        let matched = 0;
        for (const l of lost) { const t = await userToken(db, l.ownerUid); if (t && (await send(env, at, { token: t }, 'بلاغ قد يطابق مستمسكك المفقود', `عُثر على ${typeName} في ${r.districtName}. افتح التطبيق للتحقق.`, link, `m-${id}`)) === 200) matched++; }
        return json({ ok: true, topic: st, matched });
      }
      if (url.pathname === '/claim') {
        const id = String(body.id || ''); if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return json({ error: 'bad id' }, 400);
        const c = await db.get(`claims/${id}`);
        if (!c || c.claimantUid !== pl.sub) return json({ error: 'forbidden' }, 403);
        if (c.notified) return json({ ok: true, duplicate: true });
        await db.patch(`claims/${id}`, { notified: true });
        const t = await userToken(db, c.finderUid);
        if (t) await send(env, at, { token: t }, 'طلب استلام لمستمسك عثرت عليه', 'أرسل شخص طلباً يقول إن المستمسك له. افتح التطبيق للتحقق.', `${env.SITE}/#/claim?id=${id}`, `c-${id}`);
        return json({ ok: true });
      }
      if (url.pathname === '/message') {
        const id = String(body.id || ''); if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return json({ error: 'bad id' }, 400);
        const c = await db.get(`claims/${id}`);
        if (!c || (c.claimantUid !== pl.sub && c.finderUid !== pl.sub)) return json({ error: 'forbidden' }, 403);
        const last = c.lastPing ? Date.parse(c.lastPing) : 0;
        if (Date.now() - last < 60e3) return json({ ok: true, throttled: true });
        await db.patch(`claims/${id}`, { lastPing: new Date() });
        const other = pl.sub === c.claimantUid ? c.finderUid : c.claimantUid, t = await userToken(db, other);
        if (t) await send(env, at, { token: t }, 'رسالة جديدة بشأن مستمسك', 'وصلتك رسالة جديدة. افتح التطبيق لقراءتها.', `${env.SITE}/#/claim?id=${id}`, `msg-${id}`);
        return json({ ok: true });
      }
      return json({ error: 'not found' }, 404);
    } catch (e) {
      console.log('error', url.pathname, e.message); // لا تُسجَّل أي بيانات شخصية
      return json({ error: 'server' }, 500);
    }
  },
  // يومياً: إنهاء البلاغات التي تجاوزت مدتها وحذف صورها المحجوبة
  async scheduled(event, env0) {
    const env = withDefaults(env0);
    const at = await accessToken(env), db = fs(env, at);
    const old = new Date(Date.now() - REPORT_DAYS * 864e5);
    // شرط واحد كي لا يحتاج الاستعلام فهرساً مركباً
    const list = (await db.query('reports', [['approvedAt', 'LESS_THAN', old]], 300)).filter((r) => r.pub === true);
    for (const r of list) { if (r.status === 'returned') continue; await db.patch(`reports/${r.id}`, { pub: false, status: 'expired' }); await db.del(`reportImages/${r.id}`); }
    console.log('expired', list.length);
  },
};
