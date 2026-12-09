// 《草木有本心》共用圖形元件：蘭葉、花莖、根系、毛線、光點、紙紋顆粒
// 所有座標單位 = mm（SVG viewBox 以 mm 為單位）
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const C = {
    paper: '#F6F3EC', trace: '#EAE3D5', stone: '#6E8574', moss: '#43594A',
    blue: '#5C7A89', ochre: '#D8A458', ink: '#2B302D',
  };
  const PT = 0.3528; // 1pt in mm

  function rng(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const f = (n) => n.toFixed(2);

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // 沿著曲率積分出一條脊線
  function spine(x, y, len, ang, bend, n, wobble, r) {
    const pts = [];
    let h = ang;
    const ds = len / n;
    const ph = r ? r() * 6.28 : 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push([x, y, h, t]);
      h = ang + bend * Math.pow(t, 1.5) + (wobble ? wobble * Math.sin(t * 7 + ph) : 0);
      x += Math.sin(h) * ds;
      y -= Math.cos(h) * ds;
    }
    return pts;
  }

  // 單片蘭葉：細長、可翻轉（twist）
  function leaf(g, o) {
    const pts = spine(o.x, o.y, o.len, o.ang, o.bend, 80);
    const L = [], R = [];
    for (const [x, y, h, t] of pts) {
      let w = o.w * Math.pow(Math.sin((Math.PI / 2) * Math.min(1, t * 2.6)), 0.6) * Math.pow(1 - t, 0.9) + o.w * 0.05 * (1 - t);
      if (o.twist) {
        const u = Math.max(0, t - o.twistAt) / (1 - o.twistAt);
        w *= Math.cos(Math.PI * o.twist * u);
      }
      const nx = Math.cos(h), ny = Math.sin(h);
      L.push([x + nx * w, y + ny * w]);
      R.push([x - nx * w, y - ny * w]);
    }
    const d = 'M' + L.map((p) => f(p[0]) + ' ' + f(p[1])).join(' L') +
      ' L' + R.reverse().map((p) => f(p[0]) + ' ' + f(p[1])).join(' L') + ' Z';
    if (o.riso) {
      el('path', {
        d, fill: o.riso, opacity: o.risoOp ?? 0.35,
        transform: `translate(${o.risoDx ?? 0.8} ${o.risoDy ?? 0.5})`,
        style: 'mix-blend-mode:multiply',
      }, g);
    }
    el('path', {
      d, fill: o.fill || 'none', 'fill-opacity': o.fill ? (o.fillOp ?? 0.4) : undefined,
      stroke: o.stroke || C.ink, 'stroke-width': o.sw, 'stroke-linejoin': 'round', opacity: o.op,
      style: 'mix-blend-mode:multiply',
    }, g);
    // 葉脈（草稿筆跡感）
    if (o.vein) {
      const v = pts.filter((p, i) => i > 6 && i < 70);
      el('path', {
        d: 'M' + v.map((p) => f(p[0]) + ' ' + f(p[1])).join(' L'),
        fill: 'none', stroke: C.ink, 'stroke-width': o.sw * 0.5, opacity: 0.55,
        'stroke-dasharray': o.veinDash || undefined,
      }, g);
    }
    return pts;
  }

  // 一叢蘭葉
  function orchid(g, o) {
    const r = rng(o.seed || 1);
    const out = [];
    for (let i = 0; i < o.n; i++) {
      const ang = lerp(o.ang[0], o.ang[1], r());
      let dir = ang >= 0 ? 1 : -1;
      if (r() < (o.flip ?? 0.15)) dir = -dir;
      const fillPick = r();
      const fill = fillPick < (o.fillChance ?? 0.5)
        ? o.fills[Math.floor(r() * o.fills.length)] : null;
      const twist = r() < 0.55;
      out.push(leaf(g, {
        x: o.x + (r() - 0.5) * (o.spread || 0),
        y: o.y,
        len: lerp(o.len[0], o.len[1], r()),
        ang,
        bend: dir * lerp(o.bend[0], o.bend[1], r()),
        w: o.w * lerp(0.7, 1.25, r()),
        twist: twist ? lerp(0.6, 1.05, r()) : 0,
        twistAt: lerp(0.25, 0.55, r()),
        fill, fillOp: lerp(o.fillOp?.[0] ?? 0.25, o.fillOp?.[1] ?? 0.6, r()),
        riso: fill && r() < 0.6 ? C.blue : null,
        risoOp: 0.22,
        risoDx: o.w * 0.5, risoDy: o.w * 0.3,
        sw: o.sw,
        vein: r() < 0.5,
        veinDash: r() < 0.5 ? `${f(o.w * 1.2)} ${f(o.w * 0.8)}` : null,
      }));
    }
    return out;
  }

  // 花莖與淡赭光點（蘭花）
  function stem(g, o) {
    const r = rng(o.seed || 7);
    const pts = spine(o.x, o.y, o.len, o.ang, o.bend, 60, 0.03, r);
    el('path', {
      d: 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join(' L'),
      fill: 'none', stroke: C.ink, 'stroke-width': o.sw * 0.8, 'stroke-linecap': 'round',
    }, g);
    const k = o.blooms || 4;
    for (let i = 0; i < k; i++) {
      const idx = Math.floor(lerp(0.55, 1, i / Math.max(1, k - 1)) * 60);
      const [x, y, h] = pts[idx];
      const side = i % 2 ? 1 : -1;
      const L = o.r * lerp(2.2, 3.4, r());
      const ex = x + Math.cos(h) * side * L, ey = y + Math.sin(h) * side * L - L * 0.4;
      el('path', {
        d: `M${f(x)} ${f(y)} Q${f((x + ex) / 2)} ${f(ey + L * 0.2)} ${f(ex)} ${f(ey)}`,
        fill: 'none', stroke: C.ink, 'stroke-width': o.sw * 0.6,
      }, g);
      el('circle', { cx: f(ex), cy: f(ey), r: f(o.r * lerp(0.7, 1.15, r())), fill: C.ochre, style: 'mix-blend-mode:multiply' }, g);
    }
    const [tx, ty] = pts[pts.length - 1];
    el('circle', { cx: f(tx), cy: f(ty), r: f(o.r * 0.6), fill: C.ochre }, g);
    return pts;
  }

  // 地底根系
  function roots(g, o) {
    const r = rng(o.seed || 3);
    const grp = el('g', { opacity: o.op ?? 0.75 }, g);
    function branch(x, y, h, len, w, depth) {
      const pts = [[x, y]];
      const n = 10;
      for (let i = 0; i < n; i++) {
        h += (r() - 0.5) * 0.45;
        // 往下長
        h = lerp(h, Math.PI, 0.08);
        x += Math.sin(h) * (len / n);
        y -= Math.cos(h) * (len / n);
        pts.push([x, y]);
      }
      el('path', {
        d: 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join(' L'),
        fill: 'none', stroke: C.ink, 'stroke-width': f(w), 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }, grp);
      if (depth > 0) {
        const kids = 1 + Math.floor(r() * 2.4);
        for (let k = 0; k < kids; k++) {
          const at = pts[Math.floor(lerp(3, n, r()))];
          const dh = (r() < 0.5 ? -1 : 1) * lerp(0.35, 1.0, r());
          branch(at[0], at[1], h + dh, len * lerp(0.5, 0.75, r()), w * 0.68, depth - 1);
        }
      } else if (r() < (o.dotChance ?? 0.3)) {
        el('circle', { cx: f(x), cy: f(y), r: f(o.dotR || 0.6), fill: C.ochre }, g);
      }
    }
    for (let i = 0; i < (o.n || 3); i++) {
      const h0 = Math.PI + (r() - 0.5) * (o.spread ?? 1.4);
      branch(o.x + (r() - 0.5) * (o.jitter || 0), o.y, h0, o.len * lerp(0.75, 1.1, r()), o.sw, o.depth ?? 4);
    }
  }

  // Catmull-Rom 平滑曲線（毛線、引導線）
  function smooth(points) {
    let d = `M${f(points[0][0])} ${f(points[0][1])}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i - 1] || points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d;
  }
  function thread(g, o) {
    return el('path', {
      d: smooth(o.points), fill: 'none', stroke: o.color || C.blue,
      'stroke-width': o.sw, 'stroke-linecap': 'round',
      'stroke-dasharray': o.dash || undefined, opacity: o.op ?? 1,
      style: 'mix-blend-mode:multiply',
    }, g);
  }

  // 散布光點
  function dots(g, o) {
    const r = rng(o.seed || 11);
    for (let i = 0; i < o.n; i++) {
      el('circle', {
        cx: f(lerp(o.x0, o.x1, r())), cy: f(lerp(o.y0, o.y1, r())),
        r: f(lerp(o.r[0], o.r[1], Math.pow(r(), 2))),
        fill: o.color || C.ochre, opacity: o.op ?? 1,
        style: 'mix-blend-mode:multiply',
      }, g);
    }
  }

  // 半透明色塊（疊印）
  function block(g, x, y, w, h, color, op) {
    return el('rect', {
      x: f(x), y: f(y), width: f(w), height: f(h), fill: color, opacity: op,
      style: 'mix-blend-mode:multiply',
    }, g);
  }

  // 沿路徑取點（展區軌跡）
  function along(pathEl, fracs) {
    const L = pathEl.getTotalLength();
    return fracs.map((t) => { const p = pathEl.getPointAtLength(L * t); return [p.x, p.y]; });
  }

  // 紙纖維＋Risograph 顆粒（canvas 生成的可平鋪材質）
  function grainURL(seed) {
    const S = 640;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(S, S);
    const r = rng(seed || 99);
    for (let i = 0; i < S * S; i++) {
      const v = r();
      let a = 0, c = 110;
      if (v < 0.42) { a = r() * 26; c = 120 + r() * 40; }          // 細顆粒
      else if (v < 0.445) { a = 30 + r() * 40; c = 70 + r() * 30; } // Riso 墨點
      img.data[i * 4] = c; img.data[i * 4 + 1] = c * 0.97; img.data[i * 4 + 2] = c * 0.9; img.data[i * 4 + 3] = a;
    }
    ctx.putImageData(img, 0, 0);
    // 紙纖維
    for (let k = 0; k < 90; k++) {
      ctx.beginPath();
      let x = r() * S, y = r() * S, h = r() * 6.28;
      ctx.moveTo(x, y);
      const len = 20 + r() * 70;
      for (let s = 0; s < 8; s++) {
        h += (r() - 0.5) * 0.6; x += Math.cos(h) * len / 8; y += Math.sin(h) * len / 8;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(120,104,78,${0.05 + r() * 0.08})`;
      ctx.lineWidth = 0.6 + r() * 0.9;
      ctx.stroke();
    }
    return cv.toDataURL('image/png');
  }
  function applyGrain() {
    document.querySelectorAll('.grain').forEach((d, i) => {
      d.style.backgroundImage = `url(${grainURL(41 + i)})`;
      d.style.backgroundSize = d.dataset.size || '40mm';
      d.style.opacity = d.dataset.op || '0.7';
    });
  }

  function svg(parent, x, y, w, h) {
    const s = el('svg', {
      class: 'art', viewBox: `${x} ${y} ${w} ${h}`,
      width: `${w}mm`, height: `${h}mm`,
    });
    parent.appendChild(s);
    return s;
  }

  window.M = { C, PT, rng, el, leaf, orchid, stem, roots, thread, smooth, dots, block, along, grainURL, applyGrain, svg };
})();
