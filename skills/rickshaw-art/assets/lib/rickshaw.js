/* rickshaw.js: a paint box for pictures in the style of Bangladeshi rickshaw painting.
   Everything is drawn in code. Functions return SVG strings, so they work in a page or in Node.
   MIT licence. The style belongs to the rickshaw painters of Bangladesh. */
/* ---------- brushes, flowers, birds, trims, lettering ---------- */
(function (g) {
  const C = {
    night: '#131a45',
    red: '#d01f2b',
    deep: '#7d0f22',
    green: '#0b7f57',
    leaf: '#1fa463',
    dark: '#07402f',
    mint: '#a9e6a4',
    gold: '#f6a813',
    lemon: '#ffe04d',
    orange: '#f0741c',
    pink: '#ef4f8a',
    blush: '#ffb9d2',
    blue: '#1d58c0',
    sky: '#58b9e8',
    teal: '#0f9c9c',
    cream: '#fff3d6',
    ink: '#160d1c',
    plum: '#7a1f6b',
  };
  const rnd = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
  const n = (v) => Math.round(v * 10) / 10;
  let uid = 0;
  const id = (p) => p + ++uid;
  const rot = (s, a, x = 0, y = 0, k = 1) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(${k})">${s}</g>`;
  const at = (s, x, y, k = 1, flip = false) => `<g transform="translate(${n(x)} ${n(y)}) scale(${flip ? -k : k} ${k})">${s}</g>`;
  const fillp = (d, c, x = '') => `<path d="${d}" fill="${c}" ${x}/>`;
  const line = (d, c, w, x = '') =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const dot = (x, y, r, c, e = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" ${e}/>`;

  function shape(start, segs, per = 16) {
    let [x, y] = start,
      d = `M${n(x)} ${n(y)}`;
    const pts = [];
    for (const [a, b, c, e, X, Y] of segs) {
      d += `C${n(a)} ${n(b)} ${n(c)} ${n(e)} ${n(X)} ${n(Y)}`;
      for (let i = 0; i < per; i++) {
        const t = i / per,
          u = 1 - t;
        pts.push([
          u * u * u * x + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * X,
          u * u * u * y + 3 * u * u * t * b + 3 * u * t * t * e + t * t * t * Y,
        ]);
      }
      x = X;
      y = Y;
    }
    return { d: d + 'Z', pts };
  }
  function sym(start, segs, per) {
    const p = [start, ...segs.map((s) => [s[4], s[5]])],
      all = [...segs];
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i],
        q = p[i];
      all.push([-s[2], s[3], -s[0], s[1], -q[0], q[1]]);
    }
    return shape(start, all, per);
  }

  /* the comb stroke: wedges that start on an edge and run to a point */
  function comb(sh, o) {
    const { to, from = 0, until = 1, step = 2, depth = 0.5, vary = 0.35, fill, seed = 7, gap = 0.22, bend = 0, op = 1 } = o;
    const P = sh.pts,
      N = P.length,
      r = rnd(seed);
    let d = '';
    const pt = (f) => {
      const i = Math.floor(f),
        t = f - i,
        a = P[((i % N) + N) % N],
        b = P[(((i + 1) % N) + N) % N];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    for (let i = from * N; i < until * N - step * 0.5; i += step) {
      const a = pt(i),
        b = pt(i + step * (1 - gap)),
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        T = typeof to === 'function' ? to(m, i / N) : to;
      const k = depth * (1 - vary * r()),
        e = [m[0] + (T[0] - m[0]) * k, m[1] + (T[1] - m[1]) * k],
        q = [(m[0] + e[0]) / 2 - (e[1] - m[1]) * bend, (m[1] + e[1]) / 2 + (e[0] - m[0]) * bend];
      d += `M${n(a[0])} ${n(a[1])}Q${n(q[0] + (a[0] - m[0]) * 0.7)} ${n(q[1] + (a[1] - m[1]) * 0.7)} ${n(e[0])} ${n(e[1])}Q${n(q[0] + (b[0] - m[0]) * 0.7)} ${n(q[1] + (b[1] - m[1]) * 0.7)} ${n(b[0])} ${n(b[1])}Z`;
    }
    return `<path class="comb" d="${d}" fill="${fill}" opacity="${op}"/>`;
  }
  const taper = (x0, y0, x1, y1, w, b = 0) => {
    const dx = x1 - x0,
      dy = y1 - y0,
      L = Math.hypot(dx, dy) || 1,
      nx = -dy / L,
      ny = dx / L,
      mx = x0 + dx * 0.4 + nx * b,
      my = y0 + dy * 0.4 + ny * b;
    return `M${n(x0)} ${n(y0)}Q${n(mx + nx * w)} ${n(my + ny * w)} ${n(x1)} ${n(y1)}Q${n(mx - nx * w)} ${n(my - ny * w)} ${n(x0)} ${n(y0)}Z`;
  };

  function petal(l, w, base, tip, deep, o = {}) {
    const s = shape(
      [0, 0],
      [
        [-w * 1.15, -l * 0.22, -w * 1.05, -l * 0.72, 0, -l],
        [w * 1.05, -l * 0.72, w * 1.15, -l * 0.22, 0, 0],
      ],
    );
    let b = '';
    for (let k = -2; k <= 2; k++) b += taper(0, -l * 0.02, k * w * 0.27, -l * (0.52 - Math.abs(k) * 0.05), w * 0.09);
    return (
      fillp(s.d, base) +
      fillp(b, deep) +
      comb(s, { to: [0, -l * 0.1], from: 0.2, until: 0.8, step: o.step || 1.5, depth: o.depth || 0.5, fill: tip, seed: o.seed || 5 }) +
      (o.line === false ? '' : line(s.d, o.edge || deep, Math.max(1.2, l * 0.014)))
    );
  }
  function leaf(l, w, o = {}) {
    const s = shape(
      [0, 0],
      [
        [-w * 1.3, -l * 0.3, -w * 0.7, -l * 0.8, w * 0.15, -l],
        [w * 1.1, -l * 0.7, w * 1.1, -l * 0.25, 0, 0],
      ],
    );
    return (
      fillp(s.d, o.base || C.green) +
      comb(s, { to: [0, -l * 0.35], from: 0.06, until: 0.47, step: 1.7, depth: 0.75, fill: o.lite || C.mint, seed: 3 }) +
      comb(s, { to: [0, -l * 0.35], from: 0.53, until: 0.95, step: 1.7, depth: 0.7, fill: o.dark || C.dark, seed: 4 }) +
      line(`M0 0Q${n(w * 0.05)} ${n(-l * 0.5)} ${n(w * 0.13)} ${n(-l * 0.94)}`, o.rib || C.lemon, Math.max(1.4, l * 0.025))
    );
  }
  function lotus(r, p = {}) {
    const a = p.base || C.pink,
      t = p.tip || C.cream,
      d = p.deep || C.deep;
    let s = '';
    [-82, 82, -58, 58].forEach((q, i) => (s += rot(petal(r * 0.94, r * 0.2, a, t, d, { seed: 11 + i }), q)));
    [-34, 34, -11, 11].forEach((q, i) => (s += rot(petal(r * 1.02, r * 0.23, a, t, d, { seed: 21 + i }), q)));
    [-70, 70, -44, 44].forEach((q, i) => (s += rot(petal(r * 0.72, r * 0.2, a, t, d, { seed: 31 + i }), q)));
    [-21, 21].forEach((q, i) => (s += rot(petal(r * 0.74, r * 0.22, a, t, d, { seed: 41 + i }), q)));
    s += petal(r * 0.72, r * 0.24, a, t, d, { seed: 51 });
    [-96, 96, -112, 112].forEach((q) => (s += rot(leaf(r * 0.5, r * 0.1), q, 0, r * 0.02)));
    return s;
  }
  function rosette(r, k, base, tip, deep, eye = C.lemon) {
    let s = '';
    for (let i = 0; i < k; i++) s += rot(petal(r, ((r * 1.9) / k) * 1.15, base, tip, deep, { seed: i + 3, depth: 0.45 }), (i * 360) / k);
    s += dot(0, 0, r * 0.27, deep) + dot(0, 0, r * 0.2, eye);
    for (let i = 0; i < 7; i++) s += dot(Math.cos(i * 0.9) * r * 0.12, Math.sin(i * 0.9) * r * 0.12, r * 0.025, deep);
    return s;
  }
  function rose(r, p = {}) {
    const a = p.base || C.red,
      t = p.tip || C.blush,
      d = p.deep || C.deep;
    let s = '';
    for (let i = 0; i < 6; i++) {
      const c = shape(
        [0, r * 0.1],
        [
          [-r * 0.62, -r * 0.1, -r * 0.6, -r * 0.95, 0, -r * 0.98],
          [r * 0.6, -r * 0.95, r * 0.62, -r * 0.1, 0, r * 0.1],
        ],
      );
      s += rot(
        fillp(c.d, a) + comb(c, { to: [0, -r * 0.2], from: 0.2, until: 0.8, step: 1.4, depth: 0.48, fill: t, seed: i + 5 }) + line(c.d, d, r * 0.02),
        i * 60 + 30,
      );
    }
    for (let i = 0; i < 4; i++) {
      const c = shape(
        [0, r * 0.1],
        [
          [-r * 0.45, 0, -r * 0.42, -r * 0.6, 0, -r * 0.62],
          [r * 0.42, -r * 0.6, r * 0.45, 0, 0, r * 0.1],
        ],
      );
      s += rot(
        fillp(c.d, a) + comb(c, { to: [0, -r * 0.1], from: 0.2, until: 0.8, step: 1.7, depth: 0.4, fill: t, seed: i + 15 }) + line(c.d, d, r * 0.02),
        i * 90,
      );
    }
    s +=
      dot(0, 0, r * 0.3, d) +
      line(
        `M${n(-r * 0.2)} ${n(r * 0.03)}A${n(r * 0.2)} ${n(r * 0.2)} 0 1 1 ${n(r * 0.12)} ${n(r * 0.16)}M${n(-r * 0.1)} ${n(r * 0.02)}A${n(r * 0.1)} ${n(r * 0.1)} 0 1 1 ${n(r * 0.05)} ${n(r * 0.09)}`,
        t,
        r * 0.055,
      );
    return s;
  }
  function heart(r) {
    return sym(
      [0, -r * 0.52],
      [
        [r * 0.2, -r * 1.12, r * 1.22, -r * 1.05, r * 1.12, -r * 0.18],
        [r * 1.02, r * 0.42, r * 0.32, r * 0.72, 0, r * 1.08],
      ],
      26,
    );
  }

  /* a bird in profile, facing right; kind sets the paint */
  function bird(kind = 'parrot', o = {}) {
    const K = {
      parrot: {
        body: C.leaf,
        lite: '#d6f36b',
        dark: C.dark,
        beak: C.red,
        w: [
          [C.green, C.mint, C.dark],
          [C.blue, C.cream, '#0d2a6b'],
          [C.gold, C.cream, C.orange],
        ],
        tail: [C.green, C.lemon, C.dark],
      },
      peacock: {
        body: C.blue,
        lite: C.sky,
        dark: '#0b2360',
        beak: C.gold,
        w: [
          [C.plum, C.blush, '#3c0d3d'],
          [C.pink, C.cream, C.deep],
          [C.gold, C.cream, C.red],
        ],
        tail: [C.green, C.lemon, C.dark],
        eyes: true,
      },
    }[kind];
    const b = shape(
      [304, 62],
      [
        [310, 84, 294, 98, 293, 114],
        [296, 156, 268, 216, 196, 226],
        [160, 231, 128, 224, 100, 214],
        [140, 198, 166, 170, 194, 146],
        [222, 122, 243, 112, 248, 84],
        [252, 50, 292, 32, 304, 62],
      ],
      18,
    );
    let s = '',
      T = o.tail === undefined ? 0 : o.tail;
    const feather = (l, w, c, eye, seed) => {
      const q = shape(
        [0, 0],
        [
          [-w * 0.5, -l * 0.3, -w * 1.1, -l * 0.75, 0, -l],
          [w * 1.1, -l * 0.75, w * 0.5, -l * 0.3, 0, 0],
        ],
        22,
      );
      return (
        fillp(q.d, c[0]) +
        comb(q, { to: (m) => [0, m[1] + l * 0.22], from: 0.12, until: 0.88, step: 1.5, depth: 0.8, fill: c[1], seed }) +
        line(`M0 0L0 ${n(-l * 0.93)}`, c[2], Math.max(1.5, w * 0.09)) +
        line(q.d, c[2], 1.6) +
        (eye
          ? dot(0, -l * 0.8, w * 0.52, C.gold) +
            dot(0, -l * 0.79, w * 0.38, C.blue) +
            dot(0, -l * 0.77, w * 0.2, C.ink) +
            dot(-w * 0.08, -l * 0.81, w * 0.07, C.cream)
          : '')
      );
    };
    const tl = K.eyes
      ? [
          [-128, 205],
          [-118, 235],
          [-108, 255],
          [-98, 250],
          [-88, 228],
          [-78, 196],
        ]
      : [
          [-112, 150],
          [-88, 160],
          [-105, 205],
          [-97, 222],
        ];
    tl.forEach(([a, l], i) => (s += rot(feather(l, K.eyes ? 21 : 15, K.tail, K.eyes, 60 + i), a + T, 122, 210)));
    s += fillp(b.d, K.body);
    s +=
      comb(b, { to: [215, 170], from: 0.16, until: 0.5, step: 1.5, depth: 0.5, fill: K.lite, seed: 8 }) +
      comb(b, { to: [225, 180], from: 0.52, until: 0.84, step: 1.6, depth: 0.33, fill: K.dark, seed: 9 }) +
      comb(b, { to: [276, 76], from: 0.85, until: 1, step: 1.6, depth: 0.45, fill: K.lite, seed: 10 });
    let r2 = rnd(4),
      fl = '';
    for (let i = 0; i < 26; i++) {
      const t = r2(),
        x = 205 + 70 * t + 14 * r2(),
        y = 205 - 80 * t + 26 * (r2() - 0.5);
      fl += taper(x, y, x - 13, y + 9, 2.2);
    }
    s += fillp(fl, K.lite, 'opacity=".9"');
    s += line(b.d, K.dark, 2.4);
    /* raised wing */
    const W = o.wing || 0,
      wing = [
        [9, 168, 17, -92, -14, K.w[0]],
        [7, 124, 17, -84, -12, K.w[1]],
        [6, 80, 16, -74, -8, K.w[2]],
      ];
    let ws = '';
    wing.forEach(([k, l, w, a0, a1, c], j) => {
      for (let i = 0; i < k; i++) {
        const u = i / (k - 1);
        ws += rot(feather(l * (0.72 + 0.28 * Math.sin(Math.PI * (0.15 + u * 0.75))), w, c, false, 80 + j * 10 + i), a0 + (a1 - a0) * u, 0, 0);
      }
    });
    ws += rot(petal(46, 22, K.body, K.lite, K.dark, { seed: 3 }), -48, 6, 6);
    s += `<g class="wing" transform="translate(214 172) rotate(${n(W)})"><g class="flap">${ws}</g></g>`;
    if (kind === 'parrot')
      s +=
        line('M249 92Q270 112 296 104', C.pink, 7) +
        line('M250 86Q272 104 298 97', C.ink, 3) +
        fillp('M300 50C326 46 340 68 327 94C320 84 312 82 303 80Z', K.beak) +
        line('M303 68Q316 66 326 74', C.deep, 2.4) +
        line('M308 56Q320 55 326 65', C.blush, 2.6);
    else {
      s += fillp('M303 56L340 70L304 78Z', K.beak) + line('M306 68L332 70', C.deep, 2);
      [-40, -24, -8, 8].forEach(
        (a, i) => (s += rot(line('M0 0L0 -34', C.gold, 2.2) + dot(0, -38, 5.5, C.teal) + dot(0, -38, 2.4, C.lemon), a, 274, 46)),
      );
    }
    s += dot(284, 66, 9.5, C.cream) + dot(285.5, 66, 6, C.ink) + dot(287.5, 63.5, 2, C.cream) + line('M271 62Q282 50 296 58', C.ink, 2.4);
    s += line('M186 224L180 252M206 222L204 252', C.orange, 5) + line('M168 256L192 254M194 256L216 254', C.orange, 4.5);
    return s;
  }

  function star(r, a, b) {
    let s = '';
    for (let i = 0; i < 5; i++)
      s += rot(
        `<path d="M0 0L${n(-r * 0.26)} ${n(-r * 0.36)}L0 ${n(-r)}Z" fill="${a}"/><path d="M0 0L${n(r * 0.26)} ${n(-r * 0.36)}L0 ${n(-r)}Z" fill="${b}"/>`,
        i * 72,
      );
    return s;
  }
  function scallop(r, k, c, e = '') {
    let s = `<circle r="${n(r * 0.95)}" fill="${c}" ${e}/>`;
    for (let i = 0; i < k; i++) s += dot(Math.cos((i / k) * 6.2832) * r * 0.93, Math.sin((i / k) * 6.2832) * r * 0.93, (r * 3.3) / k, c, e);
    return s;
  }
  const cord = (d, w = 5) =>
    line(d, '#6b3d05', w + 2) + line(d, C.gold, w) + line(d, C.lemon, w * 0.55, `stroke-dasharray="${n(w * 0.7)} ${n(w * 1.3)}"`);
  function paisley(r, a, b) {
    const s = shape(
      [0, r],
      [
        [-r * 0.9, r * 0.75, -r * 0.72, -r * 0.4, r * 0.12, -r * 1.05],
        [r * 0.05, -r * 0.55, r * 0.1, -r * 0.3, r * 0.4, r * 0.1],
        [r * 0.62, r * 0.5, r * 0.42, r, 0, r],
      ],
      20,
    );
    return (
      fillp(s.d, b) +
      `<g transform="translate(${n(-r * 0.03)} ${n(r * 0.14)}) scale(.66)">${fillp(s.d, a)}${comb(s, { to: [0, r * 0.45], step: 1.8, depth: 0.4, fill: b, seed: 6 })}</g>`
    );
  }
  function medallion(r, face, o = {}) {
    let s =
      scallop(r, 26, o.rim || C.cream) +
      dot(0, 0, r * 0.86, o.band || C.pink) +
      dot(0, 0, r * 0.78, C.cream) +
      dot(0, 0, r * 0.72, o.ground || C.night);
    for (let i = 0; i < 30; i++) s += dot(Math.cos((i / 30) * 6.2832) * r * 0.82, Math.sin((i / 30) * 6.2832) * r * 0.82, r * 0.022, C.cream);
    return s + face;
  }
  function studs(x0, x1, y, step, r = 5) {
    let s = '';
    const k = Math.round((x1 - x0) / step);
    for (let i = 0; i <= k; i++) {
      const x = x0 + ((x1 - x0) * i) / k;
      s += dot(x + 0.8, y + 1.6, r, '#3a3f4b', 'opacity=".55"') + dot(x, y, r, '#c9ced8') + dot(x - r * 0.28, y - r * 0.3, r * 0.42, '#ffffff');
    }
    return s;
  }
  function vine(d, pts) {
    return line(d, C.dark, 7) + line(d, C.mint, 2.6) + pts.map(([x, y, a, l, p]) => rot(leaf(l || 46, (l || 46) * 0.24, p), a, x, y)).join('');
  }
  function rays(r, k, a, b) {
    let s = `<circle r="${r}" fill="${a}"/>`;
    for (let i = 0; i < k; i++) {
      const t = (i / k) * 6.2832,
        w = 3.1416 / k;
      s += `<path d="M0 0L${n(Math.cos(t - w / 2) * r)} ${n(Math.sin(t - w / 2) * r)}L${n(Math.cos(t + w / 2) * r)} ${n(Math.sin(t + w / 2) * r)}Z" fill="${b}"/>`;
    }
    return s;
  }

  /* sign lettering: hard shade, pale edge, two paints combed into each other */
  const esc = (v) =>
    String(v)
      .replace(/&(?!#?\w+;)/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  function letters(txt, o = {}) {
    txt = String(txt);
    const {
      x = 0,
      y = 0,
      size = 100,
      font = 'RkAtma',
      top = C.leaf,
      bot = C.lemon,
      edge = C.cream,
      shade = C.ink,
      ew = 0.09,
      sx = 0.05,
      sy = 0.07,
      anchor = 'middle',
      ls = 0,
      split = 0.5,
      hi = C.cream,
      w = size * (txt.length * 0.95 + 1),
      weight = 400,
      cap = 0.74,
      desc = 0.2,
    } = o;
    const t = (e, dx = 0, dy = 0) =>
      `<text x="${n(x + dx)}" y="${n(y + dy)}" font-family="${font}" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" letter-spacing="${ls}" stroke-linejoin="round" text-rendering="geometricPrecision" ${e}>${esc(txt)}</text>`;
    const k = id('t'),
      T = y - size * cap,
      H = size * (cap + desc),
      L = anchor === 'middle' ? x - w / 2 : x,
      m = T + H * split,
      r = rnd(17);
    let a = '',
      b = '',
      s = '';
    for (let i = 6; i >= 1; i--)
      s += t(`fill="${shade}" stroke="${shade}" stroke-width="${n(size * ew * 2)}"`, (size * sx * i) / 6, (size * sy * i) / 6);
    s +=
      t(`data-word="${n(size * ew)}" fill="${edge}" stroke="${edge}" stroke-width="${n(size * ew * 2)}"`) +
      t(`fill="${shade}" stroke="${shade}" stroke-width="${n(size * 0.028)}"`);
    const st = size * 0.052;
    for (let q = L; q < L + w; q += st) {
      a += `M${n(q)} ${n(m + 1)}L${n(q + st * 0.5)} ${n(m - H * (0.12 + 0.2 * r()))}L${n(q + st * 0.9)} ${n(m + 1)}Z`;
      b += `M${n(q)} ${n(T)}L${n(q + st * 0.36)} ${n(T + H * (0.13 + 0.1 * r()))}L${n(q + st * 0.62)} ${n(T)}Z`;
    }
    s += `<clipPath id="${k}">${t('')}</clipPath><g clip-path="url(#${k})"><rect x="${n(L)}" y="${n(T - size * 0.3)}" width="${n(w)}" height="${n(m - T + size * 0.3 + 1)}" fill="${top}"/><rect x="${n(L)}" y="${n(m)}" width="${n(w)}" height="${n(H)}" fill="${bot}"/><path d="${a}" fill="${bot}"/><path d="${b}" fill="${hi}" opacity=".85"/></g>`;
    return s;
  }
  const defs = `<defs><filter id="hand" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="2" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>
    <linearGradient id="tin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef1f5"/><stop offset=".22" stop-color="#aab2bf"/><stop offset=".42" stop-color="#e3e7ec"/><stop offset=".63" stop-color="#8f98a8"/><stop offset=".82" stop-color="#d5dae1"/><stop offset="1" stop-color="#9aa3b1"/></linearGradient></defs>`;
  g.Rk = {
    C,
    esc,
    rnd,
    n,
    id,
    rot,
    at,
    fillp,
    line,
    dot,
    shape,
    sym,
    comb,
    taper,
    petal,
    leaf,
    lotus,
    rosette,
    rose,
    heart,
    bird,
    star,
    scallop,
    cord,
    paisley,
    medallion,
    studs,
    vine,
    rays,
    letters,
    defs,
  };
})(typeof window === 'undefined' ? globalThis : window);

/* ---------- tiger, tea, and the rickshaw itself ---------- */
(function (g) {
  const {
    C,
    rot,
    at,
    fillp,
    line,
    dot,
    shape,
    sym,
    comb,
    taper,
    petal,
    leaf,
    lotus,
    rosette,
    rose,
    heart,
    bird,
    star,
    cord,
    paisley,
    medallion,
    studs,
    scallop,
    letters,
    n,
    rnd,
  } = g.Rk;
  const both = (s) => s + `<g transform="scale(-1 1)">${s}</g>`;

  function tiger() {
    let s = '';
    const ear = shape(
        [-62, 30],
        [
          [-74, -30, -46, -78, 0, -78],
          [48, -78, 74, -30, 62, 30],
          [30, 50, -30, 50, -62, 30],
        ],
      ),
      inn = shape(
        [-34, 26],
        [
          [-42, -14, -26, -46, 0, -46],
          [26, -46, 42, -14, 34, 26],
          [14, 34, -14, 34, -34, 26],
        ],
      );
    const e =
      fillp(ear.d, C.ink) +
      comb(ear, { to: [0, 10], until: 0.7, step: 1.3, depth: 0.3, fill: C.orange, seed: 3 }) +
      fillp(inn.d, C.blush) +
      comb(inn, { to: [0, 30], until: 0.72, step: 1.4, depth: 0.55, fill: C.cream, seed: 5 });
    s += both(rot(e, 24, 158, -196));
    const head = sym(
      [0, -232],
      [
        [78, -238, 150, -216, 188, -150],
        [214, -104, 214, -62, 226, -20],
        [262, 40, 246, 108, 204, 150],
        [168, 206, 86, 246, 0, 248],
      ],
      34,
    );
    /* ruff */
    s += `<g transform="scale(1.09)">${fillp(head.d, C.orange)}${comb(head, { to: (m) => [m[0] * 1.6, m[1] * 1.5 + 40], from: 0.1, until: 0.9, step: 2.2, depth: 0.34, gap: -0.25, fill: C.orange, seed: 12 })}</g>`;
    s += `<clipPath id="ruff"><path d="M-400 -60L-150 -10L150 -10L400 -60V400H-400Z"/></clipPath><g clip-path="url(#ruff)"><g transform="scale(1.05)">${fillp(head.d, C.cream)}${comb(head, { to: (m) => [m[0] * 1.6, m[1] * 1.5 + 40], from: 0.14, until: 0.86, step: 2.2, depth: 0.24, gap: -0.25, fill: C.cream, seed: 13 })}</g></g>`;
    s += fillp(head.d, C.orange);
    s += comb(head, { to: [0, 0], from: 0, until: 1, step: 1.5, depth: 0.3, fill: '#c43f12', seed: 21 });
    /* gold down the brow and nose */
    const brow = sym(
      [0, -226],
      [
        [44, -200, 66, -120, 50, -40],
        [44, 10, 58, 40, 62, 70],
        [40, 92, 20, 96, 0, 96],
      ],
      24,
    );
    s +=
      fillp(brow.d, C.gold) +
      comb(brow, { to: (m) => [m[0] * 1.9, m[1] - 30], from: 0.04, until: 0.96, step: 1.6, depth: 0.5, gap: 0.1, fill: C.gold, seed: 23 }) +
      comb(brow, { to: [0, 0], from: 0.06, until: 0.94, step: 2, depth: 0.35, fill: C.lemon, seed: 24 });
    /* white patches over the eyes and on the cheeks */
    const patch = shape(
        [34, -92],
        [
          [60, -140, 122, -146, 160, -96],
          [150, -76, 60, -64, 34, -92],
        ],
      ),
      cheek = shape(
        [96, 60],
        [
          [140, 20, 196, 0, 224, -6],
          [250, 60, 232, 118, 190, 156],
          [160, 176, 110, 130, 96, 60],
        ],
      );
    s += both(
      fillp(patch.d, C.cream) +
        comb(patch, { to: (m) => [m[0] * 1.05, m[1] - 70], from: 0, until: 0.62, step: 1.7, depth: 0.4, gap: -0.1, fill: C.cream, seed: 7 }) +
        fillp(cheek.d, C.cream) +
        comb(cheek, { to: (m) => [m[0] - 70, m[1] - 4], from: 0.6, until: 1.16, step: 1.6, depth: 0.4, gap: -0.1, fill: C.cream, seed: 8 }),
    );
    /* stripes */
    const st = [
      [0, -222, 0, -128, 11, 0],
      [24, -214, 58, -150, 11, 8],
      [54, -206, 104, -160, 11, 10],
      [98, -190, 142, -138, 10, 8],
      [212, -96, 146, -84, 11, -8],
      [222, -54, 158, -56, 11, -6],
      [232, -8, 170, -22, 12, -8],
      [240, 46, 172, 26, 13, -8],
      [234, 96, 164, 66, 12, -8],
      [204, 144, 146, 100, 11, -8],
      [18, -120, 44, -150, 6, 6],
    ];
    s += both(fillp(st.map((a) => taper(...a.slice(0, 5), a[5])).join(''), C.ink));
    /* eyes */
    const eye = shape(
      [38, -46],
      [
        [56, -88, 112, -92, 136, -56],
        [114, -22, 62, -18, 38, -46],
      ],
      20,
    );
    s += both(
      `<g><path d="${eye.d}" fill="${C.ink}" stroke="${C.ink}" stroke-width="15" stroke-linejoin="round"/>` +
        fillp(eye.d, C.lemon) +
        comb(eye, { to: [88, -54], step: 1.7, depth: 0.42, fill: C.leaf, seed: 9 }) +
        line('M36 -44Q22 -30 20 -10', C.ink, 9) +
        '</g>',
    );
    s += [88, -84].map((x) => dot(x, -56, 20, C.ink) + dot(x + 7, -64, 7, C.cream) + dot(x - 7, -48, 3.2, C.cream)).join('');
    /* muzzle */
    const muz = sym(
        [0, 74],
        [
          [30, 58, 92, 58, 112, 104],
          [124, 146, 84, 172, 48, 170],
          [30, 170, 12, 164, 0, 150],
        ],
        24,
      ),
      chin = sym(
        [0, 150],
        [
          [40, 160, 70, 176, 62, 204],
          [48, 240, 20, 246, 0, 246],
        ],
        20,
      );
    s += fillp(chin.d, C.cream) + comb(chin, { to: [0, 150], from: 0.3, until: 0.7, step: 1.6, depth: 0.4, fill: '#e7b98a', seed: 6 });
    s +=
      `<path d="M-58 160Q0 232 58 160Q30 172 0 150Q-30 172 -58 160Z" fill="${C.deep}"/><path d="M-26 184Q0 170 26 184Q14 204 0 204Q-14 204 -26 184Z" fill="${C.pink}"/>` +
      both(`<path d="M34 167L42 192L52 163Z" fill="${C.cream}"/>`);
    s +=
      fillp(muz.d, C.cream) +
      comb(muz, { to: [0, 110], from: 0.14, until: 0.42, step: 1.6, depth: 0.3, fill: '#f0c08c', seed: 14 }) +
      comb(muz, { to: [0, 110], from: 0.58, until: 0.86, step: 1.6, depth: 0.3, fill: '#f0c08c', seed: 15 });
    const nose = sym(
      [0, 42],
      [
        [26, 38, 50, 42, 46, 62],
        [38, 84, 16, 92, 0, 96],
      ],
      16,
    );
    s +=
      fillp(nose.d, C.red) +
      comb(nose, { to: [0, 92], from: 0.02, until: 0.3, step: 1.8, depth: 0.4, fill: C.blush, seed: 4 }) +
      comb(nose, { to: [0, 92], from: 0.7, until: 0.98, step: 1.8, depth: 0.4, fill: C.blush, seed: 4 }) +
      line(nose.d, C.ink, 4) +
      both(taperP(16, 72, 34, 62, 5));
    s += line('M0 96L0 146M0 146Q24 176 62 164M0 146Q-24 176 -62 164', C.ink, 6);
    [
      [50, 104],
      [66, 118],
      [48, 126],
      [80, 108],
      [66, 138],
    ].forEach(([x, y]) => (s += dot(x, y, 3.4, C.ink) + dot(-x, y, 3.4, C.ink)));
    s += both(line('M88 106Q190 74 330 84M90 120Q200 112 338 142M86 134Q190 148 318 204', C.ink, 2.6));
    return s;
  }
  const taperP = (a, b, c, d, w) => fillp(taper(a, b, c, d, w), C.ink);

  function paw() {
    const p = sym(
      [0, -74],
      [
        [50, -78, 82, -46, 80, -4],
        [78, 40, 40, 56, 0, 56],
      ],
      24,
    );
    let s =
      fillp(p.d, C.orange) +
      comb(p, { to: [0, 0], step: 1.6, depth: 0.32, fill: '#c43f12', seed: 5 }) +
      comb(p, { to: [0, 10], from: 0.3, until: 0.7, step: 1.6, depth: 0.5, fill: C.cream, seed: 6 });
    s +=
      line('M-28 52Q-34 26 -26 8M28 52Q34 26 26 8M0 55Q-3 30 0 12', C.ink, 5) +
      fillp(taper(-76, -34, -20, -30, 9, 6) + taper(76, -34, 20, -30, 9, -6) + taper(-80, -4, -34, -4, 8, 5) + taper(80, -4, 34, -4, 8, -5), C.ink);
    return s + line(p.d, C.ink, 4);
  }

  /* the small ribbed glass that tea stalls use */
  function glass(k = 1) {
    let s = '';
    s += `<path d="M-62 -96L-46 92Q0 108 46 92L62 -96Z" fill="#e9f6fb" stroke="${C.ink}" stroke-width="5"/>`;
    const tea = shape(
      [-57, -56],
      [
        [-52, 0, -48, 50, -44, 80],
        [-14, 92, 14, 92, 44, 80],
        [48, 50, 52, 0, 57, -56],
        [20, -44, -20, -44, -57, -56],
      ],
      18,
    );
    s +=
      fillp(tea.d, '#c8702a') +
      comb(tea, { to: [0, 10], from: 0.5, until: 0.75, step: 1.5, depth: 0.5, fill: '#8d3f14', seed: 5 }) +
      comb(tea, { to: [0, 10], from: 0, until: 0.25, step: 1.5, depth: 0.5, fill: C.gold, seed: 6 });
    s += `<ellipse cx="0" cy="-56" rx="57" ry="13" fill="#f3c98b" stroke="#8d3f14" stroke-width="3"/><ellipse cx="0" cy="-96" rx="62" ry="13" fill="none" stroke="${C.ink}" stroke-width="5"/><ellipse cx="0" cy="-96" rx="62" ry="13" fill="none" stroke="${C.cream}" stroke-width="2"/>`;
    s +=
      [-30, -10, 12, 32].map((x) => line(`M${x} 6L${n(x * 0.84)} 86`, C.cream, 4, 'opacity=".8"')).join('') +
      line('M-46 -78L-37 34', '#ffffff', 7, 'opacity=".85"');
    return s;
  }
  const steam = (h, w) => {
    const d = `M0 0C${-w} ${-h * 0.2} ${-w} ${-h * 0.35} 0 ${-h * 0.5}C${w} ${-h * 0.65} ${w} ${-h * 0.8} ${w * 0.1} ${-h}`;
    return line(d, C.blue, 17) + line(d, C.cream, 11) + line(d, C.sky, 3);
  };

  /* rear view of a rickshaw, 700 wide; origin at the ground, centre */
  function hoodPath() {
    return sym(
      [0, -1010],
      [
        [190, -1010, 300, -880, 304, -690],
        [306, -640, 300, -600, 292, -560],
        [200, -548, 90, -544, 0, -544],
      ],
      30,
    );
  }
  function rickshaw(o = {}) {
    const sp = o.spin || 0,
      sw = o.sway || 0;
    let s = '';
    const wheel = (x, flip) => {
      let w = `<ellipse cx="0" cy="0" rx="40" ry="190" fill="#1b1a20"/><ellipse cx="0" cy="0" rx="29" ry="172" fill="#c9ced8"/><ellipse cx="0" cy="0" rx="24" ry="160" fill="${o.under || '#3d6b4f'}"/>`;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * 6.2832 + sp;
        w += `<path d="M0 0L${n(Math.cos(a) * 25)} ${n(Math.sin(a) * 165)}" stroke="#eef1f5" stroke-width="2.4"/>`;
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832 + sp;
        w += `<path d="M${n(Math.cos(a) * 33)} ${n(Math.sin(a) * 178)}L${n(Math.cos(a) * 39)} ${n(Math.sin(a) * 188)}" stroke="#6d6a75" stroke-width="5"/>`;
      }
      w += `<ellipse rx="10" ry="22" fill="${C.red}"/><ellipse rx="5" ry="11" fill="${C.lemon}"/>`;
      return `<g transform="translate(${x} -192) scale(${flip ? -1 : 1} 1)">${w}</g>`;
    };
    s += `<ellipse cx="0" cy="-2" rx="390" ry="22" fill="${C.ink}" opacity=".35"/>` + wheel(-318) + wheel(318, true);
    /* axle: painted bands */
    const bands = [C.red, C.cream, C.blue, C.cream, C.gold, C.cream, C.leaf, C.cream];
    let x = -286,
      i = 0;
    s += `<rect x="-290" y="-206" width="580" height="30" rx="8" fill="${C.dark}"/>`;
    while (x < 280) {
      const w = i % 2 ? 8 : 34;
      s += `<rect x="${x}" y="-203" width="${Math.min(w, 286 - x)}" height="24" fill="${bands[i % 8]}"/>`;
      x += w;
      i++;
    }
    s +=
      `<path d="M-250 -150H250L236 -122H-236Z" fill="${C.green}" stroke="${C.dark}" stroke-width="4"/>` +
      [-160, -80, 0, 80, 160]
        .map((x, i) => at(rot(leaf(40, 11, i % 2 ? {} : { base: C.red, lite: C.cream, dark: C.deep }), 90), x - 20, -136))
        .join('');
    /* struts */
    [-1, 1].forEach((q) => {
      s += `<g transform="translate(${q * 262} -470) scale(${q} 1)"><path d="M-20 0H24L18 300H-14Z" fill="${C.cream}" stroke="${C.dark}" stroke-width="4"/>${at(rot(petal(74, 20, C.red, C.blush, C.deep), 0), 2, 118)}${at(rot(leaf(50, 12), 36), 4, 128)}${at(rot(leaf(50, 12), -36), 0, 128)}${at(rosette(24, 8, C.blue, C.cream, C.ink), 2, 190)}${at(petal(60, 18, C.gold, C.cream, C.red), 2, 280)}</g>`;
    });
    /* mudguards */
    [-1, 1].forEach(
      (q) =>
        (s += `<path d="M${q * 276} -300C${q * 282} -400 ${q * 330} -432 ${q * 366} -390C${q * 384} -360 ${q * 380} -300 ${q * 378} -262L${q * 350} -262C${q * 352} -310 ${q * 346} -352 ${q * 326} -352C${q * 302} -350 ${q * 294} -320 ${q * 292} -290Z" fill="url(#tin)" stroke="#515867" stroke-width="3"/>`),
    );
    /* hood: black cloth, cord, applique */
    const hp = hoodPath();
    s +=
      `<g transform="rotate(${n(sw * 0.4)} 0 -544)">` +
      scallopEdge(hp, 44, 15, [C.gold, C.red, C.lemon, C.leaf]) +
      fillp(hp.d, C.night) +
      `<g transform="translate(0 -544) scale(.955) translate(0 544)">${cord(hp.d, 6)}</g><g transform="translate(0 -544) scale(.915) translate(0 544)">${cord(hp.d, 3.4)}</g>`;
    const face =
      at(paisley(41, C.red, C.cream), -25, 3) + at(paisley(41, C.red, C.cream), 25, 3, 1, true) + at(petal(48, 10, C.leaf, C.lemon, C.dark), 0, 40);
    const side =
      at(medallion(74, face, { band: C.pink }), 120, -846) +
      at(medallion(74, face, { band: C.teal, rim: C.lemon }), 172, -676) +
      at(medallion(40, rosette(26, 7, C.blue, C.cream, C.ink), { rim: C.blush, band: C.red }), 62, -738) +
      at(medallion(36, rosette(23, 7, C.gold, C.cream, C.red), { band: C.blue }), 232, -770) +
      at(medallion(34, rosette(22, 7, C.pink, C.cream, C.deep), { band: C.teal }), 66, -616) +
      at(star(30, C.leaf, C.lemon), 148, -756) +
      at(star(24, C.leaf, C.lemon), 74, -676) +
      at(star(22, C.leaf, C.lemon), 244, -616) +
      at(rot(petal(52, 15, C.pink, C.cream, C.deep), 60), 72, -900) +
      at(rot(leaf(44, 11), -30), 214, -836) +
      at(rot(leaf(44, 11), 120), 100, -592) +
      at(rot(petal(46, 14, C.pink, C.cream, C.deep), 100), 110, -582);
    s += both(side);
    s += [-1, 1].map((q) => cord(`M${q * 6} -968Q${q * 14} -760 ${q * 30} -552`, 5)).join('');
    [-930, -780].forEach((y, k) => {
      const h = heart(46);
      s += at(
        scallopEdge(h, 26, 6, [C.cream]) +
          fillp(h.d, C.gold) +
          comb(h, { to: [0, 0], step: 1.8, depth: 0.35, fill: C.cream, seed: 5 }) +
          at(rose(19), -16, -12) +
          at(rose(19, { base: C.blue, tip: C.cream, deep: C.ink }), 17, -12) +
          at(petal(26, 9, C.pink, C.cream, C.deep), 0, 34),
        0,
        y,
      );
    });
    s += '</g>';
    /* tassels under the hood edge */
    for (let k = 0; k < 19; k++) {
      const tx = -288 + k * 32;
      s += `<g transform="translate(${tx} -548) rotate(${n(sw * 3 + Math.sin(k * 1.7) * 2)})"><path d="M-8 0H8L11 34L5 28L0 36L-5 28L-11 34Z" fill="${[C.red, C.lemon, C.pink, C.leaf][k % 4]}"/><circle r="6" fill="${C.gold}"/></g>`;
    }
    /* tin band */
    s +=
      `<rect x="-290" y="-528" width="580" height="72" fill="url(#tin)" stroke="#515867" stroke-width="3"/>` +
      studs(-278, 278, -518, 18, 4) +
      studs(-278, 278, -466, 18, 4);
    [-1, 1].forEach(
      (q) =>
        (s += `<g transform="translate(${q * 166} -492) scale(${q} 1)"><path d="M-96 0L-60 -20H92V20H-60Z" fill="${C.red}" stroke="${C.cream}" stroke-width="3"/>${at(rosette(17, 8, C.gold, C.cream, C.red), 66, 0)}${rot(leaf(48, 10), -90, 44, 0)}${rot(petal(40, 11, C.cream, C.blush, C.red), -90, -10, 0)}</g>`),
    );
    s += at(
      medallion(
        33,
        letters(o.num || '৭', { y: 13, size: 38, font: 'RkAtma', top: C.cream, bot: C.lemon, edge: C.red, ew: 0.05, sx: 0.02, sy: 0.03 }),
        { ground: C.red, band: C.gold },
      ),
      0,
      -492,
    );
    /* name board */
    s +=
      `<path d="M-310 -456H310L296 -372H-296Z" fill="${C.red}" stroke="${C.cream}" stroke-width="4"/>` +
      comb(
        {
          pts: [
            [-296, -374],
            [296, -374],
          ].flatMap((p, k, a) => (k ? [] : Array.from({ length: 60 }, (_, j) => [-292 + (j * 584) / 59, -374]))),
        },
        { to: (m) => [m[0], m[1] - 60], from: 0, until: 0.99, step: 1, depth: 0.45, fill: C.lemon, seed: 4 },
      );
    if (o.board) s += letters(o.board, { y: -396, size: 58, font: 'RkAtma', top: C.leaf, bot: C.lemon, ew: 0.08 });
    [-1, 1].forEach(
      (q) => (s += at(rose(28, { base: C.pink, tip: C.cream, deep: C.deep }), q * 262, -414) + rot(leaf(36, 10), q * -78, q * 232, -412)),
    );
    /* back plate */
    s += `<g transform="translate(0 -290)">${o.plate || ''}</g>`;
    return s;
  }
  function scallopEdge(sh, k, r, cols) {
    let s = '';
    const N = sh.pts.length;
    let L = [0];
    for (let i = 1; i <= N; i++) {
      const a = sh.pts[i - 1],
        b = sh.pts[i % N];
      L.push(L[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]));
    }
    let j = 0;
    for (let i = 0; i < k; i++) {
      const t = (L[N] * i) / k;
      while (L[j + 1] < t) j++;
      const p = sh.pts[j % N];
      s += dot(p[0], p[1], r, cols[i % cols.length]);
    }
    return s;
  }

  /* plate: 460 x 150, green tin with two birds and a heart; layers are separate so they can be painted in turn */
  function plate(o = {}) {
    const W = 470,
      H = 158,
      cl = Rk.id('pl');
    const y0 = -H / 2;
    const base = `<path d="M${-W / 2} ${y0}H${W / 2}L${W / 2 - 8} ${H / 2}H${-W / 2 + 8}Z"`;
    const h = heart(58);
    const birdS = at(bird(o.bird || 'peacock'), -236, -64, 0.53);
    return {
      tin: base + ` fill="url(#tin)" stroke="#515867" stroke-width="3"/>`,
      ground: `<clipPath id="${cl}">${base}/></clipPath><g clip-path="url(#${cl})">${base} fill="${C.green}"/>${comb({ pts: Array.from({ length: 70 }, (_, j) => [-W / 2 + (j * W) / 69, H / 2]) }, { to: (m) => [m[0] + 6, m[1] - 60], until: 0.99, step: 1, depth: 0.8, fill: C.lemon, seed: 9 })}</g>`,
      birds: `<g clip-path="url(#${cl})">${both(birdS)}</g>`,
      heart: fillp(h.d, C.red, `stroke="${C.lemon}" stroke-width="7"`) + comb(h, { to: [0, 0], step: 1.5, depth: 0.28, fill: C.lemon, seed: 3 }),
      text: letters(o.text || 'ঢাকা', {
        y: 16,
        size: 62,
        font: 'RkAtma',
        top: C.cream,
        bot: C.lemon,
        edge: C.ink,
        ew: 0.05,
        shade: C.deep,
        sx: 0.04,
        sy: 0.05,
        hi: '#ffffff',
      }),
      clip: cl,
    };
  }
  /* sitting cat from the front; 320 wide, ears at y = -174, paws at y = 330. collar: false leaves off the marigolds */
  function cat(o = {}) {
    const G = o.base || '#f2952c',
      GL = o.lite || '#ffd37a',
      GD = o.dark || '#c2570f';
    let s = '';
    const tail = shape(
      [96, 250],
      [
        [190, 250, 214, 150, 172, 92],
        [150, 62, 186, 40, 202, 74],
        [262, 170, 224, 300, 96, 300],
      ],
      26,
    );
    s +=
      fillp(tail.d, G) +
      comb(tail, { to: (m) => [m[0] - 50, m[1] + 10], from: 0.42, until: 0.92, step: 1.6, depth: 0.5, fill: GD, seed: 3 }) +
      line(tail.d, C.ink, 5);
    const body = sym(
      [0, 20],
      [
        [96, 20, 126, 120, 134, 220],
        [140, 300, 90, 318, 0, 318],
      ],
      30,
    );
    s +=
      fillp(body.d, G) +
      comb(body, { to: [0, 210], from: 0.04, until: 0.44, step: 1.4, depth: 0.34, fill: GD, seed: 4 }) +
      comb(body, { to: [0, 210], from: 0.56, until: 0.96, step: 1.4, depth: 0.34, fill: GL, seed: 5 }) +
      line(body.d, C.ink, 5);
    const bib = sym(
      [0, 70],
      [
        [62, 74, 70, 170, 44, 236],
        [26, 262, 10, 268, 0, 270],
      ],
      24,
    );
    s += fillp(bib.d, C.cream) + comb(bib, { to: [0, 110], from: 0.2, until: 0.8, step: 1.7, depth: 0.4, fill: GL, seed: 6 });
    s += both(
      fillp(
        sym(
          [0, -34],
          [
            [26, -34, 34, -12, 32, 8],
            [28, 26, 12, 28, 0, 28],
          ],
        ).d,
        C.cream,
        `transform="translate(48 300)" stroke="${C.ink}" stroke-width="5"`,
      ) + line('M40 306v16M56 306v16', C.ink, 4),
    );
    const ear = shape(
        [-44, 34],
        [
          [-46, -10, -34, -60, -20, -78],
          [10, -60, 40, -20, 48, 20],
          [10, 44, -20, 44, -44, 34],
        ],
        16,
      ),
      inn = shape(
        [-26, 22],
        [
          [-28, -6, -20, -36, -13, -50],
          [6, -34, 22, -10, 28, 10],
          [4, 26, -14, 26, -26, 22],
        ],
        14,
      );
    s += both(
      at(
        fillp(ear.d, G) +
          comb(ear, { to: [0, 20], until: 0.66, step: 1.5, depth: 0.4, fill: GD, seed: 3 }) +
          line(ear.d, C.ink, 5) +
          fillp(inn.d, C.blush) +
          comb(inn, { to: [0, 20], until: 0.66, step: 1.6, depth: 0.5, fill: C.pink, seed: 4 }),
        78,
        -96,
      ),
    );
    const head = sym(
      [0, -112],
      [
        [74, -114, 126, -70, 130, -8],
        [138, 60, 84, 92, 0, 92],
      ],
      32,
    );
    s +=
      fillp(head.d, G) +
      comb(head, { to: [0, 0], from: 0.02, until: 0.46, step: 1.4, depth: 0.3, fill: GD, seed: 7 }) +
      comb(head, { to: [0, 0], from: 0.54, until: 0.98, step: 1.4, depth: 0.3, fill: GL, seed: 8 }) +
      line(head.d, C.ink, 5);
    s +=
      fillp(taper(0, -110, 0, -56, 9), C.ink) +
      both(
        fillp(
          [
            [22, -108, 16, -62, 8, 0],
            [44, -100, 34, -66, 7, 0],
            [126, 0, 88, 4, 7, 0],
            [126, 24, 90, 20, 7, 0],
          ]
            .map((a) => taper(...a))
            .join(''),
          C.ink,
        ),
      );
    /* half-shut eyes: smug */
    s += both(
      `<path d="M24 -14Q52 -30 86 -18Q80 16 54 16Q30 14 24 -14Z" fill="${C.lemon}"/>` +
        `<path d="M50 -22Q58 -4 52 15Q42 0 50 -22Z" fill="${C.ink}"/>` +
        line('M22 -13Q52 -32 90 -20', C.ink, 8) +
        line('M26 -8Q32 16 54 16Q78 16 86 -16', C.ink, 3),
    );
    const muz = sym(
      [0, 22],
      [
        [26, 12, 62, 18, 62, 46],
        [60, 70, 24, 74, 0, 60],
      ],
      20,
    );
    s +=
      fillp(muz.d, C.cream) +
      comb(muz, { to: [0, 44], from: 0.14, until: 0.4, step: 1.8, depth: 0.3, fill: GL, seed: 5 }) +
      comb(muz, { to: [0, 44], from: 0.6, until: 0.86, step: 1.8, depth: 0.3, fill: GL, seed: 5 });
    s +=
      `<path d="M-15 22Q0 14 15 22Q10 36 0 40Q-10 36 -15 22Z" fill="${C.red}" stroke="${C.ink}" stroke-width="3"/>` +
      line('M0 40V50M0 50Q14 64 34 52M0 50Q-14 64 -34 52', C.ink, 4.5) +
      both(line('M52 40Q110 26 158 30M54 50Q112 48 162 58', C.ink, 2.6) + dot(30, 42, 2.4, C.ink) + dot(40, 48, 2.4, C.ink));
    /* collar of marigolds */
    if (o.collar !== false)
      for (let i = -4; i <= 4; i++) s += at(rosette(17, 8, i % 2 ? C.lemon : C.orange, C.cream, C.red), i * 24, 92 + 16 * (1 - (i * i) / 16) + 6);
    return s;
  }

  /* hilsa, side on, facing right; 330 long, middle at the origin. bend curls it, for leaping and flopping */
  function fish(o = {}) {
    const b = (o.bend || 0) * 60,
      S = o.base || '#dfe7f2',
      D = o.dark || '#5b7fb5',
      F = o.fin || C.red;
    const body = shape(
      [165, b * 0.6],
      [
        [120, -52 - b * 0.2, 20, -84 - b, -118, -20 + b * 0.5],
        [-128, -8 + b * 0.5, -128, 8 + b * 0.5, -118, 18 + b * 0.5],
        [10, 74 - b, 120, 48 - b * 0.2, 165, b * 0.6],
      ],
      34,
    );
    const tail = shape(
      [-108, b * 0.5],
      [
        [-150, -20 + b * 0.6, -180, -70 + b, -206, -76 + b],
        [-186, -30 + b, -186, 30 + b, -206, 76 + b],
        [-180, 70 + b, -150, 20 + b * 0.6, -108, b * 0.5],
      ],
      20,
    );
    const fin = (x, y, l, a) => rot(petal(l, l * 0.3, F, C.lemon, C.deep), a, x, y);
    let s = fin(-10, -48 - b * 0.7, 58, -28) + fin(-42, -42 - b * 0.4, 44, -40) + fin(20, 46 - b * 0.7, 50, 214) + fin(-60, 36 - b * 0.2, 38, 222);
    s += fillp(tail.d, F) + comb(tail, { to: [-108, b * 0.5], step: 1.6, depth: 0.6, fill: C.lemon, seed: 3 }) + line(tail.d, C.ink, 4);
    s +=
      fillp(body.d, S) +
      comb(body, { to: (m) => [m[0] - 20, m[1] + 60], from: 0.03, until: 0.36, step: 1.3, depth: 0.55, fill: D, seed: 4 }) +
      comb(body, { to: (m) => [m[0] - 10, m[1] - 50], from: 0.62, until: 0.97, step: 1.5, depth: 0.42, fill: '#ffffff', seed: 5 });
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 9 - r; i++) {
        const x = 62 - i * 20 - r * 8,
          y = -14 + r * 17 - b * (0.62 - Math.abs(x) / 260);
        s += line(`M${n(x)} ${n(y - 8)}q-11 8 0 16`, D, 2.6);
      }
    s += line(body.d, C.ink, 4.5) + line(`M96 ${n(-38 - b * 0.2)}Q74 ${n(b * 0.1)} 94 ${n(40 - b * 0.2)}`, C.ink, 4) + fin(84, 12 - b * 0.2, 44, 250);
    return (
      s +
      dot(126, -10 + b * 0.2, 13, C.ink) +
      dot(126, -10 + b * 0.2, 10, C.lemon) +
      dot(128, -10 + b * 0.2, 5.5, C.ink) +
      dot(130, -13 + b * 0.2, 2, '#fff') +
      line(`M163 ${n(6 + b * 0.55)}q-14 8 -24 4`, C.ink, 3.6)
    );
  }
  /* country boat from the side, 900 long. The rim is at y = 0 in the middle, the keel at y = 150. Draw passengers first, then the boat */
  function boat(o = {}) {
    const hull = sym(
        [0, 0],
        [
          [160, 0, 330, -26, 452, -132],
          [440, 10, 330, 150, 0, 150],
        ],
        60,
      ),
      A = o.base || C.red;
    let s =
      fillp(hull.d, A) +
      comb(hull, { to: (m) => [m[0] * 0.8, m[1] - 90], from: 0.31, until: 0.69, step: 1.3, depth: 0.55, fill: o.dark || C.deep, seed: 4 });
    s +=
      line(hull.d, C.ink, 5) +
      line('M-430 -112C-320 -14 -160 14 0 14S320 -14 430 -112', o.trim || C.gold, 16) +
      line('M-404 -66C-310 14 -160 40 0 40S310 14 404 -66', C.cream, 5);
    for (let i = -5; i <= 5; i++)
      s += at(i % 2 ? rosette(20, 8, C.gold, C.cream, C.deep) : rosette(24, 8, C.cream, '#ffffff', C.blue), i * 58, 78 - i * i * 2.1);
    return s + both(at(dot(0, 0, 25, C.ink) + dot(0, 0, 21, C.cream) + dot(3, 0, 11, C.blue) + dot(4, 0, 6, C.ink), 366, -28));
  }
  Object.assign(g.Rk, { both, tiger, cat, fish, boat, paw, glass, steam, rickshaw, plate, scallopEdge, hoodPath });
})(typeof window === 'undefined' ? globalThis : window);

