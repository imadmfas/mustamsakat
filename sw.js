// عامل الخدمة: يحفظ ملفات التطبيق ليعمل دون اتصال بعد أول زيارة. لا يحفظ أي صورة مستمسك.
const V = 'mustamsakat-v2.0.1';
const CORE = ['./', 'index.html', 'privacy.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/ui.js', 'js/store.js', 'js/geo.js', 'js/guide.js', 'js/imaging.js', 'js/editor.js', 'js/print.js', 'js/reminders.js', 'js/scanner.js'];
const LIB = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V); await c.addAll(CORE);
  try { await c.add(new Request(LIB, {mode: 'cors'})); } catch (x) {}
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
  self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const own = u.origin === location.origin, cacheable = own || u.href === LIB || u.hostname.endsWith('fonts.googleapis.com') || u.hostname.endsWith('fonts.gstatic.com');
  if (!cacheable) return;
  // ملفات التطبيق: الشبكة أولاً ثم النسخة المحفوظة، كي تصل التحديثات فوراً
  e.respondWith((async () => {
    const c = await caches.open(V);
    try {
      const r = await fetch(e.request);
      if (r.ok && (r.type === 'basic' || r.type === 'cors')) c.put(e.request, r.clone());
      return r;
    } catch (x) {
      return (await c.match(e.request, {ignoreSearch: true})) || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error());
    }
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window'}).then(cs => { const c = cs.find(x => 'focus' in x); if (c) { c.navigate('./#/remind'); return c.focus(); } return self.clients.openWindow('./#/remind'); }));
});
