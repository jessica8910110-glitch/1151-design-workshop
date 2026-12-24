// 《草木有本心》手機版網站
(function () {
  const { C } = M;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- 時間設定（台灣時間） ----------
  const OPEN  = new Date('2026-12-12T13:00:00+08:00'); // 提問開放
  const CLOSE = new Date('2027-01-08T23:59:59+08:00'); // 之後只能閱讀
  const params = new URLSearchParams(location.search);
  const simNow = params.get('now');                     // 預覽用：?now=2026-12-12T14:00
  const now = () => (simNow ? new Date(simNow + (simNow.length <= 16 ? ':00+08:00' : '')) : new Date());
  let qCache = null;           // 題目清單快取：進單題頁時不用再等每題的回應數
  let token = 0;               // 每次切換頁面 +1，舊的非同步結果回來時直接丟掉
  const phase = () => (Store.mode === 'trial' ? 'open' : now() < OPEN ? 'before' : now() <= CLOSE ? 'open' : 'closed');

  // ---------- 預覽橫幅 ----------
  if (Store.mode === 'trial') {
    const b = $('#banner');
    b.innerHTML = '測試區：只有測試題，這裡的留言不會出現在正式提問中';
    b.hidden = false;
  } else if (Store.mode === 'mock' || simNow) {
    const b = $('#banner');
    const link = (label, v) => `<a href="?now=${v}${location.hash}" style="text-decoration:underline">${label}</a>`;
    b.innerHTML = `預覽模式：範例資料，只存在這支手機${simNow ? `｜模擬時間 ${esc(simNow)}` : ''}<br>切換情境：${link('開放前', '2026-12-10T10:00')}・${link('展覽中', '2026-12-12T14:00')}・${link('1/8 之後', '2027-01-10T10:00')}`;
    b.hidden = false;
  }

  // ---------- ① 主視覺圖形 ----------
  (function hero() {
    const s = $('.hero .plants');
    const grow = M.el('g', { class: 'grow' }, s);
    const later = M.el('g', { class: 'later' }, s);
    M.roots(later, { x: 34, y: 100.3, n: 5, len: 11, spread: 1.9, jitter: 12, sw: 0.22, depth: 4, op: 0.6, seed: 21, dotR: 0.45, dotChance: 0.35 });
    M.orchid(grow, { x: 34, y: 100, n: 14, len: [42, 82], ang: [-0.25, 0.8], bend: [0.35, 1.35], w: 1.0, spread: 10,
      fills: [C.stone, C.moss, C.stone, C.blue], fillChance: 0.55, fillOp: [0.25, 0.62], sw: 0.16, seed: 8 });
    M.stem(grow, { x: 37, y: 100, len: 76, ang: 0.18, bend: 0.28, blooms: 5, r: 0.8, sw: 0.16, seed: 5 });
    M.stem(grow, { x: 30, y: 100, len: 56, ang: -0.08, bend: -0.25, blooms: 4, r: 0.7, sw: 0.16, seed: 9 });
    M.dots(later, { x0: 6, x1: 96, y0: 30, y1: 96, n: 12, r: [0.3, 0.9], seed: 4 });
  })();

  // ---------- ② 論述 ----------
  $('#statement').innerHTML = SITE.statement.map((p) => `<p>${esc(p)}</p>`).join('');

  // ---------- ③ 展區 ----------
  const nameList = (z) => [z.curator, ...z.members.filter((m) => m !== z.curator)]
    .map((m) => m === z.curator ? `<span class="nm cu">${esc(m)}<i>策展</i></span>` : `<span class="nm">${esc(m)}</span>`).join('・<wbr>');
  $('#members').innerHTML = SITE.zones.map((z) =>
    `<div class="mg"><span class="n">${z.no}</span><span class="zname">${esc(z.name)}</span><span class="names">${nameList(z)}</span></div>`).join('');
  $('#zoneList').innerHTML = SITE.zones.map((z) => `
    <details class="zone">
      <summary>
        <div class="zt"><span class="zn">${z.no}</span><h3>${esc(z.name)}</h3><span class="plus">+</span></div>
        ${z.sub ? `<p class="zs">${esc(z.sub)}</p>` : ''}
        <div class="tags">${z.tags.map((t) => `<span class="tag s">${esc(t)}</span>`).join('')}</div>
      </summary>
      <div class="zbody">
        ${z.body.map((p) => `<p>${esc(p)}</p>`).join('')}
        <div class="qbox"><b>Q.</b><span>${esc(z.q)}</span></div>
        <div class="mem"><b>參展人</b><span>${nameList(z)}</span></div>
      </div>
    </details>`).join('');

  // ---------- 小卡元件 ----------
  function cardDeco(i, size, forceRight) {
    const r = M.rng(300 + i * 17);
    const right = forceRight || r() < 0.5;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 40 40');
    s.setAttribute('style', `inset:auto ${right ? '0' : 'auto'} 0 ${right ? 'auto' : '0'};width:${size}px;height:${size}px`);
    const bx = right ? 36 - r() * 4 : 4 + r() * 4, dir = right ? 1 : -1;
    for (let k = 0; k < 2 + Math.floor(r() * 2); k++) {
      M.leaf(s, { x: bx + (r() - 0.5) * 3, y: 41, len: 16 + r() * 12, ang: -dir * (0.15 + r() * 0.45), bend: dir * (0.35 + r() * 0.7),
        w: 0.9, twist: r() < 0.5 ? 0.8 : 0, twistAt: 0.35, sw: 0.25, stroke: C.stone, op: 0.35 });
    }
    for (let k = 0; k < 2 + Math.floor(r() * 2); k++) {
      M.el('circle', { cx: right ? 37 - r() * 6 : 3 + r() * 6, cy: 10 + r() * 14, r: 0.5 + r() * 0.5, fill: C.ochre }, s);
    }
    return s.outerHTML;
  }
  function card(q, big) {
    const i = parseInt(q.no, 10);
    return `${big ? '<div' : `<a href="#/q/${q.no}"`} class="qc${big ? ' big' : ''}">
      ${cardDeco(i, big ? 90 : 60, !big)}
      <div class="top"><span class="no">No. ${q.no}</span><span class="tg">${esc(q.tag)}</span>${big ? '' : `<span class="cnt"><b>${q.replyCount}</b> 則回應</span>`}</div>
      <div class="q">${esc(q.q)}</div>
      <div class="bot">
        ${big ? '<span class="mark">《草木有本心》</span>' : ''}
        <span class="sig">—— ${esc(q.sign)}</span>
      </div>
    ${big ? '</div>' : '</a>'}`;
  }

  // ---------- ④ 提問區 ----------
  let filter = 'all';
  function countdown(el) {
    let timer, seen = true;
    const units = ['天', '時', '分', '秒'];
    el.innerHTML = units.map((u) => `<div><b>00</b><span>${u}</span></div>`).join('');
    const cells = [...el.querySelectorAll('b')];
    // 倒數不在畫面上時不更新，避免捲動時每秒重排版
    const io = new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (seen) tick(); });
    io.observe(el);
    const tick = () => {
      if (!el.isConnected) { clearInterval(timer); io.disconnect(); return; }   // 區塊重繪後停掉舊的計時
      if (phase() !== 'before' && !simNow) { location.reload(); return; }
      if (!seen || document.hidden) return;
      let d = Math.floor(Math.max(0, OPEN - now()) / 1000);
      const D = Math.floor(d / 86400); d -= D * 86400;
      const H = Math.floor(d / 3600); d -= H * 3600;
      const Mi = Math.floor(d / 60);
      const S = d - Mi * 60;
      [D, H, Mi, S].forEach((v, i) => { const t = String(v).padStart(2, '0'); if (cells[i].textContent !== t) cells[i].textContent = t; });
    };
    tick(); timer = setInterval(tick, 1000);
  }
  function lockHTML() {
    return `<div class="lock">
      <div class="t">提問將於展覽當天開放</div>
      <div class="s">2026.12.12（六）13:00 起，可閱讀並回應所有創作者的提問</div>
      <div class="cd"></div>
    </div>`;
  }
  async function renderQuestions() {
    const area = $('#qArea');
    if (phase() === 'closed') $('#qLead').textContent = '來自創作者的提問，與每一位觀眾的回應。';   // 留言結束後不再邀請留言
    if (phase() === 'before') { area.innerHTML = lockHTML(); countdown($('.cd', area)); return; }
    let qs;
    try { qs = qCache = await Store.questions(); }
    catch (e) { area.innerHTML = lockHTML() + '<p class="lead" style="margin-top:12px">暫時無法讀取提問，請稍後重新整理。</p>'; return; }
    const chips = [['all', '全部'], ...SITE.zones.map((z) => [z.no, z.name]), ['guest', '特別嘉賓']];
    area.innerHTML = `
      ${phase() === 'closed' ? '<p class="lead">留言已於 1/8 23:59 結束，目前僅供閱讀。</p>' : ''}
      <form class="lookup" id="lookup">
        <label>輸入小卡編號<br><span class="no">No.1–25</span></label>
        <input id="lkNo" inputmode="numeric" pattern="[0-9]*" maxlength="2" placeholder="07" aria-label="小卡編號">
        <button>前往</button>
      </form>
      <div class="chips">${chips.map(([k, l]) => `<button class="chip${filter === k ? ' on' : ''}" data-f="${k}">${esc(l)}</button>`).join('')}</div>
      <div class="qlist">${qs.filter((q) => filter === 'all' || q.zone === filter).map((q) => card(q)).join('')}</div>`;
    area.querySelectorAll('.chip').forEach((b) => b.onclick = () => { filter = b.dataset.f; renderQuestions(); });
    $('#lookup').onsubmit = (e) => {
      e.preventDefault();
      const n = String(parseInt($('#lkNo').value, 10)).padStart(2, '0');
      const qid = CARD_ALIAS[n];
      if (!qid) { toast('找不到這個編號，請輸入 1–25'); return; }
      location.hash = '#/q/' + qid.slice(1);
    };
  }

  // ---------- 單題頁 ----------
  let cur = null, sort = 'new', lastSend = 0;
  const fmt = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  async function renderDetail(no) {
    const my = ++token;
    cur = null;
    $('#dCard').innerHTML = '<p class="lead" style="padding:28px 0;text-align:center">載入中…</p>';
    $('#replies').innerHTML = ''; $('#rCount').textContent = '';
    let q = null;
    try { q = (qCache || (qCache = await Store.questions())).find((x) => x.no === no); } catch (e) { /* 尚未開放或連線失敗 */ }
    if (my !== token) return;
    if (!q || phase() === 'before') { $('#dCard').innerHTML = lockHTML(); $('#replies').innerHTML = ''; $('#rCount').textContent = '';
      if (phase() === 'before') countdown($('#dCard .cd')); $('#composer').hidden = true; $('#closedNote').hidden = true; return; }
    cur = q;
    $('#dCard').innerHTML = card(q, true);
    const open = phase() === 'open';
    $('#composer').hidden = !open;
    $('#closedNote').hidden = open;
    await renderReplies();
  }
  async function renderReplies() {
    if (!cur) return;
    const qid = cur.id, my = token;
    const list = await Store.replies(qid);
    if (my !== token || !cur || cur.id !== qid) return;   // 已經切到別題，丟掉這份結果
    list.sort(sort === 'new' ? (a, b) => b.at - a.at : (a, b) => b.likes - a.likes || b.at - a.at);
    $('#rCount').textContent = `回應・${list.length}`;
    const open = phase() === 'open';
    $('#replies').innerHTML = list.length ? list.map((r) => `
      <li class="reply">
        <div class="rh"><span class="rn">${esc(r.name)}</span><span>${fmt(r.at)}${r.sample ? '・範例' : ''}</span></div>
        <p class="rt">${esc(r.text)}</p>
        <button class="like${r.liked ? ' on' : ''}" data-rid="${esc(r.id)}" ${!open || r.liked ? 'disabled' : ''} aria-label="共鳴">
          <span class="h">${r.liked ? '♥' : '♡'}</span>共鳴 <span class="mono">${r.likes}</span></button>
      </li>`).join('') : `<li class="empty">${open ? '還沒有人回應，成為第一個吧。' : '這一題沒有回應。'}</li>`;
    $('#replies').querySelectorAll('.like').forEach((b) => b.onclick = async () => {
      b.disabled = true; await Store.like(cur.id, b.dataset.rid); renderReplies();
    });
  }
  document.querySelectorAll('[data-sort]').forEach((b) => b.onclick = () => {
    document.querySelectorAll('[data-sort]').forEach((x) => x.classList.toggle('on', x === b));
    sort = b.dataset.sort; renderReplies();
  });
  const ta = $('#cText');
  ta.oninput = () => {
    ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
    $('#cLen').textContent = `${[...ta.value].length}／200`;
  };
  $('#composer').onsubmit = async (e) => {
    e.preventDefault();
    const text = ta.value.trim();
    if (!text) return;
    if (phase() !== 'open') { toast('目前不開放留言'); return; }
    if (Date.now() - lastSend < 15000) { toast('送出太快了，稍等幾秒再試'); return; }
    $('#cSend').disabled = true;
    try {
      await Store.add(cur.id, { name: $('#cName').value.trim() || '匿名觀展人', text });
      lastSend = Date.now(); ta.value = ''; ta.oninput(); sort = 'new';
      document.querySelectorAll('[data-sort]').forEach((x) => x.classList.toggle('on', x.dataset.sort === 'new'));
      await renderReplies(); toast('已送出，謝謝你的回應');
    } catch (err) { toast('送出失敗，請稍後再試'); }
    $('#cSend').disabled = false;
  };

  // ---------- 展覽紀錄：拼貼與全螢幕檢視 ----------
  (function () {
    const all = GALLERY.flatMap((b) => b.items);
    let i = 0;
    $('#mosaic').innerHTML = GALLERY.map((b, r) => `<div class="mo ${b.t}"${r >= GALLERY_FIRST ? ' hidden' : ''}>${b.items.map((p) =>
      `<button data-i="${i++}" aria-label="放大照片：${esc(p.alt)}"><img src="photos/${p.f}_s.jpg" alt="" loading="lazy" decoding="async"${p.pos ? ` style="object-position:${p.pos}"` : ''}></button>`).join('')}</div>`).join('');
    $('#moreBtn').onclick = (e) => {
      const rest = [...document.querySelectorAll('#mosaic .mo[hidden]')];
      rest.forEach((d) => { d.hidden = false; });
      e.currentTarget.hidden = true;
      $('button', rest[0]).focus({ preventScroll: true });
    };
    const v = $('#viewer'), track = $('.vtrack', v);
    track.innerHTML = all.map((p) => `<div class="vs"><img data-src="photos/${p.f}.jpg" alt="${esc(p.alt)}"></div>`).join('');
    const imgs = [...track.querySelectorAll('img')];
    let at = 0, from = null;
    const show = (n) => {
      at = n;
      $('.vcount', v).textContent = `${n + 1} / ${all.length}`;
      $('.vprev', v).disabled = n === 0; $('.vnext', v).disabled = n === all.length - 1;
      [n, n + 1, n - 1].forEach((k) => { const im = imgs[k]; if (im && !im.src) im.src = im.dataset.src; });   // 只載入目前與前後各一張
    };
    const go = (n, smooth) => track.scrollTo({ left: n * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    const open = (n, el) => {
      from = el; v.hidden = false; document.documentElement.classList.add('viewing');
      go(n); show(n); $('.vclose', v).focus({ preventScroll: true });
      history.pushState({ viewer: 1 }, '');   // 手機的「返回」會先關照片，不會離開網站
    };
    const hide = () => {
      if (v.hidden) return;
      v.hidden = true; document.documentElement.classList.remove('viewing');
      if (from) from.focus({ preventScroll: true });
    };
    const close = () => history.back();
    window.addEventListener('popstate', hide);
    $('#mosaic').onclick = (e) => { const b = e.target.closest('button'); if (b) open(+b.dataset.i, b); };
    track.addEventListener('scroll', () => { const n = Math.round(track.scrollLeft / track.clientWidth); if (!v.hidden && n !== at && all[n]) show(n); }, { passive: true });
    window.addEventListener('resize', () => { if (!v.hidden) go(at); });
    track.onclick = (e) => { if (e.target.tagName !== 'IMG') close(); };
    $('.vclose', v).onclick = close;
    $('.vprev', v).onclick = () => go(at - 1, true);
    $('.vnext', v).onclick = () => go(at + 1, true);
    document.addEventListener('keydown', (e) => {
      if (v.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft' && at > 0) go(at - 1, true);
      if (e.key === 'ArrowRight' && at < all.length - 1) go(at + 1, true);
    });
  })();

  // ---------- 路由與導覽 ----------
  let homeY = 0;
  async function route() {
    const m = location.hash.match(/^#\/q\/(\d{2})$/);
    if (m) {
      if (!$('#home').hidden) homeY = scrollY;
      $('#home').hidden = true; $('#detail').hidden = false; $('#nav').classList.remove('show');
      window.scrollTo(0, 0);
      await renderDetail(m[1]);
    } else {
      token++; cur = null;
      const wasDetail = !$('#detail').hidden;
      $('#detail').hidden = true; $('#home').hidden = false;
      await renderQuestions();
      if (wasDetail) window.scrollTo(0, homeY);
    }
  }
  $('[data-back]').onclick = (e) => {
    e.preventDefault();
    history.pushState('', '', location.pathname + location.search); route();
  };
  document.querySelectorAll('[data-jump]').forEach((a) => a.onclick = (e) => {
    e.preventDefault();
    const go = () => document.getElementById(a.dataset.jump).scrollIntoView({ behavior: 'smooth' });
    if (!$('#detail').hidden) { history.pushState('', '', location.pathname + location.search); route().then(go); } else go();
  });
  const nav = $('#nav');
  new IntersectionObserver(([en]) => nav.classList.toggle('show', !en.isIntersecting && $('#detail').hidden), { threshold: 0.12 }).observe($('.hero'));
  const secs = ['about', 'zones', 'gallery', 'questions'].map((id) => document.getElementById(id));
  const io = new IntersectionObserver((ens) => ens.forEach((en) => {
    if (en.isIntersecting) nav.querySelectorAll('.links a').forEach((a) => a.classList.toggle('on', a.dataset.jump === en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach((s) => io.observe(s));

  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
  }

  window.addEventListener('hashchange', route);
  M.applyGrain();
  route();
})();