/* ---------- people ---------- */
(function (g) {
  const { C, rot, at, fillp, line, dot, shape, sym, comb, taper, petal, leaf, rosette, rose, cord, both, n } = g.Rk;
  /* skin tones: any of these, or pass your own { base, lite, dark, lip, lipLite } */
  const SKIN = {
    wheat: { base: '#e6a96c', lite: '#fbd3a0', dark: '#b56d38', lip: '#c62f3c', lipLite: '#ff9aa6' },
    honey: { base: '#dd9156', lite: '#f7c48a', dark: '#a9582b', lip: '#d01f2b', lipLite: '#ff8d9c' },
    brown: { base: '#c67a42', lite: '#ecae70', dark: '#8a431f', lip: '#a8443a', lipLite: '#d98070' },
    deep: { base: '#8a4f2c', lite: '#bd7c4b', dark: '#572a13', lip: '#8f2f31', lipLite: '#c9656a' },
  };
  const skin = (o, d) => (o && typeof o.skin === 'object' ? o.skin : SKIN[(o && o.skin) || d]);

  /* one eye; side is -1 (viewer's left) or 1. open 0..1, happy lifts the lower lid */
  function eye(x, y, side, o, id) {
    const w = 29,
      op = o.open,
      h = o.happy || 0,
      out = [x + side * w, y - 6],
      inn = [x - side * (w - 2), y + 4];
    if (op < 0.14) {
      const c = h > 0.4 ? -20 : 17;
      return (
        line(`M${inn[0]} ${inn[1]}Q${x} ${y + c} ${out[0]} ${out[1]}`, C.ink, 6) +
        (o.lash
          ? line(
              `M${out[0]} ${out[1]}l${side * 10} ${h > 0.4 ? 5 : 6}M${out[0] - side * 9} ${out[1] + (h > 0.4 ? -5 : 7)}l${side * 8} ${h > 0.4 ? -5 : 9}`,
              C.ink,
              3.4,
            )
          : '')
      );
    }
    const up = `Q${n(x + side * 3)} ${n(y - 37 * op)} ${out[0]} ${out[1]}`,
      lo = `Q${n(x)} ${n(y + 25 * op - h * 15)} ${inn[0]} ${inn[1]}`,
      d = `M${inn[0]} ${inn[1]}${up}${lo}Z`,
      ix = x + o.look[0] * 10,
      iy = y - 4 + o.look[1] * 7;
    return (
      `<clipPath id="${id}"><path d="${d}"/></clipPath>` +
      fillp(d, '#fffaf0') +
      `<g clip-path="url(#${id})">` +
      dot(ix, iy, 15, C.ink) +
      dot(ix, iy, 12, '#6b3214') +
      dot(ix, iy, 7, C.ink) +
      dot(ix + 5, iy - 6, 4.6, '#fff') +
      dot(ix - 5, iy + 5, 2.2, '#fff') +
      (o.spark ? at(petal(8, 2.4, '#fff', '#fff', '#fff', { line: false }), ix + 5, iy - 2) : '') +
      '</g>' +
      line(`M${inn[0]} ${inn[1]}${up}l${side * 9} -5`, C.ink, 6.5) +
      line(`M${out[0]} ${out[1]}${lo}`, C.ink, 2.6) +
      (o.lash
        ? line(`M${out[0] - side * 8} ${n(out[1] - 8 * op)}l${side * 8} -9M${out[0] - side * 18} ${n(out[1] - 13 * op)}l${side * 5} -10`, C.ink, 3)
        : '')
    );
  }
  function mouth(x, y, o, k, wide = 1) {
    const s = o.smile,
      op = o.mouth || 0,
      w = (25 + 11 * Math.max(0, s) - 9 * (o.oh || 0)) * wide,
      cy = y - s * 9,
      m = y + s * 5,
      q = (v) => n(2 * v - cy),
      L = n(x - w),
      R = n(x + w);
    cyn = n(cy);
    let r = fillp(`M${L} ${cyn}Q${n(x)} ${q(m + 11 + op * 25)} ${R} ${cyn}Q${n(x)} ${q(m)} ${L} ${cyn}Z`, k.lip);
    if (op > 0.04)
      r +=
        fillp(
          `M${n(x - w * 0.9)} ${cyn}Q${n(x)} ${q(m + 2 + op * 21)} ${n(x + w * 0.9)} ${cyn}Q${n(x)} ${q(m)} ${n(x - w * 0.9)} ${cyn}Z`,
          '#5b0d1c',
        ) +
        (s > 0.1
          ? fillp(
              `M${n(x - w * 0.84)} ${n(cy + 1)}Q${n(x)} ${q(m + 1 + op * 11)} ${n(x + w * 0.84)} ${n(cy + 1)}Q${n(x)} ${q(m)} ${n(x - w * 0.84)} ${n(cy + 1)}Z`,
              '#fffaf0',
            )
          : '');
    r +=
      fillp(
        `M${L} ${cyn}Q${n(x - w * 0.42)} ${n(m - 14)} ${n(x)} ${n(m - 8)}Q${n(x + w * 0.42)} ${n(m - 14)} ${R} ${cyn}Q${n(x)} ${q(m + 1)} ${L} ${cyn}Z`,
        k.lip,
      ) + line(`M${n(x - w * 0.4)} ${n(m + 6 + op * 24)}Q${n(x)} ${n(m + 10 + op * 24)} ${n(x + w * 0.3)} ${n(m + 6 + op * 24)}`, k.lipLite, 2.6);
    return r + line(`M${L} ${cyn}l${n(-3 - 2 * s)} ${n(-3 * s)}M${R} ${cyn}l${n(3 + 2 * s)} ${n(-3 * s)}`, k.dark, 3);
  }
  let cyn = 0;
  const brow = (x, y, side, o, w) => {
    const a = [x - side * 23, y - o.raise * 10 - o.worry * 9],
      b = [x + side * 35, y + 4 - o.raise * 8 + o.worry * 6],
      m = [x + side * 8, y - 13 - o.raise * 13 - o.worry * 2];
    return fillp(
      `M${n(a[0])} ${n(a[1])}Q${n(m[0])} ${n(m[1] - w * 0.4)} ${n(b[0])} ${n(b[1])}Q${n(m[0])} ${n(m[1] + w)} ${n(a[0])} ${n(a[1] + w * 0.9)}Z`,
      o.old ? '#8b8fa3' : C.ink,
    );
  };
  function features(o, k, girl, id) {
    o = { ...REST, ...o };
    if (typeof k !== 'object') k = skin({ skin: k }, girl ? 'honey' : 'brown');
    const tx = o.turn * 13;
    let s = '';
    const nose = `M${n(tx + o.turn * 4 + (girl ? 5 : 6))} -6Q${n(tx + o.turn * 10 + 3)} 18 ${n(tx + o.turn * 8 + 11)} 32`;
    if (o.blush)
      for (const q of [-1, 1]) {
        const c = sym(
          [0, -21],
          [
            [14, -21, 25, -11, 25, 0],
            [25, 11, 14, 21, 0, 21],
          ],
          12,
        );
        s += `<g opacity="${n(o.blush * 10) / 10}" clip-path="url(#fc${girl ? 'g' : 'b'})">${at(comb(c, { to: [0, 0], step: 1.6, depth: 1, fill: '#f0476f', seed: 5 }), q * 52 + tx * 0.8, 38)}</g>`;
      }
    s += [-1, 1]
      .map((q) => eye(q * 40 + tx, 0, q, { ...o, lash: girl }, id + (q > 0 ? 'r' : 'l')) + brow(q * 41 + tx, -34, q, o, girl ? 7 : 12))
      .join('');
    s +=
      line(nose, k.dark, 3.4) +
      line(`M${n(tx + o.turn * 8 - 11)} 33Q${n(tx + o.turn * 8)} 42 ${n(tx + o.turn * 8 + 12)} 33`, k.dark, 4) +
      line(`M${n(tx + o.turn * 7 - 1)} 0L${n(tx + o.turn * 8 - 1)} 23`, k.lite, 5);
    if (o.old)
      s += `<g transform="translate(${n(tx)} 0)">${both(line('M74 10l12 6M72 17l10 10M26 26Q42 32 47 50M22 22Q42 30 58 20M14 -76Q30 -82 48 -76M10 -90Q28 -97 46 -91', k.dark, 2.8))}</g>`;
    if (girl && o.bindi !== false) s += dot(tx, -52, 8, C.red);
    if (girl) s += dot(tx + o.turn * 8 + 13, 28, 3.4, C.lemon);
    else if (o.moustache !== false)
      s += `<g transform="translate(${n(tx + o.turn * 3)} 0)">${both(fillp('M0 47Q18 40 40 55Q20 60 0 56Z', o.old || o.hair ? hairOf(o)[0] : C.ink))}</g>`;
    if (o.glasses)
      s +=
        [-1, 1]
          .map((q) => `<circle cx="${n(q * 41 + tx)}" cy="0" r="35" fill="#fff" fill-opacity=".14" stroke="${C.ink}" stroke-width="5"/>`)
          .join('') + line(`M${n(tx - 7)} -4Q${n(tx)} -10 ${n(tx + 7)} -4`, C.ink, 5);
    return s + mouth(tx + o.turn * 2, girl ? 68 : 73, o, k, girl ? 1 : 1.12);
  }

  const faceShape = (girl) =>
    girl
      ? sym(
          [0, -112],
          [
            [60, -112, 95, -64, 92, -6],
            [90, 52, 46, 112, 0, 118],
          ],
          26,
        )
      : sym(
          [0, -112],
          [
            [66, -112, 101, -62, 98, -4],
            [97, 62, 58, 122, 0, 124],
          ],
          26,
        );
  function faceBase(girl, o = {}) {
    const k = skin(o, girl ? 'honey' : 'brown'),
      f = faceShape(girl);
    return (
      `<clipPath id="fc${girl ? 'g' : 'b'}"><path d="${f.d}"/></clipPath>` +
      fillp(f.d, k.base) +
      comb(f, { to: [0, 20], from: 0.1, until: 0.48, step: 1.4, depth: 0.24, fill: girl ? k.lite : k.dark, seed: 4 }) +
      comb(f, { to: [0, 20], from: 0.52, until: 0.9, step: 1.4, depth: 0.24, fill: girl ? k.dark : k.lite, seed: 6 }) +
      line(f.d, C.ink, 3.6)
    );
  }

  /* girl: loose black hair, sari, jasmine, jhumka earrings */
  /* hair: a base colour, or [base, stroke colour] */
  const hairOf = (o, lite) => (Array.isArray(o.hair) ? o.hair : [o.hair || (o.old ? '#c9ccd8' : '#17112a'), o.old && !o.hair ? '#ffffff' : lite]);
  function girlBack(o = {}) {
    const [ink, lite] = hairOf(o, '#3e4fa8');
    if (o.hairStyle === 'bun') {
      const c = sym(
          [0, -152],
          [
            [90, -152, 134, -92, 124, -6],
            [122, 44, 104, 66, 84, 70],
            [40, 74, 20, 74, 0, 74],
          ],
          26,
        ),
        b = sym(
          [0, -58],
          [
            [44, -58, 62, -30, 62, 0],
            [62, 34, 40, 52, 0, 52],
          ],
          22,
        );
      return (
        at(fillp(b.d, ink) + comb(b, { to: [0, 20], step: 1.5, depth: 0.5, fill: lite, seed: 4 }) + line(b.d, C.ink, 3), 0, -168) +
        fillp(c.d, ink) +
        line(c.d, C.ink, 3) +
        comb(c, { to: (m) => [m[0] * 0.6, m[1] + 60], from: 0.04, until: 0.4, step: 1.5, depth: 0.4, fill: lite, seed: 4 }) +
        comb(c, { to: (m) => [m[0] * 0.6, m[1] + 60], from: 0.6, until: 0.96, step: 1.5, depth: 0.4, fill: lite, seed: 5 })
      );
    }
    const h = sym(
      [0, -152],
      [
        [92, -152, 140, -88, 134, 4],
        [128, 120, 176, 214, 158, 372],
        [104, 396, 40, 392, 0, 392],
      ],
      30,
    );
    return (
      fillp(h.d, ink) +
      comb(h, { to: (m) => [m[0] * 0.72, m[1] + 120], from: 0.06, until: 0.3, step: 1.5, depth: 0.5, fill: lite, seed: 4 }) +
      comb(h, { to: (m) => [m[0] * 0.72, m[1] + 120], from: 0.7, until: 0.94, step: 1.5, depth: 0.5, fill: lite, seed: 5 })
    );
  }
  function girlHairFront(o = {}) {
    const [ink, lite] = hairOf(o, '#4a5dc0');
    const h = shape(
      [2, -122],
      [
        [-54, -136, -114, -92, -108, 18],
        [-106, 48, -98, 58, -90, 44],
        [-88, -8, -72, -62, 2, -96],
      ],
      24,
    );
    const hm = shape(
      [-2, -122],
      [
        [54, -136, 114, -92, 108, 18],
        [106, 48, 98, 58, 90, 44],
        [88, -8, 72, -62, -2, -96],
      ],
      24,
    );
    return (
      [h, hm]
        .map(
          (q, i) =>
            fillp(q.d, ink) +
            comb(q, { to: (m) => [m[0] * 0.55, m[1] - 26], from: 0.06, until: 0.34, step: 1.7, depth: 0.5, fill: lite, seed: 6 + i }),
        )
        .join('') +
      (o.flowers === false
        ? []
        : [
            [106, -62, 24],
            [122, -26, 20],
            [84, -98, 20],
          ]
      )
        .map(([x, y, r], i) => at(rosette(r, 7, C.cream, '#ffffff', C.gold), x, y))
        .join('')
    );
  }
  const jhumka = (a) =>
    `<g transform="rotate(${n(a)})">` +
    dot(0, 0, 6, C.gold) +
    line('M0 4V14', C.gold, 3) +
    `<path d="M-14 32Q-13 13 0 13Q13 13 14 32Z" fill="${C.gold}" stroke="#7a4305" stroke-width="2"/>` +
    line('M-12 27H12', C.red, 3) +
    [-9, 0, 9].map((x) => dot(x, 37, 3.6, C.lemon)).join('') +
    '</g>';
  function girlBody(o = {}) {
    const k = skin(o, 'honey'),
      q = { blouse: C.green, blouseLite: C.mint, sari: C.red, sariLite: C.pink, trim: C.gold, ...o };
    let s = '';
    const neck = shape(
      [-36, 82],
      [
        [-34, 130, -40, 158, -70, 176],
        [-20, 226, 20, 226, 70, 176],
        [40, 158, 34, 130, 36, 82],
        [12, 96, -12, 96, -36, 82],
      ],
      16,
    );
    const b = sym(
      [0, 188],
      [
        [34, 190, 58, 168, 80, 172],
        [140, 186, 172, 222, 180, 330],
        [186, 480, 196, 640, 200, 820],
        [120, 824, 60, 824, 0, 824],
      ],
      26,
    );
    s +=
      fillp(b.d, q.blouse) +
      comb(b, { to: (m) => [m[0] * 0.5, m[1] + 40], from: 0.1, until: 0.3, step: 1.6, depth: 0.5, fill: q.blouseLite, seed: 6 }) +
      line(b.d, C.ink, 4) +
      fillp(neck.d, k.base) +
      comb(neck, { to: [0, 150], from: 0.76, until: 1, step: 1.5, depth: 0.55, fill: k.dark, seed: 4 }) +
      line('M-70 176Q0 236 70 176', C.gold, 5);
    const sa = shape(
      [50, 170],
      [
        [100, 168, 158, 190, 181, 330],
        [188, 480, 198, 640, 202, 824],
        [70, 828, -80, 828, -200, 824],
        [-196, 640, -190, 520, -176, 430],
        [-90, 400, 14, 320, 50, 170],
      ],
      26,
    );
    s +=
      fillp(sa.d, q.sari) +
      comb(sa, { to: (m) => [m[0] - 60, m[1] + 70], from: 0.02, until: 0.38, step: 1.4, depth: 0.7, fill: q.sariLite, seed: 7 }) +
      line(sa.d, C.ink, 4);
    [
      [104, 262],
      [58, 356],
      [132, 392],
      [-26, 436],
      [62, 478],
      [-104, 508],
      [146, 524],
      [-20, 560],
    ].forEach(([x, y]) => (s += at(rosette(17, 6, C.gold, C.lemon, C.deep), x, y)));
    s += cord('M-178 440C-88 408 12 330 52 176', 11) + line('M-176 458C-80 424 32 344 72 178', C.lemon, 3);
    s +=
      line('M-52 180Q0 262 52 180', C.gold, 6) +
      [-3, -2, -1, 0, 1, 2, 3]
        .map((i) =>
          dot(i * 14, 221 - Math.abs(i) * Math.abs(i) * 3.2 + 6, i ? 5.6 : 9, i % 2 ? C.red : C.lemon, `stroke="#7a4305" stroke-width="1.6"`),
        )
        .join('');
    return s;
  }

  /* boy: kurta, quiff, moustache */
  function boyBody(o = {}) {
    const k = skin(o, 'brown'),
      q = { kurta: C.blue, kurtaLite: C.sky, kurtaDark: '#0f2f7d', trim: C.gold, ...o };
    let s = '';
    const neck = shape(
      [-42, 84],
      [
        [-42, 130, -46, 150, -76, 166],
        [-26, 214, 26, 214, 76, 166],
        [46, 150, 42, 130, 42, 84],
        [14, 100, -14, 100, -42, 84],
      ],
      16,
    );
    const b = sym(
      [0, 196],
      [
        [30, 190, 52, 158, 78, 158],
        [150, 172, 196, 204, 206, 320],
        [212, 480, 214, 640, 218, 860],
        [120, 864, 60, 864, 0, 864],
      ],
      26,
    );
    s +=
      fillp(b.d, q.kurta) +
      comb(b, { to: (m) => [m[0] * 0.4, m[1] + 50], from: 0.1, until: 0.32, step: 1.5, depth: 0.42, fill: q.kurtaLite, seed: 6 }) +
      comb(b, { to: (m) => [m[0] * 0.4, m[1] + 50], from: 0.68, until: 0.9, step: 1.5, depth: 0.42, fill: q.kurtaDark, seed: 8 }) +
      line(b.d, C.ink, 4);
    s += fillp(neck.d, k.base) + comb(neck, { to: [0, 150], from: 0.76, until: 1, step: 1.5, depth: 0.55, fill: k.dark, seed: 4 });
    s +=
      fillp('M-84 158L-52 146Q-30 196 0 206Q30 196 52 146L84 158Q54 226 0 232Q-54 226 -84 158Z', q.trim, `stroke="${C.ink}" stroke-width="4"`) +
      fillp('M-24 226H24V452L0 470L-24 452Z', q.trim, `stroke="${C.ink}" stroke-width="4"`) +
      line('M-13 238V442M13 238V442', C.red, 3) +
      [262, 312, 362, 412].map((y) => dot(0, y, 6.5, C.cream, `stroke="${C.ink}" stroke-width="2"`)).join('');
    s += both(at(rosette(19, 7, C.cream, '#fff', C.red), 92, 262) + at(rot(leaf(44, 11), 150), 98, 288));
    return s;
  }
  function boyEars(o = {}) {
    const k = skin(o, 'brown');
    return both(
      `<ellipse cx="100" cy="12" rx="17" ry="28" fill="${k.base}" stroke="${C.ink}" stroke-width="3.6"/>` +
        line('M103 -2Q112 12 101 26', k.dark, 3.4),
    );
  }
  function boyHair(o = {}) {
    const [ink, lite] = hairOf(o, '#4a5dc0');
    const h = shape(
      [-103, 2],
      [
        [-128, -84, -92, -160, -22, -156],
        [10, -206, 118, -196, 104, -124],
        [126, -92, 114, -36, 102, 2],
        [98, -34, 90, -58, 74, -72],
        [40, -62, 4, -76, -20, -94],
        [-40, -66, -92, -56, -103, 2],
      ],
      22,
    );
    return (
      fillp(h.d, ink) +
      comb(h, { to: (m) => [m[0] * 0.55 + 8, m[1] + 74], from: 0.04, until: 0.48, step: 1.6, depth: 0.56, fill: lite, seed: 6 }) +
      line('M-20 -100Q14 -150 70 -146M4 -88Q40 -122 88 -118', lite, 4)
    );
  }

  /* two-bone arm: s and h are the shoulder and hand, bend picks the elbow side */
  function elbow(s, h, a, b, bend) {
    const dx = h[0] - s[0],
      dy = h[1] - s[1],
      D = Math.min(Math.hypot(dx, dy) || 1, a + b - 1),
      q = (a * a - b * b + D * D) / (2 * D),
      z = Math.sqrt(Math.max(0, a * a - q * q)),
      L = Math.hypot(dx, dy) || 1;
    return [s[0] + (dx / L) * q - (dy / L) * z * bend, s[1] + (dy / L) * q + (dx / L) * z * bend];
  }
  function arm(s, h, o) {
    const e = o.e || elbow(s, h, o.a, o.b, o.bend),
      P = (p) => `${n(p[0])} ${n(p[1])}`,
      mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
      k = skin(o, o.who === 'girl' ? 'honey' : 'brown'),
      sl = o.sleeve || (o.who === 'girl' ? C.green : C.blue),
      sh = o.sleeveLite || (o.who === 'girl' ? C.mint : C.sky);
    let r = '';
    const seg = (p, q, w, c) => line(`M${P(p)}L${P(q)}`, C.ink, w + 8) + line(`M${P(p)}L${P(q)}`, c, w);
    const ang = Math.atan2(h[1] - e[1], h[0] - e[0]);
    const cuts = (p, q, w, c, f, u, cnt) => {
      let d = '';
      const A = Math.atan2(q[1] - p[1], q[0] - p[0]),
        nx = -Math.sin(A),
        ny = Math.cos(A),
        L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let i = 0; i < cnt; i++) {
        const m = mix(p, q, f + ((u - f) * i) / (cnt - 1)),
          x = m[0] + nx * w * 0.5,
          y = m[1] + ny * w * 0.5,
          st = ((L * (u - f)) / cnt) * 0.42;
        d += `M${n(x - Math.cos(A) * st)} ${n(y - Math.sin(A) * st)}L${n(x - nx * w * 0.5)} ${n(y - ny * w * 0.5)}L${n(x + Math.cos(A) * st)} ${n(y + Math.sin(A) * st)}Z`;
      }
      return fillp(d, c);
    };
    if (o.who === 'girl') {
      const m = mix(s, e, 0.72);
      r +=
        line(`M${P(s)}L${P(e)}L${P(h)}`, C.ink, 44) +
        line(`M${P(s)}L${P(e)}L${P(h)}`, k.base, 36) +
        cuts(e, h, 36, k.lite, 0.12, 0.7, 9) +
        line(`M${P(s)}L${P(m)}`, C.ink, 60) +
        line(`M${P(s)}L${P(m)}`, sl, 52) +
        cuts(s, m, 52, sh, 0.1, 0.95, 7);
      [0.66, 0.73, 0.8].forEach((t, i) => {
        const p = mix(e, h, t),
          nx = -Math.sin(ang) * 21,
          ny = Math.cos(ang) * 21;
        r += line(`M${n(p[0] - nx)} ${n(p[1] - ny)}L${n(p[0] + nx)} ${n(p[1] + ny)}`, [C.gold, C.red, C.gold][i], 7);
      });
    } else {
      const w = mix(e, h, 0.8);
      r +=
        line(`M${P(s)}L${P(e)}L${P(w)}`, C.ink, 70) +
        line(`M${P(w)}L${P(h)}`, C.ink, 44) +
        line(`M${P(w)}L${P(h)}`, k.base, 36) +
        line(`M${P(s)}L${P(e)}L${P(w)}`, sl, 62) +
        cuts(s, e, 62, sh, 0.1, 0.95, 9) +
        cuts(e, w, 62, sh, 0.1, 0.8, 7);
      const nx = -Math.sin(ang) * 31,
        ny = Math.cos(ang) * 31;
      r += line(`M${n(w[0] - nx)} ${n(w[1] - ny)}L${n(w[0] + nx)} ${n(w[1] + ny)}`, C.gold, 11);
    }
    return r + dot(h[0], h[1], 25, C.ink) + dot(h[0], h[1], 21, k.base);
  }
  /* fingers wrap the stem, drawn over it; a is the stem angle */
  function fingers(h, a, who, side = 1, o = {}) {
    const k = skin(o, who === 'girl' ? 'honey' : 'brown');
    let s = '';
    for (let i = 0; i < 4; i++) {
      const y = -18 + i * 12;
      s +=
        line(`M${-13 * side} ${y}Q${2 * side} ${y - 4} ${14 * side} ${y + 2}`, C.ink, 15) +
        line(`M${-13 * side} ${y}Q${2 * side} ${y - 4} ${14 * side} ${y + 2}`, i % 2 ? k.base : k.lite, 10);
    }
    return `<g transform="translate(${n(h[0])} ${n(h[1])}) rotate(${n(a)})">${s}</g>`;
  }
  /* rose on a stem; origin is where the first hand holds it */
  function longRose(o = 1) {
    return (
      line('M0 34Q-6 -60 0 -150', C.ink, 12) +
      line('M0 34Q-6 -60 0 -150', C.leaf, 7) +
      rot(leaf(62, 19), 58, -2, -52) +
      rot(leaf(54, 17), -60, -3, -84) +
      `<g transform="translate(0 -172) scale(${n(o * 100) / 100})">${[-120, 120, 180, -150, 150].map((a) => rot(leaf(50, 13), a, 0, 8)).join('')}${rose(58, { base: '#e0182c', tip: '#ffc2cf', deep: '#6d0a1c' })}</g>`
    );
  }

  /* headscarf, worn in place of the hair */
  function scarfBack(c = C.teal, lite = '#8fe0dc') {
    const h = sym(
      [0, -150],
      [
        [96, -150, 134, -84, 126, 6],
        [120, 96, 150, 150, 132, 214],
        [90, 236, 40, 240, 0, 240],
      ],
      30,
    );
    return (
      fillp(h.d, c) +
      comb(h, { to: (m) => [m[0] * 0.7, m[1] + 90], from: 0.04, until: 0.34, step: 1.5, depth: 0.5, fill: lite, seed: 4 }) +
      comb(h, { to: (m) => [m[0] * 0.7, m[1] + 90], from: 0.66, until: 0.96, step: 1.5, depth: 0.5, fill: lite, seed: 5 }) +
      line(h.d, C.ink, 4)
    );
  }
  function scarfFront(c = C.teal, lite = '#8fe0dc') {
    const o = sym(
        [0, -150],
        [
          [96, -150, 126, -84, 118, 6],
          [112, 92, 62, 150, 0, 156],
        ],
        30,
      ),
      i = sym(
        [0, -86],
        [
          [52, -86, 84, -50, 82, 4],
          [80, 58, 42, 108, 0, 114],
        ],
        30,
      );
    return (
      `<path d="${o.d}${i.d}" fill="${c}" fill-rule="evenodd" stroke="${C.ink}" stroke-width="3.6"/>` +
      comb(o, { to: [0, 0], step: 1.6, depth: 0.2, fill: lite, seed: 7 }) +
      line(i.d, C.gold, 5) +
      at(rosette(20, 7, C.cream, '#ffffff', C.gold), 96, 92)
    );
  }

  /* expressions: pass one to features() or figure(), or mix your own */
  const REST = { open: 1, look: [0, 0], smile: 0.4, mouth: 0, oh: 0, raise: 0, worry: 0, turn: 0, blush: 0, happy: 0 };
  const MOOD = {
    calm: {},
    sad: { open: 0.62, look: [0.6, 0.9], smile: -0.75, worry: 0.95 },
    surprised: { open: 1.15, smile: 0.1, oh: 1, mouth: 0.5, raise: 1.2 },
    nervous: { smile: 0.2, worry: 0.8, raise: 0.5 },
    happy: { smile: 1, mouth: 0.75, raise: 0.5, blush: 1, happy: 0.6, spark: true },
    blissful: { open: 0, smile: 1, raise: 0.5, blush: 1, happy: 1 },
  };
  /* a flat hand resting on something (heart, cup, shoulder); side 1 points its fingers left, -1 right */
  function restHand(h, who, side = 1, o = {}) {
    const k = skin(o, who === 'girl' ? 'honey' : 'brown');
    let s = '';
    for (const pass of [0, 1])
      for (let i = 0; i < 4; i++)
        s += line(
          `M${n(h[0] + 4 * side)} ${n(h[1] - 17 + i * 11)}l${-30 * side} ${-4 + i * 2}`,
          pass ? (i % 2 ? k.base : k.lite) : C.ink,
          pass ? 9 : 14,
        );
    return s;
  }
  /* an open hand; a is the way the fingers point (0 is right, 90 is down), spread 0 is relaxed and 1 is a wave */
  function openHand(h, who, a, spread = 0, side = 1, o = {}) {
    const k = skin(o, who === 'girl' ? 'honey' : 'brown'),
      f = [-1.5, -0.5, 0.5, 1.5].map((q) => [q * 9.5, q * (4 + 11 * spread), 40 - Math.abs(q) * 4]),
      th = `M4 ${n(13 * side)}L${n(16 + 4 * spread)} ${n((24 + 12 * spread) * side)}`,
      fin = ([y, ang, l]) => `M6 ${n(y)}l${n(Math.cos((ang * Math.PI) / 180) * l)} ${n(Math.sin((ang * Math.PI) / 180) * l)}`;
    return rot(
      line(th, C.ink, 19) +
        line(fin([0, 0, 1]), C.ink, 52) +
        f.map((q) => line(fin(q), C.ink, 17)).join('') +
        line(th, k.base, 12) +
        line(fin([0, 0, 1]), k.base, 45) +
        f.map((q, i) => line(fin(q), i % 2 ? k.base : k.lite, 10)).join(''),
      a,
      h[0],
      h[1],
    );
  }
  /* Arm poses in the figure's own coordinates: hand and elbow, viewer's left side. The right side mirrors them. */
  const POSE = {
    boy: {
      down: [
        [-172, 650],
        [-186, 430],
      ],
      heart: [
        [-16, 322],
        [-212, 446],
      ],
      offer: [
        [-275, 240],
        [-206, 400],
      ],
      wave: [
        [-268, 60],
        [-236, 300],
      ],
      cup: [
        [-60, 400],
        [-206, 440],
      ],
    },
    girl: {
      down: [
        [-50, 610],
        [-168, 424],
      ],
      heart: [
        [-20, 330],
        [-186, 440],
      ],
      offer: [
        [-262, 262],
        [-196, 400],
      ],
      wave: [
        [-250, 70],
        [-214, 300],
      ],
      cup: [
        [-126, 300],
        [-184, 446],
      ],
    },
  };
  const SHOULDER = { boy: [-138, 234], girl: [-128, 246] };
  /* one arm. a = { pose | hand, elbow, hold, angle }: hold is an SVG string gripped in the fist, its origin at the hand */
  function limb(kind, side, a, o) {
    const [ph, pe] = POSE[kind][a.pose || 'down'] || POSE[kind].down,
      flip = (p) => [p[0] * -side, p[1]],
      h = a.hand || flip(ph),
      e = a.elbow || flip(pe),
      ang = a.angle || 0,
      tone = {
        ...o,
        sleeve: o.sleeve || (kind === 'girl' ? o.blouse : o.kurta),
        sleeveLite: o.sleeveLite || (kind === 'girl' ? o.blouseLite : o.kurtaLite),
      };
    let s = arm(flip(SHOULDER[kind]), h, { ...tone, who: kind, e });
    if (a.hold) s += rot(a.hold, ang, h[0], h[1]) + fingers(h, ang, kind, -side, o);
    else if (a.pose === 'heart') s += restHand(h, kind, side, o);
    else {
      const wave = a.pose === 'wave';
      s += openHand(
        h,
        kind,
        a.angle === undefined ? (Math.atan2(h[1] - e[1], h[0] - e[0]) * 180) / Math.PI : ang,
        a.spread === undefined ? +wave : a.spread,
        h[1] < e[1] ? -side : side,
        o,
      );
    }
    return s;
  }
  /* A whole person from the waist up. kind: 'girl' | 'boy'. Origin is the middle of the face; the body runs to y = 824.
     mood, face, tilt, skin, scarf, left and right (arms: a pose name, { pose, hand, elbow, hold, angle }, or false) */
  function figure(kind, o = {}) {
    const girl = kind === 'girl',
      id = o.id || g.Rk.id(kind),
      face = {
        bindi: o.bindi === undefined ? !o.scarf : o.bindi,
        glasses: o.glasses,
        moustache: o.moustache,
        old: o.old,
        hair: o.hair,
        ...(MOOD[o.mood] || {}),
        ...(o.face || {}),
      },
      k = skin(o, girl ? 'honey' : 'brown'),
      tilt = o.tilt || 0,
      of = (a) => (a === false ? null : typeof a === 'object' ? a : { pose: a || 'down' }),
      L = of(o.left),
      R = of(o.right),
      left = L ? limb(kind, -1, L, o) : '',
      right = R ? limb(kind, 1, R, o) : '';
    if (!girl)
      return (
        boyBody(o) +
        `<g transform="rotate(${tilt} 0 130)">${boyEars(o)}${faceBase(false, o)}${features(face, k, false, id)}${boyHair(o)}</g>` +
        left +
        right
      );
    const cover = o.scarf,
      head = faceBase(true, o) + features(face, k, true, id),
      /* the sari hangs over her other shoulder, so that arm comes out from behind it unless it is posed */
      behind = !R || (!R.hand && R.pose === 'down');
    return (
      `<g transform="rotate(${n(tilt * 0.35)} 0 130)">${cover ? '' : girlBack(o)}</g>` +
      girlBody(o) +
      `<g transform="rotate(${tilt} 0 130)">${cover ? scarfBack(o.scarf, o.scarfLite) + head + scarfFront(o.scarf, o.scarfLite) : at(jhumka(0), -92, 62) + at(jhumka(0), 92, 62) + head + girlHairFront(o)}</g>` +
      left +
      (behind ? '' : right)
    );
  }
  Object.assign(g.Rk, {
    SKIN,
    MOOD,
    POSE,
    figure,
    restHand,
    openHand,
    scarfBack,
    scarfFront,
    features,
    faceBase,
    girlBack,
    girlHairFront,
    girlBody,
    jhumka,
    boyBody,
    boyEars,
    boyHair,
    arm,
    fingers,
    longRose,
  });
})(typeof window === 'undefined' ? globalThis : window);

