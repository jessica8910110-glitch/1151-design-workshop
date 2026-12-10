// 正式資料層：Firebase（Firestore + 匿名登入）
// 介面與 store-mock.js 相同：questions / replies / add / like
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, collection, doc, getDocs, query, orderBy, writeBatch,
  serverTimestamp, increment, getCountFromServer,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const app = initializeApp(window.FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app);
// ?trial：開展前測試區（不受時間鎖、只有測試題）
const COL = new URLSearchParams(location.search).has('trial') ? 'trial' : 'questions';

// 觀眾不用登入：背景自動取得匿名身分（用來限制重複共鳴與留言頻率）
const ready = new Promise((resolve) => {
  onAuthStateChanged(auth, (u) => {
    if (u) resolve(u);
    else signInAnonymously(auth).catch(() => resolve(null));
  });
});

const LIKED = 'cmyb-liked';
const liked = () => new Set(JSON.parse(localStorage.getItem(LIKED) || '[]'));
const markLiked = (rid) => { const L = liked(); L.add(rid); localStorage.setItem(LIKED, JSON.stringify([...L])); };

window.Store = {
  mode: COL === 'trial' ? 'trial' : 'firebase',

  async questions() {
    await ready;
    const snap = await getDocs(query(collection(db, COL), orderBy('no')));
    const qs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    await Promise.all(qs.map(async (q) => {
      try { q.replyCount = (await getCountFromServer(collection(db, COL, q.id, 'replies'))).data().count; }
      catch { q.replyCount = 0; }
    }));
    return qs;
  },

  async replies(qid) {
    await ready;
    const snap = await getDocs(query(collection(db, COL, qid, 'replies'), orderBy('at', 'desc')));
    const L = liked();
    return snap.docs.map((d) => {
      const x = d.data();
      return { id: d.id, name: x.name, text: x.text, likes: x.likes || 0, at: x.at ? x.at.toMillis() : Date.now(), liked: L.has(d.id) };
    });
  },

  async add(qid, { name, text }) {
    const u = await ready;
    if (!u) throw new Error('auth');
    const b = writeBatch(db);
    b.set(doc(collection(db, COL, qid, 'replies')), { name, text, likes: 0, uid: u.uid, at: serverTimestamp() });
    b.set(doc(db, 'users', u.uid), { lastAt: serverTimestamp() });   // 留言頻率限制（規則要求兩筆同時寫入）
    await b.commit();
  },

  async like(qid, rid) {
    const u = await ready;
    if (!u) return;
    const b = writeBatch(db);
    b.update(doc(db, COL, qid, 'replies', rid), { likes: increment(1) });
    b.set(doc(db, COL, qid, 'replies', rid, 'likes', u.uid), { at: serverTimestamp() });
    try { await b.commit(); } catch { /* 已經按過，或不在開放時間 */ }
    markLiked(rid);
  },
};
