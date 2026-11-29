/* Kartu Panitia Ujian — desain kartu (SVG), ekspor JPG & PDF tanpa pustaka luar.
 * Semua desain digambar sendiri dari bentuk dasar (bintang, garis, blok warna). */
(function (root) {
  'use strict';
  const X = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const F_DISP = "'Unbounded', 'Arial Black', sans-serif", F_TEXT = "'Plus Jakarta Sans', Arial, sans-serif";

  // ukuran kartu = ukuran DALAM plastik ID card (agar pas dimasukkan ke holder)
  const SIZES = [
    { id: 'pb1', g: 'Plastik ID card tegak (seri B)', label: 'B1 — 5,5 × 8,5 cm (plastik 6,5 × 10,2 cm)', w: 55, h: 85 },
    { id: 'pb2', g: 'Plastik ID card tegak (seri B)', label: 'B2 — 6,5 × 10,5 cm (plastik 7,9 × 12,6 cm)', w: 65, h: 105 },
    { id: 'pb3', g: 'Plastik ID card tegak (seri B)', label: 'B3 — 8 × 10,5 cm (plastik 9,5 × 12,6 cm)', w: 80, h: 105 },
    { id: 'pb4', g: 'Plastik ID card tegak (seri B)', label: 'B4 — 9 × 13 cm (plastik 10,6 × 15,5 cm)', w: 90, h: 130 },
    { id: 'pa1', g: 'Plastik ID card mendatar (seri A)', label: 'A1 — 9 × 5,5 cm (plastik 9,9 × 6,8 cm)', w: 90, h: 55 },
    { id: 'pa2', g: 'Plastik ID card mendatar (seri A)', label: 'A2 — 9,5 × 6,5 cm (plastik 10,6 × 8,2 cm)', w: 95, h: 65 },
    { id: 'pa3', g: 'Plastik ID card mendatar (seri A)', label: 'A3 — 10 × 8 cm (plastik 11,5 × 9,2 cm)', w: 100, h: 80 },
    { id: 'id', g: 'Kartu PVC / lainnya', label: 'ID Card PVC tegak (5,4 × 8,6 cm)', w: 54, h: 86 },
    { id: 'idl', g: 'Kartu PVC / lainnya', label: 'ID Card PVC mendatar (8,6 × 5,4 cm)', w: 86, h: 54 },
    { id: 'b2', g: 'Kartu PVC / lainnya', label: 'Name tag (7 × 10 cm)', w: 70, h: 100 },
    { id: 'b3', g: 'Kartu PVC / lainnya', label: 'Name tag besar (9 × 13 cm)', w: 90, h: 130 },
    { id: 'a6', g: 'Kartu PVC / lainnya', label: 'A6 (10,5 × 14,8 cm)', w: 105, h: 148 },
    { id: 'custom', g: 'Kartu PVC / lainnya', label: 'Ukuran sendiri…', w: 60, h: 90 }
  ];

  /* ---------- bentuk dasar ---------- */
  const star = (cx, cy, ro, ri, n, rot) => {
    const p = []; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = (rot || 0) + Math.PI * i / n - Math.PI / 2; p.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1)); }
    return p.join(' ');
  };
  const squiggle = (x, y, w, amp, n) => { let d = `M${x},${y}`; const st = w / n; for (let i = 0; i < n; i++) d += ` q${st / 2},${(i % 2 ? amp : -amp)} ${st},0`; return d; };
  /** Teks yang otomatis dipadatkan bila terlalu panjang untuk lebarnya. */
  const K_W = { disp: 0.86, bold: 0.64, text: 0.55 };
  function txt(t, x, y, size, maxW, o) {
    o = o || {}; t = String(t || '');
    const est = t.length * size * (K_W[o.k || 'bold'] || 0.6) + (o.ls || 0) * t.length;
    const fit = maxW && est > maxW ? ` textLength="${maxW.toFixed(1)}" lengthAdjust="spacingAndGlyphs"` : '';
    const st = o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw}" stroke-linejoin="round" paint-order="stroke"` : '';
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="${o.font || F_TEXT}" font-weight="${o.w || 700}" font-size="${size.toFixed(1)}" fill="${o.fill || '#000'}" text-anchor="${o.anchor || 'middle'}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}${st}${fit}>${X(t)}</text>`;
  }
  function tag(t, cx, cy, size, bg, fg, rot, maxW, o) {
    o = o || {};
    const w = Math.min(maxW || 1e9, String(t).length * size * 0.66 + size * 1.6), h = size * 1.75;
    return `<g transform="rotate(${rot || 0} ${cx.toFixed(1)} ${cy.toFixed(1)})"><rect x="${(cx - w / 2).toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${o.rx || 0}" fill="${bg}"/>${txt(t, cx, cy + size * 0.36, size, w - size * 1.1, { fill: fg, w: 800, font: o.font })}</g>`;
  }
  const photoBox = (d, x, y, w, h, shape, clipId, ph) => {
    const clip = shape === 'circle' ? `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${Math.min(w, h) / 2}"/>` : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${shape === 'round' ? Math.min(w, h) * 0.08 : 0}"/>`;
    const img = d.photo ? `<image href="${d.photo}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/>`
      : `<g clip-path="url(#${clipId})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ph || '#d9d9d9'}"/><circle cx="${x + w / 2}" cy="${y + h * 0.4}" r="${Math.min(w, h) * 0.2}" fill="#ffffff" opacity=".75"/><ellipse cx="${x + w / 2}" cy="${y + h * 0.98}" rx="${w * 0.36}" ry="${h * 0.32}" fill="#ffffff" opacity=".75"/></g>`;
    return { defs: `<clipPath id="${clipId}">${clip}</clipPath>`, svg: img };
  };

  /* ---------- tema ---------- */
  const THEMES = {
    retro: { name: 'Retro Pop', desc: 'Krem, blok merah-biru, bintang meledak', accent: '#c0392b', accent2: '#2f73b8', bg: '#f5ead5', photo: 'rect' },
    navy: { name: 'Elegan Navy', desc: 'Biru tua & emas, foto bundar', accent: '#d4af37', accent2: '#16254f', bg: '#111d42', photo: 'circle' },
    ceria: { name: 'Ceria Gradasi', desc: 'Ungu-merah muda-jingga, konfeti', accent: '#7c3aed', accent2: '#f97316', bg: '#7c3aed', photo: 'round' },
    resmi: { name: 'Resmi Sekolah', desc: 'Putih dengan pita warna & logo', accent: '#15803d', accent2: '#0f5132', bg: '#ffffff', photo: 'rect' },
    minimal: { name: 'Minimalis', desc: 'Bersih, hitam-putih + 1 aksen', accent: '#111827', accent2: '#f59e0b', bg: '#ffffff', photo: 'round' }
  };
  /* ---------- desain tambahan (resep: latar, warna, bingkai foto, gaya nama) ---------- */
  const rnd = i => Math.abs((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1);
  const GEN = {
    neon: {
      dark: true, school: '#f472b6', event: '#e0e7ff', footer: '#a5b4fc', nip: '#c7d2fe', ph: '#1e1b4b',
      bg: c => {
        let defs = `<radialGradient id="n1${c.uid}" cx=".15" cy=".1" r=".7"><stop offset="0" stop-color="${c.A}" stop-opacity=".45"/><stop offset="1" stop-color="${c.A}" stop-opacity="0"/></radialGradient><radialGradient id="n2${c.uid}" cx=".9" cy=".95" r=".7"><stop offset="0" stop-color="${c.B}" stop-opacity=".5"/><stop offset="1" stop-color="${c.B}" stop-opacity="0"/></radialGradient><linearGradient id="t${c.uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.A}"/><stop offset="1" stop-color="${c.B}"/></linearGradient>`;
        let back = `<rect width="${c.W}" height="${c.H}" fill="#0a0a1f"/><rect width="${c.W}" height="${c.H}" fill="url(#n1${c.uid})"/><rect width="${c.W}" height="${c.H}" fill="url(#n2${c.uid})"/>`;
        const hy = c.H * 0.78;
        for (let i = 0; i <= 12; i++) { const x = c.W * i / 12; back += `<line x1="${c.W / 2 + (x - c.W / 2) * 0.25}" y1="${hy}" x2="${x}" y2="${c.H}" stroke="${c.A}" stroke-opacity=".18" stroke-width="${0.35 * c.u}"/>`; }
        for (let k = 0; k < 6; k++) { const yy = hy + (c.H - hy) * Math.pow(k / 6, 1.6); back += `<line x1="0" y1="${yy}" x2="${c.W}" y2="${yy}" stroke="${c.B}" stroke-opacity=".16" stroke-width="${0.35 * c.u}"/>`; }
        back += `<rect x="${c.pad * 0.4}" y="${c.pad * 0.4}" width="${c.W - c.pad * 0.8}" height="${c.H - c.pad * 0.8}" rx="${3 * c.u}" fill="none" stroke="url(#t${c.uid})" stroke-width="${0.6 * c.u}"/>`;
        return { defs, back };
      },
      title: c => ({ fill: `url(#t${c.uid})` }),
      frame: (c, x, y, w, h) => `<rect x="${x - 1.8 * c.u}" y="${y - 1.8 * c.u}" width="${w + 3.6 * c.u}" height="${h + 3.6 * c.u}" rx="${Math.min(w, h) * 0.12}" fill="none" stroke="${c.B}" stroke-opacity=".55" stroke-width="${0.5 * c.u}"/><rect x="${x - 0.8 * c.u}" y="${y - 0.8 * c.u}" width="${w + 1.6 * c.u}" height="${h + 1.6 * c.u}" rx="${Math.min(w, h) * 0.1}" fill="${c.A}"/>`,
      role: c => [c.B, '#0a0a1f', 0, 1], name: c => ({ mode: 'underline', color: '#ffffff', line: `url(#t${c.uid})` })
    },
    sporty: {
      dark: false, school: null, event: null, footer: '#6b7280', nip: '#374151', ph: '#e5e7eb', eventTag: c => [c.A, '#ffffff'],
      bg: c => ({ back: `<rect width="${c.W}" height="${c.H}" fill="#ffffff"/>`
        + `<polygon points="0,0 ${c.W * 0.62},0 ${c.W * 0.22},${c.H * 0.2} 0,${c.H * 0.2}" fill="${c.B}" opacity=".07"/>`
        + (c.land ? `<polygon points="${c.W},${c.H * 0.68} ${c.W},${c.H} ${c.W * 0.8},${c.H}" fill="${c.B}"/><polygon points="${c.W},${c.H * 0.74} ${c.W},${c.H * 0.82} ${c.W * 0.84},${c.H * 1.02} ${c.W * 0.79},${c.H * 1.02}" fill="${c.A}"/>`
          : `<polygon points="${c.W},${c.H * 0.6} ${c.W},${c.H} ${c.W * 0.45},${c.H}" fill="${c.B}"/><polygon points="${c.W},${c.H * 0.66} ${c.W},${c.H * 0.73} ${c.W * 0.4},${c.H * 1.04} ${c.W * 0.3},${c.H * 1.04}" fill="${c.A}"/>`)
        + `<rect x="0" y="0" width="${1.6 * c.u}" height="${c.H}" fill="${c.A}"/>` }),
      schoolC: c => c.A, title: c => ({ fill: c.B }),
      frame: (c, x, y, w, h) => `<rect x="${x + 1.6 * c.u}" y="${y + 1.6 * c.u}" width="${w}" height="${h}" fill="${c.A}"/><rect x="${x - 0.8 * c.u}" y="${y - 0.8 * c.u}" width="${w + 1.6 * c.u}" height="${h + 1.6 * c.u}" fill="${c.B}"/>`,
      role: c => [c.B, '#ffffff', -3, 0], name: c => ({ mode: 'bar', bg: c.A, color: '#ffffff', disp: true })
    },
    batik: {
      dark: false, school: null, event: '#5b3a1e', footer: '#7c5a3a', nip: '#5b3a1e', ph: '#e8dccb',
      bg: c => {
        let back = `<rect width="${c.W}" height="${c.H}" fill="#f6efe2"/>`;
        const st = 9 * c.u;
        for (let yy = st / 2; yy < c.H; yy += st) for (let xx = st / 2; xx < c.W; xx += st) {
          const r = st * 0.22;
          back += `<g opacity=".11" fill="${c.A}"><ellipse cx="${xx - r}" cy="${yy}" rx="${r}" ry="${r * 0.55}"/><ellipse cx="${xx + r}" cy="${yy}" rx="${r}" ry="${r * 0.55}"/><ellipse cx="${xx}" cy="${yy - r}" rx="${r * 0.55}" ry="${r}"/><ellipse cx="${xx}" cy="${yy + r}" rx="${r * 0.55}" ry="${r}"/></g>`;
        }
        const bh = 3.2 * c.u;
        back += `<rect width="${c.W}" height="${bh}" fill="${c.A}"/><rect y="${c.H - bh}" width="${c.W}" height="${bh}" fill="${c.A}"/>`;
        for (let xx = bh / 2; xx < c.W; xx += bh * 1.3) back += `<polygon points="${xx},${bh * 0.2} ${xx + bh * 0.3},${bh / 2} ${xx},${bh * 0.8} ${xx - bh * 0.3},${bh / 2}" fill="${c.B}"/><polygon points="${xx},${c.H - bh * 0.8} ${xx + bh * 0.3},${c.H - bh / 2} ${xx},${c.H - bh * 0.2} ${xx - bh * 0.3},${c.H - bh / 2}" fill="${c.B}"/>`;
        return { back };
      },
      schoolC: c => c.A, title: c => ({ fill: c.A }),
      frame: (c, x, y, w, h) => `<rect x="${x - 1.6 * c.u}" y="${y - 1.6 * c.u}" width="${w + 3.2 * c.u}" height="${h + 3.2 * c.u}" rx="${Math.min(w, h) * 0.1}" fill="${c.A}"/><rect x="${x - 0.7 * c.u}" y="${y - 0.7 * c.u}" width="${w + 1.4 * c.u}" height="${h + 1.4 * c.u}" rx="${Math.min(w, h) * 0.09}" fill="${c.B}"/>`,
      role: c => [c.B, '#ffffff', 0, 1], name: c => ({ mode: 'text', color: c.A })
    },
    wisuda: {
      dark: true, school: '#f5e6c8', event: '#f5e6c8', footer: '#e9d6b0', nip: '#f1dfc0', ph: '#4a1220',
      bg: c => {
        const defs = `<linearGradient id="w${c.uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b1325"/><stop offset="1" stop-color="#2a0710"/></linearGradient>`;
        const m = c.pad * 0.5, L = 7 * c.u;
        let back = `<rect width="${c.W}" height="${c.H}" fill="url(#w${c.uid})"/>`;
        [[m, m, 1, 1], [c.W - m, m, -1, 1], [m, c.H - m, 1, -1], [c.W - m, c.H - m, -1, -1]].forEach(([x, y, sx, sy]) => {
          back += `<path d="M${x},${y + sy * L} L${x},${y} L${x + sx * L},${y}" fill="none" stroke="${c.A}" stroke-width="${0.7 * c.u}"/><circle cx="${x + sx * 1.6 * c.u}" cy="${y + sy * 1.6 * c.u}" r="${0.55 * c.u}" fill="${c.A}"/>`;
        });
        return { defs, back };
      },
      title: c => ({ fill: c.A }),
      frame: (c, x, y, w, h) => {
        const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2 + 2.6 * c.u;
        let s = `<circle cx="${cx}" cy="${cy}" r="${Math.min(w, h) / 2 + 1 * c.u}" fill="none" stroke="${c.A}" stroke-width="${0.8 * c.u}"/>`;
        // ranting daun di kiri & kanan foto
        for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
          const a = Math.PI / 2 + side * (0.35 + i * 0.25), lx = cx + Math.cos(a) * r * -side * -1, ly = cy + Math.sin(a) * r;
          const ang = (a * 180 / Math.PI) + (side > 0 ? 0 : 180);
          s += `<ellipse cx="${(cx + side * Math.abs(Math.cos(a)) * r).toFixed(1)}" cy="${ly.toFixed(1)}" rx="${1.9 * c.u}" ry="${0.8 * c.u}" fill="${c.A}" transform="rotate(${(side * (i * 14 - 50)).toFixed(1)} ${(cx + side * Math.abs(Math.cos(a)) * r).toFixed(1)} ${ly.toFixed(1)})"/>`;
        }
        return s;
      },
      role: c => [c.A, '#3b0a13', 0, 1], name: c => ({ mode: 'underline', color: '#fff7e0', line: c.A })
    },
    islami: {
      dark: true, school: '#ffffff', event: '#d1fae5', footer: '#a7f3d0', nip: '#d1fae5', ph: '#0b3b2c',
      bg: c => {
        const defs = `<linearGradient id="i${c.uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f5132"/><stop offset="1" stop-color="#053325"/></linearGradient>`;
        let back = `<rect width="${c.W}" height="${c.H}" fill="url(#i${c.uid})"/>`;
        const st = 11 * c.u, r = st * 0.3;
        for (let yy = st / 2; yy < c.H; yy += st) for (let xx = st / 2; xx < c.W; xx += st)
          back += `<g fill="none" stroke="#ffffff" stroke-opacity=".07" stroke-width="${0.35 * c.u}"><rect x="${xx - r}" y="${yy - r}" width="${2 * r}" height="${2 * r}"/><rect x="${xx - r}" y="${yy - r}" width="${2 * r}" height="${2 * r}" transform="rotate(45 ${xx} ${yy})"/></g>`;
        const mr = 4.2 * c.u, mx = c.W - c.pad * 1.6, my = c.land ? c.H - c.pad * 1.8 : c.pad * 1.6;
        back += `<circle cx="${mx}" cy="${my}" r="${mr}" fill="${c.A}"/><circle cx="${mx + mr * 0.45}" cy="${my - mr * 0.25}" r="${mr * 0.85}" fill="#0f5132"/><polygon points="${star(mx - mr * 0.15, my + mr * 0.05, 1.3 * c.u, 0.55 * c.u, 5, 0.3)}" fill="${c.A}"/>`;
        return { defs, back };
      },
      title: c => ({ fill: c.A }),
      frame: (c, x, y, w, h) => {
        const p = 1.2 * c.u, ar = (w + 2 * p) / 2;
        return `<path d="M${x - p},${y + h + p} L${x - p},${y + ar * 0.6} Q${x - p},${y - p} ${x + w / 2},${y - p - ar * 0.25} Q${x + w + p},${y - p} ${x + w + p},${y + ar * 0.6} L${x + w + p},${y + h + p} Z" fill="${c.A}"/>`;
      },
      role: c => [c.A, '#0f5132', 0, 1], name: c => ({ mode: 'pill', bg: '#ffffff', color: '#0f5132' })
    },
    pastel: {
      dark: false, school: null, event: null, footer: '#6b7280', nip: '#4b5563', ph: '#fde2f0', greet: true, eventTag: () => ['#fef08a', '#374151'],
      bg: c => ({ back: `<rect width="${c.W}" height="${c.H}" fill="#fff8f1"/>`
        + `<circle cx="${c.W * 0.05}" cy="${c.H * 0.06}" r="${16 * c.u}" fill="#fbcfe8"/><circle cx="${c.W * 0.98}" cy="${c.H * 0.3}" r="${12 * c.u}" fill="#bfdbfe"/>`
        + `<circle cx="${c.W * 0.02}" cy="${c.H * 0.78}" r="${10 * c.u}" fill="#bbf7d0"/><circle cx="${c.W * 0.92}" cy="${c.H * 1.0}" r="${15 * c.u}" fill="#fef08a"/>`
        + [0, 1, 2, 3, 4, 5].map(i => `<polygon points="${star(c.W * (0.1 + rnd(i) * 0.8), c.H * (0.05 + rnd(i + 9) * 0.9), 1.4 * c.u, 0.6 * c.u, 5, 0)}" fill="${['#f472b6', '#60a5fa', '#34d399', '#fbbf24'][i % 4]}" opacity=".7"/>`).join('') }),
      schoolC: c => c.B, title: c => ({ fill: c.A, stroke: '#ffffff', sw: 1.8 * c.u }),
      frame: (c, x, y, w, h) => `<rect x="${x + 1.4 * c.u}" y="${y + 1.4 * c.u}" width="${w}" height="${h}" rx="${Math.min(w, h) * 0.14}" fill="#c7d2fe"/><rect x="${x - 1.1 * c.u}" y="${y - 1.1 * c.u}" width="${w + 2.2 * c.u}" height="${h + 2.2 * c.u}" rx="${Math.min(w, h) * 0.14}" fill="#ffffff"/>`,
      role: c => [c.B, '#ffffff', -3, 1], name: c => ({ mode: 'pill', bg: c.B, color: '#ffffff' })
    },
    tech: {
      dark: true, school: null, event: '#cbd5e1', footer: '#64748b', nip: '#94a3b8', ph: '#0f2440',
      bg: c => {
        const defs = `<linearGradient id="k${c.uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1220"/><stop offset="1" stop-color="#0f2a4a"/></linearGradient><linearGradient id="t${c.uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.A}"/><stop offset="1" stop-color="${c.B}"/></linearGradient>`;
        let back = `<rect width="${c.W}" height="${c.H}" fill="url(#k${c.uid})"/>`;
        for (let i = 0; i < 14; i++) {
          const x0 = rnd(i) * c.W, y0 = rnd(i + 31) * c.H, l1 = (4 + rnd(i + 7) * 10) * c.u, l2 = (3 + rnd(i + 3) * 8) * c.u, dx = rnd(i + 5) > 0.5 ? 1 : -1;
          back += `<path d="M${x0},${y0} h${dx * l1} l${dx * l2 * 0.6},${l2 * 0.6} v${l2}" fill="none" stroke="${i % 3 ? c.A : c.B}" stroke-opacity=".22" stroke-width="${0.35 * c.u}"/><circle cx="${x0}" cy="${y0}" r="${0.6 * c.u}" fill="${i % 3 ? c.A : c.B}" opacity=".4"/><circle cx="${x0 + dx * (l1 + l2 * 0.6)}" cy="${y0 + l2 * 1.6}" r="${0.6 * c.u}" fill="none" stroke="${c.A}" stroke-opacity=".5" stroke-width="${0.3 * c.u}"/>`;
        }
        return { defs, back };
      },
      schoolC: c => c.A, title: c => ({ fill: `url(#t${c.uid})` }),
      frame: (c, x, y, w, h) => {
        const L = Math.min(w, h) * 0.18, g = 1.4 * c.u, sw = 0.7 * c.u;
        const k = (px, py, sx, sy) => `<path d="M${px},${py + sy * L} L${px},${py} L${px + sx * L},${py}" fill="none" stroke="${c.A}" stroke-width="${sw}"/>`;
        return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${c.A}" stroke-opacity=".35" stroke-width="${0.3 * c.u}"/>` + k(x - g, y - g, 1, 1) + k(x + w + g, y - g, -1, 1) + k(x - g, y + h + g, 1, -1) + k(x + w + g, y + h + g, -1, -1);
      },
      role: c => [c.A, '#0b1220', 0, 0], name: c => ({ mode: 'text', color: '#ffffff' })
    },
    merahputih: {
      dark: false, school: '#111827', event: null, footer: '#6b7280', nip: '#374151', ph: '#f3f4f6', eventTag: c => [c.A, '#ffffff'],
      bg: c => {
        const wv = (y0, amp, fill, flip) => { let d = `M0,${y0}`; const n = 4, st = c.W / n; for (let i = 0; i < n; i++) d += ` q${st / 2},${(i % 2 ? amp : -amp)} ${st},0`; return `<path d="${d} V${flip ? c.H : 0} H0 Z" fill="${fill}"/>`; };
        return { back: `<rect width="${c.W}" height="${c.H}" fill="#ffffff"/>` + wv(c.H * 0.055, 2.2 * c.u, c.A, false) + wv(c.H * 0.94, 2.2 * c.u, c.A, true) + wv(c.H * 0.965, 1.6 * c.u, c.B, true)
          + [0, 1, 2].map(i => `<polygon points="${star(c.pad * 0.9 + i * 3.4 * c.u, c.H * 0.9 - i * 0.9 * c.u, 1.3 * c.u, 0.55 * c.u, 5, 0)}" fill="${c.A}" opacity=".8"/>`).join('') };
      },
      title: c => ({ fill: c.A }),
      frame: (c, x, y, w, h) => `<rect x="${x - 1.4 * c.u}" y="${y - 1.4 * c.u}" width="${w + 2.8 * c.u}" height="${h / 2 + 1.4 * c.u}" fill="${c.A}"/><rect x="${x - 1.4 * c.u}" y="${y + h / 2}" width="${w + 2.8 * c.u}" height="${h / 2 + 1.4 * c.u}" fill="#e5e7eb"/>`,
      role: c => [c.A, '#ffffff', 0, 1], name: c => ({ mode: 'bar', bg: c.A, color: '#ffffff', disp: true })
    }
  };
  Object.assign(THEMES, {
    neon: { name: 'Neon Malam', desc: 'Lomba, pentas seni, konser', accent: '#22d3ee', accent2: '#f472b6', photo: 'round', g: GEN.neon },
    sporty: { name: 'Sporty', desc: 'Olahraga, class meeting, lomba', accent: '#f97316', accent2: '#111827', photo: 'rect', g: GEN.sporty },
    batik: { name: 'Batik Nusantara', desc: 'Acara budaya, HUT sekolah, resmi', accent: '#7c3f12', accent2: '#c58b2a', photo: 'round', g: GEN.batik },
    wisuda: { name: 'Wisuda Emas', desc: 'Wisuda, perpisahan, penghargaan', accent: '#e5c158', accent2: '#6b1325', photo: 'circle', g: GEN.wisuda },
    islami: { name: 'Hijau Islami', desc: 'PHBI, pesantren kilat, Ramadan', accent: '#f2c94c', accent2: '#0f5132', photo: 'round', g: GEN.islami },
    pastel: { name: 'Pastel Ceria', desc: 'MPLS, acara anak, hari guru', accent: '#ec4899', accent2: '#6366f1', photo: 'round', g: GEN.pastel },
    tech: { name: 'Teknologi', desc: 'Seminar, workshop, olimpiade sains', accent: '#38bdf8', accent2: '#a78bfa', photo: 'rect', g: GEN.tech },
    merahputih: { name: 'Merah Putih', desc: 'HUT RI, upacara, kemerdekaan', accent: '#dc2626', accent2: '#991b1b', photo: 'rect', g: GEN.merahputih }
  });

  /**
   * Gambar satu kartu.
   * d = { school, title ("PANITIA|UJIAN"), event, greet, footer, name, role, nip, photo, logo, showNip }
   * o = { theme, w, h (mm), accent, scale, id }
   */
  function svg(d, o) {
    const th = THEMES[o.theme] || THEMES.retro, A = o.accent || th.accent, B = th.accent2, G = th.g || null;
    const W = o.w * 10, H = o.h * 10, land = W > H, u = Math.min(W, H) / 54 * (o.scale || 1), pad = Math.min(W, H) * 0.06;
    const uid = (o.id || 'k') + Math.random().toString(36).slice(2, 7);
    let titleLines = String(d.title || '').split(/\||\n/).map(s => s.trim()).filter(Boolean).map(s => s.toUpperCase());
    if (W > H && titleLines.length > 1) titleLines = [titleLines.join(' ')];
    let defs = '', back = '', mid = '', fore = '';
    // setiap elemen bisa digeser & diperbesar: o.off = { kunci: { x, y (mm), s (skala) } }
    const drag = (k, inner, ox, oy) => {
      const v = (o.off && o.off[k]) || {}, dx = (+v.x || 0) * 10, dy = (+v.y || 0) * 10, sc = +v.s || 1;
      const scp = sc !== 1 && ox !== undefined ? `translate(${ox.toFixed(1)} ${oy.toFixed(1)}) scale(${sc}) translate(${(-ox).toFixed(1)} ${(-oy).toFixed(1)})` : '';
      return `<g class="pn-drag" data-drag="${k}" data-sc="${scp}" transform="translate(${dx.toFixed(1)} ${dy.toFixed(1)}) ${scp}">${inner}</g>`;
    };
    const name = String(d.name || 'Nama Panitia').trim() || 'Nama Panitia', role = String(d.role || '').toUpperCase();
    const nip = d.showNip && d.nip ? 'NIP. ' + d.nip : '';
    // ---- area isi ----
    // kartu mendatar: lebar foto dibatasi (maks. 36% lebar kartu) agar kolom teks tetap lega
    const psc0 = Math.max(0.5, Math.min(1.4, +o.photoScale || 1));
    const lpw = land ? Math.min((H - 2 * pad) * (th.photo === 'circle' ? 1 : 0.78), W * (th.photo === 'circle' ? 0.38 : 0.34)) * Math.min(1, psc0) : 0;
    const lpx = land && th.photo === 'circle' ? pad * 1.5 : pad;
    const col = land ? { x: lpx + lpw + pad * 1.1, w: W - lpx - lpw - pad * 2.1 } : { x: pad, w: W - 2 * pad };
    const cx = col.x + col.w / 2;
    const fsSchool = (land ? 2.8 : 3.1) * u, fsTitle = (land ? 5.6 : 7.6) * u, fsSmall = (land ? 2.6 : 2.9) * u, fsTag = (land ? 2.8 : 3.2) * u;
    // ukuran nama menyesuaikan panjang nama (nama panjang → huruf lebih kecil, bukan dipadatkan berlebihan)
    const nameStr = String(d.name || 'Nama Panitia'), nameMaxW = land ? col.w : W - pad * 1.4;
    const fsName = Math.max((land ? 4.6 : 5.4) * u * 0.6, Math.min((land ? 4.6 : 5.4) * u, nameMaxW * 0.94 / Math.max(1, nameStr.length * (o.theme === 'retro' || (G && G.name({ A, B }).disp) ? 0.8 : 0.6))));
    let y = pad + fsSchool;
    const head = [];
    // ---- latar per tema ----
    const ctx = { W, H, u, A, B, uid, pad, land };
    if (G) { const r = G.bg(ctx); defs += r.defs || ''; back += r.back; }
    else if (o.theme === 'navy') {
      defs += `<linearGradient id="g${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16285a"/><stop offset="1" stop-color="#0b1430"/></linearGradient>`;
      back += `<rect width="${W}" height="${H}" fill="url(#g${uid})"/>`;
      for (let i = -H; i < W; i += 9 * u) back += `<line x1="${i}" y1="0" x2="${i + H}" y2="${H}" stroke="#ffffff" stroke-opacity=".035" stroke-width="${1.2 * u}"/>`;
      back += `<rect x="${pad * 0.45}" y="${pad * 0.45}" width="${W - pad * 0.9}" height="${H - pad * 0.9}" fill="none" stroke="${A}" stroke-width="${0.5 * u}" rx="${2 * u}"/>`;
    } else if (o.theme === 'ceria') {
      defs += `<linearGradient id="g${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${A}"/><stop offset=".55" stop-color="#ec4899"/><stop offset="1" stop-color="${B}"/></linearGradient>`;
      back += `<rect width="${W}" height="${H}" fill="url(#g${uid})"/>`;
      const cols = ['#fde047', '#ffffff', '#22d3ee', '#a3e635'];
      for (let i = 0; i < 26; i++) { const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1, ry = (Math.sin(i * 78.233) * 12345.678) % 1; back += `<circle cx="${(Math.abs(rx) * W).toFixed(1)}" cy="${(Math.abs(ry) * H).toFixed(1)}" r="${(0.5 + (i % 3) * 0.45) * u}" fill="${cols[i % 4]}" opacity=".8"/>`; }
    } else if (o.theme === 'resmi') {
      back += `<rect width="${W}" height="${H}" fill="#ffffff"/>`;
    } else if (o.theme === 'minimal') {
      back += `<rect width="${W}" height="${H}" fill="#ffffff"/><rect x="0" y="0" width="${W}" height="${1.6 * u}" fill="${B}"/>`;
    } else {
      back += `<rect width="${W}" height="${H}" fill="${th.bg}"/>`;
      // bintang & coretan dekoratif
      const sx = land ? W * 0.985 : W * 1.0, sy = land ? H * 0.99 : -H * 0.012;
      back += `<polygon points="${star(sx, sy, 14 * u, 5.5 * u, 9, 0.2)}" fill="${B}"/><polygon points="${star(sx - 2 * u, sy + (land ? -2 : 2) * u, 7 * u, 3.2 * u, 5, 0)}" fill="#fdf4dc" stroke="#222" stroke-width="${0.35 * u}"/>`;
      back += `<path d="${squiggle(-2 * u, H * 0.56, W * 0.32, 5 * u, 4)}" fill="none" stroke="${B}" stroke-width="${1.6 * u}" stroke-linecap="round"/>`;
      back += `<polygon points="${star(W * 0.12, H * 0.67, 7 * u, 2.6 * u, 12, 0)}" fill="${A}"/>`;
    }
    // ---- kepala: sekolah + judul + acara ----
    const onDark = G ? G.dark : (o.theme === 'navy' || o.theme === 'ceria');
    if (o.theme === 'resmi') {
      const bandH = (land ? 0.3 : 0.2) * H;
      back += `<rect width="${W}" height="${bandH}" fill="${A}"/><rect y="${bandH}" width="${W}" height="${1.1 * u}" fill="${B}"/><rect y="${H - 6 * u}" width="${W}" height="${6 * u}" fill="${A}"/>`;
      const lg = bandH * 0.62, lx = land ? col.x : pad;
      if (d.logo) fore += drag('logo', `<image href="${d.logo}" x="${lx}" y="${(bandH - lg) / 2}" width="${lg}" height="${lg}" preserveAspectRatio="xMidYMid meet"/>`, lx + lg / 2, bandH / 2);
      const tx = d.logo ? lx + lg + pad * 0.6 : lx, tw = W - tx - pad;
      fore += drag('school', txt(d.school, tx, bandH * 0.36, fsSchool, tw, { fill: '#ffffff', anchor: 'start', w: 800 }), tx, bandH * 0.33);
      fore += drag('title', txt(titleLines.join(' '), tx, bandH * 0.36 + fsTitle * 0.95, fsTitle * 0.78, tw, { fill: '#ffffff', anchor: 'start', font: F_DISP, w: 900, k: 'disp' }), tx, bandH * 0.36 + fsTitle * 0.7);
      if (d.event) fore += drag('event', txt(d.event, tx, bandH * 0.36 + fsTitle * 0.95 + fsSmall * 1.35, fsSmall, tw, { fill: '#e7ffe9', anchor: 'start', w: 600, k: 'text' }), tx, bandH * 0.36 + fsTitle * 0.95 + fsSmall);
      y = bandH + pad * (land ? 0.6 : 1);
      if (d.footer) fore += drag('footer', txt(d.footer, land ? col.x + col.w / 2 : W / 2, H - 1.8 * u, fsSmall * 0.85, land ? col.w : W - 2 * pad, { fill: '#ffffff', w: 700 }), land ? col.x + col.w / 2 : W / 2, H - 2.1 * u);
    } else {
      let sx0 = land ? col.x : cx, sw0 = col.w;
      if (d.logo && o.theme !== 'retro') {
        const lg = fsSchool * (land ? 2.2 : 2.6);
        if (land) { fore += drag('logo', `<image href="${d.logo}" x="${col.x.toFixed(1)}" y="${(y - fsSchool * 1.45).toFixed(1)}" width="${lg}" height="${lg}" preserveAspectRatio="xMidYMid meet"/>`, col.x + lg / 2, y - fsSchool * 1.45 + lg / 2); sx0 = col.x + lg + fsSchool * 0.6; sw0 = col.w - lg - fsSchool * 0.6; }
        else { fore += drag('logo', `<image href="${d.logo}" x="${(cx - lg / 2).toFixed(1)}" y="${(pad * 0.9).toFixed(1)}" width="${lg}" height="${lg}" preserveAspectRatio="xMidYMid meet"/>`, cx, pad * 0.9 + lg / 2); y += lg; }
      }
      const schoolFill = G ? (G.schoolC ? G.schoolC(ctx) : G.school || (onDark ? '#ffffff' : '#374151')) : o.theme === 'retro' ? A : onDark ? (o.theme === 'navy' ? A : '#ffffff') : '#374151';
      fore += drag('school', txt(String(d.school || '').toUpperCase(), sx0, y, fsSchool, sw0, { fill: schoolFill, anchor: land ? 'start' : 'middle', w: 800, ls: 0.3 * u }), sx0, y - fsSchool * 0.35);
      y += fsSchool * 0.5;
      let titleSvg = '', ty0 = y;
      titleLines.forEach((l, i) => {
        y += fsTitle * (i ? 1.02 : 1.08);
        const titleStyle = G ? G.title(ctx) : o.theme === 'retro' ? { fill: A, stroke: '#ffffff', sw: 2.2 * u } : o.theme === 'navy' ? { fill: A } : o.theme === 'ceria' ? { fill: '#ffffff', stroke: 'rgba(0,0,0,.18)', sw: 1.2 * u } : { fill: A };
        titleSvg += txt(l, land ? col.x : cx, y, fsTitle, col.w, Object.assign({ anchor: land ? 'start' : 'middle', font: F_DISP, w: 900, k: 'disp' }, titleStyle));
      });
      fore += drag('title', titleSvg, land ? col.x : cx, (ty0 + y) / 2);
      if (d.event) {
        y += fsSmall * 2.1;
        const evTag = G ? (G.eventTag ? G.eventTag(ctx) : null) : o.theme === 'retro' ? ['#efe56a', '#1f2937'] : null;
        if (evTag) fore += drag('event', tag(d.event, land ? col.x + Math.min(col.w, d.event.length * fsSmall * 0.66 + fsSmall * 1.6) / 2 : cx, y - fsSmall * 0.4, fsSmall, evTag[0], evTag[1], -2, col.w), cx, y - fsSmall * 0.4);
        else fore += drag('event', txt(d.event, land ? col.x : cx, y, fsSmall, col.w, { fill: (G && G.event) || (onDark ? '#f8fafc' : '#4b5563'), anchor: land ? 'start' : 'middle', w: 600, k: 'text' }), land ? col.x : cx, y - fsSmall * 0.35);
      }
      y += pad * 0.7;
      if (d.footer) fore += drag('footer', txt(d.footer, land ? col.x : cx, H - pad * 1.1, fsSmall * 0.85, col.w, { fill: (G && G.footer) || (onDark ? 'rgba(255,255,255,.8)' : '#6b7280'), anchor: land ? 'start' : 'middle', w: 600, k: 'text' }), land ? col.x : cx, H - pad * 1.1 - fsSmall * 0.3);
    }
    // ---- foto ----
    const nameBarH = fsName * 1.65;
    // jabatan di antara foto & nama: pilihan 'antara', atau otomatis untuk foto bundar
    const rp = o.rolePos || 'auto';
    const roleBetween = !land && role && (rp === 'antara' || (rp === 'auto' && (th.photo === 'circle' || !!G)));
    // nama berbentuk pita/kapsul lebih tinggi: beri jarak ekstra agar tidak menutupi label jabatan
    const gnm = G ? G.name(ctx).mode : (o.theme === 'retro' ? 'bar' : o.theme === 'ceria' ? 'pill' : 'text');
    const gapRole = roleBetween ? fsTag * 1.35 + (gnm === 'bar' || gnm === 'pill' ? fsName * 1.65 * 0.45 : 0) : 0;
    const psc = Math.max(0.5, Math.min(1.4, +o.photoScale || 1));
    const bottomReserve = (d.footer ? fsSmall * 2.3 : pad * 0.6) + (nip ? fsSmall * 1.7 + (o.theme === 'navy' || (G && G.name(ctx).mode === 'underline') ? fsSmall * 0.75 : o.theme === 'ceria' ? fsName * 0.5 : 0) : 0) + nameBarH * 0.85 + gapRole;
    let px, py, pw, ph;
    if (land) { pw = lpw; ph = th.photo === 'circle' ? pw : Math.min(H - 2 * pad, pw / 0.78); px = lpx; py = (H - ph) / 2; }
    else {
      const avail = H - y - bottomReserve - pad * 0.4;
      if (th.photo === 'circle') { pw = Math.min(W * 0.6, avail * 0.92) * psc; ph = pw; }
      else { pw = Math.min(W * 0.66, avail * 0.8) * psc; ph = pw * 1.25; }
      px = (W - pw) / 2; py = y + Math.max(0, avail - ph) * 0.45;
    }
    const pb = photoBox(d, px, py, pw, ph, th.photo, 'c' + uid, G ? G.ph : o.theme === 'navy' ? '#2a3a6b' : o.theme === 'ceria' ? '#f5d0fe' : '#cfd8e3');
    defs += pb.defs;
    const pcx = px + pw / 2, pcy = py + ph / 2;
    let frame = '';
    if (G) frame = G.frame(ctx, px, py, pw, ph);
    else if (o.theme === 'retro') {
      if (!land) mid += `<polygon points="${star(px + pw * 1.0, py + ph * 0.42, 14 * u, 4.6 * u, 14, 0.1)}" fill="#efe56a" stroke="${A}" stroke-width="${0.5 * u}"/>`;
      mid = drag('photo', mid + `<rect x="${px - pw * (land ? 0.04 : 0.12)}" y="${py + ph * 0.06}" width="${pw * 0.5}" height="${ph * 0.9}" fill="#ffffff" transform="rotate(-3 ${px} ${py})"/><rect x="${px - pw * 0.03}" y="${py - ph * 0.015}" width="${pw * (land ? 1.04 : 1.08)}" height="${ph * 1.02}" fill="${B}" transform="rotate(2 ${px + pw / 2} ${py + ph / 2})"/>`, pcx, pcy);
    } else if (o.theme === 'navy') frame = `<circle cx="${px + pw / 2}" cy="${py + ph / 2}" r="${Math.min(pw, ph) / 2 + 1.6 * u}" fill="none" stroke="${A}" stroke-width="${1.1 * u}"/>`;
    else if (o.theme === 'ceria') frame = `<rect x="${px - 1.5 * u}" y="${py - 1.5 * u}" width="${pw + 3 * u}" height="${ph + 3 * u}" rx="${Math.min(pw, ph) * 0.1}" fill="#ffffff"/>`;
    else if (o.theme === 'resmi') frame = `<rect x="${px - 0.9 * u}" y="${py - 0.9 * u}" width="${pw + 1.8 * u}" height="${ph + 1.8 * u}" fill="${A}"/>`;
    else frame = `<rect x="${px - 0.6 * u}" y="${py - 0.6 * u}" width="${pw + 1.2 * u}" height="${ph + 1.2 * u}" rx="${Math.min(pw, ph) * 0.09}" fill="${A}"/>`;
    fore += drag('photo', frame + pb.svg, pcx, pcy);
    // ---- jabatan, sapaan, nama, NIP ----
    const nameW = land ? col.w : Math.min(W - pad * 1.2, Math.max(pw * 1.15, name.length * fsName * 0.66 + fsName * 1.4));
    let ny;
    const landRoleY = y + fsTag * 0.5;
    if (land) ny = (role ? landRoleY + fsTag * 0.9 : y) + nameBarH * 0.75;
    else ny = py + ph + nameBarH * 0.15 + gapRole + (th.photo === 'circle' ? fsName * 0.3 : 0);
    const nb = land ? 0.36 : null; // pada kartu mendatar teks nama selalu di tengah pita
    const nx = land ? col.x + nameW / 2 : W / 2;
    if (role && o.rolePos !== 'none') {
      const tw0 = Math.min(land ? col.w : W - pad * 2, role.length * fsTag * 0.66 + fsTag * 1.6);
      // tag jabatan selalu utuh di dalam kartu (tidak terpotong di tepi)
      let ry = land ? landRoleY : py + ph * 0.1, rx = land ? col.x + tw0 / 2 : Math.min(W - pad * 0.6 - tw0 / 2, Math.max(pad * 0.6 + tw0 / 2, px + pw * 0.08));
      if (!land && o.rolePos === 'atas') { ry = py + fsTag * 0.25; rx = W / 2; }
      if (roleBetween) { ry = py + ph + fsTag * 0.4; rx = W / 2; }
      if (!land && o.rolePos === 'bawah') { ry = py + ph * (th.photo === 'circle' ? 0.84 : 0.88); rx = W / 2; }
      const gr = G ? G.role(ctx) : null;
      const rStyle = gr ? gr : o.theme === 'retro' ? [A, '#fdf1dc', -4] : o.theme === 'navy' ? [A, '#111d42', 0] : o.theme === 'ceria' ? ['#fde047', '#3b0764', -3] : o.theme === 'resmi' ? [A, '#ffffff', 0] : [B, '#111827', 0];
      fore += drag('role', tag(role, rx, ry, fsTag, rStyle[0], rStyle[1], rStyle[2], land ? col.w : W - pad * 2, { rx: gr ? (gr[3] ? fsTag * 0.88 : 0) : o.theme === 'retro' ? 0 : fsTag * 0.88 }), rx, ry);
    }
    if (!land && d.greet && (o.theme === 'retro' || o.theme === 'ceria' || (G && G.greet))) {
      // bila jabatan di antara foto & nama, sapaan pindah ke pojok kiri atas foto agar tidak bertumpuk
      const gx = roleBetween ? Math.min(W - pad * 0.6 - fsSmall * 3.4, px + pw) : nx - nameW / 2 + fsSmall * 3.6, gy = roleBetween ? py + ph * 0.72 : ny - nameBarH * 0.72;
      fore += drag('greet', tag(String(d.greet).toUpperCase(), gx, gy, fsSmall * 0.95, '#22b8e0', '#ffffff', -4, nameW), gx, gy);
    }
    let nameSvg = '';
    const gn = G ? G.name(ctx) : null;
    if (gn) {
      const nf = gn.disp ? { font: F_DISP, w: 900, k: 'disp' } : { w: 800 };
      const nt = gn.disp ? name.toUpperCase() : name;
      if (gn.mode === 'bar') nameSvg += `<g transform="rotate(${land ? 0 : -2} ${nx} ${ny})"><rect x="${nx - nameW / 2}" y="${ny - nameBarH / 2}" width="${nameW}" height="${nameBarH}" fill="${gn.bg}"/>${txt(nt, nx, ny + fsName * 0.36, fsName, nameW - fsName, Object.assign({ fill: gn.color }, nf))}</g>`;
      else if (gn.mode === 'pill') nameSvg += `<rect x="${nx - nameW / 2}" y="${ny - nameBarH / 2}" width="${nameW}" height="${nameBarH}" rx="${nameBarH / 2}" fill="${gn.bg}"/>${txt(nt, nx, ny + fsName * 0.36, fsName, nameW - fsName, Object.assign({ fill: gn.color }, nf))}`;
      else if (gn.mode === 'underline') nameSvg += txt(nt, nx, ny + fsName * (nb || 0.85), fsName, nameW, Object.assign({ fill: gn.color }, nf)) + `<line x1="${nx - nameW * 0.3}" y1="${ny + fsName * ((nb || 0.85) + 0.5)}" x2="${nx + nameW * 0.3}" y2="${ny + fsName * ((nb || 0.85) + 0.5)}" stroke="${gn.line}" stroke-width="${0.55 * u}"/>`;
      else nameSvg += txt(nt, nx, ny + fsName * (nb || 0.9), fsName, nameW, Object.assign({ fill: gn.color }, nf));
    } else if (o.theme === 'retro') {
      nameSvg += `<polygon points="${star(nx + nameW / 2 + 1.5 * u, ny + nameBarH * 0.45, 6.5 * u, 2.3 * u, 11, 0.3)}" fill="${B}"/>`;
      nameSvg += `<g transform="rotate(-2 ${nx} ${ny})"><rect x="${nx - nameW / 2}" y="${ny - nameBarH / 2}" width="${nameW}" height="${nameBarH}" fill="${A}"/>${txt(name.toUpperCase(), nx, ny + fsName * 0.36, fsName, nameW - fsName, { fill: '#fdf1dc', font: F_DISP, w: 900, k: 'disp' })}</g>`;
    } else if (o.theme === 'navy') nameSvg += txt(name, nx, ny + fsName * (nb || 0.85), fsName, nameW, { fill: '#ffffff', w: 800 }) + `<line x1="${nx - nameW * 0.3}" y1="${ny + fsName * ((nb || 0.85) + 0.5)}" x2="${nx + nameW * 0.3}" y2="${ny + fsName * ((nb || 0.85) + 0.5)}" stroke="${A}" stroke-width="${0.5 * u}"/>`;
    else if (o.theme === 'ceria') { const off = land ? 0 : fsName * 0.5; nameSvg += `<rect x="${nx - nameW / 2}" y="${ny - nameBarH / 2 + off}" width="${nameW}" height="${nameBarH}" rx="${nameBarH / 2}" fill="#ffffff"/>${txt(name, nx, ny + off + fsName * 0.36, fsName, nameW - fsName, { fill: '#3b0764', w: 800 })}`; }
    else nameSvg += txt(name, nx, ny + fsName * (nb || 0.9), fsName, nameW, { fill: o.theme === 'resmi' ? B : '#111827', w: 800 });
    fore += drag('name', nameSvg, nx, ny + fsName * 0.4);
    // jarak NIP dari nama (garis bawah nama di Navy & kotak nama di Ceria butuh ruang lebih)
    const nipY = ny + nameBarH * 0.5 + fsSmall * 1.75 + (o.theme === 'navy' || (gn && gn.mode === 'underline') ? fsSmall * 0.75 : o.theme === 'ceria' && !land ? fsName * 0.5 : 0);
    if (nip) fore += drag('nip', txt(nip, nx, nipY, fsSmall * 0.95, nameW, { fill: (G && G.nip) || (onDark ? '#e5e7eb' : '#374151'), w: 600, k: 'text' }), nx, nipY - fsSmall * 0.3);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${o.w}mm" height="${o.h}mm"><defs>${defs}${o.fontCss ? `<style>${o.fontCss}</style>` : ''}</defs>${back}${mid}${fore}</svg>`;
  }

  /* ---------- ekspor ---------- */
  let fontCssP = null;
  /** CSS @font-face dengan font tertanam (agar teks tetap sama di JPG/PDF). */
  function fontCss(base) {
    if (fontCssP) return fontCssP;
    const list = [['Unbounded', 900, 'unbounded-latin-900-normal'], ['Plus Jakarta Sans', 600, 'plus-jakarta-sans-latin-600-normal'], ['Plus Jakarta Sans', 700, 'plus-jakarta-sans-latin-700-normal'], ['Plus Jakarta Sans', 800, 'plus-jakarta-sans-latin-800-normal']];
    fontCssP = Promise.all(list.map(([f, w, file]) => fetch((base || '') + 'fonts/' + file + '.woff2').then(r => r.blob()).then(b => new Promise(res => { const fr = new FileReader(); fr.onload = () => res(`@font-face{font-family:'${f}';font-weight:${w};src:url(${fr.result}) format('woff2');}`); fr.readAsDataURL(b); })).catch(() => '')))
      .then(a => a.join(''));
    return fontCssP;
  }
  const svgImage = s => new Promise((res, rej) => { const url = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })); const im = new Image(); im.onload = () => { res(im); setTimeout(() => URL.revokeObjectURL(url), 2000); }; im.onerror = () => rej(new Error('Gagal menggambar kartu.')); im.src = url; });
  /** Kartu → kanvas (pxPerMm titik per mm). */
  async function cardCanvas(svgStr, wmm, hmm, pxPerMm) {
    const im = await svgImage(svgStr);
    const c = document.createElement('canvas'); c.width = Math.round(wmm * pxPerMm); c.height = Math.round(hmm * pxPerMm);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    return c;
  }
  /** Susun kartu di lembar A4: kembalikan daftar halaman berisi posisi kartu (mm). */
  function layoutA4(n, w, h, gap, margin) {
    gap = gap == null ? 4 : gap; margin = margin == null ? 8 : margin;
    const cols = Math.max(1, Math.floor((210 - 2 * margin + gap) / (w + gap))), rows = Math.max(1, Math.floor((297 - 2 * margin + gap) / (h + gap)));
    const per = cols * rows, ox = (210 - (cols * w + (cols - 1) * gap)) / 2, oy = (297 - (rows * h + (rows - 1) * gap)) / 2;
    const pages = [];
    for (let i = 0; i < n; i++) { const p = Math.floor(i / per), k = i % per; (pages[p] = pages[p] || []).push({ i, x: ox + (k % cols) * (w + gap), y: oy + Math.floor(k / cols) * (h + gap) }); }
    return { pages, per, cols, rows };
  }
  async function sheetCanvas(svgs, w, h, slots, pxPerMm, cut) {
    const c = document.createElement('canvas'); c.width = Math.round(210 * pxPerMm); c.height = Math.round(297 * pxPerMm);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    for (const s of slots) {
      const im = await svgImage(svgs[s.i]);
      g.drawImage(im, s.x * pxPerMm, s.y * pxPerMm, w * pxPerMm, h * pxPerMm);
      if (cut) { g.strokeStyle = '#b5b5b5'; g.lineWidth = Math.max(1, pxPerMm * 0.12); g.setLineDash([pxPerMm * 1.2, pxPerMm * 0.9]); g.strokeRect(s.x * pxPerMm, s.y * pxPerMm, w * pxPerMm, h * pxPerMm); g.setLineDash([]); }
    }
    return c;
  }
  const b64ToBytes = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
  /** PDF sederhana: tiap halaman = satu gambar JPEG penuh. pages: [{canvas, wmm, hmm}] */
  function pdfFromCanvases(pages, quality) {
    const enc = new TextEncoder(), chunks = [], offs = []; let len = 0;
    const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); len += b.length; };
    const obj = (num, fn) => { offs[num] = len; push(num + ' 0 obj\n'); fn(); push('\nendobj\n'); };
    const pt = mm => +(mm * 72 / 25.4).toFixed(2);
    push('%PDF-1.4\n%âãÏÓ\n');
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push(`<< /Type /Pages /Kids [${pages.map((_, i) => (3 + 3 * i) + ' 0 R').join(' ')}] /Count ${pages.length} >>`));
    pages.forEach((p, i) => {
      const n = 3 + 3 * i, wp = pt(p.wmm), hp = pt(p.hmm);
      const jpg = b64ToBytes(p.canvas.toDataURL('image/jpeg', quality || 0.92).split(',')[1]);
      obj(n, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wp} ${hp}] /Resources << /XObject << /Im${i} ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`));
      const cs = `q ${wp} 0 0 ${hp} 0 0 cm /Im${i} Do Q`;
      obj(n + 1, () => { push(`<< /Length ${cs.length} >>\nstream\n`); push(cs); push('\nendstream'); });
      obj(n + 2, () => { push(`<< /Type /XObject /Subtype /Image /Width ${p.canvas.width} /Height ${p.canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); push(jpg); push('\nendstream'); });
    });
    const total = 3 + 3 * pages.length, xref = len;
    let x = `xref\n0 ${total}\n0000000000 65535 f \n`; for (let k = 1; k < total; k++) x += String(offs[k]).padStart(10, '0') + ' 00000 n \n';
    push(x + `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }
  function saveBlob(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  const canvasBlob = (c, q) => new Promise(res => c.toBlob(res, 'image/jpeg', q || 0.92));

  const PARTS = { logo: 'Logo', school: 'Nama sekolah', title: 'Judul', event: 'Nama kegiatan', photo: 'Foto', role: 'Jabatan', greet: 'Sapaan', name: 'Nama', nip: 'NIP', footer: 'Teks bawah' };
  root.PanitiaCard = { PARTS, SIZES, THEMES, svg, fontCss, cardCanvas, sheetCanvas, layoutA4, pdfFromCanvases, saveBlob, canvasBlob };
})(typeof self !== 'undefined' ? self : this);