/* ---------- scenery: skies, suns, water, trees ---------- */
(function (g) {
  const { C, rot, at, fillp, line, dot, shape, sym, comb, leaf, petal, rosette, heart, scallopEdge, cord, rays, n, rnd } = g.Rk;
  const circle = (r, per = 40) =>
    sym(
      [0, -r],
      [
        [r * 0.552, -r, r, -r * 0.552, r, 0],
        [r, r * 0.552, r * 0.552, r, 0, r],
      ],
      per,
    );
  /* combed disc with a scalloped rim */
  const sun = (r = 250, o = {}) => {
    const c = circle(r, 60);
    return (
      scallopEdge(c, 45, r * 0.068, [o.rim || C.cream]) +
      fillp(c.d, o.base || C.red) +
      comb(c, { to: [0, 0], step: 1.6, depth: 0.38, fill: o.lite || C.lemon, seed: 3 })
    );
  };
  const heartSun = (r = 380, o = {}) => {
    const c = heart(r);
    return (
      scallopEdge(c, 58, r * 0.068, [o.rim || C.cream]) +
      fillp(c.d, o.base || C.red) +
      comb(c, { to: [0, 0], step: 1.05, depth: 0.34, fill: o.lite || C.lemon, seed: 3 })
    );
  };
  /* full-width layer (water, field, hill): colour below a wavy line, combed along the edge. up: true makes grass */
  function band(x0, x1, y, bottom, base, lite, o = {}) {
    const k = o.k || Math.round((x1 - x0) / 11),
      p = Array.from({ length: k }, (_, j) => [
        x0 + (j * (x1 - x0)) / (k - 1),
        y + (o.wave === undefined ? 8 : o.wave) * Math.sin(j * 0.8 + (o.phase || 0)),
      ]),
      d = o.depth || 70;
    return (
      `<path d="M${p.map((q) => n(q[0]) + ' ' + n(q[1])).join('L')}V${bottom}H${x0}Z" fill="${base}"/>` +
      comb({ pts: p }, { to: (m) => [m[0] + 18, m[1] + (o.up ? -d : d)], until: 0.995, step: 1, depth: 0.7, fill: lite, seed: o.seed || 5 })
    );
  }
  function cloud(o = {}) {
    let u = '',
      t = '';
    [
      [-120, 10, 50],
      [-60, -24, 70],
      [20, -34, 82],
      [96, -8, 62],
      [150, 18, 42],
      [0, 24, 70],
      [70, 26, 60],
      [-70, 26, 56],
    ].forEach(([a, b, r], i) => {
      const c = circle(r, 26);
      u += at(fillp(c.d, o.base || '#ffffff') + comb(c, { to: [0, 0], step: 1.5, depth: 0.5, fill: o.lite || C.sky, seed: i + 2 }), a, b);
      t += dot(a, b - 13, r - 7, o.base || '#ffffff');
    });
    return u + t;
  }
  function palm(h = 470) {
    let s = fillp(`M-16 0Q-4 ${-h * 0.5} 8 ${-h}L22 ${-h}Q14 ${-h * 0.5} 18 0Z`, '#5a2a14');
    for (let i = 1; i < 9; i++) s += line(`M${n(-14 + i * 2.6)} ${n((-h * i) / 9)}L${n(19 + i * 0.3)} ${n((-h * i) / 9 - 5)}`, C.gold, 4);
    [-128, -98, -66, -30, 8, 40, 74, 104, 132].forEach((a) => (s += rot(leaf(190, 30), a, 14, -h)));
    return s + dot(4, -h + 14, 15, C.orange) + dot(28, -h + 18, 15, C.gold);
  }
  /* small outlined heart, for scattering */
  const loveHeart = (r = 20, c = C.red) => {
    const h = heart(r);
    return (
      `<path d="${h.d}" fill="${c}" stroke="${C.cream}" stroke-width="${n(r * 0.22)}" stroke-linejoin="round" paint-order="stroke"/>` +
      comb(h, { to: [0, 0], step: 3, depth: 0.4, fill: C.cream, seed: 4 })
    );
  };
  /* flower-and-leaf frame around a w x h picture; b is its thickness */
  function frame(w, h, b = 62, o = {}) {
    let f = `<path data-frame="${b + 6 * (b / 62)}" d="M0 0H${w}V${h}H0ZM${b} ${b}V${h - b}H${w - b}V${b}Z" fill="${o.base || C.red}" fill-rule="evenodd"/>`;
    const m = b / 2,
      s = b / 62,
      put = (x, y, a, i) =>
        i % 2
          ? rot(leaf(44 * s, 12 * s), a + 90, x - 22 * s * Math.cos((a * Math.PI) / 180), y - 22 * s * Math.sin((a * Math.PI) / 180))
          : at(rosette(23 * s, 8, [C.gold, C.pink, C.cream][(i / 2) % 3], C.cream, [C.deep, C.deep, C.blue][(i / 2) % 3]), x, y);
    const even = (v) => Math.max(2, Math.round(v / (52 * s) / 2) * 2),
      nx = even(w - b),
      ny = even(h - b);
    for (let i = 0; i <= nx; i++) {
      const x = m + (i * (w - b)) / nx;
      f += put(x, m, 0, i) + put(x, h - m, 0, i);
    }
    for (let i = 1; i < ny; i++) {
      const y = m + (i * (h - b)) / ny;
      f += put(m, y, 90, i) + put(w - m, y, 90, i);
    }
    return (
      f +
      `<rect x="${b}" y="${b}" width="${w - 2 * b}" height="${h - 2 * b}" fill="none" stroke="${C.ink}" stroke-width="${n(12 * s)}"/>` +
      cord(`M${b} ${b}H${w - b}V${h - b}H${b}Z`, 6 * s)
    );
  }
  /* put a finished picture on the page */
  function mount(w, h, s, label = '') {
    const d = document.createElement('div');
    d.innerHTML = `<svg id="art" xmlns="http://www.w3.org/2000/svg" style="display:block" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${label ? `role="img" aria-label="${g.Rk.esc(label)}"` : ''}>${g.Rk.defs}${s}</svg>`;
    document.body.appendChild(d.firstChild);
  }
  /* motion helpers for films */
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    seg = (t, a, b) => clamp((t - a) / (b - a)),
    mix = (a, b, u) => a + (b - a) * u;
  const ease = {
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    out: (x) => 1 - Math.pow(1 - x, 3),
    pop: (x) => {
      const c = 1.7;
      return x <= 0 ? 0 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
    },
    soft: (x) => x * x * (3 - 2 * x),
  };
  /* keyframes: key(t, [0, a], [1.5, b], ...) */
  const key = (t, ...k) => {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) if (t < k[i][0]) return mix(k[i - 1][1], k[i][1], ease.soft((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
    return k[k.length - 1][1];
  };
  const blink = (t, ...at) => at.reduce((m, x) => Math.min(m, clamp(Math.abs(t - x) / 0.09)), 1);
  Object.assign(g.Rk, { circle, sun, heartSun, band, cloud, palm, loveHeart, frame, mount, clamp, seg, mix, ease, key, blink });
})(typeof window === 'undefined' ? globalThis : window);
