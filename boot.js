// 啟動：有 Firebase 設定就用正式資料，沒有（或網址加 ?mock）就用本機範例資料
const useMock = !window.FIREBASE_CONFIG || new URLSearchParams(location.search).has('mock');

function load(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = fail;
    document.body.appendChild(s);
  });
}

if (useMock) {
  await load('mock-questions.js');
  await load('store-mock.js');
} else {
  await import('./store-firebase.js');
}
await load('app.js');
