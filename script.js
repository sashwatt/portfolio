// Sashwat Pyakurel — Portfolio
// One day in Kathmandu: scrolling moves the sky from 6 AM to 9 PM.
// The sky, sun, moon, stars and the colour of every landmark follow the hour.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FLAG_COLORS = ["#4f78b0", "#ece8de", "#c0524a", "#4d8c66", "#dcb252"];

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const f = (n) => Number(n.toFixed(1));

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Terrain helpers ----------
  function ridge(p0, p1, depth, rough, rand) {
    let pts = [p0, p1], amp = rough;
    for (let d = 0; d < depth; d++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        next.push([(x0 + x1) / 2, (y0 + y1) / 2 + (rand() * 2 - 1) * amp], pts[i + 1]);
      }
      pts = next;
      amp *= 0.55;
    }
    return pts;
  }
  function roughen(points, depth, rough, rand) {
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const len = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
      const seg = ridge(points[i], points[i + 1], depth, Math.min(rough, len * 0.12), rand);
      out.push(...(i === 0 ? seg : seg.slice(1)));
    }
    return out;
  }
  const toPath = (pts, bottom) =>
    `M${pts[0][0]} ${bottom} ` + pts.map(([x, y]) => `L${f(x)} ${f(y)}`).join(" ") + ` L${pts[pts.length - 1][0]} ${bottom} Z`;
  const yAt = (pts, x) => {
    for (let i = 0; i < pts.length - 1; i++) {
      if (x >= pts[i][0] && x <= pts[i + 1][0]) {
        const t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0] || 1);
        return pts[i][1] + t * (pts[i + 1][1] - pts[i][1]);
      }
    }
    return pts[pts.length - 1][1];
  };
  function trees(g, pts, x0, x1, rand, cls, size = 1) {
    for (let x = x0; x < x1; x += (6 + rand() * 8) * size) {
      el("circle", { class: cls, cx: f(x), cy: f(yAt(pts, x) + 2), r: f((3 + rand() * 4) * size) }, g);
    }
  }
  const himal = (g, rand, base, lift) =>
    el("path", {
      class: "s-far",
      d: toPath(roughen([[-80, base + 4], [0, base], [180, base - 12], [330, base - 4], [470, base - 30], [560, base - 22], [660, base - lift],
        [720, base - lift + 14], [800, base - lift - 8], [880, base - 30], [1000, base - 40], [1090, base - lift + 6],
        [1180, base - 20], [1300, base - 32], [1440, base - 6], [1520, base]], 3, 8, rand), 400),
      opacity: 0.85,
    }, g);

  function flagLine(g, p0, p1, sag, count, size) {
    const c = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + sag];
    const at = (t) => [
      (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * p1[0],
      (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * p1[1],
    ];
    const fg = el("g", { class: "flags" }, g);
    el("path", { class: "s-stroke", d: `M${f(p0[0])} ${f(p0[1])} Q${f(c[0])} ${f(c[1])} ${f(p1[0])} ${f(p1[1])}`, "stroke-width": 0.6, opacity: 0.5 }, fg);
    for (let i = 1; i < count; i++) {
      const [x, y] = at(i / count);
      const r = el("rect", { x: f(x - size / 2), y: f(y), width: f(size), height: f(size * 1.25), fill: FLAG_COLORS[i % 5] }, fg);
      r.style.animationDelay = `${(-i * 0.16).toFixed(2)}s`;
    }
  }

  // ---------- Landmarks ----------
  function stupa(g, cx, by, s, o = {}) {
    let y = by;
    const plinths = o.plinths || [[190, 9], [160, 9], [132, 9]];
    plinths.forEach(([w, h]) => {
      el("rect", { class: "s-dome", x: f(cx - (w * s) / 2), y: f(y - h * s), width: f(w * s), height: f(h * s) }, g);
      el("rect", { class: "s-land", x: f(cx - (w * s) / 2), y: f(y - 1.2 * s), width: f(w * s), height: f(1.2 * s), opacity: 0.25 }, g);
      y -= h * s;
    });
    const rx = 54 * s, ry = 38 * s;
    el("path", { class: "s-dome", d: `M${f(cx - rx)} ${f(y)} A${f(rx)} ${f(ry)} 0 0 1 ${f(cx + rx)} ${f(y)} Z` }, g);
    y -= ry - 1 * s;
    const hw = 28 * s, hh = 20 * s;
    el("rect", { class: "s-dome", x: f(cx - hw / 2), y: f(y - hh), width: f(hw), height: f(hh) }, g);
    const ey = y - hh + 9 * s;
    [-1, 1].forEach((side) => {
      const ex = cx + side * 6.5 * s;
      el("path", { class: "s-eyes", d: `M${f(ex - 4.5 * s)} ${f(ey)} Q${f(ex)} ${f(ey - 3.4 * s)} ${f(ex + 4.5 * s)} ${f(ey)} Q${f(ex)} ${f(ey + 1.6 * s)} ${f(ex - 4.5 * s)} ${f(ey)}Z` }, g);
    });
    el("path", { class: "s-stroke", d: `M${f(cx - 1 * s)} ${f(ey + 2 * s)} q${f(2.6 * s)} ${f(1.6 * s)} ${f(0.2 * s)} ${f(4.6 * s)}`, "stroke-width": f(1 * s), "stroke-linecap": "round" }, g);
    y -= hh;
    const sh = 46 * s, sb = 22 * s, st = 8 * s;
    el("path", { class: "s-gold", d: `M${f(cx - sb / 2)} ${f(y)} L${f(cx - st / 2)} ${f(y - sh)} L${f(cx + st / 2)} ${f(y - sh)} L${f(cx + sb / 2)} ${f(y)}Z` }, g);
    y -= sh;
    el("path", { class: "s-gold", d: `M${f(cx - 12 * s)} ${f(y + 1 * s)} Q${f(cx)} ${f(y - 10 * s)} ${f(cx + 12 * s)} ${f(y + 1 * s)}Z` }, g);
    el("rect", { class: "s-gold", x: f(cx - 1 * s), y: f(y - 16 * s), width: f(2 * s), height: f(10 * s) }, g);
    el("circle", { class: "s-gold", cx: f(cx), cy: f(y - 17 * s), r: f(1.8 * s) }, g);
    if (o.flags) {
      const top = [cx, y - 8 * s];
      [-1, 1].forEach((side) => {
        [0, 1].forEach((k) => {
          const end = [cx + side * (88 + k * 30) * s, by - (plinths.length * 9 - 2) * s];
          flagLine(g, top, end, (6 + k * 4) * s, 10 + k * 2, 3.2 * s);
        });
      });
    }
  }

  function pagoda(g, cx, by, s, tiers, steps = 3) {
    let y = by;
    for (let i = 0; i < steps; i++) {
      const w = (104 - i * 14) * s;
      el("rect", { class: "s-land", x: f(cx - w / 2), y: f(y - 6 * s), width: f(w), height: f(6 * s) }, g);
      y -= 6 * s;
    }
    for (let i = 0; i < tiers; i++) {
      const bw = (50 - i * 12) * s, bh = (i === 0 ? 20 : 12) * s;
      el("rect", { class: "s-land", x: f(cx - bw / 2), y: f(y - bh), width: f(bw), height: f(bh) }, g);
      y -= bh;
      const R = bw + (44 - i * 4) * s, rh = 12 * s, eave = y + 4 * s;
      el("path", { class: "s-land", d: `M${f(cx - R / 2)} ${f(eave)} Q${f(cx - R / 2 + 9 * s)} ${f(y)} ${f(cx - bw / 2 + 5 * s)} ${f(y - rh)} L${f(cx + bw / 2 - 5 * s)} ${f(y - rh)} Q${f(cx + R / 2 - 9 * s)} ${f(y)} ${f(cx + R / 2)} ${f(eave)} Z` }, g);
      [-1, 1].forEach((side) => bell(g, cx + side * (R / 2 - 1.5 * s), eave - 0.5 * s, s));
      y -= rh;
    }
    el("path", { class: "s-gold", d: `M${f(cx - 5 * s)} ${f(y)} Q${f(cx)} ${f(y - 9 * s)} ${f(cx + 5 * s)} ${f(y)}Z` }, g);
    el("rect", { class: "s-gold", x: f(cx - 1 * s), y: f(y - 15 * s), width: f(2 * s), height: f(8 * s) }, g);
    el("circle", { class: "s-gold", cx: f(cx), cy: f(y - 15 * s), r: f(1.6 * s) }, g);
  }

  // Stone shikhara temple (like Patan's Krishna Mandir)
  function shikhara(g, cx, by, s) {
    let y = by;
    [[92, 6], [80, 6], [68, 6]].forEach(([w, h]) => {
      el("rect", { class: "s-land", x: f(cx - (w * s) / 2), y: f(y - h * s), width: f(w * s), height: f(h * s) }, g);
      y -= h * s;
    });
    el("rect", { class: "s-land", x: f(cx - 28 * s), y: f(y - 24 * s), width: f(56 * s), height: f(24 * s) }, g);
    y -= 24 * s;
    for (let i = -2; i <= 2; i++) {
      const px = cx + i * 12 * s;
      el("path", { class: "s-land", d: `M${f(px - 5 * s)} ${f(y)} A${f(5 * s)} ${f(6 * s)} 0 0 1 ${f(px + 5 * s)} ${f(y)}Z` }, g);
      el("rect", { class: "s-land", x: f(px - 0.6 * s), y: f(y - 9 * s), width: f(1.2 * s), height: f(4 * s) }, g);
    }
    y -= 4 * s;
    el("path", { class: "s-land", d: `M${f(cx - 18 * s)} ${f(y)} C${f(cx - 18 * s)} ${f(y - 50 * s)} ${f(cx - 6 * s)} ${f(y - 76 * s)} ${f(cx)} ${f(y - 84 * s)} C${f(cx + 6 * s)} ${f(y - 76 * s)} ${f(cx + 18 * s)} ${f(y - 50 * s)} ${f(cx + 18 * s)} ${f(y)}Z` }, g);
    [-1, 1].forEach((side) => {
      const px = cx + side * 22 * s, py = y - 2 * s;
      el("path", { class: "s-land", d: `M${f(px - 6 * s)} ${f(py)} C${f(px - 6 * s)} ${f(py - 16 * s)} ${f(px - 1 * s)} ${f(py - 24 * s)} ${f(px)} ${f(py - 26 * s)} C${f(px + 1 * s)} ${f(py - 24 * s)} ${f(px + 6 * s)} ${f(py - 16 * s)} ${f(px + 6 * s)} ${f(py)}Z` }, g);
    });
    el("rect", { class: "s-gold", x: f(cx - 1 * s), y: f(y - 96 * s), width: f(2 * s), height: f(13 * s) }, g);
    el("circle", { class: "s-gold", cx: f(cx), cy: f(y - 97 * s), r: f(1.8 * s) }, g);
  }

  // Stone pillar with a kneeling gilded king under a cobra hood
  function pillar(g, cx, by, s) {
    el("rect", { class: "s-land", x: f(cx - 7 * s), y: f(by - 8 * s), width: f(14 * s), height: f(8 * s) }, g);
    el("rect", { class: "s-land", x: f(cx - 2.6 * s), y: f(by - 118 * s), width: f(5.2 * s), height: f(110 * s) }, g);
    el("rect", { class: "s-land", x: f(cx - 6 * s), y: f(by - 123 * s), width: f(12 * s), height: f(5 * s) }, g);
    el("path", { class: "s-gold", d: `M${f(cx - 8 * s)} ${f(by - 123 * s)} A${f(8 * s)} ${f(14 * s)} 0 0 1 ${f(cx + 8 * s)} ${f(by - 123 * s)}Z`, opacity: 0.6 }, g);
    const king = el("g", { class: "glint" }, g);
    el("rect", { class: "s-gold", x: f(cx - 3.5 * s), y: f(by - 133 * s), width: f(7 * s), height: f(10 * s) }, king);
    el("circle", { class: "s-gold", cx: f(cx), cy: f(by - 135.5 * s), r: f(2.6 * s) }, king);
  }

  // Gaddi Baithak: the white neoclassical palace hall on Basantapur
  function palace(g, cx, by) {
    const L = cx - 270, R = cx + 270;
    el("rect", { class: "s-land", x: L - 16, y: by - 14, width: 572, height: 14 }, g);
    el("rect", { class: "s-dome", x: L, y: by - 100, width: 540, height: 86 }, g);
    el("rect", { class: "s-land", x: L, y: by - 100, width: 540, height: 86, opacity: 0.08 }, g);
    // ground-floor arcade
    for (let x = L + 16; x < R - 20; x += 32) {
      if (Math.abs(x + 11 - cx) < 80) continue;
      el("path", { class: "s-land", d: `M${x} ${by - 14} v-26 a11 11 0 0 1 22 0 v26 z`, opacity: 0.55 }, g);
    }
    // upper windows with little pediments
    for (let x = L + 20; x < R - 20; x += 32) {
      if (Math.abs(x + 7 - cx) < 80) continue;
      el("rect", { class: "s-land", x, y: by - 86, width: 14, height: 22, opacity: 0.45 }, g);
      el("path", { class: "s-land", d: `M${x - 3} ${by - 88} l10 -6 l10 6 z`, opacity: 0.35 }, g);
    }
    // cornice + balustrade
    el("rect", { class: "s-dome", x: L - 8, y: by - 106, width: 556, height: 7 }, g);
    el("rect", { class: "s-land", x: L - 8, y: by - 100, width: 556, height: 1.5, opacity: 0.3 }, g);
    el("rect", { class: "s-dome", x: L - 4, y: by - 122, width: 548, height: 3 }, g);
    for (let x = L; x <= R; x += 9) el("rect", { class: "s-dome", x, y: by - 120, width: 3, height: 14 }, g);
    // central portico with columns and pediment
    el("rect", { class: "s-dome", x: cx - 76, y: by - 130, width: 152, height: 116 }, g);
    for (let i = 0; i < 6; i++) el("rect", { class: "s-land", x: cx - 64 + i * 24, y: by - 120, width: 5, height: 104, opacity: 0.22 }, g);
    el("path", { class: "s-dome", d: `M${cx - 88} ${by - 130} L${cx} ${by - 170} L${cx + 88} ${by - 130} Z` }, g);
    el("path", { class: "s-land", d: `M${cx - 66} ${by - 134} L${cx} ${by - 163} L${cx + 66} ${by - 134} Z`, opacity: 0.18 }, g);
    el("rect", { class: "s-land", x: cx - 88, y: by - 131, width: 176, height: 1.5, opacity: 0.3 }, g);
  }

  function houses(g, x0, x1, by, rand, o) {
    const k = o.k || 1;
    let x = x0;
    while (x < x1) {
      const w = (o.minW + rand() * (o.maxW - o.minW)) * k;
      const h = (o.minH + rand() * (o.maxH - o.minH)) * k;
      if ((o.gaps || []).some(([a, b]) => x + w > a && x < b)) { x += w; continue; }
      el("rect", { class: o.cls || "s-land", x: f(x), y: f(by - h), width: f(w + 0.6), height: f(h + 1) }, g);
      if (rand() < 0.35) {
        const tw = 7 * k, th = 8 * k, tx = x + 3 * k + rand() * Math.max(1, w - tw - 6 * k);
        el("rect", { class: o.cls || "s-land", x: f(tx), y: f(by - h - th), width: f(tw), height: f(th + 1), rx: f(1.5 * k) }, g);
      }
      if (o.windows) {
        const cols = Math.floor(w / (9 * k)), rows = Math.floor(h / (12 * k));
        for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
          if (rand() > o.windows) continue;
          el("rect", { class: "s-win", x: f(x + 4 * k + c * 9 * k), y: f(by - h + 5 * k + r * 12 * k), width: f(3.2 * k), height: f(4.2 * k) }, g);
        }
      }
      x += w;
    }
  }


  // ---------- Little living details (kept subtle) ----------
  // A temple bell hanging from a pagoda eave; it sways in the breeze and rings when the cursor passes
  function bell(g, x, y, s) {
    const at = el("g", { transform: `translate(${f(x)} ${f(y)})` }, g);
    const b = el("g", { class: "bell" }, at);
    b.style.animationDelay = `${(-Math.random() * 3).toFixed(2)}s`;
    el("path", { class: "s-stroke", d: `M0 0 v${f(3.2 * s)}`, "stroke-width": f(0.5 * s) }, b);
    el("path", { class: "s-gold", d: `M${f(-1.5 * s)} ${f(6 * s)} Q${f(-1.5 * s)} ${f(3 * s)} 0 ${f(3 * s)} Q${f(1.5 * s)} ${f(3 * s)} ${f(1.5 * s)} ${f(6 * s)} Z` }, b);
    el("circle", { class: "s-gold", cx: 0, cy: f(6.6 * s), r: f(0.5 * s) }, b);
  }

  // Boudha's pigeons, pecking on the square
  function pigeons(g, spots, groundY) {
    const flock = el("g", { class: "pigeons" }, g);
    spots.forEach(([x, face], i) => {
      const at = el("g", { transform: `translate(${x} ${groundY}) scale(${face} 1)` }, flock);
      const p = el("g", { class: "pg" }, at);
      const away = x < 1040 ? -1 : 1; // away from the stupa, in the pigeon's own (possibly mirrored) space
      p.style.setProperty("--dx", `${away * face * (50 + Math.random() * 90)}px`);
      p.style.setProperty("--dy", `${-(110 + Math.random() * 90)}px`);
      p.style.setProperty("--delay", `${(i * 0.07 + Math.random() * 0.1).toFixed(2)}s`);
      el("path", { class: "wing", d: "M0 -3 Q-2 -7.5 -5 -6.5 Q-2 -5 0 -3Z M0 -3 Q2 -7.5 5 -7 Q2 -5 0 -3Z" }, p);
      el("ellipse", { cx: 0, cy: -2.2, rx: 2.8, ry: 1.8 }, p);
      el("path", { d: "M-2.4 -2.6 L-4.8 -1.4 L-2.2 -1.1Z" }, p);
      const head = el("g", { class: "pg-head" }, p);
      head.style.animationDelay = `${(-Math.random() * 4).toFixed(2)}s`;
      el("circle", { cx: 2.4, cy: -3.9, r: 1.15 }, head);
    });
    return flock;
  }

  // A Dashain kite (changa) over Basantapur
  function kite(g, x, y, anchor) {
    const at = el("g", { transform: `translate(${x} ${y})` }, g);
    const lift = el("g", { class: "kite-lift" }, at);
    el("path", { class: "s-stroke", d: `M0 10 Q${f(anchor[0] * 0.35)} ${f(anchor[1] * 0.75)} ${anchor[0]} ${anchor[1]}`, "stroke-width": 0.5, opacity: 0.45 }, lift);
    const k = el("g", { class: "kite" }, lift);
    el("path", { d: "M0 -10 L7.5 0 L0 10 L-7.5 0Z", fill: "#c0524a" }, k);
    el("path", { d: "M0 -10 L7.5 0 L0 0Z", fill: "#dcb252" }, k);
    el("path", { d: "M0 0 L-7.5 0 L0 10Z", fill: "#4f78b0" }, k);
    el("path", { class: "kite-tail", d: "M0 10 q2.5 4 0 8 q-2.5 4 0 8", stroke: "#c0524a", "stroke-width": 0.8, fill: "none" }, k);
  }

  // A Swayambhu monkey, sitting on the stairs
  function monkey(g, scale) {
    const m = el("g", { class: "monkey" }, g);
    const hop = el("g", { class: "mk-hop" }, m);
    const body = el("g", { transform: `scale(${scale})` }, hop);
    const tail = el("path", { class: "mk-tail s-stroke", d: "M-2.6 -1.5 Q-7 -2 -6.6 -6.4 Q-6.2 -9 -4.4 -8", "stroke-width": 1, "stroke-linecap": "round" }, body);
    tail.style.animationDelay = `${(-Math.random() * 3).toFixed(2)}s`;
    el("ellipse", { class: "s-land", cx: 0, cy: -4, rx: 3, ry: 3.8 }, body);
    el("circle", { class: "s-land", cx: 1.9, cy: -8.8, r: 2.3 }, body);
    el("circle", { class: "s-land", cx: 0.2, cy: -9.4, r: 0.9 }, body);
    el("ellipse", { class: "s-dome", cx: 2.9, cy: -8.5, rx: 1.1, ry: 1.3, opacity: 0.5 }, body);
    el("path", { class: "s-stroke", d: "M1.6 -4.6 L3.6 -1", "stroke-width": 1, "stroke-linecap": "round" }, body);
    return m;
  }

  // ---------- Scenes ----------
  // Each scene has three depth layers (far peaks, hills, landmark) that drift with the cursor.
  function layers(svg) {
    return [4, 9, 16].map((d) => el("g", { class: "ly", "data-d": d }, svg));
  }
  function sceneBoudha(svg) {
    const rand = rng(6);
    const [far, mid, land] = layers(svg);
    himal(far, rand, 214, 76);
    const hills = roughen([[-80, 264], [0, 262], [300, 250], [640, 258], [1000, 246], [1440, 256], [1520, 258]], 4, 6, rand);
    el("path", { class: "s-mid", d: toPath(hills, 400) }, mid);
    houses(land, -80, 1520, 306, rand, { minW: 26, maxW: 46, minH: 10, maxH: 26, gaps: [[880, 1200]] });
    houses(land, 880, 1200, 306, rand, { minW: 20, maxW: 30, minH: 6, maxH: 12 });
    stupa(el("g", { class: "landmark" }, land), 1040, 304, 1.25, { flags: true });
    el("rect", { class: "s-land", x: -80, y: 302, width: 1600, height: 30 }, land);
    pigeons(land, [[866, 1], [884, -1], [902, 1], [1172, 1], [1190, -1], [1206, 1], [1226, -1]], 303);
  }
  function sceneDurbar(svg) {
    const rand = rng(12);
    const [far, mid, land] = layers(svg);
    himal(far, rand, 178, 66);
    el("path", { class: "s-mid", d: toPath(roughen([[-80, 216], [0, 214], [400, 206], [900, 212], [1440, 204], [1520, 206]], 4, 5, rand), 400) }, mid);
    const g = el("g", { class: "landmark" }, land);
    pagoda(g, 560, 246, 0.92, 2);
    pillar(g, 640, 246, 0.95);
    pagoda(g, 726, 246, 1.18, 3, 4);
    pagoda(g, 870, 246, 0.86, 2);
    shikhara(g, 1010, 246, 1.0);
    el("rect", { class: "s-land", x: -80, y: 244, width: 1600, height: 40 }, land);
  }
  function scenePalace(svg) {
    const rand = rng(21);
    const [far, mid, land] = layers(svg);
    himal(far, rand, 176, 58);
    const hills = roughen([[-80, 216], [0, 214], [500, 204], [1000, 212], [1440, 206], [1520, 208]], 4, 5, rand);
    el("path", { class: "s-mid", d: toPath(hills, 400) }, mid);
    pagoda(land, 330, 246, 0.9, 2);
    palace(el("g", { class: "landmark" }, land), 720, 246);
    kite(mid, 1140, 64, [190, 180]);
    el("rect", { class: "s-land", x: -80, y: 244, width: 1600, height: 40 }, land);
  }
  function sceneSwayambhu(svg) {
    const rand = rng(31);
    const [far, mid, land] = layers(svg);
    himal(far, rand, 212, 60);
    const hill = roughen([[-80, 298], [0, 296], [300, 286], [520, 246], [640, 170], [720, 152], [800, 170], [920, 246], [1140, 286], [1440, 296], [1520, 298]], 3, 4, rand);
    const g = el("g", { class: "landmark" }, mid);
    el("path", { class: "s-mid", d: toPath(hill, 400) }, g);
    el("path", { class: "s-stroke", d: "M572 298 L700 170", "stroke-width": 2.4, opacity: 0.35, style: "stroke: var(--dome)" }, g);
    stupa(g, 720, 156, 0.6, { flags: true, plinths: [[130, 8], [104, 8]] });
    const lamps = el("g", { class: "lamps" }, g);
    for (let x = 684; x <= 756; x += 6) {
      const l = el("circle", { cx: x, cy: 154.6, r: 1.1 }, lamps);
      l.style.animationDelay = `${(-Math.random() * 2).toFixed(2)}s`;
    }
    monkey(g, 1).dataset.t = "0.22";
    monkey(g, 0.75).dataset.t = "0.62";
    houses(land, -80, 1520, 340, rand, { minW: 22, maxW: 46, minH: 18, maxH: 52, windows: 0.22 });
  }

  const boudhaSvg = document.getElementById("sceneBoudha");
  sceneBoudha(boudhaSvg);
  sceneDurbar(document.getElementById("sceneDurbar"));
  scenePalace(document.getElementById("scenePalace"));
  sceneSwayambhu(document.getElementById("sceneSwayambhu"));

  // keep Boudha in frame on narrow screens
  function fitHero() {
    const narrow = window.innerWidth < 760;
    boudhaSvg.setAttribute("viewBox", narrow ? "320 0 1440 320" : "0 0 1440 320");
  }
  fitHero();

  // ---------- Scene life: pigeons, bells, monkeys ----------
  (function () {
    // Boudha: come near the square and the pigeons take off, then settle again
    const hero = document.querySelector(".scene-hero");
    let flownAt = 0;
    const scare = () => {
      const now = Date.now();
      if (reduceMotion || now - flownAt < 7000) return;
      flownAt = now;
      hero.classList.remove("landing");
      hero.classList.add("flown");
      setTimeout(() => { hero.classList.remove("flown"); hero.classList.add("landing"); }, 2600);
      setTimeout(() => hero.classList.remove("landing"), 5200);
    };
    if (hero) { hero.addEventListener("pointerenter", scare); hero.addEventListener("click", scare); }

    // Patan & Basantapur: bells near the cursor ring; a tap rings them all
    const ring = (b) => {
      if (b.classList.contains("ring")) return;
      b.classList.add("ring");
      setTimeout(() => b.classList.remove("ring"), 1600);
    };
    document.querySelectorAll(".scene").forEach((sc) => {
      const bells = [...sc.querySelectorAll(".bell")];
      if (!bells.length) return;
      let px = 0, py = 0, pending = false;
      sc.addEventListener("pointermove", (e) => {
        px = e.clientX; py = e.clientY;
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          bells.forEach((b) => {
            const r = b.getBoundingClientRect();
            if (Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py) < 34) ring(b);
          });
        });
      });
      sc.addEventListener("click", () => bells.forEach((b, i) => setTimeout(() => ring(b), i * 40)));
    });

    // Swayambhu: monkeys wander up and down the stairs
    const stairs = (t) => [572 + 128 * t, 298 - 128 * t];
    const monkeys = [...document.querySelectorAll(".monkey")];
    function place(m, t, instant) {
      const prev = Number(m.dataset.t);
      const [x, y] = stairs(t);
      const body = m.querySelector(".mk-hop > g");
      const k = body.getAttribute("transform").match(/[\d.]+/)[0];
      if (!instant && t !== prev) {
        body.setAttribute("transform", `scale(${t > prev ? k : -k} ${k})`);
        const dur = 0.5 + Math.abs(t - prev) * 5;
        m.style.transitionDuration = `${dur.toFixed(2)}s`;
        m.classList.add("moving");
        clearTimeout(m._t);
        m._t = setTimeout(() => { m.classList.remove("moving"); body.setAttribute("transform", `scale(${k} ${k})`); }, dur * 1000);
      }
      m.dataset.t = t;
      m.style.transform = `translate(${f(x)}px, ${f(y)}px)`;
    }
    monkeys.forEach((m) => place(m, Number(m.dataset.t), true));
    const wander = (m) => {
      const t = Number(m.dataset.t);
      let next = Math.min(0.92, Math.max(0.04, t + (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.25)));
      place(m, Number(next.toFixed(2)));
    };
    const sway = document.querySelector(".scene-dusk");
    let swayVisible = false;
    if (sway && monkeys.length && !reduceMotion) {
      new IntersectionObserver(([e]) => { swayVisible = e.isIntersecting; }).observe(sway);
      sway.addEventListener("pointerenter", () => wander(monkeys[0]));
      sway.addEventListener("click", () => monkeys.forEach(wander));
      (function idle() {
        if (swayVisible && !document.hidden) wander(monkeys[Math.floor(Math.random() * monkeys.length)]);
        setTimeout(idle, 7000 + Math.random() * 8000);
      })();
    }
  })();

  // ---------- Stars ----------
  (function () {
    const svg = document.getElementById("stars");
    const rand = rng(7);
    svg.setAttribute("viewBox", "0 0 1000 600");
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    for (let i = 0; i < 120; i++) {
      const y = Math.pow(rand(), 1.4) * 600;
      const c = el("circle", { cx: f(rand() * 1000), cy: f(y), r: (0.4 + rand() * 1).toFixed(2) }, svg);
      const o = (0.3 + rand() * 0.6) * (1 - y / 800);
      c.style.setProperty("--o", o.toFixed(2));
      c.style.opacity = o.toFixed(2);
      c.style.animationDelay = `${(-rand() * 4).toFixed(2)}s`;
      c.style.animationDuration = `${(3 + rand() * 4).toFixed(2)}s`;
    }
  })();

  // ---------- Time of day ----------
  const KEYS = [
    [6,    { skyTop: "#a9bcd8", skyBot: "#f6d6bf", far: "#e9d7d2", mid: "#b7b4c6", land: "#6e6a82", dome: "#f8efe7", sun: "#ffd9b0" }],
    [8,    { skyTop: "#b4cde6", skyBot: "#f4e6d6", far: "#e5e6ec", mid: "#adb6c6", land: "#686b7d", dome: "#fbf6ef", sun: "#ffecc8" }],
    [12,   { skyTop: "#b8d4ec", skyBot: "#eef1ec", far: "#e9eef2", mid: "#a8b5c0", land: "#626874", dome: "#ffffff", sun: "#fff8e8" }],
    [14.8, { skyTop: "#c3d4e3", skyBot: "#f3ecdd", far: "#ece9e5", mid: "#afadb0", land: "#676166", dome: "#fdf8f0", sun: "#ffefcc" }],
    [16.4, { skyTop: "#d6c5b6", skyBot: "#f7d9ae", far: "#f0d8c0", mid: "#b79d90", land: "#6a4f48", dome: "#fbe9d0", sun: "#ffd28a" }],
    [17.6, { skyTop: "#c4a6a2", skyBot: "#f3b98a", far: "#e7bba5", mid: "#a07a80", land: "#5a3e4a", dome: "#f6d6b8", sun: "#ffb070" }],
    [18.3, { skyTop: "#6c5a82", skyBot: "#e48f6c", far: "#c08d92", mid: "#6e5272", land: "#3a2a42", dome: "#e2bba4", sun: "#ff9060" }],
    [19,   { skyTop: "#2f325a", skyBot: "#9c6170", far: "#5e5679", mid: "#2e2b48", land: "#1d1b33", dome: "#b3a9b0", sun: "#ff8050" }],
    [19.8, { skyTop: "#171b3a", skyBot: "#3b3558", far: "#383a5e", mid: "#1d2038", land: "#12152b", dome: "#9c98a8", sun: "#ff8050" }],
    [21,   { skyTop: "#0c1025", skyBot: "#191e3b", far: "#2a2e4e", mid: "#151931", land: "#0c1024", dome: "#8e8b9f", sun: "#ff8050" }],
  ];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const A = hex(a), B = hex(b);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
  };
  const ramp = (h, a, b) => Math.min(1, Math.max(0, (h - a) / (b - a)));

  const root = document.documentElement.style;
  const sun = document.getElementById("sun");
  const moon = document.getElementById("moon");
  const vars = { skyTop: "--sky-top", skyBot: "--sky-bot", far: "--far", mid: "--mid", land: "--land", dome: "--dome", sun: "--sun" };

  function paint(h) {
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
    const [h0, c0] = KEYS[i], [h1, c1] = KEYS[i + 1];
    const t = Math.min(1, Math.max(0, (h - h0) / (h1 - h0)));
    for (const k in vars) root.setProperty(vars[k], mix(c0[k], c1[k], t));
    root.setProperty("--lights", ramp(h, 18.2, 19.6).toFixed(3));
    root.setProperty("--stars", ramp(h, 18.9, 20.2).toFixed(3));
    root.setProperty("--flags", (0.85 - 0.5 * ramp(h, 18, 19.5)).toFixed(3));

    const W = window.innerWidth, H = window.innerHeight;
    const p = Math.min(1, Math.max(0, (h - 6) / 12.6));
    const elev = Math.sin(Math.PI * p);
    sun.style.transform = `translate(${f(W * (0.86 + 0.08 * p) - 26)}px, ${f(H * (0.7 - 0.56 * elev) - 26)}px)`;
    sun.style.opacity = (1 - ramp(h, 18, 18.7)).toFixed(3);
    const q = ramp(h, 18.8, 21);
    moon.style.transform = `translate(${f(W * (0.9 - 0.03 * q) - 17)}px, ${f(H * (0.45 - 0.3 * q) - 17)}px)`;
    moon.style.opacity = ramp(h, 18.8, 19.7).toFixed(3);

    document.body.classList.toggle("is-night", h >= 19);
  }

  // Hours are pinned to elements: data-hour is the time when that element's top reaches mid-screen
  const anchors = [...document.querySelectorAll("[data-hour]")];
  let marks = [];
  function measure() {
    const H = window.innerHeight;
    marks = anchors.map((a, i) => ({
      y: i === 0 ? H * 0.5 : a.getBoundingClientRect().top + window.scrollY,
      h: Number(a.dataset.hour),
    }));
  }
  function hourNow() {
    const probe = window.scrollY + window.innerHeight * 0.5;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) return 21;
    if (probe <= marks[0].y) return marks[0].h;
    for (let i = 0; i < marks.length - 1; i++) {
      if (probe < marks[i + 1].y) return marks[i].h + (marks[i + 1].h - marks[i].h) * ((probe - marks[i].y) / (marks[i + 1].y - marks[i].y));
    }
    return marks[marks.length - 1].h;
  }

  // ---------- Nav + scroll ----------
  const nav = document.getElementById("nav");
  let ticking = false;
  function frame() {
    ticking = false;
    nav.classList.toggle("scrolled", window.scrollY > 40);
    paint(hourNow());
    trailProgress();
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { fitHero(); measure(); onScroll(); });
  window.addEventListener("load", () => { measure(); onScroll(); });

  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    })
  );

  // ---------- Interactions ----------
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Cursor parallax on the scenes, and a little "wind" in the prayer flags when the mouse moves fast
  if (finePointer && !reduceMotion) {
    const lys = [...document.querySelectorAll(".scene .ly")];
    let mx = 0, my = 0, lastX = 0, lastY = 0, gust = 1, raf = 0;
    const apply = () => {
      raf = 0;
      lys.forEach((l) => {
        const d = Number(l.dataset.d);
        l.style.transform = `translate(${f(-mx * d)}px, ${f(-my * d * 0.35)}px)`;
      });
      gust = Math.max(1, gust * 0.94);
      root.setProperty("--gust", gust.toFixed(2));
      if (gust > 1.02) raf = requestAnimationFrame(apply);
    };
    window.addEventListener("mousemove", (e) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
      const speed = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX; lastY = e.clientY;
      gust = Math.min(3, gust + speed / 220);
      if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });
  }

  // Project cards are carved Newari windows (aakhi jhyal): add the frame pieces to each card
  const JHYAL = ["panel", "pil l", "pil r", "jamb l", "jamb r", "arch", "spand l", "spand r", "peak",
    "head", "lintel", "teeth", "crest", "ledge", "scroll", "lotus", "petal", "mould", "dia", "sill"];
  document.querySelectorAll(".project").forEach((card) => {
    const jh = document.createElement("div");
    jh.className = "jh";
    jh.setAttribute("aria-hidden", "true");
    jh.innerHTML = JHYAL.map((n) => `<i class="jh-${n}"></i>`).join("");
    card.prepend(jh);
  });

  // Skills: each group has a prayer wheel. It turns slowly, faster while hovered, gets a push
  // when you scroll past, and spins with momentum when clicked or tapped.
  (function () {
    const groups = [...document.querySelectorAll(".skill-group")];
    if (!groups.length) return;
    const MANTRA = "ॐ मणि पद्मे हुँ";
    const wheels = groups.map((g) => {
      const w = document.createElement("div");
      w.className = "wheel";
      w.setAttribute("role", "button");
      w.setAttribute("tabindex", "0");
      w.setAttribute("aria-label", "Spin the prayer wheel");
      w.innerHTML = '<span class="wheel-axle"></span><span class="wheel-beam"></span><span class="wheel-sill"></span>' +
        '<span class="wheel-bot"></span><span class="wheel-drum"><span class="wheel-band">' +
        `<span>${MANTRA}</span>`.repeat(6) + '</span><span class="wheel-shade"></span></span><span class="wheel-top"></span>';
      g.prepend(w);
      return { el: w, band: w.querySelector(".wheel-band"), x: Math.random() * 100, v: 0, hover: false, loop: 0 };
    });
    if (reduceMotion) return;

    const IDLE = 9, HOVER = 70; // px per second
    wheels.forEach((wh) => {
      wh.loop = wh.band.firstElementChild.offsetWidth || 120;
      const spin = () => { wh.v = Math.max(wh.v, 0) + 520; kick(); };
      wh.el.addEventListener("pointerenter", () => { wh.hover = true; kick(); });
      wh.el.addEventListener("pointerleave", () => { wh.hover = false; });
      wh.el.addEventListener("click", spin);
      wh.el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); spin(); } });
    });

    let visible = false, raf = 0, last = 0, lastY = window.scrollY;
    const kick = () => { if (visible && !raf) { last = 0; raf = requestAnimationFrame(tick); } };
    function tick(now) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      wheels.forEach((wh) => {
        const base = wh.hover ? HOVER : IDLE;
        wh.v += (base - wh.v) * (1 - Math.exp(-dt / (wh.v > base ? 1.4 : 0.35))); // momentum, then settle
        wh.x = (wh.x + wh.v * dt) % wh.loop;
        wh.band.style.transform = `translate3d(${(-wh.x).toFixed(2)}px, 0, 0)`;
      });
      raf = visible ? requestAnimationFrame(tick) : 0;
    }
    const sec = document.getElementById("skills");
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(sec);
    window.addEventListener("scroll", () => {
      const dy = Math.abs(window.scrollY - lastY);
      lastY = window.scrollY;
      if (visible) wheels.forEach((wh) => { wh.v = Math.min(400, wh.v + dy * 0.6); });
    }, { passive: true });
  })();

  // Education: a brass lamp beside each entry; its wick lights as the entry comes into view
  (function () {
    const rows = [...document.querySelectorAll(".edu-row")];
    if (!rows.length) return;
    const defs = el("svg", { width: 0, height: 0, "aria-hidden": "true", style: "position:absolute" }, document.body);
    const d = el("defs", {}, defs);
    const brass = el("linearGradient", { id: "lampBrass", x1: 0, x2: 1, y1: 0, y2: 0 }, d);
    [["0", "#8a5a22"], [".35", "#d9a650"], [".5", "#f5d898"], [".7", "#c58b3a"], ["1", "#7a4b1a"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, brass));
    const glow = el("radialGradient", { id: "lampGlow" }, d);
    [["0", "#ffd58a", ".9"], [".5", "#ffb85c", ".35"], ["1", "#ffb85c", "0"]].forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, glow));

    rows.forEach((row) => {
      const svg = el("svg", { class: "lamp", viewBox: "0 0 40 66", "aria-hidden": "true" });
      el("circle", { class: "glow", cx: 20, cy: 17, r: 17, fill: "url(#lampGlow)" }, svg);
      const fl = el("g", { class: "flame" }, svg);
      const fk = el("g", { class: "flicker" }, fl);
      el("path", { d: "M20 5 C24 11 25.5 16 20 23.5 C14.5 16 16 11 20 5Z", fill: "#ffc861" }, fk);
      el("path", { d: "M20 11.5 C22 14.5 22.2 18 20 22 C17.8 18 18 14.5 20 11.5Z", fill: "#fff4cf" }, fk);
      el("rect", { x: 19.3, y: 22.5, width: 1.4, height: 3.4, rx: .6, fill: "#5a3a1a" }, svg);
      el("path", { d: "M6 25.5 H34 Q32.5 33.5 20 34.5 Q7.5 33.5 6 25.5Z", fill: "url(#lampBrass)" }, svg);
      el("path", { d: "M6 25.5 H34", stroke: "#f5d898", "stroke-width": .8 }, svg);
      el("rect", { x: 18, y: 34, width: 4, height: 18, fill: "url(#lampBrass)" }, svg);
      el("ellipse", { cx: 20, cy: 41, rx: 4.6, ry: 2.2, fill: "url(#lampBrass)" }, svg);
      el("path", { d: "M12 58 Q14 51.5 20 51.5 Q26 51.5 28 58Z", fill: "url(#lampBrass)" }, svg);
      el("ellipse", { cx: 20, cy: 58.4, rx: 10.5, ry: 2.6, fill: "url(#lampBrass)" }, svg);
      row.prepend(svg);
    });

    if (reduceMotion) { rows.forEach((r) => r.classList.add("lit")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const i = rows.indexOf(e.target);
        setTimeout(() => e.target.classList.add("lit"), 180 + (i % 2) * 160);
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -22% 0px", threshold: 0.6 });
    rows.forEach((r) => io.observe(r));
  })();

  // Experience: the scroll unrolls as you read. The roll stays a little ahead of where you are.
  // Only transforms change while it moves, so the browser can animate it without repainting.
  (function () {
    const scroll = document.getElementById("expScroll");
    if (!scroll) return;
    const body = scroll.querySelector(".scroll-body");
    const paper = scroll.querySelector(".scroll-paper");
    const setH = () => scroll.style.setProperty("--h", `${paper.offsetHeight}px`);
    setH();
    new ResizeObserver(setH).observe(paper);
    if (reduceMotion) { scroll.style.setProperty("--open", 1); return; }

    const MIN = 0.06;      // rolled up, a strip of paper still shows
    const TAU = 0.16;      // seconds to cover ~63% of the remaining distance
    let cur = MIN, target = MIN, last = 0, raf = 0;
    const want = () => {
      const r = body.getBoundingClientRect();
      const edge = window.innerHeight * 0.86; // where the roll sits on screen while unrolling
      return Math.min(1, Math.max(MIN, (edge - r.top) / paper.offsetHeight));
    };
    const step = (now) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      cur += (target - cur) * (1 - Math.exp(-dt / TAU));
      if (Math.abs(target - cur) < 0.0008) cur = target;
      scroll.style.setProperty("--open", cur.toFixed(4));
      raf = cur === target ? 0 : requestAnimationFrame(step);
      if (!raf) last = 0;
    };
    const update = () => {
      target = Math.max(target, want()); // once unrolled, it stays open
      if (!raf && cur !== target) raf = requestAnimationFrame(step);
    };
    scroll.style.setProperty("--open", cur);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  })();

  // Experience: the line fills in as you read down
  const trail = document.querySelector(".trail");
  const trailItems = [...document.querySelectorAll(".trail-item")];
  function trailProgress() {
    const r = trail.getBoundingClientRect();
    const mid = window.innerHeight * 0.55;
    trail.style.setProperty("--p", Math.min(1, Math.max(0, (mid - r.top) / r.height)).toFixed(3));
    trailItems.forEach((it) => it.classList.toggle("passed", it.getBoundingClientRect().top + 14 < mid));
  }

  // Nav: highlight the section you're in
  const navLinks = [...document.querySelectorAll(".nav-links a")];
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${e.target.id}`));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section[id]").forEach((sec) => spy.observe(sec));

  // Contact: copy email
  const toast = document.getElementById("toast");
  let toastT;
  document.querySelectorAll("[data-copy]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); toast.textContent = "Email copied"; }
      catch { toast.textContent = btn.dataset.copy; }
      toast.classList.add("show");
      clearTimeout(toastT);
      toastT = setTimeout(() => toast.classList.remove("show"), 1800);
    })
  );

  // Morning birds: two loose flocks drifting across the hero sky
  (function () {
    const box = document.getElementById("birds");
    if (!box || reduceMotion) return;
    const rand = rng(44);
    [[0.24, 70, 0], [0.4, 92, -38]].forEach(([band, dur, offset]) => {
      const count = 4 + Math.floor(rand() * 3);
      for (let i = 0; i < count; i++) {
        const b = document.createElement("span");
        b.className = "bird";
        const size = 0.7 + rand() * 0.5;
        b.style.top = `${((band + (rand() - 0.5) * 0.07) * 100).toFixed(1)}%`;
        b.style.animationDuration = `${dur}s`;
        b.style.animationDelay = `${(offset - i * 1.6 - rand() * 1.2).toFixed(2)}s`;
        b.innerHTML =
          `<span class="bird-bob" style="animation-delay:${(-rand() * 4).toFixed(2)}s">` +
          `<svg viewBox="0 0 16 8" style="width:${f(14 * size)}px;height:${f(7 * size)}px;animation-duration:${(0.42 + rand() * 0.25).toFixed(2)}s;animation-delay:${(-rand()).toFixed(2)}s">` +
          `<path d="M0 5 Q4 0 8 5 Q12 0 16 5"/></svg></span>`;
        box.appendChild(b);
      }
    });
  })();

  // Footer: its own starfield, with shooting stars while it's on screen
  (function () {
    const footer = document.querySelector(".footer");
    const svg = document.getElementById("footerStars");
    if (!footer || !svg) return;
    const rand = rng(91);
    svg.setAttribute("viewBox", "0 0 1000 200");
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    for (let i = 0; i < 70; i++) {
      const c = el("circle", { cx: f(rand() * 1000), cy: f(rand() * 200), r: (0.4 + rand() * 0.9).toFixed(2) }, svg);
      const o = 0.2 + rand() * 0.6;
      c.style.setProperty("--o", o.toFixed(2));
      c.style.opacity = o.toFixed(2);
      c.style.animationDelay = `${(-rand() * 4).toFixed(2)}s`;
      c.style.animationDuration = `${(3 + rand() * 4).toFixed(2)}s`;
    }
    if (reduceMotion) return;
    let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(footer);
    const shoot = () => {
      if (visible && !document.hidden) {
        const s = document.createElement("span");
        s.className = "shooting";
        s.style.left = `${35 + Math.random() * 60}%`;
        s.style.top = `${5 + Math.random() * 35}%`;
        s.style.width = `${90 + Math.random() * 80}px`;
        footer.appendChild(s);
        setTimeout(() => s.remove(), 1400);
      }
      setTimeout(shoot, 2200 + Math.random() * 3800);
    };
    setTimeout(shoot, 1500);
  })();

  // ---------- Reveal on scroll ----------
  if (reduceMotion) {
    document.querySelectorAll(".reveal").forEach((n) => n.classList.add("in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const sibs = [...e.target.parentElement.querySelectorAll(":scope > .reveal")];
          e.target.style.transitionDelay = `${Math.max(0, sibs.indexOf(e.target)) * 90}ms`;
          e.target.classList.add("in");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    document.querySelectorAll(".reveal").forEach((n) => io.observe(n));
  }

  measure();
  frame();

  document.getElementById("year").textContent = new Date().getFullYear();
})();
