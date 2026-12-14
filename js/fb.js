// الاتصال بـ Firebase — يُحمَّل عند الحاجة فقط (خدمات المفقودات والإشعارات)، والطباعة لا تعتمد عليه
// هذه المفاتيح عامة بطبيعتها؛ الحماية الفعلية في firestore.rules
export const firebaseConfig = {
  apiKey: 'AIzaSyAkpjMTLktXLGiuUGj7ojTkSmbWgXaMoBY',
  authDomain: 'mustamsakat.firebaseapp.com',
  projectId: 'mustamsakat',
  storageBucket: 'mustamsakat.firebasestorage.app',
  messagingSenderId: '33888107691',
  appId: '1:33888107691:web:b7b74c59540b0024e90bee'
};
export const VAPID = 'BCJgJRbjfhi-G2zRTZK9nHF41uuPbabDOiYxPYRZeoH2y2E9zQ9l9CGMzpRsC8IjfJbUSD9ydW0UBqE7s2Ct3Z8';
export const NOTIFY_URL = 'https://mustamsakat-notify.imad982.workers.dev';
export const ADMIN_EMAIL = 'imad982@gmail.com';
const V = '12.19.0', CDN = `https://www.gstatic.com/firebasejs/${V}`;

let P = null;
export function fb() {
  if (!P) P = (async () => {
    const [app, auth, store] = await Promise.all([import(`${CDN}/firebase-app.js`), import(`${CDN}/firebase-auth.js`), import(`${CDN}/firebase-firestore.js`)]);
    const a = app.initializeApp(firebaseConfig);
    const au = auth.getAuth(a); au.languageCode = 'ar';
    const db = store.getFirestore(a);
    await new Promise(r => { const u = auth.onAuthStateChanged(au, () => { u(); r(); }); });
    return {app: a, auth: au, A: auth, db, F: store};
  })().catch(e => { P = null; throw e; });
  return P;
}
export async function user() { const {auth} = await fb(); return auth.currentUser; }
export const isGoogle = u => !!u && !u.isAnonymous && u.providerData.some(p => p.providerId === 'google.com');
export const isAdminUser = u => isGoogle(u) && u.email === ADMIN_EMAIL && u.emailVerified;

// تسجيل الدخول بحساب جوجل (للنشر والمطالبة فقط)
export async function googleSignIn() {
  const {auth, A} = await fb();
  if (isGoogle(auth.currentUser)) return auth.currentUser;
  const p = new A.GoogleAuthProvider(); p.setCustomParameters({prompt: 'select_account'});
  try {
    if (auth.currentUser && auth.currentUser.isAnonymous) {
      try { return (await A.linkWithPopup(auth.currentUser, p)).user; }
      catch (e) { if (e.code !== 'auth/credential-already-in-use') throw e; }
    }
    return (await A.signInWithPopup(auth, p)).user;
  } catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') { await A.signInWithRedirect(auth, p); return null; }
    throw e;
  }
}
export async function signOut() { const {auth, A} = await fb(); await A.signOut(auth); }
export async function anyUser() {
  const {auth, A} = await fb();
  if (auth.currentUser) return auth.currentUser;
  return (await A.signInAnonymously(auth)).user;
}

// طلب إلى خادم الإشعارات
export async function callNotify(path, body) {
  const u = await user(); if (!u) return null;
  const t = await u.getIdToken();
  const r = await fetch(NOTIFY_URL + path, {method: 'POST', headers: {Authorization: 'Bearer ' + t, 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  return r.ok ? r.json() : Promise.reject(new Error('notify ' + r.status));
}

// رمز الإشعارات للجهاز (Web Push)
export async function pushToken() {
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return {err: 'unsupported'};
  if (Notification.permission === 'denied') return {err: 'denied'};
  if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') return {err: 'denied'};
  const reg = await navigator.serviceWorker.ready;
  const {app} = await fb();
  const m = await import(`${CDN}/firebase-messaging.js`);
  if (!await m.isSupported()) return {err: 'unsupported'};
  const msg = m.getMessaging(app);
  const token = await m.getToken(msg, {vapidKey: VAPID, serviceWorkerRegistration: reg});
  m.onMessage(msg, p => window.dispatchEvent(new CustomEvent('fcm', {detail: p})));
  return {token};
}

// رمز مرجعي قصير للبلاغ
export function refCode() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; const a = crypto.getRandomValues(new Uint8Array(6)); for (const x of a) s += c[x % c.length]; return s; }
