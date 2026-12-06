/* Asesmen Merdeka — logika tampilan */
(function () {
  'use strict';
  const C = window.Calc, P = window.SoalParser, S = window.Store;
  const T = C.TYPES;
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const st = () => S.state;
  const fmt = (n, d) => C.isNum(n) ? n.toLocaleString('id-ID', { maximumFractionDigits: d == null ? 2 : d }) : '–';
  const QT = window.QT;
  const TYPE_LABEL = {}; QT.ORDER.forEach(k => { TYPE_LABEL[k] = QT.TYPES[k].label; });
  const isManual = t => P.MANUAL_TYPES.indexOf(t) >= 0;
  const typeSummary = qs => QT.ORDER.map(t => { const n = qs.filter(x => x.type === t).length; return n ? n + ' ' + TYPE_LABEL[t] : ''; }).filter(Boolean).join(' · ');
  /** Muat gambar/rekaman jawaban yang disimpan di server (jenis Menggambar / Rekam Suara). */
  function loadMedia(root) {
    $$('.qt-media[data-media]', root).forEach(async el => {
      try {
        const r = await S.api('media/' + encodeURIComponent(el.dataset.media));
        el.innerHTML = el.dataset.kind === 'audio' ? `<audio controls src="${r.data}"></audio>` : `<img src="${r.data}" class="zoomable" style="max-width:100%;border-radius:10px;border:1px solid var(--border);background:#fff">`;
      } catch (e) { el.textContent = 'Gagal memuat: ' + e.message; }
    });
  }
  /** Kartu jawaban murid + kunci untuk halaman koreksi. */
  function reviewAnsHTML(q, ans) {
    const skipKey = ['uraian', 'gambar', 'suara', 'polling', 'slide'].indexOf(q.type) >= 0 && !q.answer;
    return `<div class="rv-ans"><div class="small muted">Jawaban murid:</div><div class="rv-box">${QT.answerHTML(q, ans)}</div>${skipKey || q.type === 'polling' || q.type === 'slide' ? '' : `<div class="small muted">${isManual(q.type) ? 'Pedoman' : 'Kunci'}: <b>${esc(QT.keyText(q))}</b></div>`}</div>`;
  }
  /** Pratinjau satu soal seperti tampilan murid (bisa dicoba) + kunci. */
  const passageNums = (qs, q) => q.passage ? qs.map((y, k) => y.passage && y.passage.id === q.passage.id ? k + 1 : 0).filter(Boolean) : [];
  const numsText = ns => ns.length > 2 && ns[ns.length - 1] - ns[0] === ns.length - 1 ? ns[0] + '–' + ns[ns.length - 1] : ns.join(', ');
  function previewCard(x, i, all) {
    const pn = all ? passageNums(all, x) : [];
    const showPass = x.passage && (!all || pn[0] === i + 1);
    return `${showPass ? QT.passageHTML(x, { note: pn.length ? 'untuk soal no. ' + numsText(pn) : '' }) : ''}<div class="q-card"><div class="q-head"><span class="qn">${i + 1}</span><span class="pill">${QT.TYPES[x.type].icon} ${TYPE_LABEL[x.type]}</span><span class="pill">${x.points} poin</span>${x.passage && !showPass ? '<span class="pill">📖 teks di atas</span>' : ''}</div>
      ${x.image && x.type !== 'titik' && x.type !== 'label' ? `<img src="${x.image}" class="zoomable q-img" alt="gambar soal">` : ''}${x.type === 'seret' || x.type === 'dropdown' ? '' : `<div class="q-text">${QT.rich(x.text, x)}</div>`}
      <div class="pv-mount" data-pv="${i}"></div>
      ${x.type === 'slide' || x.type === 'polling' ? '' : `<div class="small muted pv-key" style="margin-top:6px">${isManual(x.type) ? 'Pedoman' : 'Kunci'}: <b>${esc(QT.keyText(x))}</b>${QT.hasKey(x) ? '' : ' <span class="pill bad">belum lengkap</span>'}</div>`}</div>`;
  }
  /** Galeri 17 jenis soal (tombol). act: aksi saat diklik (mk = buat paket baru, addq = tambah ke paket). */
  function typeGallery(act) {
    return `<div class="qt-picker">${QT.ORDER.map(t => `<button class="qt-pick" data-act="${act}" data-t="${t}"><span class="qt-pi">${QT.TYPES[t].icon}</span><b>${TYPE_LABEL[t]}</b><small>${QT.TYPES[t].desc}</small>${QT.TYPES[t].game ? '<i title="Bisa untuk Kuis Permainan">🎮</i>' : ''}</button>`).join('')}</div>`;
  }
  /** Mulai paket soal baru dengan satu soal berjenis t, lalu buka editor. */
  function startManual(t) {
    const q = QT.blank(t, S.uid('q')); q.num = 1;
    importDraft = { id: S.uid('qs'), title: 'Paket Soal Baru', questions: [q], created: Date.now(), source: '', warnings: [], isNew: true };
    location.hash = '#/bank-soal/draft';
  }
  /* ================= Panduan jenis soal ================= */
  let demoImg = null;
  function demoImage() {
    if (demoImg) return demoImg;
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const g = c.getContext('2d');
    g.fillStyle = '#eaf6ff'; g.fillRect(0, 0, 600, 400);
    g.fillStyle = '#7cc46b'; g.fillRect(0, 300, 600, 100);
    g.fillStyle = '#8a5a2b'; g.fillRect(285, 170, 30, 140);
    g.fillStyle = '#2e9e4f'; g.beginPath(); g.arc(300, 140, 85, 0, 7); g.fill();
    g.fillStyle = '#ffcf33'; g.beginPath(); g.arc(510, 75, 45, 0, 7); g.fill();
    g.strokeStyle = '#6b4a2b'; g.lineWidth = 6; for (const x of [270, 300, 330]) { g.beginPath(); g.moveTo(300, 305); g.lineTo(x + (x - 300) * 1.5, 360); g.stroke(); }
    return (demoImg = c.toDataURL('image/png'));
  }
  function guideExample(t) {
    const G = window.PANDUAN[t]; let q = G.contoh ? JSON.parse(JSON.stringify(G.contoh)) : null;
    if (t === 'titik') q = { type: 'titik', text: 'Ketuk gambar matahari!', image: demoImage(), spot: { x: 0.85, y: 0.19, r: 0.09, ar: 0.6667 }, points: 2 };
    if (t === 'label') q = { type: 'label', text: 'Beri label pada bagian pohon!', image: demoImage(), marks: [{ x: 0.5, y: 0.33, label: 'Daun' }, { x: 0.5, y: 0.6, label: 'Batang' }, { x: 0.5, y: 0.86, label: 'Akar' }], points: 3 };
    if (q) q.id = 'demo-' + t;
    return q;
  }
  const GRADE_TAG = t => isManual(t) ? '<span class="pill warn">✍️ Dikoreksi guru</span>' : (t === 'polling' || t === 'slide') ? '<span class="pill">Tidak dinilai</span>' : '<span class="pill ok">⚡ Dinilai otomatis</span>';
  const MODE_TAG = t => QT.TYPES[t].game ? '<span class="pill pri">🎮 Permainan & 📝 Ujian</span>' : '<span class="pill">📝 Ujian saja</span>';
  function guideHTML(t, opts) {
    opts = opts || {};
    const G = window.PANDUAN[t], T2 = QT.TYPES[t];
    return `<div class="pd-card" id="pd-${t}">
      <div class="pd-head"><span class="pd-ic">${T2.icon}</span><div><h3>${T2.label}</h3><div class="btns" style="gap:6px">${GRADE_TAG(t)}${MODE_TAG(t)}${+P.DEFAULT_POINTS[t] ? `<span class="pill">Poin bawaan ${P.DEFAULT_POINTS[t]}</span>` : ''}</div></div>
        ${opts.noMake ? '' : `<button class="btn soft sm no-print" data-act="mk" data-t="${t}" style="margin-left:auto">＋ Buat soal jenis ini</button>`}</div>
      <div class="pd-grid">
        <div>
          <h4>🎯 Kapan dipakai</h4><p>${G.kapan}</p>
          <h4>👩‍🏫 Cara membuat (guru)</h4><ol>${G.buat.map(x => `<li>${x}</li>`).join('')}</ol>
          <h4>📱 Cara murid menjawab</h4><p>${G.murid}</p>
          <h4>🧮 Penilaian</h4><p>${G.nilai}</p>
          ${G.pdf ? `<h4>📄 Bisa dari PDF / teks — contoh format</h4><pre class="pd-pre">${esc(G.pdf)}</pre>` : `<h4>📄 Dari PDF</h4><p class="muted">Jenis ini dibuat langsung di editor (tidak dikenali otomatis dari PDF). Soal hasil unggah PDF bisa diubah ke jenis ini lewat pilihan jenis soal.</p>`}
          ${G.tips && G.tips.length ? `<h4>💡 Tips</h4><ul>${G.tips.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
        </div>
        <div class="pd-demo no-print"><div class="pd-demo-h">👀 Coba sendiri (tampilan murid)</div><div class="pd-demo-body" data-demo="${t}"></div></div>
      </div></div>`;
  }
  function mountGuideDemos(root) {
    $$('[data-demo]', root).forEach(el => {
      const t = el.dataset.demo, q = guideExample(t); if (!q) return;
      let ans = '';
      el.innerHTML = `${q.image && t !== 'titik' && t !== 'label' && t !== 'gambar' ? `<img src="${q.image}" class="q-img">` : ''}${t === 'seret' || t === 'dropdown' ? '' : `<div class="q-text" style="margin-bottom:10px">${QT.rich(q.text, q)}</div>`}<div class="pd-mount"></div>
        ${t === 'slide' ? '' : `<div class="btns" style="margin-top:10px"><button class="btn sm pd-check">✔ Periksa jawaban</button><button class="btn ghost sm pd-reset">↺ Ulang</button></div><div class="pd-res small"></div>`}`;
      const mnt = () => { ans = ''; $('.pd-res', el) && ($('.pd-res', el).innerHTML = ''); QT.mount($('.pd-mount', el), QT.publicView(q, 'demo'), '', { onChange: v => { ans = v; } }); };
      mnt();
      const chk = $('.pd-check', el), rs = $('.pd-reset', el);
      if (rs) rs.onclick = mnt;
      if (chk) chk.onclick = () => {
        const f = P.gradeOne(q, ans), box = $('.pd-res', el);
        if (f === undefined) box.innerHTML = '<span class="pill">Tercatat — polling tidak dinilai.</span>';
        else if (f === null) box.innerHTML = P.isAnswered(q, ans) ? '<span class="pill warn">Jawaban tersimpan — jenis ini dinilai guru di halaman Koreksi.</span>' : '<span class="pill bad">Belum dijawab.</span>';
        else box.innerHTML = `<span class="pill ${f >= 1 ? 'ok' : f > 0 ? 'warn' : 'bad'}">${f >= 1 ? '🎉 Benar' : f > 0 ? 'Benar sebagian' : 'Belum tepat'} — nilai ${fmt(f * q.points)} dari ${q.points} poin</span> <span class="muted">Kunci: ${esc(QT.keyText(q))}</span>`;
      };
    });
  }
  function teksGuideHTML() {
    const X = window.PANDUAN._teks;
    return `<div class="card" id="pd-teks"><div class="pd-head"><span class="pd-ic">📖</span><div><h3>Teks bacaan untuk beberapa soal</h3><div class="small muted">mis. "Bacalah teks berikut untuk menjawab soal nomor 6–10!"</div></div></div>
      <div class="pd-grid"><div>
        <h4>📏 Aturan penulisan di PDF / teks</h4><ol>${X.aturan.map(x => `<li>${x}</li>`).join('')}</ol>
        <h4>✅ Bentuk baris petunjuk yang dikenali</h4><ul>${X.bentuk.map(x => `<li><span class="kbd">${esc(x)}</span></li>`).join('')}</ul>
        <h4>🎯 Hasilnya di web</h4><ul>${X.hasil.map(x => `<li>${x}</li>`).join('')}</ul>
      </div><div><h4>📄 Contoh</h4><pre class="pd-pre">${esc(X.contoh)}</pre></div></div></div>`;
  }
  function viewGuide(focus) {
    setTitle('📘 Panduan Jenis Soal', '17 jenis soal: kapan dipakai, cara membuat, cara murid menjawab, dan cara penilaiannya');
    renderCtx(false);
    const groups = [
      ['⚡ Dinilai otomatis', QT.ORDER.filter(t => !isManual(t) && t !== 'polling' && t !== 'slide')],
      ['✍️ Dikoreksi guru', QT.ORDER.filter(isManual)],
      ['📊 Tidak dinilai', ['polling', 'slide']]
    ];
    return {
      html: `<div class="card hero tilt no-print-bg"><div class="z1"><h2 style="margin:0 0 8px">Cara cepat memakai soal 🚀</h2>
        <ol class="pd-steps">
          <li><b>Buat soal</b> — di <a href="#/bank-soal">Bank Soal</a>, klik jenis soal di kotak "Buat Soal Langsung", <i>atau</i> unggah PDF/tempel teks soal.</li>
          <li><b>Lengkapi kunci</b> — soal yang kuncinya belum lengkap diberi tanda merah <span class="pill bad">Kunci belum lengkap</span>. Cek tampilan murid dengan <b>👁 Pratinjau Murid</b>, lalu <b>💾 Simpan</b>.</li>
          <li><b>Pakai soalnya</b> — di <a href="#/kuis">Kuis Seru</a> pilih <b>🎮 Buat Permainan</b> (poin & peringkat) atau <b>📝 Buat Ujian</b> (timer, pengawasan, semua jenis soal); atau pasang di asesmen (SLM/STS/SAS…) sebagai ujian dengan token.</li>
          <li><b>Koreksi & nilai</b> — soal otomatis langsung bernilai; uraian, gambar, dan rekaman dinilai di tombol <b>📝 Koreksi</b>. Nilai akhir = poin diperoleh ÷ total poin × 100.</li>
        </ol>
        <div class="btns no-print" style="margin-top:10px"><button class="btn ghost sm" data-act="print">🖨 Cetak / Simpan PDF</button></div></div></div>
      <div class="pd-toc"><b>📖 Lainnya</b><a class="chip" href="#/panduan-soal/teks">📖 Teks bacaan untuk beberapa soal</a><a class="chip" href="#/panduan-soal/tabel">▦ Tabel & 📋 Petunjuk soal</a></div>
      ${groups.map(([g, ts]) => `<div class="pd-toc"><b>${g}</b>${ts.map(t => `<a class="chip" href="#/panduan-soal/${t}">${QT.TYPES[t].icon} ${TYPE_LABEL[t]}</a>`).join('')}</div>`).join('')}
      <div class="card small"><b>Penilaian sebagian:</b> pada PG Kompleks, Menjodohkan, Mengurutkan, Mengelompokkan, Seret ke Kalimat, Pilihan dalam Kalimat, dan Label Gambar, murid mendapat poin sesuai bagian yang benar. Contoh: soal 4 poin, 3 dari 4 pasangan benar → 3 poin. Di Kuis Permainan, jawaban benar sebagian juga mendapat poin sebagian.</div>
      ${teksGuideHTML()}
      <div class="card" id="pd-tabel"><div class="pd-head"><span class="pd-ic">▦</span><div><h3>Tabel & Petunjuk Soal</h3><div class="small muted">tabel di soal/teks bacaan, dan halaman petunjuk sebelum ujian</div></div></div>
        <div class="pd-grid"><div>
          <h4>▦ Tabel</h4><ul>
            <li>Dari PDF/Word: tabel dikenali otomatis bila kolomnya berjarak (minimal 2 baris & 2 kolom).</li>
            <li>Tempel dari Excel (kolom dipisah Tab) juga dikenali.</li>
            <li>Ketik sendiri: satu baris tabel per baris, kolom dipisah <span class="kbd">|</span>, mis. <span class="kbd">| Kelas | Jumlah |</span>. Baris pertama menjadi judul kolom. Tombol <b>▦</b> di editor menyisipkan contoh tabel.</li>
          </ul>
          <h4>📋 Petunjuk soal</h4><ul>
            <li>Di PDF: tulis judul <span class="kbd">PETUNJUK UMUM</span> / <span class="kbd">Petunjuk Pengerjaan</span> sebelum soal pertama, lalu poin-poinnya (1., 2., … atau •). Diambil otomatis.</li>
            <li>Di editor paket soal: bagian <b>📋 Petunjuk soal</b> (kosong = petunjuk standar).</li>
            <li>Murid membaca petunjuk <b>setelah memasukkan nama/NIS</b>, mencentang "Saya sudah membaca petunjuk", lalu menekan <b>Mulai</b>. <b>Waktu ujian baru berjalan setelah Mulai ditekan.</b></li>
            <li>Cara menjawab tiap jenis soal yang ada di ujian ditambahkan otomatis.</li>
          </ul></div>
          <div><h4>📄 Contoh</h4><pre class="pd-pre">PETUNJUK UMUM
1. Berdoalah sebelum mengerjakan.
2. Tulis nama dan NIS dengan benar.
3. Periksa kembali jawabanmu.

I. PILIHAN GANDA
1. Perhatikan tabel berikut!
Kelas      Jumlah murid
VII A      32
VII B      30
Kelas dengan murid terbanyak adalah ....
A. VII A
B. VII B</pre></div></div></div>
      ${QT.ORDER.map(t => `<div class="card">${guideHTML(t)}</div>`).join('')}`,
      mount(v) {
        mountGuideDemos(v);
        if (focus && $('#pd-' + focus, v)) setTimeout(() => { const el = $('#pd-' + focus, v); el.closest('.card').scrollIntoView({ behavior: 'smooth', block: 'start' }); el.closest('.card').classList.add('pd-flash'); }, 80);
      },
      actions: { mk: el => startManual(el.dataset.t), print: () => window.print() }
    };
  }
  function guideModal(t) {
    const m = modal(`${guideHTML(t, { noMake: true })}<div class="foot"><a class="btn ghost" href="#/panduan-soal" data-close>Semua panduan</a><button class="btn" data-close>Mengerti</button></div>`, { wide: true, noFocus: true });
    mountGuideDemos(m);
  }
  function mountPreviews(m, qs) { $$('[data-pv]', m).forEach(el => { const q = qs[+el.dataset.pv]; QT.mount(el, QT.publicView(q, 'pv'), '', {}); }); }

  /* ================= Utilitas UI ================= */
  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'ok'); el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .4s'; }, 2800);
    setTimeout(() => el.remove(), 3300);
  }
  function modal(html, opts) {
    opts = opts || {};
    const root = $('#modal-root');
    root.innerHTML = `<div class="modal-bg"><div class="modal ${opts.wide ? 'wide' : ''}">${html}</div></div>`;
    const bg = root.firstChild;
    bg.addEventListener('mousedown', e => { if (e.target === bg && !opts.sticky) closeModal(); });
    const m = $('.modal', root);
    $$('[data-close]', m).forEach(b => b.addEventListener('click', closeModal));
    const first = $('input,select,textarea', m); if (first && !opts.noFocus) setTimeout(() => first.focus(), 50);
    return m;
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }
  function confirmBox(msg, okLabel) {
    return new Promise(res => {
      const m = modal(`<h2>Konfirmasi</h2><p>${msg}</p><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn danger" id="cf-ok">${okLabel || 'Ya, lanjutkan'}</button></div>`, { noFocus: true });
      $('#cf-ok', m).onclick = () => { closeModal(); res(true); };
      $$('[data-close]', m).forEach(b => b.addEventListener('click', () => res(false)));
    });
  }
  function download(name, content, type) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: type || 'text/plain;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function exportTable(table, name, kind) {
    const rows = $$('tr', table).map(tr => $$('th,td', tr).map(td => {
      const inp = $('input,select', td);
      return (inp ? inp.value : td.innerText).replace(/\s+/g, ' ').trim();
    }));
    if (kind === 'csv') {
      const csv = rows.map(r => r.map(c => /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(';')).join('\r\n');
      download(name + '.csv', '﻿' + csv, 'text/csv;charset=utf-8');
    } else {
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body><table border="1">${rows.map((r, i) => '<tr>' + r.map(c => (i === 0 ? '<th>' : '<td>') + esc(c) + (i === 0 ? '</th>' : '</td>')).join('') + '</tr>').join('')}</table></body></html>`;
      download(name + '.xls', '﻿' + html, 'application/vnd.ms-excel');
    }
  }
  function pickFile(accept) {
    return new Promise(res => {
      const inp = $('#file-input'); inp.value = ''; inp.accept = accept || '';
      inp.onchange = () => res(inp.files[0] || null); inp.click();
    });
  }
  function bindTilt(root) {
    const max = 9;
    $$('.tilt', root).forEach(el => {
      el.addEventListener('pointermove', e => {
        if (st().theme.motion === 'off' || e.pointerType === 'touch') return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        const d = +st().theme.depth || 1;
        el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max * d}deg) rotateY(${(x - 0.5) * max * d}deg) translateZ(0)`;
        el.style.setProperty('--mx', x * 100 + '%'); el.style.setProperty('--my', y * 100 + '%');
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }
  function scoreClass(v) {
    if (!C.isNum(v)) return '';
    return v < st().settings.kktp ? 'low' : (v >= 90 ? 'high' : '');
  }
  function ketPill(v) {
    const k = C.ketercapaian(v, st().settings);
    if (!k) return '<span class="pill">–</span>';
    if (!k.tuntas) return '<span class="pill bad">Remedial</span>';
    return k.tindak === 'Pengayaan' ? '<span class="pill ok">Pengayaan</span>' : '<span class="pill ok">Tercapai</span>';
  }
  function gradeBadge(b) { return b ? `<span class="grade ${esc(b.label)}" title="${esc(b.name)}">${esc(b.label)}</span>` : '–'; }

  /* ================= Tema ================= */
  function applyTheme(keepMode) {
    const t = st().theme, r = document.documentElement;
    r.style.setProperty('--h', t.h); r.style.setProperty('--s', t.s); r.style.setProperty('--depth', t.depth);
    r.dataset.motion = t.motion;
    if (keepMode) return; // sebelum login: pakai pilihan ☀️/🌙 yang tersimpan di perangkat
    if (window.ThemeMode) ThemeMode.set(t.mode || 'dark', true); else r.dataset.mode = t.mode === 'light' ? 'light' : 'dark';
  }
  // Tombol ☀️/🌙: simpan pilihan ke tema akun guru
  window.addEventListener('modechange', e => {
    const t = st().theme; if (t.mode === e.detail.mode) return;
    t.mode = e.detail.mode;
    if (S.mode === 'server' && !S.user) return; // belum login: cukup disimpan di perangkat
    S.save();
    if (/^#\/pengaturan/.test(location.hash)) keepScroll();
  });

  /* ================= Navigasi ================= */
  /* Ikon garis (SVG) seragam untuk menu — warna mengikuti tema */
  const ICO = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9"/><path d="M10 13h4"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M8 13h8M8 16h5"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/><path d="M12 14c0-3-2.5-5.5-7-5.5 0 3 2.5 5.5 7 5.5z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6a5 5 0 0 1 5 5.4"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M10 8.5l4 1.5-4 1.5z"/>',
    idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16a3 3 0 0 1 6 0M14 10h4M14 14h3"/>',
    clipcheck: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 13l2 2 4-4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
    journal: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M9 8h6"/>',
    ticket: '<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z"/><path d="M14 6.5v2M14 11v2M14 15.5v2"/>',
    game: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><path d="M16 11.5h.01M18 14h.01"/>',
    live: '<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9 9 0 0 0 0 13M18.5 5.5a9 9 0 0 1 0 13"/>',
    bars: '<path d="M3 20h18"/><rect x="5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="5" width="3" height="12" rx="1"/><rect x="16" y="8" width="3" height="9" rx="1"/>',
    library: '<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="9" y="4" width="4" height="16" rx="1"/><path d="M15 5.5l3.4-1.3 3.6 14.4-3.4 1.3z"/>',
    upload: '<path d="M12 15V4M7 9l5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7"/><path d="M12 17h.01"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8 20h8M10 17h4"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
    swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v5"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10L6 3h4l2 4 2-4h4l-2.5 7"/><path d="M12 12.5l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3z"/>',
    sparkle: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    megaphone: '<path d="M3 10v4a1 1 0 0 0 1 1h3l6 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/>',
    family: '<circle cx="8" cy="6.5" r="3"/><circle cx="17" cy="8.5" r="2.5"/><path d="M2.5 20a5.5 5.5 0 0 1 11 0M13.5 20a4 4 0 0 1 8 0"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'
  };
  const ico = (k, cls) => `<svg class="svi ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k] || ICO.file}</svg>`;
  const TYPE_SVG = { diagnostik: 'search', formatif: 'pencil', slm: 'layers', sts: 'compass', sas: 'flag', sat: 'cap' };
  /** Akun guru individu (bukan pemilik/sekolah bersama) → fitur "guru lain" disembunyikan */
  const soloUser = () => S.mode === 'server' && !!S.user && !S.user.super && !!S.saas && (((S.subscription || {}).kind === 'guru') || (S.user.mapel || []).length > 0);
  const NAV = [
    { group: 'Utama' },
    { href: 'beranda', ic: '🏠', sv: 'home', label: 'Beranda' },
    { href: 'sekolah', ic: '📈', sv: 'chart', label: 'Dashboard Sekolah', tag: 'Kepsek', admin: true, team: true },
    { href: 'data', ic: '🗂️', sv: 'users', label: 'Kelas, Murid & Mapel' },
    { href: 'lms', ic: '🏫', sv: 'monitor', label: 'Kelas Online', server: true },
    { href: 'kabar', ic: '📢', sv: 'megaphone', label: 'Pengumuman & Diskusi', server: true, get tag() { return kabarNew ? kabarNew + ' baru' : ''; } },
    { href: 'juara', ic: '🏆', sv: 'medal', label: 'Poin & Papan Juara', server: true },
    { href: 'ai', ic: '✨', sv: 'sparkle', label: 'AI Asisten Guru', server: true },
    { href: 'presensi', ic: '🗓️', sv: 'calendar', label: 'Presensi Harian' },
    { href: 'jurnal', ic: '📓', sv: 'journal', label: 'Jurnal Mengajar' },
    { href: 'perangkat', ic: '🧾', sv: 'folder', label: 'Perangkat Ajar Lengkap', tag: 'Baru' },
    { href: 'ortu', ic: '👨‍👩‍👧', sv: 'family', label: 'Portal Orang Tua', server: true },
    { group: 'Asesmen' },
    ...C.TYPE_ORDER.map(k => ({ href: 'asesmen/' + k, ic: T[k].icon, sv: TYPE_SVG[k], label: T[k].name, tag: T[k].short })),
    { group: 'Ujian & Kuis' },
    { href: 'kuis', ic: '🎮', sv: 'game', label: 'Kuis Seru (Live)' },
    { href: 'pantau', ic: '📡', sv: 'live', label: 'Ujian Berjalan', server: true },
    { href: 'hasil', ic: '📊', sv: 'bars', label: 'Hasil Ujian' },
    { href: 'jadwal', ic: '📅', sv: 'calendar', label: 'Jadwal & Kalender Ujian', tag: 'Baru' },
    { href: 'kartu', ic: '🪪', sv: 'idcard', label: 'Kartu Ujian' },
    { href: 'sertifikat', ic: '🏅', sv: 'medal', label: 'Sertifikat & Piagam', server: true, tag: 'Baru' },
    { href: 'absen', ic: '📋', sv: 'clipcheck', label: 'Absensi Ujian' },
    { href: 'panitia', ic: '🎫', sv: 'ticket', label: 'Kartu Panitia' },
    { group: 'Bank Soal' },
    { href: 'perpustakaan', ic: '📚', sv: 'library', label: 'Perpustakaan Soal' },
    { href: 'komunitas', ic: '🌐', sv: 'globe', label: 'Bank Soal Komunitas', server: true, tag: 'Baru' },
    { href: 'bank-soal', ic: '⬆️', sv: 'upload', label: 'Unggah & Buat Soal' },
    { href: 'panduan-soal', ic: '📘', sv: 'help', label: 'Panduan Jenis Soal', tag: '17' },
    { group: 'Nilai & Rapor' },
    { href: 'rekap', ic: '🧮', sv: 'calc', label: 'Rekap Nilai Rapor' },
    { href: 'leger', ic: '🏆', sv: 'trophy', label: 'Leger Nilai' },
    { href: 'projek', ic: '🌱', sv: 'sprout', label: 'Projek P5 & Kokurikuler', tag: 'Baru' },
    { href: 'rapor', ic: '📘', sv: 'file', label: 'Cetak Rapor' },
    { href: 'arsip', ic: '🗄️', sv: 'archive', label: 'Arsip & Naik Kelas', tag: 'Baru', admin: true },
    { group: 'Akun & Pengaturan' },
    { href: 'akun', ic: '👤', sv: 'user', label: 'Akun Saya', server: true },
    { href: 'riwayat', ic: '🕘', sv: 'history', label: 'Riwayat Perubahan', server: true, tag: 'Baru' },
    { href: 'langganan', ic: '💳', sv: 'card', label: 'Langganan', saas: true },
    { href: 'pengaturan', ic: '🎨', sv: 'sliders', label: 'Pengaturan & Tema' },
    { href: 'istilah', ic: '📖', sv: 'swap', label: 'Istilah Lama → Baru' },
    { href: 'pemilik', ic: '👑', sv: 'crown', label: 'Panel Pemilik', owner: true }
  ];
  // warna ikon per kelompok
  const GHUE = { 'Utama': 215, 'Asesmen': 265, 'Ujian & Kuis': 330, 'Bank Soal': 168, 'Nilai & Rapor': 32, 'Akun & Pengaturan': 195 };
  const RAIL = { 'Utama': ['home', 'Utama'], 'Asesmen': ['clip', 'Asesmen'], 'Ujian & Kuis': ['game', 'Ujian & Kuis'], 'Bank Soal': ['library', 'Bank Soal'], 'Nilai & Rapor': ['calc', 'Nilai & Rapor'], 'Akun & Pengaturan': ['gear', 'Pengaturan'] };
  const RAIL_SHORT = { 'Asesmen': 'Asesmen', 'Ujian & Kuis': 'Ujian', 'Bank Soal': 'Soal', 'Nilai & Rapor': 'Nilai', 'Akun & Pengaturan': 'Akun' };
  let navPeek = null; // kelompok yang sedang dibuka dari bilah ikon (tanpa pindah halaman)
  function navGroups() {
    const vis = NAV.filter(n => (!n.admin || isAdminUser()) && (!n.team || !soloUser()) && (!n.server || S.mode === 'server') && (!n.saas || S.saas) && (!n.owner || (S.saas && S.user && S.user.super)));
    const groups = []; let g = null;
    vis.forEach(n => { if (n.group) { g = { name: n.group, items: [] }; groups.push(g); } else if (g) g.items.push(n); });
    return groups.filter(x => x.items.length);
  }
  function renderNav(route) {
    const groups = navGroups();
    route = String(route).replace(/\?.*$/, '');
    const isActive = n => route === n.href || route.startsWith(n.href + '/');
    const here = groups.find(g => g.items.some(isActive)) || groups[0];
    let cur = (navPeek && groups.find(g => g.name === navPeek)) || here;
    const school = st().settings.schoolName || 'Asesmen Merdeka';
    $('#rail').innerHTML = `<a class="rail-home ${cur === groups[0] ? 'on' : ''}" href="#/beranda" title="${esc(school)}" data-rg="${esc(groups[0].name)}"><span>${esc((school.match(/[A-Za-z0-9]/) || ['A'])[0].toUpperCase())}</span></a><i class="rail-sep"></i>` +
      groups.slice(1).map(g => { const [ic, lbl] = RAIL[g.name] || ['file', g.name]; return `<a class="rail-btn ${g === cur ? 'on' : ''} ${g === here && g !== cur ? 'here' : ''}" href="#/${g.items[0].href}" data-rg="${esc(g.name)}" aria-label="${esc(lbl)}" style="--ih:${GHUE[g.name] || 215}">${ico(ic)}<small>${esc(RAIL_SHORT[g.name] || lbl)}</small></a>`; }).join('');
    // klik ikon → tampilkan semua menu kelompok itu beserta namanya
    $$('#rail .rail-btn').forEach(a => a.onclick = e => { e.preventDefault(); const g = groups.find(x => x.name === a.dataset.rg); if (!g) return;
      if ($('#rail-fly') && navPeek === g.name) { closeRailFly(); return; }
      navPeek = g.name; renderNav(route); openRailFly(g, $(`#rail [data-rg="${CSS.escape(g.name)}"]`), isActive); });
    $('#side-title').textContent = cur ? (RAIL[cur.name] || [0, cur.name])[1] : 'Menu';
    $('#nav').innerHTML = `<div class="nav-group">${esc(cur.name)}</div>` + cur.items.map(n =>
      `<a href="#/${n.href}" class="${isActive(n) ? 'active' : ''}" style="--ih:${GHUE[cur.name] || 215}"><span class="ic">${ico(n.sv)}</span><span>${n.label}</span>${n.tag ? `<span class="tag">${n.tag}</span>` : ''}</a>`).join('');
    $('#brand-sub').textContent = school;
    renderUserBox();
    renderTabbar(groups, cur, isActive);
  }

  function closeRailFly(keepPeek) { const f = $('#rail-fly'); if (f) f.remove(); document.removeEventListener('mousedown', railOutside, true); if (!keepPeek && navPeek) { navPeek = null; renderNav((location.hash || '#/beranda').replace(/^#\/?/, '')); } }
  function railOutside(e) { if (!e.target.closest('#rail-fly') && !e.target.closest('#rail')) closeRailFly(); }
  function openRailFly(g, btn, isActive) {
    closeRailFly(true);
    const f = document.createElement('div'); f.id = 'rail-fly'; f.className = 'rail-fly'; f.style.setProperty('--ih', GHUE[g.name] || 215);
    const r = btn ? btn.getBoundingClientRect() : { top: 80 };
    f.innerHTML = `<div class="rf-head">${ico((RAIL[g.name] || ['file'])[0])}<b>${esc(g.name)}</b><button class="rf-x" aria-label="Tutup">✕</button></div>
      <div class="rf-list">${g.items.map(n => `<a href="#/${n.href}" class="${isActive(n) ? 'on' : ''}"><span class="ic">${ico(n.sv)}</span><span class="rf-l">${n.label}</span>${n.tag ? `<span class="tag">${n.tag}</span>` : ''}</a>`).join('')}</div>`;
    document.body.appendChild(f);
    const h = f.offsetHeight; f.style.top = Math.max(10, Math.min(r.top - 8, innerHeight - h - 10)) + 'px';
    $('.rf-x', f).onclick = () => closeRailFly();
    $$('.rf-list a', f).forEach(a => a.addEventListener('click', () => { navPeek = null; closeRailFly(true); document.body.classList.remove('nav-open'); }));
    setTimeout(() => document.addEventListener('mousedown', railOutside, true), 0);
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#rail-fly')) closeRailFly(); });

  /* ---- Tampilan HP: bilah tab bawah & lembar menu ---- */
  function renderTabbar(groups, cur, isActive) {
    let bar = $('#tabbar');
    if (!bar) { bar = document.createElement('nav'); bar.id = 'tabbar'; bar.className = 'tabbar'; document.body.appendChild(bar); document.body.classList.add('has-tabbar'); }
    const G = n => groups.find(g => g.name === n);
    const tabs = [
      { key: 'Utama', ic: 'home', lbl: 'Beranda', href: 'beranda' },
      { key: 'Asesmen', ic: 'clip', lbl: 'Asesmen', sheet: 'Asesmen' },
      { key: 'Ujian & Kuis', ic: 'game', lbl: 'Ujian', sheet: 'Ujian & Kuis' },
      { key: 'Bank Soal', ic: 'library', lbl: 'Soal', sheet: 'Bank Soal' },
      { key: 'more', ic: 'menu', lbl: 'Menu', sheet: 'more' }
    ].filter(t => t.key === 'more' || G(t.key));
    const hash = (location.hash || '#/beranda').replace(/^#\/?/, '');
    const activeKey = cur && (cur.name === 'Utama' && !/^beranda/.test(hash) ? 'more' : (tabs.some(t => t.key === cur.name) ? cur.name : 'more'));
    bar.innerHTML = tabs.map(t => `<a href="${t.href ? '#/' + t.href : '#'}" class="${t.key === activeKey ? 'on' : ''}" ${t.sheet ? `data-sheet="${t.sheet}"` : ''}><span class="ti">${ico(t.ic)}</span><span class="tl">${t.lbl}</span></a>`).join('');
    $$('[data-sheet]', bar).forEach(a => a.onclick = e => { e.preventDefault(); openMenuSheet(a.dataset.sheet, groups, isActive); });
  }
  function openMenuSheet(which, groups, isActive) {
    closeMenuSheet();
    const list = which === 'more' ? groups.filter(g => !['Asesmen', 'Ujian & Kuis', 'Bank Soal'].includes(g.name)) : groups.filter(g => g.name === which);
    const hueOf = n => { let h = 215; groups.forEach(g => { if (g.items.includes(n)) h = GHUE[g.name] || 215; }); return h; };
    const row = n => `<a href="#/${n.href}" class="sheet-item ${isActive(n) ? 'on' : ''}" style="--ih:${hueOf(n)}"><span class="si">${ico(n.sv)}</span><span class="sl">${n.label}</span>${n.tag ? `<span class="tag">${n.tag}</span>` : ''}<span class="chev">›</span></a>`;
    const user = S.mode === 'server' && S.user ? `<div class="sheet-user"><div class="avatar">${esc((S.user.name || '?').charAt(0).toUpperCase())}</div><div style="flex:1;min-width:0"><b class="ellipsis">${esc(S.user.name)}</b><small class="muted ellipsis">${esc(st().settings.schoolName || '')}</small>${S.saas && S.subscription ? `<a href="#/langganan" class="sub-badge ${S.subscription.active ? S.subscription.status : 'expired'}">${subLabel(S.subscription)}</a>` : ''}</div><button class="btn ghost sm" id="sheet-logout">Keluar</button></div>` : '';
    const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.id = 'menu-sheet';
    bg.innerHTML = `<div class="sheet" role="dialog"><div class="sheet-grip"></div>
      ${which === 'more' ? user : `<h3 class="sheet-title">${esc(which === 'Asesmen' ? 'Jenis Asesmen' : which)}</h3>`}
      ${list.map(g => `${which === 'more' ? `<div class="sheet-group">${esc(g.name)}</div>` : ''}<div class="sheet-list">${g.items.map(row).join('')}</div>`).join('')}
      ${which === 'more' && window.PWA && PWA.canInstall() ? '<button class="btn soft" style="width:100%;margin-top:12px" id="sheet-install">📲 Pasang aplikasi di HP</button>' : ''}
      ${which === 'more' && window.PWA && !PWA.inApp && PWA.isAndroid ? `<a class="btn soft" style="width:100%;margin-top:8px" href="${PWA.apk}" download>🤖 Unduh Aplikasi Android (APK)</a>` : ''}
    </div>`;
    bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('.sheet-item')) closeMenuSheet(); });
    const lo = $('#sheet-logout', bg); if (lo) lo.onclick = () => S.logout();
    const ins = $('#sheet-install', bg); if (ins) ins.onclick = () => { closeMenuSheet(); PWA.install(); };
    // geser ke bawah untuk menutup
    const sheet = $('.sheet', bg); let y0 = null;
    sheet.addEventListener('touchstart', e => { if (sheet.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
    sheet.addEventListener('touchmove', e => { if (y0 === null) return; const dy = e.touches[0].clientY - y0; if (dy > 0) sheet.style.transform = `translateY(${dy}px)`; }, { passive: true });
    sheet.addEventListener('touchend', e => { if (y0 === null) return; const dy = (e.changedTouches[0].clientY - y0); y0 = null; if (dy > 90) closeMenuSheet(); else sheet.style.transform = ''; });
    document.body.appendChild(bg);
  }
  function closeMenuSheet() { const m = $('#menu-sheet'); if (m) m.remove(); }

  /* ---- Konteks kelas & mapel ---- */
  function ensureCtx() {
    const s = st();
    if (!S.cls(s.ui.classId)) s.ui.classId = s.classes[0] ? s.classes[0].id : null;
    if (!S.subj(s.ui.subjectId)) s.ui.subjectId = s.subjects[0] ? s.subjects[0].id : null;
  }
  function renderCtx(show, opts) {
    const box = $('#ctx');
    if (!show) { box.style.display = 'none'; return; }
    ensureCtx();
    const s = st();
    box.style.display = '';
    box.innerHTML = `
      <label>Kelas</label>
      <select id="ctx-class">${s.classes.map(c => `<option value="${c.id}" ${c.id === s.ui.classId ? 'selected' : ''}>${esc(c.name)}</option>`).join('') || '<option>—</option>'}</select>
      ${opts && opts.noSubject ? '' : `<label>Mapel</label>
      <select id="ctx-subj">${s.subjects.map(m => `<option value="${m.id}" ${m.id === s.ui.subjectId ? 'selected' : ''}>${esc(m.name)}</option>`).join('') || '<option>—</option>'}</select>`}
      <span class="pill pri" title="Ubah di Pengaturan">${esc(s.settings.tahunAjaran)} · ${s.settings.semester === 'genap' ? 'Genap' : 'Ganjil'}</span>`;
    $('#ctx-class').onchange = e => { s.ui.classId = e.target.value; S.save(); route(); };
    const sj = $('#ctx-subj'); if (sj) sj.onchange = e => { s.ui.subjectId = e.target.value; S.save(); route(); };
  }
  function needSetup() {
    const s = st();
    if (s.classes.length && s.subjects.length) return '';
    return `<div class="card empty"><div class="big">🗂️</div><h2>Siapkan data dulu</h2>
      <p>Tambahkan minimal satu <b>kelas</b> (beserta murid) dan satu <b>mata pelajaran</b> (beserta Tujuan Pembelajaran).</p>
      <div class="btns" style="justify-content:center"><a class="btn" href="#/data">Buka Data Master</a><button class="btn soft" data-act="demo">Muat Data Contoh</button></div></div>`;
  }

  /* ================= Router ================= */
  let current = null, lastSection = null, lastHash = null;
  /** Efek singkat saat berpindah menu (ikon menu muncul + bunyi pendek). */
  function menuIntro(r, parts) {
    const key = r === 'asesmen' && parts[1] ? 'asesmen/' + parts[1] : r;
    const prev = lastSection; lastSection = key;
    if (!prev || prev === key || !window.MenuFx) return;
    let icon, label;
    if (r === 'asesmen' && T[parts[1]]) { icon = T[parts[1]].icon; label = T[parts[1]].name; }
    else { const n = NAV.find(x => x.href === r || x.href === key); if (!n) return; icon = n.ic; label = n.label; }
    MenuFx.play(key, icon, label);
  }
  function setTitle(title, sub) { $('#page-title').innerHTML = `<h1>${title}</h1>${sub ? `<div class="muted small">${sub}</div>` : ''}`; }
  setInterval(async () => {
    if (S.mode !== 'server' || !S.saas || !S.user || (S.user && S.user.super)) return;
    try { const d = await S.api('me'); S.subscription = d.subscription; if (S.locked() && !/^#\/(langganan|akun|pemilik)/.test(location.hash)) { toast('Masa coba / langganan sudah berakhir. Silakan pilih paket untuk melanjutkan.', 'bad'); route(); } } catch (e) { /* abaikan */ }
  }, 5 * 60000);
  function route() {
    let hash = (location.hash || '#/beranda').replace(/^#\/?/, '');
    if (S.locked() && !/^(langganan|akun|pemilik)/.test(hash)) { hash = 'langganan'; history.replaceState(null, '', '#/langganan'); }
    const parts = hash.replace(/\?.*$/, '').split('/');
    const r = parts[0] || 'beranda';
    navPeek = null; { const f = $("#rail-fly"); if (f) f.remove(); }
    renderNav(hash);
    const hashChanged = hash !== lastHash; lastHash = hash;
    if (hashChanged) menuIntro(r, parts);
    document.body.classList.remove('nav-open');
    closeMenuSheet();
    const view = $('#view');
    let out;
    if ((r === 'rekap' || r === 'rapor') && S.state && !(st().settings.onb && st().settings.onb.rapor)) { st().settings.onb = Object.assign({}, st().settings.onb, { rapor: true }); S.save(); }
    try {
      if (r === 'beranda') out = viewHome();
      else if (r === 'sekolah') out = viewSchool();
      else if (r === 'presensi') out = viewPresensi();
      else if (r === 'jurnal') out = viewJurnal();
      else if (r === 'ortu' && S.mode === 'server') out = viewOrtu();
      else if (r === 'kabar' && S.mode === 'server') out = viewKabar();
      else if (r === 'juara' && S.mode === 'server') out = viewJuara();
      else if (r === 'ai' && S.mode === 'server') out = viewAI();
      else if (r === 'jadwal') out = viewJadwal();
      else if (r === 'projek') out = viewProjek(parts[1] || '');
      else if (r === 'arsip' && isAdminUser()) out = viewArsip();
      else if (r === 'perangkat') out = viewPerangkat();
      else if (r === 'komunitas' && S.mode === 'server') out = viewKomunitas(parts[1] || '');
      else if (r === 'sertifikat' && S.mode === 'server') out = viewSertifikat();
      else if (r === 'rapor') out = viewRapor();
      else if (r === 'data') out = viewData(parts[1]);
      else if (r === 'asesmen' && T[parts[1]] && parts[2]) out = viewAssessment(parts[1], parts[2]);
      else if (r === 'asesmen' && T[parts[1]]) out = viewType(parts[1]);
      else if (r === 'bank-soal' && parts[1]) out = viewQsetEditor(parts[1]);
      else if (r === 'bank-soal') out = viewBank();
      else if (r === 'ujian' && parts[1]) out = viewExam(parts[1], parts[2]);
      else if (r === 'rekap') out = viewRekap(parts[1]);
      else if (r === 'leger') out = viewLeger();
      else if (r === 'istilah') out = viewGlossary();
      else if (r === 'panduan-soal') out = viewGuide(parts[1]);
      else if (r === 'pengaturan') out = viewSettings();
      else if (r === 'akun' && S.mode === 'server') out = viewAccount();
      else if (r === 'riwayat' && S.mode === 'server') out = viewRiwayat(parts[1] || '');
      else if ((r === 'langganan' || /^langganan\?/.test(r)) && S.saas) out = viewBilling();
      else if (r === 'kuis') out = parts[1] ? viewGameHost(parts[1]) : viewGames();
      else if (r === 'pantau' && parts[1] === 'live' && parts[2] && S.mode === 'server') out = viewLiveBoard(parts[2]);
      else if (r === 'pantau' && S.mode === 'server') out = viewMonitor();
      else if (r === 'kartu') out = viewCards();
      else if (r === 'lms') out = viewLms();
      else if (r === 'absen') out = viewAbsen();
      else if (r === 'panitia') out = viewPanitia();
      else if (r === 'perpustakaan') out = viewLibrary(parts[1]);
      else if (r === 'hasil' || /^hasil\?/.test(r)) out = viewReports(parts[1], parts[2]);
      else if (r === 'pemilik' && S.saas && S.user && S.user.super) out = viewOwner(parts[1]);
      else { location.hash = '#/beranda'; return; }
    } catch (e) {
      console.error(e);
      out = { html: `<div class="card"><h2>Terjadi kesalahan</h2><pre class="small">${esc(e.stack || e)}</pre></div>` };
    }
    if (monitorPoll && (!/^pantau/.test(hash) || /^pantau\/live/.test(hash))) { clearInterval(monitorPoll); monitorPoll = null; }
    if (kabarPoll && !/^kabar/.test(hash)) { clearInterval(kabarPoll); kabarPoll = null; }
    kabarCheck();
    if (livePoll && !/^pantau\/live/.test(hash)) { clearInterval(livePoll); livePoll = null; document.body.classList.remove('lb-full'); }
    if (gamePoll && !/^kuis\/\d+/.test(hash)) { clearInterval(gamePoll); gamePoll = null; document.body.classList.remove('fs-mode'); if (window.Music) Music.stop(); }
    current = out;
    const onHosting = S.mode === 'local' && /^https?:$/.test(location.protocol) && !/^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
    let banner = onHosting ? `<div class="note warn no-print" style="margin-bottom:16px"><b>⚠️ Aplikasi berjalan dalam MODE LOKAL (server tidak terdeteksi).</b> Data hanya tersimpan di browser ini, tidak ada login, dan murid tidak bisa ujian dari HP masing-masing (tidak ada token).
      <br>Pastikan folder <b>api</b> ikut terunggah dan PHP aktif. Cek: buka <a href="api/health" target="_blank">${esc(location.host + location.pathname.replace(/[^/]*$/, ''))}api/health</a> — kalau benar, isinya memuat <span class="kbd">"mode":"server"</span>.</div>` : '';
    const sub = S.subscription;
    if (S.saas && sub && sub.active && sub.status === 'trial' && r !== 'langganan') banner += `<div class="note cta no-print" style="margin-bottom:16px"><span>🎁 Masa coba gratis tersisa <b>${sub.daysLeft} hari</b>.</span> <a class="go-link" href="#/langganan">Pilih paket langganan</a></div>`;
    else if (S.saas && sub && sub.active && sub.status === 'active' && sub.daysLeft !== null && sub.daysLeft <= 7 && r !== 'langganan') banner += `<div class="note warn cta no-print" style="margin-bottom:16px"><span>⏳ Langganan berakhir dalam <b>${sub.daysLeft} hari</b>.</span> <a class="go-link" href="#/langganan">Perpanjang sekarang</a></div>`;
    view.innerHTML = `<div class="page${hashChanged ? " page-enter" : ""}">${banner}${out.html}</div>`;
    bindTilt(view);
    if (out.mount) out.mount(view);
    window.scrollTo({ top: 0 });
  }
  // Perbesar gambar soal saat diketuk
  document.addEventListener('click', e => {
    const im = e.target.closest && e.target.closest('img.zoomable');
    if (!im) return;
    const ov = document.createElement('div'); ov.className = 'img-zoom';
    ov.innerHTML = `<img src="${im.src}" alt=""><button class="btn ghost sm">✕ Tutup</button>`;
    ov.onclick = () => ov.remove(); document.body.appendChild(ov);
  });
  // Aksi global berbasis data-act
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'demo') {
      if (st().classes.length && !confirm('Tambahkan data contoh (2 kelas, 3 mapel) ke data yang sudah ada?')) return;
      S.seedDemo(); toast('Data contoh dimuat.'); route(); return;
    }
    if (current && current.actions && current.actions[act]) { e.preventDefault(); current.actions[act](el, e); }
  });

  /* ================= Beranda ================= */
  const apkUrl = () => location.origin + location.pathname.replace(/[^/]*$/, '') + 'unduh/asesmen-merdeka.apk';
  /** Tampilkan data login akun guru agar bisa langsung dibagikan. */
  function credModal(name, user, pw, email) {
    const url = location.origin + location.pathname.replace(/[^/]*$/, '') + 'app.html';
    const txt = `Akun Asesmen Merdeka untuk ${name}\nAlamat: ${url}\nUsername: ${user}${email ? '\natau email: ' + email : ''}\nPassword: ${pw}\n\nSetelah masuk, ganti password di menu Akun Guru.`;
    const m = modal(`<h2>✅ Akun siap dipakai</h2><p class="small muted" style="margin-top:0">Berikan data ini ke <b>${esc(name)}</b>. Ketik persis sama (huruf besar/kecil berpengaruh pada password).</p>
      <div class="cred-box"><div><span>Alamat</span><b>${esc(url)}</b></div><div><span>Username</span><b>${esc(user)}</b></div>${email ? `<div><span>atau Email</span><b>${esc(email)}</b></div>` : ''}<div><span>Password</span><b>${esc(pw)}</b></div></div>
      <div class="foot"><button class="btn ghost" data-act-c="copy">📋 Salin</button><button class="btn soft" data-act-c="wa">💬 Kirim via WhatsApp</button><button class="btn" data-close>Selesai</button></div>`);
    $('[data-act-c=copy]', m).onclick = () => (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Data login disalin.')).catch(() => prompt('Salin:', txt));
    $('[data-act-c=wa]', m).onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
  }
  function viewHome() {
    setTitle('Beranda', 'Kurikulum Merdeka — asesmen, penilaian, dan nilai rapor otomatis');
    renderCtx(false);
    const s = st();
    const nStudents = s.classes.reduce((n, c) => n + c.students.length, 0);
    const per = S.periode();
    const asms = s.assessments.filter(a => (a.periode || per) === per);
    const allScores = asms.filter(a => a.type !== 'diagnostik').flatMap(a => Object.values(s.scores[a.id] || {})).map(C.toNum).filter(C.isNum);
    const avg = C.mean(allScores);
    const stat = (ic, num, lbl) => `<div class="card stat tilt"><div class="blob"><span>${ic}</span></div><div class="z1"><div class="num">${num}</div><div class="lbl">${lbl}</div></div></div>`;
    const counts = {}; C.TYPE_ORDER.forEach(k => counts[k] = asms.filter(a => a.type === k).length);
    const empty = !s.classes.length && !s.subjects.length;
    return {
      html: `
      <div class="card hero tilt">
        <div class="z1">
          <h1>Asesmen Merdeka 🎓</h1>
          <p>Kelola semua jenis asesmen — dari <b>Asesmen Diagnostik</b>, <b>Formatif</b>, <b>Sumatif Lingkup Materi</b>, <b>Sumatif Tengah Semester</b>, sampai <b>Sumatif Akhir Semester/Tahun</b> — lengkap dengan penghitungan nilai rapor otomatis dan unggah soal PDF.</p>
          <div class="btns">
            ${empty ? '<button class="btn ghost lg" data-act="demo">✨ Muat Data Contoh</button><a class="btn ghost lg" href="#/data">Mulai dari Nol</a>'
          : '<a class="btn ghost lg" href="#/rekap">🧮 Lihat Nilai Akhir</a><a class="btn ghost lg" href="#/bank-soal">📄 Unggah Soal PDF</a>'}
          </div>
        </div>
        <div class="stage"><div class="big-cube"><div>SLM</div><div>STS</div><div>SAS</div><div>SAT</div><div>AD</div><div>AF</div></div></div>
      </div>
      ${homeOnboard()}
      ${homeJadwal()}
      ${window.PWA && PWA.inApp ? '' : `<div class="card app-promo" style="margin-top:18px">
        <div class="ap-ic">📲</div>
        <div class="ap-txt"><h3>Aplikasi Asesmen Merdeka untuk HP</h3><p class="small muted">Pasang di HP Android Anda dan murid: buka langsung dari ikon, layar penuh. Bagikan tautan atau QR ini ke murid.</p>
          <div class="btns"><a class="btn ok" href="${PWA ? PWA.apk : 'unduh/asesmen-merdeka.apk'}" download>🤖 Unduh Aplikasi Android</a><button class="btn soft" data-act="apk-copy">🔗 Salin Tautan</button><button class="btn soft" data-act="apk-wa">💬 Bagikan via WhatsApp</button><button class="btn ghost" data-act="apk-ios">🍎 iPhone</button></div></div>
        <div class="ap-qr" id="apk-qr-home"></div>
      </div>`}
      <div class="grid g4" style="margin-top:18px">
        ${stat('🏫', s.classes.length, 'Kelas')}
        ${stat('👩‍🎓', nStudents, 'Murid')}
        ${stat('🗒️', asms.length, 'Asesmen semester ini')}
        ${stat('📈', fmt(avg, 1), 'Rata-rata nilai')}
      </div>
      <h2 style="margin:26px 0 12px">Menu Asesmen</h2>
      <div class="grid g3">
        ${C.TYPE_ORDER.map(k => `<a class="card tile tilt" href="#/asesmen/${k}">
          <div class="ico3d z2">${T[k].icon}</div>
          <div class="z1"><h3>${T[k].name} <span class="pill pri">${T[k].short}</span></h3>
          <div class="old">Dulu: <s>${T[k].old}</s></div>
          <p class="small muted" style="margin:8px 0 6px">${T[k].desc}</p>
          <span class="pill">${counts[k]} asesmen</span> ${T[k].rapor === true ? '<span class="pill ok">Masuk rapor</span>' : T[k].rapor === 'opsional' ? '<span class="pill warn">Opsional</span>' : '<span class="pill">Tidak masuk rapor</span>'}</div>
        </a>`).join('')}
        <a class="card tile tilt" href="#/rekap"><div class="ico3d z2">🧮</div><div class="z1"><h3>Total Nilai Rapor</h3><div class="old">Rekap semua komponen</div>
          <p class="small muted" style="margin:8px 0 6px">Nilai Akhir = ${s.settings.weightsAkhir.slm}% rata-rata SLM + ${s.settings.weightsAkhir.sts}% STS + ${s.settings.weightsAkhir.akhir}% ${s.settings.semester === 'genap' ? 'SAT' : 'SAS'}${s.settings.includeFormatif ? ' + ' + s.settings.weightsAkhir.formatif + '% Formatif' : ''}.</p>
          <span class="pill ok">Otomatis</span></div></a>
        <a class="card tile tilt" href="#/kuis"><div class="ico3d z2">🎮</div><div class="z1"><h3>Kuis Seru (Live) <span class="pill ok">Baru</span></h3><div class="old">Kuis interaktif bergaya permainan</div>
          <p class="small muted" style="margin:8px 0 6px">Murid bergabung dari HP dengan kode, berlomba menjawab cepat, papan peringkat langsung, dan podium juara.</p></div></a>
        <a class="card tile tilt" href="#/bank-soal"><div class="ico3d z2">📄</div><div class="z1"><h3>Unggah Soal PDF</h3><div class="old">Format apa pun → format web</div>
          <p class="small muted" style="margin:8px 0 6px">Soal dari PDF otomatis dikenali (pilihan ganda, benar/salah, isian, uraian) lengkap dengan kunci, lalu bisa dikerjakan murid secara online.</p>
          <span class="pill">${s.questionSets.length} paket soal</span></div></a>
        <a class="card tile tilt" href="#/pengaturan"><div class="ico3d z2">🎨</div><div class="z1"><h3>Ubah Warna Tema</h3><div class="old">${S.PRESETS.length} pilihan + warna bebas</div>
          <p class="small muted" style="margin:8px 0 6px">Pilih warna, mode terang/gelap, dan kedalaman efek 3D sesuai selera.</p></div></a>
      </div>`,
      mount(v) {
        const box = $('#apk-qr-home', v);
        if (box) loadQR().then(() => { const q = window.qrcode(0, 'M'); q.addData(apkUrl()); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 3, margin: 2, scalable: true }) + '<small>Pindai untuk unduh</small>'; }).catch(() => box.remove());
      },
      actions: {
        'apk-copy': () => { const u = apkUrl(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast('Tautan aplikasi disalin.')).catch(() => prompt('Salin tautan ini:', u)); },
        'onb-hide': async () => { if (!await confirmBox('Sembunyikan panduan Langkah Awal? Anda bisa memunculkannya lagi dari menu Pengaturan & Tema.', 'Sembunyikan')) return; const st0 = st(); st0.settings.onb = Object.assign({}, st0.settings.onb, { hide: true }); S.save(); route(); },
        'apk-wa': () => window.open('https://wa.me/?text=' + encodeURIComponent('Pasang aplikasi Asesmen Merdeka di HP Android:\n' + apkUrl() + '\n\nSetelah terpasang, buka aplikasi lalu pilih Gabung Ujian/Kuis.'), '_blank'),
        'apk-ios': () => window.PWA && PWA.iosHelp()
      }
    };
  }

  /* ================= Istilah ================= */
  function viewGlossary() {
    setTitle('Istilah Lama → Istilah Baru', 'Mengacu pada Kurikulum Merdeka & Panduan Pembelajaran dan Asesmen terbaru');
    renderCtx(false);
    return {
      html: `<div class="card"><div class="table-wrap"><table><thead><tr><th>Istilah Lama (Kurikulum 2013 / KTSP)</th><th>Istilah Baru yang Dipakai Aplikasi</th></tr></thead>
      <tbody>${C.GLOSSARY.map(([o, n]) => `<tr><td class="muted"><s>${esc(o)}</s></td><td><b>${esc(n)}</b></td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><h3>Prinsip penilaian yang diterapkan</h3>
      <ul>
        <li><b>Asesmen Diagnostik</b> dipakai untuk memetakan kemampuan awal (kognitif) dan kondisi murid (non-kognitif); hasilnya <b>tidak</b> diolah menjadi nilai rapor.</li>
        <li><b>Asesmen Formatif</b> berfungsi sebagai umpan balik selama pembelajaran; secara default tidak dihitung ke rapor (bisa diaktifkan di Pengaturan).</li>
        <li><b>Asesmen Sumatif</b> (SLM, STS, SAS/SAT) diolah menjadi nilai rapor dengan bobot yang dapat diatur sekolah.</li>
        <li>Ketuntasan memakai <b>KKTP</b> (bukan KKM). Murid di bawah KKTP diarahkan ke <b>remedial</b>, murid yang sangat baik ke <b>pengayaan</b>.</li>
        <li>Rapor memuat <b>nilai akhir</b> dan <b>deskripsi capaian</b> per Tujuan Pembelajaran (TP) yang disusun otomatis.</li>
      </ul></div>`
    };
  }

  /* ================= Data Master ================= */
  /* ================= Impor daftar murid (Excel / CSV / tempel) ================= */
  let xlsxLoading = null;
  function loadXLSX() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (!xlsxLoading) xlsxLoading = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'lib/xlsx/xlsx.full.min.js'; sc.onload = () => res(window.XLSX); sc.onerror = () => { xlsxLoading = null; rej(new Error('Gagal memuat pembaca Excel. Periksa koneksi lalu coba lagi.')); }; document.head.appendChild(sc); });
    return xlsxLoading;
  }
  /** Baca file Excel/ODS/CSV → [{ name, rows }] (angka panjang & nol di depan dipertahankan). */
  async function readSheets(file) {
    const X = await loadXLSX();
    const wb = X.read(new Uint8Array(await file.arrayBuffer()), { type: 'array', cellDates: false, cellNF: true, codepage: 65001 });
    return wb.SheetNames.map(name => {
      const ws = wb.Sheets[name]; if (!ws || !ws['!ref']) return { name, rows: [] };
      const rg = X.utils.decode_range(ws['!ref']), rows = [];
      for (let r = rg.s.r; r <= Math.min(rg.e.r, rg.s.r + 5000); r++) {
        const row = [];
        for (let c = rg.s.c; c <= Math.min(rg.e.c, rg.s.c + 60); c++) {
          const cell = ws[X.utils.encode_cell({ r, c })]; let v = '';
          if (cell) {
            if (cell.t === 'n' && Number.isInteger(cell.v) && Math.abs(cell.v) < 1e17) { v = String(cell.v); if (cell.w && /^0\d+$/.test(cell.w.trim())) v = cell.w.trim(); }
            else v = cell.w != null && cell.t !== 's' ? cell.w : (cell.v == null ? '' : String(cell.v));
          }
          row.push(v);
        }
        rows.push(row);
      }
      // sel gabungan (merge): salin nilai ke seluruh area agar header bertingkat terbaca
      (ws['!merges'] || []).forEach(m => { const v = (rows[m.s.r - rg.s.r] || [])[m.s.c - rg.s.c]; if (!v) return; for (let r = m.s.r; r <= m.e.r; r++) for (let c = m.s.c; c <= m.e.c; c++) { const rr = rows[r - rg.s.r]; if (rr && !rr[c - rg.s.c] && r === m.s.r) rr[c - rg.s.c] = v; } });
      return { name, rows };
    });
  }
  const clsKey = n => String(n || '').toUpperCase().replace(/^KELAS\s*/, '').replace(/[^A-Z0-9]/g, '');
  const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  async function pickRosterFile(defaultCls) {
    const f = await pickFile('.xlsx,.xls,.xlsm,.ods,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv');
    if (!f) return;
    toast('Membaca ' + f.name + '…');
    try {
      const sheets = await readSheets(f);
      rosterModal(sheets, f.name.replace(/\.[^.]+$/, ''), defaultCls);
    } catch (e) { toast('File tidak bisa dibaca: ' + e.message, 'bad'); }
  }
  function pasteRoster(defaultCls) {
    const m = modal(`<h2>Tempel Daftar Murid</h2><p class="small muted" style="margin-top:0">Salin tabel dari Excel / Google Sheets / Word / Dapodik (boleh beserta judul kolomnya), lalu tempel di sini. Kolom nama, NIS/NISN, dan kelas dikenali otomatis. Bisa juga satu nama per baris.</p>
      <textarea id="rp-text" style="min-height:220px" placeholder="No	Nama	NISN&#10;1	Adinda Putri	0123456789&#10;2	Bagas Pratama	0123456790"></textarea>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="rp-ok">Lanjut → Periksa</button></div>`);
    $('#rp-ok', m).onclick = () => {
      const t = $('#rp-text', m).value; if (!t.trim()) return toast('Tempel daftar murid dulu.', 'bad');
      let rows = SiswaImport.textToRows(t);
      if (rows.every(r => r.length === 1)) rows = rows.map(r => [r[0].replace(/^\s*\d+\s*[.)]\s+/, '')]).map(r => { const mm = r[0].match(/^\s*(\d{4,})\s*[;,\-]?\s+(.+)$/); return mm ? [mm[1], mm[2]] : r; });
      if (rows.filter(r => r.some(c => c.trim())).length && rows.every(r => r.length <= 2) && !SiswaImport.parseSheet(rows).rows.length) rows = [['Nama']].concat(rows.map(r => [r[r.length - 1]]));
      closeModal(); rosterModal([{ name: 'Tempelan', rows }], 'Kelas Baru', defaultCls);
    };
  }
  /** Pratinjau & penyesuaian hasil baca, lalu impor. */
  function rosterModal(sheets, fileTitle, defaultCls) {
    const s = st();
    const maps = {}; // pengaturan kolom manual per sheet
    let w = SiswaImport.parseWorkbook(sheets, maps);
    if (!w.total) {
      modal(`<h2>Daftar murid tidak ditemukan</h2><div class="note warn">Kami tidak menemukan kolom nama murid di file ini.</div><p class="small">Pastikan ada kolom berisi nama murid (judul kolom seperti <b>Nama</b>, <b>Nama Siswa</b>, atau <b>Nama Peserta Didik</b> akan membantu). Sheet yang dibaca: ${sheets.map(x => esc(x.name)).join(', ')}.</p><div class="foot"><button class="btn" data-close>Tutup</button></div>`);
      return;
    }
    const oneOther = w.classes.length === 1 && (!defaultCls || clsKey(w.classes[0]) !== clsKey(defaultCls.name));
    const opt = { target: w.suggest === 'column' || oneOther ? 'column' : w.suggest === 'sheets' ? 'sheets' : defaultCls ? 'cur' : 'new', newName: w.classes.length === 1 ? w.classes[0] : fileTitle, idField: 'auto', title: null, skipDup: true, sheet: w.used[0].name };
    const allCaps = () => { const a = [].concat(...w.used.map(x => x.rows)); return a.filter(x => x.name === x.name.toUpperCase() && /[A-Z]/.test(x.name)).length >= a.length / 2; };
    if (opt.title === null) opt.title = allCaps();
    const idOf = x => opt.idField === 'nisn' ? (x.nisn || x.nis) : opt.idField === 'nis' ? (x.nis || x.nisn) : (x.nis || x.nisn);
    const hasBoth = () => w.used.some(sh => sh.map.nis !== undefined && sh.map.nisn !== undefined);
    // daftar rencana impor
    const plan = () => {
      const out = [];
      w.used.forEach(sh => sh.rows.forEach(x => {
        let cname;
        if (opt.target === 'cur') cname = defaultCls ? defaultCls.name : opt.newName;
        else if (opt.target === 'new') cname = opt.newName.trim() || 'Kelas Baru';
        else if (opt.target === 'column') cname = x.kelas || (defaultCls ? defaultCls.name : opt.newName);
        else cname = sh.name;
        out.push({ name: opt.title ? SiswaImport.titleCase(x.name) : x.name, nis: idOf(x), nisn: x.nisn || '', cname, jk: x.jk });
      }));
      const byKey = {}; s.classes.forEach(c => { byKey[clsKey(c.name)] = c; });
      out.forEach(x => {
        const c = opt.target === 'cur' && defaultCls ? defaultCls : byKey[clsKey(x.cname)];
        x.cls = c || null; x.isNewCls = !c;
        const dup = c && c.students.find(y => (x.nis && y.nis && y.nis === x.nis) || y.name.toLowerCase().replace(/\s+/g, ' ') === x.name.toLowerCase());
        x.dup = !!dup; x.dupRef = dup || null;
      });
      // duplikat di dalam file
      const seen = {}; out.forEach(x => { const k = clsKey(x.cname) + '|' + (x.nis || x.name.toLowerCase()); if (seen[k]) x.dupFile = true; seen[k] = 1; });
      return out;
    };
    const m = modal('<div id="rm"></div>', { wide: true, noFocus: true, sticky: true });
    const draw = () => {
      const p = plan(), sh = w.used.find(x => x.name === opt.sheet) || w.used[0];
      const add = p.filter(x => !(opt.skipDup && (x.dup || x.dupFile)));
      const newCls = [...new Set(add.filter(x => x.isNewCls).map(x => x.cname))];
      const width = Math.max(...(sheets.find(x => x.name === sh.name).rows.slice(0, 50).map(r => r.length)), 1);
      const colOpts = (f) => `<option value="">— tidak ada —</option>${Array.from({ length: width }, (_, i) => `<option value="${i}" ${sh.map[f] === i ? 'selected' : ''}>Kolom ${colName(i)}${sh.headers[i] ? ' · ' + esc(sh.headers[i].slice(0, 24)) : ''}</option>`).join('')}`;
      $('#rm', m).innerHTML = `<h2>📥 Impor Daftar Murid</h2>
        <div class="note ok" style="margin-bottom:10px">✅ Ditemukan <b>${w.total} murid</b>${w.used.length > 1 ? ` dari <b>${w.used.length} sheet</b>` : ''}${w.classes.length ? ` · kolom kelas: <b>${w.classes.map(esc).join(', ')}</b>` : ''}. Kolom dikenali otomatis — ubah di bawah bila ada yang tertukar.</div>
        ${[].concat(...w.used.map(x => x.warnings)).filter((x, i, a) => a.indexOf(x) === i).map(x => `<div class="note warn small" style="margin-bottom:6px">${esc(x)}</div>`).join('')}
        <div class="grid g2" style="gap:14px;align-items:start">
          <div>
            <h3 style="margin:6px 0">1. Kolom yang dibaca${w.used.length > 1 ? ` <select id="rm-sheet" style="width:auto;font-size:.85rem">${w.used.map(x => `<option ${x.name === sh.name ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : ''}</h3>
            <div class="row"><label class="field"><span>Nama murid</span><select data-col="name">${colOpts('name')}</select></label><label class="field"><span>NIS / NIPD</span><select data-col="nis">${colOpts('nis')}</select></label></div>
            <div class="row"><label class="field"><span>NISN</span><select data-col="nisn">${colOpts('nisn')}</select></label><label class="field"><span>Kelas / Rombel</span><select data-col="kelas">${colOpts('kelas')}</select></label></div>
            ${hasBoth() ? `<label class="field"><span>Nomor yang disimpan sebagai NIS/NISN (dipakai murid saat masuk ujian)</span><select id="rm-id"><option value="auto" ${opt.idField === 'auto' ? 'selected' : ''}>NIS (bila kosong pakai NISN)</option><option value="nisn" ${opt.idField === 'nisn' ? 'selected' : ''}>NISN</option></select></label>` : ''}
            <h3 style="margin:10px 0 6px">2. Masukkan ke kelas</h3>
            <div class="rm-targets">
              ${defaultCls ? `<label class="radio-row"><input type="radio" name="rm-t" value="cur" ${opt.target === 'cur' ? 'checked' : ''}> Kelas yang sedang dibuka: <b>${esc(defaultCls.name)}</b></label>` : ''}
              ${w.classes.length ? `<label class="radio-row"><input type="radio" name="rm-t" value="column" ${opt.target === 'column' ? 'checked' : ''}> Sesuai kolom <b>Kelas/Rombel</b> di file (${w.classes.length} kelas; kelas yang belum ada dibuat otomatis)</label>` : ''}
              ${w.used.length > 1 ? `<label class="radio-row"><input type="radio" name="rm-t" value="sheets" ${opt.target === 'sheets' ? 'checked' : ''}> Satu kelas per sheet (${w.used.map(x => esc(x.name)).join(', ')})</label>` : ''}
              <label class="radio-row"><input type="radio" name="rm-t" value="new" ${opt.target === 'new' ? 'checked' : ''}> Kelas baru / kelas bernama: <input id="rm-new" value="${esc(opt.newName)}" style="width:150px;padding:6px 8px"></label>
            </div>
            <label class="switch-row" style="margin-top:10px"><input type="checkbox" id="rm-title" ${opt.title ? 'checked' : ''}><span class="sw"></span><span><b>Rapikan NAMA KAPITAL</b><small>ADINDA PUTRI → Adinda Putri</small></span></label>
            <label class="switch-row" style="margin-top:8px"><input type="checkbox" id="rm-dup" ${opt.skipDup ? 'checked' : ''}><span class="sw"></span><span><b>Lewati murid yang sudah ada</b><small>Dicocokkan dengan NIS atau nama. NIS yang masih kosong akan dilengkapi.</small></span></label>
          </div>
          <div>
            <h3 style="margin:6px 0">3. Pratinjau</h3>
            <div class="table-wrap" style="max-height:340px;overflow:auto"><table><thead><tr><th class="num">No</th><th>NIS/NISN</th><th>Nama</th><th>Kelas</th><th></th></tr></thead><tbody>
              ${p.slice(0, 200).map((x, i) => `<tr style="${opt.skipDup && (x.dup || x.dupFile) ? 'opacity:.45' : ''}"><td class="num">${i + 1}</td><td>${esc(x.nis || '–')}</td><td>${esc(x.name)}</td><td>${esc(x.cname)}${x.isNewCls ? ' <span class="pill pri">baru</span>' : ''}</td><td>${x.dup ? '<span class="pill">sudah ada</span>' : x.dupFile ? '<span class="pill">ganda</span>' : ''}</td></tr>`).join('')}
            </tbody></table></div>${p.length > 200 ? `<p class="small muted">…dan ${p.length - 200} lainnya</p>` : ''}
          </div>
        </div>
        <div class="foot"><span class="small muted" style="margin-right:auto">${add.length} murid akan ditambahkan${newCls.length ? ` · ${newCls.length} kelas baru: ${newCls.map(esc).join(', ')}` : ''}</span><button class="btn ghost" data-close>Batal</button><button class="btn ok" id="rm-ok" ${add.length ? '' : 'disabled'}>📥 Impor ${add.length} Murid</button></div>`;
      $$('[data-close]', m).forEach(b => b.onclick = closeModal);
      const sel = $('#rm-sheet', m); if (sel) sel.onchange = () => { opt.sheet = sel.value; draw(); };
      $$('[data-col]', m).forEach(se => se.onchange = () => {
        const map = Object.assign({}, sh.map); if (se.value === '') delete map[se.dataset.col]; else map[se.dataset.col] = +se.value;
        if (map.name === undefined) { toast('Kolom nama wajib dipilih.', 'bad'); return draw(); }
        maps[sh.name] = { map, headerRow: sh.headerRow };
        w = SiswaImport.parseWorkbook(sheets, maps); if (!w.used.length) { delete maps[sh.name]; w = SiswaImport.parseWorkbook(sheets, maps); toast('Kolom itu tidak berisi nama.', 'bad'); }
        draw();
      });
      const idSel = $('#rm-id', m); if (idSel) idSel.onchange = () => { opt.idField = idSel.value; draw(); };
      $$('input[name=rm-t]', m).forEach(r => r.onchange = () => { opt.target = r.value; draw(); });
      $('#rm-new', m).oninput = e => { opt.newName = e.target.value; }; $('#rm-new', m).onchange = () => { if (opt.target !== 'new') opt.target = 'new'; draw(); };
      $('#rm-title', m).onchange = e => { opt.title = e.target.checked; draw(); };
      $('#rm-dup', m).onchange = e => { opt.skipDup = e.target.checked; draw(); };
      $('#rm-ok', m).onclick = () => {
        const p2 = plan(); let n = 0, filled = 0; const made = {};
        p2.forEach(x => {
          if (opt.skipDup && x.dupFile) return;
          if (opt.skipDup && x.dup) { if (x.dupRef && !x.dupRef.nis && x.nis) { x.dupRef.nis = x.nis; filled++; } if (x.dupRef && !x.dupRef.nisn && x.nisn) { x.dupRef.nisn = x.nisn; filled++; } return; }
          let c = x.cls || made[clsKey(x.cname)];
          if (!c) { c = { id: S.uid('c'), name: x.cname, fase: SiswaImport.faseOf(x.cname) || (defaultCls && defaultCls.fase) || 'D', students: [] }; s.classes.push(c); made[clsKey(x.cname)] = c; }
          c.students.push({ id: S.uid('s'), nis: x.nis || '', nisn: x.nisn || '', name: x.name }); n++;
        });
        const first = Object.values(made)[0] || (opt.target === 'cur' ? defaultCls : (p2.find(x => x.cls) || {}).cls);
        if (first) s.ui.classId = first.id;
        S.save(); closeModal(); route();
        toast(`${n} murid diimpor${Object.keys(made).length ? ', ' + Object.keys(made).length + ' kelas baru dibuat' : ''}${filled ? ', ' + filled + ' NIS dilengkapi' : ''}.`);
      };
    };
    draw();
  }

  function viewData(tab) {
    tab = tab || 'kelas';
    setTitle('Kelas, Murid & Mata Pelajaran', 'Data dasar yang dipakai semua asesmen');
    renderCtx(false);
    const s = st();
    ensureCtx();
    const cls = S.cls(s.ui.classId);
    const subj = S.subj(s.ui.subjectId);
    const tabs = `<div class="tabs"><button class="${tab === 'kelas' ? 'on' : ''}" data-act="tab" data-t="kelas">🏫 Kelas & Murid</button><button class="${tab === 'mapel' ? 'on' : ''}" data-act="tab" data-t="mapel">📘 Mapel & Tujuan Pembelajaran</button></div>`;
    let html = tabs;
    if (tab === 'kelas') {
      html += `<div class="grid" style="grid-template-columns: 280px 1fr; align-items:start" id="data-grid">
        <div class="card"><div class="card-head"><h3>Daftar Kelas</h3><div class="btns"><button class="btn sm" data-act="add-class">+ Kelas</button></div></div>
          <button class="btn soft sm" style="width:100%;margin-bottom:6px" data-act="xls-new" title="Buat kelas & murid sekaligus dari file Excel">📥 Impor Kelas & Murid dari Excel</button>
          ${s.classes.map(c => `<div class="btns" style="margin:6px 0"><button class="btn ${c.id === s.ui.classId ? '' : 'ghost'}" style="flex:1;justify-content:space-between" data-act="pick-class" data-id="${c.id}"><span>${esc(c.name)}</span><span class="small">${c.students.length} murid</span></button></div>`).join('') || '<p class="muted small">Belum ada kelas.</p>'}
          ${!s.classes.length ? '<button class="btn soft sm" data-act="demo">Muat data contoh</button>' : ''}
        </div>
        <div class="card">${cls ? `
          <div class="card-head"><h3>Murid ${esc(cls.name)} <span class="pill">Fase ${esc(cls.fase || '-')}</span></h3>
            <div class="btns"><button class="btn sm" data-act="add-student">+ Murid</button><button class="btn ok sm" data-act="xls-student">📥 Unggah Excel</button><button class="btn soft sm" data-act="bulk-student">📋 Tempel Daftar</button><button class="btn soft sm" data-act="photo-bulk">🖼 Foto</button><a class="btn soft sm" href="#/kartu">🪪 Kartu Ujian</a>
            <button class="btn ghost sm" data-act="edit-class">✏️ Kelas</button>${isAdminUser() ? '<button class="btn danger sm" data-act="del-class">Hapus Kelas</button>' : ''}</div></div>
          <div class="table-wrap"><table><thead><tr><th class="num">No</th><th>Foto</th><th>NIS</th><th>NISN</th><th>Nama Murid</th><th></th></tr></thead><tbody>
          ${cls.students.map((m, i) => `<tr><td class="num">${i + 1}</td><td><button class="ph-btn" data-act="photo-one" data-id="${m.id}" title="Pasang/ganti foto" ${m.photo ? `data-ph="${esc(m.photo)}"` : ''}>📷</button></td><td><input value="${esc(m.nis)}" data-f="nis" data-id="${m.id}" style="width:110px"></td><td><input value="${esc(m.nisn || '')}" data-f="nisn" data-id="${m.id}" style="width:120px" placeholder="–"></td><td><input value="${esc(m.name)}" data-f="name" data-id="${m.id}" style="width:100%"></td>
            <td><button class="btn ghost sm" data-act="del-student" data-id="${m.id}">🗑</button></td></tr>`).join('') || `<tr><td colspan="6" class="empty"><div style="padding:10px 0"><div style="font-size:34px">📥</div><b>Belum ada murid.</b><br>Klik <b>Unggah Excel</b> (format apa pun: Dapodik, daftar hadir, rekap nilai…) atau seret file Excel ke sini.<br><button class="btn ok" style="margin-top:10px" data-act="xls-student">📥 Unggah File Excel</button></div></td></tr>`}
          </tbody></table></div>` : '<div class="empty">Pilih atau buat kelas.</div>'}
        </div></div>`;
    } else {
      html += `<div class="grid" style="grid-template-columns: 280px 1fr; align-items:start" id="data-grid">
        <div class="card"><div class="card-head"><h3>Mata Pelajaran</h3>${mapelLocked() ? '' : '<button class="btn sm" data-act="add-subj">+ Mapel</button>'}</div>
          ${mapelLocked() ? '<p class="small muted" style="margin-top:0">🔒 Akun Anda untuk mapel di bawah ini. Butuh mapel lain? Hubungi pemilik aplikasi.</p>' : ''}
          ${s.subjects.map(m => `<div class="btns" style="margin:6px 0"><button class="btn ${m.id === s.ui.subjectId ? '' : 'ghost'}" style="flex:1;justify-content:space-between" data-act="pick-subj" data-id="${m.id}"><span>${esc(m.name)}</span><span class="small">${m.tps.length} TP</span></button></div>`).join('') || '<p class="muted small">Belum ada mapel.</p>'}
        </div>
        <div class="card">${subj ? `
          <div class="card-head"><h3>Tujuan Pembelajaran (TP) — ${esc(subj.name)}</h3>
            <div class="btns"><button class="btn sm" data-act="add-tp">+ TP</button><button class="btn soft sm" data-act="bulk-tp">📋 Tempel Daftar TP</button>
            <button class="btn ghost sm" data-act="edit-subj">✏️ Mapel</button>${isAdminUser() && !mapelLocked() ? '<button class="btn danger sm" data-act="del-subj">Hapus Mapel</button>' : ''}</div></div>
          <p class="small muted">TP dipakai untuk menandai asesmen sumatif agar deskripsi capaian rapor tersusun otomatis.</p>
          <div class="table-wrap"><table><thead><tr><th>Kode</th><th>Deskripsi Tujuan Pembelajaran</th><th></th></tr></thead><tbody>
          ${subj.tps.map(tp => `<tr><td><input value="${esc(tp.code)}" data-tf="code" data-id="${tp.id}" style="width:90px"></td><td><input value="${esc(tp.desc)}" data-tf="desc" data-id="${tp.id}" style="width:100%"></td>
            <td><button class="btn ghost sm" data-act="del-tp" data-id="${tp.id}">🗑</button></td></tr>`).join('') || '<tr><td colspan="3" class="empty">Belum ada TP.</td></tr>'}
          </tbody></table></div>` : '<div class="empty">Pilih atau buat mata pelajaran.</div>'}
        </div></div>`;
    }
    const nameModal = (title, fields, onSave) => {
      const m = modal(`<h2>${title}</h2>${fields.map(f => `<label class="field"><span>${f.label}</span>${f.type === 'select' ? `<select id="f-${f.k}">${f.options.map(o => `<option ${o === f.v ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input id="f-${f.k}" value="${esc(f.v || '')}" placeholder="${esc(f.ph || '')}">`}</label>`).join('')}
        <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="f-save">Simpan</button></div>`);
      const save = () => { const vals = {}; fields.forEach(f => vals[f.k] = $('#f-' + f.k, m).value.trim()); if (onSave(vals) !== false) { closeModal(); S.save(); route(); } };
      $('#f-save', m).onclick = save;
      m.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') save(); });
    };
    const bulk = (title, help, onSave) => {
      const m = modal(`<h2>${title}</h2><p class="small muted">${help}</p><textarea id="bulk" style="min-height:220px"></textarea>
        <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="b-save">Tambahkan</button></div>`);
      $('#b-save', m).onclick = () => { const n = onSave($('#bulk', m).value.split('\n').map(x => x.trim()).filter(Boolean)); closeModal(); S.save(); toast(n + ' data ditambahkan.'); route(); };
    };
    const FASE = ['A', 'B', 'C', 'D', 'E', 'F'];
    return {
      html,
      mount(v) {
        const dg = $('#data-grid', v);
        if (dg && tab !== 'mapel') {
          dg.addEventListener('dragover', e => { e.preventDefault(); dg.classList.add('drop-on'); });
          dg.addEventListener('dragleave', e => { if (!dg.contains(e.relatedTarget)) dg.classList.remove('drop-on'); });
          dg.addEventListener('drop', async e => {
            e.preventDefault(); dg.classList.remove('drop-on');
            const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return;
            if (!/\.(xlsx|xls|xlsm|ods|csv|txt)$/i.test(f.name)) return toast('Gunakan file Excel (.xlsx/.xls), ODS, atau CSV.', 'bad');
            try { rosterModal(await readSheets(f), f.name.replace(/\.[^.]+$/, ''), S.cls(st().ui.classId)); } catch (err) { toast('File tidak bisa dibaca: ' + err.message, 'bad'); }
          });
        }
        $$('input[data-f]', v).forEach(inp => inp.addEventListener('change', () => {
          const m = cls.students.find(x => x.id === inp.dataset.id); m[inp.dataset.f] = inp.value.trim(); S.save();
        }));
        $$('input[data-tf]', v).forEach(inp => inp.addEventListener('change', () => {
          const tp = subj.tps.find(x => x.id === inp.dataset.id); tp[inp.dataset.tf] = inp.value.trim(); S.save();
        }));
        if (window.innerWidth < 860) { const g = $('#data-grid', v); if (g) g.style.gridTemplateColumns = '1fr'; }
        fillPhotos(v);
      },
      actions: {
        tab: el => { location.hash = '#/data/' + el.dataset.t; },
        'pick-class': el => { s.ui.classId = el.dataset.id; S.save(); route(); },
        'pick-subj': el => { s.ui.subjectId = el.dataset.id; S.save(); route(); },
        'add-class': () => nameModal('Kelas Baru', [{ k: 'name', label: 'Nama kelas', ph: 'mis. VII A' }, { k: 'fase', label: 'Fase', type: 'select', options: FASE, v: 'D' }], v => {
          if (!v.name) return false; const g = SiswaImport.faseOf(v.name); const c = { id: S.uid('c'), name: v.name, fase: v.fase === 'D' && g ? g : v.fase, students: [] }; s.classes.push(c); s.ui.classId = c.id;
        }),
        'edit-class': () => nameModal('Ubah Kelas', [{ k: 'name', label: 'Nama kelas', v: cls.name }, { k: 'fase', label: 'Fase', type: 'select', options: FASE, v: cls.fase }], v => { cls.name = v.name || cls.name; cls.fase = v.fase; }),
        'del-class': async () => {
          if (!await confirmBox(`Hapus kelas <b>${esc(cls.name)}</b> beserta semua asesmen dan nilainya?`, 'Hapus')) return;
          s.assessments.filter(a => a.classId === cls.id).forEach(a => S.deleteAssessment(a.id));
          s.classes = s.classes.filter(c => c !== cls); S.save(); route();
        },
        'add-student': () => nameModal('Murid Baru', [{ k: 'nis', label: 'NIS (dipakai murid saat masuk ujian)' }, { k: 'nisn', label: 'NISN' }, { k: 'name', label: 'Nama lengkap' }], v => { if (!v.name) return false; cls.students.push({ id: S.uid('s'), nis: v.nis || v.nisn || '', nisn: v.nisn || '', name: v.name }); }),
        'bulk-student': () => pasteRoster(cls),
        'photo-bulk': () => photoBulk([cls], () => route()),
        'photo-one': el => photoOne(el, cls.students.find(x => x.id === el.dataset.id), () => route()),
        'xls-student': () => pickRosterFile(cls),
        'xls-new': () => pickRosterFile(null),
        'del-student': async el => { if (!await confirmBox('Hapus murid ini?', 'Hapus')) return; cls.students = cls.students.filter(x => x.id !== el.dataset.id); S.save(); route(); },
        'add-subj': () => nameModal('Mata Pelajaran Baru', [{ k: 'name', label: 'Nama mapel', ph: 'mis. Matematika' }], v => { if (!v.name) return false; const m = { id: S.uid('m'), name: v.name, tps: [] }; s.subjects.push(m); s.ui.subjectId = m.id; }),
        'edit-subj': () => nameModal('Ubah Mapel', [{ k: 'name', label: 'Nama mapel', v: subj.name }], v => { subj.name = v.name || subj.name; }),
        'del-subj': async () => {
          if (!await confirmBox(`Hapus mapel <b>${esc(subj.name)}</b> beserta semua asesmennya?`, 'Hapus')) return;
          s.assessments.filter(a => a.subjectId === subj.id).forEach(a => S.deleteAssessment(a.id));
          s.subjects = s.subjects.filter(x => x !== subj); S.save(); route();
        },
        'add-tp': () => nameModal('Tujuan Pembelajaran Baru', [{ k: 'code', label: 'Kode', v: 'TP ' + (subj.tps.length + 1) }, { k: 'desc', label: 'Deskripsi', ph: 'mis. Menjelaskan ...' }], v => { if (!v.desc) return false; subj.tps.push({ id: S.uid('tp'), code: v.code, desc: v.desc }); }),
        'bulk-tp': () => bulk('Tempel Daftar TP', 'Satu TP per baris. Kode otomatis, atau tulis <span class="kbd">TP 1. Deskripsi</span> / <span class="kbd">7.1 Deskripsi</span>.', lines => {
          lines.forEach(l => { const m = l.match(/^((?:TP\s*)?[\d.]+)\s*[.):\-]?\s+(.*)$/i); subj.tps.push({ id: S.uid('tp'), code: m ? m[1].trim() : 'TP ' + (subj.tps.length + 1), desc: m ? m[2] : l }); });
          return lines.length;
        }),
        'del-tp': el => { subj.tps = subj.tps.filter(x => x.id !== el.dataset.id); S.save(); route(); }
      }
    };
  }

  /* ================= Daftar asesmen per jenis ================= */
  function assessmentModal(type, existing, preset) {
    const s = st(); const cls = S.cls(s.ui.classId); const subj = S.subj(s.ui.subjectId);
    const a = existing || Object.assign({ type, title: '', date: new Date().toISOString().slice(0, 10), tpIds: [], qsetId: '', duration: 0, diagKind: 'kognitif', categories: 'Visual, Auditori, Kinestetik' }, preset || {});
    const isDiag = type === 'diagnostik';
    const defTitle = { diagnostik: 'Asesmen Diagnostik Kognitif', formatif: 'Asesmen Formatif ', slm: 'SLM ' + (S.assessmentsFor(cls.id, subj.id, 'slm').length + 1) + ' — ', sts: 'Sumatif Tengah Semester ' + (s.settings.semester === 'genap' ? 'Genap' : 'Ganjil'), sas: 'Sumatif Akhir Semester Ganjil', sat: 'Sumatif Akhir Tahun' }[type];
    const qsets = s.questionSets;
    const m = modal(`<h2>${existing ? 'Ubah' : 'Buat'} ${T[type].name}</h2>
      <p class="small muted">Kelas <b>${esc(cls.name)}</b> · Mapel <b>${esc(subj.name)}</b> · ${esc(S.periode())}</p>
      <label class="field"><span>Judul</span><input id="a-title" value="${esc(a.title || defTitle)}"></label>
      <div class="row"><label class="field"><span>Tanggal</span><input type="date" id="a-date" value="${esc(a.date)}"></label>
      ${isDiag ? `<label class="field"><span>Jenis diagnostik</span><select id="a-kind"><option value="kognitif" ${a.diagKind === 'kognitif' ? 'selected' : ''}>Kognitif (nilai 0–100)</option><option value="nonkognitif" ${a.diagKind === 'nonkognitif' ? 'selected' : ''}>Non-kognitif (kategori)</option></select></label>` : ''}</div>
      ${isDiag ? `<label class="field" id="cat-wrap" style="${a.diagKind === 'nonkognitif' ? '' : 'display:none'}"><span>Kategori non-kognitif (pisahkan dengan koma)</span><input id="a-cats" value="${esc(a.categories || '')}" placeholder="Visual, Auditori, Kinestetik"></label>` : ''}
      <div class="field"><span>Tujuan Pembelajaran yang diukur</span>
        <div style="max-height:160px;overflow:auto;border:1px solid var(--border);border-radius:10px;padding:8px">
        ${subj.tps.map(tp => `<label style="display:flex;gap:8px;padding:3px 0"><input type="checkbox" class="a-tp" value="${tp.id}" ${(a.tpIds || []).includes(tp.id) ? 'checked' : ''}><span><b>${esc(tp.code)}</b> ${esc(tp.desc)}</span></label>`).join('') || '<span class="small muted">Belum ada TP untuk mapel ini — tambahkan di Data Master.</span>'}
        </div></div>
      <div class="row"><label class="field"><span>Paket soal untuk ujian online (opsional)</span><select id="a-qset"><option value="">— Tanpa soal (input nilai manual) —</option>
        ${qsets.map(q => `<option value="${q.id}" ${a.qsetId === q.id ? 'selected' : ''}>${esc(q.title)} (${q.questions.length} soal)</option>`).join('')}</select></label>
        <label class="field" style="max-width:150px"><span>Durasi (menit, 0 = bebas)</span><input type="number" min="0" id="a-dur" value="${+a.duration || 0}"></label></div>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="a-save">Simpan</button></div>`);
    const kind = $('#a-kind', m); if (kind) kind.onchange = () => { $('#cat-wrap', m).style.display = kind.value === 'nonkognitif' ? '' : 'none'; };
    $('#a-save', m).onclick = () => {
      const obj = existing || Object.assign({ id: S.uid('a'), type, classId: cls.id, subjectId: subj.id, periode: S.periode(), created: Date.now() }, ownerStamp());
      obj.title = $('#a-title', m).value.trim() || defTitle;
      obj.date = $('#a-date', m).value;
      obj.tpIds = $$('.a-tp:checked', m).map(x => x.value);
      obj.qsetId = $('#a-qset', m).value;
      obj.duration = Math.max(0, +$('#a-dur', m).value || 0);
      if (isDiag) { obj.diagKind = kind.value; obj.categories = ($('#a-cats', m).value || ''); }
      if (!existing) s.assessments.push(obj);
      S.save(); closeModal(); toast('Asesmen disimpan.');
      location.hash = '#/asesmen/' + type + '/' + obj.id;
      route();
    };
  }

  function viewType(type) {
    const info = T[type];
    setTitle(info.icon + ' ' + info.name, 'Dulu: ' + info.old);
    renderCtx(true);
    const setup = needSetup(); if (setup) return { html: setup };
    const s = st(); const cls = S.cls(s.ui.classId); const subj = S.subj(s.ui.subjectId);
    const list = S.assessmentsFor(cls.id, subj.id, type);
    const tpName = id => { const t = subj.tps.find(x => x.id === id); return t ? t.code : '?'; };
    const isNonKog = a => a.type === 'diagnostik' && a.diagKind === 'nonkognitif';
    const cards = list.map(a => {
      const vals = cls.students.map(m => S.getScore(a.id, m.id));
      const stt = C.stats(vals, s.settings);
      const filled = vals.filter(v => v !== undefined && v !== null && v !== '').length;
      const q = a.qsetId && S.qset(a.qsetId);
      return `<div class="card tilt">
        <div class="z1">
          <div class="card-head"><h3>${esc(a.title)}</h3><span class="pill">${esc(a.date || '')}</span></div>
          <div class="btns" style="margin-bottom:10px">${ownerPill(a)}${(a.tpIds || []).map(id => `<span class="pill pri">${esc(tpName(id))}</span>`).join('')}${q ? `<span class="pill ok">📄 ${q.questions.length} soal online</span>` : ''}${isNonKog(a) ? '<span class="pill warn">Non-kognitif</span>' : ''}</div>
          ${isNonKog(a) ? `<p class="small muted">${filled}/${cls.students.length} murid terisi</p>` : `
          <div class="grid g3" style="gap:8px;margin-bottom:10px">
            <div><div class="small muted">Rata-rata</div><b style="font-size:1.3rem">${fmt(stt.avg, 1)}</b></div>
            <div><div class="small muted">Tertinggi</div><b style="font-size:1.3rem">${fmt(stt.max)}</b></div>
            <div><div class="small muted">Terendah</div><b style="font-size:1.3rem">${fmt(stt.min)}</b></div>
          </div>
          ${type === 'diagnostik' ? '' : `<div class="small muted">Ketercapaian (KKTP ${s.settings.kktp}): ${stt.tuntas}/${stt.n} murid</div><div class="bar" style="margin:6px 0 10px"><i style="width:${stt.persen || 0}%"></i></div>`}
          <div class="small muted">${filled}/${cls.students.length} nilai terisi</div>`}
          <div class="btns" style="margin-top:12px">
            <a class="btn sm" href="#/asesmen/${type}/${a.id}">${canEditAsm(a) ? '✍️ Input Nilai' : '👁 Lihat Nilai'}</a>
            ${S.mode === 'server' ? `<a class="btn ${q ? 'ok' : 'soft'} sm" href="#/asesmen/${type}/${a.id}">📱 Token Ujian${q && a.examOpen ? ' · ' + esc(a.examCode) : ''}</a>` : ''}
            ${q && S.mode !== 'server' ? `<a class="btn ok sm" href="#/ujian/${a.id}">▶ Kerjakan Online</a>` : ''}
            ${canEditAsm(a) ? `<button class="btn ghost sm" data-act="edit" data-id="${a.id}">⚙️</button>
            <button class="btn ghost sm" data-act="del" data-id="${a.id}">🗑</button>` : ''}
          </div>
        </div></div>`;
    }).join('');

    // Matriks semua asesmen jenis ini
    let matrix = '';
    if (list.length && !(type === 'diagnostik' && list.every(isNonKog))) {
      const numeric = list.filter(a => !isNonKog(a));
      const rows = cls.students.map((m, i) => {
        const vals = numeric.map(a => C.toNum(S.getScore(a.id, m.id)));
        const avg = C.mean(vals);
        return `<tr><td class="num">${i + 1}</td><td class="sticky-col">${esc(m.name)}</td>${vals.map(v => `<td class="num">${fmt(v)}</td>`).join('')}
          <td class="num"><b>${fmt(avg, 2)}</b></td><td>${type === 'diagnostik' ? `<span class="pill">${esc(C.diagnosticGroup(avg, s.settings) || '–')}</span>` : ketPill(avg)}</td></tr>`;
      }).join('');
      const colAvg = numeric.map(a => C.mean(cls.students.map(m => S.getScore(a.id, m.id))));
      matrix = `<div class="card"><div class="card-head"><h3>Rekap ${info.name} — ${esc(cls.name)}</h3>
        <div class="btns"><button class="btn soft sm" data-act="xls">⬇ Excel</button><button class="btn ghost sm" data-act="print">🖨 Cetak</button></div></div>
        <div class="table-wrap"><table id="type-matrix"><thead><tr><th class="num">No</th><th class="sticky-col">Nama Murid</th>${numeric.map((a, i) => `<th class="num" title="${esc(a.title)}">${info.short}${numeric.length > 1 ? ' ' + (i + 1) : ''}</th>`).join('')}<th class="num">Rata-rata</th><th>Keterangan</th></tr></thead>
        <tbody>${rows}</tbody><tfoot><tr><td></td><td class="sticky-col">Rata-rata kelas</td>${colAvg.map(v => `<td class="num">${fmt(v, 1)}</td>`).join('')}<td class="num">${fmt(C.mean(colAvg), 1)}</td><td></td></tr></tfoot></table></div></div>`;
    }

    return {
      html: `
      <div class="card"><div class="card-head"><h2 style="flex:1">${info.name} <span class="pill pri">${info.short}</span></h2>
        <button class="btn lg" data-act="new">+ Buat ${info.short === 'AD' || info.short === 'AF' ? info.name : info.short} Baru</button></div>
        <p class="muted" style="margin:0">${info.desc}</p>
        ${type === 'formatif' ? `<p class="small" style="margin:8px 0 0">${s.settings.includeFormatif ? '<span class="pill ok">Formatif saat ini DIHITUNG ke rapor</span>' : '<span class="pill">Formatif saat ini tidak dihitung ke rapor</span>'} — ubah di <a href="#/pengaturan">Pengaturan</a>.</p>` : ''}
      </div>
      ${list.length ? `<div class="grid auto" style="margin:18px 0">${cards}</div>${matrix}` : `<div class="card empty" style="margin-top:18px"><div class="big">${info.icon}</div><h3>Belum ada ${info.name}</h3><p>Buat asesmen baru, lalu isi nilai secara manual atau minta murid mengerjakan soal online dari PDF yang diunggah.</p><button class="btn" data-act="new">+ Buat Sekarang</button></div>`}`,
      actions: {
        new: () => assessmentModal(type),
        edit: el => assessmentModal(type, S.asm(el.dataset.id)),
        del: async el => { const a = S.asm(el.dataset.id); if (!canEditAsm(a)) return toast('Hanya pembuat atau admin sekolah yang boleh menghapus.', 'bad'); if (!await confirmBox(`Hapus <b>${esc(a.title)}</b> beserta seluruh nilainya?`, 'Hapus')) return; S.deleteAssessment(a.id); S.save(); route(); },
        xls: () => exportTable($('#type-matrix'), info.short + '_' + cls.name + '_' + subj.name),
        print: () => window.print()
      }
    };
  }

  /* ================= Input nilai satu asesmen ================= */
  function viewAssessment(type, id) {
    const a = S.asm(id);
    if (!a) { location.hash = '#/asesmen/' + type; return { html: '' }; }
    const s = st();
    s.ui.classId = a.classId; s.ui.subjectId = a.subjectId;
    const cls = S.cls(a.classId), subj = S.subj(a.subjectId), info = T[a.type];
    setTitle(`${info.icon} ${esc(a.title)}`, `${info.name} · ${esc(cls.name)} · ${esc(subj.name)} · ${esc(a.date || '')}`);
    renderCtx(false);
    const nonKog = a.type === 'diagnostik' && a.diagKind === 'nonkognitif';
    const cats = (a.categories || '').split(',').map(x => x.trim()).filter(Boolean);
    const isF = a.type === 'formatif';
    const showRemed = ['slm', 'sts', 'sas', 'sat'].includes(a.type);
    const subs = s.submissions[a.id] || {};
    const q = a.qsetId && S.qset(a.qsetId);

    const raw = sid => S.getScore(a.id, sid);
    const obj = sid => { const v = raw(sid); return v && typeof v === 'object' ? v : { score: v }; };
    const can = canEditAsm(a), dis = can ? '' : ' disabled';

    const rows = cls.students.map((m, i) => {
      const o = obj(m.id), sub = subs[m.id];
      const scoreVal = C.isNum(C.toNum(o.score)) ? C.toNum(o.score) : '';
      const eff = C.toNum(raw(m.id));
      let cells;
      if (nonKog) {
        cells = `<td><select data-cat="${m.id}"${dis}><option value="">—</option>${cats.map(c => `<option ${o.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></td>
          <td><input data-note="${m.id}" value="${esc(o.note || '')}" placeholder="Catatan" style="width:100%"${dis}></td>`;
      } else {
        cells = `<td class="num"><input class="score ${scoreClass(C.toNum(o.score))}" type="number" min="0" max="100" step="any" data-score="${m.id}" value="${scoreVal}"${dis}></td>
          ${showRemed ? `<td class="num">${C.isNum(C.toNum(o.score)) && C.toNum(o.score) < s.settings.kktp ? `<input class="score" type="number" min="0" max="100" step="any" data-remed="${m.id}" value="${C.isNum(o.remedial) ? o.remedial : ''}" title="Nilai remedial"${dis}>` : '<span class="muted small">–</span>'}</td><td class="num"><b data-eff="${m.id}">${fmt(eff)}</b></td>` : ''}
          <td data-ket="${m.id}">${a.type === 'diagnostik' ? `<span class="pill">${esc(C.diagnosticGroup(eff, s.settings) || '–')}</span>` : ketPill(eff)}</td>
          ${isF ? `<td><input data-note="${m.id}" value="${esc(o.note || '')}" placeholder="Umpan balik untuk murid" style="width:100%;min-width:200px"${dis}></td>` : ''}`;
      }
      const subCell = q ? `<td class="btns" style="flex-wrap:nowrap">${sub && (sub.auto === 'close' || sub.auto === 'time') ? `<span class="pill warn" title="${sub.auto === 'close' ? 'Dikumpulkan otomatis saat guru menutup ujian' : 'Dikumpulkan otomatis karena waktu habis'}">⏱</span>` : ''}${sub && sub.violations ? `<span class="pill bad" title="${sub.violations}× keluar dari halaman ujian${sub.auto ? ' — dikumpulkan otomatis' : ''}">⚠ ${sub.violations}${sub.auto ? ' ⛔' : ''}</span>` : ''}${sub ? `<button class="btn ${sub.result.needsReview ? 'soft' : 'ghost'} sm" data-act="review" data-id="${m.id}">${sub.result.needsReview ? '📝 Koreksi' : '👁 Jawaban'}</button>` : can ? `<a class="btn ghost sm" href="#/ujian/${a.id}/${m.id}">▶</a>` : '<span class="muted small">–</span>'}${can && S.mode === 'server' && (sub || a.examOpen) ? `<button class="btn ghost sm" data-act="tfix" data-id="${m.id}" title="Atasi masalah murid ini">🛠</button>` : ''}</td>` : '';
      return `<tr><td class="num">${i + 1}</td><td class="muted small">${esc(m.nis || '')}</td><td class="sticky-col">${esc(m.name)}</td>${cells}${subCell}</tr>`;
    }).join('');

    const head = nonKog ? '<th>Kategori</th><th>Catatan</th>' :
      `<th class="num">Nilai</th>${showRemed ? '<th class="num">Remedial</th><th class="num">Nilai Akhir</th>' : ''}<th>${a.type === 'diagnostik' ? 'Pemetaan' : 'Ketercapaian'}</th>${isF ? '<th>Umpan Balik</th>' : ''}`;

    function statsHtml() {
      if (nonKog) {
        const cnt = {}; cats.forEach(c => cnt[c] = 0);
        cls.students.forEach(m => { const c = obj(m.id).cat; if (c) cnt[c] = (cnt[c] || 0) + 1; });
        const max = Math.max(1, ...Object.values(cnt));
        return `<h3>Sebaran Kategori</h3><div class="chart3d">${Object.keys(cnt).map(k => `<div class="col"><div class="v">${cnt[k]}</div><div class="barz" style="height:${cnt[k] / max * 140}px"></div><div class="l">${esc(k)}</div></div>`).join('')}</div>`;
      }
      const vals = cls.students.map(m => raw(m.id));
      const stt = C.stats(vals, s.settings);
      let groups;
      if (a.type === 'diagnostik') {
        groups = s.settings.diagnosticBands.slice().sort((x, y) => y.min - x.min).map(b => ({ l: b.name, n: vals.map(C.toNum).filter(C.isNum).filter(v => C.diagnosticGroup(v, s.settings) === b.name).length }));
      } else {
        groups = s.settings.bands.slice().sort((x, y) => y.min - x.min).map(b => ({ l: b.label + ' · ' + b.name, n: vals.map(C.toNum).filter(C.isNum).filter(v => C.band(v, s.settings).label === b.label).length }));
      }
      const max = Math.max(1, ...groups.map(g => g.n));
      return `<div class="grid g4" style="gap:10px;margin-bottom:8px">
          <div><div class="small muted">Rata-rata</div><b style="font-size:1.5rem">${fmt(stt.avg, 1)}</b></div>
          <div><div class="small muted">Tertinggi</div><b style="font-size:1.5rem">${fmt(stt.max)}</b></div>
          <div><div class="small muted">Terendah</div><b style="font-size:1.5rem">${fmt(stt.min)}</b></div>
          <div><div class="small muted">${a.type === 'diagnostik' ? 'Terisi' : 'Tercapai'}</div><b style="font-size:1.5rem">${a.type === 'diagnostik' ? stt.n : (stt.n ? fmt(stt.persen, 1) + '%' : '–')}</b></div></div>
        <div class="chart3d">${groups.map(g => `<div class="col"><div class="v">${g.n}</div><div class="barz" style="height:${g.n / max * 130}px"></div><div class="l" title="${esc(g.l)}">${esc(g.l)}</div></div>`).join('')}</div>`;
    }

    const recompute = (sid) => {
      const o = obj(sid);
      const sc = C.toNum(o.score);
      const val = {};
      if (C.isNum(sc)) val.score = sc;
      if (o.note) val.note = o.note;
      if (C.isNum(o.remedial) && C.isNum(sc) && sc < s.settings.kktp) {
        val.remedial = o.remedial;
        const cap = s.settings.remedialCap !== false ? s.settings.kktp : 100;
        val.final = Math.max(sc, Math.min(o.remedial, cap));
      }
      if (o.cat) val.cat = o.cat;
      const keys = Object.keys(val);
      if (!keys.length) S.setScore(a.id, sid, null);
      else if (keys.length === 1 && keys[0] === 'score') S.setScore(a.id, sid, val.score);
      else S.setScore(a.id, sid, val);
    };

    return {
      html: `
      <div class="btns no-print" style="margin-bottom:14px"><a class="btn ghost sm" href="#/asesmen/${a.type}">← Kembali ke ${info.name}</a>${ownerPill(a)}
        ${!can ? '' : q ? (S.mode === 'server' ? `<a class="btn ghost sm" href="#/ujian/${a.id}" title="Murid mengerjakan bergantian di laptop/komputer ini">💻 Kerjakan di Perangkat Ini</a>` : `<a class="btn ok sm" href="#/ujian/${a.id}">▶ Murid Kerjakan Online (${q.questions.length} soal)</a>`) : `<button class="btn soft sm" data-act="link">📄 Hubungkan Paket Soal</button>`}
        ${can ? '<button class="btn ghost sm" data-act="edit">⚙️ Ubah Asesmen</button>' : ''}</div>
      ${!can ? roNote(a) + (a.examOpen && a.examCode ? `<div class="card" style="margin-bottom:18px"><b>📱 Ujian online sedang dibuka</b> · token <span class="kbd">${esc(a.examCode)}</span></div>` : '') : S.mode === 'server' ? (q ? examPanel(a) : `<div class="card exam-share" style="margin-bottom:18px"><div class="card-head"><h3>📱 Ujian dari HP Murid — Token & Link</h3><span class="pill">Belum ada soal</span></div>
        <p style="margin:0 0 10px">Asesmen ini <b>belum terhubung ke paket soal</b>, jadi belum bisa dikerjakan murid secara online.</p>
        <ol class="small" style="margin:0 0 12px;padding-left:18px"><li>Unggah soal di menu <a href="#/bank-soal">Bank Soal & Unggah PDF</a> (lewati bila sudah).</li><li>Klik <b>Hubungkan Paket Soal</b> di bawah, pilih paket soalnya, lalu Simpan.</li><li>Tombol <b>Buka Ujian & Buat Token</b> serta <b>Salin Link / WhatsApp</b> akan muncul di sini.</li></ol>
        <button class="btn" data-act="link">📄 Hubungkan Paket Soal</button></div>`) : ''}
      <div class="grid" style="grid-template-columns: minmax(0,1.6fr) minmax(280px,1fr); align-items:start" id="asm-grid">
        <div class="card">
          <div class="card-head"><h3>Daftar Nilai</h3>
            <div class="btns no-print">${S.mode === 'server' ? `<a class="btn ghost sm" href="#/riwayat/${a.id}" title="Siapa mengubah nilai & kapan">🕘 Riwayat</a>` : ''}${nonKog || !can ? '' : '<button class="btn soft sm" data-act="paste">📋 Tempel dari Excel</button><button class="btn ghost sm" data-act="fill">Isi Semua</button>'}<button class="btn soft sm" data-act="xls">⬇ Excel</button><button class="btn ghost sm" data-act="print">🖨</button></div></div>
          ${cls.students.length ? `<div class="table-wrap"><table id="score-table"><thead><tr><th class="num">No</th><th>NIS</th><th class="sticky-col">Nama Murid</th>${head}${q ? '<th>Online</th>' : ''}</tr></thead><tbody>${rows}</tbody></table></div>
          <p class="small muted no-print">Nilai tersimpan otomatis. Tekan <span class="kbd">Enter</span> untuk pindah ke murid berikutnya. ${showRemed ? `Nilai remedial dibatasi maksimal KKTP (${s.settings.kktp}) — bisa diubah di Pengaturan.` : ''}</p>` : '<div class="empty">Kelas ini belum memiliki murid. <a href="#/data">Tambah murid</a>.</div>'}
        </div>
        <div>
          <div class="card tilt"><div class="z1" id="stats-box">${statsHtml()}</div></div>
          <div class="card"><h3>Info</h3>
            <p class="small" style="margin:0 0 6px"><b>TP diukur:</b> ${(a.tpIds || []).map(id => { const t = subj.tps.find(x => x.id === id); return t ? `<span class="pill pri" title="${esc(t.desc)}">${esc(t.code)}</span>` : ''; }).join(' ') || '<span class="muted">–</span>'}</p>
            <p class="small muted" style="margin:0">${info.desc}</p></div>
        </div>
      </div>`,
      mount(v) {
        if (window.innerWidth < 1000) $('#asm-grid', v).style.gridTemplateColumns = '1fr';
        const refreshRow = sid => {
          const eff = C.toNum(raw(sid));
          const e = $(`[data-eff="${sid}"]`, v); if (e) e.textContent = fmt(eff);
          const k = $(`[data-ket="${sid}"]`, v); if (k) k.innerHTML = a.type === 'diagnostik' ? `<span class="pill">${esc(C.diagnosticGroup(eff, s.settings) || '–')}</span>` : ketPill(eff);
          $('#stats-box', v).innerHTML = statsHtml();
        };
        $$('input[data-score]', v).forEach((inp, idx, all) => {
          inp.addEventListener('input', () => {
            const sid = inp.dataset.score; const o = obj(sid);
            let n = inp.value === '' ? null : Math.max(0, Math.min(100, parseFloat(inp.value)));
            o.score = C.isNum(n) ? n : null;
            S.state.scores[a.id] = S.state.scores[a.id] || {};
            S.state.scores[a.id][sid] = o; recompute(sid); S.save();
            inp.className = 'score ' + scoreClass(n);
            refreshRow(sid);
          });
          inp.addEventListener('change', () => { if (showRemed) { const sc = C.toNum(obj(inp.dataset.score).score); const needs = C.isNum(sc) && sc < s.settings.kktp; const has = !!$(`[data-remed="${inp.dataset.score}"]`, v); if (needs !== has) { const y = window.scrollY; route(); window.scrollTo(0, y); } } });
          inp.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); const nx = all[idx + 1]; if (nx) { nx.focus(); nx.select(); } } if (e.key === 'ArrowUp') { e.preventDefault(); const pv = all[idx - 1]; if (pv) { pv.focus(); pv.select(); } } });
        });
        $$('input[data-remed]', v).forEach(inp => inp.addEventListener('input', () => {
          const sid = inp.dataset.remed; const o = obj(sid);
          o.remedial = inp.value === '' ? null : Math.max(0, Math.min(100, parseFloat(inp.value)));
          S.state.scores[a.id][sid] = o; recompute(sid); S.save(); refreshRow(sid);
        }));
        $$('input[data-note]', v).forEach(inp => inp.addEventListener('change', () => {
          const sid = inp.dataset.note; const o = obj(sid); o.note = inp.value.trim();
          S.state.scores[a.id] = S.state.scores[a.id] || {}; S.state.scores[a.id][sid] = o; recompute(sid); S.save();
        }));
        $$('select[data-exam-sel]', v).forEach(sel => sel.addEventListener('change', () => {
          const k = sel.dataset.examSel, val = +sel.value; linkedAsm(a).forEach(x => { if (canEditAsm(x)) x[k] = val; }); S.save();
          toast(val < 0 ? 'Pengawasan anti-nyontek dimatikan.' : val === 0 ? 'Murid yang keluar dari halaman soal diberi peringatan & dicatat.' : `Jawaban dikumpulkan otomatis setelah murid ${val}× keluar dari halaman soal.`);
        }));
        $$('select[data-cat]', v).forEach(sel => sel.addEventListener('change', () => {
          const sid = sel.dataset.cat; const o = obj(sid); o.cat = sel.value;
          S.state.scores[a.id] = S.state.scores[a.id] || {}; S.state.scores[a.id][sid] = o; recompute(sid); S.save();
          $('#stats-box', v).innerHTML = statsHtml();
        }));
      },
      actions: {
        edit: () => assessmentModal(a.type, a),
        link: () => assessmentModal(a.type, a),
        xls: () => exportTable($('#score-table'), a.title.replace(/[^\w\s-]/g, '') + '_' + cls.name),
        print: () => window.print(),
        fill: () => {
          const m = modal(`<h2>Isi nilai yang masih kosong</h2><label class="field"><span>Nilai</span><input type="number" id="fill-v" value="${s.settings.kktp}"></label><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="fill-ok">Isi</button></div>`);
          $('#fill-ok', m).onclick = () => { const v = +$('#fill-v', m).value; cls.students.forEach(st2 => { if (!C.isNum(C.toNum(raw(st2.id)))) { const o = obj(st2.id); o.score = v; S.state.scores[a.id] = S.state.scores[a.id] || {}; S.state.scores[a.id][st2.id] = o; recompute(st2.id); } }); S.save(); closeModal(); route(); };
        },
        paste: () => {
          const m = modal(`<h2>Tempel Nilai dari Excel</h2><p class="small muted">Salin satu kolom nilai dari Excel/Spreadsheet (urut sesuai daftar murid), atau dua kolom <span class="kbd">Nama[Tab]Nilai</span> agar dicocokkan berdasarkan nama.</p><textarea id="pv" style="min-height:220px"></textarea><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="pv-ok">Terapkan</button></div>`);
          $('#pv-ok', m).onclick = () => {
            const lines = $('#pv', m).value.split('\n').map(x => x.trim()).filter(Boolean);
            let n = 0;
            const norm = x => x.toLowerCase().replace(/[^a-z]/g, '');
            lines.forEach((l, i) => {
              const parts = l.split(/\t|;/).map(x => x.trim());
              let target = null, val = null;
              if (parts.length >= 2) {
                val = parseFloat(parts[parts.length - 1].replace(',', '.'));
                const nm = norm(parts.slice(0, -1).find(p => /[a-z]/i.test(p)) || '');
                target = cls.students.find(x => norm(x.name) === nm) || cls.students.find(x => nm && norm(x.name).startsWith(nm)) || cls.students.find(x => x.nis && parts.includes(x.nis));
              } else { val = parseFloat(l.replace(',', '.')); target = cls.students[i]; }
              if (target && C.isNum(val)) { const o = obj(target.id); o.score = Math.max(0, Math.min(100, val)); S.state.scores[a.id] = S.state.scores[a.id] || {}; S.state.scores[a.id][target.id] = o; recompute(target.id); n++; }
            });
            S.save(); closeModal(); toast(n + ' nilai diterapkan.'); route();
          };
        },
        review: el => reviewModal(a, el.dataset.id),
        tfix: el => {
          const m = cls.students.find(x => x.id === el.dataset.id), sub = (st().submissions[a.id] || {})[el.dataset.id];
          fixModal({
            name: m ? m.name : '', finished: !!sub, token: true, timed: !!a.duration,
            info: sub ? 'Sudah mengumpulkan · nilai ' + fmt(sub.result.score, 1) : 'Belum mengumpulkan (mungkin sedang mengerjakan)',
            onContinue: async () => { const r = await S.api('exam-admin', { body: { assessmentId: a.id, studentId: el.dataset.id, mode: 'continue' } }); return r.kept + ' jawaban dipertahankan'; },
            onRestart: async () => { await S.api('exam-admin', { body: { assessmentId: a.id, studentId: el.dataset.id, mode: 'restart' } }); },
            done: async () => { await S.pull(true); route(); }
          });
        },
        'exam-link': () => linkClassesModal(a, keepScroll),
        'exam-go': async () => {
          const n = ($('#lobby-names') && $('#lobby-names').dataset.n) || 0;
          if (!await confirmBox(`Mulai ujian sekarang?<br><span class="small">${n ? `<b>${n} murid</b> di ruang tunggu akan langsung mulai mengerjakan.` : 'Belum ada murid di ruang tunggu. Murid yang masuk setelah ini langsung mengerjakan.'}</span>`, '▶ Mulai')) return;
          const t = Date.now(); linkedAsm(a).forEach(x => { if (canEditAsm(x)) x.goAt = t; }); S.save(); await S.flush(); keepScroll(); toast('Ujian dimulai! Semua murid di ruang tunggu mulai mengerjakan.');
        },
        'exam-toggle': async () => {
          if (!a.examCode) a.examCode = newExamCode();
          const open = !a.examOpen;
          if (!open && S.mode === 'server') {
            // Tutup & Kumpulkan otomatis: jawaban murid yang masih mengerjakan dinilai dan dikumpulkan
            const ids = linkedAsm(a).filter(x => canEditAsm(x)).map(x => x.id);
            let dry = { count: 0, students: [] };
            try { dry = await S.api('exam-close', { body: { assessmentIds: ids, dry: true } }); } catch (e) { toast(e.message, 'bad'); return; }
            const msg = dry.count
              ? `<b>${dry.count} murid masih mengerjakan:</b><br><span class="small">${dry.students.map(x => esc(x.name)).join(', ')}</span><br><br>Jawaban terakhir mereka yang sudah tersimpan akan <b>dikumpulkan & dinilai otomatis</b>, lalu ujian ditutup.`
              : 'Tutup ujian sekarang? Murid tidak bisa masuk lagi dengan token ini.';
            if (!await confirmBox(msg, dry.count ? '⏹ Tutup & Kumpulkan' : 'Tutup Ujian')) return;
            let done = { count: 0 };
            if (dry.count) { try { done = await S.api('exam-close', { body: { assessmentIds: ids } }); } catch (e) { toast(e.message, 'bad'); return; } }
            linkedAsm(a).forEach(x => { if (canEditAsm(x)) { x.examOpen = false; x.examCode = a.examCode; } }); S.save();
            await S.pull(true).catch(() => {}); route();
            toast(done.count ? `Ujian ditutup. ${done.count} jawaban dikumpulkan otomatis.` : 'Ujian ditutup.');
            return;
          }
          linkedAsm(a).forEach(x => { if (canEditAsm(x)) { x.examOpen = open; x.examCode = a.examCode; if (open) { if (x.waitStart === undefined) x.waitStart = true; delete x.goAt; } } }); S.save(); keepScroll();
          toast(a.examOpen ? 'Ujian dibuka. Bagikan token ' + a.examCode + ' ke murid.' + (a.waitStart ? ' Murid menunggu sampai Anda menekan ▶ Mulai.' : '') : 'Ujian ditutup.');
        },
        'exam-opt': el => { const v = !a[el.dataset.k]; linkedAsm(a).forEach(x => { if (canEditAsm(x)) x[el.dataset.k] = v; }); S.save(); keepScroll(); },
        'exam-newcode': async () => {
          if (!await confirmBox('Buat token baru?<br><span class="small">Murid yang <b>sedang mengerjakan</b> tetap bisa menyimpan dan mengumpulkan jawabannya. Murid yang <b>belum mulai</b> harus memakai token baru.</span>', 'Buat Token Baru')) return;
          const c = newExamCode();
          // token lama diingat agar ujian yang sedang berjalan tetap bisa dikumpulkan
          linkedAsm(a).forEach(x => { if (!canEditAsm(x)) return; if (x.examCode && x.examCode !== c) x.prevCodes = [x.examCode].concat((x.prevCodes || []).filter(k => k !== x.examCode && k !== c)).slice(0, 10); x.examCode = c; });
          S.save(); keepScroll(); toast('Token baru: ' + c + '. Murid yang sedang mengerjakan tetap bisa mengumpulkan.');
        },
        'exam-wa': () => {
          const subj = S.subj(a.subjectId);
          const txt = `Ujian ${a.title} (${subj ? subj.name : ''}) sudah dibuka.\nToken: ${a.examCode}\nKerjakan di: ${examLink(a)}\nMasuk dengan memilih nama dan mengisi NIS.`;
          window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
        },
        'exam-copy': () => { const t = examLink(a); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Tautan disalin.'), () => prompt('Salin tautan ini:', t)); },
        'refresh': async () => { await S.flush(); const ch = await S.pull(); keepScroll(); toast(ch ? 'Data diperbarui.' : 'Belum ada perubahan baru.'); }
      }
    };
  }

  /* ---- Panel ujian online murid (mode server) ---- */
  function newExamCode() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = '';
    const r = crypto.getRandomValues(new Uint32Array(6));
    for (let i = 0; i < 6; i++) c += abc[r[i] % abc.length];
    return c;
  }
  function examLink(a) { return location.origin + location.pathname.replace(/[^/]*$/, '') + 'ujian.html?token=' + (a.examCode || ''); }
  /** Asesmen yang berbagi token yang sama (satu ujian untuk beberapa kelas). */
  const linkedAsm = a => a.linkId ? st().assessments.filter(x => x.linkId === a.linkId) : [a];
  function linkClassesModal(a, done) {
    const s = st(), group = linkedAsm(a), inGroup = cid => group.some(x => x.classId === cid);
    const m = modal(`<h2>🏫 Satu token untuk beberapa kelas</h2>
      <p class="small muted" style="margin-top:0">Murid dari kelas yang dicentang memakai token <b>${esc(a.examCode)}</b> yang sama, memilih kelas & namanya, lalu nilainya masuk ke daftar nilai kelas masing-masing (asesmen "${esc(a.title)}" dibuat otomatis untuk tiap kelas).</p>
      <div class="pz-nums">${s.classes.map(c => `<label class="pz-num" style="min-width:auto"><input type="checkbox" value="${esc(c.id)}" ${inGroup(c.id) ? 'checked' : ''} ${c.id === a.classId ? 'disabled' : ''}><span style="padding:0 12px">${esc(c.name)} <small>(${c.students.length})</small></span></label>`).join('')}</div>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="lk-ok">Simpan</button></div>`);
    $('#lk-ok', m).onclick = () => {
      const want = $$('.pz-num input:checked', m).map(x => x.value).concat([a.classId]);
      if (!a.linkId) a.linkId = S.uid('lk');
      want.forEach(cid => {
        if (linkedAsm(a).some(x => x.classId === cid)) return;
        const copy = Object.assign({}, a, { id: S.uid('a'), classId: cid, created: Date.now() }, ownerStamp());
        delete copy.tpIds; copy.tpIds = (a.tpIds || []).slice();
        s.assessments.push(copy);
      });
      linkedAsm(a).forEach(x => { if (want.indexOf(x.classId) < 0 && x.id !== a.id) { x.examOpen = false; delete x.linkId; } });
      S.save(); closeModal(); toast('Token ' + a.examCode + ' berlaku untuk ' + want.length + ' kelas.'); done();
    };
  }
  let lobbyT = null, lobbyLast = null;
  const lobbyCount = r => r ? r.waiting.length + ' murid siap' + (r.working ? ' · ' + r.working + ' mengerjakan' : '') + (r.done ? ' · ' + r.done + ' selesai' : '') : 'memuat…';
  const lobbyNames = r => !r ? '' : r.waiting.length ? r.waiting.map(x => `<span class="pill">${esc(x)}</span>`).join(' ') : '<span class="muted">Belum ada murid yang siap. Bagikan token/link ke murid.</span>';
  async function lobbyTick() {
    const box = document.getElementById('lobby-box'); if (!box || S.mode !== 'server') return;
    try {
      const ids = box.dataset.ids, r = await S.api('exam-lobby', { body: { assessmentIds: ids.split(',') } }); lobbyLast = Object.assign(r, { ids });
      const nm = $('#lobby-names'), n = $('#lobby-n'); if (!nm || !n) return;
      n.textContent = lobbyCount(r); nm.dataset.n = r.waiting.length; nm.innerHTML = lobbyNames(r);
    } catch (e) { /* coba lagi */ }
  }
  function lobbyWatch() { if (!lobbyT) lobbyT = setInterval(lobbyTick, 4000); setTimeout(lobbyTick, 150); }
  function examPanel(a) {
    if (a.examOpen && a.waitStart && !a.goAt) lobbyWatch();
    const cls = S.cls(a.classId); const subs = st().submissions[a.id] || {};
    const done = cls.students.filter(m => subs[m.id]).length;
    const review = cls.students.filter(m => subs[m.id] && subs[m.id].result && subs[m.id].result.needsReview).length;
    const link = examLink(a);
    return `<div class="card exam-share ${a.examOpen ? 'open' : ''}" style="margin-bottom:18px">
      <div class="card-head"><h3>📱 Ujian dari HP Murid — Token & Link</h3><span class="pill ${a.examOpen ? 'ok' : ''}">${a.examOpen ? '● Ujian dibuka' : 'Ujian belum dibuka'}</span></div>
      <div class="exam-share-grid">
        <div class="exam-token">
          ${a.examOpen ? `<div class="small muted">Token ujian</div><div class="score-big token-big">${esc(a.examCode)}</div>`
            : `<div style="font-size:42px">🔒</div><div class="small muted">Klik tombol di bawah untuk membuat token</div>`}
          <button class="btn ${a.examOpen ? 'danger' : 'ok'} ${a.examOpen ? 'sm' : 'lg'}" data-act="exam-toggle" style="margin-top:10px">${a.examOpen ? '■ Tutup Ujian' : '▶ Buka Ujian & Buat Token'}</button>
        </div>
        <div>
          ${a.examOpen ? `
            <div class="small"><b>Bagikan ke murid</b> (mis. lewat WhatsApp):</div>
            <div class="share-link"><input readonly value="${esc(link)}" onclick="this.select()"><button class="btn soft sm" data-act="exam-copy">🔗 Salin Link</button><button class="btn ok sm" data-act="exam-wa">💬 WhatsApp</button></div>
            <ol class="small" style="margin:8px 0;padding-left:18px">
              <li>Murid membuka link di atas — atau buka <b>${esc(location.host + location.pathname.replace(/[^/]*$/, ''))}gabung</b>, menulis nama, lalu mengetik token <b>${esc(a.examCode)}</b>.</li>
              <li>Murid memilih namanya, lalu mengisi <b>NIS</b>.</li>
              <li>Nilai otomatis masuk ke daftar nilai di bawah.</li>
            </ol>`
          : `<p class="small" style="margin-top:0">Agar murid mengerjakan dari <b>HP/laptop masing-masing</b>:</p>
            <ol class="small" style="margin:0 0 8px;padding-left:18px"><li>Klik <b>Buka Ujian & Buat Token</b>.</li><li>Bagikan link atau token yang muncul ke murid.</li><li>Tutup ujian bila waktu sudah selesai.</li></ol>`}
          <div class="btns" style="margin:6px 0">
            <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-act="exam-opt" data-k="shuffle" ${a.shuffle ? 'checked' : ''}> Acak urutan soal</label>
            <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-act="exam-opt" data-k="hideScore" ${a.hideScore ? 'checked' : ''}> Sembunyikan nilai dari murid</label>
            <label class="small" style="display:flex;gap:6px;align-items:center" title="Murid yang sudah siap menunggu di ruang tunggu bermusik sampai guru menekan Mulai"><input type="checkbox" data-act="exam-opt" data-k="waitStart" ${a.waitStart ? 'checked' : ''}> ⏳ Murid menunggu guru menekan Mulai</label>
            <label class="small" style="display:flex;gap:6px;align-items:center" title="Layar penuh, tombol Kembali ditahan, salin/tempel mati, keluar dari halaman soal dicatat & diberi peringatan">🛡 Anti-nyontek <select data-exam-sel="maxViol" style="padding:4px 8px;font-size:.85rem">${[[-1, 'Mati'], [0, 'Peringatan & catat saja'], [1, 'Kumpulkan otomatis setelah 1× keluar'], [2, 'Kumpulkan otomatis setelah 2× keluar'], [3, 'Kumpulkan otomatis setelah 3× keluar'], [5, 'Kumpulkan otomatis setelah 5× keluar']].map(([v, t]) => `<option value="${v}" ${(a.maxViol === undefined || a.maxViol === null ? 3 : +a.maxViol) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
            ${a.examOpen ? '<button class="btn ghost sm" data-act="exam-newcode">↻ Ganti Token</button>' : ''}
          </div>
          ${a.examOpen ? `<div class="small" style="margin:4px 0 8px">🏫 Kelas: ${linkedAsm(a).map(x => { const c = S.cls(x.classId), sb = st().submissions[x.id] || {}; return c ? `<span class="pill ${x.id === a.id ? 'pri' : ''}">${esc(c.name)} · ${c.students.filter(m => sb[m.id]).length}/${c.students.length}</span>` : ''; }).join(' ')} <button class="btn ghost sm" data-act="exam-link">＋ Kelas lain (token sama)</button></div>` : ''}
          ${a.examOpen && a.waitStart ? (a.goAt ? `<div class="note ok" style="margin:6px 0">✅ Ujian dimulai pukul <b>${new Date(a.goAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</b>. Murid yang baru masuk langsung mengerjakan.</div>`
            : `<div class="lobby-box" id="lobby-box" data-ids="${linkedAsm(a).map(x => x.id).join(',')}"><div class="lobby-head"><span class="lobby-pulse"></span><b>Ruang tunggu</b> <span class="pill" id="lobby-n">${lobbyCount(lobbyLast && lobbyLast.ids === linkedAsm(a).map(x => x.id).join(',') ? lobbyLast : null)}</span></div><div class="lobby-names small" id="lobby-names" data-n="${lobbyLast ? lobbyLast.waiting.length : 0}">${lobbyNames(lobbyLast && lobbyLast.ids === linkedAsm(a).map(x => x.id).join(',') ? lobbyLast : null)}</div>
              <button class="btn ok lg" data-act="exam-go" style="width:100%;margin-top:8px">▶ Mulai Ujian Sekarang</button></div>`) : ''}
          ${a.examOpen && S.mode === 'server' ? `<a class="btn sm lb-cta" href="#/pantau/live/${linkedAsm(a).map(x => x.id).join(',')}">🏆 Tonton Peringkat Langsung</a>` : ''}
          <div class="small muted">Sudah mengumpulkan: <b>${done}/${cls.students.length}</b>${review ? ` · <span style="color:var(--warn)">${review} perlu koreksi uraian</span>` : ''} · <a href="#" data-act="refresh">🔄 muat ulang hasil</a></div>
          <div class="bar" style="margin-top:6px"><i style="width:${cls.students.length ? done / cls.students.length * 100 : 0}%"></i></div>
        </div>
      </div></div>`;
  }

  /**
   * Atasi masalah satu murid tanpa mengulang ujian murid lain.
   * o: {name, info, finished, violations, timed, token, onContinue(addMin, clearViolations), onRestart(), onKick(), done()}
   */
  function fixModal(o) {
    const m = modal(`<h2>🛠 Atasi Masalah: ${esc(o.name)}</h2><p class="small muted" style="margin-top:0">${esc(o.info || '')}</p>
      <p class="small" style="margin-top:0">Hanya murid ini yang terpengaruh — murid lain tidak perlu mengulang.</p>
      <div class="fix-opt"><div><b>▶ Lanjutkan mengerjakan</b><small>Jawaban yang sudah ada <b>tetap tersimpan</b>. Cocok untuk: HP mati/keluar, terkunci karena pelanggaran, tidak sengaja menekan Selesai, waktu habis.${o.token ? ' Waktu dimulai lagi saat murid menekan Mulai.' : ''}</small>
        ${!o.token && o.timed ? `<label class="small">Tambah waktu <select id="fx-add">${[0, 5, 10, 15, 20, 30, 45, 60].map(x => `<option value="${x}" ${x === 10 ? 'selected' : ''}>${x ? '+' + x + ' menit' : 'tidak'}</option>`).join('')}</select></label>` : ''}
        ${!o.token && o.violations ? `<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="fx-viol" checked> Hapus catatan ${o.violations} pelanggaran</label>` : ''}</div>
        <button class="btn ok" id="fx-cont">▶ Lanjutkan</button></div>
      <div class="fix-opt"><div><b>↻ Ulang dari awal</b><small>Semua jawaban & nilai murid ini <b>dihapus</b>, lalu ia mengerjakan dari nomor 1. Cocok bila ada kecurangan atau ujian salah dikerjakan.</small></div>
        <button class="btn danger" id="fx-rst">↻ Ulang</button></div>
      ${o.onKick ? `<div class="fix-opt"><div><b>🚫 Keluarkan</b><small>Hapus peserta ini dari daftar. Cocok bila murid salah memilih nama (nama dipakai teman) — nama itu bisa dipilih lagi oleh pemiliknya.</small></div>
        <button class="btn ghost" id="fx-kick">🚫 Keluarkan</button></div>` : ''}
      <p class="small muted">Setelah dibuka kembali, minta murid membuka lagi tautan/token yang sama${o.token ? '' : ' (layar murid juga berpindah otomatis dalam beberapa detik)'}.</p>
      <div class="foot"><button class="btn ghost" data-close>Tutup</button></div>`, { noFocus: true });
    const run = async (fn, msg, confirmMsg) => {
      if (confirmMsg && !await confirmBox(confirmMsg, 'Ya')) return;
      try { const r = await fn(); closeModal(); toast(msg + (typeof r === 'string' ? ' — ' + r : '') + '.'); await o.done(); } catch (e) { toast(e.message, 'bad'); }
    };
    $('#fx-cont', m).onclick = () => run(() => o.onContinue($('#fx-add', m) ? +$('#fx-add', m).value : 0, $('#fx-viol', m) ? $('#fx-viol', m).checked : false), 'Ujian ' + o.name + ' dibuka kembali');
    $('#fx-rst', m).onclick = () => run(o.onRestart, 'Ujian ' + o.name + ' diulang dari awal', `Hapus semua jawaban & nilai <b>${esc(o.name)}</b> lalu ulang dari awal?`);
    if (o.onKick) $('#fx-kick', m).onclick = () => run(o.onKick, o.name + ' dikeluarkan', `Keluarkan <b>${esc(o.name)}</b> dari daftar peserta?`);
  }

  /* ---- Koreksi jawaban online ---- */
  function reviewModal(a, sid, after) {
    const s = st(); const q = S.qset(a.qsetId); const sub = s.submissions[a.id] && s.submissions[a.id][sid];
    const stu = S.cls(a.classId).students.find(x => x.id === sid);
    if (!q || !sub) return;
    const canRv = canEditAsm(a);
    const manual = Object.assign({}, sub.manual || {});
    const render = () => {
      const res = P.grade(q.questions, sub.answers, manual);
      const hasUr = canRv && S.mode === 'server' && q.questions.some(x => x.type === 'uraian' && sub.answers[x.id] && String(sub.answers[x.id]).trim());
      return `<h2>Jawaban ${esc(stu ? stu.name : '')}</h2>${hasUr ? '<div class="note small ai-rv"><span>✨ Bingung menilai uraian? Minta saran skor + umpan balik dari AI (tanpa nama murid).</span><button class="btn soft sm" id="rv-ai">✨ Saran Nilai AI</button></div>' : ''}
        <div class="btns" style="margin-bottom:12px"><span class="score-big" style="font-size:2.6rem">${fmt(res.score, 1)}</span><span class="muted">${fmt(res.earned)} / ${fmt(res.total)} poin · dikumpulkan ${new Date(sub.at).toLocaleString('id-ID')}</span></div>
        ${sub.auto === 'close' || sub.auto === 'time' ? `<div class="note warn" style="margin-bottom:12px">⏱ Jawaban ini <b>dikumpulkan otomatis</b> ${sub.auto === 'close' ? 'saat ujian ditutup guru' : 'karena waktu ujian habis'} — memakai jawaban terakhir yang tersimpan.</div>` : ''}
        ${sub.violations ? `<div class="note bad" style="margin-bottom:12px">⚠ Murid ini <b>${sub.violations}× keluar dari halaman ujian</b> (pindah aplikasi/tab).${sub.auto ? ' Jawaban <b>dikumpulkan otomatis</b> karena batas pelanggaran tercapai.' : ''}</div>` : ''}
        ${q.questions.map((qq, i) => {
          const d = res.detail[i]; const ans = sub.answers[qq.id];
          const pill = d.status === 'benar' ? 'ok' : d.status === 'salah' || d.status === 'kosong' ? 'bad' : 'warn';
          const ansHtml = reviewAnsHTML(qq, ans);
          if (d.status === 'tidak dinilai') return `<div class="q-card"><div class="q-head"><span class="qn">${i + 1}</span><span class="pill">${TYPE_LABEL[qq.type]}</span><span class="pill">tidak dinilai</span></div><div class="q-text small">${QT.rich(qq.text, qq)}</div>${qq.type === 'polling' ? `<div class="small" style="margin-top:6px">${ansHtml}</div>` : ''}</div>`;
          return `<div class="q-card"><div class="q-head"><span class="qn">${i + 1}</span><span class="pill">${TYPE_LABEL[qq.type]}</span><span class="pill ${pill}">${d.status}</span>
            <span style="margin-left:auto" class="small">Skor: <input type="number" class="score" step="0.5" min="0" max="${d.pts}" data-man="${qq.id}" value="${d.got}"${canRv ? '' : ' disabled'}> / ${d.pts}</span></div>
            ${QT.passageHTML(qq, { closed: true })}<div class="q-text small">${QT.rich(qq.text, qq)}</div><div class="small" style="margin-top:6px">${ansHtml}</div></div>`;
        }).join('')}
        <div class="foot">${canRv ? '' : '<span class="small muted" style="margin-right:auto">👁 Hanya lihat — koreksi oleh pembuat asesmen atau admin.</span>'}<button class="btn ghost" data-close>Tutup</button>${canRv ? '<button class="btn" id="rv-save">Simpan Koreksi</button>' : ''}</div>`;
    };
    const m = modal(render(), { wide: true, noFocus: true });
    loadMedia(m);
    $$('[data-man]', m).forEach(inp => inp.addEventListener('change', () => { manual[inp.dataset.man] = inp.value; }));
    if ($('#rv-ai', m)) $('#rv-ai', m).onclick = () => aiReviewSuggest(m, q, sub.answers);
    if (canRv) $('#rv-save', m).onclick = () => {
      $$('[data-man]', m).forEach(inp => { manual[inp.dataset.man] = inp.value; });
      sub.manual = manual;
      sub.result = P.grade(q.questions, sub.answers, manual);
      sub.result.needsReview = false;
      const prev = S.getScore(a.id, sid);
      const o = prev && typeof prev === 'object' ? prev : {};
      if (o.note || C.isNum(o.remedial)) { o.score = sub.result.score; S.setScore(a.id, sid, o); } else S.setScore(a.id, sid, sub.result.score);
      S.save(); closeModal(); toast('Koreksi disimpan. Nilai: ' + fmt(sub.result.score, 1));
      if (after) after(); else route();
    };
  }

  /* ================= Ujian online ================= */
  const examState = {};
  function viewExam(aid, sid) {
    const a = S.asm(aid);
    if (!a) { location.hash = '#/beranda'; return { html: '' }; }
    const s = st(); const q = S.qset(a.qsetId); const cls = S.cls(a.classId); const subj = S.subj(a.subjectId);
    renderCtx(false);
    setTitle('▶ ' + esc(a.title), `${T[a.type].name} · ${esc(cls.name)} · ${esc(subj.name)}`);
    if (!q) return { html: `<div class="card empty"><div class="big">📄</div><h3>Asesmen ini belum punya paket soal</h3><a class="btn" href="#/asesmen/${a.type}/${a.id}">Kembali</a></div>` };
    if (!canEditAsm(a)) return { html: roNote(a) + `<a class="btn ghost" href="#/asesmen/${a.type}/${a.id}">← Kembali</a>` };
    const subs = s.submissions[a.id] = s.submissions[a.id] || {};
    // Pilih murid
    if (!sid) {
      return {
        html: `${S.mode === 'server' ? `<div class="note" style="margin-bottom:14px">💻 Ini mode <b>mengerjakan di perangkat ini</b> (murid bergantian memakai laptop/komputer guru). Supaya murid mengerjakan dari <b>HP masing-masing</b>, pakai <b>token ujian</b>: <a class="go-link" href="#/asesmen/${a.type}/${a.id}">Buka halaman Token & Link Ujian</a></div>` : ''}<div class="card"><h2>Siapa yang mengerjakan?</h2><p class="muted">Pilih nama murid untuk mulai. ${q.questions.length} soal${a.duration ? ` · waktu ${a.duration} menit` : ''}.</p>
          <div class="grid auto" style="gap:10px">${cls.students.map(m => `<a class="btn ${subs[m.id] ? 'ghost' : 'soft'}" style="justify-content:space-between" href="#/ujian/${a.id}/${m.id}"><span>${esc(m.name)}</span>${subs[m.id] ? `<span class="pill ok">${fmt(subs[m.id].result.score, 0)}</span>` : ''}</a>`).join('')}</div></div>
          <div class="btns"><a class="btn ghost" href="#/asesmen/${a.type}/${a.id}">← Kembali ke daftar nilai</a></div>`
      };
    }
    const stu = cls.students.find(x => x.id === sid);
    if (!stu) { location.hash = '#/ujian/' + aid; return { html: '' }; }
    const key = aid + ':' + sid;
    if (subs[sid] && !examState[key]) return examResult(a, q, stu);
    const ex = examState[key] = examState[key] || { idx: 0, answers: {}, start: Date.now(), started: false };
    if (!ex.started) {
      return {
        html: `<div class="card tilt" style="max-width:640px;margin:0 auto;text-align:center"><div class="z1">
          <div class="big" style="font-size:54px">📝</div><h2>${esc(a.title)}</h2>
          <p>Halo <b>${esc(stu.name)}</b>! Kamu akan mengerjakan <b>${q.questions.length} soal</b> ${esc(subj.name)}.</p>
          <p class="muted small">${typeSummary(q.questions)}${a.duration ? ` · Waktu: ${a.duration} menit` : ''}</p>
          <div style="text-align:left">${QT.instructionsHTML(q.instructions, q.questions.map(x => x.type))}</div>
          <label class="ins-ok"><input type="checkbox" id="ins-ok"> Saya sudah membaca petunjuk</label>
          <p class="small muted">⏱ Waktu baru mulai dihitung setelah tombol <b>Mulai</b> ditekan.</p>
          <div class="btns" style="justify-content:center"><a class="btn ghost" href="#/ujian/${a.id}">Bukan saya</a><button class="btn lg" data-act="start" id="ins-go" disabled>Mulai Mengerjakan ▶</button></div></div></div>`,
        mount(v) { const c = $('#ins-ok', v); c.onchange = () => { $('#ins-go', v).disabled = !c.checked; }; },
        actions: { start: () => { ex.started = true; ex.start = Date.now(); route(); } }
      };
    }
    const qs = q.questions; const cur = qs[ex.idx];
    let timer = null;
    const isAns = x => P.isAnswered(x, ex.answers[x.id]);
    const answered = qs.filter(isAns).length;
    const submit = async (force) => {
      const left = qs.filter(x => x.type !== 'slide' && !isAns(x)).length;
      if (!force && !await confirmBox(left ? `Masih ada <b>${left} soal</b> yang belum dijawab. Tetap kumpulkan?` : 'Kumpulkan jawaban sekarang?', 'Kumpulkan')) return;
      clearInterval(timer);
      const result = P.grade(qs, ex.answers);
      subs[sid] = { answers: ex.answers, manual: {}, result, at: Date.now(), duration: Math.round((Date.now() - ex.start) / 1000) };
      const prev = S.getScore(a.id, sid);
      if (prev && typeof prev === 'object') { prev.score = result.score; S.setScore(a.id, sid, prev); } else S.setScore(a.id, sid, result.score);
      delete examState[key]; S.save(); route();
    };
    return {
      html: `<div class="grid" style="grid-template-columns: minmax(0,1fr) 260px; align-items:start" id="exam-grid">
        <div class="card">
          <div class="q-head" style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><span class="grade">${ex.idx + 1}</span><span class="pill">${QT.TYPES[cur.type].icon} ${TYPE_LABEL[cur.type]}</span>${+cur.points ? `<span class="pill">${cur.points} poin</span>` : ''}<span class="muted small" style="margin-left:auto">Soal ${ex.idx + 1} dari ${qs.length}</span></div>
          ${QT.passageHTML(cur)}
          ${cur.image && cur.type !== 'titik' && cur.type !== 'label' && cur.type !== 'gambar' ? `<img src="${cur.image}" alt="gambar soal" class="zoomable q-img">` : ''}
          ${cur.type === 'seret' || cur.type === 'dropdown' ? '' : `<div class="q-text" style="font-size:1.12rem;margin-bottom:14px">${QT.rich(cur.text, cur)}</div>`}
          <div id="qt-host"></div>
          <div class="btns" style="justify-content:space-between;margin-top:16px">
            <button class="btn ghost" data-act="prev" ${ex.idx === 0 ? 'disabled' : ''}>← Sebelumnya</button>
            ${ex.idx < qs.length - 1 ? '<button class="btn" data-act="next">Berikutnya →</button>' : '<button class="btn ok" data-act="submit">✔ Kumpulkan</button>'}
          </div>
        </div>
        <div class="card"><h3>${esc(stu.name)}</h3>
          ${a.duration ? `<div class="pill warn" style="font-size:1rem;margin-bottom:10px">⏱ <span id="timer">--:--</span></div>` : ''}
          <div class="small muted" style="margin-bottom:6px">Terjawab ${answered}/${qs.length}</div><div class="bar" style="margin-bottom:12px"><i style="width:${answered / qs.length * 100}%"></i></div>
          <div class="qnav">${qs.map((x, i) => `<button class="${i === ex.idx ? 'cur' : isAns(x) ? 'done' : ''}" data-act="go" data-i="${i}">${i + 1}</button>`).join('')}</div>
          <button class="btn ok" style="width:100%;margin-top:14px" data-act="submit">✔ Kumpulkan</button></div>
        </div>`,
      mount(v) {
        if (window.innerWidth < 860) $('#exam-grid', v).style.gridTemplateColumns = '1fr';
        ex.views = ex.views || {};
        const pv = ex.views[cur.id] = ex.views[cur.id] || QT.publicView(cur, key + cur.id);
        QT.mount($('#qt-host', v), pv, ex.answers[cur.id], { onChange: val => { ex.answers[cur.id] = val; const b = $$('.qnav button', v)[ex.idx]; if (b) b.classList.toggle('done', P.isAnswered(cur, val)); } });
        const inp = $('#qt-host .qt-in', v); if (inp) inp.focus();
        if (a.duration) {
          const tick = () => {
            const left = a.duration * 60 - Math.floor((Date.now() - ex.start) / 1000);
            const el = $('#timer'); if (!el) { clearInterval(timer); return; }
            if (left <= 0) { clearInterval(timer); toast('Waktu habis! Jawaban dikumpulkan otomatis.', 'bad'); submit(true); return; }
            el.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
          };
          tick(); timer = setInterval(tick, 1000);
          window.addEventListener('hashchange', () => clearInterval(timer), { once: true });
        }
      },
      actions: {
        next: () => { clearInterval(timer); ex.idx = Math.min(qs.length - 1, ex.idx + 1); route(); },
        prev: () => { clearInterval(timer); ex.idx = Math.max(0, ex.idx - 1); route(); },
        go: el => { clearInterval(timer); ex.idx = +el.dataset.i; route(); },
        submit: () => submit(false)
      }
    };
  }
  function examResult(a, q, stu) {
    const sub = st().submissions[a.id][stu.id];
    const res = sub.result;
    const b = C.band(res.score, st().settings);
    return {
      html: `<div class="card tilt" style="max-width:720px;margin:0 auto;text-align:center"><div class="z1">
        <div style="font-size:48px">${res.score >= st().settings.kktp ? '🎉' : '💪'}</div>
        <h2>${esc(stu.name)}</h2><div class="score-big">${fmt(res.score, 1)}</div>
        <p class="muted">${fmt(res.earned)} dari ${fmt(res.total)} poin · ${gradeBadge(b)} ${ketPill(res.score)}</p>
        ${res.needsReview ? '<div class="note warn">Ada soal uraian yang menunggu koreksi guru. Nilai bisa berubah setelah dikoreksi.</div>' : ''}
        <div class="grid g4" style="margin:16px 0;gap:8px">${['benar', 'salah', 'kosong', 'perlu koreksi'].map(k => `<div><div class="small muted">${k}</div><b style="font-size:1.4rem">${res.detail.filter(d => d.status === k).length}</b></div>`).join('')}</div>
        <div class="btns" style="justify-content:center"><a class="btn ghost" href="#/ujian/${a.id}">Murid Lain</a><button class="btn soft" data-act="rev">📝 Koreksi / Lihat Jawaban (Guru)</button><button class="btn danger" data-act="redo">↻ Ulangi</button><a class="btn" href="#/asesmen/${a.type}/${a.id}">Daftar Nilai</a></div>
      </div></div>`,
      actions: {
        rev: () => reviewModal(a, stu.id),
        redo: async () => { if (!await confirmBox('Hapus jawaban ini dan ulangi ujian?', 'Ulangi')) return; delete st().submissions[a.id][stu.id]; S.setScore(a.id, stu.id, null); S.save(); route(); }
      }
    };
  }

  /* ================= Bank soal & unggah PDF ================= */
  let importDraft = null, bankFilter = 'all';
  function viewBank() {
    setTitle('⬆️ Unggah & Buat Soal', 'Unggah PDF/teks soal atau buat langsung — hasilnya tersimpan di Perpustakaan Soal');
    renderCtx(false);
    const s = st();
    const multiUser = S.mode === 'server' && !!S.user && !soloUser();
    const sets = s.questionSets.filter(q => bankFilter !== 'mine' || !multiUser || q.ownerId === S.user.id);
    return {
      html: `
      <div class="card"><div class="card-head"><h3>✏️ Buat Soal Langsung — 17 Jenis Soal</h3><a class="btn soft sm" href="#/panduan-soal">📘 Panduan setiap jenis soal</a></div>
        <p class="small muted" style="margin:0 0 4px">🎮 = bisa dipakai di Kuis Permainan · semua jenis bisa dipakai di Ujian</p>
        <p class="small muted" style="margin-top:0">Klik jenis soal untuk mulai membuat paket soal baru. Di dalam editor Anda bisa menambah soal jenis lain sebanyak apa pun.</p>
        ${typeGallery('mk')}</div>
      <div class="grid g2">
        <div class="card"><h3>Unggah File Soal</h3>
          <div class="drop" id="drop"><div class="pdf3d">PDF</div><b>Klik atau seret file PDF ke sini</b><div class="small muted">Juga menerima .txt. Pilihan ganda (biasa &amp; kompleks), benar/salah, isian, menjodohkan, dan uraian dikenali otomatis.</div></div>
          <details class="small" style="margin-top:10px"><summary><b>🔑 Kunci jawaban otomatis tercentang</b> — tulis bagian <b>KUNCI JAWABAN</b> di bawah soal pada PDF</summary>
            <div class="muted" style="margin-top:6px;line-height:1.7">Semua format ini dikenali (judul boleh <i>Kunci Jawaban</i> / <i>Pedoman Penskoran</i>):<br>
            • Per nomor: <span class="kbd">1. B  2. C  3. A, D</span> (PG kompleks: <span class="kbd">A, D</span> / <span class="kbd">A dan D</span> / <span class="kbd">AD</span>)<br>
            • Tabel mendatar: baris <span class="kbd">No 1 2 3</span> lalu <span class="kbd">Kunci B C A</span> · tabel <span class="kbd">No | Kunci</span><br>
            • Benar/Salah: <span class="kbd">4. Benar</span> / <span class="kbd">4. B</span> · Menjodohkan: <span class="kbd">6. B  7. A</span><br>
            • Isian & uraian: <span class="kbd">8. Merkurius</span>, <span class="kbd">9. Air menguap lalu …</span> (boleh beberapa baris)</div></details>
          <div id="import-status" class="small" style="margin-top:10px"></div>
          <div class="note small" style="margin-top:10px">📖 <b>Ada teks bacaan untuk beberapa soal?</b> Tulis baris seperti <span class="kbd">Bacalah teks berikut untuk menjawab soal nomor 6–10!</span> sebelum teksnya. <a class="go-link" href="#/panduan-soal/teks">Lihat aturannya</a></div>
        </div>
        <div class="card"><h3>…atau Tempel Teks Soal</h3>
          <textarea id="paste-src" style="min-height:170px" placeholder="1. Ibu kota Indonesia adalah ...&#10;A. Bandung&#10;B. Jakarta&#10;C. Surabaya&#10;Kunci: B&#10;&#10;2. Jelaskan pengertian fotosintesis!"></textarea>
          <div class="btns" style="margin-top:10px"><button class="btn" data-act="parse-paste">✨ Ubah ke Format Web</button><button class="btn ghost sm" data-act="blank">+ Buat Paket Kosong</button></div>
        </div>
      </div>
      <div class="card" id="lib"><div class="card-head"><h3>📚 Perpustakaan Soal <span class="pill" id="lib-n">${sets.length}</span></h3>
        <input id="lib-q" type="search" placeholder="🔎 Cari judul, mapel, isi soal, atau nama guru…" style="flex:1;min-width:220px;max-width:380px">
        <select id="lib-t" style="width:auto"><option value="">Semua jenis soal</option>${QT.ORDER.map(t => `<option value="${t}">${QT.TYPES[t].icon} ${TYPE_LABEL[t]}</option>`).join('')}</select>
        ${multiUser ? `<div class="tabs" style="margin:0"><button class="${bankFilter === 'all' ? 'on' : ''}" data-act="bf" data-f="all">Semua di sekolah</button><button class="${bankFilter === 'mine' ? 'on' : ''}" data-act="bf" data-f="mine">Milik saya</button></div>` : ''}</div>
        ${multiUser ? `<p class="small muted" style="margin-top:0">${S.user.role === 'admin' ? '👑 Anda admin sekolah: bisa mengedit semua paket soal.' : '✏️ Anda bisa mengedit paket soal milik sendiri. Paket soal guru lain bisa dilihat, dipakai, atau diduplikat.'}</p>` : ''}
        ${sets.length ? `<div class="grid auto">${sets.map(q => {
          const c = t => q.questions.filter(x => x.type === t).length;
          const used = s.assessments.filter(a => a.qsetId === q.id).length;
          const can = canEditQset(q), imgs = q.questions.filter(x => x.image).length;
          const hay = [q.title, q.ownerName, q.source, q.instructions].concat(q.questions.map(x => x.text + ' ' + (x.passage ? x.passage.title : ''))).join(' ').toLowerCase().slice(0, 20000);
          return `<div class="card tilt lib-item" style="margin:0" data-hay="${esc(hay)}" data-types="${esc(q.questions.map(x => x.type).filter((t, k, a) => a.indexOf(t) === k).join(' '))}"><div class="z1"><h3>${esc(q.title)}</h3>
            <p class="small muted" style="margin:0 0 8px">${multiUser ? `👤 ${esc(q.ownerName || 'tanpa pemilik')}${q.ownerId === S.user.id ? ' (Anda)' : ''} · ` : ''}${q.source ? '📄 ' + esc(q.source) + ' · ' : ''}${new Date(q.created).toLocaleDateString('id-ID')}</p>
            <div class="btns" style="margin-bottom:10px"><span class="pill pri">${q.questions.length} soal</span>${c('pg') ? `<span class="pill">PG ${c('pg')}</span>` : ''}${c('bs') ? `<span class="pill">B/S ${c('bs')}</span>` : ''}${c('isian') ? `<span class="pill">Isian ${c('isian')}</span>` : ''}${c('uraian') ? `<span class="pill">Uraian ${c('uraian')}</span>` : ''}${imgs ? `<span class="pill">🖼 ${imgs}</span>` : ''}${used ? `<span class="pill ok">Dipakai ${used}×</span>` : ''}</div>
            <div class="btns">${can ? `<a class="btn sm" href="#/bank-soal/${q.id}">✏️ Edit</a>` : `<button class="btn ghost sm" data-act="view" data-id="${q.id}">👁 Lihat</button>`}<button class="btn soft sm" data-act="use" data-id="${q.id}">➕ Jadikan Asesmen</button><button class="btn ghost sm" data-act="dup" data-id="${q.id}" title="${can ? 'Duplikat' : 'Duplikat untuk diedit'}">⧉${can ? '' : ' Duplikat'}</button>${can ? `<button class="btn ghost sm" data-act="del" data-id="${q.id}">🗑</button>` : ''}</div></div></div>`;
        }).join('')}</div>` : `<div class="empty"><div class="big">📭</div>${bankFilter === 'mine' && multiUser ? 'Anda belum punya paket soal sendiri.' : 'Belum ada paket soal. Unggah PDF atau tempel teks soal di atas.'}</div>`}
      </div>
      <div class="card"><h3>Format yang dikenali otomatis</h3>
        <div class="grid g3 small">
          <div><b>Penomoran</b><br><span class="kbd">1.</span> <span class="kbd">1)</span> <span class="kbd">(1)</span> <span class="kbd">No. 1</span> <span class="kbd">Soal 1:</span></div>
          <div><b>Pilihan jawaban</b><br><span class="kbd">A.</span> <span class="kbd">a)</span> <span class="kbd">(A)</span> — per baris atau sebaris</div>
          <div><b>Kunci jawaban</b><br><span class="kbd">Kunci: B</span> <span class="kbd">Jawaban: B</span> opsi bertanda <span class="kbd">*</span>, atau bagian <span class="kbd">KUNCI JAWABAN</span> di akhir</div>
          <div><b>Bagian soal</b><br><span class="kbd">I. PILIHAN GANDA</span> <span class="kbd">II. ISIAN</span> <span class="kbd">III. URAIAN</span> <span class="kbd">Benar/Salah</span></div>
          <div><b>Skor per soal</b><br><span class="kbd">(skor 5)</span> <span class="kbd">[10 poin]</span> <span class="kbd">(bobot 2)</span></div>
          <div><b>Tata letak</b><br>PDF dua kolom, kop sekolah, nomor halaman, dan sub-pernyataan 1), 2), 3) di dalam soal.</div>
        </div>
        <p class="small muted" style="margin-bottom:0">Hasil pengenalan selalu bisa diperiksa dan diperbaiki di editor sebelum dipakai. PDF hasil scan (gambar) akan dibaca dengan OCR bila ada koneksi internet.</p></div>`,
      mount(v) {
        const lq = $('#lib-q', v), lt = $('#lib-t', v);
        const libFilter = () => {
          const words = lq.value.toLowerCase().split(/\s+/).filter(Boolean), t = lt.value; let n = 0;
          $$('.lib-item', v).forEach(c => { const ok = words.every(w => c.dataset.hay.indexOf(w) >= 0) && (!t || c.dataset.types.split(' ').indexOf(t) >= 0); c.style.display = ok ? '' : 'none'; if (ok) n++; });
          $('#lib-n', v).textContent = n;
        };
        if (lq) { lq.oninput = libFilter; lt.onchange = libFilter; }
        const drop = $('#drop', v);
        drop.onclick = async () => { const f = await pickFile('.pdf,.txt,application/pdf,text/plain'); if (f) handleFile(f); };
        drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
        drop.ondragleave = () => drop.classList.remove('over');
        drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) handleFile(f); };
      },
      actions: {
        'parse-paste': () => {
          const txt = $('#paste-src').value;
          if (!txt.trim()) return toast('Tempel teks soal terlebih dahulu.', 'bad');
          startDraft(P.parse(txt), 'Paket Soal Baru', 'teks tempelan', txt.split('\n'));
        },
        mk: el => startManual(el.dataset.t),
        blank: () => { importDraft = { id: S.uid('qs'), title: 'Paket Soal Baru', questions: [], created: Date.now(), source: '', warnings: [], isNew: true }; location.hash = '#/bank-soal/draft'; },
        use: el => useQset(el.dataset.id),
        dup: el => { const c = dupQset(S.qset(el.dataset.id)); toast('Salinan dibuat — sekarang milik Anda dan bisa diedit.'); location.hash = '#/bank-soal/' + c.id; },
        view: el => previewQset(S.qset(el.dataset.id)),
        bf: el => { bankFilter = el.dataset.f; route(); },
        del: async el => {
          const q = S.qset(el.dataset.id);
          if (!canEditQset(q)) return toast('Hanya pembuat atau admin sekolah yang boleh menghapus.', 'bad');
          if (!await confirmBox(`Hapus paket soal <b>${esc(q.title)}</b>? Asesmen yang memakainya tetap ada, tetapi tidak bisa dikerjakan online lagi.`, 'Hapus')) return;
          st().questionSets = st().questionSets.filter(x => x !== q); st().assessments.forEach(a => { if (a.qsetId === q.id) a.qsetId = ''; }); S.save(); route();
        }
      }
    };
  }
  function useQset(qid) {
    const s = st(); ensureCtx();
    if (!s.classes.length || !s.subjects.length) { toast('Tambahkan kelas dan mapel terlebih dahulu.', 'bad'); location.hash = '#/data'; return; }
    const m = modal(`<h2>Jadikan Asesmen</h2><p class="small muted">Pilih jenis asesmen, kelas, dan mapel.</p>
      <label class="field"><span>Jenis asesmen</span><select id="u-type">${C.TYPE_ORDER.map(k => `<option value="${k}" ${k === 'slm' ? 'selected' : ''}>${T[k].name} (${T[k].short})</option>`).join('')}</select></label>
      <div class="row"><label class="field"><span>Kelas</span><select id="u-cls">${s.classes.map(c => `<option value="${c.id}" ${c.id === s.ui.classId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Mapel</span><select id="u-subj">${s.subjects.map(c => `<option value="${c.id}" ${c.id === s.ui.subjectId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="u-ok">Lanjut</button></div>`);
    $('#u-ok', m).onclick = () => {
      s.ui.classId = $('#u-cls', m).value; s.ui.subjectId = $('#u-subj', m).value; S.save();
      const type = $('#u-type', m).value; closeModal();
      assessmentModal(type, null, { qsetId: qid, title: S.qset(qid).title });
    };
  }

  async function handleFile(file) {
    const status = $('#import-status');
    const say = h => { if (status) status.innerHTML = h; };
    try {
      if (/\.txt$/i.test(file.name) || file.type === 'text/plain') {
        const txt = await file.text();
        return startDraft(P.parse(txt), file.name.replace(/\.\w+$/, ''), file.name, txt.split('\n'));
      }
      if (!window.pdfjsLib) throw new Error('Pustaka PDF tidak termuat. Buka aplikasi melalui server web (lihat README).');
      say('⏳ Membaca PDF…');
      const buf = await file.arrayBuffer();
      const ext = await P.extractPdf(buf, (p, n) => say(`⏳ Membaca halaman ${p}/${n}…`));
      let lines = ext.lines, ocr = false;
      if (ext.charCount < 30 * ext.pages) {
        say('🔎 PDF tampaknya hasil scan (gambar). Menjalankan OCR… (butuh internet, bisa memakan waktu)');
        lines = await ocrPdf(ext.doc, (p, n, pct) => say(`🔎 OCR halaman ${p}/${n}… ${pct}%`));
        ocr = true;
      }
      const res = P.parse(lines);
      let nImg = 0;
      if (!ocr && ext.images.length) { say('🖼 Mengambil gambar soal dari PDF…'); try { nImg = await attachPdfImages(res, ext); } catch (e) { console.error(e); } }
      let nAr = 0;
      if (!ocr && ext.arab && ext.arab.length) { say('🕌 Mengambil teks Arab dari PDF…'); try { nAr = await attachArabic(res, ext); } catch (e) { console.error(e); } }
      // ayat Al-Qur'an yang punya rujukan (Q.S. …/surah:ayat) → teks Mushaf Standar Indonesia (Kemenag)
      let nAy = 0;
      if (window.Quran) { say('🕌 Mencocokkan ayat Al-Qur\'an…'); for (const q of res.questions) { try { nAy += await Quran.fixQuestion(q); } catch (e) { console.error(e); } } }
      if (nAy) res.warnings.unshift(nAy + ' ayat Al-Qur\'an diganti dengan teks Mushaf Al-Qur\'an Standar Indonesia (Kemenag) sesuai rujukannya. Periksa kembali bila kutipannya hanya sebagian ayat.');
      say(`✅ Selesai: ${res.stats.total} soal dikenali${nImg ? `, ${nImg} soal bergambar` : ''}${nAy ? `, ${nAy} ayat Al-Qur'an` : nAr ? `, ${nAr} teks Arab` : ''}.`);
      const thumbs = await renderThumbs(ext.doc, 6);
      startDraft(res, file.name.replace(/\.pdf$/i, ''), file.name, lines, thumbs);
      importDraft.pdfDoc = ext.doc; importDraft.imgCount = nImg;
    } catch (e) {
      console.error(e);
      say(`<span style="color:var(--bad)">❌ ${esc(e.message || e)}</span>`);
      toast('Gagal membaca file: ' + (e.message || e), 'bad');
    }
  }
  async function renderThumbs(doc, max) {
    const out = [];
    for (let p = 1; p <= Math.min(doc.numPages, max); p++) {
      try {
        const page = await doc.getPage(p);
        const vp = page.getViewport({ scale: 1.1 });
        const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        out.push(c.toDataURL('image/jpeg', 0.7));
      } catch (e) { break; }
    }
    return out;
  }
  function loadScript(src) {
    return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = () => rej(new Error('Gagal memuat ' + src)); document.head.appendChild(sc); });
  }
  async function ocrPdf(doc, onProg) {
    if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
    const worker = await window.Tesseract.createWorker('ind+eng', 1, { logger: m => { if (m.status === 'recognizing text' && onProg) onProg(cur, doc.numPages, Math.round(m.progress * 100)); } });
    let cur = 1; const lines = [];
    for (let p = 1; p <= doc.numPages; p++) {
      cur = p;
      const page = await doc.getPage(p);
      const vp = page.getViewport({ scale: 2 });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      const r = await worker.recognize(c);
      lines.push(...r.data.text.split('\n'), '');
    }
    await worker.terminate();
    return lines;
  }
  /* ---- Hak edit paket soal ---- */
  const ownerStamp = () => (S.mode === 'server' && S.user ? { ownerId: S.user.id, ownerName: S.user.name } : {});
  /** Akun guru individu: mapel dikunci sesuai pendaftaran (diatur pemilik) */
  const mapelLocked = () => S.mode === 'server' && S.user && !S.user.super && Array.isArray(S.user.mapel) && S.user.mapel.length > 0;
  const isAdminUser = () => S.mode !== 'server' || !S.user || S.user.role === 'admin';
  /** Boleh mengubah asesmen & nilainya? (pembuat atau admin sekolah) */
  function canEditAsm(a) {
    if (isAdminUser() || !a) return true;
    return !a.ownerId || +a.ownerId === +S.user.id;
  }
  const canGame = g => isAdminUser() || +g.createdBy === +S.user.id || +g.created_by === +S.user.id;
  const ownerPill = a => S.mode === 'server' && a.ownerName ? `<span class="pill ${canEditAsm(a) ? '' : 'warn'}" title="Pembuat">👤 ${esc(a.ownerName)}${S.user && +a.ownerId === +S.user.id ? ' (Anda)' : ''}</span>` : '';
  const roNote = a => `<div class="note warn" style="margin-bottom:14px">👁 <b>Hanya lihat.</b> Asesmen ini dibuat oleh <b>${esc(a.ownerName || 'guru lain')}</b>. Anda bisa melihat nilai & rekapnya; perubahan hanya bisa dilakukan oleh pembuatnya atau admin sekolah.</div>`;
  function canEditQset(q) {
    if (S.mode !== 'server' || !S.user) return true;
    if (S.user.role === 'admin') return true;
    return q && q.ownerId === S.user.id;
  }
  function previewQset(q) {
    const m = modal(`<h2>${esc(q.title)}</h2><p class="small muted" style="margin-top:0">${q.ownerName ? 'Dibuat oleh ' + esc(q.ownerName) + ' · ' : ''}${q.questions.length} soal · ${typeSummary(q.questions)}</p>${QT.instructionsHTML(q.instructions, q.questions.map(x => x.type))}${q.questions.map((x, k) => previewCard(x, k, q.questions)).join('')}
      <div class="foot"><button class="btn" data-close>Tutup</button></div>`, { wide: true, noFocus: true });
    mountPreviews(m, q.questions);
  }
  function dupQset(q) {
    const c = JSON.parse(JSON.stringify(q)); c.id = S.uid('qs'); c.title += ' (salinan)'; c.created = Date.now();
    Object.assign(c, ownerStamp()); st().questionSets.push(c); S.save(); return c;
  }

  /* ---- Gambar dari PDF ---- */
  let editorPdf = null; // PDF yang dibuka di editor untuk mengambil gambar
  async function pageCanvas(doc, p, scale) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale });
    const c = document.createElement('canvas'); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    return { canvas: c, vp };
  }
  /** Potong area (pecahan 0..1 dari lebar/tinggi halaman) menjadi gambar tajam. */
  async function cropFraction(doc, p, fr) {
    const { canvas } = await pageCanvas(doc, p, 2.5);
    const sx = Math.max(0, fr.x * canvas.width), sy = Math.max(0, fr.y * canvas.height);
    const sw = Math.min(canvas.width - sx, fr.w * canvas.width), sh = Math.min(canvas.height - sy, fr.h * canvas.height);
    const k = Math.min(1, 1200 / sw);
    const out = document.createElement('canvas'); out.width = Math.round(sw * k); out.height = Math.round(sh * k);
    const ctx = out.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, out.width, out.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
    return out.toDataURL('image/jpeg', 0.9);
  }
  /** Tempel gambar PDF ke soal pemiliknya (dipotong langsung dari halaman, utuh & tajam). */
  async function attachPdfImages(res, ext) {
    const map = P.assignImages(res.questions, ext.meta, ext.images, res.keyLine, res.passages);
    let n = 0;
    const area = l => l.reduce((a, b) => a + (b.x2 - b.x1) * (b.y2 - b.y1), 0);
    for (const k in map) {
      const byPage = {};
      map[k].forEach(im => (byPage[im.page] = byPage[im.page] || []).push(im));
      const pg = +Object.keys(byPage).sort((a, b) => area(byPage[b]) - area(byPage[a]))[0];
      const list = byPage[pg];
      const u = { x1: Math.min(...list.map(b => b.x1)), x2: Math.max(...list.map(b => b.x2)), y1: Math.min(...list.map(b => b.y1)), y2: Math.max(...list.map(b => b.y2)) };
      const pad = list.length > 1 ? 6 : 1.5, padL = list.length > 1 ? 22 : pad; // beberapa gambar (mis. pilihan A–D) → sertakan hurufnya
      const page = await ext.doc.getPage(pg); const vp = page.getViewport({ scale: 1 });
      const r = vp.convertToViewportRectangle([u.x1 - padL, u.y1 - pad, u.x2 + pad, u.y2 + pad + (list.length > 1 ? 16 : 0)]);
      const x = Math.min(r[0], r[2]), y = Math.min(r[1], r[3]);
      const url = await cropFraction(ext.doc, pg, { x: x / vp.width, y: y / vp.height, w: Math.abs(r[2] - r[0]) / vp.width, h: Math.abs(r[3] - r[1]) / vp.height });
      if (/^p:/.test(k)) res.questions.forEach(q => { if (q.passage && q.passage.id === k.slice(2)) q.passage.image = url; });
      else res.questions[k].image = url;
      n++;
    }
    return n;
  }
  /**
   * Teks Arab dari PDF hampir selalu rusak saat diekstrak (huruf bersambung tanpa data huruf, urutan terbalik).
   * Penanda {{arab #n}} dari pembaca PDF diganti potongan gambar halaman yang persis sama dengan aslinya,
   * disimpan di soal/teks bacaan pemiliknya (q.inl / passage.inl) dan ditulis {{arab:id}} di teks.
   */
  async function attachArabic(res, ext) {
    const cache = {}, done = {};
    const pageOf = async p => cache[p] || (cache[p] = await pageCanvas(ext.doc, p, 3));
    const crop = async n => {
      if (done[n]) return done[n];
      const bx = ext.arab[n]; if (!bx) return null;
      const { canvas, vp } = await pageOf(bx.page);
      const r = vp.convertToViewportRectangle([bx.x1 - 3, bx.y1, bx.x2 + 3, bx.y2]);
      const sx = Math.max(0, Math.min(r[0], r[2])), sy = Math.max(0, Math.min(r[1], r[3]));
      const sw = Math.min(canvas.width - sx, Math.abs(r[2] - r[0])), sh = Math.min(canvas.height - sy, Math.abs(r[3] - r[1]));
      if (sw < 4 || sh < 4) return null;
      const k = Math.min(1, 1400 / sw), out = document.createElement('canvas'); out.width = Math.round(sw * k); out.height = Math.round(sh * k);
      const g = out.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height); g.imageSmoothingQuality = 'high';
      g.drawImage(canvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
      // tinggi tampilan (em) sebanding dengan ukuran huruf Arab di PDF (teks biasa ±11 pt)
      return (done[n] = { u: out.toDataURL('image/jpeg', 0.88), h: +Math.max(1.6, Math.min(6, (bx.y2 - bx.y1) / 11)).toFixed(2) });
    };
    let count = 0;
    const fix = async (str, owner) => {
      if (!str || str.indexOf('{{arab #') < 0) return str;
      const parts = str.split(/\{\{arab #(\d+)\}\}/);
      let o = parts[0];
      for (let i = 1; i < parts.length; i += 2) {
        const im = await crop(+parts[i]);
        if (im && owner) { const id = 'a' + Math.random().toString(36).slice(2, 9); owner.inl = owner.inl || {}; owner.inl[id] = im; o += `{{arab:${id}}}`; count++; }
        else o += '';
        o += parts[i + 1];
      }
      return o;
    };
    const seenPs = new Set();
    for (const q of res.questions) {
      q.text = await fix(q.text, q);
      for (const op of q.options || []) op.text = await fix(op.text, q);
      for (const pr of q.pairs || []) { pr.l = await fix(pr.l, q); pr.r = await fix(pr.r, q); }
      if (q.passage && !seenPs.has(q.passage)) { seenPs.add(q.passage); q.passage.text = await fix(q.passage.text, q.passage); q.passage.title = await fix(q.passage.title, q.passage); }
      if (q.answer && typeof q.answer === 'string') q.answer = await fix(q.answer, q);
    }
    if (res.instructions) res.instructions = await fix(res.instructions, null);
    return count;
  }
  /** Alat potong manual: pilih bagian halaman PDF dengan menyeret. */
  async function cropModal(doc, onDone) {
    let pg = 1, sel = null;
    const m = modal(`<h2>✂️ Ambil Gambar dari PDF</h2><p class="small muted" style="margin-top:0">Seret di atas halaman untuk memilih gambar, grafik, atau tabel, lalu klik <b>Gunakan</b>.</p>
      <div class="btns" style="margin-bottom:8px"><button class="btn ghost sm" id="cp-prev">← Halaman</button><b id="cp-pg"></b><button class="btn ghost sm" id="cp-next">Halaman →</button></div>
      <div class="crop-stage" id="cp-stage"><canvas id="cp-cv"></canvas><div class="crop-sel hidden" id="cp-sel"></div></div>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="cp-ok" disabled>Gunakan Potongan Ini</button></div>`, { wide: true, noFocus: true });
    const stage = $('#cp-stage', m), cv = $('#cp-cv', m), box = $('#cp-sel', m);
    const draw = async () => {
      $('#cp-pg', m).textContent = `${pg} / ${doc.numPages}`; sel = null; box.classList.add('hidden'); $('#cp-ok', m).disabled = true;
      const { canvas } = await pageCanvas(doc, pg, 1.6);
      cv.width = canvas.width; cv.height = canvas.height; cv.getContext('2d').drawImage(canvas, 0, 0);
    };
    $('#cp-prev', m).onclick = () => { if (pg > 1) { pg--; draw(); } };
    $('#cp-next', m).onclick = () => { if (pg < doc.numPages) { pg++; draw(); } };
    let start = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) }; };
    const paint = () => { const r = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect(); box.style.left = (r.left - sr.left + sel.x * r.width) + 'px'; box.style.top = (r.top - sr.top + stage.scrollTop + sel.y * r.height) + 'px'; box.style.width = sel.w * r.width + 'px'; box.style.height = sel.h * r.height + 'px'; box.classList.remove('hidden'); };
    stage.addEventListener('pointerdown', e => { start = pos(e); stage.setPointerCapture(e.pointerId); e.preventDefault(); });
    stage.addEventListener('pointermove', e => { if (!start) return; const p = pos(e); sel = { x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) }; paint(); });
    stage.addEventListener('pointerup', () => { start = null; $('#cp-ok', m).disabled = !(sel && sel.w > 0.02 && sel.h > 0.01); });
    $('#cp-ok', m).onclick = async () => { const b = $('#cp-ok', m); b.disabled = true; b.textContent = 'Memotong…'; const url = await cropFraction(doc, pg, sel); closeModal(); onDone(url); };
    draw();
  }

  function startDraft(res, title, source, rawLines, thumbs) {
    importDraft = { id: S.uid('qs'), title, source, instructions: res.instructions || '', questions: res.questions, warnings: res.warnings, stats: res.stats, keyLine: res.keyLine, raw: rawLines, thumbs: thumbs || [], created: Date.now(), isNew: true };
    if (!res.questions.length) toast('Tidak ada soal bernomor yang dikenali. Periksa teks mentah atau tambah soal manual.', 'bad');
    location.hash = '#/bank-soal/draft';
  }

  /* ---- Editor paket soal ---- */
  function viewQsetEditor(id) {
    renderCtx(false);
    const isDraft = id === 'draft';
    const src = isDraft ? importDraft : S.qset(id);
    if (!src) { location.hash = '#/bank-soal'; return { html: '' }; }
    if (!isDraft && !canEditQset(src)) { toast('Paket soal ini milik ' + (src.ownerName || 'guru lain') + '. Duplikat dulu untuk mengedit salinan Anda sendiri.', 'bad'); location.hash = '#/bank-soal'; return { html: '' }; }
    // Bekerja pada salinan agar bisa dibatalkan
    if (!src._work) {
      src._work = JSON.parse(JSON.stringify({ title: src.title, instructions: src.instructions || '', questions: src.questions }));
      // ayat Al-Qur'an yang rusak (soal lama) langsung diganti teks Mushaf Standar Indonesia
      if (window.Quran) { const wk = src._work; Quran.fixAll(wk.questions, 8000).then(n => { if (n && src._work === wk && /bank-soal\//.test(location.hash)) { wk.ayatFixed = n; keepScroll(); toast(n + ' ayat Al-Qur\'an diperbaiki otomatis. Tekan 💾 Simpan agar tersimpan.'); } }); }
    }
    const w = src._work;
    const pdfDoc = (isDraft && importDraft.pdfDoc) || editorPdf;
    setTitle(isDraft && src.isNew ? '✏️ Buat Paket Soal Baru' : isDraft ? '✨ Periksa Hasil Konversi' : '✏️ Edit Paket Soal', isDraft && src.isNew ? 'Isi soal, tambah jenis soal lain di bawah, lalu simpan ke Bank Soal' : isDraft ? 'Soal sudah disesuaikan ke format web — periksa, perbaiki bila perlu, lalu simpan' : esc(src.title));
    const total = w.questions.reduce((n, q) => n + (+q.points || 0), 0);
    const noKey = w.questions.filter(q => !QT.hasKey(q)).length;
    const keyBadge = q => {
      if (q.type === 'slide' || q.type === 'polling') return '';
      const manual = ['uraian', 'gambar', 'suara'].indexOf(q.type) >= 0;
      if (manual) return q.answer && String(q.answer).trim() ? `<span class="pill ok key-pill" title="${esc(String(q.answer))}">✅ Kunci uraian ada</span>` : '<span class="pill key-pill" title="Opsional: isi jawaban acuan di kotak Kunci/Pedoman">📝 Kunci uraian (opsional)</span>';
      if (!QT.hasKey(q)) return '<span class="pill bad key-pill">⚠️ Kunci belum ada</span>';
      const kt = String(QT.keyText(q)); return `<span class="pill ok key-pill" title="${esc(kt)}">✅ Kunci: ${esc(kt.length > 28 ? kt.slice(0, 26) + '…' : kt)}</span>`;
    };
    const qHtml = (q, i) => `
      <div class="q-card" data-qi="${i}">
        <div class="q-head"><span class="qn">${i + 1}</span>
          <select data-qt="type">${QT.ORDER.map(k => `<option value="${k}" ${q.type === k ? 'selected' : ''}>${QT.TYPES[k].icon} ${TYPE_LABEL[k]}</option>`).join('')}</select>
          ${q.type === 'slide' || q.type === 'polling' ? '<span class="pill">tidak dinilai</span>' : `<label class="small">Poin <input type="number" min="0" step="0.5" data-qt="points" value="${+q.points || 0}" style="width:70px"></label>`}
          <button class="btn ghost sm" data-act="guide" data-t="${q.type}" title="Cara membuat soal jenis ini">❓ Panduan</button>
          ${keyBadge(q)}
          <span style="margin-left:auto" class="btns">${pdfDoc ? `<button class="btn soft sm" data-act="crop" data-i="${i}" title="Potong gambar dari halaman PDF">✂️ Dari PDF</button>` : ''}${q.passage ? '' : `<button class="btn ghost sm" data-act="pass-add" data-i="${i}" title="Tambahkan teks bacaan untuk soal ini (dan soal lain)">📖</button>`}<button class="btn ghost sm" data-act="ins-ayat" data-i="${i}" title="Sisipkan / perbaiki ayat Al-Qur'an">🕌</button><button class="btn ghost sm" data-act="ins-table" data-i="${i}" title="Sisipkan tabel">▦</button><button class="btn ghost sm" data-act="img" data-i="${i}" title="Unggah gambar dari perangkat">🖼</button><button class="btn ghost sm" data-act="up" data-i="${i}" title="Naik">↑</button><button class="btn ghost sm" data-act="down" data-i="${i}" title="Turun">↓</button><button class="btn ghost sm" data-act="delq" data-i="${i}" title="Hapus">🗑</button></span></div>
        <textarea data-qt="text" placeholder="${q.type === 'slide' ? 'Isi materi / penjelasan' : q.type === 'seret' ? 'Kalimat dengan [[jawaban]] pada bagian kosong' : q.type === 'dropdown' ? 'Kalimat dengan [[benar|salah|salah]]' : 'Teks pertanyaan'}">${esc(q.text)}</textarea>
        ${q.inl && Object.keys(q.inl).length ? `<div class="inl-prev"><span class="small muted">🕌 Teks Arab dari PDF disimpan sebagai gambar (persis seperti aslinya). Penanda <span class="kbd">{{arab:…}}</span> di teks/pilihan = letak gambarnya; hapus penanda bila ingin menggantinya dengan teks Arab yang diketik.</span><div class="inl-list">${Object.keys(q.inl).map(id => `<span class="inl-it"><img src="${(q.inl[id] || {}).u || q.inl[id]}" alt=""><code>{{arab:${esc(id)}}}</code></span>`).join('')}</div></div>` : ''}
        ${q.image ? `<div class="q-img-row">${q.type === 'titik' || q.type === 'label' ? '' : `<img src="${q.image}" class="zoomable" alt="gambar soal">`}<button class="btn ghost sm" data-act="rmimg" data-i="${i}">Hapus gambar</button></div>` : ''}
        ${q.passage ? `<div class="passage-ed"><div class="btns" style="align-items:center"><b>📖 Teks bacaan</b><span class="small muted">dipakai soal no. ${numsText(passageNums(w.questions, q))}</span>
            <span style="margin-left:auto" class="btns"><button class="btn ghost sm" data-act="pass-img" data-i="${i}" title="Gambar untuk teks bacaan">🖼</button>${q.passage.image ? `<button class="btn ghost sm" data-act="pass-rmimg" data-i="${i}">Hapus gambar</button>` : ''}<button class="btn ghost sm" data-act="pass-link" data-i="${i}" title="Atur soal yang memakai teks ini">🔗 Atur soal</button><button class="btn ghost sm" data-act="pass-off" data-i="${i}">✕ Lepas dari soal ini</button><button class="btn ghost sm" data-act="pass-del" data-i="${i}" title="Bukan teks bacaan: hapus dari semua soal">🗑 Hapus dari semua soal</button><button class="btn ghost sm" data-act="pass-instr" data-i="${i}" title="Pindahkan isinya ke Petunjuk soal">📋 Jadikan petunjuk</button></span></div>
            <input data-pt="title" value="${esc(q.passage.title || '')}" placeholder="Judul teks (opsional), mis. Teks 2: Penerapan Nilai Pancasila">
            ${q.passage.image ? `<img src="${q.passage.image}" class="zoomable" style="max-height:160px;border-radius:10px;margin:6px 0">` : ''}
            <textarea data-pt="text" placeholder="Isi teks bacaan" style="min-height:110px">${esc(q.passage.text || '')}</textarea>
            <div class="small muted">Perubahan di sini berlaku untuk semua soal yang memakai teks ini.${q.passage.image ? ' Tulis <span class="kbd">{{gambar}}</span> pada baris tersendiri untuk mengatur letak gambar.' : ''} Tabel: <span class="kbd">| a | b |</span> per baris.</div></div>` : ''}
        <div class="qt-ed">${QT.editor(q)}</div>
      </div>`;
    return {
      html: `
      <div class="card"><div class="row">
        <label class="field" style="flex:3"><span>Judul paket soal</span><input id="qs-title" value="${esc(w.title)}"></label>
        <details class="field ins-ed" style="flex-basis:100%" ${w.instructions ? 'open' : ''}><summary><b>📋 Petunjuk soal</b> <span class="small muted">— dibaca murid setelah memasukkan NIS, sebelum waktu ujian berjalan${w.instructions ? '' : ' (kosong = petunjuk standar)'}</span></summary>
          <textarea id="qs-instr" style="min-height:90px;margin-top:6px" placeholder="${esc(QT.DEFAULT_INSTR.map((x, k) => (k + 1) + '. ' + x).join('\n'))}">${esc(w.instructions || '')}</textarea>
          <div class="small muted">Satu petunjuk per baris. Tabel (<span class="kbd">| a | b |</span>) dan pecahan (<span class="kbd">1/2</span>) juga bisa. Cara menjawab tiap jenis soal ditambahkan otomatis.</div></details>
        ${!pdfDoc && window.pdfjsLib ? '<button class="btn ghost" data-act="openpdf" style="margin-bottom:12px" title="Buka PDF soal untuk memotong gambarnya">📄 Buka PDF (ambil gambar)</button>' : ''}
        <div class="btns" style="margin-bottom:12px"><a class="btn ghost" href="#/bank-soal" data-act="cancel">Batal</a><button class="btn soft" data-act="preview">👁 Pratinjau Murid</button><button class="btn ghost" data-act="ayat-all" title="Ganti teks ayat yang rusak dengan teks Mushaf Standar Indonesia (Kemenag) sesuai rujukan Q.S. …/surah:ayat di soal">🕌 Perbaiki Ayat</button><button class="btn ok" data-act="save">💾 Simpan${isDraft ? ' ke Bank Soal' : ''}</button></div></div>
        <div class="btns"><span class="pill pri">${w.questions.length} soal</span>${QT.ORDER.filter(t => w.questions.some(x => x.type === t)).map(t => `<span class="pill">${QT.TYPES[t].icon} ${TYPE_LABEL[t]} ${w.questions.filter(x => x.type === t).length}</span>`).join('')}<span class="pill">Total ${fmt(total)} poin</span>${noKey ? `<button class="pill bad" data-act="go-nokey" title="Lompat ke soal yang belum ada kuncinya">⚠️ ${noKey} soal belum ada kunci → lihat</button>` : '<span class="pill ok">✅ Semua kunci lengkap</span>'}
          ${isDraft && src.stats ? (src.stats.keysApplied ? `<span class="pill ok">🔑 ${src.stats.keysApplied} kunci otomatis dari bagian Kunci Jawaban PDF</span>` : (src.keyLine === -1 && noKey ? '<span class="pill warn" title="Tulis bagian KUNCI JAWABAN di bawah soal pada PDF agar kunci tercentang otomatis">🔑 Bagian Kunci Jawaban tidak ditemukan di PDF</span>' : '')) : ''}${isDraft && src.imgCount ? `<span class="pill ok">🖼 ${src.imgCount} gambar diambil otomatis dari PDF</span>` : ''}${w.questions.some(q => q.image) ? `<span class="pill">🖼 ${w.questions.filter(q => q.image).length} soal bergambar</span>` : ''}</div>
        ${pdfDoc ? '<p class="small muted" style="margin:8px 0 0">Gambar yang belum terambil (mis. grafik/tabel berupa garis) bisa dipotong manual dengan tombol <b>✂️ Dari PDF</b> pada soalnya.</p>' : ''}
        ${isDraft && src.warnings && src.warnings.length ? `<div class="note warn" style="margin-top:10px"><b>Perlu diperiksa:</b><ul class="list-warn">${src.warnings.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      </div>
      <div class="grid" style="grid-template-columns: minmax(0,1fr) ${isDraft && (src.thumbs || src.raw) ? 'minmax(260px, 380px)' : ''}; align-items:start" id="ed-grid">
        <div>${w.questions.length ? '' : `<div class="card"><h3>Pilih jenis soal pertama</h3>${typeGallery('addq')}</div>`}${w.questions.map(qHtml).join('')}
          <div class="btns"><button class="btn" data-act="addpick">＋ Tambah Soal (17 jenis)</button>${S.mode === 'server' ? '<button class="btn soft ai-btn" data-act="ai-add">✨ Buat dengan AI</button>' : ''}<button class="btn soft" data-act="addq" data-t="pg">+ Pilihan Ganda</button><button class="btn soft" data-act="addq" data-t="isian">+ Isian</button><button class="btn soft" data-act="addq" data-t="uraian">+ Uraian</button><button class="btn ghost" data-act="pts">⚖️ Atur Poin per Jenis</button></div></div>
        ${isDraft && (src.thumbs || src.raw) ? `<div class="card" style="position:sticky;top:12px;max-height:calc(100vh - 30px);overflow:auto">
          <div class="tabs"><button class="on" data-act="side" data-t="pdf">PDF Asli</button><button data-act="side" data-t="raw">Teks Terbaca</button></div>
          <div id="side-pdf">${(src.thumbs || []).map(t => `<img src="${t}" style="width:100%;border-radius:10px;border:1px solid var(--border);margin-bottom:8px">`).join('') || '<p class="small muted">Tidak ada pratinjau.</p>'}</div>
          <pre id="side-raw" class="small hidden" style="white-space:pre-wrap">${esc((src.raw || []).join('\n'))}</pre></div>` : ''}
      </div>`,
      mount(v) {
        if (window.innerWidth < 1000) $('#ed-grid', v).style.gridTemplateColumns = '1fr';
        $('#qs-title', v).addEventListener('input', e => { w.title = e.target.value; });
        $('#qs-instr', v).addEventListener('input', e => { w.instructions = e.target.value; });
        $$('.q-card', v).forEach(card => {
          const q = w.questions[+card.dataset.qi];
          $$('[data-qt]', card).forEach(inp => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
            const f = inp.dataset.qt;
            if (f === 'points') q.points = +inp.value || 0;
            else if (f === 'type') { QT.convert(q, inp.value); keepScroll(); }
            else q[f] = inp.value;
          }));
          QT.bindEditor($('.qt-ed', card), q, keepScroll);
          $$('[data-pt]', card).forEach(inp => inp.addEventListener('input', () => {
            const pid = q.passage.id, f = inp.dataset.pt;
            w.questions.forEach(x => { if (x.passage && x.passage.id === pid) x.passage[f] = inp.value; });
          }));
        });
      },
      actions: {
        side: el => { $$('.tabs button', el.parentNode).forEach(b => b.classList.toggle('on', b === el)); $('#side-pdf').classList.toggle('hidden', el.dataset.t !== 'pdf'); $('#side-raw').classList.toggle('hidden', el.dataset.t !== 'raw'); },
        cancel: () => { delete src._work; location.hash = '#/bank-soal'; },
        'go-nokey': () => { const i = w.questions.findIndex(q => !QT.hasKey(q)); const c = $(`.q-card[data-qi="${i}"]`); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1600); } },
        delq: el => { w.questions.splice(+el.dataset.i, 1); keepScroll(); },
        up: el => { const i = +el.dataset.i; if (i > 0) { const t = w.questions[i]; w.questions[i] = w.questions[i - 1]; w.questions[i - 1] = t; keepScroll(); } },
        down: el => { const i = +el.dataset.i; if (i < w.questions.length - 1) { const t = w.questions[i]; w.questions[i] = w.questions[i + 1]; w.questions[i + 1] = t; keepScroll(); } },
        'ai-add': () => aiSoalModal(w),
        addq: el => { const q = QT.blank(el.dataset.t, S.uid('q')); q.num = w.questions.length + 1; w.questions.push(q); route(); setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 30); },
        guide: el => guideModal(el.dataset.t),
        'pass-add': el => passageModal(w, +el.dataset.i, keepScroll),
        'pass-link': el => passageModal(w, +el.dataset.i, keepScroll),
        'ayat-all': async () => {
          if (!window.Quran) return toast('Modul Al-Qur\'an belum termuat.', 'bad');
          let n = 0; for (const q of w.questions) { try { n += await Quran.fixQuestion(q); } catch (e) { console.error(e); } }
          if (n) { keepScroll(); toast(n + ' ayat diganti dengan teks Mushaf Standar Indonesia (Kemenag).'); }
          else toast('Tidak ada ayat rusak yang dikenali. Pastikan soal menyebut rujukan, mis. "Q.S. az-Zukhruf/43:13", atau sisipkan lewat tombol 🕌 di soal.', 'bad');
        },
        'ins-ayat': el => {
          const q = w.questions[+el.dataset.i]; if (!q || !window.Quran) return;
          const m = modal(`<h2>🕌 Ayat Al-Qur'an</h2><p class="small muted" style="margin-top:0">Teks Mushaf Al-Qur'an Standar Indonesia (Kemenag). Tulis rujukan: <span class="kbd">43:13</span>, <span class="kbd">2:183-184</span>, atau <span class="kbd">az-Zukhruf 13</span>.</p>
            <div class="row" style="align-items:flex-end"><label class="field" style="flex:1"><span>Surah & ayat</span><input id="ay-ref" placeholder="mis. 43:13" autocomplete="off"></label><button class="btn soft" id="ay-cari" style="margin-bottom:12px">Cari</button></div>
            <div id="ay-prev" class="ay-prev muted small">Ketik rujukan lalu tekan Cari.</div>
            <label class="small" style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" id="ay-ref-tx" checked> Sertakan rujukan (Q.S. …) di soal</label>
            <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn soft" id="ay-fix" title="Ganti blok teks Arab rusak di soal ini dengan ayat yang dicari">♻ Ganti teks Arab rusak</button><button class="btn" id="ay-ins">＋ Sisipkan di soal</button></div>`, { noFocus: true });
          let found = null;
          const cari = async () => {
            const box = $('#ay-prev', m); box.textContent = 'Mencari…';
            try { found = await Quran.lookup($('#ay-ref', m).value); } catch (e) { found = null; }
            box.innerHTML = found ? `<b>${esc(found.ref)}</b><div class="ay-text">${QT.rich(found.text)}</div>` : '<span style="color:var(--bad)">Rujukan tidak dikenali. Contoh: 43:13 atau az-Zukhruf 13.</span>';
          };
          $('#ay-cari', m).onclick = cari; $('#ay-ref', m).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); cari(); } };
          // isi otomatis dari rujukan di soal
          Quran.refs(q.text || '').then(rs => { if (rs[0]) { $('#ay-ref', m).value = rs[0].s + ':' + rs[0].a1 + (rs[0].a2 > rs[0].a1 ? '-' + rs[0].a2 : ''); cari(); } });
          setTimeout(() => $('#ay-ref', m).focus(), 50);
          $('#ay-ins', m).onclick = () => {
            if (!found) return toast('Cari ayatnya dulu.', 'bad');
            const withRef = $('#ay-ref-tx', m).checked && !/Q\.?\s*S\./i.test(q.text || '');
            q.text = String(q.text || '').replace(/\s+$/, '') + '\n' + (withRef ? found.ref + '\n' : '') + found.text + '\n';
            closeModal(); keepScroll(); toast('Ayat disisipkan. Atur letaknya di kotak teks soal bila perlu.');
          };
          $('#ay-fix', m).onclick = async () => {
            if (!found) return toast('Cari ayatnya dulu.', 'bad');
            const ref = found.ref, hadRef = (await Quran.refs(q.text || '')).length;
            if (!hadRef) q.text = ref + '\n' + (q.text || '');
            const n = await Quran.fixQuestion(q, { force: true });
            closeModal(); keepScroll(); toast(n ? 'Teks Arab di soal diganti dengan ayat resmi.' : 'Tidak ada blok teks Arab di dekat rujukan. Gunakan "Sisipkan di soal".', n ? 'ok' : 'bad');
          };
        },
        'ins-table': el => { const q = w.questions[+el.dataset.i]; q.text = (q.text ? q.text.replace(/\s+$/, '') + '\n' : '') + '| Kolom 1 | Kolom 2 |\n| isi | isi |\n| isi | isi |'; keepScroll(); toast('Tabel disisipkan. Ubah isinya di kotak pertanyaan: satu baris = satu baris tabel, pisahkan kolom dengan |'); },
        'pass-del': async el => { const pid = w.questions[+el.dataset.i].passage.id; const n = w.questions.filter(x => x.passage && x.passage.id === pid).length; if (!await confirmBox(`Hapus teks bacaan ini dari <b>${n} soal</b>?`, 'Hapus')) return; w.questions.forEach(x => { if (x.passage && x.passage.id === pid) delete x.passage; }); keepScroll(); },
        'pass-instr': el => { const ps = w.questions[+el.dataset.i].passage, pid = ps.id; w.instructions = ((w.instructions || '').trim() + '\n' + [ps.title, ps.text].filter(Boolean).join('\n')).trim(); w.questions.forEach(x => { if (x.passage && x.passage.id === pid) delete x.passage; }); keepScroll(); toast('Dipindahkan ke 📋 Petunjuk soal (di bagian atas).'); },
        'pass-off': el => { const q = w.questions[+el.dataset.i]; delete q.passage; keepScroll(); },
        'pass-img': async el => {
          const f = await pickFile('image/*'); if (!f) return;
          const url = await resizeImage(f, 1400), q = w.questions[+el.dataset.i], pid = q.passage.id;
          w.questions.forEach(x => { if (x.passage && x.passage.id === pid) x.passage.image = url; }); keepScroll();
        },
        'pass-rmimg': el => { const pid = w.questions[+el.dataset.i].passage.id; w.questions.forEach(x => { if (x.passage && x.passage.id === pid) delete x.passage.image; }); keepScroll(); },
        addpick: () => {
          const m = modal(`<h2>Pilih Jenis Soal</h2><p class="small muted" style="margin-top:0">Semua jenis bisa dipakai di Ujian. Yang bertanda 🎮 juga bisa dipakai di Kuis Seru mode Permainan. Bingung memilih? <a class="go-link" href="#/panduan-soal" data-close>📘 Lihat panduan & coba contohnya</a>.</p>
            <div class="qt-picker">${QT.ORDER.map(t => `<button class="qt-pick" data-t="${t}"><span class="qt-pi">${QT.TYPES[t].icon}</span><b>${TYPE_LABEL[t]}</b><small>${QT.TYPES[t].desc}</small>${QT.TYPES[t].game ? '<i>🎮</i>' : ''}</button>`).join('')}</div>
            <div class="foot"><button class="btn ghost" data-close>Batal</button></div>`, { wide: true, noFocus: true });
          $$('.qt-pick', m).forEach(b => b.onclick = () => { closeModal(); const q = QT.blank(b.dataset.t, S.uid('q')); q.num = w.questions.length + 1; w.questions.push(q); route(); setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 30); });
        },
        img: async el => {
          const f = await pickFile('image/*'); if (!f) return;
          const url = await resizeImage(f, 1200); w.questions[+el.dataset.i].image = url; keepScroll();
        },
        rmimg: el => { delete w.questions[+el.dataset.i].image; keepScroll(); },
        crop: el => { if (!pdfDoc) return; cropModal(pdfDoc, url => { w.questions[+el.dataset.i].image = url; keepScroll(); toast('Gambar ditempel ke soal no. ' + (+el.dataset.i + 1) + '.'); }); },
        openpdf: async () => {
          const f = await pickFile('.pdf,application/pdf'); if (!f) return;
          try { editorPdf = await window.pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise; toast('PDF dibuka. Klik ✂️ Dari PDF pada soal untuk mengambil gambarnya.'); keepScroll(); }
          catch (e) { toast('Gagal membuka PDF: ' + e.message, 'bad'); }
        },
        pts: () => {
          const m = modal(`<h2>Atur Poin per Jenis Soal</h2><div class="row">${QT.ORDER.filter(k => k !== 'slide' && k !== 'polling' && w.questions.some(q => q.type === k)).map(k => `<label class="field"><span>${TYPE_LABEL[k]}</span><input type="number" min="0" step="0.5" id="p-${k}" value="${(w.questions.find(q => q.type === k) || {}).points || P.DEFAULT_POINTS[k]}"></label>`).join('')}</div>
            <p class="small muted">Nilai akhir = (poin diperoleh ÷ total poin) × 100.</p><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="p-ok">Terapkan</button></div>`);
          $('#p-ok', m).onclick = () => { w.questions.forEach(q => { const inp = $('#p-' + q.type, m); if (inp) q.points = +inp.value || 0; }); closeModal(); keepScroll(); };
        },
        preview: () => {
          const m = modal(`<h2>Pratinjau: ${esc(w.title)}</h2><p class="small muted" style="margin-top:0">Tampilan seperti di HP murid — boleh dicoba. Pilihan diacak saat murid mengerjakan.</p>${QT.instructionsHTML(w.instructions, w.questions.map(x => x.type))}${w.questions.map((x, k) => previewCard(x, k, w.questions)).join('')}
            <div class="foot"><button class="btn" data-close>Tutup</button></div>`, { wide: true, noFocus: true });
          mountPreviews(m, w.questions);
        },
        save: () => {
          const title = ($('#qs-title').value || '').trim() || 'Paket Soal';
          const questions = w.questions.map((q, i) => { const o = Object.assign({}, q, { num: i + 1 }); delete o.line; return o; });
          if (isDraft) {
            const obj = Object.assign({ id: src.id, title, source: src.source, instructions: (w.instructions || '').trim(), questions, created: Date.now() }, ownerStamp());
            st().questionSets.push(obj); importDraft = null; S.save();
            toast('Paket soal disimpan ke Bank Soal.');
            location.hash = '#/bank-soal';
            setTimeout(() => useQset(obj.id), 300);
          } else {
            src.title = title; src.questions = questions; src.instructions = (w.instructions || '').trim(); delete src._work; S.save();
            toast('Perubahan disimpan.'); location.hash = '#/bank-soal';
          }
        }
      }
    };
  }
  /** Tambah / atur teks bacaan untuk beberapa soal sekaligus. */
  function passageModal(w, i, done) {
    const q = w.questions[i];
    const existing = []; w.questions.forEach(x => { if (x.passage && !existing.some(e => e.id === x.passage.id)) existing.push(x.passage); });
    const cur = q.passage || null;
    const sel = new Set(cur ? passageNums(w.questions, q) : [i + 1]);
    const m = modal(`<h2>📖 Teks Bacaan</h2>
      <p class="small muted" style="margin-top:0">Satu teks bacaan bisa dipakai beberapa soal (mis. "Bacalah teks berikut untuk menjawab soal nomor 6–10"). Teks tampil di atas setiap soal yang memakainya; bila soal diacak, soal-soal ini tetap berdekatan.</p>
      ${!cur && existing.length ? `<label class="field"><span>Pakai teks yang sudah ada</span><select id="pz-pick"><option value="">— buat teks baru —</option>${existing.map(e => `<option value="${esc(e.id)}">${esc(e.title || (e.text || '').slice(0, 50) || 'Teks bacaan')}</option>`).join('')}</select></label>` : ''}
      <div id="pz-new" ${cur ? 'class="hidden"' : ''}><label class="field"><span>Judul (opsional)</span><input id="pz-title" placeholder="mis. Teks 2: Penerapan Nilai Pancasila di Sekolah"></label>
      <label class="field"><span>Isi teks bacaan</span><textarea id="pz-text" style="min-height:140px" placeholder="Tempel teks bacaan di sini"></textarea></label></div>
      <div class="field"><span>Dipakai untuk soal nomor</span><div class="pz-nums">${w.questions.map((x, k) => `<label class="pz-num ${x.passage && cur && x.passage.id !== cur.id ? 'other' : ''}"><input type="checkbox" value="${k + 1}" ${sel.has(k + 1) ? 'checked' : ''}><span>${k + 1}</span></label>`).join('')}</div>
        <div class="small muted">Nomor bergaris = sudah memakai teks bacaan lain (akan dipindahkan bila dicentang).</div></div>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="pz-ok">Simpan</button></div>`, { wide: true });
    const pick = $('#pz-pick', m); if (pick) pick.onchange = () => { $('#pz-new', m).classList.toggle('hidden', !!pick.value); };
    $('#pz-ok', m).onclick = () => {
      let ps = cur;
      if (!ps) {
        if (pick && pick.value) ps = existing.find(e => e.id === pick.value);
        else {
          const title = $('#pz-title', m).value.trim(), text = $('#pz-text', m).value.trim();
          if (!title && !text) return toast('Isi teks bacaannya dulu.', 'bad');
          ps = { id: S.uid('ps'), title, text };
        }
      }
      const nums = $$('.pz-num input:checked', m).map(x => +x.value);
      if (!nums.length) return toast('Pilih minimal satu soal.', 'bad');
      w.questions.forEach((x, k) => {
        if (nums.indexOf(k + 1) >= 0) x.passage = Object.assign({}, ps);
        else if (x.passage && x.passage.id === ps.id) delete x.passage;
      });
      closeModal(); done();
    };
  }
  function keepScroll() { const y = window.scrollY; route(); window.scrollTo(0, y); }
  function resizeImage(file, max) {
    return new Promise((res, rej) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = rej; img.src = url;
    });
  }

  /* ================= Rekap nilai rapor (total) ================= */
  function viewRekap(mode) {
    mode = mode === 'tengah' ? 'tengah' : 'akhir';
    setTitle('🧮 Rekap Nilai Rapor', 'Total semua komponen asesmen — dihitung otomatis');
    renderCtx(true);
    const setup = needSetup(); if (setup) return { html: setup };
    const s = st(); const cls = S.cls(s.ui.classId); const subj = S.subj(s.ui.subjectId);
    const ctx = S.ctx(cls.id, subj.id);
    const slms = ctx.assessments.filter(a => a.type === 'slm');
    const useF = s.settings.includeFormatif;
    const akhirLbl = s.settings.semester === 'genap' ? 'SAT' : 'SAS';
    const reps = cls.students.map(m => ({ m, r: C.studentReport(ctx, m.id, m.name) }));
    const finals = reps.map(x => mode === 'akhir' ? x.r.nilaiAkhir : x.r.nilaiTengah);
    const ranks = C.rank(finals);
    const wA = s.settings.weightsAkhir, wT = s.settings.weightsTengah;
    const formula = mode === 'akhir'
      ? `Nilai Akhir = ${wA.slm}% × Rata-rata SLM${useF ? ` + ${wA.formatif}% × Rata-rata Formatif` : ''} + ${wA.sts}% × STS + ${wA.akhir}% × ${akhirLbl}`
      : `Nilai Tengah Semester = ${wT.slm}% × Rata-rata SLM${useF ? ` + ${wT.formatif}% × Rata-rata Formatif` : ''} + ${wT.sts}% × STS`;
    const rows = reps.map(({ m, r }, i) => {
      const final = finals[i];
      const pred = mode === 'akhir' ? r.predikat : r.predikatTengah;
      const missing = mode === 'akhir' ? r.akhirMissing : r.tengahMissing;
      return `<tr><td class="num">${i + 1}</td><td class="sticky-col" style="white-space:nowrap"><b>${esc(m.name)}</b><div class="small muted">${esc(m.nis || '')}</div></td>
        ${r.slm.map(v => `<td class="num">${fmt(v)}</td>`).join('')}
        <td class="num"><b>${fmt(r.slmAvg)}</b></td>
        ${useF ? `<td class="num">${fmt(r.formatifAvg)}</td>` : ''}
        <td class="num">${fmt(r.sts)}</td>
        ${mode === 'akhir' ? `<td class="num">${fmt(r.akhir)}</td>` : ''}
        <td class="num"><span style="font-size:1.15rem;font-weight:800">${fmt(final)}</span>${missing.length ? `<div class="small" style="color:var(--warn)" title="Komponen belum ada: ${missing.join(', ')}">⚠ sementara</div>` : ''}</td>
        <td class="num">${gradeBadge(pred)}</td><td>${ketPill(final)}</td><td class="num">${ranks[i] || '–'}</td>
        <td class="small" style="min-width:260px">${esc(r.deskripsi) || '<span class="muted">Tandai TP pada asesmen untuk membuat deskripsi otomatis.</span>'}</td></tr>`;
    }).join('');
    const col = f => C.mean(reps.map(x => f(x.r)));
    const stt = C.stats(finals, s.settings);
    const bandsSorted = s.settings.bands.slice().sort((a, b) => b.min - a.min);
    const dist = bandsSorted.map(b => ({ l: b.label, n: finals.filter(C.isNum).filter(v => C.band(v, s.settings).label === b.label).length }));
    const maxD = Math.max(1, ...dist.map(d => d.n));
    return {
      html: `
      <div class="tabs no-print"><button class="${mode === 'akhir' ? 'on' : ''}" data-act="mode" data-m="akhir">📘 Rapor Akhir Semester</button><button class="${mode === 'tengah' ? 'on' : ''}" data-act="mode" data-m="tengah">📗 Rapor Tengah Semester</button></div>
      <div class="print-only"><h2>${esc(s.settings.schoolName)}</h2><p>Rekap ${mode === 'akhir' ? 'Nilai Rapor Akhir Semester' : 'Nilai Tengah Semester'} — Kelas ${esc(cls.name)} — ${esc(subj.name)} — ${esc(S.periode())}</p></div>
      <div class="grid g4">
        <div class="card stat tilt"><div class="blob"><span>📊</span></div><div class="z1"><div class="num">${fmt(stt.avg, 1)}</div><div class="lbl">Rata-rata kelas</div></div></div>
        <div class="card stat tilt"><div class="blob"><span>🥇</span></div><div class="z1"><div class="num">${fmt(stt.max)}</div><div class="lbl">Nilai tertinggi</div></div></div>
        <div class="card stat tilt"><div class="blob"><span>✅</span></div><div class="z1"><div class="num">${stt.n ? fmt(stt.persen, 1) + '%' : '–'}</div><div class="lbl">Mencapai KKTP (${s.settings.kktp})</div></div></div>
        <div class="card stat tilt"><div class="blob"><span>🔁</span></div><div class="z1"><div class="num">${stt.belum}</div><div class="lbl">Perlu remedial</div></div></div>
      </div>
      <div class="grid" style="grid-template-columns: minmax(0,2fr) minmax(240px,1fr);margin-top:18px" id="rk-grid">
        <div class="card" style="margin:0"><h3>Rumus yang dipakai</h3><div class="note"><b>${formula}</b></div>
          <p class="small muted" style="margin:8px 0 0">Komponen yang belum ada dilewati dan bobotnya dinormalisasi (ditandai ⚠ sementara). Bobot, KKTP, predikat, dan apakah formatif dihitung dapat diubah di <a href="#/pengaturan">Pengaturan</a>. Komponen: ${slms.length} SLM, ${ctx.assessments.filter(a => a.type === 'sts').length} STS, ${ctx.assessments.filter(a => a.type === 'sas' || a.type === 'sat').length} ${akhirLbl}.</p></div>
        <div class="card tilt" style="margin:0"><div class="z1"><h3>Sebaran Predikat</h3><div class="chart3d" style="height:150px">${dist.map(d => `<div class="col"><div class="v">${d.n}</div><div class="barz" style="height:${d.n / maxD * 100}px"></div><div class="l">${esc(d.l)}</div></div>`).join('')}</div></div></div>
      </div>
      <div class="card"><div class="card-head"><h3>${mode === 'akhir' ? 'Nilai Rapor Akhir Semester' : 'Nilai Tengah Semester'} — ${esc(cls.name)} · ${esc(subj.name)}</h3>
        <div class="btns"><button class="btn soft sm" data-act="xls">⬇ Excel</button><button class="btn ghost sm" data-act="csv">⬇ CSV</button><button class="btn ghost sm" data-act="print">🖨 Cetak</button></div></div>
        <div class="table-wrap"><table id="rekap-table"><thead><tr><th class="num">No</th><th class="sticky-col">Nama Murid</th>
          ${slms.map((a, i) => `<th class="num" title="${esc(a.title)}">SLM ${i + 1}</th>`).join('')}<th class="num">Rata SLM</th>${useF ? '<th class="num">Formatif</th>' : ''}<th class="num">STS</th>${mode === 'akhir' ? `<th class="num">${akhirLbl}</th>` : ''}
          <th class="num">${mode === 'akhir' ? 'Nilai Akhir' : 'Nilai Tengah'}</th><th class="num">Predikat</th><th>Ketercapaian</th><th class="num">Rank</th><th>Deskripsi Capaian</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="20" class="empty">Belum ada murid.</td></tr>'}</tbody>
          <tfoot><tr><td></td><td class="sticky-col">Rata-rata kelas</td>${slms.map((a, k) => `<td class="num">${fmt(col(r => r.slm[k]), 1)}</td>`).join('')}<td class="num">${fmt(col(r => r.slmAvg), 1)}</td>${useF ? `<td class="num">${fmt(col(r => r.formatifAvg), 1)}</td>` : ''}<td class="num">${fmt(col(r => r.sts), 1)}</td>${mode === 'akhir' ? `<td class="num">${fmt(col(r => r.akhir), 1)}</td>` : ''}<td class="num">${fmt(stt.avg, 1)}</td><td colspan="4"></td></tr></tfoot>
        </table></div></div>`,
      mount(v) { if (window.innerWidth < 900) $('#rk-grid', v).style.gridTemplateColumns = '1fr'; },
      actions: {
        mode: el => { location.hash = '#/rekap/' + el.dataset.m; },
        xls: () => exportTable($('#rekap-table'), `Rekap_${mode}_${cls.name}_${subj.name}`),
        csv: () => exportTable($('#rekap-table'), `Rekap_${mode}_${cls.name}_${subj.name}`, 'csv'),
        print: () => window.print()
      }
    };
  }

  /* ================= Leger semua mapel ================= */
  function viewLeger() {
    setTitle('🏆 Leger Nilai Semua Mapel', 'Nilai akhir seluruh mata pelajaran, jumlah, rata-rata, dan peringkat');
    renderCtx(true, { noSubject: true });
    const setup = needSetup(); if (setup) return { html: setup };
    const s = st(); const cls = S.cls(s.ui.classId);
    const subs = s.subjects;
    const data = cls.students.map(m => {
      const vals = subs.map(sj => C.studentReport(S.ctx(cls.id, sj.id), m.id, m.name).nilaiAkhir);
      const nums = vals.filter(C.isNum);
      return { m, vals, sum: nums.length ? nums.reduce((a, b) => a + b, 0) : null, avg: C.mean(nums) };
    });
    const ranks = C.rank(data.map(d => d.sum));
    const best = data.map((d, i) => ({ d, r: ranks[i] })).filter(x => x.r).sort((a, b) => a.r - b.r).slice(0, 3);
    return {
      html: `
      ${best.length ? `<div class="grid g3">${best.map((x, k) => `<div class="card stat tilt"><div class="blob"><span>${['🥇', '🥈', '🥉'][k]}</span></div><div class="z1"><div class="lbl">Peringkat ${x.r}</div><div class="num" style="font-size:1.4rem">${esc(x.d.m.name)}</div><div class="lbl">Rata-rata ${fmt(x.d.avg, 2)} · Jumlah ${fmt(x.d.sum)}</div></div></div>`).join('')}</div>` : ''}
      <div class="card" style="margin-top:18px"><div class="card-head"><h3>Leger ${esc(cls.name)} — ${esc(S.periode())}</h3>
        <div class="btns"><button class="btn soft sm" data-act="xls">⬇ Excel</button><button class="btn ghost sm" data-act="print">🖨 Cetak</button></div></div>
        <div class="table-wrap"><table id="leger-table"><thead><tr><th class="num">No</th><th class="sticky-col">Nama Murid</th>${subs.map(sj => `<th class="num">${esc(sj.name)}</th>`).join('')}<th class="num">Jumlah</th><th class="num">Rata-rata</th><th class="num">Peringkat</th></tr></thead>
        <tbody>${data.map((d, i) => `<tr><td class="num">${i + 1}</td><td class="sticky-col">${esc(d.m.name)}</td>${d.vals.map(v => `<td class="num"><span style="${C.isNum(v) && v < s.settings.kktp ? 'color:var(--bad);font-weight:700' : ''}">${fmt(v)}</span></td>`).join('')}<td class="num"><b>${fmt(d.sum)}</b></td><td class="num">${fmt(d.avg, 2)}</td><td class="num">${ranks[i] ? `<span class="grade" style="width:30px;height:30px">${ranks[i]}</span>` : '–'}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td></td><td class="sticky-col">Rata-rata</td>${subs.map((sj, k) => `<td class="num">${fmt(C.mean(data.map(d => d.vals[k])), 1)}</td>`).join('')}<td class="num">${fmt(C.mean(data.map(d => d.sum)), 1)}</td><td class="num">${fmt(C.mean(data.map(d => d.avg)), 2)}</td><td></td></tr></tfoot></table></div>
        <p class="small muted">Nilai berwarna merah berada di bawah KKTP (${s.settings.kktp}).</p></div>`,
      actions: { xls: () => exportTable($('#leger-table'), 'Leger_' + cls.name), print: () => window.print() }
    };
  }

  /* ================= Pengaturan & tema ================= */
  function viewSettings() {
    setTitle('🎨 Pengaturan & Tema', 'Warna, identitas sekolah, bobot nilai, dan cadangan data');
    renderCtx(false);
    const s = st(), t = s.theme, g = s.settings;
    const w = (obj, k, label, dis) => `<label class="field"><span>${label}</span><input type="number" min="0" max="100" data-w="${obj}.${k}" value="${g[obj][k]}" ${dis ? 'disabled' : ''}></label>`;
    const sumA = (+g.weightsAkhir.slm) + (+g.weightsAkhir.sts) + (+g.weightsAkhir.akhir) + (g.includeFormatif ? +g.weightsAkhir.formatif : 0);
    const sumT = (+g.weightsTengah.slm) + (+g.weightsTengah.sts) + (g.includeFormatif ? +g.weightsTengah.formatif : 0);
    return {
      html: `
      <div class="grid g2" style="align-items:start" id="set-grid">
      <div>
        <div class="card"><h2>🎨 Warna Tema</h2>
          <div class="swatches" style="margin-bottom:30px">${S.PRESETS.map(p => `<div class="swatch ${t.preset === p.id ? 'on' : ''}" data-act="preset" data-id="${p.id}" style="background:linear-gradient(135deg,hsl(${p.h} ${p.s}% 55%),hsl(${p.h + 38} ${p.s}% 58%))"><small>${p.name}</small></div>`).join('')}</div>
          <label class="field"><span>Warna bebas (geser) — hue ${t.h}°</span><input type="range" class="hue-slider" min="0" max="359" id="th-h" value="${t.h}"></label>
          <div class="row">
            <label class="field"><span>Intensitas warna</span><input type="range" min="10" max="95" id="th-s" value="${t.s}"></label>
            <label class="field"><span>Kedalaman efek 3D</span><input type="range" min="0" max="1.6" step="0.1" id="th-d" value="${t.depth}"></label>
          </div>
          <div class="row">
            <label class="field"><span>Mode</span><select id="th-mode"><option value="light" ${t.mode === 'light' ? 'selected' : ''}>☀️ Siang (terang)</option><option value="dark" ${t.mode === 'dark' ? 'selected' : ''}>🌙 Malam (gelap)</option><option value="auto" ${t.mode === 'auto' ? 'selected' : ''}>🌗 Otomatis (ikut HP/laptop)</option></select></label>
            <label class="field"><span>Animasi 3D</span><select id="th-motion"><option value="on" ${t.motion === 'on' ? 'selected' : ''}>Aktif</option><option value="off" ${t.motion === 'off' ? 'selected' : ''}>Nonaktif (hemat baterai)</option></select></label>
          </div>
          <p class="small muted" style="margin:0">Warna kedua, latar, bayangan, dan kontras teks menyesuaikan otomatis sehingga tetap nyaman dipandang.</p>
        </div>
        <div class="card"><h2>🏫 Identitas & Periode</h2>
          <label class="field"><span>Nama sekolah</span><input data-g="schoolName" value="${esc(g.schoolName)}"></label>
          <label class="field"><span>Nama guru</span><input data-g="teacherName" value="${esc(g.teacherName)}"></label>
          <div class="row"><label class="field"><span>Tahun ajaran</span><input data-g="tahunAjaran" value="${esc(g.tahunAjaran)}" placeholder="2026/2027"></label>
          <label class="field"><span>Semester</span><select data-g="semester"><option value="ganjil" ${g.semester === 'ganjil' ? 'selected' : ''}>Ganjil (pakai SAS)</option><option value="genap" ${g.semester === 'genap' ? 'selected' : ''}>Genap (pakai SAT)</option></select></label></div>
          <p class="small muted" style="margin:0">Asesmen disimpan per tahun ajaran & semester. Mengganti periode akan menampilkan asesmen periode tersebut.${isAdminUser() ? ' Untuk pindah semester/tahun ajaran baru dengan aman (nilai diarsipkan & murid naik kelas), pakai <a href="#/arsip">🗄️ Arsip & Naik Kelas</a>.' : ''}</p>
        </div>
      </div>
      <div>
        <div class="card"><h2>🧮 Penghitungan Nilai</h2>
          <div class="row"><label class="field"><span>KKTP (Kriteria Ketercapaian TP)</span><input type="number" min="0" max="100" data-g="kktp" value="${g.kktp}"></label>
          <label class="field"><span>Pembulatan nilai rapor</span><select data-g="decimals"><option value="0" ${+g.decimals === 0 ? 'selected' : ''}>Bilangan bulat</option><option value="1" ${+g.decimals === 1 ? 'selected' : ''}>1 desimal</option><option value="2" ${+g.decimals === 2 ? 'selected' : ''}>2 desimal</option></select></label></div>
          <label style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><input type="checkbox" data-gc="includeFormatif" ${g.includeFormatif ? 'checked' : ''}> Hitung Asesmen Formatif ke nilai rapor</label>
          <label style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><input type="checkbox" data-gc="remedialCap" ${g.remedialCap !== false ? 'checked' : ''}> Nilai remedial maksimal sama dengan KKTP</label>
          <h3>Bobot Nilai Akhir Semester (%)</h3>
          <div class="row">${w('weightsAkhir', 'slm', 'Rata-rata SLM')}${w('weightsAkhir', 'formatif', 'Formatif', !g.includeFormatif)}${w('weightsAkhir', 'sts', 'STS')}${w('weightsAkhir', 'akhir', g.semester === 'genap' ? 'SAT' : 'SAS')}</div>
          <p class="small ${sumA === 100 ? 'muted' : ''}" style="margin-top:0;${sumA !== 100 ? 'color:var(--warn)' : ''}">Jumlah bobot: <b>${sumA}%</b>${sumA !== 100 ? ' — tidak harus 100, akan dinormalisasi otomatis.' : ' ✓'}</p>
          <h3>Bobot Nilai Tengah Semester (%)</h3>
          <div class="row">${w('weightsTengah', 'slm', 'Rata-rata SLM')}${w('weightsTengah', 'formatif', 'Formatif', !g.includeFormatif)}${w('weightsTengah', 'sts', 'STS')}</div>
          <p class="small muted" style="margin-top:0">Jumlah bobot: <b>${sumT}%</b></p>
          <h3>Predikat</h3>
          <div class="table-wrap"><table><thead><tr><th>Huruf</th><th>Nama</th><th>Nilai minimal</th></tr></thead><tbody>
            ${g.bands.map((b, i) => `<tr><td><input data-band="${i}" data-k="label" value="${esc(b.label)}" style="width:60px"></td><td><input data-band="${i}" data-k="name" value="${esc(b.name)}"></td><td><input type="number" data-band="${i}" data-k="min" value="${b.min}" style="width:80px"></td></tr>`).join('')}
          </tbody></table></div>
          <h3 style="margin-top:14px">Pemetaan Asesmen Diagnostik</h3>
          <div class="table-wrap"><table><thead><tr><th>Kelompok</th><th>Nilai minimal</th></tr></thead><tbody>
            ${g.diagnosticBands.map((b, i) => `<tr><td><input data-dband="${i}" data-k="name" value="${esc(b.name)}"></td><td><input type="number" data-dband="${i}" data-k="min" value="${b.min}" style="width:80px"></td></tr>`).join('')}
          </tbody></table></div>
        </div>
        <div class="card"><h2>✨ Efek Menu</h2>
          <p class="small muted" style="margin-top:0">Saat membuka menu, ikon menu muncul sekejap (±0,7 detik) disertai bunyi pendek. Hanya berlaku di perangkat ini.</p>
          <label class="switch-row"><input type="checkbox" id="fx-anim" ${window.MenuFx && MenuFx.prefs().anim ? 'checked' : ''}><span class="sw"></span><span><b>Animasi gambar saat membuka menu</b></span></label>
          <label class="switch-row" style="margin-top:8px"><input type="checkbox" id="fx-sound" ${window.MenuFx && MenuFx.prefs().sound ? 'checked' : ''}><span class="sw"></span><span><b>Bunyi saat membuka menu</b></span></label>
          <label class="field" style="margin-top:8px"><span>Volume bunyi</span><input type="range" min="0" max="1" step="0.05" id="fx-vol" value="${window.MenuFx ? MenuFx.prefs().vol : 0.5}"></label>
          <button class="btn soft sm" data-act="fx-try">▶ Coba efek</button>
        </div>
        <div class="card"><h2>🚀 Panduan & Privasi</h2><p class="small muted" style="margin-top:0">Munculkan lagi daftar Langkah Awal di Beranda, atau baca bagaimana data Anda dan murid dijaga.</p>
          <div class="btns"><button class="btn soft sm" data-act="onb-show">🚀 Tampilkan Langkah Awal</button><a class="btn ghost sm" href="privasi.html" target="_blank" rel="noopener">🔒 Kebijakan Privasi</a></div></div>
        <div class="card"><h2>💾 Data</h2>
          <p class="small muted">${S.mode === 'server' ? 'Data tersimpan di <b>database MySQL</b> server dan bisa dibuka dari perangkat mana pun setelah login. Tetap ekspor cadangan secara berkala.' : 'Semua data tersimpan di browser perangkat ini. Ekspor cadangan secara berkala atau untuk memindahkan ke perangkat lain.'}</p>
          <div class="btns"><button class="btn" data-act="zip">📦 Ekspor Data Lengkap (ZIP + Excel)</button><button class="btn soft" data-act="export">⬇ Ekspor Cadangan (.json)</button>${isAdmin() ? '<button class="btn soft" data-act="import">⬆ Pulihkan dari Cadangan</button>' : ''}<button class="btn ghost" data-act="demo">Muat Data Contoh</button>${isAdmin() ? '<button class="btn danger" data-act="reset">Hapus Semua Data</button>' : ''}</div>
          ${S.mode === 'server' && isAdmin() ? '<div id="bk-box" class="bk-box"></div>' : ''}
          ${S.mode === 'server' && localData() && isAdmin() ? `<div class="note" style="margin-top:12px">Ditemukan data lama yang tersimpan di browser ini (${localData().classes.length} kelas, ${localData().assessments.length} asesmen). <button class="btn sm" data-act="migrate">⬆ Pindahkan ke Server</button></div>` : ''}
        </div>
      </div></div>`,
      mount(v) {
        if (window.innerWidth < 1000) $('#set-grid', v).style.gridTemplateColumns = '1fr';
        if ($('#bk-box', v)) drawBackups($('#bk-box', v));
        if (window.MenuFx) {
          const upd = () => { const pr = MenuFx.prefs(); pr.anim = $('#fx-anim', v).checked; pr.sound = $('#fx-sound', v).checked; pr.vol = +$('#fx-vol', v).value; MenuFx.save(pr); };
          $('#fx-anim', v).onchange = upd; $('#fx-sound', v).onchange = upd; $('#fx-vol', v).onchange = () => { upd(); MenuFx.chime('coba'); };
        }
        const live = () => { applyTheme(); S.save(); };
        $('#th-h', v).addEventListener('input', e => { t.h = +e.target.value; t.preset = 'custom'; live(); e.target.previousElementSibling && (e.target.parentNode.querySelector('span').textContent = `Warna bebas (geser) — hue ${t.h}°`); $$('.swatch', v).forEach(x => x.classList.remove('on')); });
        $('#th-s', v).addEventListener('input', e => { t.s = +e.target.value; live(); });
        $('#th-d', v).addEventListener('input', e => { t.depth = +e.target.value; live(); });
        $('#th-mode', v).addEventListener('change', e => { t.mode = e.target.value; live(); });
        $('#th-motion', v).addEventListener('change', e => { t.motion = e.target.value; live(); });
        $$('[data-g]', v).forEach(inp => inp.addEventListener('change', () => {
          const k = inp.dataset.g; g[k] = ['kktp', 'decimals'].includes(k) ? +inp.value : inp.value.trim(); S.save();
          if (k === 'semester' || k === 'schoolName' || k === 'kktp') keepScroll();
        }));
        $$('[data-gc]', v).forEach(inp => inp.addEventListener('change', () => { g[inp.dataset.gc] = inp.checked; S.save(); keepScroll(); }));
        $$('[data-w]', v).forEach(inp => inp.addEventListener('change', () => { const [o, k] = inp.dataset.w.split('.'); g[o][k] = Math.max(0, +inp.value || 0); S.save(); keepScroll(); }));
        $$('[data-band]', v).forEach(inp => inp.addEventListener('change', () => { const b = g.bands[+inp.dataset.band]; b[inp.dataset.k] = inp.dataset.k === 'min' ? +inp.value : inp.value; S.save(); }));
        $$('[data-dband]', v).forEach(inp => inp.addEventListener('change', () => { const b = g.diagnosticBands[+inp.dataset.dband]; b[inp.dataset.k] = inp.dataset.k === 'min' ? +inp.value : inp.value; S.save(); }));
      },
      actions: {
        'onb-show': () => { const g0 = st().settings; g0.onb = Object.assign({}, g0.onb, { hide: false }); S.save(); location.hash = '#/beranda'; },
        'fx-try': () => window.MenuFx && MenuFx.play('pengaturan-' + Date.now(), '✨', 'Efek Menu'),
        preset: el => { const p = S.PRESETS.find(x => x.id === el.dataset.id); Object.assign(t, { preset: p.id, h: p.h, s: p.s }, p.mode ? { mode: p.mode } : {}); applyTheme(); S.save(); keepScroll(); },
        export: () => download('asesmen-merdeka-cadangan-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(s, (k, v) => k && k[0] === '_' ? undefined : v, 1), 'application/json'),
        zip: () => exportZip(),
        import: async () => {
          const f = await pickFile('.json,application/json'); if (!f) return;
          try {
            const d = JSON.parse(await f.text());
            if (!d || !Array.isArray(d.classes)) throw new Error('Format tidak dikenali');
            if (!await confirmBox('Data saat ini akan diganti dengan isi cadangan. Lanjutkan?', 'Pulihkan')) return;
            await S.replaceAll(d); applyTheme(); route(); toast('Data berhasil dipulihkan.');
          } catch (e) { toast('Gagal memulihkan: ' + e.message, 'bad'); }
        },
        migrate: async () => {
          const d = localData();
          if (!await confirmBox(`Data di server akan <b>diganti</b> dengan data dari browser ini (${d.classes.length} kelas, ${d.assessments.length} asesmen). Lanjutkan?`, 'Pindahkan')) return;
          try { await S.replaceAll(d); localStorage.removeItem(S.KEY); applyTheme(); route(); toast('Data lama berhasil dipindahkan ke server.'); }
          catch (e) { toast('Gagal: ' + e.message, 'bad'); }
        },
        reset: async () => { if (!await confirmBox('Hapus <b>semua</b> kelas, murid, asesmen, nilai, dan bank soal? Tindakan ini tidak bisa dibatalkan.', 'Hapus Semua')) return; try { await S.reset(); applyTheme(); route(); toast('Semua data dihapus.'); } catch (e) { toast('Gagal: ' + e.message, 'bad'); } }
      }
    };
  }

  /* ================= Akun (mode server) ================= */
  function isAdmin() { return S.mode !== 'server' || (S.user && S.user.role === 'admin'); }
  function localData() {
    try { const d = JSON.parse(localStorage.getItem(S.KEY) || 'null'); return d && Array.isArray(d.classes) && (d.classes.length || d.assessments.length) ? d : null; } catch (e) { return null; }
  }
  function renderUserBox() {
    let box = $('#user-box');
    if (S.mode !== 'server' || !S.user) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.id = 'user-box'; box.className = 'user-box'; $('#sidebar').appendChild(box); }
    box.innerHTML = `<div class="avatar">${esc((S.user.name || '?').charAt(0).toUpperCase())}</div>
      <div style="min-width:0;flex:1"><b class="ellipsis">${esc(S.user.name)}</b><div class="small muted"><span id="sync-dot" class="sync-dot"></span><span id="sync-txt"></span></div>${S.saas && S.subscription ? `<a href="#/langganan" class="sub-badge ${S.subscription.active ? S.subscription.status : 'expired'}">${subLabel(S.subscription)}</a>` : ''}</div>
      <button class="btn ghost sm" id="btn-logout" title="Keluar">⎋</button>`;
    $('#btn-logout', box).onclick = () => S.logout();
    paintSync(S.syncStatus());
  }
  function paintSync(stt) {
    const d = $('#sync-dot'), t = $('#sync-txt'); if (!d) return;
    d.className = 'sync-dot ' + stt;
    t.textContent = stt === 'saving' ? 'Menyimpan…' : stt === 'error' ? 'Gagal tersimpan' : stt === 'locked' ? 'Hanya-baca' : 'Tersimpan di server';
  }

  const apiBase = () => location.origin + location.pathname.replace(/[^/]*$/, '') + 'api/';
  /** Rekap nilai rapor per kelas (rumus sama dengan Rekap Nilai Rapor) → disimpan di server untuk e-Rapor */
  async function pushRaporSnaps(onlyCls) {
    if (S.mode !== 'server') return 0;
    const s = st(); let n = 0;
    for (const c of s.classes) {
      if (onlyCls && c.id !== onlyCls) continue;
      const rows = c.students.map(m => ({ studentId: m.id, nama: m.name, nis: m.nis || '', nisn: m.nisn || '',
        mapel: s.subjects.map(sj => { const r = C.studentReport(S.ctx(c.id, sj.id), m.id, m.name); return { subjectId: sj.id, nama: sj.name, nilai: C.isNum(r.nilaiAkhir) ? r.nilaiAkhir : null, predikat: r.predikat ? r.predikat.label : null, predikatNama: r.predikat ? r.predikat.name : null, deskripsi: r.deskripsi || '' }; }) }));
      await S.api('erapor-snap', { body: { classId: c.id, kelas: c.name, periode: S.periode(), rows } }); n++;
    }
    return n;
  }
  function viewAccount() {
    setTitle('👤 Akun Saya', 'Login, password, dan pengelolaan akun');
    renderCtx(false);
    const me = S.user;
    const out = {
      html: `<div class="grid g2" style="align-items:start" id="acc-grid">
        <div class="card"><h2>Akun Saya</h2>
          <p><b>${esc(me.name)}</b> <span class="pill pri">${me.role === 'admin' ? 'Admin' : 'Guru'}</span><br><span class="muted small">Username: ${esc(me.username)}</span></p>
          <h3>📧 Email untuk Lupa Password</h3>
          ${me.email || /@/.test(me.username) ? `<p class="small" style="margin-top:0">Tautan atur ulang password dikirim ke <b>${esc(me.email || me.username)}</b>.</p>` : '<div class="note warn small" style="margin-bottom:10px">Akun ini belum punya email. Tambahkan agar Anda bisa memakai <b>Lupa password</b>.</div>'}
          <div class="row"><label class="field" style="flex:2"><span>Email</span><input type="email" id="em-new" value="${esc(me.email || '')}" placeholder="${esc(/@/.test(me.username) ? me.username : 'nama@email.com')}" autocomplete="email"></label>
          <label class="field" style="flex:1;min-width:140px"><span>Password saat ini</span><input type="password" id="em-pw" autocomplete="current-password"></label></div>
          <div class="btns" style="margin-bottom:6px"><button class="btn soft" data-act="em">Simpan Email</button></div>
          <h3>Ganti Password</h3>
          <label class="field"><span>Password lama</span><input type="password" id="pw-old" autocomplete="current-password"></label>
          <label class="field"><span>Password baru (min. 6 karakter)</span><input type="password" id="pw-new" autocomplete="new-password"></label>
          <div class="btns"><button class="btn" data-act="pw">Simpan Password</button><button class="btn ghost" data-act="logout">⎋ Keluar</button></div>
        </div>
        ${me.role === 'admin' && me.super ? `<div class="card"><div class="card-head"><h2>Akun Guru Lain</h2><button class="btn sm" data-act="add-user">+ Akun</button></div>
          <p class="small muted">Hanya untuk ruang kerja pemilik. Guru lain sebaiknya mendaftar sendiri (1 akun = 1 guru = 1 mapel).</p>
          <div id="user-list" class="muted small">Memuat…</div></div>` : `<div class="card"><h2>Langganan Pribadi</h2>
          <p class="small" style="margin-top:0">Akun ini untuk <b>Anda sendiri</b>${(me.mapel || []).length ? ` dengan mapel <b>${esc((me.mapel || []).map(id => (S.subj(id) || {}).name).filter(Boolean).join(', ') || '—')}</b>` : ''}. Data kelas, soal, dan nilai Anda terpisah dari guru lain.</p>
          <p class="small muted">🔐 Satu akun bisa dipakai di <b>maksimal 2 perangkat</b> (mis. HP dan laptop). Masuk di perangkat ketiga otomatis mengeluarkan perangkat terlama.</p></div>`}
<div class="card" style="grid-column:1/-1" id="sec-card"><p class="muted small">Memuat pengaturan keamanan…</p></div>
        ${me.role === 'admin' ? `<div class="card" style="grid-column:1/-1"><div class="card-head"><h2>🔗 Integrasi e-Rapor</h2><span class="pill" id="er-state">memeriksa…</span></div>
          <p class="small" style="margin-top:0">Aplikasi e-Rapor dapat mengambil <b>data kelas & murid</b>, <b>nilai akhir + deskripsi capaian</b>, dan <b>kehadiran</b> dari akun ini memakai <b>Kunci API</b>. Hanya-baca: e-Rapor tidak bisa mengubah data di sini.</p>
          <div class="btns"><button class="btn" data-act="er-key">🔑 Buat Kunci API baru</button><button class="btn soft" data-act="er-push">🔄 Kirim nilai semua kelas sekarang</button><button class="btn ghost" data-act="er-off">Matikan kunci</button></div>
          <div id="er-out"></div>
          <details class="small" style="margin-top:10px"><summary><b>Alamat API untuk pengembang e-Rapor</b></summary>
            <div class="table-wrap"><table><tbody>
              <tr><td><code>GET ${esc(apiBase())}erapor/kelas</code></td><td>Daftar kelas & murid (id, nama, NIS, NISN)</td></tr>
              <tr><td><code>GET ${esc(apiBase())}erapor/nilai?kelas=ID</code></td><td>Nilai akhir, predikat & deskripsi capaian per murid per mapel</td></tr>
              <tr><td><code>GET ${esc(apiBase())}erapor/kehadiran?kelas=ID</code></td><td>Sakit, izin, alpa (semester aktif; bisa <code>&amp;dari=YYYY-MM-DD&amp;sampai=YYYY-MM-DD</code>)</td></tr>
            </tbody></table></div>
            <p>Kirim kunci lewat header <code>X-API-Key: er_…</code> (atau parameter <code>?key=</code>). Jawaban berformat JSON. Nilai dikirim ulang otomatis setiap kali menu <b>Cetak Rapor</b> dibuka, atau tekan tombol <b>Kirim nilai semua kelas</b>.</p></details></div>` : ''}
      </div>`,
      async mount(v) {
        if (window.innerWidth < 1000) $('#acc-grid', v).style.gridTemplateColumns = '1fr';
        const sc = $('#sec-card', v); if (sc) drawSecurity(sc);
        const es = $('#er-state', v); if (es) S.api('erapor-key').then(r => { es.textContent = r.has ? '✅ Kunci aktif' : 'Belum ada kunci'; es.className = 'pill ' + (r.has ? 'ok' : ''); }).catch(() => { es.textContent = '–'; });
        const list = $('#user-list', v); if (!list) return;
        try {
          const r = await S.api('users');
          list.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Nama</th><th>Username</th><th>Email</th><th>Peran</th><th></th></tr></thead><tbody>${r.users.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.username)}</td><td class="small">${u.email ? esc(u.email) : /@/.test(u.username) ? '<span class="muted">(username)</span>' : '<span class="pill warn">belum ada</span>'}</td><td><span class="pill ${u.role === 'admin' ? 'pri' : ''}">${u.role}</span></td>
            <td class="btns"><button class="btn ghost sm" data-act="user-email" data-id="${u.id}" data-n="${esc(u.name)}" data-e="${esc(u.email || '')}" title="Atur email">✉️</button><button class="btn ghost sm" data-act="reset-pw" data-id="${u.id}" data-n="${esc(u.name)}" data-u="${esc(u.username)}" data-e="${esc(u.email || '')}" title="Atur ulang password">🔑</button>${u.id === me.id ? '' : `<button class="btn ghost sm" data-act="del-user" data-id="${u.id}" data-n="${esc(u.name)}">🗑</button>`}</td></tr>`).join('')}</tbody></table></div>`;
        } catch (e) { list.textContent = e.message; }
      },
      actions: {
        logout: () => S.logout(),
        'er-key': async () => {
          if (!await confirmBox('Buat kunci API baru untuk e-Rapor? Kunci lama (bila ada) langsung tidak berlaku.', 'Buat Kunci')) return;
          try { const r = await S.api('erapor-key', { body: {} }); $('#er-out').innerHTML = `<div class="note ok" style="margin-top:10px">Salin kunci ini sekarang — <b>hanya ditampilkan sekali</b>:<div class="share-link" style="margin-top:6px"><input readonly value="${esc(r.key)}" onclick="this.select()"><button class="btn soft sm" id="er-copy">📋 Salin</button></div></div>`; $('#er-copy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(r.key); toast('Kunci disalin.'); }; $('#er-state').textContent = '✅ Kunci aktif'; $('#er-state').className = 'pill ok'; await pushRaporSnaps(); }
          catch (e) { toast(e.message, 'bad'); }
        },
        'er-off': async () => { if (!await confirmBox('Matikan kunci API? e-Rapor tidak bisa mengambil data sampai kunci baru dibuat.', 'Matikan')) return; try { await S.api('erapor-key', { method: 'DELETE' }); $('#er-state').textContent = 'Belum ada kunci'; $('#er-state').className = 'pill'; $('#er-out').innerHTML = ''; toast('Kunci API dimatikan.'); } catch (e) { toast(e.message, 'bad'); } },
        'er-push': async () => { try { const n = await pushRaporSnaps(); toast(`Nilai ${n} kelas dikirim untuk e-Rapor.`); } catch (e) { toast(e.message, 'bad'); } },
        em: async () => {
          try { const r = await S.api('me/email', { method: 'PUT', body: { email: $('#em-new').value.trim(), password: $('#em-pw').value } }); S.user = r.user; toast('Email disimpan.'); route(); }
          catch (e) { toast(e.message, 'bad'); }
        },
        pw: async () => {
          try { await S.api('me/password', { method: 'PUT', body: { oldPassword: $('#pw-old').value, newPassword: $('#pw-new').value } }); toast('Password diganti.'); $('#pw-old').value = $('#pw-new').value = ''; }
          catch (e) { toast(e.message, 'bad'); }
        },
        'user-email': async el => {
          const m = modal(`<h2>Email ${esc(el.dataset.n)}</h2><p class="small muted" style="margin-top:0">Dipakai untuk mengirim tautan <b>Lupa password</b> ke guru ini.</p><label class="field"><span>Email</span><input type="email" id="ue" value="${esc(el.dataset.e || '')}"></label><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="ue-ok">Simpan</button></div>`);
          $('#ue-ok', m).onclick = async () => { try { await S.api('users/' + el.dataset.id + '/email', { method: 'PUT', body: { email: $('#ue', m).value.trim() } }); closeModal(); toast('Email disimpan.'); route(); } catch (e) { toast(e.message, 'bad'); } };
        },
        'add-user': () => {
          const m = modal(`<h2>Akun Guru Baru</h2>
            <label class="field"><span>Nama lengkap</span><input id="nu-name"></label>
            <div class="row"><label class="field"><span>Username</span><input id="nu-user" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="mis. hardi"></label><label class="field"><span>Password awal</span><input id="nu-pw" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="min. 6 karakter"></label></div>
            <p class="small muted" style="margin:-4px 0 8px">Username otomatis huruf kecil. Guru bisa masuk dengan username <b>atau</b> email di bawah.</p>
            <label class="field"><span>Email (untuk lupa password, opsional)</span><input id="nu-email" type="email" autocomplete="off" placeholder="guru@email.com"></label>
            <label class="field"><span>Peran</span><select id="nu-role"><option value="guru">Guru</option><option value="admin">Admin</option></select></label>
            <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="nu-ok">Buat Akun</button></div>`);
          $('#nu-ok', m).onclick = async () => {
            const info = { name: $('#nu-name', m).value.trim(), username: $('#nu-user', m).value.trim().toLowerCase(), password: $('#nu-pw', m).value.trim(), role: $('#nu-role', m).value, email: $('#nu-email', m).value.trim() };
            try { await S.api('users', { body: info }); closeModal(); route(); credModal(info.name, info.username, info.password, info.email); }
            catch (e) { toast(e.message, 'bad'); }
          };
        },
        'reset-pw': el => {
          const m = modal(`<h2>Atur Password ${esc(el.dataset.n)}</h2><label class="field"><span>Password baru</span><input id="rp" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="rp-ok">Simpan</button></div>`);
          $('#rp-ok', m).onclick = async () => { const pw = $('#rp', m).value.trim(); try { await S.api('users/' + el.dataset.id + '/password', { method: 'PUT', body: { password: pw } }); closeModal(); credModal(el.dataset.n, el.dataset.u, pw, el.dataset.e); } catch (e) { toast(e.message, 'bad'); } };
        },
        'del-user': async el => {
          if (!await confirmBox(`Hapus akun <b>${esc(el.dataset.n)}</b>? Data asesmen tetap ada.`, 'Hapus')) return;
          try { await S.api('users/' + el.dataset.id, { method: 'DELETE' }); route(); } catch (e) { toast(e.message, 'bad'); }
        }
      }
    };
    return out;
  }

  /* Layar pengaturan database (versi PHP, pemasangan pertama) */
  function configScreen() {
    document.body.classList.add('auth-mode');
    let el = $('#auth');
    setTimeout(() => window.ThemeMode && ThemeMode.paint(), 0);
    if (!el) { el = document.createElement('div'); el.id = 'auth'; el.className = 'auth'; document.body.appendChild(el); }
    el.innerHTML = `<div class="card auth-card" style="width:min(520px,100%)">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px"><div class="logo-wrap"><div class="logo-cube"><span>A</span><span>M</span><span>A</span><span>M</span><span></span><span></span></div></div>
      <div><h2 style="margin:0">Pasang Asesmen Merdeka</h2><div class="small muted">Langkah 1 dari 2 — hubungkan ke database MySQL</div></div></div>
      <p class="small muted" style="margin-top:0">Isi sesuai database yang dibuat di <b>cPanel → MySQL® Databases</b>. Nama database &amp; user biasanya diawali nama akun hosting, mis. <span class="kbd">akunanda_asesmen</span>.</p>
      <form id="cfg-form">
        <div class="row"><label class="field" style="flex:2"><span>Host database</span><input id="c-host" value="localhost" required></label>
        <label class="field" style="flex:1;min-width:90px"><span>Port</span><input id="c-port" value="3306" inputmode="numeric"></label></div>
        <label class="field"><span>Nama database</span><input id="c-name" required autocomplete="off" placeholder="akunanda_asesmen"></label>
        <label class="field"><span>User database</span><input id="c-user" required autocomplete="off" placeholder="akunanda_guru"></label>
        <label class="field"><span>Password database</span><input id="c-pass" type="password" autocomplete="new-password"></label>
        <button class="btn lg" style="width:100%" type="submit">Hubungkan &amp; Lanjut →</button>
      </form></div>`;
    $('#c-name', el).focus();
    $('#cfg-form', el).onsubmit = async e => {
      e.preventDefault();
      const btn = $('button[type=submit]', el); btn.disabled = true; btn.textContent = 'Menghubungkan…';
      try {
        await S.installConfig({ host: $('#c-host', el).value.trim(), port: +$('#c-port', el).value || 3306, name: $('#c-name', el).value.trim(), user: $('#c-user', el).value.trim(), pass: $('#c-pass', el).value });
        toast('Database terhubung. Sekarang buat akun admin.');
        authScreen(true);
      } catch (err) { btn.disabled = false; btn.textContent = 'Hubungkan & Lanjut →'; toast(err.message, 'bad'); }
    };
  }

  /* ---- Lupa password & atur ulang lewat email ---- */
  function authShell(sub, inner) {
    document.body.classList.add('auth-mode');
    let el = $('#auth');
    if (!el) { el = document.createElement('div'); el.id = 'auth'; el.className = 'auth'; document.body.appendChild(el); }
    el.innerHTML = `<button class="mode-toggle auth-mode-btn" type="button" aria-label="Ganti mode">☀️</button><div class="card auth-card tilt"><div class="z1">
      ${window.Art ? `<div class="auth-mascot">${Art.kubi({ pose: 'wave', eyes: 'happy' })}</div>` : ''}
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px"><div class="logo-wrap"><div class="logo-cube"><span>A</span><span>M</span><span>A</span><span>M</span><span></span><span></span></div></div>
      <div><h2 style="margin:0">Asesmen Merdeka</h2><div class="small muted">${sub}</div></div></div>${inner}</div></div>`;
    setTimeout(() => window.ThemeMode && ThemeMode.paint(), 0);
    bindTilt(el);
    return el;
  }
  const pwEye = id => `<button type="button" class="pw-eye" data-eye="${id}" aria-label="Lihat password">👁</button>`;
  function bindEyes(el) { $$('[data-eye]', el).forEach(b => b.onclick = () => { const i = $('#' + b.dataset.eye, el); i.type = i.type === 'password' ? 'text' : 'password'; b.textContent = i.type === 'password' ? '👁' : '🙈'; }); }
  function forgotScreen(prefill) {
    history.replaceState(null, '', '#lupa');
    const el = authShell('Lupa password', `
      <p class="small muted" style="margin-top:0">Tulis <b>email atau username</b> akun Anda. Kami akan mengirim <b>tautan untuk membuat password baru</b> ke email yang terdaftar pada akun tersebut.</p>
      <form id="fg-form">
        <label class="field"><span>Email atau username</span><input id="fg-login" required autocapitalize="off" autocomplete="username" value="${esc(prefill || '')}"></label>
        <button class="btn lg" style="width:100%" type="submit">📧 Kirim Tautan ke Email</button>
      </form>
      <div id="fg-res"></div>
      <div class="au-foot"><a href="#masuk" id="fg-back" class="au-chip ghost">← Kembali ke halaman masuk</a></div>`);
    $('#fg-login', el).focus();
    $('#fg-back', el).onclick = e => { e.preventDefault(); history.replaceState(null, '', '#masuk'); authScreen('login'); };
    $('#fg-form', el).onsubmit = async e => {
      e.preventDefault();
      const btn = $('button[type=submit]', el); btn.disabled = true; btn.textContent = 'Mengirim…';
      try {
        const r = await S.api('password/forgot', { body: { login: $('#fg-login', el).value.trim() }, noAuthEvent: true });
        $('#fg-form', el).classList.add('hidden');
        $('#fg-res', el).innerHTML = r.noEmail
          ? `<div class="note warn">${esc(r.message)}</div>`
          : `<div class="note ok" style="text-align:center"><div style="font-size:42px">📬</div><b>Periksa email Anda${r.sentTo ? ` (${esc(r.sentTo)})` : ''}</b><p class="small" style="margin:6px 0 0">${esc(r.message)}</p></div>
             <button class="btn ghost" style="width:100%;margin-top:10px" id="fg-again">Kirim ulang</button>`;
        const ag = $('#fg-again', el); if (ag) ag.onclick = () => forgotScreen($('#fg-login', el).value);
      } catch (err) { btn.disabled = false; btn.textContent = '📧 Kirim Tautan ke Email'; toast(err.message, 'bad'); }
    };
  }
  async function resetScreen(token) {
    const el = authShell('Buat password baru', '<p class="muted">Memeriksa tautan…</p>');
    let info;
    try { info = await S.api('password/check', { body: { token }, noAuthEvent: true }); }
    catch (err) {
      authShell('Buat password baru', `<div class="note warn">${esc(err.message)}</div><button class="btn lg" style="width:100%;margin-top:12px" id="rs-new">🔑 Minta Tautan Baru</button><div class="au-foot"><a href="#masuk" id="rs-login" class="au-chip ghost">← Kembali ke halaman masuk</a></div>`);
      $('#rs-new').onclick = () => forgotScreen();
      $('#rs-login').onclick = e => { e.preventDefault(); history.replaceState(null, '', '#masuk'); authScreen('login'); };
      return;
    }
    const el2 = authShell('Buat password baru', `
      <p class="small" style="margin-top:0">Halo <b>${esc(info.name)}</b>, buat password baru untuk akun <span class="kbd">${esc(info.username)}</span>.</p>
      <form id="rs-form">
        <label class="field"><span>Password baru (min. 6 karakter)</span><div class="pw-wrap"><input id="rs-pw" type="password" required minlength="6" autocomplete="new-password">${pwEye('rs-pw')}</div></label>
        <label class="field"><span>Ulangi password baru</span><div class="pw-wrap"><input id="rs-pw2" type="password" required autocomplete="new-password">${pwEye('rs-pw2')}</div></label>
        <div class="small" id="rs-hint" style="min-height:1.2em;margin:-4px 0 8px"></div>
        <button class="btn lg" style="width:100%" type="submit">💾 Simpan Password Baru</button>
      </form>`);
    bindEyes(el2);
    const hint = () => { const a = $('#rs-pw', el2).value, b = $('#rs-pw2', el2).value, h = $('#rs-hint', el2); h.innerHTML = !a ? '' : a.length < 6 ? '<span style="color:var(--bad)">Minimal 6 karakter.</span>' : b && a !== b ? '<span style="color:var(--bad)">Password belum sama.</span>' : b ? '<span style="color:var(--ok)">✓ Password cocok.</span>' : ''; };
    $('#rs-pw', el2).oninput = hint; $('#rs-pw2', el2).oninput = hint; $('#rs-pw', el2).focus();
    $('#rs-form', el2).onsubmit = async e => {
      e.preventDefault();
      const a = $('#rs-pw', el2).value;
      if (a.length < 6) return toast('Password minimal 6 karakter.', 'bad');
      if (a !== $('#rs-pw2', el2).value) return toast('Ulangi password dengan sama persis.', 'bad');
      const btn = $('button[type=submit]', el2); btn.disabled = true;
      try {
        const r = await S.api('password/reset', { body: { token, password: a }, noAuthEvent: true });
        localStorage.removeItem('asesmen-token');
        history.replaceState(null, '', '#masuk');
        authScreen('login', null, { ok: 'Password berhasil diganti. Email konfirmasi sudah dikirim. Silakan masuk dengan password baru.', user: r.username });
      } catch (err) { btn.disabled = false; toast(err.message, 'bad'); }
    };
  }

  const MAPEL_LIST = ['Pendidikan Agama Islam dan Budi Pekerti', 'Pendidikan Agama Kristen dan Budi Pekerti', 'Pendidikan Pancasila', 'Bahasa Indonesia', 'Matematika', 'Ilmu Pengetahuan Alam (IPA)', 'Ilmu Pengetahuan Sosial (IPS)',
    'Ilmu Pengetahuan Alam dan Sosial (IPAS)', 'Bahasa Inggris', 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)', 'Seni Budaya', 'Seni Musik', 'Seni Rupa', 'Seni Tari', 'Seni Teater', 'Informatika', 'Prakarya', 'Bahasa Arab', 'Fisika', 'Kimia', 'Biologi', 'Ekonomi', 'Geografi', 'Sejarah', 'Sosiologi', 'Bimbingan Konseling', 'Guru Kelas SD', 'Muatan Lokal'];
  /* Layar login / daftar sekolah / pemasangan pertama */
  function authScreen(mode, msg, extra) {
    extra = extra || {};
    // mode: true = pemasangan pertama (pemilik), 'register' = daftar sekolah, lainnya = login
    if (mode === true) mode = 'setup';
    if (!mode) mode = 'login';
    if (mode === 'register' && !S.saas) mode = 'login';
    document.body.classList.add('auth-mode');
    let el = $('#auth');
    setTimeout(() => window.ThemeMode && ThemeMode.paint(), 0);
    if (!el) { el = document.createElement('div'); el.id = 'auth'; el.className = 'auth'; document.body.appendChild(el); }
    const sub = { setup: S.saas ? 'Pemasangan pertama — buat akun pemilik platform' : 'Pemasangan pertama — buat akun admin', register: 'Daftar guru baru — coba gratis', login: 'Masuk ke akun guru' }[mode];
    const userLabel = S.saas ? 'Email' : 'Username';
    el.innerHTML = `<button class="mode-toggle auth-mode-btn" type="button" aria-label="Ganti mode">☀️</button><div class="card auth-card tilt"><div class="z1">
      ${window.Art ? `<div class="auth-mascot">${Art.kubi({ pose: mode === 'register' ? 'cheer' : 'wave', eyes: 'happy' })}</div>` : ''}
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px"><div class="logo-wrap"><div class="logo-cube"><span>A</span><span>M</span><span>A</span><span>M</span><span></span><span></span></div></div>
      <div><h2 style="margin:0">Asesmen Merdeka</h2><div class="small muted">${sub}</div></div></div>
      ${S.saas && mode !== 'setup' ? `<div class="tabs" style="width:100%"><button type="button" class="${mode === 'login' ? 'on' : ''}" style="flex:1" data-m="login">Masuk</button><button type="button" class="${mode === 'register' ? 'on' : ''}" style="flex:1" data-m="register">Daftar Guru</button></div>` : ''}
      ${msg ? `<div class="note warn" style="margin-bottom:12px">${esc(msg)}</div>` : ''}${extra.ok ? `<div class="note ok" style="margin-bottom:12px">✅ ${esc(extra.ok)}</div>` : ''}
      ${mode === 'setup' && S.saas ? '<p class="small muted" style="margin-top:0">Akun ini adalah <b>pemilik platform</b>: bisa memakai aplikasi untuk sekolah Anda sendiri sekaligus mengelola sekolah lain yang berlangganan, pembayaran, dan harga.</p>' : ''}
      <form id="auth-form">
        ${mode === 'register' ? '<p class="small muted" style="margin-top:0">Satu akun untuk <b>satu guru</b> dan <b>satu mata pelajaran</b>. Data kelas, soal, dan nilai Anda tersimpan terpisah dari guru lain.</p>' : ''}
        ${mode === 'register' && (() => { try { return localStorage.getItem('ref-code'); } catch (e) { return ''; } })() ? `<div class="note ok small" style="margin-bottom:10px">🎁 Mendaftar dengan kode ajakan <b>${esc(localStorage.getItem('ref-code'))}</b> — bonus masa coba & diskon pembayaran pertama.</div>` : ''}
        ${mode === 'setup' || mode === 'register' ? `<label class="field"><span>Nama Anda</span><input id="au-name" required autocomplete="name"></label><label class="field"><span>${mode === 'register' ? 'Asal sekolah' : 'Nama sekolah'}</span><input id="au-school" required placeholder="SMP Negeri 1 ..."></label>` : ''}
        ${mode === 'register' ? `<label class="field"><span>Mata pelajaran yang Anda ampu</span><select id="au-mapel" required><option value="">— pilih mapel —</option>${MAPEL_LIST.map(m => `<option>${esc(m)}</option>`).join('')}<option value="__lain">Lainnya…</option></select></label><label class="field hidden" id="au-mapel2-w"><span>Nama mapel</span><input id="au-mapel2" placeholder="mis. Muatan Lokal Bahasa Mandar"></label>` : ''}
        <label class="field"><span>${mode === 'login' ? (S.saas ? 'Email atau username' : 'Username') : userLabel}</span><input id="au-user" required autocomplete="${mode === 'login' ? 'username' : 'email'}" autocapitalize="off" ${mode !== 'login' && S.saas ? 'type="email"' : ''}></label>
        ${mode === 'register' ? '<label class="field"><span>No. WhatsApp (opsional)</span><input id="au-phone" inputmode="tel" autocomplete="tel" placeholder="08…"></label>' : ''}
        <label class="field"><span>Password${mode !== 'login' ? ' (min. 6 karakter)' : ''}</span><input id="au-pw" type="password" required autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}"></label>
        ${mode === 'register' ? '<p class="small muted" style="margin:0 0 10px">Dengan mendaftar, Anda menyetujui <a href="privasi.html" target="_blank" rel="noopener">Kebijakan Privasi & Syarat Layanan</a>.</p>' : ''}
        <button class="btn lg" style="width:100%" type="submit">${mode === 'setup' ? 'Buat Akun & Mulai' : mode === 'register' ? 'Daftar & Mulai Coba Gratis' : 'Masuk'}</button>
      </form>
      ${mode === 'login' && S.mode === 'server' ? '<div class="au-forgot"><a href="#lupa" id="forgot-link" class="au-chip">🔑 Lupa password?</a></div>' : ''}
      <div class="au-or"><span>Kamu siswa?</span></div>
      <div class="au-tiles">
        ${S.mode === 'server' ? '<a class="au-tile" href="belajar.html" style="--th:205"><span class="au-ti">🏫</span><b>Kelas Online</b><small>Materi & tugas dari guru</small></a>' : ''}
        <a class="au-tile" href="${S.mode === 'server' ? 'gabung.html' : 'ujian.html'}" style="--th:330"><span class="au-ti">📝</span><b>Ujian & Kuis</b><small>Masuk dengan token / kode</small></a>
      </div>
      <div class="au-foot">${S.saas ? '<a href="index.html" class="au-chip ghost">← Halaman utama</a>' : ''}<span class="au-ver">v${esc(S.version || '?')}</span></div>
    </div></div>`;
    bindTilt(el);
    $$('[data-m]', el).forEach(b => b.onclick = () => { history.replaceState(null, '', b.dataset.m === 'register' ? '#daftar' : '#masuk'); authScreen(b.dataset.m); });
    const fl = $('#forgot-link', el); if (fl) fl.onclick = e => { e.preventDefault(); forgotScreen($('#au-user', el).value.trim()); };
    if (extra.user && $('#au-user', el)) { $('#au-user', el).value = extra.user; $('#au-pw', el).focus(); }
    else ($('#au-name', el) || $('#au-user', el)).focus();
    const mpSel = $('#au-mapel', el); if (mpSel) mpSel.onchange = () => { $('#au-mapel2-w', el).classList.toggle('hidden', mpSel.value !== '__lain'); };
    $('#auth-form', el).onsubmit = async e => {
      e.preventDefault();
      const btn = $('button[type=submit]', el); btn.disabled = true;
      const val = id => { const x = $(id, el); return x ? x.value.trim() : ''; };
      try {
        if (mode === 'setup') await S.setup({ schoolName: val('#au-school'), name: val('#au-name'), username: val('#au-user'), password: $('#au-pw', el).value });
        else if (mode === 'register') { const mp = $('#au-mapel', el).value === '__lain' ? val('#au-mapel2') : $('#au-mapel', el).value; if (!mp) throw new Error('Pilih mata pelajaran yang Anda ampu.'); await S.register({ schoolName: val('#au-school'), name: val('#au-name'), mapel: mp, email: val('#au-user'), phone: val('#au-phone'), password: $('#au-pw', el).value, ref: (() => { try { return localStorage.getItem('ref-code') || ''; } catch (e) { return ''; } })() }); try { localStorage.removeItem('ref-code'); } catch (e) { /* */ } }
        else {
          const r = await S.login(val('#au-user'), $('#au-pw', el).value);
          if (r && r.need2fa) { btn.disabled = false; return mfaStep(el, val('#au-user'), r); }
        }
        el.remove(); document.body.classList.remove('auth-mode');
        if (/^#(daftar|masuk)$/.test(location.hash)) history.replaceState(null, '', '#/beranda');
        startApp();
        if (mode === 'register') toast('Selamat datang! Masa coba gratis Anda sudah aktif.');
      } catch (err) { btn.disabled = false; toast(err.message, 'bad'); }
    };
  }

  /** Langkah kedua login: kode 6 angka dari aplikasi autentikator (atau kode cadangan). */
  function mfaStep(el, username, r) {
    const card = $('#auth-form', el); if (!card) return;
    const box = document.createElement('div'); box.className = 'mfa-step pop';
    box.innerHTML = `<div class="mfa-ic">🔐</div><h2 style="margin:4px 0">Verifikasi dua langkah</h2>
      <p class="small muted" style="margin:0 0 12px">Halo <b>${esc(r.name || '')}</b>. Buka aplikasi autentikator (Google Authenticator, Microsoft Authenticator, dll.) dan masukkan kode 6 angka untuk akun ini.</p>
      <label class="field"><span id="mfa-lbl">Kode verifikasi</span><input id="mfa-code" inputmode="numeric" autocomplete="one-time-code" maxlength="9" placeholder="123 456" class="mfa-code"></label>
      <label class="small" style="display:flex;gap:8px;align-items:center;margin:4px 0 12px"><input type="checkbox" id="mfa-rem"> Percayai perangkat ini selama 30 hari</label>
      <button class="btn lg" id="mfa-go" style="width:100%">✔ Verifikasi & Masuk</button>
      <div class="btns" style="justify-content:space-between;margin-top:10px"><a href="#" class="au-chip" id="mfa-bk">🧾 Pakai kode cadangan</a><a href="#" class="au-chip ghost" id="mfa-back">← Kembali</a></div>
      <p class="small muted" style="margin-top:10px">HP hilang dan kode cadangan tidak ada? Hubungi pemilik aplikasi untuk mengatur ulang verifikasi dua langkah.</p>`;
    card.style.display = 'none'; card.parentNode.insertBefore(box, card);
    const fg = $('.au-forgot', el); if (fg) fg.style.display = 'none';
    const inp = $('#mfa-code', box); inp.focus();
    $('#mfa-bk', box).onclick = e => { e.preventDefault(); $('#mfa-lbl', box).textContent = 'Kode cadangan (8 karakter, mis. AB12-CD34)'; inp.removeAttribute('inputmode'); inp.placeholder = 'XXXX-XXXX'; inp.value = ''; inp.focus(); };
    $('#mfa-back', box).onclick = e => { e.preventDefault(); box.remove(); card.style.display = ''; if (fg) fg.style.display = ''; };
    const go = async () => {
      const b = $('#mfa-go', box); if (b.disabled) return; b.disabled = true;
      try {
        const x = await S.login2fa(username, r.ticket, inp.value.trim(), $('#mfa-rem', box).checked);
        el.remove(); document.body.classList.remove('auth-mode');
        if (/^#(daftar|masuk)$/.test(location.hash)) history.replaceState(null, '', '#/beranda');
        startApp();
        if (x.backupLeft !== undefined) toast(`Masuk dengan kode cadangan. Sisa ${x.backupLeft} kode — buat kode baru di Akun Saya bila hampir habis.`, x.backupLeft < 3 ? 'bad' : '');
      } catch (err) { b.disabled = false; toast(err.message, 'bad'); if (err.status === 410) { box.remove(); card.style.display = ''; } else { inp.select(); } }
    };
    $('#mfa-go', box).onclick = go;
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    inp.oninput = () => { const d = inp.value.replace(/\D/g, ''); if (/^\d{6}$/.test(d) && !/[A-Za-z]/.test(inp.value)) go(); };
  }

  /* ================= Langganan (SaaS) ================= */
  const rupiah = n => 'Rp' + Math.round(+n || 0).toLocaleString('id-ID');
  const tgl = d => d ? new Date(String(d).replace(' ', 'T')).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '–';
  function subLabel(sb) {
    if (!sb) return '';
    if (sb.status === 'unlimited') return '★ Tanpa batas';
    if (sb.status === 'suspended') return '⛔ Dinonaktifkan';
    if (!sb.active) return '⚠ Langganan habis';
    if (sb.status === 'trial') return '🎁 Coba gratis · ' + sb.daysLeft + ' hari';
    return '✓ Aktif · ' + sb.daysLeft + ' hari';
  }
  const PAY_STATUS = { pending: ['warn', 'Menunggu verifikasi'], approved: ['ok', 'Disetujui'], rejected: ['bad', 'Ditolak'] };

  /** kartu pengaturan pembayaran otomatis (Panel Pemilik) — kunci rahasia tidak pernah ditampilkan kembali */
  function drawAIOwner(r) {
    const box = $('#ai-card'); if (!box) return; const a = r.ai, u = r.usage;
    const KN = { soal: 'Buat soal', modul: 'Modul ajar', koreksi: 'Koreksi uraian', rapor: 'Deskripsi rapor' };
    box.innerHTML = `<div class="card-head"><h3>✨ AI Asisten Guru</h3>${a.enabled && a.hasKey ? '<span class="pill ok">Aktif</span>' : '<span class="pill">Mati</span>'}</div>
      <p class="small muted" style="margin-top:0">Guru dapat menyusun modul ajar, membuat soal, mendapat saran nilai uraian, dan menulis deskripsi rapor dengan AI Claude. Biaya pemakaian ditagihkan ke akun API Anda di <b>console.anthropic.com</b> (Settings → API Keys).</p>
      <label class="switch-row"><input type="checkbox" id="ai-on" ${a.enabled ? 'checked' : ''}><span class="sw"></span><span>Aktifkan AI untuk semua sekolah/guru</span></label>
      <div class="row"><label class="field"><span>Kunci API Claude ${a.hasKey ? `<small class="muted">(tersimpan ${esc(a.keyHint)})</small>` : ''}</span><input id="ai-key" type="password" autocomplete="new-password" placeholder="${a.hasKey ? '•••••••• tersimpan — isi untuk mengganti' : 'sk-ant-…'}"></label>
        <label class="field"><span>Kuota per sekolah / bulan <small class="muted">(0 = tanpa batas)</small></span><input id="ai-quota" type="number" min="0" value="${a.quota}"></label></div>
      <p class="small muted">🔒 Kunci disimpan di server dan tidak pernah dikirim ke browser guru. Jangan bagikan kunci di chat/WhatsApp. Nama murid tidak dikirim ke AI.</p>
      <div class="btns"><button class="btn" data-act="ai-save">💾 Simpan Pengaturan AI</button>${a.hasKey ? '<button class="btn ghost sm" data-act="ai-clear">Hapus kunci</button>' : ''}</div>
      <div class="ai-own-stats"><div><b>${u.total}</b><small>permintaan bulan ini</small></div><div><b>${(u.inTok / 1000).toFixed(1)}k / ${(u.outTok / 1000).toFixed(1)}k</b><small>token masuk / keluar</small></div>
        ${u.kinds.map(k => `<div><b>${k.n}</b><small>${KN[k.kind] || esc(k.kind)}</small></div>`).join('')}</div>
      ${u.top.length ? `<div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Sekolah/guru teraktif</th><th class="num">Permintaan</th></tr></thead><tbody>${u.top.map(t => `<tr><td>${esc(t.name || '#' + t.tenant_id)}</td><td class="num">${t.n}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  }
  function drawGateway(g) {
    const box = $('#gw-card'); if (!box) return;
    const keyIn = (id, has, ph) => `<input id="${id}" type="password" autocomplete="new-password" placeholder="${has ? '•••••••• tersimpan — isi untuk mengganti' : esc(ph)}">`;
    box.innerHTML = `<div class="card-head"><h3>⚡ Pembayaran Otomatis</h3>${g.provider !== 'off' ? `<span class="pill ok">Aktif · ${g.provider === 'midtrans' ? 'Midtrans' : 'Xendit'} ${g.mode === 'production' ? '(Produksi)' : '(Sandbox/uji)'}</span>` : '<span class="pill">Mati</span>'}</div>
      <p class="small muted" style="margin-top:0">Guru membayar lewat QRIS dinamis, Virtual Account bank, e-wallet, atau kartu. Langganan <b>langsung aktif otomatis</b> tanpa Anda memeriksa bukti. Pembayaran manual (QRIS statis/transfer) tetap tersedia sebagai cadangan.</p>
      <div class="row"><label class="field"><span>Layanan</span><select id="gw-prov">${[['off', 'Mati (manual saja)'], ['midtrans', 'Midtrans (Snap)'], ['xendit', 'Xendit (Invoice)']].map(([v, l]) => `<option value="${v}" ${g.provider === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>Mode</span><select id="gw-mode"><option value="sandbox" ${g.mode !== 'production' ? 'selected' : ''}>Sandbox (uji coba, uang tidak sungguhan)</option><option value="production" ${g.mode === 'production' ? 'selected' : ''}>Produksi (uang sungguhan)</option></select></label></div>
      <div id="gw-mid" class="gw-sec"><label class="field"><span>Midtrans Server Key <small class="muted">(Dasbor Midtrans → Settings → Access Keys)</small></span>${keyIn('gw-mk', g.hasMidtrans, 'SB-Mid-server-… / Mid-server-…')}</label>
        <div class="note small">Pasang di Dasbor Midtrans → Settings → <b>Payment → Notification URL</b>:<br><code class="gw-url">${esc(g.notifyMidtrans)}</code></div></div>
      <div id="gw-xen" class="gw-sec"><label class="field"><span>Xendit Secret Key <small class="muted">(Settings → API Keys, izin Money-in: Write)</small></span>${keyIn('gw-xk', g.hasXendit, 'xnd_development_… / xnd_production_…')}</label>
        <label class="field"><span>Xendit Callback Verification Token <small class="muted">(Settings → Webhooks)</small></span>${keyIn('gw-xt', g.hasXenditToken, 'token verifikasi webhook')}</label>
        <div class="note small">Pasang di Xendit → Settings → Webhooks → <b>Invoices paid</b>:<br><code class="gw-url">${esc(g.notifyXendit)}</code></div></div>
      <p class="small muted">🔒 Kunci disimpan di server dan tidak pernah dikirim kembali ke browser. Jangan bagikan kunci di chat/WhatsApp.</p>
      <div class="btns"><button class="btn" data-act="gw-save">💾 Simpan Pembayaran Otomatis</button></div>`;
    const sync = () => { const v = $('#gw-prov').value; $('#gw-mid').classList.toggle('hidden', v !== 'midtrans'); $('#gw-xen').classList.toggle('hidden', v !== 'xendit'); };
    $('#gw-prov').onchange = sync; sync();
  }

  try { const rq = (new URLSearchParams(location.search).get('ref') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (rq) localStorage.setItem('ref-code', rq); } catch (e) { /* */ }
  function viewBilling() {
    setTitle('💳 Langganan', 'Status langganan pribadi Anda dan pembayaran');
    renderCtx(false);
    const out = {
      html: '<div id="billing" class="muted">Memuat…</div>',
      async mount(v) {
        let d;
        try { d = await S.api('billing'); } catch (e) { $('#billing', v).innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
        S.subscription = d.subscription; renderUserBox();
        const sb = d.subscription;
        const locked = !sb.active;
        const waLink = d.whatsapp ? `https://wa.me/${d.whatsapp.replace(/^0/, '62')}` : '';
        $('#billing', v).innerHTML = `
          ${locked ? `<div class="note warn" style="margin-bottom:16px"><b>${sb.status === 'suspended' ? 'Langganan akun ini dihentikan oleh pemilik. Data Anda tetap aman.' : 'Masa ' + (sb.plan === 'trial' ? 'coba gratis' : 'langganan') + ' sudah berakhir.'}</b> Data Anda tetap aman, tetapi aplikasi terkunci sampai langganan diperpanjang. ${sb.status === 'suspended' ? 'Hubungi pengelola.' : 'Pilih paket di bawah, bayar lewat ' + (d.payMethod === 'bank' || !d.qris ? 'transfer' : 'QRIS') + ', lalu kirim bukti pembayarannya.'}</div>` : ''}
          <div class="grid g3">
            <div class="card stat stat-txt tilt"><div class="blob"><span>${sb.kind === 'guru' ? '👩‍🏫' : '🏫'}</span></div><div class="z1"><div class="lbl">${sb.kind === 'guru' ? 'Akun guru' : 'Sekolah'}</div><div class="num" title="${esc(sb.name)}">${esc(sb.name)}</div>${sb.kind === 'guru' && sb.school ? `<div class="sub">🏫 ${esc(sb.school)}</div>` : ''}</div></div>
            <div class="card stat stat-txt tilt"><div class="blob"><span>${sb.active ? '✅' : '⛔'}</span></div><div class="z1"><div class="lbl">Status</div><div class="num">${sb.status === 'unlimited' ? 'Aktif' : subLabel(sb)}</div>${sb.status === 'unlimited' ? '<div class="sub">tanpa masa berlaku</div>' : ''}</div></div>
            <div class="card stat stat-txt tilt"><div class="blob"><span>📅</span></div><div class="z1"><div class="lbl">Aktif sampai</div><div class="num">${sb.status === 'unlimited' ? '∞ Selamanya' : tgl(sb.paidUntil)}</div>${sb.status !== 'unlimited' && sb.daysLeft !== null && sb.daysLeft !== undefined ? `<div class="sub">sisa ${sb.daysLeft} hari</div>` : ''}</div></div>
          </div>
          ${sb.status === 'unlimited' ? '<div class="card"><p style="margin:0">Sekolah ini tidak memiliki batas waktu langganan.</p></div>' : `
          ${sb.group && sb.group.via ? `<div class="note ok" style="margin-top:18px">🏫 Langganan Anda ditanggung <b>Paket Sekolah ${esc(sb.group.name)}</b>. Anda tidak perlu membayar sendiri selama paket sekolah aktif.</div><div id="grup-card" class="grup-wrap"></div>
          <details class="ind-plans"><summary>Lihat paket perorangan</summary>` : ''}
          <h2 style="margin:24px 0 12px">Pilih Paket${d.plans.some(x => x.seats > 0) ? ' Perorangan' : ''}</h2>
          <div class="grid g3">${d.plans.filter(x => !(x.seats > 0)).map((p, i) => `<div class="card tilt plan-card ${i === 1 ? 'featured' : ''}"><div class="z1">
            ${i === 1 ? '<span class="pill ok" style="position:absolute;top:14px;right:14px">Populer</span>' : ''}
            <h3>${esc(p.name)}</h3>${d.refDiscount ? `<div class="small"><s class="muted">${rupiah(p.price)}</s> <span class="pill ok">-${d.refDiscount}% referal</span></div><div class="price">${rupiah(p.price - Math.round(p.price * d.refDiscount / 100))}</div>` : `<div class="price">${rupiah(p.price)}</div>`}<div class="small muted">untuk ${p.months} bulan${p.months > 1 ? ` · ±${rupiah(p.price / p.months)}/bulan` : ''}</div>
            <p class="small" style="min-height:2.6em">${esc(p.desc || '')}</p>
            ${d.isAdmin ? `<button class="btn ${i === 1 ? '' : 'soft'}" style="width:100%" data-act="pay" data-id="${esc(p.id)}">${d.gateway !== 'off' ? '⚡ Bayar & Aktif Otomatis' : 'Pilih Paket Ini'}</button>` : '<div class="small muted">Hanya admin sekolah yang dapat membayar.</div>'}
          </div></div>`).join('')}</div>
          ${sb.group && sb.group.via ? '</details>' : '<div id="grup-card" class="grup-wrap"></div>'}
          ${d.gateway !== 'off' ? '<p class="small muted" style="margin:10px 2px 0">⚡ Bayar dengan QRIS, Virtual Account (BCA, BRI, BNI, Mandiri, dll.), e-wallet, atau kartu — langganan <b>langsung aktif</b> tanpa perlu kirim bukti.</p>' : ''}`}
          <div class="card ref-card" id="ref-card" style="margin-top:18px"><p class="muted small" style="margin:0">Memuat program ajak teman…</p></div>
          <div class="card" style="margin-top:18px"><div class="card-head"><h3>Riwayat Pembayaran</h3>${waLink ? `<a class="btn ok sm" target="_blank" href="${waLink}">💬 Hubungi Admin</a>` : ''}</div>
            ${d.payments.length ? `<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Paket</th><th class="num">Jumlah</th><th>Status</th><th>Catatan</th></tr></thead><tbody>
            ${d.payments.map(x => `<tr><td>${tgl(x.created_at)}</td><td>${esc(x.plan_name)} (${x.months} bln)</td><td class="num">${rupiah(x.amount)}</td><td><span class="pill ${PAY_STATUS[x.status][0]}">${PAY_STATUS[x.status][1]}</span></td><td class="small">${esc(x.admin_note || x.note || '')}</td></tr>`).join('')}
            </tbody></table></div>` : '<p class="muted small" style="margin:0">Belum ada pembayaran.</p>'}</div>`;
        bindTilt(v);
        out.data = d;
        drawRef(); drawGrup(d);
        const bm = location.hash.match(/bayar=(\d+)/); if (bm) { history.replaceState(null, '', '#/langganan'); payWatch(+bm[1]); }
      },
      actions: {
        pay: el => {
          const d = out.data; const p = d.plans.find(x => x.id === el.dataset.id);
          if (d.gateway !== 'off') {
            const disc = Math.round(p.price * (d.refDiscount || 0) / 100);
            const m = modal(`<h2>Bayar Paket ${esc(p.name)}</h2>
              <div class="pay-box"><div class="small muted">Total</div><div class="score-big" style="font-size:2.4rem">${rupiah(p.price - disc)}</div>${disc ? `<div class="small muted"><s>${rupiah(p.price)}</s> · potongan referal ${d.refDiscount}%</div>` : ''}<div class="small muted">${p.seats > 0 ? `🏫 Paket sekolah untuk ${p.seats} guru · ${p.months} bulan` : `Masa aktif +${p.months} bulan`}</div></div>
              <button class="pay-opt main" id="po-auto"><span class="pay-ic">⚡</span><span><b>Bayar otomatis</b><small>QRIS, Virtual Account bank, e-wallet (GoPay, OVO, DANA, ShopeePay), kartu. <b>Langsung aktif</b>, tanpa kirim bukti.</small></span><span class="chev">›</span></button>
              <button class="pay-opt" id="po-man"><span class="pay-ic">🧾</span><span><b>Bayar manual</b><small>QRIS statis / transfer bank, lalu unggah bukti. Aktif setelah diperiksa admin.</small></span><span class="chev">›</span></button>
              ${refInputHTML(d)}
              <div class="foot"><button class="btn ghost" data-close>Batal</button></div>`, { noFocus: true });
            bindRefInput(m, () => { closeModal(); out.actions.pay(el); });
            $('#po-man', m).onclick = () => { closeModal(); manualPay(d, p); };
            $('#po-auto', m).onclick = async () => {
              const b = $('#po-auto', m); b.disabled = true; b.querySelector('b').textContent = 'Menyiapkan tagihan…';
              try { const r = await S.api('billing/checkout', { body: { planId: p.id } }); localStorage.setItem('pay-wait', String(r.id)); location.href = r.url; }
              catch (e) { b.disabled = false; b.querySelector('b').textContent = 'Bayar otomatis'; toast(e.message, 'bad'); }
            };
            return;
          }
          manualPay(d, p);
        }
      }
    };
    /* ---- kode referal di jendela bayar ---- */
    const refInputHTML = d => d.refDiscount || (d.payments || []).some(x => x.status === 'approved') ? '' : `<details class="ref-in"><summary>🎟 Punya kode referal dari teman?</summary><div class="btns" style="margin-top:8px"><input id="ri-code" maxlength="10" placeholder="KODE" style="max-width:160px;text-transform:uppercase"><button class="btn soft sm" id="ri-go">Pakai kode</button></div></details>`;
    const bindRefInput = (m, after) => { const b = $('#ri-go', m); if (!b) return; b.onclick = async () => { try { const r = await S.api('billing/ref', { body: { code: $('#ri-code', m).value.trim() } }); out.data.refDiscount = r.discount; toast(r.discount ? `Kode diterima! Potongan ${r.discount}% untuk pembayaran ini.` : 'Kode diterima.'); after(); } catch (e) { toast(e.message, 'bad'); } }; };
    /* ---- menunggu hasil pembayaran otomatis ---- */
    const payWatch = async id => {
      const m = modal(`<div style="text-align:center"><div class="pw-ic" id="pw-ic">⏳</div><h2 id="pw-t">Memeriksa pembayaran…</h2><p class="muted" id="pw-s">Mohon tunggu sebentar.</p><div class="foot" style="justify-content:center"><button class="btn ghost" data-close>Tutup</button><a class="btn hidden" id="pw-again" target="_self">Lanjutkan pembayaran</a></div></div>`, { noFocus: true });
      let n = 0;
      const tick = async () => {
        if (!document.body.contains(m)) return;
        let r; try { r = await S.api('billing/cek/' + id); } catch (e) { $('#pw-s', m).textContent = e.message; return; }
        if (r.status === 'approved') {
          localStorage.removeItem('pay-wait'); S.subscription = r.subscription; renderUserBox();
          $('#pw-ic', m).textContent = '🎉'; $('#pw-t', m).textContent = 'Pembayaran berhasil!'; $('#pw-s', m).innerHTML = `Paket <b>${esc(r.plan)}</b> aktif sampai <b>${tgl(r.subscription.paidUntil)}</b>. Terima kasih 🙏`;
          setTimeout(() => { if (document.body.contains(m)) { closeModal(); route(); } }, 3500); return;
        }
        if (r.status === 'rejected') { localStorage.removeItem('pay-wait'); $('#pw-ic', m).textContent = '⚠️'; $('#pw-t', m).textContent = 'Pembayaran tidak selesai'; $('#pw-s', m).textContent = 'Tagihan kedaluwarsa atau dibatalkan. Silakan pilih paket lagi.'; return; }
        $('#pw-t', m).textContent = 'Menunggu pembayaran…'; $('#pw-s', m).textContent = 'Bila sudah membayar, status diperbarui otomatis dalam beberapa detik.';
        if (r.url) { const a = $('#pw-again', m); a.href = r.url; a.classList.remove('hidden'); }
        if (++n < 40) setTimeout(tick, 4000);
      };
      tick();
    };
    /* ---- Paket Sekolah (v5.38) ---- */
    const drawGrup = async d => {
      const box = $('#grup-card'); if (!box) return;
      const sp = d.plans.filter(x => x.seats > 0);
      let r; try { r = await S.api('grup'); } catch (e) { box.innerHTML = ''; return; }
      const g = r.group;
      const planCards = sp.length ? `<div class="grid g3 gp-plans">${sp.map(p => `<div class="card plan-card gp-plan"><div class="z1"><span class="pill pri" style="position:absolute;top:14px;right:14px">${p.seats} guru</span>
          <h3>${esc(p.name)}</h3><div class="price">${rupiah(p.price)}</div><div class="small muted">untuk ${p.months} bulan · ±${rupiah(p.price / p.seats / Math.max(1, p.months))}/guru/bulan</div>
          <p class="small" style="min-height:2.6em">${esc(p.desc || '')}</p>
          ${d.isAdmin && (!g || r.isOwner) ? `<button class="btn ${g ? 'soft' : ''}" style="width:100%" data-act="pay" data-id="${esc(p.id)}">${g ? '🔁 Perpanjang / ubah kuota' : '🏫 Beli Paket Sekolah'}</button>` : ''}</div></div>`).join('')}</div>` : '';
      if (!g) {
        box.innerHTML = `<h2 style="margin:28px 0 6px">🏫 Paket Sekolah</h2><p class="muted" style="margin:0 0 14px">Satu pembayaran untuk banyak guru. Koordinator (kepala sekolah/operator) membeli paket, lalu membagikan <b>kode gabung</b> ke rekan guru. Data tiap guru tetap terpisah & privat.</p>
          ${planCards}
          <div class="card gp-join"><div class="gp-join-ic">🔑</div><div style="flex:1;min-width:220px"><h3 style="margin:0 0 4px">Punya kode Paket Sekolah?</h3><p class="small muted" style="margin:0">Masukkan kode dari koordinator sekolah Anda — langganan Anda langsung ikut aktif.</p></div>
            <div class="btns"><input id="gp-code" maxlength="12" placeholder="SKXXXXXX" style="max-width:170px;text-transform:uppercase;font-weight:700;letter-spacing:.08em"><button class="btn" id="gp-join">Gabung</button></div></div>`;
        const b = $('#gp-join', box); if (b) b.onclick = async () => {
          const code = $('#gp-code', box).value.trim(); if (!code) return toast('Masukkan kode paket sekolah.', 'bad');
          b.disabled = true;
          try { const x = await S.api('grup/gabung', { body: { code } }); S.subscription = x.subscription; renderUserBox(); toast('Berhasil bergabung ke Paket Sekolah ' + x.group.name + ' 🎉'); route(); }
          catch (e) { b.disabled = false; toast(e.message, 'bad'); }
        };
        return;
      }
      const until = g.paidUntil ? tgl(g.paidUntil) : 'Tanpa batas';
      const head = `<div class="gp-hero ${g.active ? '' : 'off'}"><div class="gp-hero-ic">🏫</div><div style="flex:1;min-width:200px"><div class="small" style="opacity:.85">Paket Sekolah${r.isOwner ? ' · Anda koordinator' : ''}</div><h2 style="margin:2px 0 4px">${esc(g.name)}</h2>
          <div class="small" style="opacity:.9">${g.active ? `Aktif sampai <b>${until}</b>${g.daysLeft !== null ? ` · sisa ${g.daysLeft} hari` : ''}` : '⛔ Paket sudah berakhir — minta koordinator memperpanjang'}${r.isOwner ? '' : ` · Koordinator: ${esc(g.owner)}`}</div></div>
          <div class="gp-seat"><b>${g.used}</b><span>/ ${g.seats} guru</span><i style="--p:${Math.min(100, Math.round(g.used / Math.max(1, g.seats) * 100))}%"></i></div></div>`;
      if (!r.isOwner) {
        box.innerHTML = `<h2 style="margin:28px 0 12px">🏫 Paket Sekolah</h2>${head}<div class="btns" style="margin-top:10px"><button class="btn ghost sm" id="gp-leave">Keluar dari paket sekolah</button></div>`;
        $('#gp-leave', box).onclick = async () => { if (!await confirmBox('Keluar dari paket sekolah? Data Anda tetap aman, tetapi langganan kembali memakai masa aktif pribadi Anda.', 'Keluar')) return; try { await S.api('grup/keluar', { body: {} }); toast('Anda sudah keluar dari paket sekolah.'); route(); } catch (e) { toast(e.message, 'bad'); } };
        return;
      }
      const link = location.origin + location.pathname.replace(/app\.html.*$/, '') + 'app.html#/langganan';
      const msg = `Assalamu'alaikum Bapak/Ibu guru 🙏\nSekolah kita sudah berlangganan *${(S.platform || {}).brand || 'Asesmen Merdeka'}* (Paket Sekolah ${g.name}).\n\n1. Daftar/masuk akun guru: ${location.origin + location.pathname.replace(/app\.html.*$/, '')}\n2. Buka menu *Langganan* → *Punya kode Paket Sekolah?*\n3. Masukkan kode: *${g.code}*\n\nLangganan Bapak/Ibu langsung aktif. Terima kasih.`;
      const ago = t => { if (!t) return '<span class="muted">belum ada</span>'; const dd = Math.floor((Date.now() - new Date(t)) / 864e5); return dd <= 0 ? 'hari ini' : dd === 1 ? 'kemarin' : dd + ' hari lalu'; };
      const M = r.members || [];
      const tot = k => M.reduce((a, x) => a + (x[k] || 0), 0);
      box.innerHTML = `<h2 style="margin:28px 0 12px">🏫 Paket Sekolah</h2>${head}
        <div class="grid g2 gp-grid" style="margin-top:14px">
          <div class="card gp-codebox"><div class="small muted">Kode gabung untuk rekan guru</div><div class="gp-code" id="gp-c">${esc(g.code)}</div>
            <div class="btns"><button class="btn ok sm" id="gp-wa">💬 Bagikan via WhatsApp</button><button class="btn soft sm" id="gp-copy">📋 Salin kode</button><button class="btn ghost sm" id="gp-new" title="Kode lama tidak berlaku lagi">🔄 Ganti kode</button></div>
            <p class="small muted" style="margin:10px 0 0">Guru yang sudah bergabung tidak terpengaruh bila kode diganti. Sisa kuota: <b>${Math.max(0, g.seats - g.used)} guru</b>.</p></div>
          <div class="card"><div class="small muted" style="margin-bottom:8px">Ringkasan seluruh guru</div>
            <div class="gp-sum"><div><b>${M.length}</b><small>guru</small></div><div><b>${tot('classes')}</b><small>kelas</small></div><div><b>${tot('students')}</b><small>murid</small></div><div><b>${tot('assessments')}</b><small>asesmen</small></div><div><b>${tot('materi')}</b><small>materi</small></div><div><b>${tot('jurnal')}</b><small>jurnal</small></div></div>
            <div class="btns" style="margin-top:12px"><button class="btn ghost sm" id="gp-name">✏️ Ubah nama sekolah</button></div></div>
        </div>
        <div class="card" style="margin-top:14px"><div class="card-head"><h3>Guru dalam paket</h3><span class="small muted">Data tiap guru tetap privat — di sini hanya ringkasan</span></div>
          <div class="table-wrap"><table class="gp-table"><thead><tr><th>Guru</th><th>Mapel</th><th class="num">Kelas</th><th class="num">Murid</th><th class="num">Asesmen</th><th class="num">Bank soal</th><th class="num">Materi</th><th>Terakhir aktif</th><th></th></tr></thead><tbody>
          ${M.map(x => `<tr><td><b>${esc(x.name)}</b>${x.owner ? ' <span class="pill pri">Koordinator</span>' : ''}<div class="small muted">${esc(x.email || '')}</div></td><td class="small">${esc(x.mapel.join(', ') || '-')}</td>
            <td class="num">${x.classes}</td><td class="num">${x.students}</td><td class="num">${x.assessments}</td><td class="num">${x.questionSets}</td><td class="num">${x.materi}</td><td class="small">${ago(x.lastActive)}</td>
            <td>${x.owner ? '' : `<button class="btn ghost sm" data-gp-rm="${x.id}" data-n="${esc(x.name)}" title="Keluarkan dari paket">✕</button>`}</td></tr>`).join('')}
          </tbody></table></div></div>
        ${sp.length ? `<h3 style="margin:22px 0 10px">Perpanjang atau tambah kuota</h3>${planCards}` : ''}`;
      $('#gp-wa', box).onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
      $('#gp-copy', box).onclick = () => (navigator.clipboard ? navigator.clipboard.writeText(g.code) : Promise.reject()).then(() => toast('Kode disalin.'), () => prompt('Salin kode ini:', g.code));
      $('#gp-new', box).onclick = async () => { if (!await confirmBox('Buat kode gabung baru? Kode lama langsung tidak berlaku.', 'Ganti kode')) return; try { await S.api('grup/kode', { body: {} }); toast('Kode baru dibuat.'); drawGrup(d); } catch (e) { toast(e.message, 'bad'); } };
      $('#gp-name', box).onclick = () => {
        const m = modal(`<h2>Nama Sekolah</h2><label class="field"><span>Nama yang tampil untuk guru anggota</span><input id="gn" value="${esc(g.name)}"></label><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="gn-ok">Simpan</button></div>`);
        $('#gn-ok', m).onclick = async () => { try { await S.api('grup/nama', { body: { name: $('#gn', m).value } }); closeModal(); drawGrup(d); } catch (e) { toast(e.message, 'bad'); } };
      };
      $$('[data-gp-rm]', box).forEach(b => b.onclick = async () => { if (!await confirmBox(`Keluarkan ${esc(b.dataset.n)} dari paket sekolah? Data guru tersebut tetap aman, hanya langganannya tidak lagi ditanggung paket.`, 'Keluarkan')) return; try { await S.api('grup/keluarkan', { body: { tenantId: +b.dataset.gpRm } }); toast('Guru dikeluarkan dari paket.'); drawGrup(d); } catch (e) { toast(e.message, 'bad'); } });
    };
    /* ---- program ajak teman ---- */
    const drawRef = async () => {
      const box = $('#ref-card'); if (!box) return;
      let r; try { r = await S.api('billing/referal'); } catch (e) { box.remove(); return; }
      if (!r.code) { box.remove(); return; }
      const msg = `Halo! Saya pakai ${(S.platform || {}).brand || 'Asesmen Merdeka'} untuk asesmen, nilai rapor otomatis, ujian & kelas online. Coba gratis lewat tautan ini${r.trialBonus ? ` (bonus +${r.trialBonus} hari coba` + (r.discount ? ` & diskon ${r.discount}% bayar pertama)` : ')') : r.discount ? ` (diskon ${r.discount}% bayar pertama)` : ''}:\n${r.link}\nKode: ${r.code}`;
      box.innerHTML = `<div class="ref-wrap"><div class="ref-l"><h3 style="margin:0 0 4px">🤝 Ajak Teman, Dapat Gratis</h3>
          <p class="small muted" style="margin:0 0 12px">Bagikan kode Anda ke rekan guru.${r.discount ? ` Mereka dapat <b>diskon ${r.discount}%</b> pembayaran pertama` : ''}${r.trialBonus ? `${r.discount ? ' dan' : ' Mereka dapat'} <b>+${r.trialBonus} hari</b> masa coba` : ''}.${r.bonusDays ? ` Anda dapat <b>${r.bonusDays} hari gratis</b> setiap teman yang berlangganan.` : ''}</p>
          <div class="ref-code"><span>Kode Anda</span><b>${esc(r.code)}</b></div>
          <div class="btns" style="margin-top:10px"><button class="btn ok sm" id="rf-wa">💬 Bagikan WhatsApp</button><button class="btn soft sm" id="rf-copy">🔗 Salin tautan</button></div>
          ${r.referredBy ? `<p class="small muted" style="margin:10px 0 0">Anda bergabung lewat ajakan <b>${esc(r.referredBy)}</b>.</p>` : ''}</div>
        <div class="ref-stats"><div><b>${r.joined}</b><small>teman mendaftar</small></div><div><b>${r.paid}</b><small>sudah berlangganan</small></div><div><b>${r.daysEarned}</b><small>hari gratis didapat</small></div></div></div>
        ${r.list.length ? `<details style="margin-top:10px"><summary class="small">Lihat daftar teman</summary><div class="table-wrap"><table><tbody>${r.list.map(x => `<tr><td>${esc(x.name)}</td><td class="small">${tgl(x.at)}</td><td>${x.paid ? '<span class="pill ok">Berlangganan</span>' : '<span class="pill">Masa coba</span>'}</td></tr>`).join('')}</tbody></table></div></details>` : ''}`;
      $('#rf-wa', box).onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
      $('#rf-copy', box).onclick = () => (navigator.clipboard ? navigator.clipboard.writeText(r.link) : Promise.reject()).then(() => toast('Tautan ajakan disalin.'), () => prompt('Salin tautan ini:', r.link));
    };
    const manualPay = (d, p) => {
          const disc = Math.round(p.price * (d.refDiscount || 0) / 100), amount = p.price - disc + d.subscription.uniqueCode;
          let proof = '';
          const useQ = d.payMethod !== 'bank' && d.qris, useB = d.payMethod !== 'qris' || !d.qris;
          const m = modal(`<h2>Bayar Paket ${esc(p.name)}</h2>
            <div class="pay-box"><div class="small muted">Bayar tepat sebesar</div><div class="score-big" style="font-size:2.4rem">${rupiah(amount)}</div>
              <div class="small muted">${rupiah(p.price)}${disc ? ' − potongan referal ' + rupiah(disc) : ''} + kode unik ${d.subscription.uniqueCode} (agar pembayaran mudah dikenali)</div></div>
            ${useQ ? `<h3>Scan QRIS</h3><div class="qris-pay"><img src="${d.qris}" alt="QRIS"><ol class="small">
                <li>Buka aplikasi bank / e-wallet (DANA, OVO, GoPay, ShopeePay, m-banking) lalu pilih <b>Scan / Bayar QRIS</b>.</li>
                <li>Scan kode di samping. Bila membuka dari HP yang sama, tekan <b>Simpan QRIS</b> lalu pilih gambar dari galeri di aplikasi pembayaran.</li>
                <li>Masukkan nominal <b>tepat ${rupiah(amount)}</b>, lalu bayar.</li>
                <li>Screenshot bukti berhasil, lalu unggah di bawah.</li></ol></div>
              <div class="btns" style="margin:8px 0 14px"><a class="btn soft sm" href="${d.qris}" download="QRIS-pembayaran.png">⬇ Simpan QRIS</a><button class="btn ghost sm" data-copy="${amount}">📋 Salin nominal</button></div>` : ''}
            ${useB ? `<h3>${useQ ? 'Atau transfer ke rekening' : 'Ke rekening'}</h3><pre class="bank-info">${esc(d.bankInfo)}</pre>` : ''}
            ${refInputHTML(d)}
            <label class="field"><span>Foto / screenshot bukti pembayaran</span><input type="file" id="pf" accept="image/*"></label>
            <img id="pf-prev" class="hidden" style="max-height:200px;border-radius:12px;margin-bottom:10px">
            <label class="field"><span>Catatan (opsional)</span><input id="pn" placeholder="mis. transfer dari rekening a.n. …"></label>
            <p class="small muted">${p.seats > 0 ? `Setelah diverifikasi admin, Paket Sekolah untuk ${p.seats} guru aktif ${p.months} bulan dan Anda mendapat kode gabung untuk dibagikan ke rekan guru.` : `Setelah diverifikasi admin, masa aktif bertambah ${p.months} bulan secara otomatis.`}</p>
            <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn ok" id="p-ok">Kirim Bukti Pembayaran</button></div>`, { noFocus: true });
          bindRefInput(m, () => { closeModal(); manualPay(out.data, p); });
          const cp = $('[data-copy]', m); if (cp) cp.onclick = () => (navigator.clipboard ? navigator.clipboard.writeText(cp.dataset.copy) : Promise.reject()).then(() => toast('Nominal ' + cp.dataset.copy + ' disalin.')).catch(() => prompt('Nominal:', cp.dataset.copy));
          $('#pf', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; proof = await resizeImage(f, 1100); const im = $('#pf-prev', m); im.src = proof; im.classList.remove('hidden'); };
          $('#p-ok', m).onclick = async () => {
            if (!proof) return toast('Pilih foto bukti pembayaran terlebih dahulu.', 'bad');
            const b = $('#p-ok', m); b.disabled = true;
            try { await S.api('billing/pay', { body: { planId: p.id, proof, note: $('#pn', m).value.trim() } }); closeModal(); toast('Bukti pembayaran terkirim. Menunggu verifikasi admin.'); route(); }
            catch (e) { b.disabled = false; toast(e.message, 'bad'); }
          };
    };
    return out;
  }

  /* ================= Kuis Seru (permainan live) ================= */
  let gamePoll = null, hostAutoMusic = null;
  const gameAvailable = () => S.mode === 'server' && S.backend === 'php';
  const playLink = code => location.origin + location.pathname.replace(/[^/]*$/, '') + 'kuis.html?kode=' + code;
  const GAME_STATUS = { lobby: ['warn', 'Menunggu pemain'], running: ['ok', '● Berlangsung'], ended: ['', 'Selesai'] };

  function viewGames() {
    setTitle('🎮 Kuis Seru (Live)', 'Kuis interaktif bergaya permainan — murid bergabung dari HP dengan kode');
    renderCtx(false);
    if (!gameAvailable()) return { html: `<div class="card empty"><div class="big">🎮</div><h3>Kuis Seru membutuhkan versi server PHP</h3><p>Fitur ini berjalan saat aplikasi dipasang di hosting (versi PHP + MySQL) dan Anda login.</p></div>` };
    const out = {
      html: `<div class="card hero tilt"><div class="z1"><h2 style="margin:0 0 6px">Belajar seperti bermain 🎉</h2>
        <p style="margin:0 0 14px">Pilih paket soal, tampilkan kode di proyektor, lalu murid bergabung dari HP. Ada dua mode: <b>🎮 Permainan</b> (poin kecepatan, papan peringkat, podium) dan <b>📝 Ujian</b> (timer total, ragu-ragu, pengawasan keluar halaman, soal uraian).</p>
        <div class="btns"><button class="btn ghost lg" data-act="new">🎮 Buat Permainan</button><button class="btn ghost lg" data-act="new-exam">📝 Buat Ujian</button></div></div></div>
        <details class="card" style="margin-top:18px"><summary style="cursor:pointer;font-weight:800">🧩 17 jenis soal yang bisa dipakai — klik untuk membuat soal baru</summary>
          <p class="small muted">Buat soalnya di sini (atau unggah PDF di Bank Soal), simpan, lalu pilih paketnya saat <b>Buat Permainan</b> / <b>Buat Ujian</b>. Jenis bertanda 🎮 bisa dipakai di mode Permainan; semua jenis bisa dipakai di mode Ujian. <a class="go-link" href="#/panduan-soal">📘 Baca panduan setiap jenis soal</a></p>
          ${typeGallery('mk')}</details>
        <div id="games" class="muted" style="margin-top:18px">Memuat…</div>`,
      async mount(v) {
        let d; try { d = await S.api('games'); } catch (e) { $('#games', v).innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
        $('#games', v).innerHTML = d.games.length ? `<div class="grid auto">${d.games.map(g => `<div class="card tilt" style="margin:0"><div class="z1">
          <div class="card-head"><h3>${esc(g.title)}</h3><span class="pill ${GAME_STATUS[g.status][0]}">${GAME_STATUS[g.status][1]}</span></div>
          <p class="small muted" style="margin:0 0 8px"><span class="pill ${g.is_exam ? 'pri' : 'ok'}">${g.is_exam ? '📝 Ujian' : '🎮 Permainan'}</span> ${tgl(g.created_at)} · kode ${esc(g.code)} · ${g.players} ${g.is_exam ? 'peserta' : 'pemain'}${g.creator ? ' · 👤 ' + esc(g.creator) : ''}${!g.is_exam && g.answered ? ` · akurasi ${Math.round(g.correct / g.answered * 100)}%` : ''}${g.class_id && S.cls(g.class_id) ? ' · ' + esc(S.cls(g.class_id).name) : ''}</p>
          <div class="btns"><a class="btn sm" href="#/kuis/${g.id}">${g.status === 'ended' ? '📊 Hasil' : canGame(g) ? '▶ Buka Layar Kuis' : '👁 Lihat'}</a>${canGame(g) ? `<button class="btn ghost sm" data-act="del" data-id="${g.id}">🗑</button>` : ''}</div></div></div>`).join('')}</div>`
          : '<div class="card empty"><div class="big">🕹️</div>Belum ada kuis. Klik <b>Buat Kuis Seru</b> untuk memulai.</div>';
        bindTilt(v);
      },
      actions: {
        new: () => newGameModal(),
        'new-exam': () => newGameModal({ mode: 'exam' }),
        mk: el => startManual(el.dataset.t),
        del: async el => { if (!await confirmBox('Hapus kuis ini beserta hasilnya?', 'Hapus')) return; try { await S.api('games/' + el.dataset.id, { method: 'DELETE' }); route(); } catch (e) { toast(e.message, 'bad'); } }
      }
    };
    return out;
  }

  function newGameModal(preset) {
    const s = st(); ensureCtx(); preset = preset || {};
    if (!s.questionSets.length) { toast('Buat atau unggah paket soal dulu di Bank Soal.', 'bad'); location.hash = '#/bank-soal'; return; }
    const usable = q => q.questions.filter(x => QT.TYPES[x.type] && QT.TYPES[x.type].game && QT.hasKey(x)).length;
    const usableExam = q => q.questions.filter(x => QT.TYPES[x.type] && QT.hasKey(x)).length;
    let mode = preset.mode === 'exam' ? 'exam' : 'game';
    const m = modal(`<h2>Buat Kuis Seru</h2>
      <div class="mode-pick"><button type="button" class="mode-card" data-mode="game"><b>🎮 Permainan</b><small>Timer per soal, poin kecepatan, papan peringkat & podium juara</small></button>
        <button type="button" class="mode-card" data-mode="exam"><b>📝 Ujian</b><small>Timer total, bebas pindah soal, ragu-ragu, pengawasan, soal uraian</small></button></div>
      <label class="field"><span>Paket soal</span><select id="g-qs">${s.questionSets.map(q => `<option value="${q.id}" ${preset.qsetId === q.id ? 'selected' : ''} data-g="${usable(q)}" data-e="${usableExam(q)}">${esc(q.title)}</option>`).join('')}</select></label>
      <label class="field"><span>Judul kuis</span><input id="g-title" placeholder="(sama dengan judul paket soal)" value="${esc(preset.title || '')}"></label>
      <div class="row"><label class="field"><span>Peserta</span><select id="g-cls"><option value="">Bebas — murid mengetik nama panggilan</option>${s.classes.map(c => `<option value="${c.id}" ${(preset.classId || '') === c.id && !(preset.classIds && preset.classIds.length > 1) ? 'selected' : ''}>Kelas ${esc(c.name)} — pilih nama (nilai bisa disimpan)</option>`).join('')}${s.classes.length > 1 ? `<option value="__multi" ${preset.classIds && preset.classIds.length > 1 ? 'selected' : ''}>🏫 Beberapa kelas sekaligus…</option>` : ''}</select></label>
      <label class="field only-game" style="max-width:170px"><span>Waktu per soal</span><select id="g-time">${[10, 15, 20, 30, 45, 60, 90, 120].map(t => `<option value="${t}" ${(preset.time || 20) === t ? 'selected' : ''}>${t} detik</option>`).join('')}</select></label>
      <label class="field only-exam" style="max-width:170px"><span>Durasi ujian</span><select id="g-dur">${[[15, '15 menit'], [30, '30 menit'], [45, '45 menit'], [60, '60 menit'], [90, '90 menit'], [120, '120 menit'], [0, 'Tanpa batas']].map(([v, l]) => `<option value="${v}" ${(preset.duration == null ? 60 : preset.duration) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="field hidden" id="g-multi"><span>Kelas peserta (centang semua yang ikut)</span><div class="pz-nums">${s.classes.map(c => `<label class="pz-num"><input type="checkbox" value="${c.id}" ${(preset.classIds || []).indexOf(c.id) >= 0 ? 'checked' : ''}><span style="padding:0 12px">${esc(c.name)} <small>(${c.students.length})</small></span></label>`).join('')}</div></div>
      <label class="field"><span>Mapel (untuk menyimpan nilai)</span><select id="g-subj">${s.subjects.map(x => `<option value="${x.id}" ${(preset.subjectId || s.ui.subjectId) === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <div class="grid g2 small" style="gap:6px">
        <label style="display:flex;gap:8px"><input type="checkbox" id="g-sq" checked> Acak urutan soal per murid</label>
        <label style="display:flex;gap:8px"><input type="checkbox" id="g-so" checked> Acak urutan pilihan jawaban</label>
        <label class="only-game" style="display:flex;gap:8px"><input type="checkbox" id="g-sa" checked> Tampilkan jawaban benar setelah menjawab</label>
        <label class="only-game" style="display:flex;gap:8px"><input type="checkbox" id="g-sb" checked> Bonus poin untuk jawaban cepat</label>
        <label class="only-game" style="display:flex;gap:8px"><input type="checkbox" id="g-pu" ${preset.powerups === false ? '' : 'checked'}> 🎁 Power-up (Poin Ganda, 50:50, Perisai, +10 Detik) — didapat tiap 3 jawaban benar beruntun</label>
        <label class="only-game" style="display:flex;gap:8px"><input type="checkbox" id="g-red" ${preset.redemption === false ? '' : 'checked'}> 🔁 Soal penebusan — soal yang salah muncul lagi di akhir untuk merebut kembali poin</label>
        <label class="field only-game" style="margin:4px 0 0"><span>👥 Mode tim</span><select id="g-teams"><option value="0">Sendiri-sendiri (tanpa tim)</option>${[2, 3, 4, 5, 6].map(n => `<option value="${n}" ${+preset.teams === n ? 'selected' : ''}>${n} tim — murid dibagi otomatis, juara = rata-rata poin tim</option>`).join('')}</select></label>
        <label class="only-exam" style="display:flex;gap:8px"><input type="checkbox" id="g-sr" checked> Tampilkan nilai ke murid setelah selesai</label>
      </div>
      <label class="field only-exam" style="margin-top:10px"><span>🖥️ Tampilan ujian di perangkat murid</span><select id="g-style"><option value="">Standar Asesmen Merdeka</option><option value="anbk" ${preset.style === 'anbk' ? 'selected' : ''}>Simulasi ANBK — latihan dengan tampilan mirip ujian berbasis komputer nasional</option></select></label>
      <label class="field only-exam" style="margin-top:10px"><span>Pengawasan: jika murid keluar dari halaman ujian (pindah aplikasi/tab)…</span><select id="g-viol">
        <option value="0">Catat saja sebagai pelanggaran</option><option value="3" selected>Kumpulkan otomatis setelah 3 pelanggaran</option><option value="5">Kumpulkan otomatis setelah 5 pelanggaran</option><option value="1">Kumpulkan otomatis pada pelanggaran pertama</option></select></label>
      <div class="music-box">
        <label class="switch-row"><input type="checkbox" id="g-music-on" checked><span class="sw"></span><span><b>🎵 Musik latar di HP murid</b><small>Otomatis menyala saat murid masuk. Murid tetap bisa mengecilkan atau mematikan di HP-nya.</small></span></label>
        <div class="row" id="g-music-row" style="margin-top:8px"><label class="field" style="margin:0"><span>Pilih musik (ketuk untuk mendengar contoh)</span><select id="g-music"></select></label></div>
        <label class="switch-row" style="margin-top:10px"><input type="checkbox" id="g-music-host"><span class="sw"></span><span><b>🔊 Putar juga di layar guru</b><small>Musik keluar dari laptop/proyektor kelas saat layar kuis dibuka.</small></span></label>
      </div>
      <p class="small muted" id="g-note"></p>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="g-ok">Buat & Buka Layar Kuis</button></div>`);
    const mdef = md => { try { return Object.assign({ on: true, track: md === 'exam' ? 'fokus' : 'semangat', host: md !== 'exam' }, JSON.parse(localStorage.getItem('kuis-musik-def-' + md) || '{}')); } catch (e) { return { on: true, track: md === 'exam' ? 'fokus' : 'semangat', host: md !== 'exam' }; } };
    let lastMode = null;
    const fillMusic = () => {
      if (lastMode === mode) return; lastMode = mode;
      const T2 = window.Music ? Music.TRACKS : [], mine = mode === 'exam' ? 'ujian' : 'main', d = mdef(mode);
      const sel = $('#g-music', m);
      sel.innerHTML = `<optgroup label="${mode === 'exam' ? 'Cocok untuk ujian' : 'Untuk permainan'}">${T2.filter(t => t.kind === mine).map(t => `<option value="${t.id}">${t.emoji} ${t.name} — ${t.desc}</option>`).join('')}</optgroup><optgroup label="Lainnya">${T2.filter(t => t.kind !== mine).map(t => `<option value="${t.id}">${t.emoji} ${t.name} — ${t.desc}</option>`).join('')}</optgroup>`;
      const on = preset.music !== undefined && preset.mode === mode ? !!preset.music : d.on;
      sel.value = (preset.mode === mode && preset.music) || d.track;
      $('#g-music-on', m).checked = on; $('#g-music-host', m).checked = d.host;
      paintMusic();
    };
    const paintMusic = () => { const on = $('#g-music-on', m).checked; $('#g-music', m).disabled = !on; $('#g-music-row', m).style.opacity = on ? 1 : .45; };
    let clsTouched = !!(preset.classId || (preset.classIds && preset.classIds.length));
    const paint = () => {
      fillMusic();
      $$('.mode-card', m).forEach(c => c.classList.toggle('on', c.dataset.mode === mode));
      $$('.only-game', m).forEach(x => x.classList.toggle('hidden', mode !== 'game'));
      $$('.only-exam', m).forEach(x => x.classList.toggle('hidden', mode !== 'exam'));
      const o = $('#g-qs', m).selectedOptions[0];
      $('#g-note', m).innerHTML = mode === 'exam'
        ? `${o ? o.dataset.e : 0} soal dipakai — semua 17 jenis soal bisa dipakai (uraian, menggambar & rekam suara dikoreksi guru). Pilih <b>kelas</b> agar murid masuk dengan nama & NIS dan nilainya bisa disimpan.`
        : `${o ? o.dataset.g : 0} soal dipakai. Uraian, menggambar, rekam suara, dan soal yang kuncinya belum lengkap tidak dipakai di mode permainan (pakai mode Ujian).`;
      $('#g-ok', m).textContent = mode === 'exam' ? 'Buat & Buka Layar Pengawas' : 'Buat & Buka Layar Kuis';
      if (mode === 'exam' && !clsTouched && !$('#g-cls', m).value && s.classes[0]) $('#g-cls', m).value = s.classes[0].id;
      $('#g-multi', m).classList.toggle('hidden', $('#g-cls', m).value !== '__multi');
    };
    $$('.mode-card', m).forEach(c => c.onclick = () => { mode = c.dataset.mode; paint(); });
    $('#g-music-on', m).onchange = () => { paintMusic(); if (!$('#g-music-on', m).checked && window.Music) Music.stop(); };
    $('#g-music', m).onchange = e => { if (window.Music) { Music.unlock(); Music.setVolume(0.45); if (e.target.value) { Music.play(e.target.value); clearTimeout(window.__mp); window.__mp = setTimeout(() => Music.stop(), 6000); } else Music.stop(); } };
    $('#g-qs', m).onchange = paint;
    $('#g-cls', m).onchange = () => { clsTouched = true; paint(); };
    paint();
    $('#g-ok', m).onclick = async () => {
      if ($('#g-cls', m).value === '__multi' && $$('#g-multi input:checked', m).length < 1) return toast('Centang kelas yang ikut.', 'bad');
      const b = $('#g-ok', m); b.disabled = true;
      try {
        if (window.Music) Music.stop();
        const musicOn = $('#g-music-on', m).checked, track = $('#g-music', m).value, hostOn = $('#g-music-host', m).checked;
        localStorage.setItem('kuis-musik-def-' + mode, JSON.stringify({ on: musicOn, track, host: hostOn }));
        hostAutoMusic = hostOn ? track : null;
        const r = await S.api('games', { body: { mode, music: musicOn ? track : '', qsetId: $('#g-qs', m).value, title: $('#g-title', m).value.trim(), classId: $('#g-cls', m).value === '__multi' ? null : ($('#g-cls', m).value || null), classIds: $('#g-cls', m).value === '__multi' ? $$('#g-multi input:checked', m).map(x => x.value) : undefined, subjectId: $('#g-subj', m).value || null, time: +$('#g-time', m).value,
          duration: +$('#g-dur', m).value, showResult: $('#g-sr', m).checked, maxViolations: +$('#g-viol', m).value, style: $('#g-style', m).value,
          shuffleQ: $('#g-sq', m).checked, shuffleOpt: $('#g-so', m).checked, showAnswer: $('#g-sa', m).checked, speedBonus: $('#g-sb', m).checked,
          powerups: $('#g-pu', m).checked, redemption: $('#g-red', m).checked, teams: +$('#g-teams', m).value } });
        closeModal();
        if (r.skipped) toast(r.skipped + ' soal dilewati (' + (mode === 'exam' ? 'belum ada kunci' : 'uraian / belum ada kunci') + ').', 'bad');
        location.hash = '#/kuis/' + r.id;
      } catch (e) { b.disabled = false; toast(e.message, 'bad'); }
    };
  }

  function viewGameHost(id) {
    renderCtx(false);
    setTitle('🎮 Kuis Seru', 'Layar guru — tampilkan di proyektor');
    if (!gameAvailable()) { location.hash = '#/kuis'; return { html: '' }; }
    const out = {
      html: '<div id="host" class="muted">Memuat…</div>',
      data: null,
      async load() {
        if ($('#modal-root').innerHTML) return;
        let d; try { d = await S.api('games/' + id); } catch (e) { $('#host').innerHTML = `<div class="card">${esc(e.message)}</div>`; clearInterval(gamePoll); gamePoll = null; return; }
        out.data = d; renderHost(d);
      },
      mount() {
        out.load();
        if (hostAutoMusic && window.Music) { Music.unlock(); Music.setVolume(+(localStorage.getItem('host-vol') || 0.5)); Music.play(hostAutoMusic); hostAutoMusic = null; }
        clearInterval(gamePoll);
        gamePoll = setInterval(() => { if (!/^#\/kuis\/\d+/.test(location.hash)) { clearInterval(gamePoll); gamePoll = null; return; } if (out.data && out.data.game.status === 'ended') return; out.load(); }, 2000);
      },
      actions: {
        start: async () => { try { await S.api('games/' + id + '/start', { method: 'POST' }); out.load(); } catch (e) { toast(e.message, 'bad'); } },
        end: async () => { const ex = out.data.game.settings.mode === 'exam'; if (!await confirmBox(ex ? 'Akhiri ujian sekarang? Lembar jawaban murid yang belum menekan Selesai akan <b>dikumpulkan otomatis</b>.' : 'Akhiri kuis sekarang? Murid yang belum selesai tidak bisa lanjut menjawab.', ex ? 'Akhiri Ujian' : 'Akhiri Kuis')) return; try { await S.api('games/' + id + '/end', { method: 'POST' }); out.load(); } catch (e) { toast(e.message, 'bad'); } },
        kick: async el => { if (!await confirmBox(`Keluarkan <b>${esc(el.dataset.n)}</b> dari kuis?`, 'Keluarkan')) return; await S.api('games/' + id + '/kick', { body: { playerId: +el.dataset.id } }); out.load(); },
        copy: () => { const t = playLink(out.data.game.code); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Tautan disalin.'), () => prompt('Salin tautan ini:', t)); },
        wa: () => { const g = out.data.game; window.open('https://wa.me/?text=' + encodeURIComponent(`Ayo ikut Kuis Seru "${g.title}"!\nKode: ${g.code}\nGabung di: ${playLink(g.code)}`), '_blank'); },
        fs: () => { document.body.classList.toggle('fs-mode'); if (document.body.classList.contains('fs-mode') && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); },
        save: () => saveGameScores(out.data),
        xls: () => exportTable($('#res-table'), 'Kuis_' + out.data.game.title.replace(/[^\w\s-]/g, '')),
        music: () => hostMusic(),
        again: () => { const g = out.data.game; newGameModal({ powerups: g.settings.powerups, redemption: g.settings.redemption, teams: g.settings.teams, music: g.settings.music, mode: g.settings.mode, qsetId: g.settings.qsetId, title: g.title, classId: g.classId, classIds: gameClassIds(g), subjectId: g.subjectId, time: g.settings.time, duration: g.settings.duration }); },
        reset: async el => { if (!await confirmBox(`Ulang ujian untuk <b>${esc(el.dataset.n)}</b>? Jawaban, nilai, dan catatan pelanggarannya dihapus sehingga ia bisa mengerjakan dari awal.`, 'Ulang Ujian')) return; try { await S.api('games/' + id + '/reset', { body: { playerId: +el.dataset.id } }); out.load(); } catch (e) { toast(e.message, 'bad'); } },
        review: el => examReviewModal(out, +el.dataset.id),
        fix: el => {
          const p = out.data.players.find(x => x.id === +el.dataset.id); if (!p) return;
          fixModal({
            name: p.nickname, finished: p.finished, violations: p.violations, timed: !!out.data.game.settings.duration,
            info: `${p.finished ? 'Sudah mengumpulkan' + (p.exam_score !== null ? ' (nilai ' + fmt(p.exam_score, 1) + ')' : '') : p.started_ms ? 'Sedang mengerjakan' : 'Belum mulai'}${p.violations ? ' · ' + p.violations + ' pelanggaran' : ''} · ${p.answeredCount || 0} soal dijawab`,
            onContinue: async (add, clearV) => { await S.api('games/' + id + '/reopen', { body: { playerId: p.id, addMinutes: add, clearViolations: clearV } }); },
            onRestart: async () => { await S.api('games/' + id + '/reset', { body: { playerId: p.id } }); },
            onKick: async () => { await S.api('games/' + id + '/kick', { body: { playerId: p.id } }); },
            done: () => out.load()
          });
        }
      }
    };
    return out;
  }

  function renderHost(d) {
    renderHost0(d);
    const box = $('#host'); if (!box || canGame(d.game)) return;
    $$('[data-act=start],[data-act=end],[data-act=kick],[data-act=reset]', box).forEach(b => b.remove());
    box.insertAdjacentHTML('afterbegin', `<div class="note warn" style="margin-bottom:12px">👁 <b>Hanya lihat.</b> Kuis ini dibuat oleh <b>${esc(d.game.creatorName || 'guru lain')}</b>. Hanya pembuatnya atau admin sekolah yang bisa memulai, mengakhiri, atau mengoreksi.</div>`);
  }
  const TEAMS = [{ n: 'Tim Merah', e: '🔴', c: '#ff5a5f' }, { n: 'Tim Biru', e: '🔵', c: '#3d8bff' }, { n: 'Tim Hijau', e: '🟢', c: '#22c55e' }, { n: 'Tim Kuning', e: '🟡', c: '#f5b800' }, { n: 'Tim Ungu', e: '🟣', c: '#a855f7' }, { n: 'Tim Oranye', e: '🟠', c: '#ff8a1f' }];
  /** Klasemen tim: rata-rata poin anggota. */
  function teamStand(g, ps) {
    const n = +(g.settings && g.settings.teams) || 0; if (!n) return [];
    const t = Array.from({ length: n }, (_, k) => ({ team: k, members: [], score: 0, correct: 0 }));
    ps.forEach(p => { if (p.team !== null && p.team !== undefined && t[p.team]) { t[p.team].members.push(p); t[p.team].score += p.score; t[p.team].correct += p.correct; } });
    t.forEach(x => { x.avg = x.members.length ? Math.round(x.score / x.members.length) : 0; });
    return t.sort((a, b) => b.avg - a.avg || b.correct - a.correct);
  }
  const teamBoardHTML = (g, ps, fin) => {
    const ts = teamStand(g, ps); if (!ts.length) return '';
    const max = Math.max(1, ...ts.map(x => x.avg));
    return `<div class="card team-board"><div class="card-head"><h3>${fin ? '🏆 Juara Tim' : '👥 Klasemen Tim'}</h3><span class="small muted">rata-rata poin anggota</span></div>
      ${ts.map((x, i) => { const T = TEAMS[x.team]; return `<div class="tb-row" style="--tc:${T.c}"><span class="tb-rk">${fin && i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="tb-nm">${T.e} ${T.n}<small>${x.members.length} anggota: ${x.members.map(p => esc(p.nickname)).join(', ') || '–'}</small></span><div class="tb-bar"><i style="width:${Math.round(x.avg / max * 100)}%"></i></div><b class="tb-sc">${x.avg.toLocaleString('id-ID')}</b></div>`; }).join('')}</div>`;
  };
  const teamDot = p => p.team !== null && p.team !== undefined && TEAMS[p.team] ? `<span title="${TEAMS[p.team].n}">${TEAMS[p.team].e}</span> ` : '';
  const gameClassIds = g => (g.settings && g.settings.classIds && g.settings.classIds.length ? g.settings.classIds : g.classId ? [g.classId] : []);
  const gameClassNames = g => gameClassIds(g).map(id => S.cls(id)).filter(Boolean).map(c => c.name).join(', ');
  function renderHost0(d) {
    const g = d.game, ps = d.players, total = d.questions.length, box = $('#host');
    if (!box) return;
    if (g.settings.mode === 'exam') return renderExamHost(d, box);
    setTitle('🎮 ' + esc(g.title), `${total} soal · ${g.settings.time} detik/soal${gameClassNames(g) ? ' · Kelas ' + esc(gameClassNames(g)) : ' · nama bebas'}`);
    const link = playLink(g.code);
    const top = `<div class="btns no-print" style="margin-bottom:12px"><a class="btn ghost sm" href="#/kuis">← Semua Kuis</a><button class="btn ghost sm" data-act="fs">⛶ Layar Penuh</button><button class="btn ghost sm" data-act="music">${window.Music && Music.current() ? '🎵 Musik: ' + esc((Music.TRACKS.find(x => x.id === Music.current()) || {}).name || '') : '🎵 Musik'}</button><span class="pill ${GAME_STATUS[g.status][0]}">${GAME_STATUS[g.status][1]}</span></div>`;
    const finished = ps.filter(p => p.finished).length;
    const acc = p => p.answered ? Math.round(p.correct / p.answered * 100) : 0;
    if (g.status === 'lobby') {
      box.innerHTML = top + `<div class="card host-join">
        <div><div class="small muted">Buka di HP: <b>${esc(location.host + location.pathname.replace(/[^/]*$/, ''))}gabung</b> lalu tulis nama & kode</div>
          <div class="host-code">${esc(g.code)}</div>
          <div class="btns" style="margin-top:12px"><button class="btn soft sm" data-act="copy">🔗 Salin Link</button><button class="btn ok sm" data-act="wa">💬 Bagikan ke WhatsApp</button></div></div>
        <div style="text-align:center"><div style="font-size:3.4rem;font-weight:900">${ps.length}</div><div class="muted">pemain bergabung</div>
          <button class="btn lg" data-act="start" ${ps.length ? '' : 'disabled'} style="margin-top:14px">▶ Mulai Kuis</button></div></div>
        <div class="card"><h3>Pemain di ruang tunggu</h3><div class="host-players">${ps.map(p => `<span class="kz-chip" title="Klik untuk mengeluarkan" style="cursor:pointer" data-act="kick" data-id="${p.id}" data-n="${esc(p.nickname)}">${teamDot(p)}${esc(p.avatar || '🙂')} ${esc(p.nickname)}</span>`).join('') || '<span class="muted">Menunggu murid bergabung…</span>'}</div>
          ${[g.settings.teams ? `👥 ${g.settings.teams} tim` : '', g.settings.powerups ? '🎁 Power-up aktif' : '', g.settings.redemption ? '🔁 Soal penebusan aktif' : ''].filter(Boolean).map(x => `<span class="pill">${x}</span>`).join(' ')}</div>`;
      return;
    }
    if (g.status === 'running') {
      const avg = ps.length ? Math.round(ps.reduce((a, p) => a + acc(p), 0) / ps.length) : 0;
      box.innerHTML = top + `<div class="grid g4">
          <div class="card stat"><div class="blob"><span>🔑</span></div><div class="num">${esc(g.code)}</div><div class="lbl">Kode (masih bisa bergabung)</div></div>
          <div class="card stat"><div class="blob"><span>👥</span></div><div class="num">${ps.length}</div><div class="lbl">Pemain</div></div>
          <div class="card stat"><div class="blob"><span>🏁</span></div><div class="num">${finished}/${ps.length}</div><div class="lbl">Sudah selesai</div></div>
          <div class="card stat"><div class="blob"><span>🎯</span></div><div class="num">${avg}%</div><div class="lbl">Rata-rata akurasi</div></div></div>
        ${teamBoardHTML(g, ps) ? `<div style="margin-top:18px">${teamBoardHTML(g, ps)}</div>` : ''}
        <div class="card host-board" style="margin-top:18px"><div class="card-head"><h3>🏆 Papan Peringkat</h3>${finished === ps.length && ps.length ? '<span class="pill ok">Semua sudah selesai</span>' : ''}<button class="btn danger" data-act="end">■ Akhiri Kuis & Umumkan Juara</button></div>
          ${ps.map((p, i) => { const ans = Object.values(p.answers || {}); return `<div class="row-b"><span class="rk">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="kz-av sm">${esc(p.avatar || '🙂')}</span><span class="nm">${teamDot(p)}${esc(p.nickname)}${p.streak > 1 ? ` <span class="kz-streak">🔥${p.streak}</span>` : ''}${p.redeemed ? ` <span class="pill" title="Soal berhasil ditebus">🔁${p.redeemed}</span>` : ''}</span>
            <div class="prog">${Array.from({ length: total }, (_, k) => `<i class="${ans[k] ? (ans[k].ok ? 'ok' : 'no') : ''}"></i>`).join('')}</div><span class="sc">${p.score.toLocaleString('id-ID')}</span><span class="acc">${acc(p)}%</span></div>`; }).join('') || '<p class="muted">Belum ada pemain.</p>'}</div>`;
      return;
    }
    // Selesai: podium & laporan
    const podium = [1, 0, 2].filter(k => ps[k]).map(k => `<div class="kz-pod p${k + 1}"><div class="kz-av lg">${esc(ps[k].avatar || '🙂')}</div><div class="kz-pod-name">${esc(ps[k].nickname)}</div><div class="kz-pod-box"><b>${k + 1}</b><small>${ps[k].score.toLocaleString('id-ID')}</small></div></div>`).join('');
    const linked = ps.filter(p => p.student_id).length;
    box.innerHTML = top + `<div class="card" style="text-align:center"><h2>🏆 Juara Kuis</h2><div class="kz-podium">${podium || '<p class="muted">Tidak ada pemain.</p>'}</div></div>
      ${teamBoardHTML(g, ps, true)}
      <div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr);align-items:start" id="res-grid">
        <div class="card"><div class="card-head"><h3>Hasil Pemain</h3><div class="btns">${g.classId ? `<button class="btn ok sm" data-act="save" ${linked ? '' : 'disabled'}>💾 Simpan sebagai Nilai</button>` : ''}<button class="btn soft sm" data-act="xls">⬇ Excel</button><button class="btn ghost sm" data-act="again">↻ Main Lagi</button></div></div>
          <div class="table-wrap"><table id="res-table"><thead><tr><th class="num">Rank</th><th>Nama</th><th class="num">Poin</th><th class="num">Benar</th><th class="num">Nilai (0–100)</th><th class="num">Beruntun</th></tr></thead><tbody>
          ${ps.map((p, i) => `<tr><td class="num">${i + 1}</td><td>${teamDot(p)}${esc(p.avatar || '')} ${esc(p.nickname)}</td><td class="num"><b>${p.score.toLocaleString('id-ID')}</b></td><td class="num">${p.correct}/${total}</td><td class="num">${Math.round(p.correct / total * 100)}</td><td class="num">🔥${p.best_streak}</td></tr>`).join('')}
          </tbody></table></div>
          ${g.classId ? '<p class="small muted">Nilai = jumlah benar ÷ jumlah soal × 100 (poin permainan tidak dipakai sebagai nilai).</p>' : '<p class="small muted">Kuis ini memakai nama bebas, jadi hasilnya tidak bisa disimpan ke daftar nilai. Pilih kelas saat membuat kuis agar bisa disimpan.</p>'}</div>
        <div class="card"><h3>Ketercapaian per Soal</h3>${d.questions.map(q => { const pc = q.n ? Math.round(q.ok / q.n * 100) : 0; return `<div class="q-acc" title="${esc(q.text)}"><b>No.${q.no}</b><div><div class="small ellipsis">${esc(q.text)}</div><div class="bar"><i style="width:${pc}%"></i></div></div><span class="pill ${pc >= 70 ? 'ok' : pc >= 40 ? 'warn' : 'bad'}">${pc}%</span></div>`; }).join('')}
          <p class="small muted">Soal dengan persentase rendah perlu dibahas ulang.</p></div></div>`;
    if (window.innerWidth < 1000) $('#res-grid').style.gridTemplateColumns = '1fr';
  }

  /* ---- Layar pengawas Mode Ujian ---- */
  const mmss = ms => { if (ms === null || ms === undefined) return '–'; const s2 = Math.ceil(ms / 1000); return String(Math.floor(s2 / 60)).padStart(2, '0') + ':' + String(s2 % 60).padStart(2, '0'); };
  function renderExamHost(d, box) {
    const g = d.game, ps = d.players, total = d.questions.length, set = g.settings;
    setTitle('📝 ' + esc(g.title), `Mode Ujian · ${total} soal · ${set.duration ? set.duration + ' menit' : 'tanpa batas waktu'}${gameClassNames(g) ? ' · Kelas ' + esc(gameClassNames(g)) : ''}`);
    const link = playLink(g.code);
    const top = `<div class="btns no-print" style="margin-bottom:12px"><a class="btn ghost sm" href="#/kuis">← Semua Kuis</a><button class="btn ghost sm" data-act="fs">⛶ Layar Penuh</button><button class="btn ghost sm" data-act="music">${window.Music && Music.current() ? '🎵 Musik: ' + esc((Music.TRACKS.find(x => x.id === Music.current()) || {}).name || '') : '🎵 Musik'}</button><span class="pill ${GAME_STATUS[g.status][0]}">${g.status === 'running' ? '● Ujian berlangsung' : g.status === 'lobby' ? 'Menunggu peserta' : 'Selesai'}</span></div>`;
    const st0 = p => p.finished ? ['ok', '✔ Selesai'] : p.started_ms ? ['pri', '✍ Mengerjakan'] : ['', 'Belum mulai'];
    const stat = (ic, num, lbl) => `<div class="card stat"><div class="blob"><span>${ic}</span></div><div class="num">${num}</div><div class="lbl">${lbl}</div></div>`;
    const done = ps.filter(p => p.finished), work = ps.filter(p => p.started_ms && !p.finished);
    const viol = ps.reduce((a, p) => a + p.violations, 0);
    const scored = done.filter(p => p.exam_score !== null);
    const avg = scored.length ? Math.round(scored.reduce((a, p) => a + p.exam_score, 0) / scored.length * 10) / 10 : null;
    const needReview = done.filter(p => p.result && p.result.needsReview).length;
    if (g.status === 'lobby') {
      box.innerHTML = top + `<div class="card host-join">
        <div><div class="small muted">Peserta membuka <b>${esc(location.host + location.pathname.replace(/[^/]*$/, ''))}kuis.html</b> lalu memasukkan kode</div>
          <div class="host-code">${esc(g.code)}</div>
          <div class="btns" style="margin-top:12px"><button class="btn soft sm" data-act="copy">🔗 Salin Link</button><button class="btn ok sm" data-act="wa">💬 Bagikan ke WhatsApp</button></div>
          <ul class="small muted" style="margin:12px 0 0;padding-left:18px"><li>Durasi: ${set.duration ? set.duration + ' menit (dihitung sejak murid menekan Mulai)' : 'tanpa batas'}</li><li>Pengawasan: ${set.maxViolations ? 'dikumpulkan otomatis setelah ' + set.maxViolations + ' kali keluar halaman' : 'keluar halaman dicatat sebagai pelanggaran'}</li><li>Nilai ${set.showResult ? 'ditampilkan' : 'tidak ditampilkan'} ke murid setelah selesai</li></ul></div>
        <div style="text-align:center"><div style="font-size:3.4rem;font-weight:900">${ps.length}</div><div class="muted">peserta siap</div>
          <button class="btn lg" data-act="start" ${ps.length ? '' : 'disabled'} style="margin-top:14px">▶ Mulai Ujian</button></div></div>
        <div class="card"><h3>Peserta</h3><div class="host-players">${ps.map(p => `<span class="kz-chip" title="Klik untuk mengeluarkan" style="cursor:pointer" data-act="kick" data-id="${p.id}" data-n="${esc(p.nickname)}">${esc(p.avatar || '🙂')} ${esc(p.nickname)}</span>`).join('') || '<span class="muted">Menunggu peserta bergabung…</span>'}</div></div>`;
      return;
    }
    const rows = ps.map((p, i) => {
      const [c, l] = st0(p);
      const pct = Math.round((p.answeredCount || 0) / total * 100);
      return `<tr><td class="num">${i + 1}</td><td><b>${esc(p.nickname)}</b></td><td><span class="pill ${c}">${l}</span></td>
        <td style="min-width:140px"><div class="small">${p.answeredCount || 0}/${total} dijawab${p.flagCount ? ` · <span style="color:var(--warn)">${p.flagCount} ragu</span>` : ''}</div><div class="bar"><i style="width:${pct}%"></i></div></td>
        <td class="num">${p.violations ? `<span class="pill bad">⚠ ${p.violations}</span>` : '<span class="muted">0</span>'}</td>
        <td class="num">${p.finished ? '–' : mmss(p.remainingMs)}</td>
        <td class="num">${p.exam_score !== null ? `<b style="font-size:1.1rem">${fmt(p.exam_score, 1)}</b>${p.result && p.result.needsReview ? '<div class="small" style="color:var(--warn)">perlu koreksi</div>' : ''}` : '–'}</td>
        <td class="btns">${p.finished ? `<button class="btn ${p.result && p.result.needsReview ? 'soft' : 'ghost'} sm" data-act="review" data-id="${p.id}">📝 Koreksi</button>` : ''}<button class="btn ghost sm" data-act="fix" data-id="${p.id}" title="Atasi masalah peserta ini">🛠</button></td></tr>`;
    }).join('');
    const table = `<div class="table-wrap"><table id="res-table"><thead><tr><th class="num">No</th><th>Nama</th><th>Status</th><th>Progres</th><th class="num">Pelanggaran</th><th class="num">Sisa Waktu</th><th class="num">Nilai</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="8" class="empty">Belum ada peserta.</td></tr>'}</tbody></table></div>`;
    if (g.status === 'running') {
      box.innerHTML = top + `<div class="grid g4">${stat('👥', ps.length, 'Peserta')}${stat('✍', work.length, 'Sedang mengerjakan')}${stat('✅', done.length + '/' + ps.length, 'Sudah selesai')}${stat('⚠', viol, 'Total pelanggaran')}</div>
        <div class="card" style="margin-top:18px"><div class="card-head"><h3>Pemantauan Peserta <span class="pill">kode ${esc(g.code)}</span></h3><button class="btn danger" data-act="end">■ Akhiri Ujian</button></div>${table}
        <p class="small muted">Diperbarui otomatis setiap 2 detik. Peserta yang terlambat masih bisa bergabung dengan kode yang sama. Tombol ↻ mengulang ujian seorang peserta.</p></div>`;
      return;
    }
    box.innerHTML = top + `<div class="grid g4">${stat('👥', ps.length, 'Peserta')}${stat('📊', avg === null ? '–' : fmt(avg, 1), 'Rata-rata nilai')}${stat('✅', scored.filter(p => p.exam_score >= st().settings.kktp).length + '/' + scored.length, 'Mencapai KKTP (' + st().settings.kktp + ')')}${stat('📝', needReview, 'Perlu koreksi uraian')}</div>
      <div class="grid" style="grid-template-columns:minmax(0,1.7fr) minmax(260px,1fr);align-items:start;margin-top:18px" id="res-grid">
        <div class="card" style="margin:0"><div class="card-head"><h3>Hasil Ujian</h3><div class="btns">${g.classId ? `<button class="btn ok sm" data-act="save" ${ps.some(p => p.student_id) ? '' : 'disabled'}>💾 Simpan sebagai Nilai</button>` : ''}<button class="btn soft sm" data-act="xls">⬇ Excel</button><button class="btn ghost sm" data-act="again">↻ Buat Ulang</button></div></div>${table}
          ${needReview ? '<div class="note warn" style="margin-top:10px">Ada jawaban uraian yang belum dikoreksi. Nilai sementara memakai saran skor otomatis — klik <b>📝 Koreksi</b> untuk memastikan.</div>' : ''}</div>
        <div class="card" style="margin:0"><h3>Ketercapaian per Soal</h3>${d.questions.map(q => { const pc = q.n ? Math.round(q.ok / q.n * 100) : 0; return `<div class="q-acc" title="${esc(q.text)}"><b>No.${q.no}</b><div><div class="small ellipsis">${esc(q.text)}</div><div class="bar"><i style="width:${pc}%"></i></div></div><span class="pill ${isManual(q.type) || q.type === 'slide' || q.type === 'polling' ? '' : pc >= 70 ? 'ok' : pc >= 40 ? 'warn' : 'bad'}">${isManual(q.type) || q.type === 'slide' || q.type === 'polling' ? TYPE_LABEL[q.type].toLowerCase() : pc + '%'}</span></div>`; }).join('')}</div></div>`;
    if (window.innerWidth < 1000) $('#res-grid').style.gridTemplateColumns = '1fr';
  }

  function examReviewModal(out, pid) {
    const d = out.data, p = d.players.find(x => x.id === pid);
    if (!p || !p.result) return toast('Peserta ini belum mengumpulkan.', 'bad');
    const det = {}; p.result.detail.forEach(x => { det[x.id] = x; });
    const manual = Object.assign({}, p.manual || {});
    const ansOf = q => { const v = p.answers[q.id]; return v && typeof v === 'object' ? v.a : v; };
    const m = modal(`<h2>Koreksi — ${esc(p.nickname)}</h2>
      <div class="btns" style="margin-bottom:12px"><span class="score-big" style="font-size:2.4rem" id="rv-score">${fmt(p.exam_score, 1)}</span><span class="muted">${p.violations ? `⚠ ${p.violations} pelanggaran · ` : ''}poin ${fmt(p.result.earned)} / ${fmt(p.result.total)}</span></div>
      ${d.questions.map(q => {
        const x = det[q.id] || { got: 0, pts: q.points, status: 'kosong' }; const a = ansOf(q);
        const pill = x.status === 'benar' || x.status === 'dikoreksi' ? 'ok' : x.status === 'perlu koreksi' || x.status === 'sebagian' ? 'warn' : 'bad';
        const ansHtml = reviewAnsHTML(q, a);
        if (q.type === 'slide' || q.type === 'polling') return `<div class="q-card"><div class="q-head"><span class="qn">${q.no}</span><span class="pill">${TYPE_LABEL[q.type]}</span><span class="pill">tidak dinilai</span></div><div class="q-text small">${esc(q.text)}</div>${q.type === 'polling' ? `<div class="small" style="margin-top:6px">${ansHtml}</div>` : ''}</div>`;
        return `<div class="q-card"><div class="q-head"><span class="qn">${q.no}</span><span class="pill">${TYPE_LABEL[q.type]}</span><span class="pill ${pill}">${x.status}</span>
          <span style="margin-left:auto" class="small">Skor: <input type="number" class="score" step="0.5" min="0" max="${x.pts}" data-man="${esc(q.id)}" value="${manual[q.id] !== undefined ? manual[q.id] : x.got}"> / ${x.pts}</span></div>
          ${QT.passageHTML(q, { closed: true })}<div class="q-text small">${QT.rich(q.text, q)}</div><div class="small" style="margin-top:6px">${ansHtml}</div></div>`;
      }).join('')}
      <div class="foot"><button class="btn ghost" data-close>Tutup</button><button class="btn" id="rv-save">Simpan Koreksi</button></div>`, { wide: true, noFocus: true });
    loadMedia(m);
    $('#rv-save', m).onclick = async () => {
      const man = {};
      $$('[data-man]', m).forEach(inp => { const q = d.questions.find(x => x.id === inp.dataset.man); const x = det[q.id]; if (isManual(q.type) || +inp.value !== (x ? x.got : 0)) man[q.id] = inp.value; });
      try { const r = await S.api('games/' + d.game.id + '/grade', { body: { playerId: pid, manual: man } }); closeModal(); toast('Koreksi tersimpan. Nilai: ' + fmt(r.score, 1)); out.load(); }
      catch (e) { toast(e.message, 'bad'); }
    };
  }

  /* Musik di layar guru (proyektor) */
  function hostMusic() {
    if (!window.Music) return;
    const cur = Music.current(), vol = +(localStorage.getItem('host-vol') || 0.5);
    const m = modal(`<h2>🎵 Musik di Layar Guru</h2><p class="small muted" style="margin-top:0">Diputar dari perangkat ini (mis. laptop yang tersambung ke proyektor/speaker kelas).</p>
      <div class="snd-list"><button class="snd-item ${!cur ? 'on' : ''}" data-t=""><span class="snd-e">🔇</span><span class="snd-n"><b>Tanpa musik</b><small>Hening</small></span></button>
      ${Music.TRACKS.map(t => `<button class="snd-item ${t.id === cur ? 'on' : ''}" data-t="${t.id}"><span class="snd-e">${t.emoji}</span><span class="snd-n"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></span><span class="snd-k ${t.kind}">${t.kind === 'ujian' ? 'Ujian' : 'Main'}</span></button>`).join('')}</div>
      <label class="snd-vol">🔈 <input type="range" min="0" max="1" step="0.05" value="${vol}" id="hv"> 🔊</label>
      <div class="foot"><button class="btn" data-close>Selesai</button></div>`, { noFocus: true });
    $$('.snd-item', m).forEach(b => b.onclick = () => { $$('.snd-item', m).forEach(x => x.classList.toggle('on', x === b)); Music.unlock(); Music.setVolume(vol); if (b.dataset.t) Music.play(b.dataset.t); else Music.stop(); });
    $('#hv', m).oninput = e => { localStorage.setItem('host-vol', e.target.value); Music.setVolume(+e.target.value); };
    $$('[data-close]', m).forEach(b => b.addEventListener('click', () => { const g = current && current.data; if (g) renderHost(g); }));
  }

  function saveGameScores(d) {
    const s = st(); const g = d.game, graded = d.questions.filter(q => q.type !== 'slide' && q.type !== 'polling'), total = graded.length;
    const classes = gameClassIds(g).map(id => S.cls(id)).filter(Boolean);
    if (!classes.length) return toast('Kelas kuis ini tidak ditemukan.', 'bad');
    const cls = classes[0];
    const m = modal(`<h2>Simpan sebagai Nilai</h2>${classes.length > 1 ? `<p class="small" style="margin-top:0">🏫 Nilai disimpan ke <b>${classes.length} kelas</b> (${classes.map(c => esc(c.name)).join(', ')}) — satu asesmen untuk tiap kelas.</p>` : ''}<p class="small muted">${g.settings.mode === 'exam' ? 'Nilai tiap murid = nilai ujian (poin diperoleh ÷ total poin × 100), termasuk hasil koreksi uraian.' : 'Nilai tiap murid = jumlah benar ÷ ' + total + ' soal × 100 (jawaban benar sebagian dihitung sebagian).'} Murid yang tidak ikut dibiarkan kosong.</p>
      <label class="field"><span>Jenis asesmen</span><select id="sv-type">${['formatif', 'slm', 'diagnostik', 'sts', 'sas', 'sat'].map(k => `<option value="${k}">${T[k].name} (${T[k].short})</option>`).join('')}</select></label>
      <label class="field"><span>Mapel</span><select id="sv-subj">${s.subjects.map(x => `<option value="${x.id}" ${(g.subjectId || s.ui.subjectId) === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Judul</span><input id="sv-title" value="${esc((g.settings.mode === 'exam' ? '' : 'Kuis Seru — ') + g.title)}"></label>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn ok" id="sv-ok">Simpan Nilai</button></div>`);
    $('#sv-ok', m).onclick = () => {
      const type = $('#sv-type', m).value;
      const made = [];
      let n = 0;
      const isExam = g.settings.mode === 'exam';
      classes.forEach(cls => {
      const a = Object.assign({ id: S.uid('a'), type, title: $('#sv-title', m).value.trim() || g.title, classId: cls.id, subjectId: $('#sv-subj', m).value, tpIds: [], date: new Date().toISOString().slice(0, 10), periode: S.periode(), created: Date.now() }, ownerStamp());
      s.assessments.push(a); made.push(a);
      d.players.forEach(p => {
        if (!p.student_id || !cls.students.some(x => x.id === p.student_id)) return;
        const v = isExam ? p.exam_score : total ? Math.round(graded.reduce((t, q) => { const a = (p.answers || {})[q.id]; return t + (a ? (a.f !== undefined ? +a.f : a.ok ? 1 : 0) : 0); }, 0) / total * 100) : 0;
        if (v === null || v === undefined) return;
        S.setScore(a.id, p.student_id, Math.round(v * 100) / 100); n++;
      });
      });
      S.save(); closeModal(); toast(n + ' nilai disimpan ke ' + T[type].name + (made.length > 1 ? ' (' + made.length + ' kelas)' : '') + '.');
      s.ui.classId = made[0].classId; s.ui.subjectId = made[0].subjectId;
      location.hash = '#/asesmen/' + type + '/' + made[0].id;
    };
  }

  /* ================= Menu kecil (popover) ================= */
  function popMenu(anchor, items) {
    closePop();
    const r = anchor.getBoundingClientRect();
    const el = document.createElement('div'); el.className = 'pop-menu'; el.id = 'pop-menu';
    el.innerHTML = items.filter(Boolean).map((it, k) => it === '-' ? '<hr>' : `<button data-k="${k}" class="${it.danger ? 'danger' : ''}"><span>${it.ic || ''}</span>${esc(it.label)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</button>`).join('');
    document.body.appendChild(el);
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px';
    el.style.top = (r.bottom + h + 8 > window.innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
    const list = items.filter(Boolean);
    $$('button[data-k]', el).forEach(b => b.onclick = e => { e.stopPropagation(); const it = list[+b.dataset.k]; closePop(); it.run && it.run(); });
    // tutup saat klik di luar; pendengar lama dilepas agar tidak menutup menu berikutnya
    const off = () => closePop();
    el._off = off;
    setTimeout(() => { if (el.isConnected) document.addEventListener('click', off, { once: true }); }, 0);
  }
  function closePop() { const p = $('#pop-menu'); if (p) { if (p._off) document.removeEventListener('click', p._off); p.remove(); } }
  window.addEventListener('hashchange', closePop);

  /* ================= Perpustakaan soal ================= */
  const lib = { q: '', owner: 'all', folder: '', sort: 'new', view: 'grid', usage: null, usageAt: 0 };
  const SUBJ_EMOJI = [[/matemat|mtk|hitung|bilangan|pecahan|geometri/i, '🔢'], [/ipa|sains|fisika|kimia|biologi|tumbuh|hewan|energi|listrik/i, '🔬'], [/ips|sejarah|geografi|ekonomi|peta/i, '🌏'], [/inggris|english/i, '🇬🇧'], [/arab/i, '🕌'], [/agama|fiqih|akidah|quran|islam|kristen|katolik|hindu|buddha/i, '🕌'],
    [/pancasila|pkn|ppkn|kewarga/i, '🦅'], [/bahasa|indonesia|teks|cerpen|puisi|membaca/i, '📖'], [/seni|budaya|musik|tari|rupa/i, '🎨'], [/pjok|olahraga|jasmani/i, '⚽'], [/informatika|tik|komputer|koding/i, '💻'], [/jawa|sunda|daerah|mulok/i, '🏮']];
  const coverEmoji = q => { const t = q.title + ' ' + (q.questions[0] ? q.questions[0].text : ''); const m = SUBJ_EMOJI.find(x => x[0].test(t)); return m ? m[1] : '📝'; };
  const coverHue = q => { let h = 0; for (const c of String(q.title)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };
  const coverImg = q => { const x = q.questions.find(y => y.image) || q.questions.find(y => y.passage && y.passage.image); return x ? (x.image || x.passage.image) : null; };
  function coverHTML(q, big) {
    const img = coverImg(q), hue = coverHue(q);
    return `<div class="lib-cover ${big ? 'big' : ''}" style="--ch:${hue}">${img ? `<img src="${img}" alt="">` : `<span class="lib-em">${coverEmoji(q)}</span>`}<span class="lib-n">${q.questions.length} soal</span></div>`;
  }
  async function libUsage() {
    if (S.mode !== 'server') return {};
    if (lib.usage && Date.now() - lib.usageAt < 60000) return lib.usage;
    try { const d = await S.api('monitor'); const u = {}; d.games.forEach(g => { if (g.qsetId) { (u[g.qsetId] = u[g.qsetId] || { games: 0, players: 0, last: '' }); u[g.qsetId].games++; u[g.qsetId].players += g.players; if (String(g.createdAt) > u[g.qsetId].last) u[g.qsetId].last = g.createdAt; } }); lib.usage = u; lib.usageAt = Date.now(); return u; } catch (e) { return {}; }
  }
  const usedAsm = q => st().assessments.filter(a => a.qsetId === q.id);
  function startMenu(anchor, q) {
    popMenu(anchor, [
      { ic: '🎮', label: 'Kuis Permainan', sub: 'poin, peringkat, podium', run: () => gameAvailable() ? newGameModal({ qsetId: q.id, mode: 'game' }) : toast('Kuis Seru butuh versi server.', 'bad') },
      { ic: '📝', label: 'Ujian (Kuis Mode Ujian)', sub: 'timer, pengawasan, semua jenis soal', run: () => gameAvailable() ? newGameModal({ qsetId: q.id, mode: 'exam' }) : toast('Kuis Seru butuh versi server.', 'bad') },
      { ic: '🔑', label: 'Asesmen + Token', sub: 'SLM/STS/SAS… nilai masuk rapor', run: () => useQset(q.id) },
      '-',
      { ic: '👁', label: 'Pratinjau', run: () => previewQset(q) }
    ]);
  }
  function moreMenu(anchor, q, after) {
    const can = canEditQset(q);
    popMenu(anchor, [
      { ic: '📄', label: 'Buka detail', run: () => { location.hash = '#/perpustakaan/' + q.id; } },
      can && { ic: '✏️', label: 'Edit soal', run: () => { location.hash = '#/bank-soal/' + q.id; } },
      { ic: '⧉', label: 'Duplikat', sub: can ? '' : 'salinan jadi milik Anda', run: () => { const c = dupQset(q); toast('Salinan dibuat.'); location.hash = '#/perpustakaan/' + c.id; } },
      can && { ic: '📁', label: 'Pindahkan ke folder', run: () => folderModal(q, after) },
      can && S.mode === 'server' && q.questions.length >= 3 && { ic: '🌐', label: 'Bagikan ke Komunitas', sub: 'bantu guru lain se-Indonesia', run: () => komShareModal({ qsetId: q.id }) },
      { ic: '📊', label: 'Lihat hasil ujiannya', run: () => { location.hash = '#/hasil?qs=' + q.id; } },
      can && '-',
      can && { ic: '🗑', label: 'Hapus', danger: true, run: async () => {
        if (!await confirmBox(`Hapus paket soal <b>${esc(q.title)}</b>? Asesmen yang memakainya tetap ada, tetapi tidak bisa dikerjakan online lagi.`, 'Hapus')) return;
        st().questionSets = st().questionSets.filter(x => x !== q); st().assessments.forEach(a => { if (a.qsetId === q.id) a.qsetId = ''; }); S.save(); location.hash = '#/perpustakaan'; route();
      } }
    ]);
  }
  function folderModal(q, after) {
    const folders = [...new Set(st().questionSets.map(x => x.folder).filter(Boolean))].sort();
    const m = modal(`<h2>📁 Pindahkan ke folder</h2><p class="small muted" style="margin-top:0">"${esc(q.title)}"</p>
      <div class="pz-nums">${['', ...folders].map(f => `<label class="pz-num"><input type="radio" name="fd" value="${esc(f)}" ${(q.folder || '') === f ? 'checked' : ''}><span style="padding:0 12px">${f ? '📁 ' + esc(f) : 'Tanpa folder'}</span></label>`).join('')}</div>
      <label class="field" style="margin-top:12px"><span>…atau folder baru</span><input id="fd-new" placeholder="mis. Kelas 7 · Semester Genap"></label>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="fd-ok">Pindahkan</button></div>`);
    $('#fd-ok', m).onclick = () => { const nv = $('#fd-new', m).value.trim(); const pick = ($('input[name=fd]:checked', m) || {}).value || ''; q.folder = (nv || pick).slice(0, 60) || undefined; if (!q.folder) delete q.folder; S.save(); closeModal(); toast(q.folder ? 'Dipindahkan ke folder ' + q.folder + '.' : 'Dikeluarkan dari folder.'); after ? after() : route(); };
  }
  function viewLibrary(id) {
    if (id) return viewLibraryItem(id);
    setTitle('📚 Perpustakaan Soal', (soloUser() ? 'Semua paket soal Anda' : 'Semua paket soal sekolah') + ' — cari, pratinjau, mulai kuis/ujian, atau atur dalam folder');
    renderCtx(false);
    const s = st(), me = S.mode === 'server' && S.user ? S.user.id : null;
    const all = s.questionSets;
    const folders = [...new Set(all.map(x => x.folder).filter(Boolean))].sort();
    const cnt = f => all.filter(f).length;
    const side = `<div class="card lib-side">
        <button class="btn" style="width:100%" data-act="lib-new">＋ Buat Paket Soal</button>
        <a class="btn soft" style="width:100%;margin-top:8px" href="#/bank-soal">⬆ Unggah PDF / Teks</a>
        <div class="lib-nav">
          <button class="${lib.owner === 'all' && !lib.folder ? 'on' : ''}" data-act="lib-f" data-o="all" data-f="">📚 Semua <span>${all.length}</span></button>
          ${me && !soloUser() ? `<button class="${lib.owner === 'mine' && !lib.folder ? 'on' : ''}" data-act="lib-f" data-o="mine" data-f="">👤 Milik saya <span>${cnt(q => q.ownerId === me)}</span></button>
          <button class="${lib.owner === 'others' && !lib.folder ? 'on' : ''}" data-act="lib-f" data-o="others" data-f="">👥 Guru lain <span>${cnt(q => q.ownerId !== me)}</span></button>` : ''}
          <div class="lib-nav-h">📁 Folder</div>
          ${folders.map(f => `<button class="${lib.folder === f ? 'on' : ''}" data-act="lib-f" data-o="all" data-f="${esc(f)}">📁 ${esc(f)} <span>${cnt(q => q.folder === f)}</span></button>`).join('') || '<div class="small muted" style="padding:4px 10px">Belum ada folder. Pakai menu ⋯ → Pindahkan ke folder.</div>'}
        </div></div>`;
    const html = `<div class="lib-wrap">${side}<div class="lib-main">
        <div class="lib-tools"><input id="lb-q" type="search" placeholder="🔎 Cari judul atau isi soal…" value="${esc(lib.q)}">
          <select id="lb-sort">${[['new', 'Terbaru'], ['az', 'Judul A–Z'], ['used', 'Paling sering dipakai'], ['many', 'Soal terbanyak']].map(([v, l]) => `<option value="${v}" ${lib.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <div class="tabs" style="margin:0"><button class="${lib.view === 'grid' ? 'on' : ''}" data-act="lib-v" data-v="grid" title="Kartu">▦</button><button class="${lib.view === 'list' ? 'on' : ''}" data-act="lib-v" data-v="list" title="Daftar">☰</button></div></div>
        <div id="lb-list"></div></div></div>`;
    const draw = (usage) => {
      const words = lib.q.toLowerCase().split(/\s+/).filter(Boolean);
      let list = all.filter(q => (lib.owner !== 'mine' || q.ownerId === me) && (lib.owner !== 'others' || q.ownerId !== me) && (!lib.folder || q.folder === lib.folder));
      if (words.length) list = list.filter(q => { const hay = [q.title, q.ownerName, q.folder].concat(q.questions.map(x => x.text)).join(' ').toLowerCase(); return words.every(w => hay.indexOf(w) >= 0); });
      const used = q => usedAsm(q).length + ((usage[q.id] || {}).games || 0);
      list = list.slice().sort((a, b) => lib.sort === 'az' ? a.title.localeCompare(b.title) : lib.sort === 'used' ? used(b) - used(a) : lib.sort === 'many' ? b.questions.length - a.questions.length : (b.created || 0) - (a.created || 0));
      const types = q => [...new Set(q.questions.map(x => x.type))];
      const box = $('#lb-list'); if (!box) return;
      if (!list.length) { box.innerHTML = `<div class="card empty"><div class="big">📭</div>${all.length ? 'Tidak ada paket soal yang cocok.' : 'Perpustakaan masih kosong. Buat paket soal baru atau unggah PDF soal.'}</div>`; return; }
      box.innerHTML = lib.view === 'grid'
        ? `<div class="lib-grid">${list.map(q => `<div class="lib-card" data-open="${q.id}">${coverHTML(q)}
            <div class="lib-body"><b class="lib-title">${esc(q.title)}</b>
              <div class="lib-meta">${types(q).slice(0, 5).map(t => `<span title="${esc(TYPE_LABEL[t])}">${QT.TYPES[t].icon}</span>`).join('')}${types(q).length > 5 ? `<span>+${types(q).length - 5}</span>` : ''}</div>
              <div class="lib-sub">${q.ownerName ? '👤 ' + esc(q.ownerName) + ' · ' : ''}${q.created ? new Date(q.created).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}${used(q) ? ` · ▶ ${used(q)}× dipakai` : ''}${q.folder ? ' · 📁 ' + esc(q.folder) : ''}</div>
              <div class="lib-act"><button class="btn sm" data-start="${q.id}">▶ Mulai</button><button class="btn ghost sm" data-prev="${q.id}" title="Pratinjau">👁</button><button class="btn ghost sm" data-more="${q.id}" title="Lainnya">⋯</button></div></div></div>`).join('')}</div>`
        : `<div class="card"><div class="lib-rows">${list.map(q => `<div class="lib-row" data-open="${q.id}">${coverHTML(q)}<div style="flex:1;min-width:0"><b class="lib-title">${esc(q.title)}</b><div class="lib-sub">${q.questions.length} soal · ${types(q).map(t => QT.TYPES[t].icon).join(' ')}${q.ownerName ? ' · 👤 ' + esc(q.ownerName) : ''}${used(q) ? ` · ▶ ${used(q)}×` : ''}${q.folder ? ' · 📁 ' + esc(q.folder) : ''}</div></div>
            <div class="lib-act"><button class="btn sm" data-start="${q.id}">▶ Mulai</button><button class="btn ghost sm" data-more="${q.id}">⋯</button></div></div>`).join('')}</div></div>`;
      $$('[data-open]', box).forEach(c => c.onclick = e => { if (e.target.closest('button')) return; location.hash = '#/perpustakaan/' + c.dataset.open; });
      $$('[data-start]', box).forEach(b => b.onclick = e => { e.stopPropagation(); startMenu(b, S.qset(b.dataset.start)); });
      $$('[data-prev]', box).forEach(b => b.onclick = e => { e.stopPropagation(); previewQset(S.qset(b.dataset.prev)); });
      $$('[data-more]', box).forEach(b => b.onclick = e => { e.stopPropagation(); moreMenu(b, S.qset(b.dataset.more)); });
    };
    return {
      html,
      async mount(v) {
        draw({});
        $('#lb-q', v).oninput = e => { lib.q = e.target.value; draw(lib.usage || {}); };
        $('#lb-sort', v).onchange = e => { lib.sort = e.target.value; draw(lib.usage || {}); };
        const u = await libUsage(); if ($('#lb-list')) draw(u);
      },
      actions: {
        'lib-f': el => { lib.owner = el.dataset.o; lib.folder = el.dataset.f; route(); },
        'lib-v': el => { lib.view = el.dataset.v; route(); },
        'lib-new': () => { location.hash = '#/bank-soal'; setTimeout(() => { const g = $('.qt-picker'); if (g) g.scrollIntoView({ behavior: 'smooth' }); }, 300); }
      }
    };
  }
  function viewLibraryItem(id) {
    const q = S.qset(id);
    if (!q) { location.hash = '#/perpustakaan'; return { html: '' }; }
    setTitle('📚 ' + esc(q.title), 'Perpustakaan Soal');
    renderCtx(false);
    const can = canEditQset(q), pts = q.questions.reduce((t, x) => t + (+x.points || 0), 0);
    const asms = usedAsm(q);
    return {
      html: `<div class="btns no-print" style="margin-bottom:12px"><a class="btn ghost sm" href="#/perpustakaan">← Perpustakaan</a></div>
        <div class="card lib-hero">${coverHTML(q, true)}<div style="flex:1;min-width:0">
          <h2 style="margin:0 0 6px">${esc(q.title)}</h2>
          <div class="btns" style="gap:6px">${[...new Set(q.questions.map(x => x.type))].map(t => `<span class="pill">${QT.TYPES[t].icon} ${TYPE_LABEL[t]} ${q.questions.filter(x => x.type === t).length}</span>`).join('')}</div>
          <p class="small muted" style="margin:8px 0">${q.questions.length} soal · ${fmt(pts)} poin${q.ownerName ? ' · 👤 ' + esc(q.ownerName) : ''}${q.created ? ' · dibuat ' + new Date(q.created).toLocaleDateString('id-ID') : ''}${q.folder ? ' · 📁 ' + esc(q.folder) : ''}${q.source ? ' · 📄 ' + esc(q.source) : ''}</p>
          <div class="btns"><button class="btn lg" data-act="li-start">▶ Mulai</button>${can ? `<a class="btn soft" href="#/bank-soal/${q.id}">✏️ Edit</a>` : ''}<button class="btn ghost" data-act="li-dup">⧉ Duplikat</button><button class="btn ghost" data-act="li-more">⋯</button></div>
        </div></div>
        <div class="grid" style="grid-template-columns:minmax(0,1fr) 320px;align-items:start" id="li-grid">
          <div><div class="card-head" style="margin:6px 0 10px"><h3 style="margin:0">❓ Daftar Soal</h3><label class="small" style="display:flex;gap:6px;align-items:center;margin-left:auto"><input type="checkbox" id="li-key" checked> Tampilkan kunci</label></div>
            ${q.instructions ? QT.instructionsHTML(q.instructions, []) : ''}
            <div id="li-qs">${q.questions.map((x, k) => previewCard(x, k, q.questions)).join('')}</div></div>
          <div><div class="card"><h3>📊 Riwayat pemakaian</h3><div id="li-use" class="small muted">Memuat…</div></div></div>
        </div>`,
      async mount(v) {
        if (window.innerWidth < 1000) $('#li-grid', v).style.gridTemplateColumns = '1fr';
        mountPreviews(v, q.questions);
        $('#li-key', v).onchange = e => v.classList.toggle('hide-keys', !e.target.checked);
        const usage = S.mode === 'server' ? await S.api('monitor').catch(() => null) : null;
        const games = usage ? usage.games.filter(g => g.qsetId === q.id) : [];
        const items = asms.map(a => ({ t: a.title, sub: (T[a.type] ? T[a.type].short : '') + ' · ' + ((S.cls(a.classId) || {}).name || '–'), when: a.date || '', href: '#/hasil/a/' + a.id }))
          .concat(games.map(g => ({ t: g.title, sub: (g.mode === 'exam' ? '📝 Mode Ujian' : '🎮 Permainan') + ' · ' + g.players + ' peserta', when: String(g.createdAt || '').slice(0, 10), href: '#/hasil/g/' + g.id })))
          .sort((a, b) => String(b.when).localeCompare(String(a.when)));
        const box = $('#li-use', v); if (!box) return;
        box.classList.remove('muted');
        box.innerHTML = items.length ? items.map(x => `<a class="lib-use" href="${x.href}"><b>${esc(x.t)}</b><span>${esc(x.sub)}${x.when ? ' · ' + esc(x.when) : ''}</span></a>`).join('') : '<p class="muted">Belum pernah dipakai. Tekan ▶ Mulai untuk memakainya.</p>';
      },
      actions: {
        'li-start': el => startMenu(el, q),
        'li-dup': () => { const c = dupQset(q); toast('Salinan dibuat.'); location.hash = '#/perpustakaan/' + c.id; },
        'li-more': el => moreMenu(el, q)
      }
    };
  }

  /* ================= Hasil ujian (laporan) ================= */
  const rep = { q: '', kind: '', cls: '', subj: '', days: '0', mine: false, qs: '' };
  const scoreClass2 = (v, kktp) => !C.isNum(v) ? '' : v >= 85 ? 'ok' : v >= kktp ? 'pri' : v >= kktp - 15 ? 'warn' : 'bad';
  function reportItems(d) {
    const s = st();
    if (d) {
      const tokGroups = [], seen = {};
      d.tokens.forEach(t => { const k = t.linkId ? 'L' + t.linkId : 'A' + t.id; if (seen[k]) { const g = seen[k]; g.classes = g.classes.concat(t.classes); g.classIds.push(t.classId); g.finished += t.finished; g.expected += t.expected; if (t.avg !== null) { g._s += t.avg * t.finished; g._n += t.finished; } if (String(t.lastAt || '') > String(g.lastAt || '')) g.lastAt = t.lastAt; return; } const g = Object.assign({}, t, { classIds: [t.classId], _s: t.avg !== null ? t.avg * t.finished : 0, _n: t.avg !== null ? t.finished : 0 }); seen[k] = g; tokGroups.push(g); });
      tokGroups.forEach(g => { g.avg = g._n ? Math.round(g._s / g._n * 10) / 10 : null; });
      return d.games.map(g => ({ kind: 'g', id: g.id, title: g.title, mode: g.mode, live: g.status !== 'ended', when: g.endedAt || g.startedAt || g.createdAt, classes: g.classes, classIds: g.classIds || [], subjectId: g.subjectId, qsetId: g.qsetId, n: g.players, done: g.finished, expected: g.expected, score: g.mode === 'exam' ? g.avg : g.acc, owner: g.owner, ownerId: g.ownerId, code: g.code }))
        .concat(tokGroups.filter(t => t.finished > 0 || t.open).map(t => ({ kind: 'a', id: t.id, title: t.title, mode: 'token', type: t.type, live: t.open, when: t.lastAt || t.date, classes: t.classes, classIds: t.classIds, subjectId: t.subjectId, qsetId: t.qsetId, n: t.finished, done: t.finished, expected: t.expected, score: t.avg, owner: t.owner, ownerId: t.ownerId, code: t.code })));
    }
    // mode lokal: dari data di browser
    return s.assessments.filter(a => Object.keys(s.submissions[a.id] || {}).length).map(a => { const sb = Object.values(s.submissions[a.id]); return { kind: 'a', id: a.id, title: a.title, mode: 'token', type: a.type, live: false, when: a.date, classes: [(S.cls(a.classId) || {}).name || ''], classIds: [a.classId], subjectId: a.subjectId, qsetId: a.qsetId, n: sb.length, done: sb.length, expected: (S.cls(a.classId) || { students: [] }).students.length, score: C.mean(sb.map(x => x.result.score)) }; });
  }
  function viewReports(sub, id) {
    if (sub === 'g' || sub === 'a') return viewReport(sub, id);
    const qsParam = (location.hash.match(/[?&]qs=([^&]+)/) || [])[1]; rep.qs = qsParam || '';
    setTitle('📊 Hasil Ujian', 'Laporan setiap ujian & kuis: nilai murid, peringkat, dan analisis tiap soal');
    renderCtx(false);
    const s = st();
    const html = `<div class="card rep-filters no-print">
        <input id="rp-q" type="search" placeholder="🔎 Cari judul…" value="${esc(rep.q)}">
        <select id="rp-kind"><option value="">Semua jenis</option><option value="token" ${rep.kind === 'token' ? 'selected' : ''}>🔑 Ujian token / asesmen</option><option value="exam" ${rep.kind === 'exam' ? 'selected' : ''}>📝 Kuis Mode Ujian</option><option value="game" ${rep.kind === 'game' ? 'selected' : ''}>🎮 Kuis Permainan</option></select>
        <select id="rp-cls"><option value="">Semua kelas</option>${s.classes.map(c => `<option value="${c.id}" ${rep.cls === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <select id="rp-subj"><option value="">Semua mapel</option>${s.subjects.map(c => `<option value="${c.id}" ${rep.subj === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <select id="rp-days">${[['0', 'Semua waktu'], ['7', '7 hari terakhir'], ['30', '30 hari terakhir'], ['90', '3 bulan terakhir']].map(([v, l]) => `<option value="${v}" ${rep.days === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
        ${S.mode === 'server' ? `<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="rp-mine" ${rep.mine ? 'checked' : ''}> Milik saya</label>` : ''}
        ${rep.qs && S.qset(rep.qs) ? `<span class="pill pri">📚 ${esc(S.qset(rep.qs).title)} <a href="#/hasil" style="margin-left:6px">✕</a></span>` : ''}
      </div><div id="rp-list" class="muted">Memuat…</div>`;
    let items = [];
    const draw = () => {
      const words = rep.q.toLowerCase().split(/\s+/).filter(Boolean), cut = +rep.days ? Date.now() - rep.days * 86400000 : 0;
      const list = items.filter(x => (!words.length || words.every(w => x.title.toLowerCase().indexOf(w) >= 0)) && (!rep.kind || x.mode === rep.kind) && (!rep.cls || x.classIds.indexOf(rep.cls) >= 0) && (!rep.subj || x.subjectId === rep.subj)
        && (!cut || new Date(String(x.when).replace(' ', 'T')).getTime() >= cut) && (!rep.mine || +x.ownerId === +(S.user || {}).id) && (!rep.qs || x.qsetId === rep.qs))
        .sort((a, b) => (b.live - a.live) || String(b.when || '').localeCompare(String(a.when || '')));
      const box = $('#rp-list'); if (!box) return;
      box.classList.remove('muted');
      const kktp = st().settings.kktp;
      box.innerHTML = list.length ? `<div class="small muted" style="margin:4px 0 8px">${list.length} laporan</div>` + list.map(x => {
        const sc = C.isNum(x.score) ? x.score : null;
        return `<a class="rep-row" href="#/hasil/${x.kind}/${x.id}">
          <div class="rep-ring ${scoreClass2(sc, kktp)}" style="--p:${sc || 0}"><span>${sc !== null ? Math.round(sc) + (x.mode === 'game' ? '%' : '') : '–'}</span></div>
          <div style="flex:1;min-width:0"><b class="ellipsis" style="display:block">${esc(x.title)}</b>
            <div class="small muted">${x.mode === 'token' ? '🔑 ' + (T[x.type] ? T[x.type].short : 'Token') : x.mode === 'exam' ? '📝 Mode Ujian' : '🎮 Permainan'} · ${x.when ? tgl(x.when) : '–'} · 🏫 ${esc(x.classes.filter(Boolean).join(', ') || 'nama bebas')}${x.owner ? ' · 👤 ' + esc(x.owner) : ''}</div></div>
          <div class="rep-cnt"><b>${x.done}${x.expected ? '/' + x.expected : ''}</b><small>${x.mode === 'game' ? 'selesai' : 'mengumpulkan'}</small></div>
          ${x.live ? '<span class="pill ok mon-live">● berjalan</span>' : ''}<span class="rep-go">›</span></a>`;
      }).join('') : `<div class="card empty"><div class="big">📭</div>${items.length ? 'Tidak ada laporan yang cocok dengan filter.' : 'Belum ada hasil ujian. Mulai ujian atau kuis dari menu <a href="#/perpustakaan">Perpustakaan</a>.'}</div>`;
    };
    return {
      html,
      async mount(v) {
        const d = S.mode === 'server' ? await S.api('monitor').catch(e => { toast(e.message, 'bad'); return null; }) : null;
        items = reportItems(d);
        draw();
        const bind = (sel, key, ev) => { const el = $(sel, v); if (el) el['on' + (ev || 'change')] = e => { rep[key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; draw(); }; };
        bind('#rp-q', 'q', 'input'); bind('#rp-kind', 'kind'); bind('#rp-cls', 'cls'); bind('#rp-subj', 'subj'); bind('#rp-days', 'days'); bind('#rp-mine', 'mine');
      }
    };
  }

  /** Data laporan yang seragam untuk kuis & ujian token. */
  async function loadReport(kind, id) {
    let s = st(); const kktp = s.settings.kktp;
    const clsOfStudent = sid => s.classes.find(c => c.students.some(m => m.id === sid));
    if (kind === 'g') {
      const d = await S.api('games/' + id);
      const g = d.game, isExam = g.settings.mode === 'exam', qs = d.questions;
      const graded = qs.filter(q => q.type !== 'slide' && q.type !== 'polling');
      const rows = d.players.map(p => {
        const ans = {}, det = {};
        Object.keys(p.answers || {}).forEach(k => { const v = p.answers[k]; ans[k] = v && typeof v === 'object' ? v.a : v; });
        if (isExam && p.result) p.result.detail.forEach(x => { det[x.id] = x; });
        else qs.forEach(q => { const v = (p.answers || {})[q.id]; if (!v || typeof v !== 'object') { det[q.id] = { status: 'kosong', got: 0, pts: 1 }; return; } const f = v.f !== undefined ? +v.f : v.ok ? 1 : 0; det[q.id] = { status: v.info ? 'tidak dinilai' : f >= 1 ? 'benar' : f > 0 ? 'sebagian' : (v.a ? 'salah' : 'kosong'), got: f, pts: 1 }; });
        const score = isExam ? p.exam_score : graded.length ? Math.round(graded.reduce((t, q) => t + (det[q.id] ? +det[q.id].got || 0 : 0), 0) / graded.length * 1000) / 10 : 0;
        const c = p.student_id ? clsOfStudent(p.student_id) : null;
        const secs = isExam ? (p.finished_at && p.started_ms ? Math.max(0, Math.round((new Date(String(p.finished_at).replace(' ', 'T')).getTime() - p.started_ms) / 1000)) : null) : Math.round(Object.values(p.answers || {}).reduce((t, v) => t + ((v && v.ms) || 0), 0) / 1000);
        return { id: p.id, name: p.nickname, cls: c ? c.name : '', sid: p.student_id, score: isExam && !p.finished ? null : score, points: isExam ? null : p.score, finished: p.finished, ans, det, secs, violations: p.violations, review: isExam && p.finished ? () => examReviewModal({ data: d, load: () => route() }, p.id) : null };
      });
      const cids = g.settings.classIds && g.settings.classIds.length ? g.settings.classIds : g.classId ? [g.classId] : [];
      const joined = new Set(d.players.map(p => p.student_id).filter(Boolean));
      const notDone = [].concat(...cids.map(cid => { const c = S.cls(cid); return c ? c.students.filter(m => !joined.has(m.id)).map(m => ({ name: m.name, cls: c.name })) : []; }));
      return { title: g.title, kind, mode: isExam ? 'exam' : 'game', when: g.endedAt || g.startedAt || g.createdAt, classes: cids.map(cid => (S.cls(cid) || {}).name).filter(Boolean), questions: qs, rows, notDone, kktp, live: g.status !== 'ended', link: '#/kuis/' + g.id, scoreLabel: isExam ? 'Nilai' : 'Akurasi', game: d };
    }
    await S.pull(true).catch(() => {});
    s = st(); // data terbaru dari server (jawaban yang baru masuk)
    const a0 = S.asm(id); if (!a0) throw new Error('Asesmen tidak ditemukan.');
    const group = a0.linkId ? s.assessments.filter(x => x.linkId === a0.linkId) : [a0];
    const q = S.qset(a0.qsetId); const qs = q ? q.questions : [];
    const rows = [], notDone = [];
    group.forEach(a => {
      const c = S.cls(a.classId); if (!c) return;
      const subs = s.submissions[a.id] || {};
      c.students.forEach(m => {
        const sb = subs[m.id];
        if (!sb) { notDone.push({ name: m.name, cls: c.name }); return; }
        const det = {}; ((sb.result || {}).detail || []).forEach(x => { det[x.id] = x; });
        rows.push({ id: m.id, name: m.name, cls: c.name, sid: m.id, aid: a.id, score: sb.result ? sb.result.score : null, finished: true, ans: sb.answers || {}, det, secs: sb.duration, violations: sb.violations || 0, review: () => reviewModal(a, m.id, () => route()) });
      });
    });
    return { title: a0.title, kind, mode: 'token', type: a0.type, when: a0.date, classes: group.map(a => (S.cls(a.classId) || {}).name).filter(Boolean), questions: qs, rows, notDone, kktp, live: !!a0.examOpen, link: '#/asesmen/' + a0.type + '/' + a0.id, scoreLabel: 'Nilai' };
  }
  /* ---- Dashboard Sekolah (kepala sekolah / admin): ringkasan nilai, kelengkapan, murid perlu perhatian ---- */
  function viewSchool() {
    setTitle('📈 Dashboard Sekolah', 'Ringkasan untuk kepala sekolah: capaian per kelas & mapel, kelengkapan nilai, dan murid yang perlu perhatian');
    renderCtx(false);
    const s = st(), kktp = s.settings.kktp, per = S.periode();
    const asms = s.assessments.filter(a => !per || !a.periode || a.periode === per);
    const val = (a, sid) => C.toNum(((s.scores[a.id] || {})[sid]));
    const nStu = s.classes.reduce((n, c) => n + c.students.length, 0);
    const all = []; asms.forEach(a => { const c = S.cls(a.classId); if (c) c.students.forEach(m => { const v = val(a, m.id); if (C.isNum(v)) all.push({ a, c, m, v }); }); });
    const avg = C.mean(all.map(x => x.v)), tuntas = all.length ? all.filter(x => x.v >= kktp).length / all.length * 100 : null;
    const group = (key, name) => { const g = {}; all.forEach(x => { const k = key(x); if (!g[k]) g[k] = { name: name(x), vs: [] }; g[k].vs.push(x.v); }); return Object.values(g).map(o => ({ name: o.name, avg: C.mean(o.vs), n: o.vs.length, t: o.vs.filter(v => v >= kktp).length / o.vs.length * 100 })).sort((p, q) => q.avg - p.avg); };
    const byCls = group(x => x.c.id, x => x.c.name), bySub = group(x => x.a.subjectId || '-', x => (S.subj(x.a.subjectId) || {}).name || 'Tanpa mapel');
    const bars = list => list.length ? list.map(o => `<div class="ks-bar"><span class="ks-n">${esc(o.name)}</span><div class="ks-track"><i class="${o.avg >= kktp ? 'ok' : 'bad'}" style="width:${Math.max(2, Math.min(100, o.avg))}%"></i><b style="left:${kktp}%"></b></div><span class="ks-v"><b>${fmt(o.avg, 1)}</b><small>${Math.round(o.t)}% tuntas</small></span></div>`).join('') : '<div class="muted small">Belum ada nilai.</div>';
    // kelengkapan nilai & koreksi tertunda
    const owner = a => a.ownerName || (S.qset(a.qsetId) || {}).ownerName || '';
    const comp = asms.map(a => { const c = S.cls(a.classId); if (!c || !c.students.length) return null; const filled = c.students.filter(m => C.isNum(val(a, m.id))).length; const subs = s.submissions[a.id] || {}; const review = Object.values(subs).filter(x => x && x.result && x.result.needsReview).length; return { a, c, filled, total: c.students.length, pct: filled / c.students.length * 100, review }; }).filter(Boolean);
    const incomplete = comp.filter(x => x.pct < 100).sort((p, q) => p.pct - q.pct), pend = comp.filter(x => x.review > 0);
    // murid perlu perhatian: rata-rata di bawah KKTP
    const stu = {}; all.forEach(x => { const k = x.m.id; if (!stu[k]) stu[k] = { m: x.m, c: x.c, vs: [], low: 0 }; stu[k].vs.push(x.v); if (x.v < kktp) stu[k].low++; });
    const risk = Object.values(stu).map(o => Object.assign(o, { avg: C.mean(o.vs) })).filter(o => o.avg < kktp).sort((p, q) => p.avg - q.avg);
    // aktivitas guru
    const tg = {}; asms.forEach(a => { const nm = owner(a) || 'Guru'; if (!tg[nm]) tg[nm] = { nm, n: 0, filled: 0, total: 0, last: '' }; const x = comp.find(y => y.a === a); tg[nm].n++; if (x) { tg[nm].filled += x.filled; tg[nm].total += x.total; } if ((a.date || '') > tg[nm].last) tg[nm].last = a.date || ''; });
    const tile = (ic, n, l, cls) => `<div class="card stat tilt ${cls || ''}"><div class="blob"><span>${ic}</span></div><div class="z1"><div class="num">${n}</div><div class="lbl">${l}</div></div></div>`;
    const html = `<div class="grid g4" style="margin-bottom:16px">
        ${tile('🏫', s.classes.length + ' <small>kelas</small>', nStu + ' murid')}
        ${tile('📝', asms.length, 'asesmen' + (per ? ' semester ' + esc(per) : ''))}
        ${tile('📊', C.isNum(avg) ? fmt(avg, 1) : '–', 'rata-rata nilai sekolah', C.isNum(avg) ? (avg >= kktp ? 'ok' : 'bad') : '')}
        ${tile('✅', tuntas === null ? '–' : Math.round(tuntas) + '%', 'nilai tuntas (≥ KKTP ' + kktp + ')')}
      </div>
      <div class="grid g2">
        <div class="card"><div class="card-head"><h3>🏫 Capaian per Kelas</h3><span class="small muted">garis = KKTP</span></div>${bars(byCls)}</div>
        <div class="card"><div class="card-head"><h3>📚 Capaian per Mapel</h3></div>${bars(bySub)}</div>
      </div>
      <div class="grid g2">
        <div class="card"><div class="card-head"><h3>🧾 Nilai Belum Lengkap</h3><span class="pill ${incomplete.length ? 'warn' : 'ok'}">${incomplete.length}</span></div>
          ${incomplete.length ? `<div class="table-wrap"><table><thead><tr><th>Asesmen</th><th>Kelas</th><th>Guru</th><th class="num">Terisi</th></tr></thead><tbody>${incomplete.slice(0, 15).map(x => `<tr><td><a href="#/asesmen/${x.a.type}/${x.a.id}">${esc(x.a.title)}</a><div class="small muted">${esc((S.subj(x.a.subjectId) || {}).name || '')} · ${x.a.date ? tgl(x.a.date) : '–'}</div></td><td>${esc(x.c.name)}</td><td class="small">${esc(owner(x.a) || '–')}</td><td class="num"><span class="pill ${x.pct >= 80 ? 'warn' : 'bad'}">${x.filled}/${x.total}</span></td></tr>`).join('')}</tbody></table></div>${incomplete.length > 15 ? `<p class="small muted">+${incomplete.length - 15} lainnya</p>` : ''}` : '<p class="muted">✅ Semua nilai asesmen sudah lengkap.</p>'}
          ${pend.length ? `<div class="note warn" style="margin-top:10px">✍ <b>${pend.reduce((n, x) => n + x.review, 0)} jawaban uraian</b> belum dikoreksi di ${pend.length} asesmen.</div>` : ''}</div>
        <div class="card"><div class="card-head"><h3>🚩 Murid Perlu Perhatian</h3><span class="pill ${risk.length ? 'bad' : 'ok'}">${risk.length}</span></div>
          ${risk.length ? `<div class="table-wrap"><table><thead><tr><th>Nama</th><th>Kelas</th><th class="num">Rata-rata</th><th class="num">Di bawah KKTP</th></tr></thead><tbody>${risk.slice(0, 15).map(o => `<tr><td>${esc(o.m.name)}</td><td>${esc(o.c.name)}</td><td class="num"><span class="pill bad">${fmt(o.avg, 1)}</span></td><td class="num">${o.low}/${o.vs.length}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">🎉 Tidak ada murid dengan rata-rata di bawah KKTP.</p>'}
          <p class="small muted">Gunakan tombol <b>🔁 Remedial & Pengayaan</b> di menu Hasil Ujian untuk menindaklanjuti.</p></div>
      </div>
      <div class="card"><div class="card-head"><h3>👩‍🏫 Aktivitas Guru</h3></div>
        ${Object.keys(tg).length ? `<div class="table-wrap"><table><thead><tr><th>Guru</th><th class="num">Asesmen</th><th class="num">Kelengkapan nilai</th><th>Terakhir</th></tr></thead><tbody>${Object.values(tg).sort((p, q) => q.n - p.n).map(o => `<tr><td><b>${esc(o.nm)}</b></td><td class="num">${o.n}</td><td class="num">${o.total ? `<span class="pill ${o.filled === o.total ? 'ok' : 'warn'}">${Math.round(o.filled / o.total * 100)}%</span>` : '–'}</td><td class="small">${o.last ? tgl(o.last) : '–'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Belum ada asesmen.</p>'}
      </div>
      <div class="btns no-print"><button class="btn ghost" data-act="ks-print">🖨 Cetak ringkasan</button></div>`;
    return { html, actions: { 'ks-print': () => window.print() } };
  }
  /* ================= Presensi harian, jurnal mengajar, cetak rapor (v5.30) ================= */
  const pad2 = n => String(n).padStart(2, '0');
  const ymd = d => { const z = d instanceof Date ? d : new Date(d); return z.getFullYear() + '-' + pad2(z.getMonth() + 1) + '-' + pad2(z.getDate()); };
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const tglPanjang = d => { const z = new Date(d + 'T00:00:00'); return HARI[z.getDay()] + ', ' + z.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const PR = { H: ['Hadir', 'ok'], S: ['Sakit', 'warn'], I: ['Izin', 'pri'], A: ['Alpa', 'bad'] };
  const prId = (cid, date) => 'pr_' + cid + '_' + date.replace(/-/g, '');
  const prDoc = (cid, date, make) => { const s = st(); let d = s.presensi.find(x => x.id === prId(cid, date)); if (!d && make) { d = { id: prId(cid, date), classId: cid, date, marks: {}, notes: {} }; s.presensi.push(d); } return d; };
  /** Rentang tanggal semester aktif: ganjil Juli–Desember, genap Januari–Juni */
  function semRange(sett) {
    const y = parseInt(String(sett.tahunAjaran || '').slice(0, 4), 10) || new Date().getFullYear();
    return sett.semester === 'genap' ? [(y + 1) + '-01-01', (y + 1) + '-06-30'] : [y + '-07-01', y + '-12-31'];
  }
  /** Rekap kehadiran murid dalam rentang tanggal: {S, I, A, H, hari} */
  function attendanceOf(cid, sid, from, to) {
    const r = { H: 0, S: 0, I: 0, A: 0, hari: 0 };
    st().presensi.forEach(d => { if (d.classId !== cid || d.date < from || d.date > to) return; r.hari++; const m = (d.marks || {})[sid]; if (m && r[m] !== undefined) r[m]++; });
    return r;
  }
  function printSheet(html) {
    let el = document.getElementById('print-sheet'); if (!el) { el = document.createElement('div'); el.id = 'print-sheet'; document.body.appendChild(el); }
    el.innerHTML = html; document.body.classList.add('print-cards');
    const done = () => { el.remove(); document.body.classList.remove('print-cards'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done); setTimeout(() => window.print(), 120);
  }
  function kopHTML(title, sub) {
    const s = st(), K = Object.assign(kartuDefaults(s), s.settings.kartu || {});
    return `<div class="ab-kop">${K.logo ? `<img class="ab-logo" src="${K.logo}" alt="">` : ''}<div style="flex:1;text-align:center"><div style="font-size:15pt;font-weight:700">${esc(s.settings.schoolName || '')}</div><div style="font-size:12pt;font-weight:700;margin-top:1mm">${esc(title)}</div>${sub ? `<div style="font-size:10pt">${sub}</div>` : ''}</div></div>`;
  }
  let prState = { tab: 'harian', date: ymd(new Date()), month: ymd(new Date()).slice(0, 7) };
  function viewPresensi() {
    setTitle('🗓️ Presensi Harian', 'Catat kehadiran murid setiap hari — ketuk H/S/I/A atau pindai QR kartu murid. Rekap otomatis masuk ke rapor.');
    renderCtx(false);
    const s = st();
    if (!s.classes.length) return { html: '<div class="card empty">Buat kelas & murid dulu di menu <a href="#/data">Kelas, Murid & Mapel</a>.</div>' };
    const cls = S.cls(prState.cls) || S.cls(s.ui.classId) || s.classes[0]; prState.cls = cls.id;
    const head = `<div class="card pr-bar no-print"><label class="field"><span>Kelas</span><select id="pr-cls">${s.classes.map(c => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${esc(c.name)} (${c.students.length})</option>`).join('')}</select></label>
      ${prState.tab === 'harian' ? `<label class="field"><span>Tanggal</span><input type="date" id="pr-date" value="${prState.date}"></label>` : `<label class="field"><span>Bulan</span><input type="month" id="pr-month" value="${prState.month}"></label>`}
      <div class="tabs" style="margin:0 0 0 auto"><button class="${prState.tab === 'harian' ? 'on' : ''}" data-act="pr-tab" data-t="harian">📝 Harian</button><button class="${prState.tab === 'rekap' ? 'on' : ''}" data-act="pr-tab" data-t="rekap">📊 Rekap Bulanan</button></div></div>`;
    let body = '';
    if (prState.tab === 'harian') {
      const d = prDoc(cls.id, prState.date), marks = d ? d.marks : {}, notes = d ? d.notes || {} : {};
      const cnt = { H: 0, S: 0, I: 0, A: 0 }; cls.students.forEach(m => { if (marks[m.id]) cnt[marks[m.id]]++; });
      const belum = cls.students.length - Object.values(cnt).reduce((a, b) => a + b, 0);
      const z = new Date(prState.date + 'T00:00:00'), libur = z.getDay() === 0;
      body = `<div class="card"><div class="card-head"><h3>${esc(cls.name)} · ${tglPanjang(prState.date)}</h3>
          <div class="btns">${Object.keys(PR).map(k => `<span class="pill ${PR[k][1]}">${PR[k][0]} ${cnt[k]}</span>`).join('')}<span class="pill">${belum ? 'Belum diisi ' + belum : '✔ Lengkap'}</span></div></div>
        ${libur ? '<div class="note warn" style="margin-bottom:10px">Hari Minggu — pastikan tanggalnya benar.</div>' : ''}
        <div class="btns" style="margin-bottom:12px"><button class="btn ok" data-act="pr-all">✔ Semua Hadir</button><button class="btn soft" data-act="pr-scan">📷 Pindai QR Kartu</button><button class="btn ghost" data-act="pr-prev">← Hari sebelumnya</button><button class="btn ghost" data-act="pr-next">Hari berikutnya →</button>${d ? '<button class="btn ghost" data-act="pr-clear">🗑 Kosongkan</button>' : ''}</div>
        <div class="table-wrap"><table class="pr-table"><thead><tr><th class="num">No</th><th>Nama</th><th>NIS</th><th>Kehadiran</th><th>Keterangan</th></tr></thead><tbody>
        ${cls.students.map((m, i) => `<tr data-sid="${m.id}"><td class="num">${i + 1}</td><td><b>${esc(m.name)}</b></td><td class="small muted">${esc(m.nis || '')}</td>
          <td><div class="pr-btns">${Object.keys(PR).map(k => `<button class="pr-b ${k}${marks[m.id] === k ? ' on' : ''}" data-act="pr-mark" data-sid="${m.id}" data-k="${k}" title="${PR[k][0]}">${k}</button>`).join('')}</div></td>
          <td><input class="pr-note" data-note-sid="${m.id}" value="${esc(notes[m.id] || '')}" placeholder="${marks[m.id] && marks[m.id] !== 'H' ? 'mis. surat dokter' : ''}"></td></tr>`).join('')}
        </tbody></table></div><p class="small muted">Tersimpan otomatis. Tips: cetak <a href="#/kartu">Kartu Ujian</a> dengan QR, lalu murid cukup memindai kartunya di HP/laptop guru.</p></div>`;
    } else {
      const [Y, M] = prState.month.split('-').map(Number), days = new Date(Y, M, 0).getDate();
      const docs = s.presensi.filter(d => d.classId === cls.id && d.date.slice(0, 7) === prState.month).sort((a, b) => a.date.localeCompare(b.date));
      const dset = docs.map(d => d.date);
      const rows = cls.students.map(m => { const c = { H: 0, S: 0, I: 0, A: 0 }; docs.forEach(d => { const k = (d.marks || {})[m.id]; if (k) c[k]++; }); return { m, c }; });
      const bulan = new Date(Y, M - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
      body = `<div class="card"><div class="card-head"><h3>Rekap ${esc(cls.name)} · ${bulan}</h3><div class="btns"><span class="pill">${docs.length} hari efektif</span><button class="btn soft sm" data-act="pr-xls">⬇ Excel</button><button class="btn ghost sm" data-act="pr-print">🖨 Cetak</button></div></div>
        ${docs.length ? `<div class="table-wrap"><table class="pr-rekap" id="pr-rekap"><thead><tr><th>No</th><th>Nama</th>${Array.from({ length: days }, (_, k) => { const dd = Y + '-' + pad2(M) + '-' + pad2(k + 1); return `<th class="${dset.indexOf(dd) >= 0 ? '' : 'off'}">${k + 1}</th>`; }).join('')}<th>H</th><th>S</th><th>I</th><th>A</th><th>% Hadir</th></tr></thead><tbody>
          ${rows.map((r, i) => `<tr><td>${i + 1}</td><td class="nm">${esc(r.m.name)}</td>${Array.from({ length: days }, (_, k) => { const dd = Y + '-' + pad2(M) + '-' + pad2(k + 1), d = docs.find(x => x.date === dd), v = d ? (d.marks || {})[r.m.id] || '' : ''; return `<td class="pr-c ${v}">${v === 'H' ? '•' : v}</td>`; }).join('')}<td>${r.c.H}</td><td>${r.c.S}</td><td>${r.c.I}</td><td>${r.c.A}</td><td><b>${docs.length ? Math.round(r.c.H / docs.length * 100) : 0}%</b></td></tr>`).join('')}
          </tbody></table></div>` : '<div class="empty">Belum ada presensi di bulan ini.</div>'}</div>`;
    }
    const setMark = (sid, k) => { const d = prDoc(cls.id, prState.date, true); if (d.marks[sid] === k) delete d.marks[sid]; else d.marks[sid] = k; d.by = (S.user || {}).name || ''; S.save(); keepScroll(); };
    return {
      html: head + body,
      mount(v) {
        const c = $('#pr-cls', v); if (c) c.onchange = () => { prState.cls = c.value; route(); };
        const dt = $('#pr-date', v); if (dt) dt.onchange = () => { prState.date = dt.value || ymd(new Date()); route(); };
        const mo = $('#pr-month', v); if (mo) mo.onchange = () => { prState.month = mo.value; route(); };
        $$('[data-note-sid]', v).forEach(inp => inp.addEventListener('change', () => { const d = prDoc(cls.id, prState.date, true); d.notes = d.notes || {}; if (inp.value.trim()) d.notes[inp.dataset.noteSid] = inp.value.trim(); else delete d.notes[inp.dataset.noteSid]; S.save(); }));
      },
      actions: {
        'pr-tab': el => { prState.tab = el.dataset.t; route(); },
        'pr-mark': el => setMark(el.dataset.sid, el.dataset.k),
        'pr-all': () => { const d = prDoc(cls.id, prState.date, true); cls.students.forEach(m => { if (!d.marks[m.id]) d.marks[m.id] = 'H'; }); S.save(); keepScroll(); toast('Murid yang belum diisi ditandai Hadir.'); },
        'pr-clear': async () => { if (!await confirmBox('Kosongkan presensi tanggal ini?', 'Kosongkan')) return; const s2 = st(); s2.presensi = s2.presensi.filter(x => x.id !== prId(cls.id, prState.date)); S.save(); route(); },
        'pr-prev': () => { const z = new Date(prState.date + 'T00:00:00'); z.setDate(z.getDate() - 1); prState.date = ymd(z); route(); },
        'pr-next': () => { const z = new Date(prState.date + 'T00:00:00'); z.setDate(z.getDate() + 1); prState.date = ymd(z); route(); },
        'pr-scan': () => qrScanModal(cls, code => {
          const t = String(code || '').trim(); let key = t;
          try { const u = new URL(t); key = u.searchParams.get('nama') || u.searchParams.get('nis') || u.searchParams.get('id') || t; } catch (e) { /* bukan URL */ }
          key = key.replace(/^(SISWA|NIS|S):/i, '').trim().toLowerCase();
          const m = cls.students.find(x => x.id.toLowerCase() === key || (x.nis && x.nis.toLowerCase() === key) || (x.nisn && String(x.nisn).toLowerCase() === key) || x.name.toLowerCase() === key);
          if (!m) return { ok: false, msg: 'Tidak dikenali di kelas ' + cls.name + ': ' + t.slice(0, 40) };
          const d = prDoc(cls.id, prState.date, true); const was = d.marks[m.id]; d.marks[m.id] = 'H'; S.save();
          return { ok: true, msg: (was === 'H' ? 'Sudah hadir: ' : '✔ Hadir: ') + m.name, dup: was === 'H' };
        }, () => route()),
        'pr-xls': () => exportTable($('#pr-rekap'), 'Presensi_' + cls.name + '_' + prState.month),
        'pr-print': () => { const t = $('#pr-rekap'); if (!t) return; printSheet(`<div class="ab-page pr-page">${kopHTML('REKAP PRESENSI MURID', 'Kelas ' + esc(cls.name) + ' · ' + esc(new Date(prState.month + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })))}<div style="margin-top:4mm">${t.outerHTML}</div><p style="font-size:8pt">• = hadir, S = sakit, I = izin, A = alpa. Kolom abu-abu = tidak ada presensi.</p></div>`); }
      }
    };
  }
  /** Pemindai QR kamera: BarcodeDetector bila ada, selain itu jsQR (lib/jsqr). onCode(text) → {ok,msg,dup} */
  function qrScanModal(cls, onCode, onClose) {
    const m = modal(`<h2>📷 Pindai QR Kartu Murid</h2><p class="small muted" style="margin-top:0">Arahkan kartu murid ke kamera. Murid yang terbaca otomatis ditandai <b>Hadir</b>. Kelas: <b>${esc(cls.name)}</b></p>
      <div class="qr-cam"><video id="qr-v" playsinline muted></video><div class="qr-frame"></div><div class="qr-msg" id="qr-msg">Menyalakan kamera…</div></div>
      <div class="row" style="margin-top:10px"><label class="field" style="flex:1"><span>…atau ketik NIS / nama lalu Enter</span><input id="qr-man" autocomplete="off"></label></div>
      <div id="qr-log" class="qr-log"></div>
      <div class="foot"><button class="btn" data-close>Selesai</button></div>`, { noFocus: true, sticky: true });
    let stream = null, stop = false, last = '', lastAt = 0, det = null;
    const v = $('#qr-v', m), msg = $('#qr-msg', m), logEl = $('#qr-log', m);
    const beep = ok => { try { const ac = new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = ok ? 880 : 220; g.gain.value = .12; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + (ok ? .12 : .3)); } catch (e) { /* */ } };
    const handle = text => {
      if (!text || (text === last && Date.now() - lastAt < 2500)) return; last = text; lastAt = Date.now();
      const r = onCode(text) || {}; beep(r.ok && !r.dup);
      msg.textContent = r.msg || ''; msg.className = 'qr-msg ' + (r.ok ? 'ok' : 'bad');
      logEl.insertAdjacentHTML('afterbegin', `<div class="${r.ok ? 'ok' : 'bad'}">${new Date().toLocaleTimeString('id-ID')} · ${esc(r.msg || '')}</div>`);
    };
    $('#qr-man', m).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); last = ''; handle(e.target.value.trim()); e.target.value = ''; } };
    const cleanup = () => { stop = true; if (stream) stream.getTracks().forEach(t => t.stop()); };
    const obs = new MutationObserver(() => { if (!document.body.contains(m)) { cleanup(); obs.disconnect(); if (onClose) onClose(); } });
    obs.observe(document.getElementById('modal-root'), { childList: true });
    (async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Kamera tidak tersedia di peramban ini.');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        v.srcObject = stream; await v.play(); msg.textContent = 'Arahkan QR ke dalam kotak';
        if ('BarcodeDetector' in window) { try { det = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; } }
        if (!det && !window.jsQR) await loadScript('lib/jsqr/jsQR.js');
        const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
        const tick = async () => {
          if (stop) return;
          try {
            if (v.readyState >= 2) {
              if (det) { const r = await det.detect(v); if (r && r[0]) handle(r[0].rawValue); }
              else { const w = 480, h = Math.round(v.videoHeight / v.videoWidth * w) || 360; cv.width = w; cv.height = h; g.drawImage(v, 0, 0, w, h); const c = window.jsQR(g.getImageData(0, 0, w, h).data, w, h); if (c) handle(c.data); }
            }
          } catch (e) { /* bingkai berikutnya */ }
          setTimeout(tick, 220);
        };
        tick();
      } catch (e) { msg.textContent = (e && e.name === 'NotAllowedError') ? 'Izin kamera ditolak. Ketik NIS/nama di bawah.' : (e.message || 'Kamera tidak bisa dibuka.') + ' Ketik NIS/nama di bawah.'; msg.className = 'qr-msg bad'; }
    })();
    window.__qrHandle = handle; // untuk pengujian
  }

  /* ---- Jurnal mengajar ---- */
  let jrState = { month: ymd(new Date()).slice(0, 7), mine: true };
  /* ================= Portal Orang Tua + kirim WhatsApp (v5.32) ================= */
  const otState = { cls: '', tpl: 'rekap', asm: '', free: 'Yth. Bapak/Ibu orang tua/wali {nama},\n\n', links: {}, linksCls: '' };
  const waNum = v => { let d = String(v || '').replace(/\D/g, ''); if (!d) return ''; if (d.startsWith('0')) d = '62' + d.slice(1); else if (d.startsWith('8')) d = '62' + d; return d.length >= 10 ? d : ''; };
  const portalUrl = tok => location.origin + location.pathname.replace(/[^/]*$/, '') + 'ortu.html#' + tok;
  /* ---------- Pengumuman & Diskusi kelas ---------- */
  let kabarPoll = null, kabarNew = 0, kabarChecked = 0;
  const kbState = { cls: '', filter: 'semua' };
  const kbSeenKey = () => 'kabar-seen-' + ((S.user || {}).id || 0);
  const kbSeen = () => { let o = null; try { o = JSON.parse(localStorage.getItem(kbSeenKey()) || 'null'); } catch (e) { /* */ } if (!o || typeof o !== 'object') { o = { '*': Date.now() }; localStorage.setItem(kbSeenKey(), JSON.stringify(o)); } return o; };
  const kbBaru = () => S.api('lms/kabar/baru?seen=' + encodeURIComponent(JSON.stringify(kbSeen())));
  const kbRich = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener nofollow">$1</a>').replace(/\n/g, '<br>');
  const kbAgo = ms => { const d = (Date.now() - ms) / 60000; return d < 1 ? 'baru saja' : d < 60 ? Math.floor(d) + ' menit lalu' : d < 1440 ? Math.floor(d / 60) + ' jam lalu' : new Date(ms).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  /** cek tulisan siswa baru (paling sering tiap 90 detik) → lencana di menu */
  async function kabarCheck(force) {
    if (S.mode !== 'server' || !S.user || S.user.super) return;
    if (!force && Date.now() - kabarChecked < 90000) return; kabarChecked = Date.now();
    try { const r = await kbBaru(); const n = r.total || 0; if (n !== kabarNew) { kabarNew = n; renderNav(location.hash.replace(/^#\/?/, '')); } } catch (e) { /* abaikan */ }
  }
  function viewKabar() {
    setTitle('📢 Pengumuman & Diskusi', 'Umumkan info ke kelas, jawab pertanyaan siswa, dan pantau diskusi — tampil di Kelas Online siswa & Portal Orang Tua');
    renderCtx(false);
    const s = st();
    if (!s.classes.length) return { html: needSetup() };
    if (!S.cls(kbState.cls)) kbState.cls = S.cls(s.ui.lmsClass) ? s.ui.lmsClass : s.classes[0].id;
    const cls = S.cls(kbState.cls);
    let data = { posts: [], me: '' }, byClass = {};
    const html = `
      <div class="card"><div class="field" style="margin:0"><span>Kelas</span><div class="pz-nums" id="kb-cls">${s.classes.map(c => `<button class="btn ${c.id === cls.id ? '' : 'soft'} sm" data-act="kb-cls" data-id="${c.id}">${esc(c.name)}<i class="kb-cnt" data-cnt="${c.id}"></i></button>`).join('')}</div></div></div>
      <div class="kb-grid">
        <div class="card kb-compose"><h3 style="margin:0 0 10px">✍️ Tulis untuk kelas</h3>
          <div class="kb-seg kb-kind"><button class="on" data-kk="1">📢 Pengumuman</button><button data-kk="0">💬 Ajak diskusi</button></div>
          <textarea id="kb-body" maxlength="3000" placeholder="mis. Besok, Senin 8 Desember, ulangan Bab 3. Jangan lupa bawa kalkulator 🙂"></textarea>
          <div class="kb-tpl">${['📅 Besok ulangan ', '📝 Jangan lupa kumpulkan tugas ', '📚 Materi baru sudah terbit di Kelas Online: ', '🎉 Selamat! Nilai kelas kita bagus sekali '].map(t => `<button class="kb-chip" data-tpl="${esc(t)}">${esc(t.trim())}</button>`).join('')}</div>
          <div class="field" style="margin:10px 0 6px"><span>Kirim ke kelas</span><div class="pz-nums">${s.classes.map(c => `<label class="pz-num"><input type="checkbox" value="${c.id}" data-kbc ${c.id === cls.id ? 'checked' : ''}><span style="padding:0 10px">${esc(c.name)}</span></label>`).join('')}</div></div>
          <label class="small kb-chk"><input type="checkbox" id="kb-pin"> 📌 Sematkan di paling atas</label>
          <label class="small kb-chk"><input type="checkbox" id="kb-wa"> 💬 Setelah terkirim, bagikan juga ke grup WhatsApp</label>
          <div class="btns" style="margin-top:10px"><button class="btn" data-act="kb-send">📤 Kirim</button></div>
          <label class="switch-row kb-set"><input type="checkbox" id="kb-open" ${cls.diskusiOff ? '' : 'checked'}><span class="sw"></span><span><b>Siswa ${esc(cls.name)} boleh bertanya & membalas</b><small>Matikan bila ingin pengumuman satu arah saja.</small></span></label>
          <p class="small muted" style="margin:10px 0 0">📍 Pengumuman tampil di <b>Kelas Online siswa</b> dan <b>Portal Orang Tua</b>. Kata kasar otomatis disamarkan.</p>
        </div>
        <div class="card"><div class="card-head"><h3>🗂️ ${esc(cls.name)}</h3><div class="kb-seg" id="kb-f">${[['semua', 'Semua'], ['ann', '📢 Pengumuman'], ['siswa', '💬 Dari siswa'], ['item', '📘 Di materi/tugas']].map(([k, l]) => `<button class="${kbState.filter === k ? 'on' : ''}" data-kf="${k}">${l}</button>`).join('')}</div></div>
          <div id="kb-feed" class="kb-list"><p class="muted">Memuat…</p></div></div>
      </div>`;
    let kind = 1;
    const itemTitle = id => { const it = (s.lmsItems || []).find(x => x.id === id); return it ? (it.kind === 'tugas' ? '📝 ' : '📘 ') + it.title : '📘 Materi/tugas (dihapus)'; };
    const canDel = p => p.by === 'siswa' || p.authorId === data.me || (S.user && S.user.role === 'admin');
    const post = (p, child) => `<div class="kb-post ${child ? 'kb-rep' : ''} ${p.announce ? 'ann' : ''} ${p.pinned ? 'pin' : ''} ${p.hidden ? 'hid' : ''} ${p.by}">
      <span class="kb-av ${p.by}">${p.by === 'guru' ? '👩‍🏫' : esc((p.name || '?').charAt(0).toUpperCase())}</span><div class="kb-b">
      <div class="kb-h"><b>${esc(p.name)}</b>${p.by === 'guru' ? '<span class="kb-tag g">Guru</span>' : '<span class="kb-tag">Siswa</span>'}${p.pinned ? '<span class="kb-tag pin">📌 Disematkan</span>' : ''}${p.announce ? '<span class="kb-tag ann">📢 Pengumuman</span>' : ''}${p.hidden ? '<span class="kb-tag hid">🙈 Disembunyikan</span>' : ''}${!child && p.itemId ? `<span class="kb-tag">${esc(itemTitle(p.itemId))}</span>` : ''}<small>${kbAgo(p.at)}${p.edited ? ' · diubah' : ''}</small>
        <span class="kb-tools">${!child ? `<button class="kb-x" data-kp="${p.pinned ? 'unpin' : 'pin'}" data-id="${p.id}" title="${p.pinned ? 'Lepas sematan' : 'Sematkan'}">📌</button>` : ''}${p.by === 'guru' && p.authorId === data.me ? `<button class="kb-x" data-ke="${p.id}" title="Ubah">✏️</button>` : ''}${p.by === 'siswa' ? `<button class="kb-x" data-kp="${p.hidden ? 'show' : 'hide'}" data-id="${p.id}" title="${p.hidden ? 'Tampilkan lagi' : 'Sembunyikan dari siswa'}">${p.hidden ? '👁' : '🙈'}</button>` : ''}${canDel(p) ? `<button class="kb-x" data-kp="hapus" data-id="${p.id}" title="Hapus">🗑</button>` : ''}</span></div>
      <div class="kb-txt" data-txt="${p.id}">${kbRich(p.body)}</div>
      ${!child ? `${(p.replies || []).map(r => post(r, true)).join('')}<button class="kb-reply" data-kr="${p.id}">↩ Balas${p.replies.length ? ' · ' + p.replies.length : ''}</button><form class="kb-rf hidden" data-krf="${p.id}"><textarea maxlength="3000" rows="2" placeholder="Tulis balasan…"></textarea><button class="btn sm">Kirim</button></form>` : ''}</div></div>`;
    const drawFeed = () => {
      const box = $('#kb-feed'); if (!box) return;
      const f = kbState.filter;
      const list = data.posts.filter(p => f === 'semua' ? true : f === 'ann' ? p.announce : f === 'siswa' ? (p.by === 'siswa' || p.replies.some(r => r.by === 'siswa')) && !p.itemId : !!p.itemId);
      const waiting = data.posts.filter(p => p.by === 'siswa' && !p.hidden && !p.replies.some(r => r.by === 'guru')).length;
      box.innerHTML = (waiting ? `<div class="note warn small" style="margin:0">❓ <b>${waiting} pertanyaan siswa</b> belum dibalas guru.</div>` : '') + (list.length ? list.map(p => post(p)).join('') : `<div class="empty" style="padding:26px 10px"><div style="font-size:2.4rem">💬</div><p>Belum ada ${f === 'ann' ? 'pengumuman' : f === 'item' ? 'tanya-jawab di materi/tugas' : 'tulisan'} di kelas ini.</p><p class="small muted">Tulis pengumuman pertama di sebelah kiri. Siswa membacanya di Kelas Online, orang tua di Portal Orang Tua.</p></div>`);
      $$('[data-kr]', box).forEach(b => b.onclick = () => { const fm = $(`[data-krf="${b.dataset.kr}"]`, box); fm.classList.toggle('hidden'); $('textarea', fm).focus(); });
      $$('[data-krf]', box).forEach(fm => fm.onsubmit = async e => {
        e.preventDefault(); const body = $('textarea', fm).value.trim(); if (!body) return;
        try { await S.api('lms/kabar', { body: { parentId: +fm.dataset.krf, body } }); toast('Balasan terkirim.'); load(); } catch (er) { toast(er.message, 'bad'); }
      });
      $$('[data-kp]', box).forEach(b => b.onclick = async () => {
        if (b.dataset.kp === 'hapus' && !await confirmBox('Hapus tulisan ini beserta semua balasannya?', 'Hapus')) return;
        try { await S.api('lms/kabar/' + b.dataset.id, { body: { act: b.dataset.kp } }); load(); } catch (er) { toast(er.message, 'bad'); }
      });
      $$('[data-ke]', box).forEach(b => b.onclick = async () => {
        const p = data.posts.flatMap(x => [x].concat(x.replies)).find(x => x.id === +b.dataset.ke); if (!p) return;
        const m = modal(`<h2>✏️ Ubah tulisan</h2><textarea id="kb-ed" style="min-height:140px;width:100%">${esc(p.body)}</textarea><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="kb-ed-ok">💾 Simpan</button></div>`);
        $('#kb-ed-ok', m).onclick = async () => { try { await S.api('lms/kabar/' + p.id, { body: { act: 'edit', body: $('#kb-ed', m).value } }); closeModal(); load(); } catch (er) { toast(er.message, 'bad'); } };
      });
    };
    const drawCounts = () => $$('[data-cnt]').forEach(i => { const n = byClass[i.dataset.cnt] || 0; i.textContent = n ? n : ''; i.classList.toggle('on', !!n); });
    async function load() {
      try { data = await S.api('lms/kabar?classId=' + encodeURIComponent(cls.id)); drawFeed(); } catch (e) { const b = $('#kb-feed'); if (b) b.innerHTML = `<p class="muted">${esc(e.message)}</p>`; }
      try { const r = await kbBaru(); byClass = r.byClass || {}; drawCounts(); kabarNew = r.total || 0; renderNav(location.hash.replace(/^#\/?/, '')); } catch (e) { /* */ }
    }
    const markSeen = () => { const o = kbSeen(); o[cls.id] = data.now || Date.now(); localStorage.setItem(kbSeenKey(), JSON.stringify(o)); }; // kelas yang sedang dibuka dianggap sudah dibaca
    return {
      html,
      async mount(v) {
        $$('[data-kk]', v).forEach(b => b.onclick = () => { kind = +b.dataset.kk; $$('[data-kk]', v).forEach(x => x.classList.toggle('on', x === b)); $('#kb-body').placeholder = kind ? 'mis. Besok, Senin 8 Desember, ulangan Bab 3. Jangan lupa bawa kalkulator 🙂' : 'mis. Menurut kalian, apa manfaat fotosintesis bagi manusia? Tulis pendapatmu 👇'; });
        $$('[data-tpl]', v).forEach(b => b.onclick = () => { const t = $('#kb-body'); t.value = b.dataset.tpl + t.value; t.focus(); });
        $$('[data-kf]', v).forEach(b => b.onclick = () => { kbState.filter = b.dataset.kf; $$('[data-kf]', v).forEach(x => x.classList.toggle('on', x === b)); drawFeed(); });
        $('#kb-open', v).onchange = e => { cls.diskusiOff = !e.target.checked; S.save(); toast(e.target.checked ? 'Siswa bisa bertanya & membalas.' : 'Diskusi ditutup — siswa hanya membaca.'); };
        await load(); markSeen(); await load();
        clearInterval(kabarPoll); kabarPoll = setInterval(async () => { if (!$('#kb-body') || document.hidden) return; if (!document.activeElement || document.activeElement.tagName !== 'TEXTAREA') { await load(); markSeen(); } }, 20000);
      },
      actions: {
        'kb-cls': el => { kbState.cls = el.dataset.id; route(); },
        'kb-send': async el => {
          const body = $('#kb-body').value.trim(); if (!body) return toast('Tulis isinya dulu.', 'bad');
          const classIds = $$('[data-kbc]:checked').map(x => x.value); if (!classIds.length) return toast('Centang minimal satu kelas.', 'bad');
          el.disabled = true;
          try {
            await S.api('lms/kabar', { body: { classIds, body, announce: !!kind, pinned: $('#kb-pin').checked } });
            toast(kind ? `Pengumuman terkirim ke ${classIds.length} kelas.` : 'Diskusi dimulai.');
            if ($('#kb-wa').checked) window.open('https://wa.me/?text=' + encodeURIComponent((kind ? '📢 *Pengumuman*\n' : '💬 ') + body + '\n\n— ' + ((S.user || {}).name || '')), '_blank');
            $('#kb-body').value = ''; $('#kb-pin').checked = false; load();
          } catch (e) { toast(e.message, 'bad'); }
          el.disabled = false;
        }
      }
    };
  }

  /* ---------- Poin, lencana & papan juara ---------- */
  const ptState = { cls: '' };
  /* ================= Jadwal & Kalender Ujian (v5.37) ================= */
  const JD_JENIS = [['harian', 'Sumatif Harian', '#0ea5e9'], ['sts', 'Sumatif Tengah Semester', '#8b5cf6'], ['sas', 'Sumatif Akhir Semester', '#ef4444'], ['sat', 'Sumatif Akhir Tahun', '#f97316'], ['anbk', 'Simulasi ANBK', '#10b981'], ['praktik', 'Ujian Praktik', '#eab308'], ['lain', 'Lainnya', '#64748b']];
  const jdJenis = k => JD_JENIS.find(x => x[0] === k) || JD_JENIS[JD_JENIS.length - 1];
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  let jdState = { month: null, cls: '' };
  const jdSort = (a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''));
  const jdCls = j => (j.classIds || []).map(id => (S.cls(id) || {}).name).filter(Boolean).join(', ') || 'Semua kelas';
  const jdMapel = j => (S.subj(j.subjectId) || {}).name || '';
  const jdTime = j => (j.start || '') + (j.end ? '–' + j.end : '');
  /** Kartu "ujian terdekat" untuk Beranda. */
  /* ---------- Projek P5 & Kokurikuler (v5.38) ---------- */
  const PJ_LV = [
    ['BB', 'Belum Berkembang', '#ef4444', 'Murid masih membutuhkan bimbingan dalam mengembangkan perilaku/kemampuan ini.'],
    ['MB', 'Mulai Berkembang', '#f59e0b', 'Murid mulai mengembangkan kemampuan ini, tetapi belum konsisten.'],
    ['BSH', 'Berkembang Sesuai Harapan', '#10b981', 'Murid sudah mengembangkan kemampuan ini dan menunjukkannya secara konsisten.'],
    ['SB', 'Sangat Berkembang', '#3b82f6', 'Murid mengembangkan kemampuan ini melampaui harapan.']
  ];
  const PJ_LVK = Object.fromEntries(PJ_LV.map((x, i) => [x[0], i]));
  const PJ_P5 = [
    { k: 'iman', n: 'Beriman, Bertakwa kepada Tuhan YME, dan Berakhlak Mulia', c: '#0ea5e9', el: [
      ['Akhlak beragama', ['Mengenal dan mencintai Tuhan Yang Maha Esa', 'Pemahaman agama/kepercayaan', 'Pelaksanaan ritual ibadah']],
      ['Akhlak pribadi', ['Integritas', 'Merawat diri secara fisik, mental, dan spiritual']],
      ['Akhlak kepada manusia', ['Mengutamakan persamaan dengan orang lain dan menghargai perbedaan', 'Berempati kepada orang lain']],
      ['Akhlak kepada alam', ['Memahami keterhubungan ekosistem bumi', 'Menjaga lingkungan alam sekitar']],
      ['Akhlak bernegara', ['Melaksanakan hak dan kewajiban sebagai warga negara Indonesia']]] },
    { k: 'bineka', n: 'Berkebinekaan Global', c: '#8b5cf6', el: [
      ['Mengenal dan menghargai budaya', ['Mendalami budaya dan identitas budaya', 'Mengeksplorasi dan membandingkan pengetahuan budaya, kepercayaan, serta praktiknya', 'Menumbuhkan rasa menghormati terhadap keanekaragaman budaya']],
      ['Komunikasi dan interaksi antarbudaya', ['Berkomunikasi antarbudaya', 'Mempertimbangkan dan menumbuhkan berbagai perspektif']],
      ['Refleksi dan tanggung jawab terhadap pengalaman kebinekaan', ['Refleksi terhadap pengalaman kebinekaan', 'Menghilangkan stereotip dan prasangka', 'Menyelaraskan perbedaan budaya']],
      ['Berkeadilan sosial', ['Aktif membangun masyarakat yang inklusif, adil, dan berkelanjutan', 'Berpartisipasi dalam proses pengambilan keputusan bersama', 'Memahami peran individu dalam demokrasi']]] },
    { k: 'gotong', n: 'Bergotong Royong', c: '#f97316', el: [
      ['Kolaborasi', ['Kerja sama', 'Komunikasi untuk mencapai tujuan bersama', 'Saling-ketergantungan positif', 'Koordinasi sosial']],
      ['Kepedulian', ['Tanggap terhadap lingkungan sosial', 'Persepsi sosial']],
      ['Berbagi', ['Berbagi']]] },
    { k: 'mandiri', n: 'Mandiri', c: '#10b981', el: [
      ['Pemahaman diri dan situasi yang dihadapi', ['Mengenali kualitas dan minat diri serta tantangan yang dihadapi', 'Mengembangkan refleksi diri']],
      ['Regulasi diri', ['Regulasi emosi', 'Penetapan tujuan belajar, prestasi, dan pengembangan diri serta rencana strategis untuk mencapainya', 'Menunjukkan inisiatif dan bekerja secara mandiri', 'Mengembangkan pengendalian dan disiplin diri', 'Percaya diri, tangguh (resilient), dan adaptif']]] },
    { k: 'nalar', n: 'Bernalar Kritis', c: '#ef4444', el: [
      ['Memperoleh dan memproses informasi dan gagasan', ['Mengajukan pertanyaan', 'Mengidentifikasi, mengklarifikasi, dan mengolah informasi dan gagasan']],
      ['Menganalisis dan mengevaluasi penalaran dan prosedurnya', ['Menganalisis dan mengevaluasi penalaran dan prosedurnya']],
      ['Refleksi pemikiran dan proses berpikir', ['Merefleksi dan mengevaluasi pemikirannya sendiri']]] },
    { k: 'kreatif', n: 'Kreatif', c: '#eab308', el: [
      ['Menghasilkan gagasan yang orisinal', ['Menghasilkan gagasan yang orisinal']],
      ['Menghasilkan karya dan tindakan yang orisinal', ['Menghasilkan karya dan tindakan yang orisinal']],
      ['Memiliki keluwesan berpikir dalam mencari alternatif solusi permasalahan', ['Memiliki keluwesan berpikir dalam mencari alternatif solusi permasalahan']]] }
  ];
  /* 8 dimensi profil lulusan; indikator hanya usulan — guru bebas mengubah kalimat target */
  const PJ_KK = [
    { k: 'iman', n: 'Keimanan dan Ketakwaan terhadap Tuhan YME', c: '#0ea5e9', el: [['', ['Menjalankan nilai-nilai agama dalam kegiatan', 'Bersikap jujur dan bertanggung jawab', 'Menyayangi sesama dan merawat alam ciptaan Tuhan']]] },
    { k: 'warga', n: 'Kewargaan', c: '#8b5cf6', el: [['', ['Peduli dan berkontribusi pada lingkungan sekitar', 'Menghargai keberagaman dan menaati aturan bersama', 'Menunjukkan rasa cinta tanah air']]] },
    { k: 'nalar', n: 'Penalaran Kritis', c: '#ef4444', el: [['', ['Mengajukan pertanyaan dan mengolah informasi', 'Menganalisis masalah dan menarik kesimpulan', 'Merefleksikan proses berpikirnya']]] },
    { k: 'kreatif', n: 'Kreativitas', c: '#eab308', el: [['', ['Menghasilkan gagasan baru', 'Menghasilkan karya yang orisinal', 'Mencari alternatif solusi masalah']]] },
    { k: 'kolab', n: 'Kolaborasi', c: '#f97316', el: [['', ['Bekerja sama dalam kelompok', 'Berbagi peran dan tanggung jawab', 'Menghargai pendapat teman']]] },
    { k: 'mandiri', n: 'Kemandirian', c: '#10b981', el: [['', ['Mengenali kekuatan dan tantangan diri', 'Menyelesaikan tugas tanpa harus diingatkan', 'Mengelola waktu dan emosi']]] },
    { k: 'sehat', n: 'Kesehatan', c: '#14b8a6', el: [['', ['Menjaga kebersihan dan kesehatan diri', 'Menerapkan pola makan dan hidup sehat', 'Menjaga kesehatan mental dan keselamatan diri']]] },
    { k: 'komunikasi', n: 'Komunikasi', c: '#ec4899', el: [['', ['Menyampaikan gagasan dengan jelas secara lisan dan tulisan', 'Mendengarkan secara aktif', 'Mempresentasikan hasil kegiatan']]] }
  ];
  const PJ_TEMA = {
    p5: ['Gaya Hidup Berkelanjutan', 'Kearifan Lokal', 'Bhinneka Tunggal Ika', 'Bangunlah Jiwa dan Raganya', 'Suara Demokrasi', 'Berekayasa dan Berteknologi untuk Membangun NKRI', 'Kewirausahaan', 'Kebekerjaan'],
    kk: ['Gerakan 7 Kebiasaan Anak Indonesia Hebat', 'Pembelajaran kolaboratif lintas mata pelajaran', 'Lingkungan bersih dan sehat', 'Kewirausahaan', 'Budaya dan kearifan lokal', 'Literasi dan numerasi dalam kehidupan']
  };
  const PJ_KR = { p5: ['Projek P5', 'Projek Penguatan Profil Pelajar Pancasila (Kurikulum Merdeka)'], kk: ['Kokurikuler', 'Kokurikuler — 8 Dimensi Profil Lulusan (Pembelajaran Mendalam)'] };
  const pjCat = kr => kr === 'kk' ? PJ_KK : PJ_P5;
  const pjDim = (kr, k) => pjCat(kr).find(d => d.k === k) || { k, n: k, c: '#64748b', el: [] };
  const pjList = () => st().projek || (st().projek = []);
  const pjStudents = p => (p.classIds || []).flatMap(cid => { const c = S.cls(cid); return c ? c.students.map(m => ({ ...m, cls: c })) : []; });
  const pjProgress = p => { const ms = pjStudents(p), n = ms.length * (p.targets || []).length; if (!n) return 0; let k = 0; ms.forEach(m => (p.targets || []).forEach(t => { if (((p.nilai || {})[m.id] || {})[t.id]) k++; })); return Math.round(k / n * 100); };
  /** kelompokkan target per dimensi (urutan katalog) */
  const pjGroups = p => { const out = []; (p.targets || []).forEach(t => { let g = out.find(x => x.d === t.d); if (!g) out.push(g = { d: t.d, dim: pjDim(p.kerangka, t.d), ts: [] }); g.ts.push(t); }); const ord = pjCat(p.kerangka).map(d => d.k); return out.sort((a, b) => ord.indexOf(a.d) - ord.indexOf(b.d)); };
  /** catatan proses otomatis dari tingkat pencapaian */
  function pjAutoNote(p, m) {
    const nv = (p.nilai || {})[m.id] || {}, first = String(m.name || '').split(' ')[0];
    const per = pjGroups(p).map(g => { const v = g.ts.map(t => PJ_LVK[nv[t.id]]).filter(x => x !== undefined); return { n: g.dim.n.split(',')[0].replace(/ terhadap Tuhan YME| kepada Tuhan YME/, ''), avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }; }).filter(x => x.avg !== null);
    if (!per.length) return '';
    const hi = per.filter(x => x.avg >= 2.5).map(x => x.n.toLowerCase()), ok = per.filter(x => x.avg >= 1.5 && x.avg < 2.5).map(x => x.n.toLowerCase()), lo = per.filter(x => x.avg < 1.5).map(x => x.n.toLowerCase());
    const join = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' dan ' + a[a.length - 1] : a[0];
    let t = `Selama projek "${p.title}", ${first} `;
    const parts = [];
    if (hi.length) parts.push(`menunjukkan perkembangan sangat baik pada dimensi ${join(hi)}`);
    if (ok.length) parts.push(`${hi.length ? 'serta ' : ''}berkembang sesuai harapan pada dimensi ${join(ok)}`);
    t += parts.length ? parts.join(' ') + '.' : 'telah mengikuti seluruh rangkaian kegiatan.';
    if (lo.length) t += ` ${first} masih perlu didampingi untuk mengembangkan ${join(lo)}; dukungan dan latihan di rumah akan sangat membantu.`;
    else t += ` Pertahankan semangat dan terus kembangkan kemampuan ini di kegiatan berikutnya.`;
    return t;
  }

  let pjState = { cls: '' };
  function viewProjek(id) {
    const s = st(), list = pjList();
    if (id) { const p = list.find(x => x.id === id); if (p) return viewProjekNilai(p); }
    setTitle('🌱 Projek P5 & Kokurikuler', 'Rancang projek, nilai perkembangan setiap murid (BB · MB · BSH · SB), dan cetak rapor projek');
    renderCtx(false);
    const cards = list.slice().reverse().map(p => {
      const pr = pjProgress(p), cl = (p.classIds || []).map(c => (S.cls(c) || {}).name).filter(Boolean).join(', ');
      return `<div class="card pj-card tilt"><div class="z1">
        <div class="pj-top"><span class="pill ${p.kerangka === 'kk' ? 'pri' : 'ok'}">${PJ_KR[p.kerangka || 'p5'][0]}</span>${p.tema ? `<span class="small muted">${esc(p.tema)}</span>` : ''}</div>
        <h3 style="margin:8px 0 4px">${esc(p.title)}</h3>
        <div class="small muted">👥 ${esc(cl || 'belum ada kelas')}${p.start ? ` · 📅 ${tgl(p.start)}${p.end ? ' – ' + tgl(p.end) : ''}` : ''}</div>
        <div class="pj-dims">${pjGroups(p).map(g => `<span style="--dc:${g.dim.c}">${esc(g.dim.n.split(',')[0])}</span>`).join('')}</div>
        <div class="pj-prog"><i style="width:${pr}%"></i></div><div class="small muted">${pr}% penilaian terisi · ${(p.targets || []).length} target</div>
        <div class="btns" style="margin-top:12px"><a class="btn sm" href="#/projek/${p.id}">📝 Nilai</a><button class="btn soft sm" data-act="pj-edit" data-id="${p.id}">✏️ Ubah</button><button class="btn ghost sm" data-act="pj-print" data-id="${p.id}">🖨 Rapor</button><button class="btn ghost sm" data-act="pj-dup" data-id="${p.id}" title="Gandakan">⧉</button></div>
      </div></div>`; }).join('');
    const out = {
      html: `<div class="card pj-intro"><div class="pj-intro-ic">🌱</div><div style="flex:1;min-width:240px"><h3 style="margin:0 0 4px">Penilaian projek tanpa ribet</h3>
          <p class="small muted" style="margin:0">Pilih kerangka <b>Projek P5</b> (Kurikulum Merdeka) atau <b>Kokurikuler</b> (8 dimensi profil lulusan). Pilih dimensi & sub-elemen, nilai tiap murid dengan satu ketukan, lalu catatan proses dibuat otomatis untuk rapor.</p></div>
          <div class="btns"><button class="btn" data-act="pj-new">+ Projek Baru</button>${list.length ? '<button class="btn soft" data-act="pj-print">🖨 Cetak Rapor Projek</button>' : ''}</div></div>
        ${list.length ? `<div class="grid g3" style="margin-top:16px">${cards}</div>` : `<div class="card empty" style="margin-top:16px;text-align:center;padding:40px 20px"><div style="font-size:3rem">🌿</div><h3>Belum ada projek</h3><p class="muted">Mulai dengan membuat projek pertama — misalnya "Sekolahku Bebas Sampah" bertema Gaya Hidup Berkelanjutan.</p><button class="btn" data-act="pj-new">+ Buat Projek Pertama</button></div>`}`,
      mount(v) { bindTilt(v); },
      actions: {
        'pj-new': () => pjModal(null),
        'pj-edit': el => pjModal(list.find(x => x.id === el.dataset.id)),
        'pj-print': el => pjPrintModal(el.dataset.id ? list.find(x => x.id === el.dataset.id) : null),
        'pj-dup': el => { const p = list.find(x => x.id === el.dataset.id); const c = JSON.parse(JSON.stringify(p)); c.id = S.uid('pj'); c.title = p.title + ' (salinan)'; c.nilai = {}; c.catatan = {}; c.createdAt = Date.now(); list.push(c); S.save(); route(); toast('Projek digandakan (tanpa nilai).'); }
      }
    };
    return out;
  }

  function pjModal(p0) {
    const s = st(), isNew = !p0;
    const p = p0 ? JSON.parse(JSON.stringify(p0)) : { id: S.uid('pj'), kerangka: 'p5', title: '', tema: '', desc: '', classIds: s.ui.classId ? [s.ui.classId] : [], start: ymd(new Date()), end: '', targets: [], nilai: {}, catatan: {}, createdAt: Date.now() };
    const key = (d, e, sub) => d + '|' + e + '|' + sub;
    let sel = {}; (p.targets || []).forEach(t => { sel[key(t.d, t.e, t.s)] = { id: t.id, t: t.t }; });
    const fase = () => { const c = S.cls(($$('.pj-c:checked', m)[0] || {}).value); return c && c.fase ? c.fase : ''; };
    const dimsHTML = () => pjCat(p.kerangka).map(d => {
      const n = Object.keys(sel).filter(k => k.startsWith(d.k + '|')).length;
      return `<details class="pj-dim" style="--dc:${d.c}" ${n ? 'open' : ''}><summary><span class="pj-dot"></span><b>${esc(d.n)}</b>${n ? `<span class="pill" style="margin-left:auto">${n} dipilih</span>` : ''}</summary>
        ${d.el.map(([e, subs]) => `<div class="pj-el">${e ? `<div class="pj-el-n">${esc(e)}</div>` : ''}${subs.map(sb => { const k = key(d.k, e, sb), on = sel[k]; return `<div class="pj-sub ${on ? 'on' : ''}"><label><input type="checkbox" data-k="${esc(k)}" ${on ? 'checked' : ''}> ${esc(sb)}</label>
          ${on ? `<input class="pj-tt" data-k="${esc(k)}" value="${esc(on.t)}" placeholder="Target capaian (boleh diubah sesuai fase)">` : ''}</div>`; }).join('')}</div>`).join('')}</details>`; }).join('');
    const m = modal(`<h2>${isNew ? '🌱 Projek Baru' : '✏️ Ubah Projek'}</h2>
      <div class="seg pj-kr">${Object.entries(PJ_KR).map(([k, l]) => `<button class="${p.kerangka === k ? 'on' : ''}" data-kr="${k}">${l[0]}</button>`).join('')}</div>
      <p class="small muted" id="pj-krd" style="margin:6px 0 12px">${PJ_KR[p.kerangka][1]}</p>
      <div class="row"><label class="field" style="flex:2"><span>Judul projek *</span><input id="pj-t" value="${esc(p.title)}" placeholder="mis. Sekolahku Bebas Sampah Plastik"></label>
        <label class="field"><span>Tema</span><input id="pj-tema" list="pj-tl" value="${esc(p.tema)}" placeholder="Pilih atau ketik tema"><datalist id="pj-tl"></datalist></label></div>
      <label class="field"><span>Deskripsi singkat (tampil di rapor)</span><textarea id="pj-d" rows="3" placeholder="Apa yang dilakukan murid dalam projek ini dan apa hasil akhirnya?">${esc(p.desc)}</textarea></label>
      <div class="field"><span>Kelas yang mengikuti *</span><div class="pj-cls">${s.classes.map(c => `<label class="chip-check"><input type="checkbox" class="pj-c" value="${c.id}" ${(p.classIds || []).includes(c.id) ? 'checked' : ''}><span>${esc(c.name)}${c.fase ? ' · Fase ' + esc(c.fase) : ''}</span></label>`).join('') || '<span class="small muted">Belum ada kelas — tambahkan di menu Kelas, Murid & Mapel.</span>'}</div></div>
      <div class="row"><label class="field"><span>Mulai</span><input type="date" id="pj-s" value="${esc(p.start || '')}"></label><label class="field"><span>Selesai</span><input type="date" id="pj-e" value="${esc(p.end || '')}"></label></div>
      <h3 style="margin:14px 0 4px">Dimensi & target capaian *</h3>
      <p class="small muted" style="margin:0 0 8px">Disarankan <b>2–4 dimensi</b> dengan 1–3 sub-elemen masing-masing. Kalimat target bisa disesuaikan dengan fase murid.</p>
      <div id="pj-dims" class="pj-dims-box"></div>
      <div class="foot">${isNew ? '' : '<button class="btn danger ghost" id="pj-del" style="margin-right:auto">Hapus</button>'}<button class="btn ghost" data-close>Batal</button><button class="btn" id="pj-ok">Simpan Projek</button></div>`, { wide: true, noFocus: true });
    const draw = () => {
      $('#pj-dims', m).innerHTML = dimsHTML();
      $('#pj-tl', m).innerHTML = PJ_TEMA[p.kerangka].map(t => `<option value="${esc(t)}">`).join('');
      $$('#pj-dims input[type=checkbox]', m).forEach(c => c.onchange = () => { const k = c.dataset.k; if (c.checked) sel[k] = { id: S.uid('t'), t: k.split('|')[2] }; else delete sel[k]; const op = $$('#pj-dims details', m).map(d => d.open); draw(); $$('#pj-dims details', m).forEach((d, i) => { d.open = op[i] || d.open; }); const f = $(`.pj-tt[data-k="${CSS.escape(k)}"]`, m); if (f) f.focus(); });
      $$('#pj-dims .pj-tt', m).forEach(i => i.oninput = () => { sel[i.dataset.k].t = i.value; });
    };
    draw();
    $$('.pj-kr button', m).forEach(b => b.onclick = async () => {
      if (b.dataset.kr === p.kerangka) return;
      if (Object.keys(sel).length && !await confirmBox('Ganti kerangka? Pilihan dimensi yang sudah dicentang akan dikosongkan.', 'Ganti')) return;
      p.kerangka = b.dataset.kr; sel = {}; $$('.pj-kr button', m).forEach(x => x.classList.toggle('on', x === b)); $('#pj-krd', m).textContent = PJ_KR[p.kerangka][1]; draw();
    });
    $('#pj-ok', m).onclick = () => {
      p.title = $('#pj-t', m).value.trim(); p.tema = $('#pj-tema', m).value.trim(); p.desc = $('#pj-d', m).value.trim();
      p.classIds = $$('.pj-c:checked', m).map(x => x.value); p.start = $('#pj-s', m).value; p.end = $('#pj-e', m).value;
      if (!p.title) return toast('Isi judul projek.', 'bad');
      if (!p.classIds.length) return toast('Pilih minimal satu kelas.', 'bad');
      const cat = pjCat(p.kerangka);
      p.targets = Object.entries(sel).map(([k, v]) => { const [d, e, sb] = k.split('|'); return { id: v.id, d, e, s: sb, t: (v.t || sb).trim() }; })
        .sort((a, b) => cat.findIndex(x => x.k === a.d) - cat.findIndex(x => x.k === b.d));
      if (!p.targets.length) return toast('Pilih minimal satu sub-elemen/target.', 'bad');
      p.fase = fase();
      const L = pjList(), i = L.findIndex(x => x.id === p.id); if (i >= 0) L[i] = p; else L.push(p);
      S.save(); closeModal(); toast('Projek disimpan.');
      if (isNew) location.hash = '#/projek/' + p.id; else route();
    };
    if ($('#pj-del', m)) $('#pj-del', m).onclick = async () => { if (!await confirmBox(`Hapus projek "${p.title}" beserta nilainya?`, 'Hapus')) return; st().projek = pjList().filter(x => x.id !== p.id); S.save(); closeModal(); location.hash = '#/projek'; toast('Projek dihapus.'); };
  }

  function viewProjekNilai(p) {
    setTitle('🌱 ' + p.title, `${PJ_KR[p.kerangka || 'p5'][0]}${p.tema ? ' · ' + p.tema : ''} — ketuk kotak untuk mengisi tingkat pencapaian`);
    renderCtx(false);
    if (!p.classIds.includes(pjState.cls)) pjState.cls = p.classIds[0] || '';
    const cls = S.cls(pjState.cls); p.nilai = p.nilai || {}; p.catatan = p.catatan || {};
    const G = pjGroups(p), ms = cls ? cls.students : [];
    let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => S.save(), 500); };
    const cell = (m, t) => { const v = (p.nilai[m.id] || {})[t.id] || ''; const L = PJ_LV[PJ_LVK[v]]; return `<button class="pj-cell ${v ? 'set' : ''}" data-s="${m.id}" data-t="${t.id}" style="${L ? '--lc:' + L[2] : ''}" title="${esc(t.t)}">${v || '·'}</button>`; };
    const out = {
      html: `<div class="pj-bar no-print"><a class="btn ghost sm" href="#/projek">‹ Semua projek</a>
          ${p.classIds.length > 1 ? `<div class="seg">${p.classIds.map(c => `<button class="${c === pjState.cls ? 'on' : ''}" data-act="pj-cls" data-c="${c}">${esc((S.cls(c) || {}).name || '?')}</button>`).join('')}</div>` : `<span class="pill">${esc(cls ? cls.name : '-')}</span>`}
          <span style="flex:1"></span><button class="btn soft sm" data-act="pj-edit">✏️ Ubah projek</button><button class="btn sm" data-act="pj-print">🖨 Cetak Rapor Projek</button></div>
        <div class="pj-legend">${PJ_LV.map(l => `<span style="--lc:${l[2]}"><b>${l[0]}</b> ${l[1]}</span>`).join('')}<span class="small muted">Ketuk kotak berulang untuk berganti tingkat · ketuk judul kolom untuk mengisi satu kolom sekaligus</span></div>
        ${!ms.length ? '<div class="card muted">Kelas ini belum memiliki murid.</div>' : `<div class="card pj-grid-card"><div class="table-wrap"><table class="pj-grid"><thead>
          <tr><th rowspan="2" class="pj-nm">Murid</th>${G.map(g => `<th colspan="${g.ts.length}" class="pj-gh" style="--dc:${g.dim.c}">${esc(g.dim.n)}</th>`).join('')}<th rowspan="2">Catatan</th></tr>
          <tr>${G.map(g => g.ts.map(t => `<th class="pj-th" style="--dc:${g.dim.c}"><button data-act="pj-col" data-t="${t.id}" title="Isi satu kolom">${esc(t.t)}</button></th>`).join('')).join('')}</tr></thead>
          <tbody>${ms.map((m, i) => `<tr><td class="pj-nm"><span class="muted small">${i + 1}.</span> ${esc(m.name)}</td>${G.map(g => g.ts.map(t => `<td>${cell(m, t)}</td>`).join('')).join('')}
            <td><button class="pj-note ${p.catatan[m.id] ? 'has' : ''}" data-act="pj-note" data-s="${m.id}" title="${esc(p.catatan[m.id] || 'Tulis catatan proses')}">${p.catatan[m.id] ? '📝' : '＋'}</button></td></tr>`).join('')}</tbody></table></div></div>
        <div class="card" style="margin-top:16px"><div class="card-head"><h3>📝 Catatan Proses</h3><div class="btns"><button class="btn soft sm" data-act="pj-auto">✨ Buat otomatis untuk yang masih kosong</button><button class="btn ghost sm" data-act="pj-auto-all">↻ Buat ulang semua</button></div></div>
          <p class="small muted" style="margin-top:0">Catatan disusun dari tingkat pencapaian tiap dimensi. Silakan sunting agar lebih personal — catatan ini dicetak di rapor projek.</p>
          <div class="pj-notes">${ms.map(m => `<label class="pj-nt"><span>${esc(m.name)}</span><textarea data-s="${m.id}" rows="2" placeholder="Catatan proses ${esc(m.name.split(' ')[0])}…">${esc(p.catatan[m.id] || '')}</textarea></label>`).join('')}</div></div>`}`,
      mount(v) {
        $$('.pj-cell', v).forEach(b => b.onclick = () => {
          const sid = b.dataset.s, tid = b.dataset.t; const cur = (p.nilai[sid] || {})[tid] || ''; const nx = cur ? (PJ_LV[PJ_LVK[cur] + 1] || [''])[0] : 'BB';
          p.nilai[sid] = p.nilai[sid] || {}; if (nx) p.nilai[sid][tid] = nx; else delete p.nilai[sid][tid];
          const L = PJ_LV[PJ_LVK[nx]]; b.textContent = nx || '·'; b.classList.toggle('set', !!nx); b.style.setProperty('--lc', L ? L[2] : ''); save();
        });
        $$('.pj-nt textarea', v).forEach(t => t.oninput = () => { p.catatan[t.dataset.s] = t.value; const b = $(`.pj-note[data-s="${t.dataset.s}"]`, v); if (b) { b.classList.toggle('has', !!t.value); b.textContent = t.value ? '📝' : '＋'; } save(); });
      },
      actions: {
        'pj-cls': el => { pjState.cls = el.dataset.c; route(); },
        'pj-edit': () => pjModal(p),
        'pj-print': () => pjPrintModal(p),
        'pj-col': el => {
          const t = p.targets.find(x => x.id === el.dataset.t);
          const m = modal(`<h2>Isi satu kolom</h2><p class="muted">${esc(t.t)}</p><p class="small">Terapkan ke semua murid ${esc(cls.name)} yang <b>belum dinilai</b> pada kolom ini:</p>
            <div class="pj-pick">${PJ_LV.map(l => `<button class="btn" style="background:${l[2]}" data-l="${l[0]}"><b>${l[0]}</b><small>${l[1]}</small></button>`).join('')}</div>
            <label class="chip-check" style="margin-top:10px"><input type="checkbox" id="pc-all"><span>Timpa juga yang sudah dinilai</span></label><div class="foot"><button class="btn ghost" data-close>Batal</button></div>`, { noFocus: true });
          $$('[data-l]', m).forEach(b => b.onclick = () => { const all = $('#pc-all', m).checked; ms.forEach(x => { p.nilai[x.id] = p.nilai[x.id] || {}; if (all || !p.nilai[x.id][t.id]) p.nilai[x.id][t.id] = b.dataset.l; }); S.save(); closeModal(); route(); });
        },
        'pj-note': el => { const t = $(`.pj-nt textarea[data-s="${el.dataset.s}"]`); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => t.focus(), 300); } },
        'pj-auto': () => { let n = 0; ms.forEach(x => { if (!(p.catatan[x.id] || '').trim()) { const t = pjAutoNote(p, x); if (t) { p.catatan[x.id] = t; n++; } } }); S.save(); route(); toast(n ? `${n} catatan dibuat. Silakan periksa & sunting.` : 'Tidak ada catatan baru — isi dulu tingkat pencapaian murid.'); },
        'pj-auto-all': async () => { if (!await confirmBox('Buat ulang semua catatan proses? Catatan yang sudah Anda tulis akan diganti.', 'Buat ulang')) return; ms.forEach(x => { const t = pjAutoNote(p, x); if (t) p.catatan[x.id] = t; }); S.save(); route(); toast('Catatan dibuat ulang.'); }
      }
    };
    return out;
  }

  function pjPrintModal(p0) {
    const s = st(), L = pjList();
    const clsIds = [...new Set(L.flatMap(p => p.classIds || []))].filter(c => S.cls(c));
    if (!clsIds.length) return toast('Belum ada projek dengan kelas.', 'bad');
    let cid = p0 && p0.classIds.includes(pjState.cls) ? pjState.cls : (p0 ? p0.classIds[0] : clsIds[0]);
    const per = S.periode(), X = st().raporx.find(x => x.classId === cid && x.periode === per) || {};
    const K = Object.assign(kartuDefaults(s), s.settings.kartu || {});
    const m = modal(`<h2>🖨 Cetak Rapor Projek</h2>
      <label class="field"><span>Kelas</span><select id="pp-c">${clsIds.map(c => `<option value="${c}" ${c === cid ? 'selected' : ''}>${esc(S.cls(c).name)}</option>`).join('')}</select></label>
      <div class="field"><span>Projek yang dicetak</span><div id="pp-list" class="pj-pl"></div></div>
      <div class="row"><label class="field"><span>Wali kelas</span><input id="pp-w" value="${esc(X.wali || '')}" placeholder="Nama wali kelas"></label><label class="field"><span>NIP wali kelas</span><input id="pp-n" value="${esc(X.waliNip || '')}"></label></div>
      <div class="row"><label class="field"><span>Tempat</span><input id="pp-k" value="${esc(K.kota || '')}"></label><label class="field"><span>Tanggal rapor</span><input type="date" id="pp-d" value="${esc(X.tanggal || ymd(new Date()))}"></label></div>
      <label class="chip-check"><input type="checkbox" id="pp-leg" checked><span>Sertakan keterangan tingkat pencapaian</span></label>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="pp-ok">🖨 Cetak</button></div>`, { noFocus: true });
    const drawL = () => { cid = $('#pp-c', m).value; const ps = L.filter(p => (p.classIds || []).includes(cid)); $('#pp-list', m).innerHTML = ps.map(p => `<label class="chip-check"><input type="checkbox" class="pp-p" value="${p.id}" ${!p0 || p0.id === p.id || !p0.classIds.includes(cid) ? 'checked' : ''}><span>${esc(p.title)} <small class="muted">· ${PJ_KR[p.kerangka || 'p5'][0]}</small></span></label>`).join('') || '<span class="small muted">Tidak ada projek di kelas ini.</span>'; };
    drawL(); $('#pp-c', m).onchange = drawL;
    $('#pp-ok', m).onclick = () => {
      const ps = $$('.pp-p:checked', m).map(x => L.find(p => p.id === x.value)); if (!ps.length) return toast('Pilih minimal satu projek.', 'bad');
      const c = S.cls(cid), kk = ps.every(p => p.kerangka === 'kk'), p5 = ps.every(p => p.kerangka !== 'kk');
      const title = kk ? 'LAPORAN PERKEMBANGAN KOKURIKULER' : p5 ? 'RAPOR PROJEK PENGUATAN PROFIL PELAJAR PANCASILA' : 'RAPOR PROJEK & KOKURIKULER';
      const sem = s.settings.semester === 'genap' ? 'Genap' : 'Ganjil', tgl2 = $('#pp-d', m).value, kota = $('#pp-k', m).value, w = $('#pp-w', m).value, wn = $('#pp-n', m).value;
      const dt = tgl2 ? new Date(tgl2 + 'T00:00:00') : new Date(), tglTxt = `${dt.getDate()} ${BULAN[dt.getMonth()]} ${dt.getFullYear()}`;
      const leg = $('#pp-leg', m).checked;
      const pages = c.students.map(st0 => `<div class="pj-page">${kopHTML(title, 'Tahun Ajaran ' + esc(s.settings.tahunAjaran || '') + ' · Semester ' + sem)}
        <table class="pj-id"><tr><td>Nama Murid</td><td>: <b>${esc(st0.name)}</b></td><td>Kelas</td><td>: ${esc(c.name)}</td></tr>
          <tr><td>NIS / NISN</td><td>: ${esc([st0.nis, st0.nisn].filter(Boolean).join(' / ') || '-')}</td><td>Fase</td><td>: ${esc(c.fase || '-')}</td></tr>
          <tr><td>Sekolah</td><td colspan="3">: ${esc(s.settings.schoolName || '')}</td></tr></table>
        ${ps.map((p, i) => { const nv = (p.nilai || {})[st0.id] || {}; return `<div class="pj-proj"><div class="pj-ph"><span>${p.kerangka === 'kk' ? 'Kokurikuler' : 'Projek'} ${i + 1}</span><b>${esc(p.title)}</b></div>
          ${p.tema || p.desc ? `<div class="pj-pd">${p.tema ? `<div><i>Tema:</i> ${esc(p.tema)}</div>` : ''}${p.desc ? `<div>${esc(p.desc)}</div>` : ''}</div>` : ''}
          <table class="pj-rt"><thead><tr><th>${p.kerangka === 'kk' ? 'Dimensi profil lulusan & target' : 'Dimensi, sub-elemen & target capaian'}</th>${PJ_LV.map(l => `<th class="c">${l[0]}</th>`).join('')}</tr></thead><tbody>
          ${pjGroups(p).map(g => `<tr class="pj-dr"><td colspan="5">${esc(g.dim.n)}</td></tr>${g.ts.map(t => `<tr><td>${t.e && t.e !== t.s ? `<span class="pj-e">${esc(t.e)} ›</span> ` : ''}${esc(t.t)}</td>${PJ_LV.map(l => `<td class="c">${nv[t.id] === l[0] ? '✓' : ''}</td>`).join('')}</tr>`).join('')}`).join('')}
          </tbody></table>
          <div class="pj-cat"><b>Catatan proses:</b> ${esc((p.catatan || {})[st0.id] || '')}</div></div>`; }).join('')}
        ${leg ? `<table class="pj-leg"><tr>${PJ_LV.map(l => `<td><b>${l[0]}</b> — ${l[1]}: ${l[3]}</td>`).join('')}</tr></table>` : ''}
        <div class="pj-ttd"><div><div>&nbsp;</div><div>Orang Tua/Wali</div><div class="pj-sp"></div><div>( ............................ )</div></div>
          <div><div>${esc(kota)}${kota ? ', ' : ''}${tglTxt}</div><div>Wali Kelas</div><div class="pj-sp"></div><div><b>${esc(w || '............................')}</b></div>${wn ? `<div>NIP. ${esc(wn)}</div>` : ''}</div></div>
        <div class="pj-ttd pj-ks"><div><div>Mengetahui,</div><div>Kepala Sekolah</div><div class="pj-sp"></div><div><b>${esc(K.kepala || '............................')}</b></div>${K.nip ? `<div>NIP. ${esc(K.nip)}</div>` : ''}</div></div>
      </div>`).join('');
      if (!c.students.length) return toast('Kelas ini belum memiliki murid.', 'bad');
      closeModal(); printSheet(`<div class="pj-print">${pages}</div>`);
    };
  }

  /* ---------- Arsip semester & naik kelas (v5.40) ---------- */
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  /** Tingkat kelas dari nama kelas: "VII A" → 7, "4B" → 4, "X IPA 1" → 10. */
  function gradeOf(name) {
    const n = String(name || '');
    const rm = n.match(/(^|[^A-Za-z])(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)(?![A-Za-z])/), dm = n.match(/\d+/);
    const ri = rm ? rm.index + rm[1].length : -1, di = dm ? dm.index : -1;
    if (rm && (di < 0 || ri < di)) return { g: ROMAN.indexOf(rm[2]), at: ri, len: rm[2].length, roman: true };
    if (dm && +dm[0] >= 1 && +dm[0] <= 12) return { g: +dm[0], at: di, len: dm[0].length, roman: false };
    return null;
  }
  function nextClassName(name) {
    const x = gradeOf(name); if (!x || x.g >= 12) return name;
    return name.slice(0, x.at) + (x.roman ? ROMAN[x.g + 1] : String(x.g + 1)) + name.slice(x.at + x.len);
  }
  const nextTA = ta => { const y = parseInt(String(ta || '').slice(0, 4), 10) || new Date().getFullYear(); return (y + 1) + '/' + (y + 2); };
  const perLabel = (ta, sem) => 'TA ' + ta + ' · Semester ' + (sem === 'genap' ? 'Genap' : 'Ganjil');
  const arsipId = (cid, per) => 'ar_' + cid + '_' + String(per).replace(/[^0-9a-z]/gi, '');
  /** Potret nilai akhir, deskripsi, kehadiran & catatan satu kelas pada periode aktif. */
  function buildArsip(cls) {
    const s = st(), per = S.periode(), [from, to] = semRange(s.settings);
    const X = s.raporx.find(x => x.id === 'rx_' + cls.id + '_' + per.replace(/[^0-9a-z]/gi, ''));
    const subs = s.subjects.filter(sj => S.assessmentsFor(cls.id, sj.id).length);
    const nilai = {}, hadir = {}, cat = {};
    cls.students.forEach(m => {
      const n = nilai[m.id] = {};
      subs.forEach(sj => { const r = C.studentReport(S.ctx(cls.id, sj.id), m.id, m.name); if (C.isNum(r.nilaiAkhir) || r.deskripsi) n[sj.id] = [r.nilaiAkhir, r.predikat ? r.predikat.label : '', r.deskripsi || '']; });
      const a = attendanceOf(cls.id, m.id, from, to), o = (X && X.students && X.students[m.id]) || {};
      const pick = (k, d) => o[k] !== undefined && o[k] !== '' ? +o[k] || 0 : d;
      hadir[m.id] = [pick('sakit', a.S), pick('izin', a.I), pick('alpa', a.A)];
      if (o.catatan || o.ekskul) cat[m.id] = { c: o.catatan || '', e: o.ekskul || '' };
    });
    return { id: arsipId(cls.id, per), classId: cls.id, className: cls.name, fase: cls.fase || '', periode: per, tahunAjaran: s.settings.tahunAjaran, semester: s.settings.semester,
      kktp: s.settings.kktp, wali: X ? X.wali || '' : '', created: Date.now(), by: (S.user && S.user.name) || s.settings.teacherName || '',
      subjects: subs.map(x => ({ id: x.id, name: x.name })), students: cls.students.map(m => ({ id: m.id, nis: m.nis || '', nisn: m.nisn || '', name: m.name })), nilai, hadir, cat };
  }
  function saveArsip(a) { const s = st(); s.arsip = s.arsip || []; const i = s.arsip.findIndex(x => x.id === a.id); if (i >= 0) s.arsip[i] = a; else s.arsip.push(a); }
  function arsipRows(A) {
    const rows = A.students.map(m => {
      const n = (A.nilai || {})[m.id] || {}, vals = A.subjects.map(sj => n[sj.id] ? n[sj.id][0] : null), nums = vals.filter(C.isNum);
      return { m, vals, avg: nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length * 10) / 10 : null, h: (A.hadir || {})[m.id] || [0, 0, 0] };
    });
    const sorted = rows.filter(r => C.isNum(r.avg)).sort((a, b) => b.avg - a.avg);
    rows.forEach(r => { r.rank = C.isNum(r.avg) ? sorted.findIndex(x => x.avg === r.avg) + 1 : null; });
    return rows;
  }
  const perOrder = a => (parseInt(String(a.tahunAjaran || '').slice(0, 4), 10) || 0) * 2 + (a.semester === 'genap' ? 1 : 0);
  function arsipLegerHTML(A, print) {
    const rows = arsipRows(A), kk = A.kktp || 75;
    const cell = v => C.isNum(v) ? `<td class="num${v < kk ? ' ar-low' : ''}">${v}</td>` : '<td class="num muted">–</td>';
    return `<table class="${print ? 'ar-ptable' : 'ar-table'}"><thead><tr><th>No</th><th>NIS</th><th class="ar-nm">Nama Murid</th>${A.subjects.map(sj => `<th class="num" title="${esc(sj.name)}">${esc(sj.name)}</th>`).join('')}<th class="num">Rata-rata</th><th class="num">Rank</th><th class="num">S</th><th class="num">I</th><th class="num">A</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.m.nis || '')}</td><td class="ar-nm">${print ? esc(r.m.name) : `<a href="#" data-act="ar-stu" data-s="${r.m.id}">${esc(r.m.name)}</a>`}</td>${r.vals.map(cell).join('')}<td class="num"><b>${C.isNum(r.avg) ? r.avg : '–'}</b></td><td class="num">${r.rank || '–'}</td>${r.h.map(x => `<td class="num">${x || 0}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function arsipPrint(A) {
    const s = st(), K = Object.assign(kartuDefaults(s), s.settings.kartu || {});
    printSheet(`<div class="ar-print">${kopHTML('LEGER NILAI AKHIR — ARSIP', 'Kelas ' + esc(A.className) + (A.fase ? ' · Fase ' + esc(A.fase) : '') + ' · ' + esc(perLabel(A.tahunAjaran, A.semester)))}
      <p style="margin:3mm 0 2mm;font-size:9pt">KKTP: ${A.kktp || 75} · Diarsipkan ${new Date(A.created).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}${A.by ? ' oleh ' + esc(A.by) : ''} · S = sakit, I = izin, A = tanpa keterangan</p>
      ${arsipLegerHTML(A, true)}
      <div class="rx-ttd" style="margin-top:6mm"><div>Mengetahui,<br>Kepala Sekolah<br><br><br><br><b>${esc(K.kepala || '.............................')}</b><br>${K.nip ? 'NIP ' + esc(K.nip) : ''}</div><div>${esc(K.kota || '')}${K.kota ? ', ' : ''}${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br>Wali Kelas<br><br><br><br><b>${esc(A.wali || '.............................')}</b></div></div></div>`);
  }
  function arsipCSV(A) {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lines = [['No', 'NIS', 'NISN', 'Nama', ...A.subjects.map(x => x.name), 'Rata-rata', 'Peringkat', 'Sakit', 'Izin', 'Alpa'].map(q).join(';')];
    arsipRows(A).forEach((r, i) => lines.push([i + 1, r.m.nis, r.m.nisn, r.m.name, ...r.vals.map(v => C.isNum(v) ? String(v).replace('.', ',') : ''), C.isNum(r.avg) ? String(r.avg).replace('.', ',') : '', r.rank || '', ...r.h].map(q).join(';')));
    download('Arsip ' + A.className + ' ' + A.tahunAjaran.replace('/', '-') + ' ' + A.semester + '.csv', '﻿' + lines.join('\r\n'), 'text/csv');
  }
  /** Riwayat nilai murid lintas semester: dikelompokkan per NIS (atau ID murid). */
  function riwayatIndex() {
    const idx = new Map();
    for (const A of (st().arsip || [])) for (const m of A.students) {
      const k = m.nis ? 'n:' + m.nis : 'i:' + m.id;
      let e = idx.get(k); if (!e) idx.set(k, e = { key: k, name: m.name, nis: m.nis, nisn: m.nisn, ids: new Set(), items: [] });
      e.ids.add(m.id); e.name = m.name; e.items.push({ A, m });
    }
    for (const e of idx.values()) e.items.sort((a, b) => perOrder(a.A) - perOrder(b.A));
    return idx;
  }
  function riwayatHTML(e, print) {
    const subs = []; e.items.forEach(({ A }) => A.subjects.forEach(sj => { if (!subs.includes(sj.name)) subs.push(sj.name); }));
    const rows = e.items.map(({ A, m }) => { const n = (A.nilai || {})[m.id] || {}, by = {}; A.subjects.forEach(sj => { if (n[sj.id]) by[sj.name] = n[sj.id][0]; });
      const nums = Object.values(by).filter(C.isNum), h = (A.hadir || {})[m.id] || [0, 0, 0];
      return { A, by, avg: nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length * 10) / 10 : null, h }; });
    const trend = (i) => { if (!i || !C.isNum(rows[i].avg) || !C.isNum(rows[i - 1].avg)) return ''; const d = Math.round((rows[i].avg - rows[i - 1].avg) * 10) / 10; return d > 0 ? ` <span class="ar-up">▲${d}</span>` : d < 0 ? ` <span class="ar-down">▼${Math.abs(d)}</span>` : ''; };
    return `<table class="${print ? 'ar-ptable' : 'ar-table'}"><thead><tr><th>Periode</th><th>Kelas</th>${subs.map(n => `<th class="num">${esc(n)}</th>`).join('')}<th class="num">Rata-rata</th><th class="num">S/I/A</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr><td>${esc(r.A.tahunAjaran)} ${r.A.semester === 'genap' ? 'Genap' : 'Ganjil'}</td><td>${esc(r.A.className)}</td>${subs.map(n => { const v = r.by[n]; return C.isNum(v) ? `<td class="num${v < (r.A.kktp || 75) ? ' ar-low' : ''}">${v}</td>` : '<td class="num muted">–</td>'; }).join('')}<td class="num"><b>${C.isNum(r.avg) ? r.avg : '–'}</b>${print ? '' : trend(i)}</td><td class="num">${r.h.join('/')}</td></tr>`).join('')}</tbody></table>`;
  }

  let arState = { tab: 'arsip', open: null, q: '', stay: {}, plan: {} };
  function viewArsip() {
    setTitle('🗄️ Arsip & Naik Kelas', 'Simpan nilai akhir tiap semester secara permanen, lihat riwayat nilai murid, lalu pindah ke semester atau tahun ajaran berikutnya dengan aman.');
    renderCtx(false);
    const s = st(), per = S.periode(), list = s.arsip || [], admin = isAdminUser();
    const tabs = [['arsip', '📦 Arsip Nilai'], ['riwayat', '🧑‍🎓 Riwayat Murid'], ['naik', '🎓 Ganti Semester & Naik Kelas']];
    const head = `<div class="tabs">${tabs.map(([k, l]) => `<button class="${arState.tab === k ? 'on' : ''}" data-act="ar-tab" data-t="${k}">${l}</button>`).join('')}</div>`;
    const curDone = s.classes.filter(c => list.some(a => a.id === arsipId(c.id, per)));
    let body = '';
    const actions = {
      'ar-tab': el => { arState.tab = el.dataset.t; arState.open = null; route(); },
      'ar-make': async () => {
        if (!s.classes.length) return toast('Belum ada kelas.', 'bad');
        const m = modal(`<h3>📦 Arsipkan nilai ${esc(perLabel(s.settings.tahunAjaran, s.settings.semester))}</h3>
          <p class="small muted">Nilai akhir, predikat, deskripsi capaian, kehadiran, dan catatan wali kelas disalin ke arsip permanen. Data asli tidak diubah. Arsip yang sudah ada untuk periode ini akan diperbarui.</p>
          <div class="ar-pick">${s.classes.map(c => `<label class="check"><input type="checkbox" value="${c.id}" checked> <b>${esc(c.name)}</b> <span class="muted small">${c.students.length} murid${list.some(a => a.id === arsipId(c.id, per)) ? ' · sudah diarsipkan' : ''}</span></label>`).join('')}</div>
          <div class="btns" style="margin-top:14px"><button class="btn" id="ar-go">📦 Arsipkan</button><button class="btn ghost" data-close>Batal</button></div>`);
        $('#ar-go', m).onclick = () => { const ids = $$('.ar-pick input:checked', m).map(x => x.value); if (!ids.length) return toast('Pilih minimal satu kelas.', 'bad');
          ids.forEach(id => saveArsip(buildArsip(S.cls(id)))); S.save(); closeModal(); toast(ids.length + ' kelas diarsipkan.'); route(); };
      },
      'ar-open': el => { arState.open = el.dataset.id; route(); window.scrollTo(0, 0); },
      'ar-back': () => { arState.open = null; route(); },
      'ar-print': el => { const A = list.find(a => a.id === (el.dataset.id || arState.open)); if (A) arsipPrint(A); },
      'ar-csv': el => { const A = list.find(a => a.id === (el.dataset.id || arState.open)); if (A) arsipCSV(A); },
      'ar-del': async el => { const A = list.find(a => a.id === el.dataset.id); if (!A) return;
        if (!await confirmBox(`Hapus arsip <b>${esc(A.className)}</b> (${esc(perLabel(A.tahunAjaran, A.semester))})? Nilai asli tidak ikut terhapus, tetapi potret nilai di arsip ini hilang.`, 'Hapus Arsip')) return;
        s.arsip = list.filter(a => a.id !== A.id); S.save(); arState.open = null; route(); },
      'ar-stu': el => { const A = list.find(a => a.id === arState.open), m = A && A.students.find(x => x.id === el.dataset.s); if (!m) return;
        const n = A.nilai[m.id] || {}, h = A.hadir[m.id] || [0, 0, 0], c = (A.cat || {})[m.id];
        modal(`<h3>${esc(m.name)}</h3><p class="small muted" style="margin-top:0">${esc(A.className)} · ${esc(perLabel(A.tahunAjaran, A.semester))}${m.nis ? ' · NIS ' + esc(m.nis) : ''}</p>
          <div class="table-wrap"><table><thead><tr><th>Mapel</th><th class="num">Nilai</th><th>Capaian kompetensi</th></tr></thead><tbody>${A.subjects.map(sj => { const x = n[sj.id]; return `<tr><td><b>${esc(sj.name)}</b></td><td class="num">${x && C.isNum(x[0]) ? x[0] + (x[1] ? ` <span class="pill">${esc(x[1])}</span>` : '') : '–'}</td><td class="small">${esc(x ? x[2] : '') || '–'}</td></tr>`; }).join('')}</tbody></table></div>
          <p class="small"><b>Kehadiran:</b> sakit ${h[0]}, izin ${h[1]}, tanpa keterangan ${h[2]} hari${c && c.e ? `<br><b>Ekstrakurikuler:</b> ${esc(c.e)}` : ''}${c && c.c ? `<br><b>Catatan wali kelas:</b> ${esc(c.c)}` : ''}</p>
          <div class="btns"><button class="btn ghost" data-close>Tutup</button></div>`, { wide: true });
      }
    };
    if (arState.tab === 'arsip' && arState.open) {
      const A = list.find(a => a.id === arState.open);
      if (!A) { arState.open = null; return viewArsip(); }
      const rows = arsipRows(A), avgs = rows.map(r => r.avg).filter(C.isNum), kk = A.kktp || 75;
      const tuntas = rows.filter(r => C.isNum(r.avg) && r.avg >= kk).length;
      body = `<div class="card ar-bar"><button class="btn ghost sm" data-act="ar-back">← Semua arsip</button><div style="flex:1;min-width:200px"><b>${esc(A.className)}</b>${A.fase ? ' · Fase ' + esc(A.fase) : ''} <span class="pill pri">${esc(perLabel(A.tahunAjaran, A.semester))}</span>
        <div class="small muted">🔒 Arsip permanen · diarsipkan ${new Date(A.created).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}${A.by ? ' oleh ' + esc(A.by) : ''}</div></div>
        <button class="btn sm" data-act="ar-print">🖨 Cetak Leger</button><button class="btn ghost sm" data-act="ar-csv">⬇ Excel (CSV)</button></div>
        <div class="ar-kpi"><div><b>${A.students.length}</b><span>murid</span></div><div><b>${A.subjects.length}</b><span>mapel</span></div><div><b>${avgs.length ? (Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length * 10) / 10) : '–'}</b><span>rata-rata kelas</span></div><div><b>${tuntas}/${avgs.length}</b><span>rata-rata ≥ KKTP ${kk}</span></div></div>
        <div class="card"><p class="small muted" style="margin-top:0">Klik nama murid untuk melihat deskripsi capaian, kehadiran, dan catatan wali kelas. Nilai merah = di bawah KKTP.</p><div class="table-wrap">${arsipLegerHTML(A)}</div></div>`;
    } else if (arState.tab === 'arsip') {
      const groups = {}; list.forEach(a => { (groups[a.periode] = groups[a.periode] || []).push(a); });
      const keys = Object.keys(groups).sort((a, b) => perOrder(groups[b][0]) - perOrder(groups[a][0]));
      body = `<div class="card ar-now"><div class="ar-now-ic">📦</div><div style="flex:1;min-width:220px"><h3 style="margin:0">Periode aktif: ${esc(perLabel(s.settings.tahunAjaran, s.settings.semester))}</h3>
          <p class="small muted" style="margin:4px 0 0">${curDone.length ? `${curDone.length} dari ${s.classes.length} kelas sudah diarsipkan untuk periode ini.` : 'Belum ada kelas yang diarsipkan untuk periode ini.'} Arsipkan setelah nilai rapor final — arsip tidak berubah walau kelas, murid, atau nilai diubah kemudian.</p>
          ${s.classes.length ? `<div class="ar-dots">${s.classes.map(c => `<span class="${curDone.includes(c) ? 'ok' : ''}">${curDone.includes(c) ? '✓' : '○'} ${esc(c.name)}</span>`).join('')}</div>` : ''}</div>
          ${admin ? `<button class="btn" data-act="ar-make">${curDone.length ? '🔄 Arsipkan / perbarui' : '📦 Arsipkan sekarang'}</button>` : ''}</div>
        ${!keys.length ? `<div class="card empty">🗄️ Belum ada arsip. Arsip juga dibuat otomatis saat Anda pindah semester atau memproses kenaikan kelas di tab <b>Ganti Semester & Naik Kelas</b>.</div>` : keys.map(k => { const g = groups[k].sort((a, b) => a.className.localeCompare(b.className, 'id', { numeric: true })), A0 = g[0];
          return `<div class="card"><div class="card-head"><h3>🗓️ ${esc(perLabel(A0.tahunAjaran, A0.semester))}</h3><span class="pill">${g.length} kelas</span></div>
            <div class="ar-list">${g.map(A => { const r = arsipRows(A).map(x => x.avg).filter(C.isNum);
              return `<div class="ar-item"><div class="ar-item-ic">${esc((A.className.match(/[A-Za-z0-9]+/) || ['?'])[0].slice(0, 4))}</div><div style="flex:1;min-width:0"><b>${esc(A.className)}</b><small>${A.students.length} murid · ${A.subjects.length} mapel · rata-rata ${r.length ? Math.round(r.reduce((a, b) => a + b, 0) / r.length * 10) / 10 : '–'}</small></div>
                <button class="btn soft sm" data-act="ar-open" data-id="${A.id}">👁 Lihat</button><button class="btn ghost sm" data-act="ar-print" data-id="${A.id}" title="Cetak leger">🖨</button><button class="btn ghost sm" data-act="ar-csv" data-id="${A.id}" title="Unduh CSV">⬇</button>${admin ? `<button class="btn ghost sm" data-act="ar-del" data-id="${A.id}" title="Hapus arsip">🗑</button>` : ''}</div>`; }).join('')}</div></div>`; }).join('')}`;
    } else if (arState.tab === 'riwayat') {
      const idx = riwayatIndex(), qq = arState.q.trim().toLowerCase();
      const found = qq ? Array.from(idx.values()).filter(e => e.name.toLowerCase().includes(qq) || String(e.nis || '').includes(qq) || String(e.nisn || '').includes(qq)).slice(0, 12) : [];
      body = `<div class="card"><label class="field" style="max-width:460px"><span>Cari murid (nama, NIS, atau NISN)</span><input id="ar-q" value="${esc(arState.q)}" placeholder="mis. Eka atau 3101" autocomplete="off"></label>
          <p class="small muted" style="margin:0">${idx.size ? `${idx.size} murid tercatat di ${list.length} arsip kelas.` : 'Riwayat diambil dari arsip semester. Belum ada arsip.'}</p></div>
        <div id="ar-res">${qq && !found.length ? '<div class="card empty">Tidak ditemukan.</div>' : found.map(e => `<div class="card"><div class="card-head"><div><h3 style="margin:0">🧑‍🎓 ${esc(e.name)}</h3><div class="small muted">${e.nis ? 'NIS ' + esc(e.nis) : ''}${e.nisn ? ' · NISN ' + esc(e.nisn) : ''} · ${e.items.length} semester</div></div><button class="btn ghost sm" data-act="ar-rw-print" data-k="${esc(e.key)}">🖨 Cetak riwayat</button></div>
          <div class="table-wrap">${riwayatHTML(e)}</div></div>`).join('')}</div>`;
      actions['ar-rw-print'] = el => { const e = riwayatIndex().get(el.dataset.k); if (!e) return;
        printSheet(`<div class="ar-print">${kopHTML('RIWAYAT NILAI AKHIR MURID', '')}<table class="rx-id" style="margin:3mm 0"><tr><td>Nama</td><td>: <b>${esc(e.name)}</b></td><td>NIS / NISN</td><td>: ${esc(e.nis || '-')} / ${esc(e.nisn || '-')}</td></tr></table>${riwayatHTML(e, true)}<p style="font-size:8.5pt;margin-top:3mm">Sumber: arsip nilai akhir semester. Dicetak ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}.</p></div>`); };
    } else {
      body = naikHTML(s, per, list, admin, curDone);
      Object.assign(actions, naikActions(s));
    }
    return { html: head + body, actions, mount: v => {
      const q = $('#ar-q', v); if (q) { q.oninput = () => { arState.q = q.value; clearTimeout(q._t); q._t = setTimeout(() => { route(); const q2 = $('#ar-q'); if (q2) { q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); } }, 250); }; }
      $$('[data-np]', v).forEach(el => el.addEventListener('change', () => { const p = arState.plan[el.dataset.np] = arState.plan[el.dataset.np] || {}; p[el.dataset.k] = el.value; if (el.dataset.k === 'act') route(); }));
    } };
  }
  function naikPlan(s) {
    return s.classes.map(c => {
      const g = gradeOf(c.name), p = arState.plan[c.id] || {}, fin = g && [6, 9, 12].includes(g.g);
      const act = p.act || (fin ? 'lulus' : g ? 'naik' : 'tetap'), name = p.name !== undefined ? p.name : nextClassName(c.name);
      const fase = p.fase !== undefined ? p.fase : (g && g.g < 12 ? FASE_OF(String(g.g + 1)) || c.fase : c.fase) || '';
      return { c, g, act, name, fase, stay: arState.stay[c.id] || [] };
    });
  }
  function naikHTML(s, per, list, admin, curDone) {
    if (!admin) return '<div class="card empty">🔒 Pergantian semester dan kenaikan kelas hanya bisa dilakukan admin sekolah.</div>';
    const ta = s.settings.tahunAjaran, gj = s.settings.semester !== 'genap', nta = nextTA(ta), plan = naikPlan(s);
    const FASES = ['', 'A', 'B', 'C', 'D', 'E', 'F'];
    return `<div class="note">🛡️ <b>Aman untuk data:</b> sebelum berpindah periode, nilai semua kelas <b>diarsipkan otomatis</b>. Asesmen & nilai lama tetap tersimpan dan bisa dibuka lagi dengan memilih periode lama di Pengaturan. <a href="#" data-act="ar-backup">⬇ Unduh cadangan data</a> dulu bila ingin ekstra aman.</div>
      <div class="ar-steps">
        <div class="card ar-step ${gj ? 'rec' : ''}"><div class="ar-step-n">1</div><h3>➡️ Lanjut ke Semester Genap</h3>
          <p class="small muted">Untuk pergantian <b>Ganjil → Genap</b> di tahun ajaran yang sama. Kelas & murid tetap; daftar asesmen dimulai baru untuk semester genap (sumatif akhir memakai SAT).</p>
          ${gj ? `<div class="ar-flow"><span>${esc(perLabel(ta, s.settings.semester))}</span><b>→</b><span class="to">${esc(perLabel(ta, 'genap'))}</span></div>` : ''}
          ${gj ? '<button class="btn" data-act="nk-genap">➡️ Arsipkan & lanjut ke Genap</button>' : '<p class="small"><span class="pill ok">✓ Sudah semester genap</span></p>'}</div>
        <div class="card ar-step ${gj ? '' : 'rec'}"><div class="ar-step-n">2</div><h3>🎓 Kenaikan Kelas & Tahun Ajaran Baru</h3>
          <p class="small muted">Untuk akhir tahun ajaran: murid naik ke kelas berikutnya, kelas akhir diluluskan, dan murid yang tinggal kelas dipisahkan otomatis.</p>
          <div class="ar-flow"><span>${esc(perLabel(ta, s.settings.semester))}</span><b>→</b><span class="to">${esc(perLabel(nta, 'ganjil'))}</span></div><p class="small" style="margin:0">⬇️ Atur rencananya pada tabel di bawah, lalu tekan <b>Proses kenaikan kelas</b>.</p></div>
      </div>
      <div class="card"><div class="card-head"><h3>🎓 Rencana kenaikan kelas → TA ${esc(nta)}</h3><span class="small muted">Nama kelas baru & fase disarankan otomatis — ubah bila perlu</span></div>
        ${!s.classes.length ? '<p class="muted">Belum ada kelas.</p>' : `<div class="table-wrap"><table class="nk-table"><thead><tr><th>Kelas sekarang</th><th>Tindakan</th><th>Nama kelas baru</th><th>Fase</th><th>Murid</th></tr></thead><tbody>
        ${plan.map(p => `<tr class="nk-${p.act}"><td><b>${esc(p.c.name)}</b><div class="small muted">Fase ${esc(p.c.fase || '-')} · ${p.c.students.length} murid</div></td>
          <td><select data-np="${p.c.id}" data-k="act"><option value="naik" ${p.act === 'naik' ? 'selected' : ''}>⬆️ Naik kelas</option><option value="lulus" ${p.act === 'lulus' ? 'selected' : ''}>🎓 Lulus</option><option value="tetap" ${p.act === 'tetap' ? 'selected' : ''}>⏸ Tidak diubah</option></select></td>
          <td>${p.act === 'naik' ? `<input data-np="${p.c.id}" data-k="name" value="${esc(p.name)}" style="max-width:160px">` : p.act === 'lulus' ? '<span class="small muted">kelas dihapus dari daftar aktif</span>' : `<span class="small">${esc(p.c.name)}</span>`}</td>
          <td>${p.act === 'naik' ? `<select data-np="${p.c.id}" data-k="fase">${FASES.map(f => `<option value="${f}" ${f === p.fase ? 'selected' : ''}>${f || '–'}</option>`).join('')}</select>` : '<span class="muted">–</span>'}</td>
          <td>${p.act === 'tetap' ? '<span class="small muted">tetap</span>' : `<button class="btn ghost sm" data-act="nk-stay" data-c="${p.c.id}">${p.stay.length ? `${p.act === 'lulus' ? '⚠️ ' + p.stay.length + ' tidak lulus' : '⚠️ ' + p.stay.length + ' tinggal kelas'}` : (p.act === 'lulus' ? '✓ semua lulus' : '✓ semua naik')} ✏️</button>`}</td></tr>`).join('')}</tbody></table></div>
        <div class="btns" style="margin-top:14px"><button class="btn" data-act="nk-go">🎓 Proses kenaikan kelas</button><span class="small muted">Anda akan melihat ringkasan sebelum diproses.</span></div>`}</div>`;
  }
  function naikActions(s) {
    const per = S.periode();
    const archiveAll = () => { s.classes.forEach(c => saveArsip(buildArsip(c))); };
    return {
      'ar-backup': () => download('asesmen-merdeka-cadangan-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(s, (k, v) => k && k[0] === '_' ? undefined : v, 1), 'application/json'),
      'nk-genap': async () => {
        if (!await confirmBox(`Arsipkan nilai <b>${s.classes.length} kelas</b> (${esc(perLabel(s.settings.tahunAjaran, 'ganjil'))}) lalu pindah ke <b>Semester Genap</b>?<br><span class="small muted">Asesmen semester ganjil tidak hilang — buka lagi dengan memilih semester Ganjil di Pengaturan.</span>`, 'Lanjut ke Genap')) return;
        archiveAll(); s.settings.semester = 'genap'; S.save(); toast('Nilai diarsipkan. Sekarang semester Genap ' + s.settings.tahunAjaran + '.'); arState.tab = 'arsip'; route();
      },
      'nk-stay': el => {
        const c = S.cls(el.dataset.c); if (!c) return; const p = naikPlan(s).find(x => x.c.id === c.id), lul = p.act === 'lulus';
        const cur = new Set(arState.stay[c.id] || []);
        const m = modal(`<h3>${lul ? '🎓 Murid yang tidak lulus' : '⏸ Murid yang tinggal kelas'} — ${esc(c.name)}</h3>
          <p class="small muted" style="margin-top:0">${lul ? 'Centang murid yang <b>belum lulus</b>; mereka tetap di kelas ' + esc(c.name) + '. Yang tidak dicentang diluluskan.' : 'Centang murid yang <b>tidak naik</b>; mereka dipindah ke kelas bernama ' + esc(c.name) + ' (dibuat otomatis bila belum ada). Yang lain naik ke ' + esc(p.name) + '.'}</p>
          <input id="nk-f" placeholder="Cari nama…" style="margin-bottom:8px">
          <div class="ar-pick nk-pick">${c.students.map(m0 => `<label class="check"><input type="checkbox" value="${m0.id}" ${cur.has(m0.id) ? 'checked' : ''}> ${esc(m0.name)} <span class="small muted">${esc(m0.nis || '')}</span></label>`).join('') || '<p class="muted">Kelas kosong.</p>'}</div>
          <div class="btns" style="margin-top:14px"><button class="btn" id="nk-ok">Simpan</button><button class="btn ghost" data-close>Batal</button></div>`);
        $('#nk-f', m).oninput = e => { const q = e.target.value.toLowerCase(); $$('.nk-pick label', m).forEach(l => { l.style.display = l.textContent.toLowerCase().includes(q) ? '' : 'none'; }); };
        $('#nk-ok', m).onclick = () => { arState.stay[c.id] = $$('.nk-pick input:checked', m).map(x => x.value); closeModal(); route(); };
      },
      'nk-go': async () => {
        const plan = naikPlan(s), nta = nextTA(s.settings.tahunAjaran);
        // nama kelas akhir harus unik (kecuali kelompok tinggal kelas yang memang digabung)
        const finals = []; plan.forEach(p => { if (p.act === 'naik') finals.push(p.name.trim()); else if (p.act === 'tetap' || (p.act === 'lulus' && p.stay.length)) finals.push(p.c.name.trim()); });
        if (plan.some(p => p.act === 'naik' && !p.name.trim())) return toast('Nama kelas baru belum diisi.', 'bad');
        const dup = finals.find((n, i) => finals.findIndex(x => x.toLowerCase() === n.toLowerCase()) !== i);
        if (dup) return toast('Nama kelas bentrok: "' + dup + '". Ubah salah satu nama kelas baru.', 'bad');
        const nNaik = plan.filter(p => p.act === 'naik').reduce((n, p) => n + p.c.students.length - p.stay.length, 0);
        const nLulus = plan.filter(p => p.act === 'lulus').reduce((n, p) => n + p.c.students.length - p.stay.length, 0);
        const nStay = plan.filter(p => p.act !== 'tetap').reduce((n, p) => n + p.stay.length, 0);
        const ok = await confirmBox(`<b>Ringkasan kenaikan kelas → TA ${esc(nta)}</b><ul class="nk-sum">${plan.map(p => `<li>${esc(p.c.name)} → ${p.act === 'naik' ? '<b>' + esc(p.name) + '</b>' : p.act === 'lulus' ? '🎓 <b>lulus</b>' : 'tidak diubah'}${p.stay.length && p.act !== 'tetap' ? ` <span class="small">(${p.stay.length} ${p.act === 'lulus' ? 'belum lulus' : 'tinggal kelas'})</span>` : ''}</li>`).join('')}</ul>
          <p>⬆️ ${nNaik} murid naik · 🎓 ${nLulus} murid lulus · 🔁 ${nStay} murid tetap di tingkatnya.</p><p class="small muted">Semua nilai ${esc(perLabel(s.settings.tahunAjaran, s.settings.semester))} diarsipkan dulu secara otomatis. Periode aktif berubah menjadi <b>${esc(perLabel(nta, 'ganjil'))}</b>.</p>`, 'Proses Sekarang');
        if (!ok) return;
        archiveAll();
        const left = [], removed = [];
        for (const p of plan) {
          const c = p.c, stay = new Set(p.stay);
          if (p.act === 'tetap') continue;
          const tinggal = c.students.filter(m => stay.has(m.id)), lanjut = c.students.filter(m => !stay.has(m.id));
          if (p.act === 'naik') { if (tinggal.length) left.push({ name: c.name, fase: c.fase, students: tinggal }); c.name = p.name.trim(); c.fase = p.fase || c.fase; c.students = lanjut; }
          else { if (tinggal.length) c.students = tinggal; else removed.push(c.id); }
        }
        s.classes = s.classes.filter(c => !removed.includes(c.id));
        let made = 0;
        for (const g of left) {
          let t = s.classes.find(c => c.name.trim().toLowerCase() === g.name.trim().toLowerCase());
          if (!t) { t = { id: S.uid('c'), name: g.name, fase: g.fase || '', students: [] }; s.classes.push(t); made++; }
          t.students.push(...g.students);
        }
        s.settings.tahunAjaran = nta; s.settings.semester = 'ganjil';
        if (s.ui.classId && !S.cls(s.ui.classId)) s.ui.classId = (s.classes[0] || {}).id || null;
        arState.plan = {}; arState.stay = {}; arState.tab = 'arsip';
        S.save(); toast(`Selesai! TA ${nta} dimulai: ${nNaik} murid naik, ${nLulus} lulus${made ? ', ' + made + ' kelas baru untuk murid tinggal kelas' : ''}.`); route();
      }
    };
  }

  /* ---------- Perangkat ajar lengkap: CP, ATP, Prota, Promes, KKTP, asesmen, modul (v5.40) ---------- */
  const PA_SEC = [
    ['cover', '📕', 'Sampul'], ['sah', '✍️', 'Lembar pengesahan'], ['isi', '📑', 'Daftar isi'], ['cp', '🎯', 'Capaian Pembelajaran (CP)'],
    ['atp', '🧭', 'Alur Tujuan Pembelajaran (ATP)'], ['me', '📆', 'Rincian minggu efektif'], ['prota', '🗓️', 'Program Tahunan (Prota)'],
    ['promes', '📅', 'Program Semester (Promes)'], ['kktp', '🎚️', 'Kriteria Ketercapaian TP (KKTP)'], ['asm', '📝', 'Rencana asesmen'], ['modul', '📘', 'Modul ajar']
  ];
  const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  let paState = { tab: 'cp', sem: 1, mods: null, cls: null, subj: null };
  const paYear = ta => parseInt(String(ta || '').slice(0, 4), 10) || new Date().getFullYear();
  /** Bulan semester 1 (Juli–Desember) atau 2 (Januari–Juni) + jumlah minggu (= jumlah hari Senin). */
  function paMonths(sem, ta) {
    const y0 = paYear(ta);
    return [0, 1, 2, 3, 4, 5].map(i => { const mo = sem === 1 ? 6 + i : i, y = sem === 1 ? y0 : y0 + 1, days = new Date(y, mo + 1, 0).getDate();
      let w = 0; for (let d = 1; d <= days; d++) if (new Date(y, mo, d).getDay() === 1) w++;
      return { i, mo, y, label: BLN[mo], weeks: w }; });
  }
  const paTpText = t => t.desc || t.text || t.code || '';
  function paDoc(cls, subj) {
    const s = st(), ta = s.settings.tahunAjaran, id = 'pa_' + cls.id + '_' + subj.id + '_' + String(ta).replace(/[^0-9]/g, '');
    let D = (s.perangkat || []).find(x => x.id === id);
    if (!D) {
      const ne = {}; const m1 = paMonths(1, ta), m2 = paMonths(2, ta);
      ne['1:0:0'] = ne['1:0:1'] = 1; ne['1:5:' + (m1[5].weeks - 1)] = ne['1:5:' + (m1[5].weeks - 2)] = 1; ne['2:5:' + (m2[5].weeks - 1)] = ne['2:5:' + (m2[5].weeks - 2)] = 1;
      D = { id, classId: cls.id, subjectId: subj.id, tahunAjaran: ta, cp: '', jpMinggu: 4, tp: {}, ne, modul: [], guru: (S.user && S.user.name) || s.settings.teacherName || '', nip: '', show: {}, created: Date.now(), _new: true };
      paBagiRata(D, subj);
    }
    return D;
  }
  function paCommit(D) { const s = st(); s.perangkat = s.perangkat || []; delete D._new; if (!s.perangkat.includes(D)) { const i = s.perangkat.findIndex(x => x.id === D.id); if (i >= 0) s.perangkat[i] = D; else s.perangkat.push(D); } S.save(); }
  function paTps(D, subj) {
    const tps = subj.tps || [], half = Math.ceil(tps.length / 2);
    return tps.map((t, i) => { const x = D.tp[t.id] || {}; return { t, i, jp: C.isNum(+x.jp) && x.jp !== '' && x.jp != null ? +x.jp : 0, sem: x.sem === 2 || x.sem === 1 ? x.sem : (i < half ? 1 : 2), w: x.w || [] }; });
  }
  const paSet = (D, tid, k, v) => { D.tp[tid] = Object.assign({}, D.tp[tid], { [k]: v }); };
  function paEff(D, sem) { const out = []; paMonths(sem, D.tahunAjaran).forEach(m => { for (let w = 0; w < m.weeks; w++) { const k = sem + ':' + m.i + ':' + w; if (!D.ne[k]) out.push(k); } }); return out; }
  function paAuto(D, subj, sem) {
    const keys = paEff(D, sem), jm = Math.max(1, +D.jpMinggu || 1); let idx = 0, over = 0;
    paTps(D, subj).filter(x => x.sem === sem).forEach(x => { const need = Math.ceil((x.jp || 0) / jm); const w = keys.slice(idx, idx + need); if (w.length < need) over++; idx += need; paSet(D, x.t.id, 'w', w); paSet(D, x.t.id, 'sem', sem); });
    return over;
  }
  function paBagiRata(D, subj) {
    const jm = Math.max(1, +D.jpMinggu || 1), all = paTps(D, subj);
    [1, 2].forEach(sem => { const xs = all.filter(x => x.sem === sem); if (!xs.length) return; const eff = paEff(D, sem).length, per = Math.max(1, Math.floor(Math.max(eff - 2, xs.length) / xs.length)); // sisakan ±2 minggu untuk asesmen sumatif
      xs.forEach(x => { paSet(D, x.t.id, 'jp', per * jm); paSet(D, x.t.id, 'sem', sem); }); paAuto(D, subj, sem); });
  }
  const paIdent = (D, cls, subj) => { const s = st(); return `<table class="pa-ident"><tr><td>Satuan Pendidikan</td><td>: ${esc(s.settings.schoolName || '')}</td><td>Fase / Kelas</td><td>: ${esc(cls.fase || '-')} / ${esc(cls.name)}</td></tr>
    <tr><td>Mata Pelajaran</td><td>: ${esc(subj.name)}</td><td>Tahun Ajaran</td><td>: ${esc(D.tahunAjaran)}</td></tr><tr><td>Penyusun</td><td>: ${esc(D.guru || '')}</td><td>Alokasi</td><td>: ${+D.jpMinggu || 0} JP / minggu</td></tr></table>`; };
  const paHead = (no, title, D, cls, subj) => `<div class="pa-h"><span>${no}</span><h2>${title}</h2></div>${paIdent(D, cls, subj)}`;
  function paMeTable(D, sem) {
    const ms = paMonths(sem, D.tahunAjaran); let T = 0, N = 0;
    const rows = ms.map((m, i) => { let ne = 0; for (let w = 0; w < m.weeks; w++) if (D.ne[sem + ':' + m.i + ':' + w]) ne++; T += m.weeks; N += ne; return `<tr><td class="c">${i + 1}</td><td>${m.label} ${m.y}</td><td class="c">${m.weeks}</td><td class="c">${ne}</td><td class="c"><b>${m.weeks - ne}</b></td></tr>`; }).join('');
    return `<table class="pa-t"><thead><tr><th style="width:9mm">No</th><th>Bulan</th><th>Jumlah minggu</th><th>Minggu tidak efektif</th><th>Minggu efektif</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><td></td><td><b>Jumlah</b></td><td class="c"><b>${T}</b></td><td class="c"><b>${N}</b></td><td class="c"><b>${T - N}</b></td></tr></tfoot></table>
      <p class="pa-note">Jumlah jam pelajaran efektif semester ${sem} = ${T - N} minggu × ${+D.jpMinggu || 0} JP = <b>${(T - N) * (+D.jpMinggu || 0)} JP</b>.</p>`;
  }
  function paPromesTable(D, subj, sem, edit) {
    const ms = paMonths(sem, D.tahunAjaran), xs = paTps(D, subj).filter(x => x.sem === sem);
    const wk = []; ms.forEach(m => { for (let w = 0; w < m.weeks; w++) wk.push(sem + ':' + m.i + ':' + w); });
    return `<table class="pa-t pa-promes${edit ? ' edit' : ''}"><thead><tr><th rowspan="2" style="width:7mm">No</th><th rowspan="2" class="pa-tpcol">Tujuan Pembelajaran</th><th rowspan="2" style="width:9mm">JP</th>${ms.map(m => `<th colspan="${m.weeks}">${m.label}</th>`).join('')}</tr>
      <tr>${wk.map(k => `<th class="pa-wk${D.ne[k] ? ' ne' : ''}" ${edit ? `data-act="pa-ne" data-k="${k}" title="Klik: tandai minggu ${D.ne[k] ? 'efektif' : 'TIDAK efektif (libur/ujian/MPLS)'}"` : ''}>${+k.split(':')[2] + 1}</th>`).join('')}</tr></thead>
      <tbody>${xs.length ? xs.map((x, i) => { const on = new Set(x.w); return `<tr><td class="c">${i + 1}</td><td class="pa-tpcol"><b>${esc(x.t.code || '')}</b> ${esc(paTpText(x.t))}</td><td class="c">${x.jp || ''}</td>${wk.map(k => `<td class="pa-cell${D.ne[k] ? ' ne' : on.has(k) ? ' on' : ''}" ${edit && !D.ne[k] ? `data-act="pa-cell" data-t="${x.t.id}" data-k="${k}"` : ''}>${on.has(k) && !D.ne[k] ? (edit ? '' : '●') : ''}</td>`).join('')}</tr>`; }).join('')
        : `<tr><td colspan="${3 + wk.length}" class="c" style="padding:4mm">Belum ada TP di semester ${sem}.</td></tr>`}</tbody></table>
      <p class="pa-note"><span class="pa-key on"></span> jadwal pembelajaran TP &nbsp; <span class="pa-key ne"></span> minggu tidak efektif (libur, asesmen sumatif, kegiatan sekolah)</p>`;
  }
  function paKktpHTML(D, subj) {
    const s = st(), kk = s.settings.kktp || 75, bands = (s.settings.bands || C.DEFAULT_SETTINGS.bands).slice().sort((a, b) => b.min - a.min);
    const iv = [[0, kk - 1, 'Belum mencapai ketuntasan', 'Remedial pada bagian TP yang belum dikuasai'], [kk, 89, 'Sudah mencapai ketuntasan', 'Penguatan / tidak perlu remedial'], [90, 100, 'Melampaui ketuntasan', 'Pengayaan atau tantangan lebih']];
    return `<p>KKTP ditetapkan dengan pendekatan <b>interval nilai</b>. Murid dinyatakan mencapai tujuan pembelajaran bila memperoleh nilai minimal <b>${kk}</b>.</p>
      <table class="pa-t"><thead><tr><th>Interval nilai</th><th>Keterangan</th><th>Tindak lanjut</th></tr></thead><tbody>${iv.map(r => `<tr><td class="c"><b>${r[0]} – ${r[1]}</b></td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table>
      <h3 class="pa-h3">Predikat nilai rapor</h3><table class="pa-t"><thead><tr><th>Rentang</th><th>Predikat</th><th>Keterangan</th></tr></thead><tbody>${bands.map((b, i) => `<tr><td class="c">${b.min} – ${i ? bands[i - 1].min - 1 : 100}</td><td class="c"><b>${esc(b.label)}</b></td><td>${esc(b.name)}</td></tr>`).join('')}</tbody></table>
      <h3 class="pa-h3">KKTP per tujuan pembelajaran</h3><table class="pa-t"><thead><tr><th style="width:9mm">No</th><th>Tujuan Pembelajaran</th><th style="width:22mm">KKTP</th><th style="width:40mm">Teknik asesmen</th></tr></thead>
      <tbody>${paTps(D, subj).map((x, i) => `<tr><td class="c">${i + 1}</td><td><b>${esc(x.t.code || '')}</b> ${esc(paTpText(x.t))}</td><td class="c">${kk}</td><td>Tes tertulis / penugasan / observasi</td></tr>`).join('')}</tbody></table>`;
  }
  function paAsmList(D, cls, subj) {
    const s = st(), ta = D.tahunAjaran;
    return s.assessments.filter(a => a.classId === cls.id && a.subjectId === subj.id && String(a.periode || S.periode()).indexOf(ta) === 0)
      .sort((a, b) => String(a.periode || '').localeCompare(String(b.periode || '')) || (a.date || '').localeCompare(b.date || ''));
  }
  /** Seluruh paket perangkat ajar (HTML siap cetak). mods = dokumen modul ajar yang dipilih. */
  function paBundle(D, cls, subj, mods) {
    const s = st(), K = Object.assign(kartuDefaults(s), s.settings.kartu || {}), sh = k => D.show[k] !== false;
    const xs = paTps(D, subj), tglTtd = (K.kota ? K.kota + ', ' : '') + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const ttd = `<div class="pa-ttd"><div>Mengetahui,<br>Kepala Sekolah<div class="pa-sign"></div><b>${esc(K.kepala || '..............................')}</b><br>NIP. ${esc(K.nip || '..............................')}</div><div>${esc(tglTtd)}<br>Guru Mata Pelajaran<div class="pa-sign"></div><b>${esc(D.guru || '..............................')}</b><br>NIP. ${esc(D.nip || '..............................')}</div></div>`;
    const secs = []; let L = 0; const letter = () => String.fromCharCode(65 + (L++));
    const add = (k, title, html, land) => { if (sh(k)) secs.push({ k, no: 'BAGIAN ' + letter(), title, html, land }); };
    add('cp', 'Capaian Pembelajaran', `<div class="pa-cp">${D.cp ? esc(D.cp).replace(/\n/g, '<br>') : '<i>(Capaian pembelajaran belum diisi.)</i>'}</div>`);
    add('atp', 'Alur Tujuan Pembelajaran', `<p>Tujuan pembelajaran disusun berurutan dari yang mendasar menuju yang lebih kompleks sebagai alur pembelajaran selama satu tahun ajaran.</p>
      <table class="pa-t"><thead><tr><th style="width:9mm">No</th><th style="width:18mm">Kode</th><th>Tujuan Pembelajaran</th><th style="width:20mm">Alokasi (JP)</th><th style="width:20mm">Semester</th></tr></thead>
      <tbody>${xs.map((x, i) => `<tr><td class="c">${i + 1}</td><td class="c">${esc(x.t.code || '')}</td><td>${esc(paTpText(x.t))}</td><td class="c">${x.jp || '-'}</td><td class="c">${x.sem}</td></tr>`).join('')}</tbody></table>`);
    add('me', 'Rincian Minggu Efektif', `<h3 class="pa-h3">Semester 1 (Ganjil)</h3>${paMeTable(D, 1)}<h3 class="pa-h3">Semester 2 (Genap)</h3>${paMeTable(D, 2)}`);
    add('prota', 'Program Tahunan', `<table class="pa-t"><thead><tr><th style="width:20mm">Semester</th><th style="width:9mm">No</th><th>Tujuan Pembelajaran / Materi</th><th style="width:24mm">Alokasi waktu</th></tr></thead><tbody>
      ${[1, 2].map(sem => { const g = xs.filter(x => x.sem === sem), tot = g.reduce((n, x) => n + (x.jp || 0), 0); return g.map((x, i) => `<tr>${i === 0 ? `<td class="c" rowspan="${g.length + 1}"><b>${sem}</b><br>${sem === 1 ? 'Ganjil' : 'Genap'}</td>` : ''}<td class="c">${i + 1}</td><td><b>${esc(x.t.code || '')}</b> ${esc(paTpText(x.t))}</td><td class="c">${x.jp || 0} JP</td></tr>`).join('') + (g.length ? `<tr class="pa-sub"><td colspan="2"><b>Jumlah semester ${sem}</b></td><td class="c"><b>${tot} JP</b></td></tr>` : ''); }).join('')}
      <tr class="pa-sub"><td colspan="3"><b>JUMLAH SATU TAHUN</b></td><td class="c"><b>${xs.reduce((n, x) => n + (x.jp || 0), 0)} JP</b></td></tr></tbody></table>`);
    if (sh('promes')) [1, 2].forEach(sem => secs.push({ k: 'promes', no: 'BAGIAN ' + letter(), title: 'Program Semester ' + sem + (sem === 1 ? ' (Ganjil)' : ' (Genap)'), html: paPromesTable(D, subj, sem, false), land: true }));
    add('kktp', 'Kriteria Ketercapaian Tujuan Pembelajaran', paKktpHTML(D, subj));
    const asm = paAsmList(D, cls, subj);
    add('asm', 'Rencana & Daftar Asesmen', `<p>Asesmen dirancang untuk memantau proses (formatif) dan mengukur capaian (sumatif) setiap tujuan pembelajaran.</p>
      <table class="pa-t"><thead><tr><th style="width:9mm">No</th><th style="width:18mm">Semester</th><th style="width:34mm">Jenis asesmen</th><th>Judul / cakupan</th><th style="width:24mm">Tanggal</th><th style="width:28mm">TP</th></tr></thead>
      <tbody>${asm.length ? asm.map((a, i) => `<tr><td class="c">${i + 1}</td><td class="c">${/genap/.test(a.periode || '') ? '2' : '1'}</td><td>${esc((T[a.type] || {}).name || a.type)}</td><td>${esc(a.title || '')}</td><td class="c">${a.date ? tgl(a.date) : '-'}</td><td>${(a.tpIds || []).map(id => { const t = (subj.tps || []).find(x => x.id === id); return t ? esc(t.code || '') : ''; }).filter(Boolean).join(', ') || '-'}</td></tr>`).join('')
        : '<tr><td colspan="6" class="c" style="padding:4mm">Belum ada asesmen yang dibuat untuk kelas & mapel ini.</td></tr>'}</tbody></table>
      <p class="pa-note">Diagnostik di awal pembelajaran · Formatif selama proses · SLM di akhir lingkup materi · STS di tengah semester · SAS/SAT di akhir semester/tahun.</p>`);
    const modDocs = sh('modul') ? (mods || []) : [];
    const isi = secs.map(x => `<li><span>${x.no}</span>${esc(x.title)}</li>`).concat(modDocs.map((m, i) => `<li><span>LAMPIRAN ${i + 1}</span>Modul Ajar: ${esc((m.doc.m || {}).judul || m.title || '')}</li>`)).join('');
    const cover = sh('cover') ? `<section class="pa-pg pa-cover"><div class="pa-cv-frame"><div class="pa-cv-k">KURIKULUM MERDEKA</div><h1>PERANGKAT AJAR</h1><div class="pa-cv-m">${esc(subj.name)}</div>
      ${K.logo ? `<img src="${K.logo}" class="pa-cv-logo" alt="">` : '<div class="pa-cv-logo pa-cv-ph">🏫</div>'}
      <table class="pa-cv-t"><tr><td>Kelas / Fase</td><td>: ${esc(cls.name)} / ${esc(cls.fase || '-')}</td></tr><tr><td>Tahun Ajaran</td><td>: ${esc(D.tahunAjaran)}</td></tr><tr><td>Disusun oleh</td><td>: <b>${esc(D.guru || '')}</b></td></tr>${D.nip ? `<tr><td>NIP</td><td>: ${esc(D.nip)}</td></tr>` : ''}</table>
      <div class="pa-cv-s">${esc(s.settings.schoolName || '')}<small>${esc(K.kota || '')} · ${esc(D.tahunAjaran)}</small></div></div></section>` : '';
    const sah = sh('sah') ? `<section class="pa-pg"><div class="pa-h"><span>&nbsp;</span><h2>Lembar Pengesahan</h2></div>
      <p style="margin-top:6mm">Perangkat ajar mata pelajaran <b>${esc(subj.name)}</b> kelas <b>${esc(cls.name)}</b> (Fase ${esc(cls.fase || '-')}) tahun ajaran <b>${esc(D.tahunAjaran)}</b> pada <b>${esc(s.settings.schoolName || '')}</b> ini telah disusun berdasarkan Kurikulum Merdeka dan diperiksa untuk digunakan sebagai pedoman pelaksanaan pembelajaran dan asesmen.</p>
      <p>Perangkat ajar ini memuat: ${secs.map(x => x.title).concat(modDocs.length ? ['Modul Ajar (' + modDocs.length + ')'] : []).join(', ')}.</p>${ttd}</section>` : '';
    const daftar = sh('isi') ? `<section class="pa-pg"><div class="pa-h"><span>&nbsp;</span><h2>Daftar Isi</h2></div><ol class="pa-toc">${isi}</ol></section>` : '';
    return `<div class="pa-print">${cover}${sah}${daftar}${secs.map(x => `<section class="pa-pg${x.land ? ' pa-land' : ''}">${paHead(x.no, x.title, D, cls, subj)}${x.html}${x.k === 'prota' || x.k === 'kktp' ? ttd : ''}</section>`).join('')}
      ${modDocs.map(m => `<div class="ma-print pa-mod">${modulHTML(m.doc)}</div>`).join('')}</div>`;
  }

  function viewPerangkat() {
    setTitle('🗂️ Perangkat Ajar Lengkap', 'Susun CP, ATP, Prota, Promes, minggu efektif, KKTP, dan rencana asesmen — lalu cetak satu paket rapi bersama modul ajar Anda.');
    renderCtx(false);
    const s = st();
    if (!s.classes.length || !s.subjects.length) return { html: '<div class="card empty">Buat kelas dan mata pelajaran (beserta TP) dulu di <a href="#/data">Kelas, Murid & Mapel</a>.</div>' };
    const cls = S.cls(paState.cls) || S.cls(s.ui.classId) || s.classes[0], subj = S.subj(paState.subj) || S.subj(s.ui.subjectId) || s.subjects[0];
    paState.cls = cls.id; paState.subj = subj.id;
    const D = paDoc(cls, subj), xs = paTps(D, subj), sv = S.mode === 'server';
    if (sv && paState.mods === null) { paState.mods = 'loading'; S.api('ai/modul').then(r => { paState.mods = r.items || []; if (/^#\/perangkat/.test(location.hash)) route(); }).catch(() => { paState.mods = []; }); }
    const sum = sem => xs.filter(x => x.sem === sem).reduce((n, x) => n + (x.jp || 0), 0), cap = sem => paEff(D, sem).length * (+D.jpMinggu || 0);
    const tabs = [['cp', '1 · CP & Identitas'], ['atp', '2 · ATP & Prota'], ['promes', '3 · Promes & Minggu Efektif'], ['cetak', '4 · Cetak Paket']];
    const filled = { cp: !!D.cp.trim(), atp: xs.length > 0 && xs.every(x => x.jp > 0), promes: xs.length > 0 && xs.every(x => !x.jp || x.w.length) };
    const head = `<div class="card pa-bar"><label class="field"><span>Kelas</span><select id="pa-cls">${s.classes.map(c => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label class="field"><span>Mata pelajaran</span><select id="pa-subj">${s.subjects.map(m => `<option value="${m.id}" ${m.id === subj.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
        <label class="field" style="max-width:120px"><span>JP / minggu</span><input type="number" min="1" max="20" id="pa-jpm" value="${+D.jpMinggu || 4}"></label>
        <div class="pa-ta"><small>Tahun ajaran</small><b>${esc(D.tahunAjaran)}</b></div></div>
      <div class="tabs pa-tabs">${tabs.map(([k, l]) => `<button class="${paState.tab === k ? 'on' : ''}" data-act="pa-tab" data-t="${k}">${filled[k] ? '<span class="pa-ok">✓</span>' : ''}${l}</button>`).join('')}</div>`;
    let body = '';
    if (!xs.length && paState.tab !== 'cp') body = `<div class="card empty">🎯 Mapel <b>${esc(subj.name)}</b> belum punya Tujuan Pembelajaran. <a href="#/data/mapel">Isi TP di menu Kelas, Murid & Mapel</a> — ATP, Prota, dan Promes akan tersusun otomatis.</div>`;
    else if (paState.tab === 'cp') body = `<div class="card"><h3 style="margin-top:0">🎯 Capaian Pembelajaran</h3>
        <p class="small muted">Tempel teks CP resmi untuk mapel & fase ini (rasional, tujuan, karakteristik, dan capaian per elemen). Baris baru dipertahankan saat dicetak.</p>
        <textarea id="pa-cp" rows="12" placeholder="Contoh: Pada akhir Fase ${esc(cls.fase || 'D')}, peserta didik mampu …">${esc(D.cp)}</textarea></div>
      <div class="card"><h3 style="margin-top:0">✍️ Identitas penyusun</h3><div class="row"><label class="field"><span>Nama guru penyusun</span><input id="pa-guru" value="${esc(D.guru || '')}"></label><label class="field"><span>NIP</span><input id="pa-nip" value="${esc(D.nip || '')}"></label></div>
        <p class="small muted" style="margin:0">Nama sekolah, logo, kepala sekolah, NIP & kota diambil dari <a href="#/kartu">Kartu Ujian → identitas sekolah</a>.</p></div>`;
    else if (paState.tab === 'atp') body = `<div class="card"><div class="card-head"><h3>🧭 Alur Tujuan Pembelajaran & alokasi waktu</h3><div class="btns"><button class="btn soft sm" data-act="pa-rata">⚖️ Bagi rata JP</button></div></div>
        <p class="small muted" style="margin-top:0">Urutan TP mengikuti urutan di menu Mapel. Atur JP dan semester setiap TP — Prota dan Promes menyesuaikan otomatis.</p>
        <div class="table-wrap"><table class="pa-edit"><thead><tr><th>No</th><th>Tujuan Pembelajaran</th><th class="num">JP</th><th>Semester</th><th class="num">Minggu</th></tr></thead><tbody>
        ${xs.map((x, i) => `<tr><td>${i + 1}</td><td><b>${esc(x.t.code || '')}</b> ${esc(paTpText(x.t))}</td><td class="num"><input type="number" min="0" max="400" data-pj="${x.t.id}" value="${x.jp || ''}" style="width:76px"></td>
          <td><select data-ps="${x.t.id}"><option value="1" ${x.sem === 1 ? 'selected' : ''}>1 · Ganjil</option><option value="2" ${x.sem === 2 ? 'selected' : ''}>2 · Genap</option></select></td><td class="num">${Math.ceil((x.jp || 0) / Math.max(1, +D.jpMinggu || 1))}</td></tr>`).join('')}</tbody></table></div>
        <div class="pa-cap">${[1, 2].map(sem => { const a = sum(sem), c = cap(sem), pct = c ? Math.min(100, Math.round(a / c * 100)) : 0; return `<div><div class="pa-cap-h"><b>Semester ${sem}</b><span class="${a > c ? 'bad' : ''}">${a} / ${c} JP efektif</span></div><div class="onb-bar"><i style="width:${pct}%;${a > c ? 'background:#ef4444' : ''}"></i></div>${a > c ? '<small class="bad">Melebihi JP efektif — kurangi JP atau pindahkan TP.</small>' : `<small class="muted">Sisa ${c - a} JP untuk asesmen & penguatan.</small>`}</div>`; }).join('')}</div></div>`;
    else if (paState.tab === 'promes') body = `<div class="card"><div class="card-head"><div class="tabs" style="margin:0">${[1, 2].map(sem => `<button class="${paState.sem === sem ? 'on' : ''}" data-act="pa-sem" data-s="${sem}">Semester ${sem} · ${sem === 1 ? 'Jul–Des' : 'Jan–Jun'}</button>`).join('')}</div>
        <div class="btns"><button class="btn soft sm" data-act="pa-auto">🪄 Susun otomatis</button></div></div>
        <p class="small muted" style="margin-top:0">Klik <b>nomor minggu</b> untuk menandai minggu tidak efektif (libur, MPLS, asesmen sumatif). Klik <b>kotak</b> untuk menambah/menghapus jadwal TP. <b>Susun otomatis</b> mengisi minggu efektif berurutan sesuai JP.</p>
        <div class="table-wrap pa-paper">${paPromesTable(D, subj, paState.sem, true)}</div></div>
      <div class="card"><h3 style="margin-top:0">📆 Rincian minggu efektif — semester ${paState.sem}</h3><div class="pa-paper">${paMeTable(D, paState.sem)}</div></div>`;
    else {
      const mods = Array.isArray(paState.mods) ? paState.mods : [];
      body = `<div class="pa-grid"><div class="card"><h3 style="margin-top:0">📦 Isi paket</h3><div class="pa-secs">${PA_SEC.map(([k, ic, l]) => `<label class="check"><input type="checkbox" data-sh="${k}" ${D.show[k] !== false ? 'checked' : ''}> ${ic} ${l}</label>`).join('')}</div>
          ${sv ? `<h4 style="margin:14px 0 6px">📘 Modul ajar yang dilampirkan</h4>${paState.mods === 'loading' || paState.mods === null ? '<p class="small muted">Memuat modul…</p>' : mods.length ? `<div class="pa-mods">${mods.map(m => `<label class="check"><input type="checkbox" data-mod="${m.id}" ${(D.modul || []).includes(m.id) ? 'checked' : ''}> ${esc(m.title)}</label>`).join('')}</div>` : '<p class="small muted">Belum ada modul ajar. <a href="#/ai">Susun modul ajar dengan AI</a>.</p>'}` : ''}
          <div class="btns" style="margin-top:16px"><button class="btn" data-act="pa-print">🖨 Cetak / Simpan PDF</button></div>
          <p class="small muted">Tips: pada jendela cetak pilih <b>Simpan sebagai PDF</b>. Promes otomatis dicetak mendatar (landscape).</p></div>
        <div class="card pa-prev-card"><div class="card-head"><h3>👁 Pratinjau</h3><span class="small muted">tanpa modul ajar</span></div><div class="pa-prev">${paBundle(D, cls, subj, [])}</div></div></div>`;
    }
    const persist = (re) => { paCommit(D); if (re) route(); };
    return { html: head + body, actions: {
      'pa-tab': el => { paState.tab = el.dataset.t; route(); },
      'pa-sem': el => { paState.sem = +el.dataset.s; route(); },
      'pa-rata': async () => { if (!await confirmBox('Bagi JP rata untuk semua TP berdasarkan minggu efektif, lalu susun ulang Promes?', 'Bagi Rata')) return; paBagiRata(D, subj); persist(true); toast('JP dibagi rata dan Promes disusun ulang.'); },
      'pa-auto': () => { const over = paAuto(D, subj, paState.sem); persist(true); toast(over ? over + ' TP tidak muat di minggu efektif — kurangi JP atau tandai lebih sedikit minggu libur.' : 'Promes semester ' + paState.sem + ' tersusun.', over ? 'bad' : undefined); },
      'pa-ne': el => { const k = el.dataset.k; if (D.ne[k]) delete D.ne[k]; else D.ne[k] = 1; Object.keys(D.tp).forEach(t => { if (D.tp[t].w && D.ne[k]) D.tp[t].w = D.tp[t].w.filter(x => x !== k); }); persist(true); },
      'pa-cell': el => { const t = el.dataset.t, k = el.dataset.k, w = new Set((D.tp[t] || {}).w || []); if (w.has(k)) w.delete(k); else w.add(k); paSet(D, t, 'w', Array.from(w)); persist(true); },
      'pa-print': async () => {
        const ids = D.show.modul !== false ? (D.modul || []) : [], mods = [];
        if (ids.length) { toast('Menyiapkan modul ajar…'); for (const id of ids) { try { mods.push(await S.api('ai/modul/' + id)); } catch (e) { /* modul terhapus */ } } }
        printSheet(paBundle(D, cls, subj, mods));
      }
    }, mount: v => {
      const on = (sel, ev, fn) => { const el = $(sel, v); if (el) el.addEventListener(ev, fn); };
      on('#pa-cls', 'change', e => { paState.cls = e.target.value; route(); });
      on('#pa-subj', 'change', e => { paState.subj = e.target.value; route(); });
      on('#pa-jpm', 'change', e => { D.jpMinggu = Math.max(1, Math.min(20, +e.target.value || 4)); persist(true); });
      on('#pa-cp', 'input', e => { D.cp = e.target.value; persist(false); });
      on('#pa-guru', 'input', e => { D.guru = e.target.value; persist(false); });
      on('#pa-nip', 'input', e => { D.nip = e.target.value; persist(false); });
      $$('[data-pj]', v).forEach(el => el.addEventListener('change', () => { paSet(D, el.dataset.pj, 'jp', Math.max(0, +el.value || 0)); persist(true); }));
      $$('[data-ps]', v).forEach(el => el.addEventListener('change', () => { paSet(D, el.dataset.ps, 'sem', +el.value); paSet(D, el.dataset.ps, 'w', []); persist(true); }));
      $$('[data-sh]', v).forEach(el => el.addEventListener('change', () => { D.show[el.dataset.sh] = el.checked; persist(true); }));
      $$('[data-mod]', v).forEach(el => el.addEventListener('change', () => { const set = new Set(D.modul || []); if (el.checked) set.add(el.dataset.mod); else set.delete(el.dataset.mod); D.modul = Array.from(set); persist(false); }));
    } };
  }

  /* ---------- Bank Soal Komunitas (v5.41) ---------- */
  const kom = { tab: 'jelajah', q: '', mapel: '', jenjang: '', sort: 'new', page: 0, list: null, total: 0, mapels: [], mine: null, det: null, busy: false };
  const KOM_FASE = { A: 'Fase A · Kelas 1–2 SD', B: 'Fase B · Kelas 3–4 SD', C: 'Fase C · Kelas 5–6 SD', D: 'Fase D · SMP', E: 'Fase E · Kelas 10', F: 'Fase F · Kelas 11–12' };
  const komEmoji = x => { const m = SUBJ_EMOJI.find(y => y[0].test(x.mapel + ' ' + x.title)); return m ? m[1] : '📝'; };
  const komHue = x => { let h = 0; for (const c of String(x.mapel || x.title)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };
  const komTypes = x => (x.types || []).slice(0, 6).map(t => QT.TYPES[t] ? `<span title="${esc(TYPE_LABEL[t] || t)}">${QT.TYPES[t].icon}</span>` : '').join('');
  function komCard(x) {
    return `<div class="kom-card" data-kom="${x.id}"><div class="kom-cover" style="--ch:${komHue(x)}"><span class="kom-em">${komEmoji(x)}</span><span class="kom-n">${x.n} soal</span>${x.jenjang ? `<span class="kom-jj">${esc(x.jenjang)} · ${esc(x.fase)}</span>` : ''}</div>
      <div class="kom-body"><b class="kom-title">${esc(x.title)}</b><div class="kom-mp">${esc(x.mapel)}${x.topik ? ' · ' + esc(x.topik) : ''}</div>
        <div class="kom-by">👤 ${esc(x.author)}${x.school ? ' · ' + esc(x.school) : ''}</div>
        <div class="kom-foot"><span class="kom-ty">${komTypes(x)}</span><span title="Diambil guru lain">⬇ ${x.uses}</span><span title="Disukai">${x.liked ? '❤️' : '🤍'} ${x.likes}</span>${x.taken ? '<span class="pill ok" title="Sudah Anda ambil">✓</span>' : ''}${x.mine ? '<span class="pill pri">Milik Anda</span>' : ''}</div></div></div>`;
  }
  async function komLoad(more) {
    if (kom.busy) return; kom.busy = true;
    const qs = new URLSearchParams({ q: kom.q, mapel: kom.mapel, jenjang: kom.jenjang, sort: kom.sort, page: more ? kom.page + 1 : 0 });
    try { const r = await S.api('komunitas?' + qs); kom.page = r.page; kom.total = r.total; kom.mapels = r.mapels; kom.list = more ? (kom.list || []).concat(r.items) : r.items; }
    catch (e) { toast(e.message, 'bad'); kom.list = kom.list || []; }
    kom.busy = false; if (/^#\/komunitas$/.test(location.hash)) komDraw();
  }
  function komDraw() {
    const box = $('#kom-res'); if (!box) return;
    if (!kom.list) { box.innerHTML = '<div class="card muted">Memuat bank soal komunitas…</div>'; return; }
    box.innerHTML = kom.list.length ? `<p class="small muted" style="margin:0 0 10px">${kom.total} paket soal${kom.q || kom.mapel || kom.jenjang ? ' cocok dengan pencarian' : ' dibagikan guru se-Indonesia'}</p>
        <div class="kom-grid">${kom.list.map(komCard).join('')}</div>${kom.list.length < kom.total ? '<div class="btns" style="justify-content:center;margin-top:16px"><button class="btn soft" id="kom-more">Muat lebih banyak</button></div>' : ''}`
      : `<div class="card empty"><div class="big">🌱</div>${kom.q || kom.mapel || kom.jenjang ? 'Belum ada paket soal yang cocok. Coba kata kunci lain.' : 'Bank soal komunitas masih kosong.'}<br><button class="btn" style="margin-top:12px" data-act="kom-share">📤 Jadilah yang pertama berbagi</button></div>`;
    $$('[data-kom]', box).forEach(c => c.onclick = () => { location.hash = '#/komunitas/' + c.dataset.kom; });
    const mb = $('#kom-more'); if (mb) mb.onclick = () => { mb.disabled = true; mb.textContent = 'Memuat…'; komLoad(true); };
  }
  function komShareModal(pre) {
    const s = st(), mine = s.questionSets.filter(q => canEditQset(q) && (q.questions || []).length >= 3);
    if (!mine.length) return toast('Anda belum punya paket soal (minimal 3 soal) untuk dibagikan.', 'bad');
    const q0 = S.qset(pre && pre.qsetId) || mine[0], ex = pre && pre.existing;
    const mapels = Array.from(new Set(MAPEL_LIST.concat(s.subjects.map(x => x.name)))).sort((a, b) => a.localeCompare(b, 'id'));
    const guessMapel = q => { const sj = s.subjects.find(x => x.id === q.subjectId) || s.subjects[0]; return (ex && ex.mapel) || (sj ? sj.name : ''); };
    const cls = S.cls(s.ui.classId) || s.classes[0];
    const m = modal(`<h2>📤 Bagikan ke Bank Soal Komunitas</h2><p class="small muted" style="margin-top:0">Paket soal Anda bisa dicari, dipratinjau, dan diambil salinannya oleh guru lain di seluruh Indonesia. Yang dibagikan <b>hanya soal & kunci</b> — tanpa data murid, nilai, atau kelas.</p>
      <label class="field"><span>Paket soal</span><select id="ks-qs">${mine.map(q => `<option value="${q.id}" ${q === q0 ? 'selected' : ''}>${esc(q.title)} — ${q.questions.length} soal</option>`).join('')}</select></label>
      <label class="field"><span>Judul di komunitas</span><input id="ks-t" maxlength="200" value="${esc((ex && ex.title) || q0.title)}"></label>
      <div class="row"><label class="field"><span>Mata pelajaran</span><select id="ks-mp"><option value="">— pilih —</option>${mapels.map(x => `<option ${x === guessMapel(q0) ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
        <label class="field" style="max-width:220px"><span>Fase</span><select id="ks-f">${Object.keys(KOM_FASE).map(f => `<option value="${f}" ${f === ((ex && ex.fase) || (cls && cls.fase) || 'D') ? 'selected' : ''}>${KOM_FASE[f]}</option>`).join('')}</select></label>
        <label class="field" style="max-width:110px"><span>Kelas</span><input id="ks-k" maxlength="20" value="${esc((ex && ex.kelas) || (cls ? (gradeOf(cls.name) || {}).g || '' : ''))}" placeholder="mis. 7"></label></div>
      <label class="field"><span>Topik / bab</span><input id="ks-tp" maxlength="200" value="${esc((ex && ex.topik) || '')}" placeholder="mis. Klasifikasi makhluk hidup"></label>
      <label class="field"><span>Keterangan singkat <small class="muted">(opsional)</small></span><textarea id="ks-d" maxlength="1500" style="min-height:60px" placeholder="mis. Cocok untuk SLM bab 1, sudah dipakai di kelas 7, tingkat kesulitan campuran.">${esc((ex && ex.desc) || '')}</textarea></label>
      <label class="check"><input type="checkbox" id="ks-anon" ${ex && ex.author === 'Guru Indonesia' ? 'checked' : ''}> Sembunyikan nama saya & sekolah (tampil sebagai "Guru Indonesia")</label>
      <label class="check ks-ok"><input type="checkbox" id="ks-ok"> Saya menyatakan soal ini <b>karya sendiri atau boleh dibagikan</b>, tidak melanggar hak cipta, tidak memuat data pribadi murid, serta tidak mengandung SARA/pornografi. Saya bisa menariknya kapan saja.</label>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="ks-go">📤 ${ex ? 'Perbarui' : 'Bagikan'}</button></div>`, { wide: true, noFocus: true });
    $('#ks-qs', m).onchange = e => { const q = S.qset(e.target.value); $('#ks-t', m).value = q.title; };
    $('#ks-go', m).onclick = async () => {
      const body = { qsetId: $('#ks-qs', m).value, title: $('#ks-t', m).value.trim(), mapel: $('#ks-mp', m).value, fase: $('#ks-f', m).value, kelas: $('#ks-k', m).value.trim(), topik: $('#ks-tp', m).value.trim(), desc: $('#ks-d', m).value.trim(), anon: $('#ks-anon', m).checked, setuju: $('#ks-ok', m).checked };
      if (!body.title) return toast('Isi judulnya.', 'bad'); if (!body.mapel) return toast('Pilih mata pelajaran.', 'bad'); if (!body.setuju) return toast('Centang pernyataan berbagi terlebih dahulu.', 'bad');
      const b = $('#ks-go', m); b.disabled = true; b.textContent = 'Mengirim…';
      try { const r = await S.api('komunitas/bagikan', { body }); closeModal(); toast(r.updated ? 'Paket di komunitas diperbarui.' : 'Terima kasih sudah berbagi! 🎉 Paket soal Anda kini bisa dipakai guru lain.'); kom.mine = null; kom.list = null; location.hash = '#/komunitas/' + r.id; }
      catch (e) { b.disabled = false; b.textContent = '📤 Bagikan'; toast(e.message, 'bad'); }
    };
  }
  async function komTake(x) {
    try {
      const r = await S.api('komunitas/' + encodeURIComponent(x.id) + '/ambil', { body: {} });
      const qs = { id: S.uid('qs'), title: r.title, questions: JSON.parse(JSON.stringify(r.questions || [])), instructions: r.instructions || '', folder: 'Dari Komunitas', created: Date.now(),
        source: '🌐 Komunitas · ' + r.author + (r.school ? ' (' + r.school + ')' : ''), komId: r.id, ...ownerStamp() };
      st().questionSets.push(qs); S.save();
      toast('Tersalin ke Perpustakaan Soal (folder "Dari Komunitas"). Silakan sesuaikan.');
      return qs;
    } catch (e) { toast(e.message, 'bad'); return null; }
  }
  function viewKomunitas(id) {
    if (id) return viewKomunitasItem(id);
    setTitle('🌐 Bank Soal Komunitas', 'Ribuan soal dari guru se-Indonesia — cari, pratinjau, ambil salinannya, lalu sesuaikan. Bagikan paket soal Anda untuk membantu guru lain.');
    renderCtx(false);
    const tabs = `<div class="tabs"><button class="${kom.tab === 'jelajah' ? 'on' : ''}" data-act="kom-tab" data-t="jelajah">🔎 Jelajahi</button><button class="${kom.tab === 'saya' ? 'on' : ''}" data-act="kom-tab" data-t="saya">📤 Dibagikan Saya</button></div>`;
    let html;
    if (kom.tab === 'jelajah') {
      if (!kom.list) komLoad(false);
      html = `<div class="card kom-hero"><div class="kom-hero-t"><h3>🌐 Temukan soal siap pakai</h3><p class="small muted" style="margin:2px 0 0">Semua paket bisa dipratinjau sebelum diambil. Salinan menjadi milik Anda dan bisa diubah bebas.</p></div><button class="btn" data-act="kom-share">📤 Bagikan Paket Soal</button>
          <div class="kom-tools"><input id="kom-q" type="search" placeholder="🔎 Cari judul, topik, penyusun, sekolah…" value="${esc(kom.q)}">
            <select id="kom-mp"><option value="">Semua mapel</option>${Array.from(new Set(kom.mapels.concat(kom.mapel ? [kom.mapel] : []))).map(x => `<option ${x === kom.mapel ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
            <select id="kom-sort">${[['new', 'Terbaru'], ['pop', 'Paling banyak diambil'], ['like', 'Paling disukai']].map(([v, l]) => `<option value="${v}" ${kom.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="seg kom-jjs" style="margin:10px 0 0">${[['', 'Semua jenjang'], ['SD', 'SD/MI'], ['SMP', 'SMP/MTs'], ['SMA', 'SMA/SMK/MA']].map(([v, l]) => `<button class="${kom.jenjang === v ? 'on' : ''}" data-act="kom-jj" data-v="${v}">${l}</button>`).join('')}</div></div>
        <div id="kom-res"></div>`;
    } else {
      if (!kom.mine) S.api('komunitas/saya').then(r => { kom.mine = r.items; if (/^#\/komunitas$/.test(location.hash)) route(); }).catch(e => { kom.mine = []; toast(e.message, 'bad'); });
      const L = kom.mine || [], uses = L.reduce((n, x) => n + x.uses, 0), likes = L.reduce((n, x) => n + x.likes, 0);
      html = `<div class="ar-kpi"><div><b>${L.length}</b><span>paket dibagikan</span></div><div><b>${uses}</b><span>kali diambil guru lain</span></div><div><b>${likes}</b><span>suka</span></div></div>
        <div class="card"><div class="card-head"><h3>📤 Paket soal yang saya bagikan</h3><button class="btn sm" data-act="kom-share">＋ Bagikan paket</button></div>
        ${!kom.mine ? '<p class="muted">Memuat…</p>' : L.length ? `<div class="kom-mine">${L.map(x => `<div class="kom-mrow"><div class="kom-cover sm" style="--ch:${komHue(x)}"><span class="kom-em">${komEmoji(x)}</span></div>
          <div style="flex:1;min-width:0"><b>${esc(x.title)}</b> ${x.status === 'pub' ? '<span class="pill ok">Tayang</span>' : '<span class="pill warn" title="Dilaporkan beberapa guru — sedang ditinjau pemilik platform">⏸ Ditinjau</span>'}
            <div class="small muted">${esc(x.mapel)} · ${esc(x.jenjang)} ${esc(x.fase)} · ${x.n} soal · ⬇ ${x.uses} · ❤ ${x.likes} · diperbarui ${new Date(x.updated).toLocaleDateString('id-ID')}</div></div>
          <a class="btn ghost sm" href="#/komunitas/${x.id}">👁</a>${S.qset(x.sourceId) ? `<button class="btn soft sm" data-act="kom-upd" data-q="${x.sourceId}" data-id="${x.id}" title="Kirim isi terbaru paket soal">🔄 Perbarui</button>` : ''}<button class="btn ghost sm" data-act="kom-pull" data-id="${x.id}" title="Tarik dari komunitas">🗑</button></div>`).join('')}</div>`
          : '<div class="empty"><div class="big">🤝</div>Belum ada. Bagikan paket soal terbaik Anda — guru lain akan sangat terbantu.</div>'}</div>`;
    }
    return { html: tabs + html, actions: {
      'kom-tab': el => { kom.tab = el.dataset.t; route(); },
      'kom-jj': el => { kom.jenjang = el.dataset.v; kom.list = null; route(); },
      'kom-share': () => komShareModal(),
      'kom-upd': el => { const x = (kom.mine || []).find(y => y.id === el.dataset.id); komShareModal({ qsetId: el.dataset.q, existing: x }); },
      'kom-pull': async el => { if (!await confirmBox('Tarik paket ini dari komunitas? Salinan yang sudah diambil guru lain tetap ada pada mereka.', 'Tarik')) return;
        try { await S.api('komunitas/' + el.dataset.id + '/tarik', { body: {} }); kom.mine = null; kom.list = null; toast('Paket ditarik.'); route(); } catch (e) { toast(e.message, 'bad'); } }
    }, mount: v => {
      komDraw();
      const q = $('#kom-q', v); if (q) q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => { kom.q = q.value.trim(); komLoad(false); }, 350); };
      const mp = $('#kom-mp', v); if (mp) mp.onchange = () => { kom.mapel = mp.value; komLoad(false); };
      const so = $('#kom-sort', v); if (so) so.onchange = () => { kom.sort = so.value; komLoad(false); };
    } };
  }
  function viewKomunitasItem(id) {
    setTitle('🌐 Bank Soal Komunitas', 'Pratinjau paket soal sebelum diambil');
    renderCtx(false);
    if (!kom.det || kom.det.id !== id) {
      if (!kom.det || kom.det._loading !== id) { kom.det = { _loading: id }; S.api('komunitas/' + encodeURIComponent(id)).then(r => { kom.det = r; if (location.hash === '#/komunitas/' + id) route(); }).catch(e => { kom.det = { id, _err: e.message }; if (location.hash === '#/komunitas/' + id) route(); }); }
      return { html: '<div class="card muted">Memuat paket soal…</div>' };
    }
    const x = kom.det, back = '<div class="btns no-print" style="margin-bottom:12px"><a class="btn ghost sm" href="#/komunitas">← Bank Soal Komunitas</a></div>';
    if (x._err) return { html: back + `<div class="card empty">${esc(x._err)}</div>` };
    const qs = x.questions || [], pts = qs.reduce((t, q) => t + (+q.points || 0), 0);
    const html = `${back}<div class="card kom-det"><div class="kom-cover big" style="--ch:${komHue(x)}"><span class="kom-em">${komEmoji(x)}</span><span class="kom-n">${x.n} soal</span></div>
      <div style="flex:1;min-width:0"><h2 style="margin:0 0 6px">${esc(x.title)}</h2>
        <div class="btns" style="gap:6px"><span class="pill pri">${esc(x.mapel)}</span>${x.jenjang ? `<span class="pill">${esc(x.jenjang)} · ${esc(KOM_FASE[x.fase] || x.fase)}</span>` : ''}${x.kelas ? `<span class="pill">Kelas ${esc(x.kelas)}</span>` : ''}${x.topik ? `<span class="pill">📌 ${esc(x.topik)}</span>` : ''}${x.status !== 'pub' ? '<span class="pill warn">⏸ Sedang ditinjau</span>' : ''}</div>
        <p class="small" style="margin:10px 0 4px">👤 <b>${esc(x.author)}</b>${x.school ? ' · ' + esc(x.school) : ''} · dibagikan ${new Date(x.created).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <p class="small muted" style="margin:0 0 8px">${typeSummary(qs)} · ${fmt(pts)} poin · ⬇ diambil ${x.uses}× · ❤ ${x.likes}</p>
        ${x.desc ? `<p class="kom-desc">${esc(x.desc)}</p>` : ''}
        <div class="btns"><button class="btn lg" data-act="kom-take">${x.taken ? '⬇ Ambil lagi' : '⬇ Ambil ke Perpustakaan Saya'}</button>
          ${x.mine ? '' : `<button class="btn ${x.liked ? 'soft' : 'ghost'}" data-act="kom-like">${x.liked ? '❤️ Disukai' : '🤍 Suka'}</button><button class="btn ghost" data-act="kom-report" ${x.reported ? 'disabled' : ''}>${x.reported ? '⚑ Sudah dilaporkan' : '⚑ Laporkan'}</button>`}</div>
        ${x.taken ? '<p class="small muted" style="margin:6px 0 0">✓ Anda pernah mengambil paket ini.</p>' : ''}</div></div>
      <div class="grid kom-det-grid"><div>${QT.instructionsHTML(x.instructions, qs.map(q => q.type))}<div id="kom-pv">${qs.map((q, k) => previewCard(q, k, qs)).join('')}</div></div>
        <div><div class="card"><h3 style="margin-top:0">💡 Setelah diambil</h3><ul class="small kom-tips"><li>Salinan masuk ke <b>Perpustakaan Soal → 📁 Dari Komunitas</b>.</li><li>Ubah, tambah, atau hapus soal sesuka Anda — paket asli tidak berubah.</li><li>Pakai untuk kuis, ujian online, tugas Kelas Online, atau latihan adaptif.</li></ul></div>
        ${(x.more || []).length ? `<div class="card"><h3 style="margin-top:0">Paket lain dari ${esc(x.author)}</h3>${x.more.map(y => `<a class="kom-mini" href="#/komunitas/${y.id}"><span class="kom-em">${komEmoji(y)}</span><span><b>${esc(y.title)}</b><small>${y.n} soal · ⬇ ${y.uses}</small></span></a>`).join('')}</div>` : ''}</div></div>`;
    return { html, mount: v => mountPreviews(v, qs), actions: {
      'kom-take': async () => { const q = await komTake(x); if (q) { x.taken = true; x.uses += x.mine || x.taken0 ? 0 : 1; x.taken0 = true; kom.list = null;
        const m = modal(`<h2>✅ Paket soal tersalin</h2><p>"${esc(q.title)}" sekarang ada di Perpustakaan Soal Anda (folder <b>Dari Komunitas</b>) dengan ${q.questions.length} soal.</p>
          <div class="foot"><button class="btn ghost" data-close>Tetap di sini</button><a class="btn soft" href="#/bank-soal/${q.id}">✏️ Sesuaikan soal</a><a class="btn" href="#/perpustakaan/${q.id}">📚 Buka di Perpustakaan</a></div>`);
        $$('a', m).forEach(a => a.addEventListener('click', closeModal)); } },
      'kom-like': async () => { try { const r = await S.api('komunitas/' + x.id + '/suka', { body: {} }); x.liked = r.liked; x.likes = r.likes; kom.list = null; route(); } catch (e) { toast(e.message, 'bad'); } },
      'kom-report': () => {
        const m = modal(`<h2>⚑ Laporkan paket soal</h2><p class="small muted" style="margin-top:0">Laporan dikirim ke pengelola platform. Paket otomatis disembunyikan bila dilaporkan beberapa sekolah.</p>
          <div class="kom-why">${['Kunci jawaban banyak yang salah', 'Melanggar hak cipta (menyalin buku/penerbit)', 'Mengandung data pribadi murid', 'Konten tidak pantas / SARA', 'Spam atau bukan soal'].map((t, i) => `<label class="check"><input type="radio" name="kw" value="${esc(t)}" ${i ? '' : 'checked'}> ${t}</label>`).join('')}</div>
          <label class="field"><span>Keterangan tambahan <small class="muted">(opsional)</small></span><input id="kw-x" maxlength="200" placeholder="mis. soal no. 4 kuncinya B, bukan C"></label>
          <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn danger" id="kw-go">Kirim laporan</button></div>`);
        $('#kw-go', m).onclick = async () => { const why = ($('input[name=kw]:checked', m) || {}).value + ($('#kw-x', m).value.trim() ? ' — ' + $('#kw-x', m).value.trim() : '');
          try { await S.api('komunitas/' + x.id + '/lapor', { body: { alasan: why } }); x.reported = true; closeModal(); toast('Terima kasih, laporan terkirim.'); route(); } catch (e) { toast(e.message, 'bad'); } };
      }
    } };
  }
  /* ---- Pemilik: moderasi komunitas ---- */
  async function drawOwnerKom(box) {
    box.innerHTML = '<div class="card muted">Memuat…</div>';
    let r; try { r = await S.api('owner/komunitas'); } catch (e) { box.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
    const rep = r.items.filter(x => x.reports || x.status !== 'pub');
    box.innerHTML = `<div class="ar-kpi"><div><b>${r.total}</b><span>paket di komunitas</span></div><div><b>${r.published}</b><span>tayang</span></div><div><b>${r.uses}</b><span>kali diambil</span></div><div><b>${rep.length}</b><span>perlu ditinjau</span></div></div>
      <div class="card"><h3 style="margin-top:0">⚑ Dilaporkan / disembunyikan</h3>${rep.length ? rep.map(x => `<div class="kom-mrow"><div style="flex:1;min-width:0"><b>${esc(x.title)}</b> ${x.status === 'pub' ? '<span class="pill ok">Tayang</span>' : '<span class="pill warn">Disembunyikan</span>'} <span class="pill bad">⚑ ${x.reports}</span>
          <div class="small muted">${esc(x.mapel)} · ${x.n} soal · ${esc(x.author)}${x.school ? ' · ' + esc(x.school) : ''} · tenant #${x.tenantId}</div>${x.notes.length ? `<ul class="small" style="margin:4px 0 0;padding-left:18px">${x.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>
          <a class="btn ghost sm" href="#/komunitas/${x.id}" target="_blank">👁</a>${x.status === 'pub' ? `<button class="btn soft sm" data-ok="${x.id}" data-a="sembunyikan">⏸ Sembunyikan</button>` : `<button class="btn ok sm" data-ok="${x.id}" data-a="tampilkan">✔ Tayangkan</button>`}<button class="btn danger sm" data-ok="${x.id}" data-a="hapus">🗑</button></div>`).join('') : '<p class="muted">Tidak ada laporan. 👍</p>'}</div>
      <div class="card"><h3 style="margin-top:0">🆕 Terbaru</h3>${r.items.slice(0, 30).map(x => `<div class="kom-mrow"><div style="flex:1;min-width:0"><b>${esc(x.title)}</b><div class="small muted">${esc(x.mapel)} · ${esc(x.jenjang)} ${esc(x.fase)} · ${x.n} soal · ${esc(x.author)} · ⬇ ${x.uses} · ❤ ${x.likes}</div></div><a class="btn ghost sm" href="#/komunitas/${x.id}">👁</a>${x.status === 'pub' ? `<button class="btn ghost sm" data-ok="${x.id}" data-a="sembunyikan" title="Sembunyikan">⏸</button>` : ''}</div>`).join('') || '<p class="muted">Belum ada.</p>'}</div>`;
    $$('[data-ok]', box).forEach(b => b.onclick = async () => {
      if (b.dataset.a === 'hapus' && !await confirmBox('Hapus paket ini dari komunitas secara permanen?', 'Hapus')) return;
      try { await S.api('owner/komunitas/' + b.dataset.ok, { body: { action: b.dataset.a } }); toast('Tersimpan.'); drawOwnerKom(box); } catch (e) { toast(e.message, 'bad'); }
    });
  }

  /* ---------- Riwayat perubahan, cadangan server & keamanan akun (v5.42) ---------- */
  const RW_KIND = { nilai: ['📝', 'Nilai'], presensi: ['🗓️', 'Presensi'], rapor: ['📘', 'Data rapor'], data: ['👥', 'Data'], keamanan: ['🔐', 'Keamanan'], cadangan: ['💾', 'Cadangan'] };
  const RW_PR = { H: 'Hadir', S: 'Sakit', I: 'Izin', A: 'Alpa', T: 'Terlambat' };
  const RW_DOC = { assessments: 'asesmen', classes: 'kelas', subjects: 'mapel', questionSets: 'paket soal', lmsItems: 'materi/tugas', presensi: 'presensi', jurnal: 'jurnal', raporx: 'data rapor', jadwal: 'jadwal', projek: 'projek', arsip: 'arsip', perangkat: 'perangkat ajar' };
  const rwTime = ms => new Date(ms).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const rwDay = ms => new Date(ms).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const rwWhen = ms => ms ? new Date(ms).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';
  function rwField(f) {
    if (!f) return '';
    if (f === 'ket') return 'keterangan';
    const m = /^desc:(.+)$/.exec(f); if (m) { const sj = S.subj(m[1]); return 'deskripsi ' + (sj ? sj.name : 'mapel'); }
    const n = f.split(':'); const lab = { wali: 'wali kelas', waliNip: 'NIP wali', tanggal: 'tanggal rapor', kepsek: 'kepala sekolah', sikap: 'sikap', ekskul: 'ekstrakurikuler', catatan: 'catatan wali', nis: 'NIS', nisn: 'NISN', name: 'nama' }[n[0]];
    return (lab || n[0]) + (n[1] ? ' · ' + n[1] : '');
  }
  function rwVal(x, kind) {
    if (x === null || x === undefined || x === '') return '<span class="muted">—</span>';
    if (kind === 'presensi' && RW_PR[x]) return `<span class="pill ${(PR[x] || [])[1] || ''}">${RW_PR[x]}</span>`;
    return esc(typeof x === 'number' ? fmtNum(x) : String(x));
  }
  const fmtNum = n => (Math.round(n * 100) / 100).toLocaleString('id-ID');
  /** kalimat ringkas satu catatan */
  function rwSentence(it) {
    const who = `<b>${esc(it.user || 'Sistem')}</b>`, n = it.n;
    if (it.kind === 'keamanan') return `${who} — ${esc(it.label)}`;
    if (it.kind === 'cadangan') return `${who} — ${esc(it.label)}`;
    if (it.act === 'hapus' && it.kind === 'data') { const x = it.extra || {}; return `${who} <span class="rw-del">menghapus ${esc(RW_DOC[x.jenis] || 'data')}</span> <b>${esc(it.label || '(tanpa judul)')}</b>${x.murid ? ` (${x.murid} murid)` : ''}`; }
    if (it.act === 'hapus' && it.kind === 'nilai') return `${who} <span class="rw-del">menghapus semua nilai (${n} murid)</span> pada <b>${esc(it.label)}</b>`;
    if (it.kind === 'nilai') return `${who} mengubah <b>${n} nilai</b> pada <b>${esc(it.label)}</b>`;
    if (it.kind === 'presensi') return `${who} mengubah <b>${n} catatan presensi</b> — ${esc(it.label)}`;
    if (it.kind === 'rapor') return `${who} mengubah <b>${n} isian</b> ${esc(it.label)}`;
    if (it.kind === 'data') return `${who} mengubah <b>${n} data</b> kelas/murid`;
    return `${who} — ${esc(it.label)}`;
  }
  function rwItem(it) {
    const K = RW_KIND[it.kind] || ['•', it.kind];
    const ch = it.changes || [];
    return `<div class="rw-it ${it.act === 'hapus' ? 'del' : ''}" data-rw="${it.id}"><div class="rw-ic">${K[0]}</div><div class="rw-b">
        <div class="rw-t">${rwSentence(it)}${it.cls ? ` <span class="pill">${esc(it.cls)}</span>` : ''}</div>
        <div class="rw-m small muted">${rwTime(it.at)} · ${esc(it.dev || '')}${it.ip ? ' · IP ' + esc(it.ip) : ''}</div>
        ${ch.length ? `<details class="rw-d"><summary>Lihat ${ch.length} perubahan</summary><div class="table-wrap"><table class="rw-tb"><thead><tr><th>Murid / isian</th><th>Sebelum</th><th></th><th>Sesudah</th></tr></thead><tbody>
          ${ch.map(c => `<tr><td>${c.n ? esc(c.n) : c.s ? '<span class="muted">(murid terhapus)</span>' : ''}${c.f ? ` <small class="muted">${esc(rwField(c.f))}</small>` : ''}</td><td>${rwVal(c.o, it.kind)}</td><td class="muted">→</td><td>${rwVal(c.v, it.kind)}</td></tr>`).join('')}
        </tbody></table></div></details>` : ''}</div></div>`;
  }
  function viewRiwayat(target) {
    setTitle('🕘 Riwayat Perubahan', 'Siapa mengubah nilai, presensi, rapor, dan data — kapan dan dari perangkat apa');
    renderCtx(false);
    const f = { kind: '', user: '', from: '', to: '', q: '', target: target || '', page: 0 };
    let items = [], total = 0, users = [], V = null;
    const admin = S.user && S.user.role === 'admin';
    const qs = extra => { const p = new URLSearchParams(); Object.entries(Object.assign({}, f, extra || {})).forEach(([k, v]) => { if (v !== '' && v !== null && v !== undefined) p.set(k, v); }); return 'riwayat?' + p.toString(); };
    const draw = v => {
      const box = $('#rw-list', v); if (!box) return;
      if (!items.length) { box.innerHTML = `<div class="empty"><div class="em">🕘</div><p>Belum ada catatan${f.kind || f.q || f.from || f.user ? ' yang cocok dengan saringan' : ''}.</p><p class="small muted">Perubahan nilai, presensi, data rapor, murid, dan penghapusan data dicatat otomatis mulai versi 5.42.</p></div>`; $('#rw-more', v).classList.add('hidden'); return; }
      let day = '', html = '';
      items.forEach(it => { const d = rwDay(it.at); if (d !== day) { day = d; html += `<div class="rw-day">${esc(d)}</div>`; } html += rwItem(it); });
      box.innerHTML = html;
      $('#rw-count', v).textContent = `${total} catatan`;
      $('#rw-more', v).classList.toggle('hidden', items.length >= total);
    };
    const load = async (v, more) => {
      if (!more) { f.page = 0; items = []; }
      try { const r = await S.api(qs()); total = r.total; items = items.concat(r.items); if (r.users && r.users.length) users = r.users; }
      catch (e) { $('#rw-list', v).innerHTML = `<p class="muted">${esc(e.message)}</p>`; return; }
      const us = $('#rw-user', v); if (us && users.length && us.options.length <= 1) us.innerHTML = '<option value="">Semua guru</option>' + users.map(u => `<option value="${u.id}">${esc(u.name || '(sistem)')}</option>`).join('');
      draw(v);
    };
    const tl = target ? (S.asm(target) || {}).title : '';
    return {
      html: `${target ? `<div class="note" style="margin-bottom:12px">Menampilkan riwayat untuk <b>${esc(tl || 'data terpilih')}</b>. <a href="#/riwayat">Tampilkan semua</a></div>` : ''}
        <div class="card rw-filter">
          <div class="seg rw-kinds">${[['', 'Semua'], ['nilai', '📝 Nilai'], ['presensi', '🗓️ Presensi'], ['rapor', '📘 Rapor'], ['data', '👥 Kelas & murid'], ['hapus', '🗑 Dihapus'], ['keamanan', '🔐 Keamanan'], ['cadangan', '💾 Cadangan']].map(([k, l]) => `<button class="${f.kind === k ? 'on' : ''}" data-act="rw-k" data-k="${k}">${l}</button>`).join('')}</div>
          <div class="row" style="margin-top:10px;align-items:flex-end">
            <label class="field" style="flex:2;min-width:180px"><span>Cari (judul, kelas, nama murid)</span><input id="rw-q" placeholder="mis. Sumatif, VII A, Dewi…"></label>
            ${admin ? '<label class="field" style="flex:1;min-width:150px"><span>Guru</span><select id="rw-user"><option value="">Semua guru</option></select></label>' : ''}
            <label class="field" style="flex:1;min-width:130px"><span>Dari tanggal</span><input type="date" id="rw-from"></label>
            <label class="field" style="flex:1;min-width:130px"><span>Sampai</span><input type="date" id="rw-to"></label>
            <button class="btn soft" data-act="rw-csv" style="margin-bottom:12px">⬇ Unduh (Excel)</button>
          </div>
          <p class="small muted" style="margin:0"><span id="rw-count"></span> · Catatan disimpan 2 tahun dan tidak bisa diubah atau dihapus oleh guru.</p>
        </div>
        <div id="rw-list" class="rw-list"><p class="muted">Memuat…</p></div>
        <div style="text-align:center;margin:14px 0"><button class="btn ghost hidden" id="rw-more">Muat lebih banyak</button></div>`,
      mount(v) {
        load(v);
        let tm; $('#rw-q', v).oninput = e => { clearTimeout(tm); tm = setTimeout(() => { f.q = e.target.value.trim(); load(v); }, 350); };
        if ($('#rw-user', v)) $('#rw-user', v).onchange = e => { f.user = e.target.value; load(v); };
        $('#rw-from', v).onchange = e => { f.from = e.target.value; load(v); };
        $('#rw-to', v).onchange = e => { f.to = e.target.value; load(v); };
        $('#rw-more', v).onclick = () => { f.page++; load(v, true); };
        V = v;
      },
      actions: {
        'rw-k': el => { f.kind = el.dataset.k; $$('.rw-kinds button', V).forEach(b => b.classList.toggle('on', b === el)); load(V); },
        'rw-csv': async () => {
          let r; try { r = await S.api(qs({ all: 1, page: 0 })); } catch (e) { return toast(e.message, 'bad'); }
          const rows = [['Waktu', 'Guru', 'Jenis', 'Tindakan', 'Data', 'Kelas', 'Murid / isian', 'Sebelum', 'Sesudah', 'Perangkat', 'IP']];
          const plain = x => x === null || x === undefined ? '' : (RW_PR[x] && typeof x === 'string' && x.length === 1 ? RW_PR[x] : String(x));
          r.items.forEach(it => {
            const base = [new Date(it.at).toLocaleString('id-ID'), it.user, (RW_KIND[it.kind] || ['', it.kind])[1], it.act, it.label, it.cls];
            if (!it.changes.length) rows.push(base.concat(['', '', '', it.dev, it.ip]));
            it.changes.forEach(c => rows.push(base.concat([(c.n || '') + (c.f ? ' (' + rwField(c.f) + ')' : ''), plain(c.o), plain(c.v), it.dev, it.ip])));
          });
          download('riwayat-perubahan-' + ymd(new Date()) + '.csv', '﻿' + rows.map(x => x.map(csvCell).join(';')).join('\r\n'), 'text/csv');
        }
      }
    };
  }
  const csvCell = v => { const s = String(v === null || v === undefined ? '' : v); return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

  /* ----- ekspor data lengkap: ZIP (JSON cadangan + tabel Excel/CSV) ----- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  /** ZIP sederhana (tanpa kompresi) — terbuka di Windows, Mac, Android tanpa aplikasi tambahan. */
  function makeZip(files) {
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
    files.forEach(f => {
      const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, dt, true); h.setUint16(12, dd, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, dt, true); c.setUint16(14, dd, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    });
    const csz = central.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csz, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  }
  function exportZip() {
    const s = st(), g = s.settings || {}, tbl = rows => '﻿' + rows.map(r => r.map(csvCell).join(';')).join('\r\n');
    const cname = id => (S.cls(id) || {}).name || '', sname = id => (S.subj(id) || {}).name || '';
    const murid = [['Kelas', 'No', 'NIS', 'NISN', 'Nama', 'L/P']];
    s.classes.forEach(c => (c.students || []).forEach((m, i) => murid.push([c.name, i + 1, m.nis || '', m.nisn || '', m.name, m.jk || m.gender || ''])));
    const nilai = [['Periode', 'Kelas', 'Mapel', 'Jenis', 'Asesmen', 'Tanggal', 'NIS', 'Nama', 'Nilai', 'Remedial', 'Catatan']];
    s.assessments.forEach(a => { const c = S.cls(a.classId); const sc = s.scores[a.id] || {}; (c ? c.students : []).forEach(m => { const v = sc[m.id]; if (v === undefined || v === null || v === '') return; const o = typeof v === 'object' ? v : { score: v }; nilai.push([a.periode || '', cname(a.classId), sname(a.subjectId), (T[a.type] || {}).name || a.type, a.title, a.date || '', m.nis || '', m.name, o.score === undefined ? (o.cat || '') : o.score, o.remedial === undefined ? '' : o.remedial, o.note || '']); }); });
    const pres = [['Tanggal', 'Kelas', 'NIS', 'Nama', 'Status', 'Keterangan']];
    s.presensi.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')).forEach(d => { const c = S.cls(d.classId); (c ? c.students : []).forEach(m => { const k = (d.marks || {})[m.id]; if (!k) return; pres.push([d.date, c.name, m.nis || '', m.name, RW_PR[k] || k, (d.notes || {})[m.id] || '']); }); });
    const json = JSON.stringify(s, (k, v) => k && k[0] === '_' ? undefined : v, 1);
    const tglx = ymd(new Date());
    const readme = `Ekspor data lengkap — ${g.schoolName || 'Asesmen Merdeka'}\r\nDibuat: ${new Date().toLocaleString('id-ID')}\r\n\r\nIsi:\r\n- cadangan-lengkap.json : seluruh data (kelas, murid, asesmen, nilai, bank soal, presensi, jurnal, rapor, arsip). Bisa dipulihkan lewat Pengaturan > Data > Pulihkan dari Cadangan.\r\n- murid.csv, nilai.csv, presensi.csv : tabel untuk dibuka di Microsoft Excel / Google Sheets (pemisah titik koma).\r\n\r\nSimpan file ini di tempat aman (Google Drive, flashdisk). File berisi data pribadi murid.\r\n`;
    const blob = makeZip([{ name: 'cadangan-lengkap.json', data: json }, { name: 'murid.csv', data: tbl(murid) }, { name: 'nilai.csv', data: tbl(nilai) }, { name: 'presensi.csv', data: tbl(pres) }, { name: 'BACA-SAYA.txt', data: readme }]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'data-lengkap-' + String(g.schoolName || 'sekolah').replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/^-|-$/g, '') + '-' + tglx + '.zip';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast(`Ekspor selesai: ${murid.length - 1} murid, ${nilai.length - 1} nilai, ${pres.length - 1} presensi.`);
  }

  /* ----- cadangan di server (Pengaturan → Data) ----- */
  const BK_KIND = { auto: ['🔄', 'Otomatis mingguan'], manual: ['💾', 'Manual'], pulih: ['🛟', 'Pengaman sebelum pemulihan'], naik: ['🎓', 'Sebelum naik kelas'] };
  const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  async function drawBackups(box) {
    box.innerHTML = '<p class="small muted">Memuat cadangan server…</p>';
    let r; try { r = await S.api('cadangan'); } catch (e) { box.innerHTML = `<p class="small muted">${esc(e.message)}</p>`; return; }
    box.innerHTML = `<div class="bk-head"><h3 style="margin:0">☁️ Cadangan di Server</h3><button class="btn sm" id="bk-new">+ Buat Cadangan Sekarang</button></div>
      <p class="small muted" style="margin:4px 0 10px">Server menyimpan cadangan <b>otomatis setiap minggu</b> (6 terakhir), cadangan manual (10 terakhir), dan cadangan pengaman <b>sebelum setiap pemulihan</b>. Pulihkan kapan saja bila data terhapus atau salah ubah.</p>
      ${r.items.length ? `<div class="bk-list">${r.items.map(b => { const K = BK_KIND[b.kind] || ['💾', b.kind]; return `<div class="bk-it"><span class="bk-ic">${K[0]}</span><div class="bk-b"><b>${esc(rwWhen(b.at))}</b> <span class="pill">${K[1]}</span><div class="small muted">${esc(b.label)} · ${b.docs} data · ${b.scores} nilai · ${kb(b.size)}${b.by ? ' · oleh ' + esc(b.by) : ''}</div></div>
        <div class="btns"><button class="btn ghost sm" data-bk-dl="${b.id}" title="Unduh">⬇</button><button class="btn soft sm" data-bk-rs="${b.id}" data-at="${b.at}">↩ Pulihkan</button>${b.kind === 'manual' ? `<button class="btn ghost sm" data-bk-rm="${b.id}" title="Hapus">🗑</button>` : ''}</div></div>`; }).join('')}</div>` : '<p class="small muted">Belum ada cadangan. Cadangan otomatis pertama dibuat saat aplikasi dibuka berikutnya, atau tekan tombol di atas.</p>'}`;
    $('#bk-new', box).onclick = async e => { e.target.disabled = true; try { await S.flush(); await S.api('cadangan', { body: { label: 'Cadangan manual' } }); toast('Cadangan dibuat di server.'); drawBackups(box); } catch (er) { e.target.disabled = false; toast(er.message, 'bad'); } };
    $$('[data-bk-dl]', box).forEach(b => b.onclick = async () => { try { const d = await S.api('cadangan/' + b.dataset.bkDl + '/unduh'); download('cadangan-server-' + b.dataset.bkDl + '.json', JSON.stringify(d, null, 1), 'application/json'); } catch (e) { toast(e.message, 'bad'); } });
    $$('[data-bk-rm]', box).forEach(b => b.onclick = async () => { if (!await confirmBox('Hapus cadangan manual ini?', 'Hapus')) return; try { await S.api('cadangan/' + b.dataset.bkRm, { method: 'DELETE' }); drawBackups(box); } catch (e) { toast(e.message, 'bad'); } });
    $$('[data-bk-rs]', box).forEach(b => b.onclick = () => {
      const m = modal(`<h2>↩ Pulihkan Data</h2><p>Seluruh data sekarang (kelas, murid, asesmen, nilai, soal, presensi, jurnal, rapor) akan <b>diganti</b> dengan isi cadangan tanggal <b>${esc(rwWhen(+b.dataset.at))}</b>.</p>
        <div class="note ok small">🛟 Sebelum memulihkan, server otomatis menyimpan cadangan pengaman dari data saat ini — jadi langkah ini <b>bisa dibatalkan</b> dengan memulihkan cadangan pengaman tersebut.</div>
        <label class="field" style="margin-top:12px"><span>Ketik <b>PULIHKAN</b> untuk melanjutkan</span><input id="bk-cf" autocomplete="off" autocapitalize="characters"></label>
        <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn danger" id="bk-go" disabled>↩ Pulihkan</button></div>`);
      $('#bk-cf', m).oninput = e => { $('#bk-go', m).disabled = e.target.value.trim().toUpperCase() !== 'PULIHKAN'; };
      $('#bk-go', m).onclick = async () => { $('#bk-go', m).disabled = true; try { await S.flush(); await S.api('cadangan/' + b.dataset.bkRs + '/pulihkan', { body: { konfirmasi: 'PULIHKAN' } }); closeModal(); await S.pull(true); applyTheme(); route(); toast('Data berhasil dipulihkan. Cadangan pengaman data sebelumnya tersimpan di daftar.'); } catch (e) { $('#bk-go', m).disabled = false; toast(e.message, 'bad'); } };
    });
  }

  /* ----- keamanan akun (Akun Saya) ----- */
  async function drawSecurity(box) {
    let r; try { r = await S.api('keamanan'); } catch (e) { box.innerHTML = `<p class="muted small">${esc(e.message)}</p>`; return; }
    box.innerHTML = `<div class="card-head"><h2>🔐 Keamanan Akun</h2><a class="btn ghost sm" href="#/riwayat">🕘 Riwayat Perubahan</a></div>
      <div class="sec-grid">
        <div class="sec-box ${r.mfa ? 'on' : ''}"><div class="sec-h"><span class="sec-ic">${r.mfa ? '🛡️' : '🔓'}</span><div><b>Verifikasi dua langkah</b><div class="small ${r.mfa ? 'ok-t' : 'muted'}">${r.mfa ? `Aktif · sisa ${r.backupLeft} kode cadangan` : 'Belum aktif'}</div></div></div>
          <p class="small muted">Selain password, masuk memerlukan kode 6 angka dari aplikasi <b>Google Authenticator</b> / <b>Microsoft Authenticator</b> di HP Anda. Akun tetap aman walau password bocor.</p>
          <div class="btns">${r.mfa ? '<button class="btn ghost sm" id="mf-codes">🧾 Buat ulang kode cadangan</button><button class="btn ghost sm danger-t" id="mf-off">Matikan</button>' : '<button class="btn" id="mf-on">🛡️ Aktifkan</button>'}</div></div>
        <div class="sec-box"><div class="sec-h"><span class="sec-ic">📱</span><div><b>Perangkat yang sedang masuk</b><div class="small muted">${r.devices.length} dari maks. ${r.maxDevices} perangkat</div></div></div>
          <div class="dev-list">${r.devices.map(d => `<div class="dev-it"><div><b>${esc(d.device)}</b>${d.current ? ' <span class="pill ok">perangkat ini</span>' : ''}<div class="small muted">${d.ip ? 'IP ' + esc(d.ip) + ' · ' : ''}masuk ${esc(rwWhen(d.created))} · aktif ${esc(rwWhen(d.last))}</div></div>${d.current ? '' : `<button class="btn ghost sm" data-dev="${d.id}">Keluarkan</button>`}</div>`).join('')}</div>
          ${r.devices.length > 1 ? '<button class="btn soft sm" id="dev-all" style="margin-top:8px">⎋ Keluarkan semua perangkat lain</button>' : ''}</div>
      </div>
      <h3 style="margin:16px 0 6px">Aktivitas keamanan terakhir</h3>
      ${r.events.length ? `<div class="sec-ev">${r.events.map(e => `<div class="${/gagal|salah/i.test(e.label) ? 'bad' : /baru/.test(e.label) ? 'warn' : ''}"><span>${esc(rwWhen(e.at))}</span><b>${esc(e.label)}</b><small class="muted">${esc(e.dev || '')}${e.ip ? ' · IP ' + esc(e.ip) : ''}</small></div>`).join('')}</div>` : '<p class="small muted">Belum ada catatan.</p>'}
      <p class="small muted" style="margin-top:8px">Ada yang tidak Anda kenali? Segera ganti password (perangkat lain otomatis keluar) dan aktifkan verifikasi dua langkah.</p>`;
    const reload = () => drawSecurity(box);
    $$('[data-dev]', box).forEach(b => b.onclick = async () => { try { await S.api('keamanan/perangkat', { body: { id: b.dataset.dev } }); toast('Perangkat dikeluarkan.'); reload(); } catch (e) { toast(e.message, 'bad'); } });
    if ($('#dev-all', box)) $('#dev-all', box).onclick = async () => { if (!await confirmBox('Keluarkan semua perangkat lain dari akun ini? Perangkat ini tetap masuk.', 'Keluarkan')) return; try { const x = await S.api('keamanan/perangkat', { body: { all: true } }); toast(x.removed + ' perangkat dikeluarkan.'); reload(); } catch (e) { toast(e.message, 'bad'); } };
    const showCodes = codes => {
      const txt = `Kode cadangan verifikasi dua langkah — ${S.user.name} (${S.user.email || S.user.username})\r\nSetiap kode hanya bisa dipakai sekali.\r\n\r\n` + codes.join('\r\n');
      const m = modal(`<h2>🧾 Kode Cadangan</h2><p class="small" style="margin-top:0">Pakai salah satu kode ini untuk masuk bila HP Anda hilang atau rusak. <b>Setiap kode hanya berlaku sekali.</b> Simpan di tempat aman (cetak / simpan di Google Drive) — kode ini <b>tidak ditampilkan lagi</b>.</p>
        <div class="mfa-codes">${codes.map(c => `<code>${esc(c)}</code>`).join('')}</div>
        <div class="foot"><button class="btn ghost" id="mc-dl">⬇ Unduh .txt</button><button class="btn ghost" id="mc-cp">📋 Salin</button><button class="btn" data-close>Sudah saya simpan</button></div>`);
      $('#mc-dl', m).onclick = () => download('kode-cadangan-' + ymd(new Date()) + '.txt', txt, 'text/plain');
      $('#mc-cp', m).onclick = () => { navigator.clipboard && navigator.clipboard.writeText(txt); toast('Kode disalin.'); };
      m.addEventListener('click', e => { if (e.target.closest('[data-close]')) reload(); });
    };
    if ($('#mf-on', box)) $('#mf-on', box).onclick = async () => {
      let x; try { x = await S.api('keamanan/2fa/mulai', { body: {} }); } catch (e) { return toast(e.message, 'bad'); }
      let qr = ''; try { await loadQR(); qr = qrSVG(x.uri); } catch (e) { /* tampilkan kode manual saja */ }
      const m = modal(`<h2>🛡️ Aktifkan Verifikasi Dua Langkah</h2>
        <ol class="mfa-steps"><li>Pasang aplikasi <b>Google Authenticator</b> atau <b>Microsoft Authenticator</b> di HP (gratis di Play Store / App Store).</li>
          <li>Di aplikasi, pilih <b>Tambah akun → Pindai kode QR</b>, lalu pindai kode di bawah.${qr ? '' : ' (Atau masukkan kode manual.)'}</li>
          <li>Ketik kode 6 angka yang muncul di aplikasi.</li></ol>
        <div class="mfa-qr">${qr ? `<div class="mfa-qrbox">${qr}</div>` : ''}<div><small class="muted">Tidak bisa memindai? Masukkan kode ini secara manual:</small><div class="mfa-secret">${esc(x.secret.replace(/(.{4})/g, '$1 ').trim())}</div><small class="muted">Jenis: berbasis waktu · 6 angka</small></div></div>
        <label class="field" style="margin-top:12px"><span>Kode 6 angka dari aplikasi</span><input id="mf-code" inputmode="numeric" maxlength="7" autocomplete="one-time-code" class="mfa-code" placeholder="123456"></label>
        <p class="small muted">Setelah aktif, perangkat lain yang sedang masuk akan dikeluarkan dan harus masuk ulang dengan kode.</p>
        <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="mf-ok">✔ Aktifkan</button></div>`, { noFocus: true });
      $('#mf-code', m).focus();
      $('#mf-ok', m).onclick = async () => { try { const y = await S.api('keamanan/2fa/aktifkan', { body: { code: $('#mf-code', m).value } }); toast('Verifikasi dua langkah aktif.'); showCodes(y.codes); } catch (e) { toast(e.message, 'bad'); } };
      $('#mf-code', m).onkeydown = e => { if (e.key === 'Enter') $('#mf-ok', m).click(); };
    };
    const askPw = (title, btn, cb) => {
      const m = modal(`<h2>${title}</h2><label class="field"><span>Password akun</span><input type="password" id="ap-pw" autocomplete="current-password"></label><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="ap-ok">${btn}</button></div>`);
      $('#ap-ok', m).onclick = async () => { try { await cb($('#ap-pw', m).value); } catch (e) { toast(e.message, 'bad'); } };
      $('#ap-pw', m).onkeydown = e => { if (e.key === 'Enter') $('#ap-ok', m).click(); };
    };
    if ($('#mf-off', box)) $('#mf-off', box).onclick = () => askPw('Matikan verifikasi dua langkah?', 'Matikan', async pw => { await S.api('keamanan/2fa/matikan', { body: { password: pw } }); closeModal(); toast('Verifikasi dua langkah dimatikan.'); reload(); });
    if ($('#mf-codes', box)) $('#mf-codes', box).onclick = () => askPw('Buat ulang kode cadangan', 'Buat kode baru', async pw => { const y = await S.api('keamanan/2fa/kode-baru', { body: { password: pw } }); showCodes(y.codes); });
  }

  /* ---------- Langkah awal guru baru (v5.39) ---------- */
  function onbSteps() {
    const s = st(), K = s.settings.kartu || {}, sv = S.mode === 'server';
    const steps = [
      ['🏫', 'Lengkapi identitas sekolah', 'Nama sekolah, logo, dan kepala sekolah — dipakai di kop rapor, kartu, & sertifikat.', '#/kartu', !!(s.settings.schoolName && K.kepala)],
      ['👥', 'Tambahkan kelas & murid', 'Ketik manual, tempel dari Excel, atau impor file Dapodik.', '#/data', s.classes.some(c => c.students.length)],
      ['🎯', 'Isi Tujuan Pembelajaran (TP)', 'TP dipakai untuk deskripsi capaian rapor otomatis.', '#/data', s.subjects.some(m => (m.tps || []).length)],
      ['📚', 'Siapkan soal', 'Unggah PDF/Word, ambil dari perpustakaan, atau buat dengan AI.', '#/bank-soal', s.questionSets.length > 0],
      ['📝', 'Buat asesmen & isi nilai', 'Formatif, sumatif, atau ujian online — nilai langsung terhitung.', '#/asesmen/formatif', Object.values(s.scores || {}).some(x => Object.keys(x || {}).length)]
    ];
    if (sv) steps.push(['🏠', 'Bagikan Kelas Online ke murid', 'Materi & tugas bisa dibuka murid dari HP dengan kode kelas.', '#/lms', (s.lmsItems || []).length > 0]);
    steps.push(['📘', 'Lihat nilai akhir & rapor', 'Rekap nilai rapor dan cetak rapor tersusun otomatis.', '#/rekap', !!(s.settings.onb && s.settings.onb.rapor)]);
    return steps;
  }
  function homeOnboard() {
    const s = st(); if (s.settings.onb && s.settings.onb.hide) return '';
    const steps = onbSteps(), done = steps.filter(x => x[4]).length;
    if (done === steps.length) return '';
    const next = steps.findIndex(x => !x[4]);
    return `<div class="card onb" style="margin-top:18px"><div class="onb-head"><div><h3 style="margin:0">🚀 Langkah Awal</h3><p class="small muted" style="margin:2px 0 0">Selesaikan ${steps.length} langkah ini agar semua fitur siap dipakai — sekitar 10 menit.</p></div>
        <div class="onb-pct"><b>${done}/${steps.length}</b><div class="onb-bar"><i style="width:${Math.round(done / steps.length * 100)}%"></i></div></div><button class="btn ghost sm" data-act="onb-hide" title="Sembunyikan">✕</button></div>
      <ol class="onb-list">${steps.map((x, i) => `<li class="${x[4] ? 'done' : i === next ? 'next' : ''}"><span class="onb-ck">${x[4] ? '✓' : i + 1}</span><span class="onb-ic">${x[0]}</span><div><b>${x[1]}</b><small>${x[2]}</small></div>${x[4] ? '<span class="pill ok">Selesai</span>' : `<a class="btn ${i === next ? '' : 'ghost'} sm" href="${x[3]}">${i === next ? 'Mulai ›' : 'Buka'}</a>`}</li>`).join('')}</ol></div>`;
  }
  function homeJadwal() {
    const today = ymd(new Date()), lim = ymd(new Date(Date.now() + 14 * 864e5));
    const up = (st().jadwal || []).filter(j => j.date >= today && j.date <= lim).sort(jdSort).slice(0, 4);
    if (!up.length) return '';
    return `<div class="card jd-home" style="margin-top:18px"><div class="card-head"><h3>📅 Ujian 2 Minggu ke Depan</h3><a class="btn ghost sm" href="#/jadwal">Lihat kalender</a></div>
      <div class="jd-agenda">${up.map(j => jdRow(j)).join('')}</div></div>`;
  }
  function jdRow(j, act) {
    const [, lbl, col] = jdJenis(j.jenis); const d = new Date(j.date + 'T00:00:00');
    return `<div class="jd-row" style="--jc:${col}" ${act ? `data-act="${act}" data-id="${j.id}"` : ''}><div class="jd-day"><b>${d.getDate()}</b><small>${HARI[d.getDay()].slice(0, 3)} · ${BULAN[d.getMonth()].slice(0, 3)}</small></div>
      <div class="jd-info"><b>${esc(j.title || lbl)}</b><div class="small muted">${[jdMapel(j), jdCls(j), jdTime(j), j.room ? 'Ruang ' + j.room : ''].filter(Boolean).map(esc).join(' · ')}</div></div><span class="jd-tag">${esc(lbl)}</span></div>`;
  }
  function viewJadwal() {
    setTitle('📅 Jadwal & Kalender Ujian', 'Susun jadwal ujian per kelas — tampil di kalender, beranda guru, portal murid & orang tua, dan bisa dicetak');
    renderCtx(false);
    const s = st(); s.jadwal = s.jadwal || [];
    const now = new Date(); if (!jdState.month) jdState.month = ymd(now).slice(0, 7);
    const [Y, M] = jdState.month.split('-').map(Number);
    const first = new Date(Y, M - 1, 1), days = new Date(Y, M, 0).getDate(), lead = (first.getDay() + 6) % 7; // mulai Senin
    const list = s.jadwal.filter(j => !jdState.cls || !(j.classIds || []).length || j.classIds.includes(jdState.cls)).sort(jdSort);
    const inMonth = list.filter(j => j.date.slice(0, 7) === jdState.month);
    const today = ymd(now);
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<div class="jd-cell out"></div>');
    for (let d = 1; d <= days; d++) {
      const ds = jdState.month + '-' + pad2(d), ev = inMonth.filter(j => j.date === ds), wd = new Date(Y, M - 1, d).getDay();
      cells.push(`<div class="jd-cell${ds === today ? ' today' : ''}${wd === 0 ? ' sun' : ''}" data-act="jd-add" data-d="${ds}"><span class="jd-n">${d}</span>${ev.slice(0, 3).map(j => `<button class="jd-ev" style="--jc:${jdJenis(j.jenis)[2]}" data-act="jd-edit" data-id="${j.id}" title="${esc((j.title || '') + ' · ' + jdCls(j))}">${j.start ? `<i>${esc(j.start)}</i> ` : ''}${esc(jdMapel(j) || j.title || '')}</button>`).join('')}${ev.length > 3 ? `<span class="jd-more">+${ev.length - 3} lagi</span>` : ''}</div>`);
    }
    const upcoming = list.filter(j => j.date >= today).slice(0, 12);
    return {
      html: `<div class="card jd-bar"><div class="jd-nav"><button class="btn ghost sm" data-act="jd-m" data-d="-1">‹</button><h3>${BULAN[M - 1]} ${Y}</h3><button class="btn ghost sm" data-act="jd-m" data-d="1">›</button><button class="btn ghost sm" data-act="jd-today">Hari ini</button></div>
        <label class="field" style="margin:0;min-width:170px"><span>Tampilkan kelas</span><select id="jd-cls"><option value="">Semua kelas</option>${s.classes.map(c => `<option value="${c.id}" ${jdState.cls === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <div class="btns" style="margin-left:auto"><button class="btn" data-act="jd-add" data-d="${jdState.month === today.slice(0, 7) ? today : jdState.month + '-01'}">＋ Tambah Jadwal</button><button class="btn soft" data-act="jd-print">🖨 Cetak</button><button class="btn ghost" data-act="jd-ics" title="Impor ke Google Calendar / kalender HP">⬇ Kalender (.ics)</button></div></div>
        <div class="jd-legend small">${JD_JENIS.map(([k, l, c]) => `<span style="--jc:${c}"><i></i>${l}</span>`).join('')}</div>
        <div class="grid jd-main"><div class="card jd-cal"><div class="jd-wk">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(x => `<b>${x}</b>`).join('')}</div><div class="jd-grid">${cells.join('')}</div>
          <p class="small muted" style="margin:10px 0 0">Klik tanggal untuk menambah jadwal, klik jadwal untuk mengubah.</p></div>
        <div class="card"><h3>🔜 Agenda Mendatang</h3>${upcoming.length ? `<div class="jd-agenda">${upcoming.map(j => jdRow(j, 'jd-edit')).join('')}</div>` : '<div class="empty small">Belum ada jadwal ujian mendatang.</div>'}</div></div>`,
      mount: v => { $('#jd-cls', v).onchange = e => { jdState.cls = e.target.value; route(); }; },
      actions: {
        'jd-m': el => { const d = new Date(Y, M - 1 + (+el.dataset.d), 1); jdState.month = d.getFullYear() + '-' + pad2(d.getMonth() + 1); route(); },
        'jd-today': () => { jdState.month = ymd(new Date()).slice(0, 7); route(); },
        'jd-add': (el, e) => { if (e && e.target.closest('.jd-ev')) return; jdModal(null, el.dataset.d); },
        'jd-edit': (el, e) => { if (e) e.stopPropagation(); jdModal(s.jadwal.find(j => j.id === el.dataset.id)); },
        'jd-print': () => jdPrintModal(list),
        'jd-ics': () => {
          const ev = list.filter(j => j.date >= today.slice(0, 7) + '-01'); if (!ev.length) return toast('Belum ada jadwal untuk diunduh.', 'bad');
          const t = (d, h) => d.replace(/-/g, '') + 'T' + (h || '07:00').replace(':', '') + '00';
          const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Asesmen Merdeka//Jadwal Ujian//ID', 'CALSCALE:GREGORIAN'].concat(ev.flatMap(j => ['BEGIN:VEVENT', 'UID:' + j.id + '@asesmen', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART:' + t(j.date, j.start), 'DTEND:' + t(j.date, j.end || j.start), 'SUMMARY:' + ((jdMapel(j) ? jdMapel(j) + ' — ' : '') + (j.title || jdJenis(j.jenis)[1])).replace(/[,;]/g, ' '), 'LOCATION:' + (jdCls(j) + (j.room ? ' · Ruang ' + j.room : '')).replace(/[,;]/g, ' '), 'END:VEVENT'])).concat(['END:VCALENDAR']).join('\r\n');
          const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'jadwal-ujian.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
        }
      }
    };
  }
  function jdModal(j, date) {
    const s = st(), isNew = !j;
    j = j ? JSON.parse(JSON.stringify(j)) : { id: S.uid('jd'), jenis: 'harian', date: date || ymd(new Date()), start: '07:30', end: '09:00', classIds: jdState.cls ? [jdState.cls] : [], subjectId: s.ui.subjectId || '', title: '', room: '', pengawas: '', note: '', assessmentId: '' };
    const asmOpts = () => { const cs = $$('.jd-c:checked', m).map(x => x.value), sj = $('#jd-sj', m).value; return '<option value="">— tidak ditautkan —</option>' + s.assessments.filter(a => (!sj || a.subjectId === sj) && (!cs.length || cs.includes(a.classId))).slice(-40).reverse().map(a => `<option value="${a.id}" ${j.assessmentId === a.id ? 'selected' : ''}>${esc(a.title)} · ${esc((S.cls(a.classId) || {}).name || '')}</option>`).join(''); };
    const m = modal(`<h2>${isNew ? '＋ Jadwal Ujian Baru' : '✏️ Ubah Jadwal Ujian'}</h2>
      <div class="row"><label class="field"><span>Jenis</span><select id="jd-jenis">${JD_JENIS.map(([k, l]) => `<option value="${k}" ${j.jenis === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>Mata pelajaran</span><select id="jd-sj"><option value="">— umum / semua mapel —</option>${s.subjects.map(x => `<option value="${x.id}" ${j.subjectId === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label></div>
      <label class="field"><span>Nama ujian <small class="muted">(opsional)</small></span><input id="jd-title" value="${esc(j.title)}" placeholder="mis. Sumatif Akhir Semester Ganjil"></label>
      <div class="row"><label class="field"><span>Tanggal</span><input type="date" id="jd-date" value="${esc(j.date)}"></label><label class="field"><span>Mulai</span><input type="time" id="jd-start" value="${esc(j.start)}"></label><label class="field"><span>Selesai</span><input type="time" id="jd-end" value="${esc(j.end)}"></label></div>
      <div class="field"><span>Kelas</span><div class="jd-cls">${s.classes.map(c => `<label class="chip-check"><input type="checkbox" class="jd-c" value="${c.id}" ${(j.classIds || []).includes(c.id) ? 'checked' : ''}><span>${esc(c.name)}</span></label>`).join('')}</div><small class="muted">Kosongkan = berlaku untuk semua kelas.</small></div>
      <div class="row"><label class="field"><span>Ruang</span><input id="jd-room" value="${esc(j.room)}" placeholder="mis. 1 / Lab Komputer"></label><label class="field"><span>Pengawas</span><input id="jd-pw" value="${esc(j.pengawas)}" placeholder="Nama pengawas"></label></div>
      <label class="field"><span>Tautkan ke asesmen <small class="muted">(opsional — untuk membuka token ujian dari kalender)</small></span><select id="jd-asm">${''}</select></label>
      <label class="field"><span>Catatan untuk murid</span><input id="jd-note" value="${esc(j.note)}" placeholder="mis. Bawa kartu ujian & HP terisi penuh"></label>
      <div class="foot">${isNew ? '' : '<button class="btn danger" id="jd-del" style="margin-right:auto">🗑 Hapus</button>'}<button class="btn ghost" data-close>Batal</button>${isNew ? '<button class="btn soft" id="jd-more">Simpan & Tambah Lagi</button>' : ''}<button class="btn" id="jd-ok">Simpan</button></div>`, { wide: true });
    const fillAsm = () => { $('#jd-asm', m).innerHTML = asmOpts(); }; fillAsm();
    $('#jd-sj', m).onchange = fillAsm; $$('.jd-c', m).forEach(x => x.onchange = fillAsm);
    const save = again => {
      const o = Object.assign(j, { jenis: $('#jd-jenis', m).value, subjectId: $('#jd-sj', m).value, title: $('#jd-title', m).value.trim(), date: $('#jd-date', m).value, start: $('#jd-start', m).value, end: $('#jd-end', m).value, classIds: $$('.jd-c:checked', m).map(x => x.value), room: $('#jd-room', m).value.trim(), pengawas: $('#jd-pw', m).value.trim(), assessmentId: $('#jd-asm', m).value, note: $('#jd-note', m).value.trim(), updated: Date.now() });
      if (!o.date) return toast('Pilih tanggal.', 'bad');
      if (o.end && o.start && o.end < o.start) return toast('Jam selesai lebih awal dari jam mulai.', 'bad');
      const L = st().jadwal; const i = L.findIndex(x => x.id === o.id); if (i >= 0) L[i] = o; else { o.created = Date.now(); L.push(o); }
      S.save(); closeModal(); jdState.month = o.date.slice(0, 7); route(); toast('Jadwal disimpan.');
      if (again) { const d = new Date(o.date + 'T00:00:00'); d.setDate(d.getDate() + 1); jdModal(null, ymd(d)); }
    };
    $('#jd-ok', m).onclick = () => save(false); if ($('#jd-more', m)) $('#jd-more', m).onclick = () => save(true);
    if ($('#jd-del', m)) $('#jd-del', m).onclick = async () => { if (!await confirmBox('Hapus jadwal ini?', 'Hapus')) return; st().jadwal = st().jadwal.filter(x => x.id !== j.id); S.save(); route(); toast('Jadwal dihapus.'); };
  }
  function jdPrintModal(list) {
    const now = ymd(new Date());
    const m = modal(`<h2>🖨 Cetak Jadwal Ujian</h2><label class="field"><span>Judul</span><input id="jp-t" value="JADWAL ${esc(new Set(list.map(j => j.jenis)).size === 1 ? jdJenis(list[0].jenis)[1].toUpperCase() : 'UJIAN')}"></label>
      <div class="row"><label class="field"><span>Dari tanggal</span><input type="date" id="jp-a" value="${jdState.month}-01"></label><label class="field"><span>Sampai</span><input type="date" id="jp-b" value="${ymd(new Date(+jdState.month.slice(0, 4), +jdState.month.slice(5), 0))}"></label></div>
      <p class="small muted">Jadwal yang dicetak mengikuti filter kelas di halaman kalender. ${now ? '' : ''}</p><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="jp-ok">🖨 Cetak</button></div>`);
    $('#jp-ok', m).onclick = () => {
      const a = $('#jp-a', m).value, b = $('#jp-b', m).value, rows = list.filter(j => j.date >= a && j.date <= b);
      if (!rows.length) return toast('Tidak ada jadwal pada rentang itu.', 'bad');
      const s = st(), K = Object.assign(kartuDefaults(s), s.settings.kartu || {});
      let last = '';
      const body = rows.map((j, i) => { const d = new Date(j.date + 'T00:00:00'), same = j.date === last; last = j.date;
        return `<tr${same ? '' : ' class="jp-new"'}><td class="c">${i + 1}</td><td>${same ? '' : `<b>${HARI[d.getDay()]}</b>, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`}</td><td class="c">${esc(jdTime(j))}</td><td>${esc(jdMapel(j) || j.title || '-')}${jdMapel(j) && j.title ? `<div class="jp-s">${esc(j.title)}</div>` : ''}</td><td>${esc(jdCls(j))}</td><td class="c">${esc(j.room || '-')}</td><td>${esc(j.pengawas || '')}</td></tr>`; }).join('');
      closeModal();
      printSheet(`<div class="ab-page jp-page">${kopHTML($('#jp-t', m) ? $('#jp-t', m).value : 'JADWAL UJIAN', 'Tahun Ajaran ' + esc(s.settings.tahunAjaran || '') + ' · Semester ' + (s.settings.semester === 'genap' ? 'Genap' : 'Ganjil'))}
        <table class="jp-table"><thead><tr><th>No</th><th>Hari, Tanggal</th><th>Jam</th><th>Mata Pelajaran</th><th>Kelas</th><th>Ruang</th><th>Pengawas</th></tr></thead><tbody>${body}</tbody></table>
        <div class="jp-ttd"><div>${esc(K.kota ? K.kota + ', ' : '')}${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br>Kepala Sekolah<br><br><br><br><b>${esc(K.kepala || '..............................')}</b><br>NIP. ${esc(K.nip || '..............................')}</div></div></div>`);
    };
  }

  /* ================= Sertifikat & Piagam (v5.37) ================= */
  let sfState = { tab: 'buat', src: 'kelas', theme: 'klasik', list: null, sel: {}, last: null };
  function viewSertifikat() {
    setTitle('🏅 Sertifikat & Piagam', 'Terbitkan sertifikat/piagam untuk murid — setiap lembar punya kode & QR untuk cek keaslian, dan otomatis muncul di portal murid & orang tua');
    renderCtx(false);
    const s = st(), K = Object.assign(kartuDefaults(s), s.settings.kartu || {});
    const F = sfState.form = sfState.form || { jenis: 'PIAGAM PENGHARGAAN', title: '', body: 'Atas prestasinya sebagai', predikat: 'Juara 1', date: ymd(new Date()), sub: '', s1: true, s2: true, guru: (S.user && S.user.name) || s.settings.teacherName || '', guruRole: 'Wali Kelas', guruNip: '' };
    const cls = S.cls(sfState.cls) || S.cls(s.ui.classId) || s.classes[0]; if (cls) sfState.cls = cls.id;
    const tabs = `<div class="tabs" style="margin-bottom:14px"><button class="${sfState.tab === 'buat' ? 'on' : ''}" data-act="sf-tab" data-t="buat">✨ Buat Sertifikat</button><button class="${sfState.tab === 'riwayat' ? 'on' : ''}" data-act="sf-tab" data-t="riwayat">📂 Riwayat & Cetak Ulang</button></div>`;
    const loadQR2 = () => loadQR().catch(() => null);
    const sample = () => ({ code: 'CONTOH', recipient: (sfPeople()[0] || {}).name || 'Nama Murid', className: (sfPeople()[0] || {}).className || (cls ? 'Kelas ' + cls.name : ''), title: F.title || 'Lomba Cerdas Cermat Tingkat Sekolah', predikat: (sfPeople()[0] || {}).predikat || F.predikat, body: F.body, date: F.date, school: s.settings.schoolName, logo: K.logo, design: sfDesign() });
    const sfDesign = () => ({ jenis: F.jenis, theme: sfState.theme, kota: K.kota || '', sub: F.sub, signers: [F.s1 ? { role: 'Kepala Sekolah', name: K.kepala || '', nip: K.nip || '' } : null, F.s2 ? { role: F.guruRole, name: F.guru, nip: F.guruNip } : null].filter(Boolean) });
    /** Daftar penerima sesuai sumber yang dipilih. */
    function sfPeople() {
      if (sfState.src === 'manual') return String(F.manual || '').split('\n').map(x => x.trim()).filter(Boolean).map(l => { const [n, p] = l.split('|').map(x => x.trim()); return { name: n, predikat: p || F.predikat, className: '' }; });
      if (!cls) return [];
      if (sfState.src === 'peringkat') {
        const a = s.assessments.find(x => x.id === sfState.asm); if (!a) return [];
        const sc = cls.students.map(m => ({ m, v: C.toNum(((s.scores[a.id] || {})[m.id] && typeof s.scores[a.id][m.id] === 'object') ? (s.scores[a.id][m.id].final != null ? s.scores[a.id][m.id].final : s.scores[a.id][m.id].score) : (s.scores[a.id] || {})[m.id]) })).filter(x => C.isNum(x.v)).sort((x, y) => y.v - x.v);
        const n = +sfState.top || 3; let rank = 0, prev = null;
        return sc.map((x, i) => { if (x.v !== prev) { rank = i + 1; prev = x.v; } return { x, rank }; }).filter(o => o.rank <= n).map(o => ({ name: o.x.m.name, studentId: o.x.m.id, className: 'Kelas ' + cls.name, predikat: 'Juara ' + o.rank, note: 'nilai ' + fmt(o.x.v, 1) }));
      }
      return cls.students.filter(m => sfState.sel[m.id]).map(m => ({ name: m.name, studentId: m.id, className: 'Kelas ' + cls.name, predikat: F.predikat }));
    }
    let body;
    if (sfState.tab === 'riwayat') {
      if (!sfState.list) S.api('sertifikat').then(r => { sfState.list = r.batches; if (/^#\/sertifikat/.test(location.hash)) route(); }).catch(e => toast(e.message, 'bad'));
      body = `<div class="card">${!sfState.list ? '<p class="muted">Memuat…</p>' : sfState.list.length ? `<div class="table-wrap"><table><thead><tr><th>Kegiatan</th><th>Tanggal</th><th class="num">Lembar</th><th>Oleh</th><th></th></tr></thead><tbody>${sfState.list.map(b => `<tr><td><b>${esc(b.title)}</b>${b.revoked ? ` <span class="pill bad">${b.revoked === b.count ? 'dicabut' : b.revoked + ' dicabut'}</span>` : ''}</td><td>${esc(Serti.tglId(b.date))}</td><td class="num">${b.count}</td><td class="small">${esc(b.by)}</td>
        <td><div class="btns" style="justify-content:flex-end"><button class="btn soft sm" data-act="sf-reprint" data-b="${b.batch}">🖨 Cetak ulang</button><button class="btn ghost sm" data-act="sf-codes" data-b="${b.batch}">🔎 Kode</button><button class="btn ghost sm" data-act="sf-revoke" data-b="${b.batch}" data-r="${b.revoked === b.count ? 0 : 1}">${b.revoked === b.count ? '↺ Pulihkan' : '⛔ Cabut'}</button></div></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Belum ada sertifikat yang diterbitkan.</div>'}</div>`;
    } else {
      const ppl = sfPeople();
      const srcBox = sfState.src === 'manual' ? `<label class="field"><span>Nama penerima (satu per baris; tambahkan <span class="kbd">| predikat</span> bila berbeda)</span><textarea id="sf-manual" rows="5" placeholder="Budi Santoso | Juara 1&#10;Siti Aminah | Juara 2">${esc(F.manual || '')}</textarea></label>`
        : !cls ? '<div class="note warn">Buat kelas & murid dulu.</div>'
          : `<div class="row"><label class="field"><span>Kelas</span><select id="sf-cls">${s.classes.map(c => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
            ${sfState.src === 'peringkat' ? `<label class="field"><span>Dari nilai asesmen</span><select id="sf-asm"><option value="">— pilih asesmen —</option>${s.assessments.filter(a => a.classId === cls.id).slice().reverse().map(a => `<option value="${a.id}" ${sfState.asm === a.id ? 'selected' : ''}>${esc(a.title)} · ${esc((S.subj(a.subjectId) || {}).name || '')}</option>`).join('')}</select></label>
              <label class="field" style="max-width:130px"><span>Juara</span><select id="sf-top">${[1, 3, 5, 10].map(n => `<option value="${n}" ${(+sfState.top || 3) === n ? 'selected' : ''}>1–${n}</option>`).join('')}</select></label>` : ''}</div>
            ${sfState.src === 'kelas' ? `<div class="sf-pick"><label class="chip-check all"><input type="checkbox" id="sf-all" ${cls.students.length && cls.students.every(m => sfState.sel[m.id]) ? 'checked' : ''}><span>Pilih semua (${cls.students.length})</span></label>${cls.students.map(m => `<label class="chip-check"><input type="checkbox" class="sf-m" value="${m.id}" ${sfState.sel[m.id] ? 'checked' : ''}><span>${esc(m.name)}</span></label>`).join('')}</div>` : ''}
            ${sfState.src === 'peringkat' ? (ppl.length ? `<div class="sf-rank">${ppl.map(p => `<div><span class="pill ${p.predikat === 'Juara 1' ? 'warn' : 'pri'}">${esc(p.predikat)}</span> ${esc(p.name)} <small class="muted">${esc(p.note)}</small></div>`).join('')}</div>` : '<p class="small muted">Pilih asesmen yang sudah ada nilainya — murid dengan nilai tertinggi otomatis mendapat predikat Juara 1, 2, 3, … (nilai sama = juara sama).</p>') : ''}`;
      body = `<div class="grid sf-grid"><div class="card"><h3>1. Penerima</h3>
          <div class="seg sf-src">${[['kelas', '👥 Pilih murid'], ['peringkat', '🏆 Juara dari nilai'], ['manual', '✍️ Ketik nama']].map(([k, l]) => `<button class="${sfState.src === k ? 'on' : ''}" data-act="sf-src" data-k="${k}">${l}</button>`).join('')}</div>${srcBox}
          <h3 style="margin-top:16px">2. Isi Sertifikat</h3>
          <div class="row"><label class="field"><span>Jenis</span><select id="sf-jenis">${['PIAGAM PENGHARGAAN', 'SERTIFIKAT', 'SERTIFIKAT KELULUSAN', 'SERTIFIKAT PENGHARGAAN'].map(x => `<option ${F.jenis === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
            ${sfState.src !== 'peringkat' ? `<label class="field"><span>Predikat <small class="muted">(boleh kosong)</small></span><input id="sf-pred" value="${esc(F.predikat)}" placeholder="mis. Juara 1 / Peserta Terbaik"></label>` : ''}</div>
          <label class="field"><span>Kalimat pembuka</span><input id="sf-body" value="${esc(F.body)}" placeholder="Atas prestasinya sebagai"></label>
          <label class="field"><span>Nama kegiatan *</span><input id="sf-title" value="${esc(F.title)}" placeholder="mis. Lomba Cerdas Cermat Tingkat Sekolah Tahun 2026"></label>
          <div class="row"><label class="field"><span>Tanggal</span><input type="date" id="sf-date" value="${esc(F.date)}"></label><label class="field"><span>Baris di bawah nama sekolah <small class="muted">(opsional)</small></span><input id="sf-sub" value="${esc(F.sub)}" placeholder="mis. alamat sekolah / NPSN"></label></div>
          <h3 style="margin-top:16px">3. Tanda Tangan</h3>
          <label class="switch-row"><input type="checkbox" id="sf-s1" ${F.s1 ? 'checked' : ''}><span class="sw"></span><span>Kepala Sekolah — <b>${esc(K.kepala || 'nama belum diisi')}</b> <small class="muted">(atur di <a href="#/kartu">Kartu Ujian</a>)</small></span></label>
          <label class="switch-row"><input type="checkbox" id="sf-s2" ${F.s2 ? 'checked' : ''}><span class="sw"></span><span>Penanda tangan kedua</span></label>
          <div class="row"><label class="field"><span>Jabatan</span><input id="sf-grole" value="${esc(F.guruRole)}"></label><label class="field"><span>Nama</span><input id="sf-guru" value="${esc(F.guru)}"></label><label class="field"><span>NIP</span><input id="sf-gnip" value="${esc(F.guruNip)}"></label></div>
        </div>
        <div class="card sf-side"><h3>4. Tema & Pratinjau</h3><div class="sf-themes">${Serti.THEMES.map(t => `<button class="sf-th ${sfState.theme === t.id ? 'on' : ''}" data-act="sf-theme" data-k="${t.id}"><span class="sf-th-sw sw-${t.id}"></span><b>${t.name}</b><small>${t.desc}</small></button>`).join('')}</div>
          <div class="sf-fit" id="sf-prev">${Serti.html(sample(), { noQr: !window.qrcode })}</div>
          <p class="small muted" style="margin:8px 0">Pratinjau memakai penerima pertama. Kode & QR asli dibuat saat diterbitkan.</p>
          <div class="sf-go"><b>${ppl.length}</b> penerima<button class="btn lg" data-act="sf-issue" ${ppl.length ? '' : 'disabled'}>🏅 Terbitkan & Cetak</button></div></div></div>`;
    }
    const fit = v => { const p = $('#sf-prev', v); if (p) p.style.setProperty('--k', Math.min(1, p.clientWidth / (297 * 96 / 25.4))); };
    return {
      html: tabs + body,
      mount: v => {
        fit(v); if (!window.qrcode) loadQR2().then(() => { const p = $('#sf-prev', v); if (p) { p.innerHTML = Serti.html(sample()); } });
        const sync = () => { const g = id => $(id, v); if (!g('#sf-title')) return;
          Object.assign(F, { jenis: g('#sf-jenis').value, body: g('#sf-body').value, title: g('#sf-title').value, date: g('#sf-date').value, sub: g('#sf-sub').value, s1: g('#sf-s1').checked, s2: g('#sf-s2').checked, guru: g('#sf-guru').value, guruRole: g('#sf-grole').value, guruNip: g('#sf-gnip').value });
          if (g('#sf-pred')) F.predikat = g('#sf-pred').value; if (g('#sf-manual')) F.manual = g('#sf-manual').value;
          const p = $('#sf-prev', v); if (p) p.innerHTML = Serti.html(sample(), { noQr: !window.qrcode }); const n = $('.sf-go b', v); if (n) { const k = sfPeople().length; n.textContent = k; $('[data-act=sf-issue]', v).disabled = !k; } };
        $$('input, select, textarea', v).forEach(x => { if (!/^sf-(cls|asm|top|all)$/.test(x.id) && !x.classList.contains('sf-m')) x.addEventListener('input', sync); });
        $$('#sf-s1, #sf-s2', v).forEach(x => x.addEventListener('change', sync));
        if ($('#sf-cls', v)) $('#sf-cls', v).onchange = e => { sfState.cls = e.target.value; sfState.sel = {}; route(); };
        if ($('#sf-asm', v)) $('#sf-asm', v).onchange = e => { sfState.asm = e.target.value; route(); };
        if ($('#sf-top', v)) $('#sf-top', v).onchange = e => { sfState.top = e.target.value; route(); };
        $$('.sf-m', v).forEach(x => x.onchange = () => { sfState.sel[x.value] = x.checked; const a = $('#sf-all', v); if (a) a.checked = $$('.sf-m', v).every(y => y.checked); sync(); });
        if ($('#sf-all', v)) $('#sf-all', v).onchange = e => { $$('.sf-m', v).forEach(x => { x.checked = e.target.checked; sfState.sel[x.value] = e.target.checked; }); sync(); };
        window.addEventListener('resize', () => fit(document), { once: true });
      },
      actions: {
        'sf-tab': el => { sfState.tab = el.dataset.t; sfState.list = null; route(); },
        'sf-src': el => { sfState.src = el.dataset.k; route(); },
        'sf-theme': el => { sfState.theme = el.dataset.k; route(); },
        'sf-issue': async () => {
          const ppl = sfPeople(); if (!F.title.trim()) return toast('Isi nama kegiatan.', 'bad');
          try {
            await loadQR2();
            const r = await S.api('sertifikat', { body: { title: F.title.trim(), body: F.body.trim(), date: F.date, design: sfDesign(), items: ppl.map(p => ({ name: p.name, studentId: p.studentId || null, className: p.className || '', predikat: p.predikat || '' })) } });
            toast(r.certificates.length + ' sertifikat diterbitkan.'); sfPrint(r.certificates); sfState.list = null;
          } catch (e) { toast(e.message, 'bad'); }
        },
        'sf-reprint': async el => { try { await loadQR2(); const r = await S.api('sertifikat/batch/' + el.dataset.b); sfPrint(r.certificates.filter(c => !c.revoked)); } catch (e) { toast(e.message, 'bad'); } },
        'sf-codes': async el => { try { const r = await S.api('sertifikat/batch/' + el.dataset.b); modal(`<h2>🔎 Kode Sertifikat</h2><p class="small muted" style="margin-top:0">Siapa pun bisa memeriksa keaslian di <b>${esc(Serti.verifyUrl('').replace(/\?k=$/, ''))}</b></p><div class="table-wrap"><table><thead><tr><th>Penerima</th><th>Predikat</th><th>Kode</th><th></th></tr></thead><tbody>${r.certificates.map(c => `<tr><td>${esc(c.recipient)}${c.revoked ? ' <span class="pill bad">dicabut</span>' : ''}</td><td>${esc(c.predikat)}</td><td><code>${esc(c.code)}</code></td><td><a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(Serti.verifyUrl(c.code))}">Buka</a></td></tr>`).join('')}</tbody></table></div><div class="foot"><button class="btn ghost" data-close>Tutup</button></div>`, { wide: true }); } catch (e) { toast(e.message, 'bad'); } },
        'sf-revoke': async el => { const r = el.dataset.r === '1'; if (r && !await confirmBox('Cabut semua sertifikat dalam kelompok ini? Saat QR dipindai akan tertulis <b>DICABUT</b>.', 'Cabut')) return; try { await S.api('sertifikat/batch/' + el.dataset.b, { body: { revoked: r } }); sfState.list = null; toast(r ? 'Sertifikat dicabut.' : 'Sertifikat dipulihkan.'); route(); } catch (e) { toast(e.message, 'bad'); } }
      }
    };
  }
  function sfPrint(certs) {
    const s = st(), K = Object.assign(kartuDefaults(s), s.settings.kartu || {});
    printSheet(`<div class="sf-print">${certs.map(c => Serti.html(Object.assign({ school: s.settings.schoolName, logo: K.logo }, c))).join('')}</div>`);
  }

  /* ================= AI Asisten Guru (v5.36) ================= */
  let aiState = { tab: 'modul', status: null, modul: null, edit: false, list: null, soal: null, rapor: {} };
  const AI_LOAD = {
    modul: ['Membaca capaian & karakteristik murid…', 'Merumuskan tujuan pembelajaran…', 'Merancang kegiatan setiap pertemuan…', 'Menyusun asesmen & rubrik…', 'Membuat LKPD & bahan bacaan…', 'Merapikan dokumen…'],
    soal: ['Memahami topik & tujuan…', 'Menyusun stimulus & batang soal…', 'Membuat pilihan jawaban & kunci…', 'Menulis pembahasan…'],
    koreksi: ['Membaca jawaban murid…', 'Mencocokkan dengan pedoman…', 'Menyusun saran skor & umpan balik…'],
    rapor: ['Membaca capaian per TP…', 'Menulis deskripsi setiap murid…']
  };
  /** Jalankan permintaan AI dengan layar tunggu yang menjelaskan prosesnya. */
  async function aiRun(kind, path, body) {
    const steps = AI_LOAD[kind] || ['Memproses…'];
    const ov = document.createElement('div'); ov.className = 'modal-bg ai-overlay';
    ov.innerHTML = `<div class="modal"><div class="ai-wait"><div class="ai-orb"><i></i><i></i><i></i></div><h2>✨ AI sedang bekerja</h2><p class="muted small" id="ai-step">${steps[0]}</p>
      <div class="ai-bar"><span></span></div><p class="small muted" style="margin-bottom:0">${kind === 'modul' ? 'Modul ajar lengkap biasanya selesai dalam 1–2 menit.' : 'Biasanya selesai dalam kurang dari 1 menit.'} Jangan tutup halaman ini.</p></div></div>`; document.body.appendChild(ov); const m = ov;
    let i = 0; const t = setInterval(() => { i = Math.min(i + 1, steps.length - 1); const el = $('#ai-step', m); if (el) el.textContent = steps[i]; }, kind === 'modul' ? 12000 : 6000);
    try { const r = await S.api(path, { body }); if (r.status) aiState.status = r.status; return r; }
    finally { clearInterval(t); ov.remove(); }
  }
  const aiQuota = () => { const s = aiState.status; if (!s) return ''; return `<span class="pill ${s.quota && s.used >= s.quota ? 'bad' : 'pri'}" title="Jumlah permintaan AI sekolah Anda bulan ini">⚡ ${s.used}${s.quota ? ' / ' + s.quota : ''} permintaan bulan ini</span>`; };
  function aiOffNote() {
    return `<div class="note warn">🔌 <b>Fitur AI belum diaktifkan.</b> ${S.user && S.user.super ? 'Masukkan kunci API Claude di <a href="#/pemilik">Panel Pemilik → Pengaturan → AI Asisten Guru</a>.' : 'Hubungi pemilik aplikasi untuk mengaktifkannya.'}</div>`;
  }
  /** Ambil daftar nama mapel & kelas untuk isian form. */
  function aiLists() {
    const s = st();
    return `<datalist id="ai-mapels">${s.subjects.map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>`;
  }
  const FASE_OF = k => { const n = parseInt(String(k).replace(/\D/g, ''), 10); if (!n) return ''; return n <= 2 ? 'A' : n <= 4 ? 'B' : n <= 6 ? 'C' : n <= 9 ? 'D' : n === 10 ? 'E' : 'F'; };

  /* ---------- Modul Ajar: dokumen A4 rapi ---------- */
  const MA_DIM_IC = { 'Keimanan dan Ketakwaan': '🕌', 'Kewargaan': '🤝', 'Penalaran Kritis': '🧠', 'Kreativitas': '🎨', 'Kolaborasi': '👥', 'Kemandirian': '🧭', 'Kesehatan': '💪', 'Komunikasi': '💬' };
  const MA_TAHAP = { Pendahuluan: 'pd', Inti: 'in', Penutup: 'pt' };
  function modulHTML(doc, opt) {
    opt = opt || {};
    const s = st(), K = Object.assign(kartuDefaults(s), s.settings.kartu || {});
    const m = doc.m || {}, inp = doc.input || {};
    const E = (path, v, tag) => `<${tag || 'span'} class="ma-t" data-p="${path}">${esc(v == null ? '' : v)}</${tag || 'span'}>`;
    const list = (path, arr, cls) => `<ol class="${cls || 'ma-ol'}">${(arr || []).map((x, i) => `<li>${E(path + '.' + i, x)}</li>`).join('')}</ol>`;
    const sec = (no, title, body) => `<section class="ma-sec"><h2><span class="ma-no">${no}</span>${title}</h2>${body}</section>`;
    const sub = t => `<h3 class="ma-h3">${t}</h3>`;
    const totalMenit = (inp.jp || 0) * (inp.menitJp || 0);
    const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const idRows = [
      ['Nama Sekolah', esc(s.settings.schoolName || '–')], ['Penyusun', esc(doc.guru || (S.user && S.user.name) || '–')],
      ['Mata Pelajaran', E('input.mapel', inp.mapel)], ['Fase / Kelas', E('input.fase', inp.fase || '–') + ' / ' + E('input.kelas', inp.kelas || '–')],
      ['Semester', E('input.semester', inp.semester || '–')], ['Topik / Materi', E('input.topik', inp.topik)],
      ['Alokasi Waktu', `${inp.jp} JP × ${inp.menitJp} menit (${totalMenit} menit) · ${inp.pertemuan} pertemuan`], ['Model Pembelajaran', E('m.desain.modelPembelajaran', (m.desain || {}).modelPembelajaran)]
    ];
    const meet = (p, pi) => {
      const groups = ['Pendahuluan', 'Inti', 'Penutup'].map(t => ({ t, rows: (p.kegiatan || []).map((k, ki) => ({ k, ki })).filter(x => x.k.tahap === t) })).filter(g => g.rows.length);
      const sum = (p.kegiatan || []).reduce((n, k) => n + (+k.menit || 0), 0);
      return `<div class="ma-meet"><table class="ma-steps"><thead><tr class="ma-meet-hr"><th colspan="3"><div class="ma-meet-h"><b>Pertemuan ${p.ke || pi + 1}</b><span>${E('m.pertemuan.' + pi + '.judul', p.judul)}</span><em>⏱ ${sum || p.durasiMenit} menit</em></div></th></tr><tr><th style="width:17%">Tahap</th><th>Kegiatan Pembelajaran</th><th style="width:11%">Waktu</th></tr></thead><tbody>
        ${groups.map(g => g.rows.map((x, j) => `<tr class="ma-${MA_TAHAP[g.t]}">${j === 0 ? `<td class="ma-tahap" rowspan="${g.rows.length}"><b>${g.t}</b><small>${g.rows.reduce((n, y) => n + (+y.k.menit || 0), 0)} menit</small></td>` : ''}
          <td><div class="ma-chips"><span class="ma-chip c-${esc((x.k.pengalaman || '').toLowerCase())}">${esc(x.k.pengalaman || '')}</span><span class="ma-chip c-p">${esc(x.k.prinsip || '')}</span></div>${E('m.pertemuan.' + pi + '.kegiatan.' + x.ki + '.langkah', x.k.langkah, 'div')}</td>
          <td class="ma-min">${E('m.pertemuan.' + pi + '.kegiatan.' + x.ki + '.menit', x.k.menit)}′</td></tr>`).join('')).join('')}
        </tbody></table></div>`;
    };
    const as = m.asesmen || {};
    const asCard = (k, t, ic) => `<div class="ma-as"><div class="ma-as-h">${ic} ${t}</div><b>${E('m.asesmen.' + k + '.teknik', (as[k] || {}).teknik)}</b>${E('m.asesmen.' + k + '.deskripsi', (as[k] || {}).deskripsi, 'p')}</div>`;
    const lk = m.lkpd || {};
    return `<article class="ma-doc${opt.edit ? ' editing' : ''}">
      <header class="ma-cover">
        <div class="ma-kicker">MODUL AJAR · KURIKULUM MERDEKA</div>
        <h1>${E('m.judul', m.judul)}</h1>
        <div class="ma-meta">${esc(inp.mapel || '')}${inp.kelas ? ' · Kelas ' + esc(inp.kelas) : ''}${inp.fase ? ' · Fase ' + esc(inp.fase) : ''}${inp.semester ? ' · Semester ' + esc(inp.semester) : ''}</div>
        ${m.ringkasan ? `<p class="ma-sum">${E('m.ringkasan', m.ringkasan)}</p>` : ''}
      </header>
      ${sec('A', 'Informasi Umum', `<table class="ma-id">${idRows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>`)}
      ${sec('B', 'Identifikasi', `<div class="ma-grid2"><div class="ma-box">${sub('👩‍🎓 Peserta Didik')}${E('m.identifikasi.pesertaDidik', (m.identifikasi || {}).pesertaDidik, 'p')}</div>
        <div class="ma-box">${sub('📚 Karakteristik Materi')}${E('m.identifikasi.karakteristikMateri', (m.identifikasi || {}).karakteristikMateri, 'p')}</div></div>
        ${sub('🌟 Dimensi Profil Lulusan')}<div class="ma-dims">${((m.identifikasi || {}).dimensiProfil || []).map((d, i) => `<div class="ma-dim"><span class="ma-dim-ic">${MA_DIM_IC[d.dimensi] || '⭐'}</span><div><b>${esc(d.dimensi)}</b>${E('m.identifikasi.dimensiProfil.' + i + '.wujud', d.wujud, 'p')}</div></div>`).join('')}</div>`)}
      ${sec('C', 'Desain Pembelajaran', `${sub('🎯 Capaian Pembelajaran')}${E('m.capaianPembelajaran', m.capaianPembelajaran, 'p')}
        ${sub('✅ Tujuan Pembelajaran')}<p class="ma-hint">Setelah mengikuti pembelajaran ini, murid dapat:</p>${list('m.tujuanPembelajaran', m.tujuanPembelajaran, 'ma-ol ma-tp')}
        <div class="ma-grid2"><div class="ma-box ma-soft">${sub('💡 Pemahaman Bermakna')}${list('m.pemahamanBermakna', m.pemahamanBermakna, 'ma-ul')}</div>
        <div class="ma-box ma-soft">${sub('❓ Pertanyaan Pemantik')}<div class="ma-qs">${(m.pertanyaanPemantik || []).map((x, i) => `<div class="ma-q">${E('m.pertanyaanPemantik.' + i, x)}</div>`).join('')}</div></div></div>
        ${sub('🧩 Kerangka Pembelajaran')}<table class="ma-id ma-kv">${[['Model Pembelajaran', 'modelPembelajaran'], ['Lintas Disiplin Ilmu', 'lintasDisiplin'], ['Kemitraan Pembelajaran', 'kemitraan'], ['Lingkungan Belajar', 'lingkunganBelajar'], ['Pemanfaatan Digital', 'pemanfaatanDigital']].map(([l, k]) => `<tr><th>${l}</th><td>${E('m.desain.' + k, (m.desain || {})[k])}</td></tr>`).join('')}
          <tr><th>Metode</th><td>${((m.desain || {}).metode || []).map((x, i) => E('m.desain.metode.' + i, x)).join(', ')}</td></tr></table>
        ${sub('🧰 Media, Alat & Bahan')}<div class="ma-tags">${(m.sarana || []).map((x, i) => `<span>${E('m.sarana.' + i, x)}</span>`).join('')}</div>`)}
      ${sec('D', 'Pengalaman Belajar', `<p class="ma-hint">Label <span class="ma-chip c-memahami">Memahami</span> <span class="ma-chip c-mengaplikasi">Mengaplikasi</span> <span class="ma-chip c-merefleksi">Merefleksi</span> menunjukkan pengalaman belajar, dan <span class="ma-chip c-p">prinsip</span> pembelajaran mendalam yang ditekankan.</p>${(m.pertemuan || []).map(meet).join('')}`)}
      ${sec('E', 'Asesmen', `<div class="ma-as3">${asCard('awal', 'Asesmen Awal', '🔎')}${asCard('proses', 'Asesmen Proses', '🔄')}${asCard('akhir', 'Asesmen Akhir', '🏁')}</div>
        ${(m.rubrik || []).length ? `${sub('📏 Rubrik Penilaian')}<table class="ma-rub"><thead><tr><th>Aspek</th><th>Sangat Baik (4)</th><th>Baik (3)</th><th>Cukup (2)</th><th>Perlu Bimbingan (1)</th></tr></thead><tbody>
          ${m.rubrik.map((r, i) => `<tr><th>${E('m.rubrik.' + i + '.aspek', r.aspek)}</th>${['sangatBaik', 'baik', 'cukup', 'perluBimbingan'].map(k => `<td>${E('m.rubrik.' + i + '.' + k, r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}`)}
      ${sec('F', 'Pengayaan & Remedial', `<div class="ma-grid2"><div class="ma-box ma-up">${sub('🚀 Pengayaan')}${E('m.diferensiasi.pengayaan', (m.diferensiasi || {}).pengayaan, 'p')}</div><div class="ma-box ma-help">${sub('🤝 Remedial')}${E('m.diferensiasi.remedial', (m.diferensiasi || {}).remedial, 'p')}</div></div>`)}
      <div class="ma-keep">${sec('G', 'Refleksi', `<div class="ma-grid2"><div class="ma-box">${sub('🧑‍🏫 Refleksi Guru')}${list('m.refleksiGuru', m.refleksiGuru, 'ma-ul')}</div><div class="ma-box">${sub('🧒 Refleksi Murid')}${list('m.refleksiMurid', m.refleksiMurid, 'ma-ul')}</div></div>`)}
      <div class="ma-ttd"><div>Mengetahui,<br>Kepala Sekolah<div class="ma-sign"></div><b>${esc(K.kepala || '..............................')}</b><br>NIP. ${esc(K.nip || '..............................')}</div>
        <div>${esc(K.kota ? K.kota + ', ' : '')}${tanggal}<br>Guru Mata Pelajaran<div class="ma-sign"></div><b>${esc(doc.guru || (S.user && S.user.name) || '..............................')}</b><br>NIP. ${esc(doc.nip || '..............................')}</div></div></div>
      <section class="ma-lamp"><div class="ma-lamp-tag">LAMPIRAN 1</div><h2 class="ma-lkpd-t">LEMBAR KERJA PESERTA DIDIK (LKPD)</h2><h3 class="ma-center">${E('m.lkpd.judul', lk.judul)}</h3>
        <table class="ma-fill"><tr><td>Nama</td><td>: ..................................................</td><td>Kelas</td><td>: ...............</td></tr><tr><td>Kelompok</td><td>: ..................................................</td><td>Tanggal</td><td>: ...............</td></tr></table>
        <div class="ma-box ma-soft">${sub('🎯 Tujuan')}${E('m.lkpd.tujuan', lk.tujuan, 'p')}</div>
        ${sub('📋 Petunjuk')}${list('m.lkpd.petunjuk', lk.petunjuk, 'ma-ol')}
        ${sub('✍️ Kegiatan')}${(lk.tugas || []).map((x, i) => `<div class="ma-task"><span class="ma-task-n">${i + 1}</span><div>${E('m.lkpd.tugas.' + i, x, 'div')}<div class="ma-lines"><i></i><i></i><i></i></div></div></div>`).join('')}</section>
      ${(m.bahanBacaan || []).length ? `<section class="ma-lamp ma-lamp-soft"><div class="ma-lamp-tag">LAMPIRAN 2</div><h2 class="ma-lkpd-t">BAHAN BACAAN</h2>${m.bahanBacaan.map((x, i) => E('m.bahanBacaan.' + i, x, 'p')).join('')}</section>` : ''}
      ${(m.glosarium || []).length ? `<section class="ma-lamp-soft"><div class="ma-lamp-tag">LAMPIRAN 3</div><h2 class="ma-lkpd-t">GLOSARIUM</h2><table class="ma-gl">${m.glosarium.map((g, i) => `<tr><th>${E('m.glosarium.' + i + '.istilah', g.istilah)}</th><td>${E('m.glosarium.' + i + '.arti', g.arti)}</td></tr>`).join('')}</table></section>` : ''}
      ${(m.daftarPustaka || []).length ? `<section class="ma-lamp-soft"><div class="ma-lamp-tag">LAMPIRAN 4</div><h2 class="ma-lkpd-t">DAFTAR PUSTAKA</h2>${list('m.daftarPustaka', m.daftarPustaka, 'ma-ul ma-ref')}</section>` : ''}
    </article>`;
  }
  /** Simpan perubahan teks dari mode sunting ke objek modul (berdasarkan data-p). */
  function modulCollect(root, doc) {
    $$('[data-p]', root).forEach(el => {
      const path = el.dataset.p.split('.'); let o = doc;
      for (let i = 0; i < path.length - 1; i++) { if (o[path[i]] == null) o[path[i]] = /^\d+$/.test(path[i + 1]) ? [] : {}; o = o[path[i]]; }
      const k = path[path.length - 1]; let v = el.innerText.replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      if (k === 'menit') v = Math.max(0, parseInt(v, 10) || 0);
      o[k] = v;
    });
    return doc;
  }
  function modulWord(doc) {
    const css = Array.from(document.styleSheets).map(sh => { try { return Array.from(sh.cssRules).map(r => r.cssText).filter(t => /\.ma-/.test(t) && !/@media/.test(t)).join('\n'); } catch (e) { return ''; } }).join('\n');
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc((doc.m || {}).judul || 'Modul Ajar')}</title><style>@page{size:21cm 29.7cm;margin:2cm}body{font-family:Calibri,Arial,sans-serif;font-size:11pt}${css}</style></head><body>${modulHTML(doc)}</body></html>`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿', html], { type: 'application/msword' }));
    a.download = 'Modul Ajar - ' + String((doc.m || {}).judul || 'AI').replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 80) + '.doc'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function viewAI() {
    setTitle('✨ AI Asisten Guru', 'Susun modul ajar, buat soal, bantu koreksi uraian, dan tulis deskripsi rapor — Anda tetap memeriksa & menyunting hasilnya');
    renderCtx(false);
    const s = st(), on = aiState.status ? aiState.status.on : true;
    if (!aiState.status) S.api('ai/status').then(r => { aiState.status = r; if (/^#\/ai/.test(location.hash)) route(); }).catch(() => {});
    const tabs = [['modul', '📘 Modul Ajar'], ['soal', '❓ Buat Soal'], ['koreksi', '📝 Bantu Koreksi'], ['rapor', '🗒️ Deskripsi Rapor']];
    const head = `<div class="ai-hero card"><div class="ai-hero-ic">✨</div><div style="flex:1;min-width:220px"><h3 style="margin:0">Asisten pintar untuk pekerjaan administrasi guru</h3>
      <p class="small muted" style="margin:4px 0 0">Hasil AI adalah <b>draf</b> — selalu baca dan sesuaikan dengan kondisi kelas Anda. Nama & data pribadi murid <b>tidak</b> dikirim ke AI.</p></div>${aiQuota()}</div>
      ${on ? '' : aiOffNote()}
      <div class="tabs ai-tabs">${tabs.map(([k, l]) => `<button class="${aiState.tab === k ? 'on' : ''}" data-act="ai-tab" data-t="${k}">${l}</button>`).join('')}</div>`;
    let body = '', mount = () => {};
    const actions = {
      'ai-tab': el => { aiState.tab = el.dataset.t; aiState.modul = null; aiState.edit = false; route(); }
    };
    /* ---- Tab Modul Ajar ---- */
    if (aiState.tab === 'modul' && aiState.modul) {
      const D = aiState.modul;
      body = `<div class="card ma-bar no-print"><button class="btn ghost sm" data-act="ma-back">← Daftar Modul</button>
        <span class="ma-bar-t">${esc((D.doc.m || {}).judul || D.title)}</span>
        <button class="btn ${aiState.edit ? 'ok' : 'soft'} sm" data-act="ma-edit">${aiState.edit ? '💾 Simpan Suntingan' : '✏️ Sunting Teks'}</button>
        ${aiState.edit ? '<button class="btn ghost sm" data-act="ma-cancel">Batal</button>' : ''}
        <button class="btn sm" data-act="ma-print">🖨 Cetak / PDF</button><button class="btn ghost sm" data-act="ma-word">⬇ Word</button><button class="btn ghost sm" data-act="ma-del">🗑</button></div>
        ${aiState.edit ? '<div class="note small no-print">✏️ Klik teks mana pun di dokumen untuk mengubahnya, lalu tekan <b>Simpan Suntingan</b>.</div>' : ''}
        <div class="ma-wrap">${modulHTML(D.doc, { edit: aiState.edit })}</div>`;
      mount = v => { if (aiState.edit) $$('.ma-doc [data-p]', v).forEach(el => { el.contentEditable = 'true'; el.spellcheck = false; }); };
      Object.assign(actions, {
        'ma-back': () => { aiState.modul = null; aiState.edit = false; aiState.list = null; route(); },
        'ma-edit': async () => {
          if (!aiState.edit) { aiState.edit = true; route(); return; }
          modulCollect($('.ma-doc'), D.doc);
          try { await S.api('ai/modul/' + D.id, { method: 'PUT', body: { doc: D.doc } }); aiState.edit = false; toast('Suntingan modul tersimpan.'); route(); } catch (e) { toast(e.message, 'bad'); }
        },
        'ma-cancel': async () => { try { const r = await S.api('ai/modul/' + D.id); aiState.modul = r; } catch (e) { /* */ } aiState.edit = false; route(); },
        'ma-print': () => printSheet(`<div class="ma-print">${modulHTML(D.doc)}</div>`),
        'ma-word': () => modulWord(D.doc),
        'ma-del': async () => { if (!await confirmBox('Hapus modul ajar <b>' + esc(D.title) + '</b>?', 'Hapus')) return; try { await S.api('ai/modul/' + D.id, { method: 'DELETE' }); aiState.modul = null; aiState.list = null; toast('Modul dihapus.'); route(); } catch (e) { toast(e.message, 'bad'); } }
      });
    } else if (aiState.tab === 'modul') {
      if (!aiState.list) S.api('ai/modul').then(r => { aiState.list = r.items; if (/^#\/ai/.test(location.hash) && aiState.tab === 'modul' && !aiState.modul) route(); }).catch(() => { aiState.list = []; });
      const cls = S.cls(s.ui.classId) || s.classes[0];
      const subj = S.subj(s.ui.subjectId) || s.subjects[0];
      const sem = s.settings.semester === 'genap' ? 'Genap' : 'Ganjil';
      body = `${aiLists()}<div class="grid g2 ai-grid" style="align-items:start">
        <div class="card"><h3>📘 Susun Modul Ajar Baru</h3>
          <p class="small muted" style="margin-top:0">Format Kurikulum Merdeka dengan pendekatan <b>Pembelajaran Mendalam</b>: identifikasi, desain, langkah kegiatan per pertemuan lengkap dengan waktu, asesmen + rubrik, LKPD, bahan bacaan, dan glosarium.</p>
          <div class="row"><label class="field"><span>Mata pelajaran *</span><input id="ma-mapel" list="ai-mapels" value="${esc(subj ? subj.name : '')}"></label>
            <label class="field"><span>Kelas</span><input id="ma-kelas" value="${esc(cls ? cls.name : '')}" placeholder="mis. VII A / 4"></label></div>
          <div class="row"><label class="field"><span>Fase</span><select id="ma-fase">${['', 'A', 'B', 'C', 'D', 'E', 'F'].map(f => `<option value="${f}" ${(cls && (cls.fase || FASE_OF(cls.name))) === f ? 'selected' : ''}>${f ? 'Fase ' + f : '— pilih —'}</option>`).join('')}</select></label>
            <label class="field"><span>Semester</span><select id="ma-sem"><option ${sem === 'Ganjil' ? 'selected' : ''}>Ganjil</option><option ${sem === 'Genap' ? 'selected' : ''}>Genap</option></select></label></div>
          <label class="field"><span>Topik / materi *</span><input id="ma-topik" placeholder="mis. Siklus air dan dampaknya bagi kehidupan"></label>
          <div class="row"><label class="field"><span>Jumlah JP</span><input id="ma-jp" type="number" min="1" max="40" value="4"></label>
            <label class="field"><span>Menit per JP</span><input id="ma-mjp" type="number" min="20" max="60" value="${/^(A|B|C)$/.test(cls && cls.fase || '') ? 35 : 40}"></label>
            <label class="field"><span>Pertemuan</span><input id="ma-pert" type="number" min="1" max="6" value="2"></label></div>
          <label class="field"><span>Model pembelajaran</span><select id="ma-model"><option value="">✨ Pilihkan yang paling cocok</option>${['Problem Based Learning', 'Project Based Learning', 'Discovery Learning', 'Inquiry Learning', 'Pembelajaran Kooperatif', 'Pembelajaran Berdiferensiasi'].map(x => `<option>${x}</option>`).join('')}</select></label>
          ${subj && subj.tps && subj.tps.length ? `<details class="small"><summary><b>Pakai Tujuan Pembelajaran dari mapel ${esc(subj.name)}</b> (opsional)</summary><div class="ai-tps">${subj.tps.map(t => `<label><input type="checkbox" class="ma-tp" value="${esc(t.desc || t.code)}"> <b>${esc(t.code)}</b> ${esc(t.desc || '')}</label>`).join('')}</div></details>` : ''}
          <label class="field"><span>Capaian Pembelajaran <small class="muted">(opsional — kosongkan agar AI merumuskan)</small></span><textarea id="ma-cp" rows="2"></textarea></label>
          <label class="field"><span>Catatan kondisi kelas <small class="muted">(opsional)</small></span><textarea id="ma-note" rows="2" placeholder="mis. 28 murid, ada 3 murid butuh pendampingan membaca, tersedia proyektor"></textarea></label>
          <button class="btn lg" data-act="ma-gen" ${on ? '' : 'disabled'}>✨ Susun Modul Ajar</button></div>
        <div class="card"><h3>📂 Modul Saya</h3>${aiState.list === null ? '<p class="muted">Memuat…</p>' : aiState.list.length ? `<div class="ma-list">${aiState.list.map(x => `<button class="ma-item" data-act="ma-open" data-id="${x.id}"><span class="ma-item-ic">📘</span><span><b>${esc(x.title)}</b><small>${esc(x.mapel)}${x.kelas ? ' · ' + esc(x.kelas) : ''} · ${new Date(x.updated).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</small></span><span>›</span></button>`).join('')}</div>` : '<div class="empty small">Belum ada modul. Isi formulir di samping untuk membuat modul pertama Anda.</div>'}
          <div class="ma-preview"><div class="small muted"><b>Isi setiap modul:</b></div><ol class="small">${['Informasi umum & identitas', 'Identifikasi murid, materi & dimensi profil lulusan', 'Tujuan, pemahaman bermakna, pertanyaan pemantik', 'Langkah kegiatan per pertemuan (pendahuluan–inti–penutup) dengan waktu', 'Asesmen awal–proses–akhir & rubrik', 'Pengayaan, remedial & refleksi', 'Lampiran: LKPD siap cetak, bahan bacaan, glosarium, pustaka'].map(x => `<li>${x}</li>`).join('')}</ol></div></div></div>`;
      mount = v => { const k = $('#ma-kelas', v); if (k) k.addEventListener('change', () => { const f = FASE_OF(k.value); if (f) $('#ma-fase', v).value = f; }); };
      Object.assign(actions, {
        'ma-open': async el => { try { aiState.modul = await S.api('ai/modul/' + el.dataset.id); aiState.edit = false; route(); window.scrollTo(0, 0); } catch (e) { toast(e.message, 'bad'); } },
        'ma-gen': async () => {
          const tp = $$('.ma-tp:checked').map(x => x.value).join('; ');
          const body2 = { mapel: $('#ma-mapel').value.trim(), kelas: $('#ma-kelas').value.trim(), fase: $('#ma-fase').value, semester: $('#ma-sem').value, topik: $('#ma-topik').value.trim(), jp: +$('#ma-jp').value || 2, menitJp: +$('#ma-mjp').value || 35, pertemuan: +$('#ma-pert').value || 1, model: $('#ma-model').value, cp: $('#ma-cp').value.trim(), tp, catatan: $('#ma-note').value.trim() };
          if (!body2.mapel || !body2.topik) return toast('Isi mata pelajaran dan topik.', 'bad');
          try { const r = await aiRun('modul', 'ai/modul', body2); aiState.modul = { id: r.id, title: r.title, doc: r.doc }; aiState.list = null; toast('Modul ajar selesai disusun. Periksa dan sunting bila perlu.'); route(); window.scrollTo(0, 0); } catch (e) { toast(e.message, 'bad'); }
        }
      });
    }
    /* ---- Tab Buat Soal ---- */
    if (aiState.tab === 'soal') {
      const R = aiState.soal;
      body = `${aiLists()}<div class="card"><h3>❓ Buat Soal Otomatis</h3>${aiSoalForm(on)}</div>
        ${R ? `<div class="card"><div class="card-head"><h3>Hasil: ${R.length} soal</h3><div class="btns"><button class="btn ghost sm" data-act="as-all">☑ Pilih semua</button><button class="btn sm" data-act="as-new">💾 Simpan sebagai Paket Soal Baru</button>${s.questionSets.filter(canEditQset).length ? '<button class="btn soft sm" data-act="as-add">➕ Tambahkan ke Paket yang Ada</button>' : ''}</div></div>
          <p class="small muted" style="margin-top:0">Centang soal yang ingin disimpan. Setelah disimpan, soal bisa disunting di editor Bank Soal seperti biasa.</p>
          <div id="as-list">${aiSoalPreview(R)}</div></div>` : ''}`;
      mount = v => { aiSoalBind(v); if (R) mountPreviews(v, R); };
      Object.assign(actions, {
        'as-gen': async () => { const b = aiSoalBody(); if (!b) return; try { const r = await aiRun('soal', 'ai/soal', b); aiState.soal = aiSoalConvert(r.questions); toast(r.questions.length + ' soal dibuat. Periksa sebelum disimpan.'); route(); } catch (e) { toast(e.message, 'bad'); } },
        'as-all': () => { const cb = $$('.as-pick'); const all = cb.every(x => x.checked); cb.forEach(x => { x.checked = !all; }); },
        'as-new': () => { const qs = aiPicked(R); if (!qs.length) return toast('Pilih minimal satu soal.', 'bad'); const t = ($('#as-topik') || {}).value || 'Soal AI'; importDraft = { id: S.uid('qs'), title: 'Soal ' + t.slice(0, 60), questions: qs.map((q, i) => Object.assign(q, { num: i + 1 })), created: Date.now(), source: 'AI Asisten Guru', warnings: [], isNew: true }; aiState.soal = null; location.hash = '#/bank-soal/draft'; },
        'as-add': () => {
          const qs = aiPicked(R); if (!qs.length) return toast('Pilih minimal satu soal.', 'bad');
          const sets = st().questionSets.filter(canEditQset);
          const m = modal(`<h2>Tambahkan ke paket soal</h2><label class="field"><span>Paket soal</span><select id="as-qs">${sets.map(q => `<option value="${q.id}">${esc(q.title)} (${q.questions.length} soal)</option>`).join('')}</select></label><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="as-ok">Tambahkan ${qs.length} soal</button></div>`);
          $('#as-ok', m).onclick = () => { const q = S.qset($('#as-qs', m).value); if (!q) return; qs.forEach(x => { x.num = q.questions.length + 1; q.questions.push(x); }); S.save(); closeModal(); aiState.soal = null; toast(qs.length + ' soal ditambahkan ke ' + q.title + '.'); location.hash = '#/bank-soal/' + q.id; };
        }
      });
    }
    /* ---- Tab Bantu Koreksi ---- */
    if (aiState.tab === 'koreksi') {
      body = `<div class="grid g2" style="align-items:start"><div class="card"><h3>📝 Cek Cepat Satu Jawaban Uraian</h3>
          <label class="field"><span>Soal *</span><textarea id="ak-soal" rows="3"></textarea></label>
          <label class="field"><span>Pedoman / kunci jawaban <small class="muted">(disarankan)</small></span><textarea id="ak-ped" rows="3" placeholder="Poin-poin jawaban yang diharapkan"></textarea></label>
          <label class="field"><span>Jawaban murid *</span><textarea id="ak-jwb" rows="4"></textarea></label>
          <div class="row"><label class="field"><span>Skor maksimal</span><input id="ak-max" type="number" min="1" max="100" step="0.5" value="4"></label></div>
          <button class="btn" data-act="ak-go" ${on ? '' : 'disabled'}>✨ Minta Saran Nilai</button><div id="ak-out" style="margin-top:12px"></div></div>
        <div class="card"><h3>💡 Koreksi langsung dari hasil ujian</h3><ol class="small" style="line-height:1.8;padding-left:18px"><li>Buka asesmen yang memakai soal online, lalu klik <b>📝 Koreksi</b> pada nama murid.</li><li>Tekan tombol <b>✨ Saran Nilai AI</b> di bagian atas jendela koreksi.</li><li>AI mengisi skor saran setiap soal uraian beserta alasan & umpan balik untuk murid.</li><li>Periksa, ubah bila perlu, lalu tekan <b>Simpan Koreksi</b>.</li></ol>
          <div class="note small">🔒 Yang dikirim ke AI hanya teks soal, pedoman, dan jawaban — <b>tanpa nama murid</b>.</div></div></div>`;
      Object.assign(actions, {
        'ak-go': async () => {
          const it = { soal: $('#ak-soal').value.trim(), pedoman: $('#ak-ped').value.trim(), jawaban: $('#ak-jwb').value.trim(), max: +$('#ak-max').value || 4 };
          if (!it.soal || !it.jawaban) return toast('Isi soal dan jawaban murid.', 'bad');
          try { const r = await aiRun('koreksi', 'ai/koreksi', { items: [it] }); const h = r.hasil[0]; $('#ak-out').innerHTML = h ? aiSugHTML(h, it.max) : '<div class="note warn">AI tidak memberi saran. Coba lagi.</div>'; } catch (e) { toast(e.message, 'bad'); }
        }
      });
    }
    /* ---- Tab Deskripsi Rapor ---- */
    if (aiState.tab === 'rapor') {
      if (!s.classes.length || !s.subjects.length) body = '<div class="card empty">Buat kelas, murid, dan mapel dulu.</div>';
      else {
        const R = aiState.rapor; const cls = S.cls(R.cls) || S.cls(s.ui.classId) || s.classes[0]; const sj = S.subj(R.sj) || S.subj(s.ui.subjectId) || s.subjects[0];
        R.cls = cls.id; R.sj = sj.id;
        const ctx = S.ctx(cls.id, sj.id); const draft = (R.draft && R.draft.key === cls.id + sj.id) ? R.draft.map : {};
        const reps = cls.students.map(m => ({ m, r: C.studentReport(ctx, m.id, m.name) }));
        body = `<div class="card"><div class="card-head"><h3>🗒️ Deskripsi Capaian Rapor dengan AI</h3></div>
          <p class="small muted" style="margin-top:0">AI menulis deskripsi yang lebih alami dan bervariasi berdasarkan nilai per Tujuan Pembelajaran. Nama murid diganti kode anonim saat dikirim. Deskripsi yang Anda terapkan langsung dipakai di <b>Rekap Nilai</b>, <b>Cetak Rapor</b>, dan <b>e-Rapor</b> periode ${esc(S.periode())}.</p>
          <div class="row"><label class="field"><span>Kelas</span><select id="ar-cls">${s.classes.map(c => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
            <label class="field"><span>Mata pelajaran</span><select id="ar-sj">${s.subjects.map(x => `<option value="${x.id}" ${x.id === sj.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
            <label class="field"><span>Gaya</span><select id="ar-gaya"><option value="singkat">Singkat (1–2 kalimat)</option><option value="lengkap" ${R.gaya === 'lengkap' ? 'selected' : ''}>Lengkap + saran tindak lanjut</option></select></label></div>
          <div class="btns"><button class="btn" data-act="ar-go" ${on ? '' : 'disabled'}>✨ Tulis Deskripsi dengan AI</button>${Object.keys(draft).length ? '<button class="btn ok" data-act="ar-apply">✅ Terapkan ke Rapor</button>' : ''}<button class="btn ghost sm" data-act="ar-reset">↺ Kembalikan semua ke deskripsi otomatis</button></div></div>
          ${reps.some(x => C.isNum(x.r.nilaiAkhir)) ? '' : `<div class="note warn">📭 Belum ada nilai akhir ${esc(sj.name)} untuk kelas ${esc(cls.name)}. Isi nilai asesmen sumatif (dan tandai TP-nya) dulu, lalu kembali ke sini.</div>`}
          <div class="card"><div class="table-wrap"><table class="ar-table"><thead><tr><th>No</th><th>Nama</th><th class="num">Nilai</th><th>Deskripsi saat ini</th><th>Usulan AI <small class="muted">(bisa disunting)</small></th></tr></thead><tbody>
          ${reps.map(({ m, r }, i) => `<tr><td>${i + 1}</td><td><b>${esc(m.name)}</b></td><td class="num">${fmt(r.nilaiAkhir)}</td><td class="small">${ctx.descOverride[m.id] ? '<span class="pill ok" style="margin-bottom:4px">✨ disunting</span><br>' : ''}${esc(r.deskripsi) || '<span class="muted">–</span>'}</td>
            <td>${draft[m.id] !== undefined ? `<textarea class="ar-d" data-sid="${m.id}" rows="3">${esc(draft[m.id])}</textarea>` : '<span class="small muted">—</span>'}</td></tr>`).join('')}</tbody></table></div></div>`;
        mount = v => {
          $('#ar-cls', v).onchange = e => { R.cls = e.target.value; route(); }; $('#ar-sj', v).onchange = e => { R.sj = e.target.value; route(); }; $('#ar-gaya', v).onchange = e => { R.gaya = e.target.value; };
          $$('.ar-d', v).forEach(t => t.addEventListener('input', () => { R.draft.map[t.dataset.sid] = t.value; }));
        };
        const rx = () => { const per = S.periode(), xid = 'rx_' + cls.id + '_' + per.replace(/[^0-9a-z]/gi, ''); let X = st().raporx.find(x => x.id === xid); if (!X) { X = { id: xid, classId: cls.id, periode: per, wali: '', waliNip: '', tanggal: ymd(new Date()), students: {} }; st().raporx.push(X); } return X; };
        Object.assign(actions, {
          'ar-go': async () => {
            const tpMap = {}; (sj.tps || []).forEach(t => { tpMap[t.id] = t; });
            const murid = [], codes = {};
            reps.forEach(({ m, r }, i) => {
              if (!C.isNum(r.nilaiAkhir)) return;
              const k = 'M' + (i + 1); codes[k] = m;
              const av = {}; ctx.assessments.forEach(a => { const v = (ctx.scores[a.id] || {})[m.id]; const n = typeof v === 'object' && v ? (C.isNum(v.final) ? v.final : v.score) : v; if (!C.isNum(+n) || n === '' || n == null) return; (a.tpIds || []).forEach(id => { (av[id] = av[id] || []).push(+n); }); });
              murid.push({ k, na: r.nilaiAkhir, tp: Object.keys(av).filter(id => tpMap[id]).map(id => ({ d: tpMap[id].desc || tpMap[id].code, v: C.mean(av[id]) })) });
            });
            if (!murid.length) return toast('Belum ada nilai akhir murid untuk mapel ini.', 'bad');
            try {
              const res = await aiRun('rapor', 'ai/rapor', { mapel: sj.name, kktp: s.settings.kktp, gaya: $('#ar-gaya').value, murid });
              const map = {}; Object.keys(res.deskripsi || {}).forEach(k => { const m = codes[k]; if (m) map[m.id] = res.deskripsi[k].replace(/\{nama\}/g, 'Ananda ' + m.name.split(' ')[0]); });
              R.draft = { key: cls.id + sj.id, map }; toast(Object.keys(map).length + ' deskripsi dibuat. Periksa lalu tekan Terapkan ke Rapor.'); route();
            } catch (e) { toast(e.message, 'bad'); }
          },
          'ar-apply': () => { const X = rx(); let n = 0; Object.keys(draft).forEach(sid => { const t = String(draft[sid] || '').trim(); const o = X.students[sid] = X.students[sid] || {}; o.desc = o.desc || {}; if (t) { o.desc[sj.id] = t; n++; } else delete o.desc[sj.id]; }); S.save(); R.draft = null; toast(n + ' deskripsi diterapkan ke rapor.'); route(); },
          'ar-reset': async () => { if (!await confirmBox('Kembalikan deskripsi ' + esc(sj.name) + ' kelas ' + esc(cls.name) + ' ke deskripsi otomatis?', 'Kembalikan')) return; const X = rx(); Object.values(X.students).forEach(o => { if (o && o.desc) delete o.desc[sj.id]; }); S.save(); toast('Deskripsi otomatis dipakai kembali.'); route(); }
        });
      }
    }
    return { html: head + body, mount, actions };
  }
  function aiSugHTML(h, max) {
    return `<div class="ai-sug"><div class="ai-sug-h"><span class="ai-sug-sc">${fmt(h.skor, 1)}<small> / ${fmt(max, 1)}</small></span><b>✨ Saran AI</b></div><p><b>Alasan:</b> ${esc(h.alasan)}</p><p><b>Umpan balik untuk murid:</b> ${esc(h.umpanBalik)}</p></div>`;
  }
  /* ---- komponen Buat Soal (dipakai di tab AI & editor Bank Soal) ---- */
  function aiSoalForm(on, compact) {
    const s = st(), subj = S.subj(s.ui.subjectId) || s.subjects[0], cls = S.cls(s.ui.classId) || s.classes[0];
    const n = (t, l, v) => `<label class="as-n"><span>${QT.TYPES[t].icon} ${l}</span><input type="number" min="0" max="30" data-n="${t}" value="${v}"></label>`;
    return `${compact ? aiLists() : ''}<div class="row"><label class="field"><span>Mata pelajaran *</span><input id="as-mapel" list="ai-mapels" value="${esc(subj ? subj.name : '')}"></label><label class="field"><span>Kelas</span><input id="as-kelas" value="${esc(cls ? cls.name : '')}"></label></div>
      <label class="field"><span>Topik / materi *</span><input id="as-topik" placeholder="mis. Pecahan senilai dan penyederhanaannya"></label>
      ${subj && subj.tps && subj.tps.length ? `<label class="field"><span>Tujuan pembelajaran <small class="muted">(opsional)</small></span><select id="as-tp"><option value="">— tidak ditentukan —</option>${subj.tps.map(t => `<option value="${esc(t.desc || t.code)}">${esc(t.code)} · ${esc(t.desc || '')}</option>`).join('')}</select></label>` : ''}
      <div class="as-ns">${n('pg', 'Pilihan Ganda', 5)}${n('pgk', 'PG Kompleks', 0)}${n('bs', 'Benar/Salah', 0)}${n('isian', 'Isian', 0)}${n('uraian', 'Uraian', 2)}</div>
      <div class="row"><label class="field"><span>Tingkat kesulitan</span><select id="as-level"><option value="campur">Campuran (mudah–sedang–HOTS)</option><option value="mudah">Mudah</option><option value="sedang">Sedang</option><option value="hots">HOTS</option></select></label>
        <label class="field"><span>Catatan <small class="muted">(opsional)</small></span><input id="as-note" placeholder="mis. pakai konteks pasar tradisional"></label></div>
      <button class="btn" data-act="as-gen" ${on ? '' : 'disabled'}>✨ Buat Soal</button> <span class="small muted" id="as-tot"></span>`;
  }
  function aiSoalBind(v) { const upd = () => { const t = $$('[data-n]', v).reduce((a, x) => a + (+x.value || 0), 0); const el = $('#as-tot', v); if (el) el.textContent = 'Total ' + t + ' soal' + (t > 40 ? ' — maksimal 40' : ''); }; $$('[data-n]', v).forEach(x => x.addEventListener('input', upd)); upd(); }
  function aiSoalBody() {
    const jumlah = {}; $$('[data-n]').forEach(x => { jumlah[x.dataset.n] = +x.value || 0; });
    const b = { mapel: $('#as-mapel').value.trim(), kelas: $('#as-kelas').value.trim(), topik: $('#as-topik').value.trim(), tp: ($('#as-tp') || {}).value || '', level: $('#as-level').value, catatan: $('#as-note').value.trim(), jumlah };
    if (!b.mapel || !b.topik) { toast('Isi mata pelajaran dan topik.', 'bad'); return null; }
    const t = Object.values(jumlah).reduce((a, x) => a + x, 0); if (!t || t > 40) { toast('Jumlah soal 1–40.', 'bad'); return null; }
    return b;
  }
  function aiSoalConvert(list) { return list.map(x => Object.assign({ id: S.uid('q'), points: P.DEFAULT_POINTS[x.type] || 1 }, x)); }
  function aiSoalPreview(R) {
    const LV = { mudah: 'ok', sedang: 'pri', HOTS: 'warn' };
    return R.map((x, i) => `<div class="as-row"><label class="as-chk"><input type="checkbox" class="as-pick" data-i="${i}" checked></label><div style="flex:1;min-width:0">${previewCard(x, i)}
      <div class="as-meta">${x.level ? `<span class="pill ${LV[x.level] || ''}">${esc(x.level)}</span>` : ''}${x.expl ? `<span class="small"><b>Pembahasan:</b> ${esc(x.expl)}</span>` : ''}</div></div></div>`).join('');
  }
  function aiPicked(R) { return $$('.as-pick').filter(x => x.checked).map(x => JSON.parse(JSON.stringify(R[+x.dataset.i]))); }
  /** Modal "Buat dengan AI" di editor Bank Soal: hasil langsung ditambahkan ke paket yang sedang disunting. */
  async function aiSoalModal(w) {
    if (!aiState.status) { try { aiState.status = await S.api('ai/status'); } catch (e) { return toast(e.message, 'bad'); } }
    const m = modal(`<h2>✨ Buat Soal dengan AI</h2>${aiState.status.on ? '' : aiOffNote()}${aiSoalForm(aiState.status.on, true)}<div class="foot"><button class="btn ghost" data-close>Tutup</button></div>`, { wide: true });
    aiSoalBind(m);
    $('[data-act="as-gen"]', m).onclick = async () => {
      const b = aiSoalBody(); if (!b) return;
      try { const r = await aiRun('soal', 'ai/soal', b); closeModal(); const qs = aiSoalConvert(r.questions); qs.forEach(q => { q.num = w.questions.length + 1; w.questions.push(q); }); toast(qs.length + ' soal AI ditambahkan. Periksa lalu tekan 💾 Simpan.'); route(); setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 60); } catch (e) { toast(e.message, 'bad'); }
    };
  }
  /** Saran nilai AI untuk semua soal uraian di jendela koreksi. */
  async function aiReviewSuggest(m, qset, answers) {
    const items = [], ids = [];
    qset.questions.forEach(q => { if (q.type !== 'uraian') return; const a = answers[q.id]; if (!a || !String(a).trim()) return; items.push({ soal: q.text, pedoman: q.answer || '', jawaban: String(a), max: +q.points || 0 }); ids.push(q); });
    if (!items.length) return toast('Tidak ada jawaban uraian yang terisi.', 'bad');
    let r; try { r = await aiRun('koreksi', 'ai/koreksi', { items: items.slice(0, 20) }); } catch (e) { return toast(e.message, 'bad'); }
    r.hasil.forEach((h, i) => {
      if (!h) return; const q = ids[i];
      const inp = document.querySelector(`[data-man="${CSS.escape(q.id)}"]`); if (!inp) return;
      inp.value = h.skor; inp.dispatchEvent(new Event('change')); inp.classList.add('ai-filled');
      const card = inp.closest('.q-card'); const old = card && card.querySelector('.ai-sug'); if (old) old.remove();
      if (card) card.insertAdjacentHTML('beforeend', aiSugHTML(h, +q.points || 0));
    });
    toast('Saran nilai AI diisikan. Periksa lalu tekan Simpan Koreksi.');
  }

  function viewJuara() {
    setTitle('🏆 Poin & Papan Juara', 'Poin & lencana otomatis dari tugas, materi, nilai, kehadiran & diskusi — memotivasi siswa belajar setiap hari');
    renderCtx(false);
    const s = st();
    if (!s.classes.length) return { html: needSetup() };
    if (!S.cls(ptState.cls)) ptState.cls = S.cls(s.ui.lmsClass) ? s.ui.lmsClass : s.classes[0].id;
    const cls = S.cls(ptState.cls);
    let d = { rows: [], badges: {}, history: [], levels: [] };
    const html = `
      <div class="card"><div class="field" style="margin:0"><span>Kelas</span><div class="pz-nums">${s.classes.map(c => `<button class="btn ${c.id === cls.id ? '' : 'soft'} sm" data-act="pt-cls" data-id="${c.id}">${esc(c.name)} <small>(${c.students.length})</small></button>`).join('')}</div></div></div>
      <div class="card"><div class="card-head"><h3>🏆 Papan Juara ${esc(cls.name)}</h3><div class="btns no-print"><button class="btn" data-act="pt-bonus">💖 Beri poin bonus</button><button class="btn soft" data-act="pt-xls">⬇ Excel</button><button class="btn soft" data-act="pt-print">🖨 Cetak</button></div></div>
        <div id="pt-pod"></div>
        <label class="switch-row no-print" style="margin:12px 0"><input type="checkbox" id="pt-show" ${cls.papanOff ? '' : 'checked'}><span class="sw"></span><span><b>Tampilkan papan juara (10 besar) ke siswa</b><small>Jika dimatikan, siswa hanya melihat poin & lencananya sendiri.</small></span></label>
        <div class="table-wrap"><table class="pt-tbl" id="pt-t"><thead><tr><th class="num">#</th><th>Nama</th><th>Level</th><th class="num">Poin</th><th class="num" title="Tugas dikumpulkan">📝 Tugas</th><th class="num" title="Materi dipelajari">📘 Materi</th><th class="num" title="Nilai penilaian">📊 Nilai</th><th class="num" title="Hari hadir">🗓️ Hadir</th><th class="num" title="Diskusi">💬</th><th class="num" title="Bonus guru">💖</th><th>Lencana</th></tr></thead><tbody id="pt-body"><tr><td colspan="11" class="muted">Memuat…</td></tr></tbody></table></div></div>
      <div class="pt-grid">
        <div class="card"><h3 style="margin-top:0">✨ Cara siswa mendapat poin</h3><ul class="small" style="line-height:1.8;margin:0;padding-left:18px">
          <li>📝 Kumpulkan tugas Kelas Online: <b>+10</b>, ditambah nilai÷10 (maks +10), <b>+3</b> bila sebelum batas waktu</li>
          <li>📘 Pelajari materi: <b>+5</b> bila ditandai selesai, +2 bila baru dibuka</li>
          <li>📊 Setiap nilai penilaian: nilai÷10 (maks +10)</li>
          <li>🗓️ Setiap hari hadir (presensi harian semester ini): <b>+1</b></li>
          <li>💬 Bertanya/membalas di diskusi: <b>+2</b> (maks 30)</li>
          <li>💖 Poin bonus dari guru (boleh minus untuk pelanggaran)</li></ul>
          <h4 style="margin:12px 0 6px">Level</h4><div class="pt-legend" id="pt-lv"></div>
          <h4 style="margin:12px 0 6px">Lencana</h4><div class="pt-legend" id="pt-bd"></div></div>
        <div class="card"><h3 style="margin-top:0">💖 Riwayat poin bonus</h3><div id="pt-hist" class="small muted">Memuat…</div></div>
      </div>`;
    const nameOf = id => ((cls.students || []).find(m => m.id === id) || {}).name || '(murid dihapus)';
    const draw = () => {
      const R = d.rows, B = d.badges;
      const top = R.filter(x => x.total > 0).slice(0, 3);
      $('#pt-pod').innerHTML = top.length ? `<div class="pt-pod">${[1, 0, 2].map(i => top[i] ? `<div class="p${i + 1}"><span style="font-size:1.6rem">${top[i].level.icon}</span><b title="${esc(top[i].name)}">${esc(top[i].name)}</b><small>${top[i].total} poin</small><div class="blk">${['🥇', '🥈', '🥉'][i]}</div></div>` : '').join('')}</div>` : '<p class="muted small">Belum ada poin. Poin muncul setelah siswa mengerjakan tugas, membuka materi, dinilai, atau diabsen.</p>';
      $('#pt-body').innerHTML = R.map(x => `<tr><td class="num"><b>${x.rank <= 3 && x.total > 0 ? ['🥇', '🥈', '🥉'][x.rank - 1] : x.rank}</b></td><td>${esc(x.name)}</td><td>${x.level.icon} ${esc(x.level.name)}</td><td class="num"><b>${x.total}</b></td><td class="num">${x.tugas} <small class="muted">(+${x.tugasPts})</small></td><td class="num">${x.materi} <small class="muted">(+${x.materiPts})</small></td><td class="num">+${x.nilaiPts}</td><td class="num">${x.hadir}</td><td class="num">${x.post}</td><td class="num">${x.bonus ? (x.bonus > 0 ? '+' : '') + x.bonus : ''}</td><td><span class="pt-bdg">${x.badges.map(k => `<span title="${esc(B[k] ? B[k].name + ' — ' + B[k].how : k)}">${B[k] ? B[k].icon : ''}</span>`).join('')}</span></td></tr>`).join('') || '<tr><td colspan="11" class="muted">Belum ada murid di kelas ini.</td></tr>';
      $('#pt-lv').innerHTML = d.levels.map(l => `<span>${l[2]} ${esc(l[1])} · ${l[0]}+</span>`).join('');
      $('#pt-bd').innerHTML = Object.values(B).map(b => `<span title="${esc(b.how)}">${b.icon} ${esc(b.name)}</span>`).join('');
      $('#pt-hist').innerHTML = d.history.length ? `<div class="table-wrap"><table><tbody>${d.history.map(h => `<tr><td class="small">${esc(kbAgo(h.at))}</td><td>${esc(nameOf(h.sid))}</td><td class="num"><b style="color:${h.pts > 0 ? 'var(--ok)' : 'var(--bad)'}">${h.pts > 0 ? '+' : ''}${h.pts}</b></td><td class="small">${esc(h.reason)}</td><td><button class="btn ghost sm" data-pth="${h.id}" title="Batalkan">🗑</button></td></tr>`).join('')}</tbody></table></div>` : 'Belum ada. Klik <b>💖 Beri poin bonus</b> untuk mengapresiasi siswa yang aktif, membantu teman, dan sebagainya.';
      $$('[data-pth]').forEach(b => b.onclick = async () => { if (!await confirmBox('Batalkan poin bonus ini?', 'Batalkan')) return; try { await S.api('lms/poin/hapus', { body: { id: +b.dataset.pth } }); load(); } catch (e) { toast(e.message, 'bad'); } });
    };
    async function load() { try { d = await S.api('lms/poin?classId=' + encodeURIComponent(cls.id)); draw(); } catch (e) { $('#pt-body').innerHTML = `<tr><td colspan="11">${esc(e.message)}</td></tr>`; } }
    return {
      html,
      async mount(v) {
        $('#pt-show', v).onchange = e => { cls.papanOff = !e.target.checked; S.save(); toast(e.target.checked ? 'Papan juara tampil di Kelas Online siswa.' : 'Papan juara disembunyikan dari siswa.'); };
        await load();
      },
      actions: {
        'pt-cls': el => { ptState.cls = el.dataset.id; route(); },
        'pt-xls': () => exportTable($('#pt-t'), 'Papan_Juara_' + cls.name),
        'pt-print': () => window.print(),
        'pt-bonus': () => {
          const studs = (cls.students || []);
          const m = modal(`<h2>💖 Beri poin bonus — ${esc(cls.name)}</h2>
            <div class="field"><span>Murid <button class="btn ghost sm" id="pb-all" type="button">Pilih semua</button></span><div class="pz-nums" style="max-height:220px;overflow:auto">${studs.map(x => `<label class="pz-num"><input type="checkbox" value="${x.id}" data-pbs><span style="padding:0 10px">${esc(x.name)}</span></label>`).join('')}</div></div>
            <div class="field"><span>Poin</span><div class="btns">${[5, 10, 20, -5, -10].map(n => `<button class="btn ${n > 0 ? 'soft' : 'ghost'} sm" data-pbn="${n}" type="button">${n > 0 ? '+' : ''}${n}</button>`).join('')}<input type="number" id="pb-n" value="10" min="-100" max="100" style="max-width:100px"></div></div>
            <label class="field"><span>Alasan <small class="muted">(terlihat oleh siswa di rincian poin)</small></span><input id="pb-r" maxlength="160" placeholder="mis. Aktif menjawab di kelas"></label>
            <div class="kb-tpl">${['🙋 Aktif di kelas', '🤝 Membantu teman', '🧹 Piket rapi', '🎨 Karya terbaik', '⏰ Datang tepat waktu', '📵 Tidak mengerjakan PR'].map(t => `<button class="kb-chip" type="button" data-pbr="${esc(t)}">${esc(t)}</button>`).join('')}</div>
            <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="pb-ok">💾 Simpan</button></div>`, { noFocus: true });
          $('#pb-all', m).onclick = () => { const all = $$('[data-pbs]', m), on = all.every(x => x.checked); all.forEach(x => { x.checked = !on; }); };
          $$('[data-pbn]', m).forEach(b => b.onclick = () => { $('#pb-n', m).value = b.dataset.pbn; });
          $$('[data-pbr]', m).forEach(b => b.onclick = () => { $('#pb-r', m).value = b.dataset.pbr; if (/PR/.test(b.dataset.pbr) && +$('#pb-n', m).value > 0) $('#pb-n', m).value = -5; });
          $('#pb-ok', m).onclick = async () => {
            const studentIds = $$('[data-pbs]:checked', m).map(x => x.value); if (!studentIds.length) return toast('Pilih minimal satu murid.', 'bad');
            try { const r = await S.api('lms/poin', { body: { classId: cls.id, studentIds, pts: +$('#pb-n', m).value, reason: $('#pb-r', m).value } }); closeModal(); toast(`Poin diberikan ke ${r.n} murid.`); load(); } catch (e) { toast(e.message, 'bad'); }
          };
        }
      }
    };
  }

  function viewOrtu() {
    setTitle('👨‍👩‍👧 Portal Orang Tua', 'Orang tua melihat nilai, kehadiran & tugas anaknya lewat tautan khusus — kirim lewat WhatsApp sekali klik');
    renderCtx(false);
    const s = st();
    if (!s.classes.length) return { html: needSetup() };
    if (!S.cls(otState.cls)) otState.cls = S.cls(s.ui.classId) ? s.ui.classId : s.classes[0].id;
    const cls = S.cls(otState.cls), kktp = +s.settings.kktp || 75;
    const asms = s.assessments.filter(a => a.classId === cls.id).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    if (otState.asm && !asms.some(a => a.id === otState.asm)) otState.asm = '';
    if (!otState.asm && asms.length) otState.asm = (asms.find(a => (s.scores[a.id] && Object.keys(s.scores[a.id]).length)) || asms[0]).id;
    const avgOf = m => { const vals = asms.map(a => C.toNum((s.scores[a.id] || {})[m.id])).filter(C.isNum); return vals.length ? C.round(C.mean(vals), 1) : null; };
    const pres = (() => { const o = {}; s.presensi.filter(p => p.classId === cls.id).forEach(p => Object.entries(p.marks || {}).forEach(([sid, k]) => { o[sid] = o[sid] || { H: 0, S: 0, I: 0, A: 0 }; if (o[sid][k] !== undefined) o[sid][k]++; })); return o; })();
    const presTxt = m => { const p = pres[m.id]; if (!p) return ''; const n = p.H + p.S + p.I + p.A; return n ? `${Math.round(p.H / n * 100)}% (S ${p.S}, I ${p.I}, A ${p.A})` : ''; };
    const guru = (S.user || {}).name || s.settings.teacherName || 'Guru';
    const mapel = s.subjects.map(x => x.name).join(', ');
    const a0 = S.asm(otState.asm);
    const msgFor = m => {
      const link = otState.links[m.id] ? portalUrl(otState.links[m.id].token) : '';
      const head = `Yth. Bapak/Ibu orang tua/wali *${m.name}* (kelas ${cls.name}),\n\n`;
      const tail = `${link ? `\n\n📲 Lihat perkembangan lengkap (nilai, kehadiran, tugas):\n${link}` : ''}\n\nTerima kasih atas perhatian dan dukungannya 🙏\n— ${guru}${mapel ? ', guru ' + mapel : ''}`;
      if (otState.tpl === 'bebas') return otState.free.replace(/\{nama\}/g, m.name).replace(/\{kelas\}/g, cls.name) + (link ? `\n\n📲 Perkembangan anak: ${link}` : '');
      if ((otState.tpl === 'ujian' || otState.tpl === 'kktp') && a0) {
        const v = C.toNum((s.scores[a0.id] || {})[m.id]);
        const st2 = v === null ? 'belum mengikuti / belum dinilai' : `*${fmt(v, v % 1 ? 1 : 0)}* — ${v >= kktp ? '✅ tuntas' : `⚠️ belum mencapai KKTP ${kktp}`}`;
        return head + `Kami sampaikan hasil *${a0.title}* (${T[a0.type].name}${a0.date ? ', ' + tglPanjang(a0.date) : ''}):\nNilai ananda: ${st2}.` + (v !== null && v < kktp ? `\n\nMohon ananda dibimbing belajar kembali di rumah. Akan ada kesempatan remedial/perbaikan.` : v !== null && v >= 90 ? `\n\nPrestasi yang sangat baik, terus semangat! 🌟` : '') + tail;
      }
      const av = avgOf(m), p = presTxt(m);
      return head + `Berikut ringkasan perkembangan belajar ananda${mapel ? ' pada mapel ' + mapel : ''} semester ini:\n• Rata-rata nilai: ${av === null ? 'belum ada nilai' : `*${fmt(av, 1)}* (KKTP ${kktp})`}${p ? `\n• Kehadiran: ${p}` : ''}` + tail;
    };
    const targets = () => cls.students.filter(m => waNum(m.waOrtu) && (otState.tpl !== 'kktp' || (a0 && C.isNum(C.toNum((s.scores[a0.id] || {})[m.id])) && C.toNum((s.scores[a0.id] || {})[m.id]) < kktp)));
    const lk = id => otState.linksCls === cls.id ? otState.links[id] : null;
    const html = `
      <div class="card ot-intro no-print"><div class="ot-steps">
        <div><span>1</span><b>Isi nomor WA orang tua</b><small>ketik langsung di tabel, atau tempel sekaligus</small></div>
        <div><span>2</span><b>Pilih isi pesan</b><small>rekap, hasil ujian, atau di bawah KKTP</small></div>
        <div><span>3</span><b>Kirim lewat WhatsApp</b><small>satu per satu atau berurutan untuk semua</small></div></div></div>
      <div class="card pr-bar no-print">
        <label class="field"><span>Kelas</span><select id="ot-cls">${s.classes.map(c => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${esc(c.name)} (${c.students.length})</option>`).join('')}</select></label>
        <label class="field"><span>Isi pesan</span><select id="ot-tpl">${[['rekap', '📊 Rekap nilai & kehadiran'], ['ujian', '📝 Hasil satu penilaian'], ['kktp', '⚠️ Hanya yang di bawah KKTP'], ['bebas', '✍️ Pesan bebas / pengumuman']].map(([v, t]) => `<option value="${v}" ${otState.tpl === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        ${otState.tpl === 'ujian' || otState.tpl === 'kktp' ? `<label class="field" style="min-width:240px"><span>Penilaian</span><select id="ot-asm">${asms.map(a => `<option value="${a.id}" ${a.id === otState.asm ? 'selected' : ''}>${esc(a.title)}${a.date ? ' · ' + esc(a.date) : ''}</option>`).join('') || '<option value="">Belum ada penilaian</option>'}</select></label>` : ''}
        <div class="btns" style="margin-left:auto"><button class="btn soft" data-act="ot-paste">📋 Tempel nomor WA</button><button class="btn ok" data-act="ot-bulk">📤 Kirim berurutan (${targets().length})</button></div>
      </div>
      ${otState.tpl === 'bebas' ? `<div class="card no-print"><label class="field"><span>Pesan (pakai <code>{nama}</code> dan <code>{kelas}</code>; tautan portal ditambahkan otomatis)</span><textarea id="ot-free" rows="5">${esc(otState.free)}</textarea></label></div>` : ''}
      <div class="card"><div class="card-head"><h3>🏫 ${esc(cls.name)} · ${cls.students.length} murid</h3><span class="small muted" id="ot-st">Menyiapkan tautan…</span></div>
        <div class="table-wrap"><table class="ot-table"><thead><tr><th>No</th><th>Nama murid</th><th>No. WA orang tua</th><th class="num">Rata-rata</th><th>Kehadiran</th><th>Dibuka ortu</th><th></th></tr></thead><tbody>
        ${cls.students.map((m, i) => { const av = avgOf(m), L = lk(m.id); return `<tr data-sid="${m.id}"><td>${i + 1}</td><td><b>${esc(m.name)}</b></td>
          <td><input class="ot-wa ${m.waOrtu && !waNum(m.waOrtu) ? 'bad' : ''}" data-wa="${m.id}" inputmode="tel" placeholder="08xx…" value="${esc(m.waOrtu || '')}"></td>
          <td class="num">${av === null ? '<span class="muted">–</span>' : `<span class="pill ${av >= kktp ? 'ok' : 'warn'}">${fmt(av, 1)}</span>`}</td><td class="small">${esc(presTxt(m)) || '<span class="muted">–</span>'}</td>
          <td class="small" data-seen="${m.id}">${L ? (L.views ? `👁 ${L.views}× · ${sinceText(L.lastView)}` : '<span class="muted">belum</span>') : '…'}</td>
          <td class="btns" style="flex-wrap:nowrap"><button class="btn ok sm" data-act="ot-wa" data-id="${m.id}" title="Kirim lewat WhatsApp">💬 WA</button><button class="btn ghost sm" data-act="ot-copy" data-id="${m.id}" title="Salin tautan portal">🔗</button><button class="btn ghost sm" data-act="ot-open" data-id="${m.id}" title="Lihat seperti orang tua">👁</button><button class="btn ghost sm" data-act="ot-renew" data-id="${m.id}" title="Ganti tautan (tautan lama tidak berlaku)">↻</button></td></tr>`; }).join('')}
        </tbody></table></div>
        <p class="small muted" style="margin-bottom:0">🔐 Setiap murid punya tautan rahasia sendiri — orang tua tidak perlu login dan hanya bisa melihat data anaknya (tidak bisa mengubah). Tekan ↻ bila tautan tersebar ke orang lain.</p></div>`;
    const out = {
      html,
      async mount(v) {
        $('#ot-cls', v).onchange = e => { otState.cls = e.target.value; otState.asm = ''; route(); };
        $('#ot-tpl', v).onchange = e => { otState.tpl = e.target.value; route(); };
        const sa = $('#ot-asm', v); if (sa) sa.onchange = e => { otState.asm = e.target.value; route(); };
        const fr = $('#ot-free', v); if (fr) fr.oninput = e => { otState.free = e.target.value; };
        $$('[data-wa]', v).forEach(inp => inp.onchange = () => { const m = cls.students.find(x => x.id === inp.dataset.wa); if (!m) return; m.waOrtu = inp.value.trim(); inp.classList.toggle('bad', !!m.waOrtu && !waNum(m.waOrtu)); S.save(); const b = $('[data-act="ot-bulk"]'); if (b) b.textContent = `📤 Kirim berurutan (${targets().length})`; });
        try { const r = await S.api('parent-links', { body: { classId: cls.id } }); otState.links = r.links || {}; otState.linksCls = cls.id; const stl = $('#ot-st'); if (stl) stl.textContent = '✅ Tautan portal siap untuk ' + Object.keys(otState.links).length + ' murid';
          $$('[data-seen]', v).forEach(td => { const L = otState.links[td.dataset.seen]; td.innerHTML = L && L.views ? `👁 ${L.views}× · ${sinceText(L.lastView)}` : '<span class="muted">belum</span>'; });
        } catch (e) { const stl = $('#ot-st'); if (stl) stl.textContent = '⚠ ' + e.message; }
      },
      actions: {
        'ot-wa': el => { const m = cls.students.find(x => x.id === el.dataset.id); const n = waNum(m.waOrtu); if (!n) { toast('Isi dulu nomor WA orang tua ' + m.name + '.', 'bad'); const i = $(`[data-wa="${m.id}"]`); if (i) i.focus(); return; } window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(msgFor(m)), '_blank'); },
        'ot-copy': el => { const L = otState.links[el.dataset.id]; if (!L) return toast('Tautan belum siap.', 'bad'); navigator.clipboard && navigator.clipboard.writeText(portalUrl(L.token)); toast('Tautan portal disalin.'); },
        'ot-open': el => { const L = otState.links[el.dataset.id]; if (!L) return toast('Tautan belum siap.', 'bad'); window.open(portalUrl(L.token), '_blank'); },
        'ot-renew': async el => { if (!await confirmBox('Ganti tautan portal murid ini? Tautan lama langsung tidak berlaku — kirim ulang tautan baru ke orang tua.', '↻ Ganti tautan')) return; try { const r = await S.api('parent-links', { body: { classId: cls.id, renew: el.dataset.id } }); otState.links = r.links; toast('Tautan baru dibuat.'); route(); } catch (e) { toast(e.message, 'bad'); } },
        'ot-paste': () => {
          const m = modal(`<h2>📋 Tempel nomor WA orang tua</h2><p class="small muted" style="margin-top:0">Salin dari Excel/Dapodik. Satu baris satu murid: <b>Nama ⇥ Nomor</b> (dicocokkan dengan nama), atau <b>nomor saja</b> sesuai urutan murid di kelas.</p>
            <textarea id="op-t" rows="10" placeholder="Andi Pratama	081234567890&#10;Budi Santoso	0852xxxxxxx"></textarea><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="op-ok">Simpan</button></div>`, { wide: true });
          $('#op-ok', m).onclick = () => {
            const lines = $('#op-t', m).value.split(/\r?\n/).map(x => x.trim()).filter(Boolean); let n = 0;
            const norm = x => x.toLowerCase().replace(/[^a-z]/g, '');
            lines.forEach((ln, i) => { const num = (ln.match(/(\+?\d[\d\s-]{8,})/) || [])[1]; if (!num) return; const name = ln.replace(num, '').replace(/[\t;,|]+/g, ' ').trim();
              const st3 = name && /[a-z]/i.test(name) ? cls.students.find(x => norm(x.name) === norm(name)) || cls.students.find(x => norm(x.name).includes(norm(name)) || norm(name).includes(norm(x.name))) : cls.students[i];
              if (st3) { st3.waOrtu = num.replace(/[\s-]/g, ''); n++; } });
            S.save(); closeModal(); toast(n + ' nomor WA tersimpan.'); route();
          };
        },
        'ot-bulk': () => {
          const list = targets(); if (!list.length) return toast(otState.tpl === 'kktp' ? 'Tidak ada murid di bawah KKTP yang punya nomor WA.' : 'Belum ada nomor WA orang tua. Isi dulu di tabel.', 'bad');
          let i = 0;
          const m = modal(`<h2>📤 Kirim berurutan</h2><p class="small muted" style="margin-top:0">WhatsApp hanya mengizinkan satu pesan per klik. Tekan tombol hijau, kirim di WhatsApp, lalu kembali ke sini untuk murid berikutnya.</p>
            <div class="ot-seq"><div class="ot-seq-h"><b id="sq-n"></b><span class="pill" id="sq-c"></span></div><pre id="sq-msg"></pre></div>
            <div class="bar" style="margin:10px 0"><i id="sq-bar" style="width:0"></i></div>
            <div class="foot"><button class="btn ghost" data-close>Selesai</button><button class="btn ghost" id="sq-skip">Lewati</button><button class="btn ok lg" id="sq-go">💬 Kirim ke WhatsApp</button></div>`, { wide: true, sticky: true });
          const show = () => { if (i >= list.length) { closeModal(); toast('Semua pesan sudah dibuka di WhatsApp (' + list.length + ').'); return; } const st3 = list[i]; $('#sq-n', m).textContent = st3.name; $('#sq-c', m).textContent = (i + 1) + ' / ' + list.length; $('#sq-msg', m).textContent = msgFor(st3); $('#sq-bar', m).style.width = (i / list.length * 100) + '%'; };
          $('#sq-go', m).onclick = () => { const st3 = list[i]; window.open('https://wa.me/' + waNum(st3.waOrtu) + '?text=' + encodeURIComponent(msgFor(st3)), '_blank'); i++; show(); };
          $('#sq-skip', m).onclick = () => { i++; show(); };
          show();
        }
      }
    };
    return out;
  }

  function viewJurnal() {
    setTitle('📓 Jurnal Mengajar', 'Catatan setiap pertemuan: materi, kegiatan, dan murid yang tidak hadir (otomatis dari presensi). Bisa dicetak per bulan untuk supervisi.');
    renderCtx(false);
    const s = st(), me = (S.user || {}).id, admin = isAdminUser();
    const list = s.jurnal.filter(j => j.date && j.date.slice(0, 7) === jrState.month && (!jrState.cls || j.classId === jrState.cls) && (!jrState.mine || S.mode !== 'server' || !j.ownerId || +j.ownerId === +me)).sort((a, b) => (a.date + (a.jam || '')).localeCompare(b.date + (b.jam || '')));
    const bulan = new Date(jrState.month + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const absentTxt = j => (j.absen || []).map(x => `${x.name} (${x.k})`).join(', ');
    const html = `<div class="card pr-bar no-print"><label class="field"><span>Bulan</span><input type="month" id="jr-month" value="${jrState.month}"></label>
        <label class="field"><span>Kelas</span><select id="jr-cls"><option value="">Semua kelas</option>${s.classes.map(c => `<option value="${c.id}" ${c.id === jrState.cls ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        ${S.mode === 'server' && admin ? `<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="jr-mine" ${jrState.mine ? 'checked' : ''}> Milik saya saja</label>` : ''}
        <div class="btns" style="margin-left:auto"><button class="btn ok" data-act="jr-new">＋ Tulis Jurnal</button><button class="btn soft" data-act="jr-print" ${list.length ? '' : 'disabled'}>🖨 Cetak</button><button class="btn ghost" data-act="jr-xls" ${list.length ? '' : 'disabled'}>⬇ Excel</button></div></div>
      <div class="card"><div class="card-head"><h3>Jurnal ${bulan}</h3><span class="pill">${list.length} pertemuan</span></div>
      ${list.length ? `<div class="table-wrap"><table id="jr-table"><thead><tr><th>No</th><th>Hari/Tanggal</th><th>Kelas</th><th>Mapel</th><th>Jam ke</th><th>Materi / TP</th><th>Kegiatan</th><th>Tidak hadir</th><th>Catatan</th>${admin && !jrState.mine ? '<th>Guru</th>' : ''}<th class="no-print"></th></tr></thead><tbody>
        ${list.map((j, i) => `<tr><td>${i + 1}</td><td class="small">${esc(tglPanjang(j.date))}</td><td>${esc((S.cls(j.classId) || {}).name || '–')}</td><td>${esc((S.subj(j.subjectId) || {}).name || '–')}</td><td>${esc(j.jam || '')}</td><td>${esc(j.materi || '')}</td><td class="small">${esc(j.kegiatan || '')}</td><td class="small">${esc(absentTxt(j) || 'Nihil')}</td><td class="small">${esc(j.catatan || '')}</td>${admin && !jrState.mine ? `<td class="small">${esc(j.ownerName || '')}</td>` : ''}
          <td class="no-print btns" style="flex-wrap:nowrap">${!j.ownerId || +j.ownerId === +me || admin ? `<button class="btn ghost sm" data-act="jr-edit" data-id="${j.id}">✏️</button><button class="btn ghost sm" data-act="jr-del" data-id="${j.id}">🗑</button>` : ''}</td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty">Belum ada jurnal di bulan ini. Klik <b>＋ Tulis Jurnal</b>.</div>'}</div>`;
    const form = j0 => {
      const isNew = !j0; const j = j0 ? JSON.parse(JSON.stringify(j0)) : { id: S.uid('jr'), date: ymd(new Date()), classId: jrState.cls || s.ui.classId || (s.classes[0] || {}).id, subjectId: s.ui.subjectId || (s.subjects[0] || {}).id, jam: '', materi: '', kegiatan: '', catatan: '' };
      const m = modal(`<h2>📓 ${isNew ? 'Tulis' : 'Ubah'} Jurnal Mengajar</h2>
        <div class="row"><label class="field"><span>Tanggal</span><input type="date" id="jf-date" value="${j.date}"></label><label class="field"><span>Jam ke-</span><input id="jf-jam" value="${esc(j.jam)}" placeholder="mis. 1–2"></label></div>
        <div class="row"><label class="field"><span>Kelas</span><select id="jf-cls">${s.classes.map(c => `<option value="${c.id}" ${c.id === j.classId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
          <label class="field"><span>Mata pelajaran</span><select id="jf-sub">${s.subjects.map(c => `<option value="${c.id}" ${c.id === j.subjectId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>
        <label class="field"><span>Materi / Tujuan Pembelajaran</span><input id="jf-mat" list="jf-tps" value="${esc(j.materi)}" placeholder="mis. TP 1 — Ciri-ciri makhluk hidup"><datalist id="jf-tps"></datalist></label>
        <label class="field"><span>Kegiatan / metode</span><textarea id="jf-keg" rows="3" placeholder="mis. Diskusi kelompok, presentasi, kuis">${esc(j.kegiatan)}</textarea></label>
        <label class="field"><span>Catatan / kejadian khusus</span><textarea id="jf-cat" rows="2">${esc(j.catatan)}</textarea></label>
        <div class="note small" id="jf-abs"></div>
        <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="jf-ok">💾 Simpan</button></div>`, { wide: true, noFocus: true });
      const absOf = () => { const cid = $('#jf-cls', m).value, d = prDoc(cid, $('#jf-date', m).value), c = S.cls(cid); if (!d || !c) return null; return c.students.filter(x => d.marks[x.id] && d.marks[x.id] !== 'H').map(x => ({ id: x.id, name: x.name, k: d.marks[x.id] })); };
      const tps = () => { const sj = S.subj($('#jf-sub', m).value); $('#jf-tps', m).innerHTML = ((sj && sj.tps) || []).map(t => `<option value="${esc(t.code + ' — ' + t.desc)}">`).join(''); };
      const showAbs = () => { const a = absOf(); $('#jf-abs', m).innerHTML = a === null ? '🗓️ Presensi kelas ini pada tanggal tersebut belum diisi — <a href="#/presensi">isi presensi</a> agar murid tidak hadir tercatat otomatis.' : a.length ? '🗓️ Tidak hadir (dari presensi): <b>' + esc(a.map(x => x.name + ' (' + x.k + ')').join(', ')) + '</b>' : '🗓️ Semua murid hadir.'; };
      ['#jf-cls', '#jf-date'].forEach(q => $(q, m).addEventListener('change', showAbs)); $('#jf-sub', m).addEventListener('change', tps); showAbs(); tps();
      $('#jf-ok', m).onclick = () => {
        j.date = $('#jf-date', m).value; j.jam = $('#jf-jam', m).value.trim(); j.classId = $('#jf-cls', m).value; j.subjectId = $('#jf-sub', m).value;
        j.materi = $('#jf-mat', m).value.trim(); j.kegiatan = $('#jf-keg', m).value.trim(); j.catatan = $('#jf-cat', m).value.trim(); j.absen = absOf() || j.absen || [];
        if (!j.date || !j.materi) return toast('Isi tanggal dan materi.', 'bad');
        if (S.mode === 'server' && S.user && !j.ownerId) { j.ownerId = S.user.id; j.ownerName = S.user.name; }
        const s2 = st(), k = s2.jurnal.findIndex(x => x.id === j.id); if (k >= 0) s2.jurnal[k] = j; else s2.jurnal.push(j);
        S.save(); closeModal(); jrState.month = j.date.slice(0, 7); route(); toast('Jurnal tersimpan.');
      };
    };
    return {
      html,
      mount(v) {
        const mo = $('#jr-month', v); if (mo) mo.onchange = () => { jrState.month = mo.value; route(); };
        const c = $('#jr-cls', v); if (c) c.onchange = () => { jrState.cls = c.value; route(); };
        const mi = $('#jr-mine', v); if (mi) mi.onchange = () => { jrState.mine = mi.checked; route(); };
      },
      actions: {
        'jr-new': () => form(null),
        'jr-edit': el => form(st().jurnal.find(x => x.id === el.dataset.id)),
        'jr-del': async el => { if (!await confirmBox('Hapus jurnal ini?', 'Hapus')) return; const s2 = st(); s2.jurnal = s2.jurnal.filter(x => x.id !== el.dataset.id); S.save(); route(); },
        'jr-xls': () => exportTable($('#jr-table'), 'Jurnal_' + jrState.month),
        'jr-print': () => { const t = $('#jr-table').cloneNode(true); t.querySelectorAll('.no-print').forEach(x => x.remove()); const K = Object.assign(kartuDefaults(s), s.settings.kartu || {});
          printSheet(`<div class="ab-page jr-page">${kopHTML('JURNAL MENGAJAR GURU', 'Bulan ' + esc(bulan) + ' · ' + esc(s.settings.tahunAjaran || '') + ' ' + esc(s.settings.semester || ''))}<p style="margin:3mm 0">Nama guru: <b>${esc((S.user || {}).name || s.settings.teacherName || '')}</b></p>${t.outerHTML}
            <div class="ab-ttd" style="display:flex;justify-content:space-between;margin-top:8mm"><div>Mengetahui,<br>Kepala Sekolah<br><br><br><br><b>${esc(K.kepala || '........................')}</b><br>${K.nip ? 'NIP ' + esc(K.nip) : ''}</div><div>${esc(K.kota || '')}${K.kota ? ', ' : ''}${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br>Guru Mata Pelajaran<br><br><br><br><b>${esc((S.user || {}).name || s.settings.teacherName || '........................')}</b></div></div></div>`); }
      }
    };
  }

  /* ---- Cetak rapor lengkap ---- */
  let rpState = { tab: 'data' };
  function viewRapor() {
    setTitle('📘 Cetak Rapor', 'Rapor lengkap per murid: nilai & capaian kompetensi semua mapel, ekstrakurikuler, ketidakhadiran (otomatis dari presensi), dan catatan wali kelas.');
    renderCtx(false);
    const s = st();
    if (!s.classes.length) return { html: '<div class="card empty">Buat kelas & murid dulu.</div>' };
    const cls = S.cls(rpState.cls) || S.cls(s.ui.classId) || s.classes[0]; rpState.cls = cls.id;
    const per = S.periode(), xid = 'rx_' + cls.id + '_' + per.replace(/[^0-9a-z]/gi, '');
    let X = s.raporx.find(x => x.id === xid);
    const ensureX = () => { if (!X) { X = { id: xid, classId: cls.id, periode: per, wali: '', waliNip: '', tanggal: ymd(new Date()), students: {} }; st().raporx.push(X); } return X; };
    const xs = sid => (X && X.students[sid]) || {};
    const [from, to] = semRange(s.settings);
    const K = Object.assign(kartuDefaults(s), s.settings.kartu || {});
    const subs = s.subjects;
    const rep = (m) => subs.map(sj => { const r = C.studentReport(S.ctx(cls.id, sj.id), m.id, m.name); return { sj, na: r.nilaiAkhir, desc: r.deskripsi, pred: r.predikat }; });
    const att = m => { const a = attendanceOf(cls.id, m.id, from, to), o = xs(m.id); return { S: o.sakit !== undefined && o.sakit !== '' ? +o.sakit : a.S, I: o.izin !== undefined && o.izin !== '' ? +o.izin : a.I, A: o.alpa !== undefined && o.alpa !== '' ? +o.alpa : a.A, auto: a }; };
    const autoNote = m => { const r = rep(m).filter(x => C.isNum(x.na)); if (!r.length) return ''; const best = r.slice().sort((a, b) => b.na - a.na)[0], low = r.filter(x => x.na < s.settings.kktp); const nm = m.name.split(' ')[0];
      return `${nm} menunjukkan capaian yang ${C.mean(r.map(x => x.na)) >= s.settings.kktp ? 'baik' : 'perlu ditingkatkan'}, terutama pada ${best.sj.name}.${low.length ? ' Perlu bimbingan lebih lanjut pada ' + low.map(x => x.sj.name).join(', ') + '.' : ' Pertahankan semangat belajarmu!'}`; };
    const head = `<div class="card pr-bar no-print"><label class="field"><span>Kelas</span><select id="rp-cls2">${s.classes.map(c => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Wali kelas</span><input id="rx-wali" value="${esc(X ? X.wali : '')}" placeholder="Nama wali kelas"></label><label class="field"><span>NIP wali kelas</span><input id="rx-nip" value="${esc(X ? X.waliNip : '')}"></label>
      <label class="field"><span>Tanggal rapor</span><input type="date" id="rx-tgl" value="${X ? X.tanggal : ymd(new Date())}"></label>
      <div class="tabs" style="margin:0 0 0 auto"><button class="${rpState.tab === 'data' ? 'on' : ''}" data-act="rx-tab" data-t="data">✏️ Lengkapi Data</button><button class="${rpState.tab === 'cetak' ? 'on' : ''}" data-act="rx-tab" data-t="cetak">🖨 Pratinjau & Cetak</button></div></div>
      <p class="small muted no-print">Periode ${esc(per)} · kehadiran dihitung dari presensi ${tgl(from)} – ${tgl(to)}. Kepala sekolah, NIP, kota & logo diambil dari pengaturan <a href="#/kartu">Kartu Ujian</a>${K.kepala ? '' : ' <b style="color:var(--warn)">(nama kepala sekolah belum diisi)</b>'}.</p>`;
    let body;
    if (rpState.tab === 'data') {
      body = `<div class="card"><div class="card-head"><h3>Data pelengkap rapor — ${esc(cls.name)}</h3><div class="btns">${S.mode === 'server' ? '<a class="btn ghost sm" href="#/ai" data-act="rx-ai">✨ Deskripsi capaian dengan AI</a>' : ''}<button class="btn soft sm" data-act="rx-auto">✨ Isi catatan wali kelas otomatis</button></div></div>
        <div class="table-wrap"><table class="rx-table"><thead><tr><th>No</th><th>Nama</th><th class="num">Sakit</th><th class="num">Izin</th><th class="num">Alpa</th><th>Ekstrakurikuler <small class="muted">(nama: predikat; …)</small></th><th>Catatan wali kelas</th></tr></thead><tbody>
        ${cls.students.map((m, i) => { const o = xs(m.id), a = attendanceOf(cls.id, m.id, from, to); return `<tr><td>${i + 1}</td><td><b>${esc(m.name)}</b><div class="small muted">${esc(m.nis || '')}</div></td>
          ${['sakit', 'izin', 'alpa'].map((k, j) => `<td class="num"><input class="rx-n" type="number" min="0" data-rx="${m.id}" data-k="${k}" value="${o[k] !== undefined ? esc(o[k]) : ''}" placeholder="${a[['S', 'I', 'A'][j]]}" title="Kosongkan untuk memakai data presensi (${a[['S', 'I', 'A'][j]]})"></td>`).join('')}
          <td><input data-rx="${m.id}" data-k="ekskul" value="${esc(o.ekskul || '')}" placeholder="mis. Pramuka: Baik; Futsal: Sangat Baik"></td>
          <td><textarea rows="2" data-rx="${m.id}" data-k="catatan" placeholder="Catatan untuk murid & orang tua">${esc(o.catatan || '')}</textarea></td></tr>`; }).join('')}
        </tbody></table></div><p class="small muted">Angka abu-abu di kolom kehadiran = hasil otomatis dari presensi harian. Isi angka hanya bila ingin menggantinya.</p></div>`;
    } else {
      const page = m => { const r = rep(m), a = att(m), o = xs(m.id), ek = String(o.ekskul || '').split(/;|\n/).map(x => x.trim()).filter(Boolean).map(x => { const [n, p] = x.split(':'); return { n: (n || '').trim(), p: (p || '').trim() }; });
        return `<div class="ab-page rx-page">${kopHTML('LAPORAN HASIL BELAJAR (RAPOR)', '')}
          <table class="rx-id"><tr><td>Nama Murid</td><td>: <b>${esc(m.name)}</b></td><td>Kelas</td><td>: ${esc(cls.name)}</td></tr>
            <tr><td>NIS / NISN</td><td>: ${esc(m.nis || '-')} / ${esc(m.nisn || '-')}</td><td>Fase</td><td>: ${esc(cls.fase || '-')}</td></tr>
            <tr><td>Sekolah</td><td>: ${esc(s.settings.schoolName || '')}</td><td>Semester</td><td>: ${s.settings.semester === 'genap' ? '2 (Genap)' : '1 (Ganjil)'}</td></tr>
            <tr><td></td><td></td><td>Tahun Ajaran</td><td>: ${esc(s.settings.tahunAjaran || '')}</td></tr></table>
          <table class="rx-grid"><thead><tr><th style="width:7mm">No</th><th style="width:42mm">Mata Pelajaran</th><th style="width:16mm">Nilai Akhir</th><th>Capaian Kompetensi</th></tr></thead><tbody>
            ${r.map((x, i) => `<tr><td class="c">${i + 1}</td><td>${esc(x.sj.name)}</td><td class="c"><b>${C.isNum(x.na) ? x.na : '-'}</b></td><td class="d">${esc(x.desc || '-')}</td></tr>`).join('')}</tbody></table>
          <table class="rx-grid"><thead><tr><th style="width:7mm">No</th><th style="width:60mm">Ekstrakurikuler</th><th>Keterangan</th></tr></thead><tbody>
            ${(ek.length ? ek : [{ n: '-', p: '' }]).map((x, i) => `<tr><td class="c">${i + 1}</td><td>${esc(x.n)}</td><td>${esc(x.p)}</td></tr>`).join('')}</tbody></table>
          <div style="display:flex;gap:5mm;align-items:flex-start">
            <table class="rx-grid" style="width:70mm"><thead><tr><th colspan="2">Ketidakhadiran</th></tr></thead><tbody><tr><td>Sakit</td><td class="c">${a.S} hari</td></tr><tr><td>Izin</td><td class="c">${a.I} hari</td></tr><tr><td>Tanpa keterangan</td><td class="c">${a.A} hari</td></tr></tbody></table>
            <table class="rx-grid" style="flex:1"><thead><tr><th>Catatan Wali Kelas</th></tr></thead><tbody><tr><td style="height:22mm;vertical-align:top">${esc(o.catatan || '')}</td></tr></tbody></table></div>
          <table class="rx-grid"><thead><tr><th>Tanggapan Orang Tua/Wali Murid</th></tr></thead><tbody><tr><td style="height:14mm"></td></tr></tbody></table>
          <div class="rx-ttd"><div>Orang Tua/Wali Murid<br><br><br><br>.............................</div><div>${esc(K.kota || '')}${K.kota ? ', ' : ''}${X && X.tanggal ? new Date(X.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}<br>Wali Kelas<br><br><br><b>${esc((X && X.wali) || '.............................')}</b><br>${X && X.waliNip ? 'NIP ' + esc(X.waliNip) : ''}</div></div>
          <div class="rx-ttd" style="justify-content:center;margin-top:3mm"><div style="text-align:center">Mengetahui,<br>Kepala Sekolah<br><br><br><b>${esc(K.kepala || '.............................')}</b><br>${K.nip ? 'NIP ' + esc(K.nip) : ''}</div></div></div>`; };
      const missing = subs.filter(sj => cls.students.some(m => !C.isNum(C.studentReport(S.ctx(cls.id, sj.id), m.id, m.name).nilaiAkhir)));
      body = `${missing.length ? `<div class="note warn no-print" style="margin-bottom:12px">⚠ Nilai akhir belum lengkap untuk <b>${esc(missing.map(x => x.name).join(', '))}</b> (biasanya nilai Sumatif Akhir Semester/Tahun belum diisi). Lengkapi di menu <a href="#/rekap">Rekap Nilai Rapor</a> sebelum mencetak.</div>` : ''}<div class="btns no-print" style="margin-bottom:12px"><button class="btn ok" data-act="rx-print">🖨 Cetak semua (${cls.students.length} murid)</button><span class="small muted">Atau cetak satu murid: tombol 🖨 di atas halamannya.</span></div>
        <div class="rx-pages">${cls.students.map(m => `<div class="rx-wrap"><button class="btn ghost sm no-print" data-act="rx-print1" data-sid="${m.id}">🖨 ${esc(m.name)}</button>${page(m)}</div>`).join('')}</div>`;
      window.__rxPage = page;
    }
    return {
      html: head + body,
      mount(v) {
        clearTimeout(window.__erT); window.__erT = setTimeout(() => pushRaporSnaps(cls.id).catch(() => {}), 1500);
        const c = $('#rp-cls2', v); if (c) c.onchange = () => { rpState.cls = c.value; route(); };
        [['#rx-wali', 'wali'], ['#rx-nip', 'waliNip'], ['#rx-tgl', 'tanggal']].forEach(([q, k]) => { const el = $(q, v); if (el) el.addEventListener('change', () => { ensureX()[k] = el.value.trim(); S.save(); }); });
        $$('[data-rx]', v).forEach(el => el.addEventListener('change', () => { const x = ensureX(); const o = x.students[el.dataset.rx] = x.students[el.dataset.rx] || {}; const val = el.value.trim(); if (val === '') delete o[el.dataset.k]; else o[el.dataset.k] = el.type === 'number' ? Math.max(0, +val) : val; S.save(); }));
      },
      actions: {
        'rx-tab': el => { rpState.tab = el.dataset.t; route(); },
        'rx-ai': () => { aiState.tab = 'rapor'; aiState.modul = null; aiState.rapor.cls = cls.id; location.hash = '#/ai'; },
        'rx-auto': async () => { if (!await confirmBox('Isi catatan wali kelas otomatis untuk murid yang catatannya masih kosong (berdasarkan nilai rapor)?', 'Isi otomatis')) return; const x = ensureX(); let n = 0; cls.students.forEach(m => { const o = x.students[m.id] = x.students[m.id] || {}; if (!o.catatan) { const t = autoNote(m); if (t) { o.catatan = t; n++; } } }); S.save(); keepScroll(); toast(n + ' catatan terisi. Silakan disesuaikan.'); },
        'rx-print': () => printSheet(cls.students.map(m => window.__rxPage(m)).join('')),
        'rx-print1': el => { const m = cls.students.find(x => x.id === el.dataset.sid); if (m) printSheet(window.__rxPage(m)); }
      }
    };
  }
  let repTab = 'peserta', repSort = 'score';
  /**
   * Remedial & pengayaan otomatis dari hasil ujian token:
   * - remedial: tugas Kelas Online khusus murid di bawah KKTP, berisi soal yang mereka jawab salah;
   *   nilai terbaiknya otomatis masuk ke kolom Remedial di daftar nilai (server: lms_apply_remedial)
   * - pengayaan: tugas/materi khusus murid yang tuntas
   */
  function remedialModal(R, aid) {
    const s = st(), a0 = S.asm(aid), kktp = R.kktp;
    const done = R.rows.filter(r => C.isNum(r.score));
    const low = done.filter(r => r.score < kktp), high = done.filter(r => r.score >= kktp);
    const okD = d => d && (d.status === 'benar' || (d.status === 'dikoreksi' && +d.got >= +d.pts));
    const graded = R.questions.filter(q => q.type !== 'slide' && q.type !== 'polling');
    const wrong = graded.filter(q => low.some(r => !okD(r.det[q.id])));
    const due = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const others = s.questionSets.filter(x => x.id !== a0.qsetId && x.questions && x.questions.length);
    const m = modal(`<h2>🔁 Remedial & Pengayaan</h2>
      <p class="small muted" style="margin-top:0">${esc(R.title)} · KKTP ${kktp}. Tugas dibagikan lewat <b>Kelas Online</b> — hanya murid sasaran yang melihatnya.</p>
      <div class="grid g2" style="gap:12px">
        <div class="card" style="margin:0"><h3 style="margin-top:0">🔁 Remedial <span class="pill bad">${low.length} murid</span></h3>
          <div class="small">${low.map(r => `<span class="pill">${esc(r.name)} · ${fmt(r.score, 1)}</span>`).join(' ') || '<span class="muted">Semua murid sudah tuntas 🎉</span>'}</div>
          ${low.length ? `<label class="field" style="margin-top:10px"><span>Soal remedial</span><select id="rm-mode"><option value="wrong">Soal yang dijawab salah oleh murid remedial (${wrong.length} soal)</option><option value="all">Semua soal (${graded.length} soal)</option></select></label>
          <div class="row"><label class="field"><span>Batas waktu</span><input type="date" id="rm-due" value="${due}"></label><label class="field"><span>Kesempatan</span><select id="rm-att"><option value="1">1 kali</option><option value="2" selected>2 kali</option><option value="3">3 kali</option><option value="0">Tak terbatas</option></select></label></div>
          <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="rm-shuf" checked> Acak urutan soal & pilihan</label>
          <p class="small muted">Nilai terbaik remedial otomatis masuk ke kolom <b>Remedial</b> (maks. ${s.settings.remedialCap !== false ? 'KKTP ' + kktp : '100'}).</p>` : ''}
        </div>
        <div class="card" style="margin:0"><h3 style="margin-top:0">🚀 Pengayaan <span class="pill ok">${high.length} murid</span></h3>
          <div class="small">${high.map(r => `<span class="pill">${esc(r.name)} · ${fmt(r.score, 1)}</span>`).join(' ') || '<span class="muted">Belum ada murid yang tuntas.</span>'}</div>
          ${high.length ? `<label class="small" style="display:flex;gap:6px;align-items:center;margin-top:10px"><input type="checkbox" id="pg-on"> Beri pengayaan</label>
          <label class="field"><span>Bentuk</span><select id="pg-kind"><option value="tugas">Tugas dari paket soal</option><option value="materi">Materi bacaan / tantangan</option></select></label>
          <label class="field" id="pg-qs-w"><span>Paket soal pengayaan</span><select id="pg-qs">${others.map(x => `<option value="${x.id}">${esc(x.title)} (${x.questions.length} soal)</option>`).join('') || '<option value="">— belum ada paket soal lain —</option>'}</select></label>
          <label class="field hidden" id="pg-body-w"><span>Isi materi pengayaan</span><textarea id="pg-body" rows="4" placeholder="mis. Tantangan: kerjakan soal HOTS berikut…"></textarea></label>` : ''}
        </div>
      </div>
      <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn ok" id="rm-ok" ${low.length || high.length ? '' : 'disabled'}>✔ Bagikan ke Kelas Online</button></div>`, { wide: true, noFocus: true });
    const pk = $('#pg-kind', m); if (pk) pk.onchange = () => { $('#pg-qs-w', m).classList.toggle('hidden', pk.value !== 'tugas'); $('#pg-body-w', m).classList.toggle('hidden', pk.value !== 'materi'); };
    $('#rm-ok', m).onclick = async () => {
      s.lmsItems = s.lmsItems || [];
      const clsOf = rows => [...new Set(rows.map(r => (s.classes.find(c => c.students.some(x => x.id === r.sid)) || {}).id).filter(Boolean))];
      let made = 0;
      if (low.length) {
        const qsList = ($('#rm-mode', m).value === 'all' ? graded : wrong).map(q => Object.assign(JSON.parse(JSON.stringify(q)), { id: S.uid('q') }));
        if (!qsList.length) return toast('Tidak ada soal untuk remedial.', 'bad');
        const qs = { id: S.uid('qs'), title: 'Remedial — ' + R.title, subjectId: a0.subjectId, created: Date.now(), instructions: 'Soal remedial: kerjakan dengan teliti. Nilai terbaikmu akan dicatat guru.', questions: qsList, ownerId: (S.user || {}).id, ownerName: (S.user || {}).name };
        s.questionSets.push(qs);
        const map = {}; low.forEach(r => { map[r.sid] = r.aid || aid; });
        s.lmsItems.push({ id: S.uid('lm'), kind: 'tugas', title: '🔁 Remedial: ' + R.title, subjectId: a0.subjectId, classIds: clsOf(low), studentIds: low.map(r => r.sid), remedialFor: map, qsetId: qs.id,
          attempts: +$('#rm-att', m).value, showScore: true, reveal: 'submit', shuffle: $('#rm-shuf', m).checked, published: true, due: $('#rm-due', m).value, created: Date.now(), ownerId: (S.user || {}).id });
        made++;
      }
      if (high.length && $('#pg-on', m) && $('#pg-on', m).checked) {
        const base = { id: S.uid('lm'), title: '🚀 Pengayaan: ' + R.title, subjectId: a0.subjectId, classIds: clsOf(high), studentIds: high.map(r => r.sid), published: true, created: Date.now() + 1, ownerId: (S.user || {}).id };
        if ($('#pg-kind', m).value === 'tugas') { const q = $('#pg-qs', m).value; if (!q) return toast('Pilih paket soal pengayaan.', 'bad'); s.lmsItems.push(Object.assign(base, { kind: 'tugas', qsetId: q, attempts: 0, showScore: true, reveal: 'submit' })); }
        else { const body = $('#pg-body', m).value.trim(); if (!body) return toast('Isi materi pengayaan dulu.', 'bad'); s.lmsItems.push(Object.assign(base, { kind: 'materi', body, images: [], links: [] })); }
        made++;
      }
      if (!made) return toast('Centang pengayaan atau pastikan ada murid remedial.', 'bad');
      S.save(); closeModal();
      toast(made + ' tugas dibagikan di Kelas Online. Hanya murid sasaran yang dapat melihatnya.');
    };
  }
  function viewReport(kind, id) {
    setTitle('📊 Laporan Hasil Ujian', 'Memuat…');
    renderCtx(false);
    const out = {
      html: `<div class="btns no-print" style="margin-bottom:12px"><a class="btn ghost sm" href="#/hasil">← Semua hasil</a><span id="rp-actions" class="btns" style="margin-left:auto"></span></div><div id="rp" class="muted">Memuat laporan…</div>`,
      async mount(v) {
        let R; try { R = await loadReport(kind, id); } catch (e) { $('#rp', v).innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
        out.R = R; drawReport(R);
      },
      actions: {
        'rp-tab': el => { repTab = el.dataset.t; drawReport(out.R); },
        'rp-sort': el => { repSort = el.dataset.s; drawReport(out.R); },
        'rp-xls': () => exportTable($('#rp-xls-table'), 'Hasil_' + out.R.title),
        'rp-print': () => window.print(),
        'rp-rev': el => { const r = out.R.rows.find(x => String(x.id) === el.dataset.id); if (r && r.review) r.review(); else if (r) answersModal(out.R, r); },
        'rp-save': () => saveGameScores(out.R.game),
        'ia-xls': () => exportTable($('#ia-table'), 'Analisis_Butir_' + out.R.title),
        'rp-remed': () => remedialModal(out.R, id)
      }
    };
    function drawReport(R) {
      const box = $('#rp'); if (!box) return;
      setTitle('📊 ' + esc(R.title), `${R.mode === 'token' ? '🔑 Asesmen/Token' : R.mode === 'exam' ? '📝 Kuis Mode Ujian' : '🎮 Kuis Permainan'} · ${R.when ? tgl(R.when) : ''}${R.classes.length ? ' · Kelas ' + esc(R.classes.join(', ')) : ''}`);
      const graded = R.questions.filter(q => q.type !== 'slide' && q.type !== 'polling');
      const done = R.rows.filter(r => C.isNum(r.score)), scores = done.map(r => r.score);
      const avg = C.mean(scores), tuntas = scores.filter(v => v >= R.kktp).length;
      const isOk = d => d && (d.status === 'benar' || d.status === 'dikoreksi' && +d.got >= +d.pts);
      const qstat = graded.map(q => {
        const ds = done.map(r => r.det[q.id]).filter(Boolean);
        const ok = ds.filter(isOk).length, part = ds.filter(d => d.status === 'sebagian' || (d.status === 'dikoreksi' && +d.got > 0 && +d.got < +d.pts)).length, emp = ds.filter(d => d.status === 'kosong').length, manual = ds.filter(d => d.status === 'perlu koreksi').length;
        const n = done.length, pct = n ? Math.round((ok + part * 0.5) / n * 100) : 0;
        const dist = {};
        if (['pg', 'pgk', 'bs', 'polling'].indexOf(q.type) >= 0) done.forEach(r => { const a = r.ans[q.id]; if (a === undefined || a === null || a === '') return; String(a).split(',').forEach(l => { const k = String(l).trim().toUpperCase(); if (k) dist[k] = (dist[k] || 0) + 1; }); });
        return { q, ok, part, emp, manual, n, pct, dist };
      });
      const hard = qstat.filter(x => x.n && x.pct < 40).length;
      $('#rp-actions').innerHTML = `${R.mode === 'game' || R.mode === 'exam' ? `<a class="btn ghost sm" href="${R.link}">${R.live ? '● Buka layar langsung' : '🖥 Layar kuis'}</a>` : `<a class="btn ghost sm" href="${R.link}">📋 Daftar nilai & token</a>`}${R.game && R.game.game.classId ? '<button class="btn ok sm" data-act="rp-save">💾 Simpan sebagai Nilai</button>' : ''}${R.mode === 'token' && S.mode === 'server' ? '<button class="btn ok sm" data-act="rp-remed">🔁 Remedial & Pengayaan</button>' : ''}<button class="btn soft sm" data-act="rp-xls">⬇ Excel</button><button class="btn ghost sm" data-act="rp-print">🖨 Cetak</button>`;
      const tile = (n, l, cls) => `<div class="card stat rep-tile ${cls || ''}"><div class="num">${n}</div><div class="lbl">${l}</div></div>`;
      const rows = R.rows.slice().sort((a, b) => repSort === 'name' ? a.name.localeCompare(b.name) : (C.isNum(b.score) ? b.score : -1) - (C.isNum(a.score) ? a.score : -1));
      const mmss = sec => C.isNum(sec) ? Math.floor(sec / 60) + 'm ' + String(sec % 60).padStart(2, '0') + 'd' : '–';
      const cell = (r, q) => { const d = r.det[q.id]; const st0 = !d ? 'kosong' : isOk(d) ? 'ok' : d.status === 'sebagian' ? 'part' : d.status === 'perlu koreksi' ? 'man' : d.status === 'kosong' ? 'kosong' : d.status === 'tidak dinilai' ? 'na' : 'bad'; return `<i class="hm ${st0}" title="No. ${R.questions.indexOf(q) + 1}: ${esc(d ? d.status : 'kosong')}"></i>`; };
      const pesertaHTML = `<div class="card"><div class="card-head"><h3>👥 Peserta (${R.rows.length})</h3><div class="tabs" style="margin:0"><button class="${repSort === 'score' ? 'on' : ''}" data-act="rp-sort" data-s="score">Urut nilai</button><button class="${repSort === 'name' ? 'on' : ''}" data-act="rp-sort" data-s="name">Urut nama</button></div></div>
        <div class="table-wrap"><table class="rep-table"><thead><tr><th class="num">#</th><th>Nama</th>${R.classes.length > 1 ? '<th>Kelas</th>' : ''}<th class="num">${R.scoreLabel}</th><th class="num">✔</th><th class="num">✖</th><th class="num">○</th><th>Peta jawaban (per soal)</th><th class="num">Waktu</th><th></th></tr></thead><tbody>
        ${rows.map((r, k) => { const vals = graded.map(q => r.det[q.id]); const nOk = vals.filter(isOk).length, nEmp = vals.filter(d => !d || d.status === 'kosong').length; return `<tr>
          <td class="num">${repSort === 'score' && C.isNum(r.score) ? (k < 3 ? ['🥇', '🥈', '🥉'][k] : k + 1) : k + 1}</td><td><b>${esc(r.name)}</b>${r.violations ? ` <span class="pill bad" title="pelanggaran">⚠${r.violations}</span>` : ''}</td>${R.classes.length > 1 ? `<td class="small">${esc(r.cls)}</td>` : ''}
          <td class="num"><span class="pill ${scoreClass2(r.score, R.kktp)}">${C.isNum(r.score) ? fmt(r.score, 1) + (R.mode === 'game' ? '%' : '') : r.finished ? '–' : 'mengerjakan'}</span></td>
          <td class="num">${nOk}</td><td class="num">${graded.length - nOk - nEmp}</td><td class="num">${nEmp}</td>
          <td><div class="hm-row">${graded.map(q => cell(r, q)).join('')}</div></td><td class="num small">${mmss(r.secs)}</td>
          <td><button class="btn ghost sm" data-act="rp-rev" data-id="${esc(r.id)}">${r.review ? '📝 Jawaban' : '👁 Jawaban'}</button></td></tr>`; }).join('') || `<tr><td colspan="10" class="empty">Belum ada yang mengumpulkan.</td></tr>`}
        </tbody></table></div><div class="hm-legend small muted"><span><i class="hm ok"></i>benar</span><span><i class="hm part"></i>sebagian</span><span><i class="hm bad"></i>salah</span><span><i class="hm man"></i>perlu koreksi</span><span><i class="hm kosong"></i>kosong</span></div></div>`;
      const LET = 'ABCDEFGH';
      const soalHTML = `<div class="rep-qs">${qstat.map((x, k) => {
        const q = x.q, no = R.questions.indexOf(q) + 1;
        const keyL = String(q.answer || '').toUpperCase().split(',');
        const optsList = q.type === 'bs' ? [['B', 'Benar'], ['S', 'Salah']] : (q.options || []).map(o => [o.label, o.text]);
        const maxD = Math.max(1, ...Object.values(x.dist));
        return `<div class="card rep-q"><div class="card-head"><span class="qn">${no}</span><span class="pill">${QT.TYPES[q.type] ? QT.TYPES[q.type].icon + ' ' + TYPE_LABEL[q.type] : q.type}</span>
            <span class="pill ${x.pct >= 80 ? 'ok' : x.pct >= 40 ? 'warn' : 'bad'}">${x.pct >= 80 ? '😀 Mudah' : x.pct >= 40 ? '🙂 Sedang' : '😓 Sulit'}</span><b class="rep-pct" style="margin-left:auto">${x.n ? x.pct + '%' : '–'}</b></div>
          <div class="q-text small" style="max-height:4.8em;overflow:hidden">${QT.rich(q.text, q)}</div>
          <div class="bar" style="margin:8px 0"><i style="width:${x.pct}%"></i></div>
          <div class="small muted">✔ ${x.ok} benar${x.part ? ' · ◐ ' + x.part + ' sebagian' : ''} · ✖ ${Math.max(0, x.n - x.ok - x.part - x.emp - x.manual)} salah · ○ ${x.emp} kosong${x.manual ? ' · ✍ ' + x.manual + ' perlu koreksi' : ''}</div>
          ${optsList.length ? `<div class="rep-dist">${optsList.map(([l, t]) => `<div class="rep-opt ${keyL.indexOf(l) >= 0 ? 'key' : ''}"><span class="lab">${l}</span><span class="rep-ot">${QT.rich(t)}</span><div class="rep-ob"><i style="width:${(x.dist[l] || 0) / maxD * 100}%"></i></div><b>${x.dist[l] || 0}</b></div>`).join('')}</div>` : ''}
        </div>`; }).join('') || '<div class="card empty">Tidak ada soal yang dinilai.</div>'}</div>`;
      const belumHTML = `<div class="card"><h3>⏳ Belum mengerjakan (${R.notDone.length})</h3>${R.notDone.length ? `<div class="btns">${R.notDone.map(m => `<span class="pill">${esc(m.name)}${R.classes.length > 1 ? ' · ' + esc(m.cls) : ''}</span>`).join('')}</div>` : '<p class="muted">Semua murid sudah mengerjakan. 🎉</p>'}</div>`;
      box.classList.remove('muted');
      box.innerHTML = `<div class="grid g4 rep-tiles">
          ${tile(done.length + (R.notDone.length ? '<small>/' + (done.length + R.notDone.length) + '</small>' : ''), 'mengumpulkan')}
          ${tile(C.isNum(avg) ? fmt(avg, 1) + (R.mode === 'game' ? '%' : '') : '–', R.mode === 'game' ? 'akurasi rata-rata' : 'rata-rata nilai', scoreClass2(avg, R.kktp))}
          ${tile(scores.length ? fmt(Math.max(...scores), 1) + ' / ' + fmt(Math.min(...scores), 1) : '–', 'tertinggi / terendah')}
          ${tile(scores.length ? Math.round(tuntas / scores.length * 100) + '%' : '–', `tuntas (≥ KKTP ${R.kktp})`)}
        </div>
        ${hard ? `<div class="note warn" style="margin:0 0 12px">😓 <b>${hard} soal</b> dijawab benar oleh kurang dari 40% murid — pertimbangkan pembahasan ulang atau periksa kunci jawabannya (tab Analisis Soal).</div>` : ''}
        <div class="tabs no-print"><button class="${repTab === 'peserta' ? 'on' : ''}" data-act="rp-tab" data-t="peserta">👥 Peserta</button><button class="${repTab === 'soal' ? 'on' : ''}" data-act="rp-tab" data-t="soal">❓ Analisis Soal</button><button class="${repTab === 'butir' ? 'on' : ''}" data-act="rp-tab" data-t="butir">📐 Analisis Butir</button><button class="${repTab === 'belum' ? 'on' : ''}" data-act="rp-tab" data-t="belum">⏳ Belum mengerjakan <span class="pill">${R.notDone.length}</span></button></div>
        ${repTab === 'soal' ? soalHTML : repTab === 'belum' ? belumHTML : repTab === 'butir' ? ItemAnalysis.html(ItemAnalysis.compute(R, graded), R, TYPE_LABEL) + '<div class="btns no-print" style="margin-top:10px"><button class="btn soft sm" data-act="ia-xls">⬇ Excel Analisis Butir</button></div>' : pesertaHTML}
        <table id="rp-xls-table" class="hidden"><thead><tr><th>No</th><th>Nama</th><th>Kelas</th><th>${R.scoreLabel}</th>${graded.map(q => `<th>Soal ${R.questions.indexOf(q) + 1}</th>`).join('')}</tr></thead><tbody>${rows.map((r, k) => `<tr><td>${k + 1}</td><td>${esc(r.name)}</td><td>${esc(r.cls)}</td><td>${C.isNum(r.score) ? r.score : ''}</td>${graded.map(q => { const d = r.det[q.id]; return `<td>${d ? (d.status === 'perlu koreksi' ? '?' : (+d.got || 0)) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
    }
    return out;
  }
  /** Lihat jawaban satu pemain kuis permainan. */
  function answersModal(R, r) {
    modal(`<h2>${esc(r.name)}</h2><p class="small muted" style="margin-top:0">${R.scoreLabel}: ${C.isNum(r.score) ? fmt(r.score, 1) + (R.mode === 'game' ? '%' : '') : '–'}${r.points !== null && r.points !== undefined ? ' · ' + fmt(r.points) + ' poin' : ''}</p>
      ${R.questions.map((q, k) => { const d = r.det[q.id]; return `<div class="q-card"><div class="q-head"><span class="qn">${k + 1}</span><span class="pill">${TYPE_LABEL[q.type] || q.type}</span><span class="pill ${d && d.status === 'benar' ? 'ok' : d && d.status === 'sebagian' ? 'warn' : 'bad'}">${esc(d ? d.status : 'kosong')}</span></div><div class="q-text small">${QT.rich(q.text, q)}</div><div class="small" style="margin-top:6px">${QT.answerHTML(q, r.ans[q.id])}</div><div class="small muted">Kunci: ${esc(QT.keyText(q))}</div></div>`; }).join('')}
      <div class="foot"><button class="btn" data-close>Tutup</button></div>`, { wide: true, noFocus: true });
  }

  /* ================= Foto murid ================= */
  const photoCache = {};
  /** Ambil data foto (server: tabel media) → fungsi ref → dataURL. */
  async function photoResolver(refs) {
    const need = [...new Set(refs.filter(r => r && /^media:/.test(r) && !photoCache[r]))];
    if (need.length && S.mode === 'server') {
      for (let k = 0; k < need.length; k += 200) {
        try { const r = await S.api('media-batch', { body: { ids: need.slice(k, k + 200) } }); Object.keys(r.map || {}).forEach(id => { photoCache['media:' + id] = r.map[id]; }); } catch (e) { /* lewati */ }
      }
    }
    return ref => !ref ? null : /^data:/.test(ref) ? ref : (photoCache[ref] || null);
  }
  /** Potong foto 3×4 (wajah biasanya di sepertiga atas), 300×400 px. */
  function cropPhoto(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const W = 300, H = 400, r = W / H; let sw = img.width, sh = img.height, sx = 0, sy = 0;
        if (sw / sh > r) { sw = sh * r; sx = (img.width - sw) / 2; } else { sh = sw / r; sy = Math.max(0, (img.height - sh) * 0.25); }
        const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Berkas bukan gambar: ' + file.name)); };
      img.src = url;
    });
  }
  async function savePhoto(m, dataUrl) {
    if (S.mode === 'server') { const r = await S.api('photos', { body: { data: dataUrl, replace: m.photo && /^media:/.test(m.photo) ? m.photo : '' } }); m.photo = r.ref; photoCache[r.ref] = dataUrl; }
    else m.photo = dataUrl;
  }
  function pickFiles(accept) {
    return new Promise(res => { const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = accept; inp.onchange = () => res(Array.from(inp.files || [])); inp.click(); });
  }
  const normKey = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\.[a-z0-9]{2,5}$/, '').replace(/[^a-z0-9]/g, '');
  /** Unggah banyak foto sekaligus; dicocokkan otomatis dari nama file (NIS, NISN, atau nama murid). */
  async function photoBulk(classes, done, opt) {
    opt = opt || {};
    const files = (await pickFiles('image/*')).filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name));
    if (!files.length) return;
    const studs = [].concat(...classes.map(c => c.students.map(m => ({ m, c, keys: [m.nis, m.nisn, m.nip].filter(x => x && String(x).replace(/\D/g, '').length >= 4).map(x => String(x).replace(/\D/g, '')), nk: normKey(m.name) }))));
    const match = f => {
      const fk = normKey(f.name), digits = (f.name.match(/\d{4,}/g) || []);
      let hit = studs.find(x => x.keys.some(k => digits.indexOf(k) >= 0));
      if (!hit) hit = studs.find(x => x.nk && x.nk === fk);
      if (!hit) { const cand = studs.filter(x => x.nk && x.nk.length >= 4 && (fk.indexOf(x.nk) >= 0 || x.nk.indexOf(fk) >= 0 && fk.length >= 5)); if (cand.length === 1) hit = cand[0]; }
      return hit || null;
    };
    const rows = files.map(f => ({ f, hit: match(f), url: URL.createObjectURL(f) }));
    const opts = sel => `<option value="">— lewati —</option>${studs.map((x, k) => `<option value="${k}" ${sel === x ? 'selected' : ''}>${esc(x.m.name)}${classes.length > 1 ? ' · ' + esc(x.c.name) : ''}</option>`).join('')}`;
    const m = modal(`<h2>🖼 ${esc(opt.title || 'Pasang Foto Murid')}</h2>
      <p class="small muted" style="margin-top:0">${rows.filter(r => r.hit).length} dari ${rows.length} foto <b>otomatis cocok</b> dari nama file. Periksa, ubah bila perlu, lalu simpan. Foto dipotong otomatis ukuran 3×4.</p>
      <div class="ph-bulk">${rows.map((r, k) => `<div class="ph-item ${r.hit ? 'ok' : ''}"><img src="${r.url}" alt=""><div class="small ellipsis" title="${esc(r.f.name)}">${esc(r.f.name)}</div><select data-k="${k}">${opts(r.hit)}</select></div>`).join('')}</div>
      <div class="foot"><span class="small muted" style="margin-right:auto">${opt.tip || `Tips: beri nama file sesuai NIS/NISN atau nama murid, mis. <span class="kbd">0123456789.jpg</span> / <span class="kbd">Adinda Putri.jpg</span>`}</span><button class="btn ghost" data-close>Batal</button><button class="btn ok" id="ph-ok">💾 Pasang Foto</button></div>`, { wide: true, noFocus: true });
    $$('select[data-k]', m).forEach(sel => sel.onchange = () => { const r = rows[+sel.dataset.k]; r.hit = sel.value === '' ? null : studs[+sel.value]; sel.closest('.ph-item').classList.toggle('ok', !!r.hit); });
    $('#ph-ok', m).onclick = async () => {
      const todo = rows.filter(r => r.hit); if (!todo.length) return toast('Belum ada foto yang dipasangkan ke murid.', 'bad');
      const btn = $('#ph-ok', m); btn.disabled = true; let n = 0, fail = 0;
      for (const r of todo) { btn.textContent = `Menyimpan ${n + 1}/${todo.length}…`; try { await savePhoto(r.hit.m, await cropPhoto(r.f)); n++; } catch (e) { fail++; } }
      rows.forEach(r => URL.revokeObjectURL(r.url));
      S.save(); closeModal(); toast(`${n} foto terpasang${fail ? ', ' + fail + ' gagal' : ''}.`, fail ? 'bad' : 'ok'); done && done();
    };
  }
  /** Foto satu murid: ganti / hapus. */
  function photoOne(anchor, m, done) {
    popMenu(anchor, [
      { ic: '📷', label: m.photo ? 'Ganti foto' : 'Pasang foto', sub: 'dipotong otomatis 3×4', run: async () => { const f = (await pickFiles('image/*'))[0]; if (!f) return; try { await savePhoto(m, await cropPhoto(f)); S.save(); toast('Foto ' + m.name + ' terpasang.'); done(); } catch (e) { toast(e.message, 'bad'); } } },
      m.photo && { ic: '🗑', label: 'Hapus foto', danger: true, run: () => { delete m.photo; S.save(); done(); } }
    ]);
  }
  async function fillPhotos(root) {
    const els = $$('[data-ph]', root); if (!els.length) return;
    const get = await photoResolver(els.map(e => e.dataset.ph));
    els.forEach(e => { const u = get(e.dataset.ph); if (u) e.innerHTML = `<img src="${u}" alt="">`; });
  }

  /* ================= Kartu ujian ================= */
  let qrLoading = null;
  const loadQR = () => window.qrcode ? Promise.resolve(window.qrcode) : (qrLoading = qrLoading || new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'lib/qrcode/qrcode.js'; sc.onload = () => res(window.qrcode); sc.onerror = () => { qrLoading = null; rej(new Error('Gagal memuat pembuat QR.')); }; document.head.appendChild(sc); }));
  const qrSVG = text => { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 2, margin: 0, scalable: true }); };
  const kartuDefaults = s => ({ judul: 'KARTU PESERTA UJIAN', ujian: 'Sumatif Akhir Semester ' + (s.settings.semester === 'genap' ? 'Genap' : 'Ganjil'), prefix: 'UJ', kota: '', tanggal: new Date().toISOString().slice(0, 10), kepala: '', nip: '', logo: '', show: { photo: true, qr: true, nis: true, nisn: true, ttd: true, ruang: true }, ruang: {}, classIds: [] });
  function viewCards() {
    setTitle('🪪 Kartu Ujian', 'Cetak kartu peserta ujian: nama, kelas, NIS/NISN, foto, nomor peserta, dan QR untuk masuk ujian');
    renderCtx(false);
    const s = st();
    const K = s.settings.kartu = Object.assign(kartuDefaults(s), s.settings.kartu || {});
    K.show = Object.assign(kartuDefaults(s).show, K.show || {}); K.ruang = K.ruang || {};
    if (!K.classIds.length && s.ui.classId) K.classIds = [s.ui.classId];
    K.classIds = K.classIds.filter(id => S.cls(id));
    const save = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => S.save(), 600); }; })();
    const base = location.origin + location.pathname.replace(/[^/]*$/, '');
    const html = `<div class="card no-print kartu-form">
        <div class="field"><span>Kelas yang dicetak</span><div class="pz-nums">${s.classes.map(c => `<label class="pz-num"><input type="checkbox" value="${c.id}" ${K.classIds.indexOf(c.id) >= 0 ? 'checked' : ''} data-kc><span style="padding:0 12px">${esc(c.name)} <small>(${c.students.length})</small></span></label>`).join('') || '<span class="muted">Belum ada kelas.</span>'}</div></div>
        <div class="row"><label class="field"><span>Judul kartu</span><input data-k="judul" value="${esc(K.judul)}"></label><label class="field" style="flex:2"><span>Nama ujian</span><input data-k="ujian" value="${esc(K.ujian)}"></label>
          <label class="field" style="max-width:150px"><span>Awalan No. Peserta</span><input data-k="prefix" value="${esc(K.prefix)}"></label></div>
        <div class="row"><label class="field"><span>Kepala Sekolah</span><input data-k="kepala" value="${esc(K.kepala)}" placeholder="Nama & gelar"></label><label class="field"><span>NIP</span><input data-k="nip" value="${esc(K.nip)}"></label>
          <label class="field"><span>Kota</span><input data-k="kota" value="${esc(K.kota)}" placeholder="mis. Makassar"></label><label class="field" style="max-width:170px"><span>Tanggal</span><input type="date" data-k="tanggal" value="${esc(K.tanggal)}"></label></div>
        <div id="k-ruang"></div>
        <div class="btns" style="align-items:center">${[['photo', 'Foto'], ['nis', 'NIS'], ['nisn', 'NISN'], ['ruang', 'Ruang/Sesi'], ['qr', 'Kode QR masuk ujian'], ['ttd', 'Tanda tangan']].map(([k, l]) => `<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-show="${k}" ${K.show[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div>
        <div class="btns" style="margin-top:10px"><button class="btn soft" data-act="k-logo">🏫 ${K.logo ? 'Ganti' : 'Pasang'} Logo Sekolah</button>${K.logo ? '<button class="btn ghost sm" data-act="k-nologo">Hapus logo</button>' : ''}<button class="btn soft" data-act="k-photos">🖼 Pasang Foto Murid (banyak sekaligus)</button><a class="btn ghost" href="#/absen">📋 Absensi Ujian</a><span style="margin-left:auto" class="btns"><button class="btn lg" data-act="k-print">🖨 Cetak Kartu</button></span></div>
        <p class="small muted" style="margin:8px 0 0">8 kartu per lembar A4. Untuk PDF: Cetak → pilih "Simpan sebagai PDF". Foto murid juga bisa dipasang satu per satu di menu <a href="#/data/kelas">Kelas & Murid</a> (klik kotak foto).</p>
      </div>
      <div id="k-sum" class="small muted no-print" style="margin:6px 0 10px"></div>
      <div id="kartu-print"></div>`;
    const drawRuang = () => {
      const box = $('#k-ruang'); if (!box) return;
      box.innerHTML = K.show.ruang && K.classIds.length ? `<div class="field"><span>Ruang & sesi per kelas</span><div class="k-ruang">${K.classIds.map(id => { const c = S.cls(id), r = K.ruang[id] || {}; return `<label><b>${esc(c.name)}</b><input data-rid="${id}" data-rk="ruang" value="${esc(r.ruang || '')}" placeholder="Ruang"><input data-rid="${id}" data-rk="sesi" value="${esc(r.sesi || '')}" placeholder="Sesi"></label>`; }).join('')}</div></div>` : '';
      $$('[data-rid]', box).forEach(inp => inp.oninput = () => { const r = K.ruang[inp.dataset.rid] = K.ruang[inp.dataset.rid] || {}; r[inp.dataset.rk] = inp.value; save(); drawCards(); });
    };
    const drawCards = async () => {
      const box = $('#kartu-print'); if (!box) return;
      const list = [].concat(...K.classIds.map(id => { const c = S.cls(id); return c.students.map((m, i) => ({ m, c, i })); }));
      $('#k-sum').textContent = list.length ? `${list.length} kartu · ${Math.ceil(list.length / 8)} lembar A4 · foto terpasang ${list.filter(x => x.m.photo).length}/${list.length}` : '';
      if (!list.length) { box.innerHTML = '<div class="card empty no-print">Pilih kelas yang akan dicetak kartunya.</div>'; return; }
      if (K.show.qr) { try { await loadQR(); } catch (e) { toast(e.message, 'bad'); } }
      const get = K.show.photo ? await photoResolver(list.map(x => x.m.photo)) : () => null;
      const tgl2 = K.tanggal ? new Date(K.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      const short = c => String(c.name).toUpperCase().replace(/^KELAS\s*/, '').replace(/[^A-Z0-9]/g, '');
      const card = x => {
        const m = x.m, nisn = m.nisn || (/^\d{10}$/.test(String(m.nis || '')) ? m.nis : ''), r = K.ruang[x.c.id] || {}, foto = get(m.photo), no = `${K.prefix ? K.prefix + '-' : ''}${short(x.c)}-${String(x.i + 1).padStart(3, '0')}`;
        const rowsK = [['Nama', m.name], ['Kelas', x.c.name], K.show.nis && m.nis && m.nis !== nisn ? ['NIS', m.nis] : null, K.show.nisn ? ['NISN', nisn || '–'] : null, ['No. Peserta', no], K.show.ruang && (r.ruang || r.sesi) ? ['Ruang/Sesi', [r.ruang, r.sesi].filter(Boolean).join(' / ')] : null].filter(Boolean);
        return `<div class="kp-card">
          <div class="kp-head">${K.logo ? `<img src="${K.logo}" class="kp-logo" alt="">` : '<div class="kp-logo kp-logo-ph">🏫</div>'}<div class="kp-ht"><b>${esc(K.judul)}</b><span>${esc(K.ujian)}</span><small>${esc(s.settings.schoolName || '')}${s.settings.tahunAjaran ? ' · TP ' + esc(s.settings.tahunAjaran) : ''}</small></div></div>
          <div class="kp-body">${K.show.photo || K.show.qr ? `<div class="kp-left">${K.show.photo ? `<div class="kp-photo">${foto ? `<img src="${foto}" alt="">` : '<span>Foto<br>3×4</span>'}</div>` : ''}
              ${K.show.qr && window.qrcode ? `<div class="kp-qr">${qrSVG(base + 'gabung?nama=' + encodeURIComponent(m.name))}<small>Pindai untuk<br>masuk ujian</small></div>` : ''}</div>` : ''}
            <div class="kp-right"><table class="kp-tab">${rowsK.map(([a, b]) => `<tr><td>${a}</td><td>:</td><td><b>${esc(b)}</b></td></tr>`).join('')}</table>
              ${K.show.ttd ? `<div class="kp-ttd">${esc(K.kota ? K.kota + ', ' : '')}${esc(tgl2)}<br>Kepala Sekolah<div class="kp-sign"></div><b>${esc(K.kepala || '..............................')}</b>${K.nip ? `<br>NIP. ${esc(K.nip)}` : ''}</div>` : ''}</div></div>
        </div>`;
      };
      const pages = []; for (let k = 0; k < list.length; k += 8) pages.push(list.slice(k, k + 8));
      box.innerHTML = pages.map(pg => `<div class="kp-page">${pg.map(card).join('')}</div>`).join('');
    };
    return {
      html,
      mount(v) {
        $$('[data-kc]', v).forEach(c => c.onchange = () => { K.classIds = $$('[data-kc]:checked', v).map(x => x.value); save(); drawRuang(); drawCards(); });
        $$('[data-k]', v).forEach(inp => inp.oninput = () => { K[inp.dataset.k] = inp.value; save(); drawCards(); });
        $$('[data-show]', v).forEach(inp => inp.onchange = () => { K.show[inp.dataset.show] = inp.checked; save(); drawRuang(); drawCards(); });
        drawRuang(); drawCards();
        // lembar cetak diletakkan langsung di <body> agar hanya kartu yang tercetak
        const sheet = () => { let el = document.getElementById('print-sheet'); if (!el) { el = document.createElement('div'); el.id = 'print-sheet'; document.body.appendChild(el); } const src = $('#kartu-print'); el.innerHTML = src ? src.innerHTML : ''; document.body.classList.add('print-cards'); };
        const unsheet = () => { const el = document.getElementById('print-sheet'); if (el) el.remove(); document.body.classList.remove('print-cards'); };
        window.__kartuSheet = sheet;
        window.addEventListener('beforeprint', sheet); window.addEventListener('afterprint', unsheet);
        window.addEventListener('hashchange', () => { unsheet(); window.removeEventListener('beforeprint', sheet); window.removeEventListener('afterprint', unsheet); }, { once: true });
      },
      actions: {
        'k-print': () => { if (window.__kartuSheet) window.__kartuSheet(); window.print(); },
        'k-photos': () => { const cl = K.classIds.map(id => S.cls(id)); if (!cl.length) return toast('Pilih kelasnya dulu.', 'bad'); photoBulk(cl, () => route()); },
        'k-logo': async () => {
          const f = (await pickFiles('image/*'))[0]; if (!f) return;
          const img = new Image(), url = URL.createObjectURL(f);
          img.onload = () => { const k = Math.min(1, 160 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); K.logo = c.toDataURL('image/png'); S.save(); route(); };
          img.src = url;
        },
        'k-nologo': () => { K.logo = ''; S.save(); route(); }
      }
    };
  }

  /* ================= Absensi (daftar hadir) ujian ================= */
  function viewAbsen() {
    setTitle('📋 Absensi Ujian', 'Daftar hadir peserta ujian lengkap dengan kop sekolah, nama mapel, dan tanda tangan Kepala Sekolah');
    renderCtx(false);
    const s = st();
    // kop & penanda tangan dipakai bersama dengan Kartu Ujian (cukup diisi sekali)
    const K = s.settings.kartu = Object.assign(kartuDefaults(s), s.settings.kartu || {});
    const A = s.settings.absen = Object.assign({ classIds: [], subjectId: '', judul: 'DAFTAR HADIR PESERTA UJIAN', ujian: K.ujian, tanggal: new Date().toISOString().slice(0, 10), jam: '', ruang: '', pengawas: '', nipPengawas: '', perPage: 20, show: { nisn: true, ttd: true, pengawas: true, ket: true }, exam: '' }, s.settings.absen || {});
    A.show = Object.assign({ nis: false, nisn: true, ttd: true, pengawas: true, ket: true }, A.show || {});
    // angka 10 digit yang tersimpan di kolom NIS sebenarnya NISN
    const nisnOf = m => m.nisn || (/^\d{10}$/.test(String(m.nis || '').trim()) ? String(m.nis).trim() : '');
    const nisOf = m => (m.nis && String(m.nis).trim() !== nisnOf(m)) ? m.nis : '';
    // kop bebas diedit: baris-baris teks (ukuran & tebal), ukuran logo, garis bawah
    if (!K.kop || !Array.isArray(K.kop.lines)) K.kop = { lines: [K.instansi ? { t: K.instansi, s: 'm', b: true } : null, { t: s.settings.schoolName || 'NAMA SEKOLAH', s: 'xl', b: true }, K.alamat ? { t: K.alamat, s: 's', b: false } : null].filter(Boolean), logo: 24, garis: 'double' };
    const KOP = K.kop;
    const KSZ = { s: ['Kecil', 8.5], m: ['Sedang', 11], l: ['Besar', 13.5], xl: ['Sangat besar', 16], xxl: ['Judul', 19] };
    if (!A.classIds.length && s.ui.classId) A.classIds = [s.ui.classId];
    A.classIds = A.classIds.filter(id => S.cls(id));
    if (!A.subjectId && s.ui.subjectId && S.subj(s.ui.subjectId)) A.subjectId = s.ui.subjectId;
    const save = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => S.save(), 600); }; })();
    let present = null, examLabel = '', exams = [];
    const html = `<div class="card no-print kartu-form">
        <div class="field"><span>Kelas</span><div class="pz-nums">${s.classes.map(c => `<label class="pz-num"><input type="checkbox" value="${c.id}" ${A.classIds.indexOf(c.id) >= 0 ? 'checked' : ''} data-ac><span style="padding:0 12px">${esc(c.name)} <small>(${c.students.length})</small></span></label>`).join('') || '<span class="muted">Belum ada kelas.</span>'}</div></div>
        <div class="row"><label class="field"><span>Mata pelajaran (tampil di bawah kop)</span><select data-a="subjectId"><option value="">— pilih mapel —</option>${s.subjects.map(x => `<option value="${x.id}" ${A.subjectId === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
          <label class="field" style="flex:2"><span>Nama ujian</span><input data-a="ujian" value="${esc(A.ujian)}"></label></div>
        <div class="row"><label class="field" style="max-width:170px"><span>Hari/Tanggal</span><input type="date" data-a="tanggal" value="${esc(A.tanggal)}"></label><label class="field" style="max-width:170px"><span>Waktu</span><input data-a="jam" value="${esc(A.jam)}" placeholder="07.30 – 09.00"></label>
          <label class="field" style="max-width:150px"><span>Ruang</span><input data-a="ruang" value="${esc(A.ruang)}" placeholder="R-01"></label></div>
        <div class="row"><label class="field"><span>Nama Pengawas 1</span><input data-a="pengawas" value="${esc(A.pengawas)}"></label><label class="field"><span>NIP Pengawas 1</span><input data-a="nipPengawas" value="${esc(A.nipPengawas)}"></label>
          <label class="field"><span>Nama Pengawas 2 <small class="muted">(opsional)</small></span><input data-a="pengawas2" value="${esc(A.pengawas2 || '')}"></label><label class="field"><span>NIP Pengawas 2</span><input data-a="nipPengawas2" value="${esc(A.nipPengawas2 || '')}"></label></div>
        <details class="field" open><summary><b>🏫 Edit kop sekolah, logo & Kepala Sekolah</b> <span class="small muted">— logo & Kepala Sekolah dipakai juga di Kartu Ujian</span></summary>
          <div class="kop-ed-wrap"><div class="small muted" style="margin:8px 0 4px">Baris kop (atas → bawah). Ubah teks, ukuran, dan tebal; perubahan langsung terlihat di pratinjau.</div><div id="kop-ed"></div>
            <div class="btns" style="margin-top:6px;align-items:center"><button class="btn soft sm" data-act="kop-add">＋ Tambah baris</button>
              <label class="small" style="display:flex;gap:6px;align-items:center">Ukuran logo <input type="range" min="14" max="36" step="1" id="kop-logo" value="${+KOP.logo || 24}"></label>
              <label class="small" style="display:flex;gap:6px;align-items:center">Garis bawah <select id="kop-garis">${[['double', 'Ganda'], ['tebal', 'Tebal + tipis'], ['tipis', 'Tipis'], ['none', 'Tanpa garis']].map(([v, l]) => `<option value="${v}" ${KOP.garis === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
              <button class="btn ghost sm" data-act="kop-reset" title="Susun ulang dari nama sekolah di Pengaturan">↺ Kop bawaan</button></div></div>
          <div class="row"><label class="field"><span>Kepala Sekolah</span><input data-k="kepala" value="${esc(K.kepala)}" placeholder="Nama & gelar"></label><label class="field"><span>NIP Kepala Sekolah</span><input data-k="nip" value="${esc(K.nip)}"></label><label class="field"><span>Kota</span><input data-k="kota" value="${esc(K.kota)}" placeholder="mis. Makassar"></label></div>
          <div class="btns"><button class="btn soft sm" data-act="a-logo">🏫 ${K.logo ? 'Ganti' : 'Pasang'} Logo Sekolah</button>${K.logo ? `<img src="${K.logo}" alt="" style="height:38px;border-radius:6px;background:#fff;padding:2px"><button class="btn ghost sm" data-act="a-nologo">Hapus logo</button>` : ''}
          <button class="btn soft sm" data-act="a-logo2">🏛 ${K.logo2 ? 'Ganti' : 'Pasang'} Logo Kanan (opsional, mis. Tut Wuri / Pemda)</button>${K.logo2 ? `<img src="${K.logo2}" alt="" style="height:38px;border-radius:6px;background:#fff;padding:2px"><button class="btn ghost sm" data-act="a-nologo2">Hapus</button>` : ''}</div>
          <p class="small muted" style="margin:6px 0 0">Nama sekolah ditulis langsung di baris kop di atas. Tahun pelajaran diambil dari <a href="#/pengaturan">Pengaturan</a>.</p></details>
        ${S.mode === 'server' ? '<div class="row" style="align-items:flex-end"><label class="field" style="flex:3"><span>✅ Isi kehadiran otomatis dari ujian (opsional)</span><select id="a-exam"><option value="">— tidak, isi manual saat ujian —</option></select></label></div>' : ''}
        <div class="btns" style="align-items:center">${[['nis', 'Kolom NIS'], ['nisn', 'Kolom NISN'], ['ttd', 'Kolom tanda tangan'], ['ket', 'Kolom keterangan'], ['pengawas', 'Tanda tangan pengawas']].map(([k, l]) => `<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-ash="${k}" ${A.show[k] ? 'checked' : ''}> ${l}</label>`).join('')}
          <label class="small" style="display:flex;gap:6px;align-items:center">Kepala Sekolah di <select data-a="ksPos"><option value="kiri" ${A.ksPos !== 'kanan' ? 'selected' : ''}>kiri</option><option value="kanan" ${A.ksPos === 'kanan' ? 'selected' : ''}>kanan</option></select></label>
          <span style="margin-left:auto" class="btns"><button class="btn ghost" data-act="ket-all" title="Isi atau kosongkan kolom keterangan sekaligus">✎ Keterangan</button><a class="btn ghost" href="#/kartu">🪪 Kartu Ujian</a><button class="btn lg" data-act="a-print">🖨 Cetak Absensi</button></span></div>
        <p class="small muted" style="margin:8px 0 0">Satu kelas dimulai di halaman baru (A4, ${A.perPage} murid per halaman). Untuk PDF: Cetak → "Simpan sebagai PDF".</p>
      </div>
      <div id="a-sum" class="small muted no-print" style="margin:6px 0 10px"></div>
      <div id="absen-print"></div>`;
    const draw = () => {
      const box = $('#absen-print'); if (!box) return;
      const cls = A.classIds.map(id => S.cls(id)).filter(Boolean);
      if (!cls.length) { box.innerHTML = '<div class="card empty no-print">Pilih kelas yang akan dibuatkan daftar hadirnya.</div>'; $('#a-sum').textContent = ''; return; }
      const subj = S.subj(A.subjectId);
      const hari = A.tanggal ? new Date(A.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
      const ttdTgl = A.tanggal ? new Date(A.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      const lg = (+KOP.logo || 24) + 'mm';
      const kop = `<div class="ab-kop g-${esc(KOP.garis || 'double')}">${K.logo ? `<img src="${K.logo}" alt="" class="ab-logo" style="width:${lg};height:${lg}">` : `<div class="ab-logo" style="width:${lg};height:${lg}"></div>`}
        <div class="ab-kop-t">${KOP.lines.filter(l => l.t && l.t.trim()).map(l => `<div style="font-size:${(KSZ[l.s] || KSZ.m)[1]}pt;font-weight:${l.b ? 800 : 400}">${esc(l.t)}</div>`).join('')}</div>
        ${K.logo2 ? `<img src="${K.logo2}" alt="" class="ab-logo" style="width:${lg};height:${lg}">` : `<div class="ab-logo" style="width:${lg};height:${lg}"></div>`}</div>`;
      if (A.ketDate !== A.tanggal) { A.ket = {}; A.ketDate = A.tanggal; }
      if (!A.ket) A.ket = {};
      const ketOf = m => A.ket[m.id] !== undefined ? A.ket[m.id] : present ? (present[m.id] ? (present[m.id].done ? 'Hadir' : 'Hadir*') : 'Tidak hadir') : '';
      const isHadir = v => /^hadir/i.test(String(v).trim());
      const dots = '..............................';
      const signHTML = () => {
        const tglLine = esc(K.kota ? K.kota + ', ' : '') + esc(ttdTgl);
        const ks = top => `<div>${top}<br>Kepala Sekolah,<div class="ab-sp"></div><b>${esc(K.kepala || dots)}</b><br>NIP. ${esc(K.nip || dots)}</div>`;
        const pw = top => `<div>${top}<br>Pengawas,<div class="ab-sp"></div><b>${esc(A.pengawas || dots)}</b><br>NIP. ${esc(A.nipPengawas || dots)}</div>`;
        if (!A.show.pengawas) return A.ksPos === 'kanan' ? `<div></div>${ks(tglLine)}` : `${ks(tglLine)}<div></div>`;
        if ((A.pengawas2 || '').trim()) {
          // tiga kolom: Kepala Sekolah + Pengawas 1 + Pengawas 2; tanggal di atas, rata kanan
          const pwN = (n, nm, nip) => `<div>&nbsp;<br>Pengawas ${n},<div class="ab-sp"></div><b>${esc(nm || dots)}</b><br>NIP. ${esc(nip || dots)}</div>`;
          const p1 = pwN(1, A.pengawas, A.nipPengawas), p2 = pwN(2, A.pengawas2, A.nipPengawas2), k3 = ks(A.ksPos === 'kanan' ? '&nbsp;' : 'Mengetahui,');
          return `<div class="ab-sign-date">${tglLine}</div>` + (A.ksPos === 'kanan' ? p1 + p2 + k3 : k3 + p1 + p2);
        }
        return A.ksPos === 'kanan' ? pw('&nbsp;') + ks(tglLine) : ks('Mengetahui,') + pw(tglLine);
      };
      let tot = 0, hadir = 0, known = false;
      const pages = [];
      cls.forEach(c => {
        const list = c.students;
        const chunks = []; for (let k = 0; k < Math.max(1, list.length); k += A.perPage) chunks.push(list.slice(k, k + A.perPage));
        const filled = list.filter(m => ketOf(m) !== '').length;
        const nH = present || filled ? list.filter(m => isHadir(ketOf(m))).length : null;
        const rekap = {}; list.forEach(m => { const v = String(ketOf(m)).replace(/\*$/, '').trim(); if (v) rekap[v] = (rekap[v] || 0) + 1; });
        tot += list.length; if (nH !== null) { hadir += nH; known = true; }
        chunks.forEach((ch, pi) => {
          const last = pi === chunks.length - 1, base = pi * A.perPage;
          pages.push(`<div class="ab-page">${kop}
            <div class="ab-title"><b>${esc(A.judul)}</b><div>${esc(A.ujian || '')}${s.settings.tahunAjaran ? ' · Tahun Pelajaran ' + esc(s.settings.tahunAjaran) : ''}</div></div>
            <div class="ab-mapel">Mata Pelajaran: <b>${esc(subj ? subj.name : '..............................')}</b></div>
            <table class="ab-info"><tr><td>Kelas</td><td>: <b>${esc(c.name)}</b></td><td>Hari/Tanggal</td><td>: ${esc(hari || '..............................')}</td></tr>
              <tr><td>Ruang</td><td>: ${esc(A.ruang || '..........')}</td><td>Waktu</td><td>: ${esc(A.jam || '..............................')}</td></tr></table>
            <table class="ab-tab"><thead><tr><th style="width:9mm">No</th>${A.show.nis ? '<th style="width:22mm">NIS</th>' : ''}${A.show.nisn ? '<th style="width:28mm">NISN</th>' : ''}<th>Nama Peserta</th>${A.show.ttd ? '<th style="width:44mm" colspan="2">Tanda Tangan</th>' : ''}${A.show.ket ? '<th style="width:24mm">Ket.</th>' : ''}</tr></thead><tbody>
            ${ch.map((m, i) => { const n = base + i + 1, pr = present ? present[m.id] : undefined; return `<tr><td class="c">${n}</td>${A.show.nis ? `<td class="c">${esc(nisOf(m))}</td>` : ''}${A.show.nisn ? `<td class="c">${esc(nisnOf(m))}</td>` : ''}<td>${esc(m.name)}</td>${A.show.ttd ? (n % 2 ? `<td class="sig">${n}.</td><td class="sig"></td>` : `<td class="sig"></td><td class="sig">${n}.</td>`) : ''}${A.show.ket ? (() => { const v = ketOf(m); return `<td class="c ket-ed ${A.ket[m.id] !== undefined ? 'man' : ''}" data-ket="${esc(m.id)}" title="Klik untuk mengganti keterangan">${v && !isHadir(v) ? `<b>${esc(v)}</b>` : esc(v)}</td>`; })() : ''}</tr>`; }).join('')}
            </tbody></table>
            ${last ? `<div class="ab-rekap">Jumlah peserta: <b>${list.length}</b> · Hadir: <b>${nH !== null ? nH : '.....'}</b> · Tidak hadir: <b>${nH !== null ? list.length - nH : '.....'}</b>${Object.keys(rekap).filter(k => !/^(hadir|tidak hadir)$/i.test(k)).map(k => ` <span>(${esc(k)}: ${rekap[k]})</span>`).join('')}${list.some(m => /\*$/.test(ketOf(m))) ? ' <span>(* hadir, belum mengumpulkan)</span>' : ''}</div>
            <div class="ab-sign ${A.show.pengawas && (A.pengawas2 || '').trim() ? 'three' : ''}">${signHTML()}</div>` : '<div class="ab-cont small">bersambung ke halaman berikutnya…</div>'}
          </div>`);
        });
      });
      box.innerHTML = pages.join('');
      $('#a-sum').textContent = `${cls.length} kelas · ${tot} peserta · ${pages.length} halaman A4${present ? ` · ✅ kehadiran dari "${examLabel}"` : ''}${known ? ` · ${hadir} hadir, ${tot - hadir} tidak hadir` : ''}${A.show.ket ? ' · klik sel kolom Ket. untuk mengganti isinya' : ''}`;
    };
    const drawKopEd = () => {
      const box = $('#kop-ed'); if (!box) return;
      box.innerHTML = KOP.lines.map((l, i) => `<div class="kop-row"><input data-kl="${i}" value="${esc(l.t)}" placeholder="Teks baris kop, mis. SMP NEGERI …">
        <select data-ks="${i}">${Object.keys(KSZ).map(k => `<option value="${k}" ${l.s === k ? 'selected' : ''}>${KSZ[k][0]}</option>`).join('')}</select>
        <label class="kop-b" title="Huruf tebal"><input type="checkbox" data-kb="${i}" ${l.b ? 'checked' : ''}><b>B</b></label>
        <button class="btn ghost sm" data-kmv="${i}" data-d="-1" title="Naik" ${i ? '' : 'disabled'}>↑</button><button class="btn ghost sm" data-kmv="${i}" data-d="1" title="Turun" ${i < KOP.lines.length - 1 ? '' : 'disabled'}>↓</button><button class="btn ghost sm" data-kdel="${i}" title="Hapus baris">🗑</button></div>`).join('') || '<div class="small muted">Belum ada baris. Klik ＋ Tambah baris.</div>';
      $$('[data-kl]', box).forEach(x => x.oninput = () => { KOP.lines[+x.dataset.kl].t = x.value; save(); draw(); });
      $$('[data-ks]', box).forEach(x => x.onchange = () => { KOP.lines[+x.dataset.ks].s = x.value; save(); draw(); });
      $$('[data-kb]', box).forEach(x => x.onchange = () => { KOP.lines[+x.dataset.kb].b = x.checked; save(); draw(); });
      $$('[data-kmv]', box).forEach(x => x.onclick = () => { const i = +x.dataset.kmv, j = i + +x.dataset.d; if (j < 0 || j >= KOP.lines.length) return; const t = KOP.lines[i]; KOP.lines[i] = KOP.lines[j]; KOP.lines[j] = t; save(); drawKopEd(); draw(); });
      $$('[data-kdel]', box).forEach(x => x.onclick = () => { KOP.lines.splice(+x.dataset.kdel, 1); save(); drawKopEd(); draw(); });
    };
    const loadExams = async () => {
      const sel = $('#a-exam'); if (!sel) return;
      try {
        const d = await S.api('monitor');
        exams = [].concat(d.tokens.map(x => ({ v: 'token:' + x.id, label: `📝 ${x.title} · ${x.classes.filter(Boolean).join(', ')}${x.date ? ' · ' + tgl(x.date) : ''}`, cls: [x.classId], subj: x.subjectId })),
          d.games.filter(x => x.classIds.length).map(x => ({ v: 'game:' + x.id, label: `${x.mode === 'exam' ? '📝' : '🎮'} ${x.title} · ${x.classes.join(', ')} · ${tgl(x.createdAt)}`, cls: x.classIds, subj: x.subjectId })));
        const paint = () => {
          const rel = exams.filter(e => !A.classIds.length || e.cls.some(c => A.classIds.indexOf(c) >= 0));
          sel.innerHTML = '<option value="">— tidak, isi manual saat ujian —</option>' + rel.map(e => `<option value="${e.v}" ${A.exam === e.v ? 'selected' : ''}>${esc(e.label)}</option>`).join('');
        };
        paint(); sel._paint = paint;
        if (A.exam && exams.some(e => e.v === A.exam)) await pickExam(A.exam);
      } catch (e) { sel.innerHTML = '<option value="">Daftar ujian tidak bisa dimuat</option>'; }
    };
    const pickExam = async v => {
      A.exam = v; save(); present = null; examLabel = '';
      if (v) {
        const [kind, id] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)];
        try { present = (await S.api('attendance?kind=' + kind + '&id=' + encodeURIComponent(id))).present || {}; const e = exams.find(x => x.v === v); examLabel = e ? e.label.replace(/^\S+\s/, '').split(' · ')[0] : ''; if (e && e.subj && !A.subjectId) { A.subjectId = e.subj; const ss = $('[data-a=subjectId]'); if (ss) ss.value = e.subj; } }
        catch (e) { toast(e.message, 'bad'); }
      }
      draw();
    };
    const setLogo = key => async () => {
      const f = (await pickFiles('image/*'))[0]; if (!f) return;
      const img = new Image(), url = URL.createObjectURL(f);
      img.onload = () => { const k = Math.min(1, 220 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); K[key] = c.toDataURL('image/png'); S.save(); route(); };
      img.src = url;
    };
    return {
      html,
      mount(v) {
        $$('[data-ac]', v).forEach(c => c.onchange = () => { A.classIds = $$('[data-ac]:checked', v).map(x => x.value); save(); const sel = $('#a-exam'); if (sel && sel._paint) sel._paint(); draw(); });
        $$('[data-a]', v).forEach(inp => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => { A[inp.dataset.a] = inp.value; save(); draw(); }));
        $$('[data-k]', v).forEach(inp => inp.oninput = () => { K[inp.dataset.k] = inp.value; save(); draw(); });
        $$('[data-ash]', v).forEach(inp => inp.onchange = () => { A.show[inp.dataset.ash] = inp.checked; save(); draw(); });
        const sel = $('#a-exam', v); if (sel) sel.onchange = () => pickExam(sel.value);
        $('#kop-logo', v).oninput = e => { KOP.logo = +e.target.value; save(); draw(); };
        $('#kop-garis', v).onchange = e => { KOP.garis = e.target.value; save(); draw(); };
        drawKopEd(); draw(); loadExams();
        const setKet = (id, v) => { A.ketDate = A.tanggal; if (v === undefined) delete A.ket[id]; else A.ket[id] = v; save(); draw(); };
        $('#absen-print', v).addEventListener('click', e => {
          const td = e.target.closest('td[data-ket]'); if (!td) return;
          e.stopPropagation();
          const id = td.dataset.ket, m = [].concat(...A.classIds.map(c => (S.cls(c) || { students: [] }).students)).find(x => x.id === id);
          const opt = (ic, label) => ({ ic, label, run: () => setKet(id, label) });
          popMenu(td, [opt('✅', 'Hadir'), opt('🤒', 'Sakit'), opt('📝', 'Izin'), opt('❌', 'Alpa'), opt('🚫', 'Tidak hadir'), opt('⏰', 'Terlambat'), '-',
            { ic: '✏️', label: 'Tulis sendiri…', sub: m ? m.name : '', run: () => {
              const md = modal(`<h2>Keterangan ${esc(m ? m.name : '')}</h2><label class="field"><span>Isi keterangan</span><input id="ket-in" maxlength="40" value="${esc(A.ket[id] !== undefined ? A.ket[id] : td.textContent.trim())}" placeholder="mis. Dispensasi, Susulan"></label><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="ket-ok">Simpan</button></div>`);
              const inp = $('#ket-in', md); inp.focus(); inp.select();
              const ok = () => { setKet(id, inp.value.trim()); closeModal(); };
              $('#ket-ok', md).onclick = ok; inp.onkeydown = ev => { if (ev.key === 'Enter') ok(); };
            } },
            { ic: '⬜', label: 'Kosongkan', run: () => setKet(id, '') },
            A.ket[id] !== undefined && present ? { ic: '↺', label: 'Kembalikan dari data ujian', run: () => setKet(id, undefined) } : null]);
        });
        const sheet = () => { let el = document.getElementById('print-sheet'); if (!el) { el = document.createElement('div'); el.id = 'print-sheet'; document.body.appendChild(el); } const src = $('#absen-print'); el.innerHTML = src ? src.innerHTML : ''; document.body.classList.add('print-cards'); };
        const unsheet = () => { const el = document.getElementById('print-sheet'); if (el) el.remove(); document.body.classList.remove('print-cards'); };
        window.__absenSheet = sheet;
        window.addEventListener('beforeprint', sheet); window.addEventListener('afterprint', unsheet);
        window.addEventListener('hashchange', () => { unsheet(); window.removeEventListener('beforeprint', sheet); window.removeEventListener('afterprint', unsheet); }, { once: true });
      },
      actions: {
        'a-print': () => { if (window.__absenSheet) window.__absenSheet(); window.print(); },
        'ket-all': el => {
          const ids = [].concat(...A.classIds.map(c => (S.cls(c) || { students: [] }).students.map(m => m.id)));
          const all = v => () => { A.ketDate = A.tanggal; ids.forEach(id => { A.ket[id] = v; }); save(); route(); };
          popMenu(el, [{ ic: '✅', label: 'Semua: Hadir', run: all('Hadir') }, { ic: '⬜', label: 'Kosongkan semua', run: all('') },
            { ic: '↺', label: 'Kembalikan semua ke otomatis', sub: present ? 'dari data ujian' : 'kosong', run: () => { A.ket = {}; save(); route(); } }]);
        },
        'kop-add': () => { KOP.lines.push({ t: '', s: 'm', b: false }); save(); drawKopEd(); draw(); const ins = $$('[data-kl]'); if (ins.length) ins[ins.length - 1].focus(); },
        'kop-reset': () => { KOP.lines = [{ t: s.settings.schoolName || 'NAMA SEKOLAH', s: 'xl', b: true }]; KOP.logo = 24; KOP.garis = 'double'; S.save(); route(); },
        'a-logo': setLogo('logo'), 'a-logo2': setLogo('logo2'),
        'a-nologo': () => { K.logo = ''; S.save(); route(); }, 'a-nologo2': () => { K.logo2 = ''; S.save(); route(); }
      }
    };
  }

  /* ================= Kartu panitia ujian ================= */
  const PANITIA_ROLES = ['Penanggung Jawab', 'Ketua Panitia', 'Wakil Ketua', 'Sekretaris', 'Bendahara', 'Koordinator Pengawas', 'Pengawas Ruang', 'Proktor', 'Teknisi', 'Seksi Konsumsi', 'Seksi Keamanan', 'Seksi Dokumentasi', 'Anggota'];
  function viewPanitia() {
    setTitle('🎫 Kartu Panitia Ujian', 'Kartu tanda pengenal panitia: pilih desain & ukuran, ganti teks, cetak, atau unduh JPG/PDF');
    renderCtx(false);
    const PC = window.PanitiaCard;
    if (!PC) return { html: '<div class="card">Memuat…</div>' };
    const s = st();
    const K = s.settings.kartu = Object.assign(kartuDefaults(s), s.settings.kartu || {});
    const P = s.settings.panitia = Object.assign({ theme: 'retro', size: 'pb1', w: 55, h: 85, accent: '', scale: 1, cut: true, showNip: true, members: [],
      texts: { school: s.settings.schoolName || 'Nama Sekolah', title: 'PANITIA|UJIAN', event: K.ujian || 'Sumatif Akhir Semester', greet: 'Halo, saya', footer: s.settings.tahunAjaran ? 'Tahun Pelajaran ' + s.settings.tahunAjaran : '' } }, s.settings.panitia || {});
    const save = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => S.save(), 600); }; })();
    const dims = () => { const z = PC.SIZES.find(x => x.id === P.size) || PC.SIZES[0]; return P.size === 'custom' ? { w: Math.max(30, Math.min(190, +P.w || 54)), h: Math.max(30, Math.min(277, +P.h || 86)) } : { w: z.w, h: z.h }; };
    const T = P.texts;
    const html = `<div class="grid pn-grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);align-items:start">
      <div class="card no-print kartu-form">
        <div class="field"><span>🎨 Pilih desain</span><div class="pn-themes" id="pn-themes"></div></div>
        <div class="row"><label class="field"><span>📐 Ukuran kartu</span><select id="pn-size">${[...new Set(PC.SIZES.map(z => z.g))].map(g => `<optgroup label="${esc(g)}">${PC.SIZES.filter(z => z.g === g).map(z => `<option value="${z.id}" ${P.size === z.id ? 'selected' : ''}>${z.label}</option>`).join('')}</optgroup>`).join('')}</select></label>
          <label class="field pn-custom" style="max-width:110px"><span>Lebar (mm)</span><input type="number" min="30" max="190" id="pn-w" value="${+P.w || 54}"></label><label class="field pn-custom" style="max-width:110px"><span>Tinggi (mm)</span><input type="number" min="30" max="277" id="pn-h" value="${+P.h || 86}"></label></div>
        <div class="row" style="align-items:center"><label class="small" style="display:flex;gap:8px;align-items:center">🏷 Label jabatan <select id="pn-rpos">${[['auto', 'Otomatis'], ['antara', 'Di antara foto & nama'], ['pojok', 'Pojok kiri atas foto'], ['atas', 'Di atas foto'], ['bawah', 'Di bawah wajah (dada)'], ['none', 'Sembunyikan']].map(([v, l]) => `<option value="${v}" ${(P.rolePos || 'auto') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <button class="btn ghost sm" data-act="pn-offreset" title="Kembalikan semua elemen yang sudah digeser/diubah ukurannya">↺ Semua posisi</button></div>
        <div class="row" style="align-items:center"><label class="small" style="display:flex;gap:8px;align-items:center">🔠 Ukuran teks <input type="range" min="0.75" max="1.3" step="0.05" id="pn-scale" value="${+P.scale || 1}"></label>
          <label class="small" style="display:flex;gap:8px;align-items:center">🖼 Ukuran foto <input type="range" min="0.6" max="1.3" step="0.05" id="pn-pscale" value="${+P.photoScale || 1}"></label>
          <label class="small" style="display:flex;gap:8px;align-items:center">🎨 Warna utama <input type="color" id="pn-accent" value="${P.accent || (PC.THEMES[P.theme] || PC.THEMES.retro).accent}"></label><button class="btn ghost sm" data-act="pn-accent0">Warna bawaan</button></div>
        <details class="field" open><summary><b>✏️ Teks kartu</b></summary>
          <div class="row" style="margin-top:8px"><label class="field"><span>Nama sekolah</span><input data-pt="school" value="${esc(T.school)}"></label><label class="field"><span>Judul besar <small class="muted">(| = baris baru)</small></span><input data-pt="title" value="${esc(T.title)}"></label></div>
          <div class="row"><label class="field"><span>Nama kegiatan</span><input data-pt="event" value="${esc(T.event)}"></label><label class="field"><span>Sapaan <small class="muted">(desain Retro/Ceria)</small></span><input data-pt="greet" value="${esc(T.greet)}"></label><label class="field"><span>Teks bawah</span><input data-pt="footer" value="${esc(T.footer)}"></label></div>
          <div class="btns" style="align-items:center"><label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="pn-nip" ${P.showNip ? 'checked' : ''}> Tampilkan NIP</label>
            <button class="btn soft sm" data-act="pn-logo">🏫 ${K.logo ? 'Ganti' : 'Pasang'} logo</button>${K.logo ? `<img src="${K.logo}" alt="" style="height:30px;background:#fff;border-radius:6px;padding:2px">` : ''}</div></details>
        <div class="field"><span>👥 Anggota panitia <small class="muted">(centang yang dicetak)</small></span><div id="pn-members"></div>
          <datalist id="pn-roles">${PANITIA_ROLES.map(r => `<option value="${r}">`).join('')}</datalist>
          <div class="btns" style="margin-top:8px"><button class="btn soft sm" data-act="pn-add">＋ Tambah</button>${S.mode === 'server' ? '<button class="btn soft sm" data-act="pn-teachers">👩‍🏫 Ambil dari akun guru</button>' : ''}<button class="btn soft sm" data-act="pn-paste">📋 Tempel daftar</button><button class="btn soft sm" data-act="pn-photos">🖼 Unggah banyak foto</button></div></div>
      </div>
      <div>
        <div class="card no-print"><div class="btns" style="align-items:center"><button class="btn lg" data-act="pn-print">🖨 Cetak</button><button class="btn soft" data-act="pn-pdf">⬇ PDF lembar A4</button><button class="btn soft" data-act="pn-pdf1">⬇ PDF per kartu</button><button class="btn soft" data-act="pn-jpg">⬇ JPG per kartu</button><button class="btn ghost" data-act="pn-jpga4">⬇ JPG lembar A4</button></div>
          <div class="btns" style="margin-top:6px;align-items:center"><label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="pn-cut" ${P.cut ? 'checked' : ''}> Garis potong di lembar A4</label><span class="small muted" id="pn-sum"></span></div></div>
        <div id="pn-sel" class="card pn-sel no-print"></div>
        <div id="pn-preview" class="pn-preview"></div>
      </div></div>
      <div id="pn-print" class="hidden"></div>`;
    let photoGet = r => (r && /^data:/.test(r) ? r : null);
    const card = (m, extra) => PC.svg(Object.assign({ school: T.school, title: T.title, event: T.event, greet: T.greet, footer: T.footer, name: m.name, role: m.role, nip: m.nip, photo: photoGet(m.photo), logo: K.logo, showNip: P.showNip }), Object.assign({ theme: P.theme, accent: P.accent, scale: +P.scale || 1, photoScale: +P.photoScale || 1, id: m.id, rolePos: P.rolePos || 'auto', off: P.off || {} }, dims(), extra || {}));
    const chosen = () => P.members.filter(m => m.on !== false);
    const drawThemes = () => {
      const box = $('#pn-themes'); if (!box) return;
      const sample = chosen()[0] || P.members[0] || { id: 'x', name: 'Nama Panitia', role: 'Ketua Panitia' };
      box.innerHTML = Object.keys(PC.THEMES).map(k => `<button class="pn-theme ${P.theme === k ? 'on' : ''}" data-th="${k}" title="${esc(PC.THEMES[k].desc)}"><div class="pn-th-img">${PC.svg({ school: T.school, title: T.title, event: T.event, greet: T.greet, footer: T.footer, name: sample.name, role: sample.role, photo: photoGet(sample.photo), logo: K.logo }, { theme: k, w: 54, h: 86, id: 't' + k })}</div><b>${esc(PC.THEMES[k].name)}</b><small class="pn-th-use">${esc(PC.THEMES[k].desc)}</small></button>`).join('');
      $$('[data-th]', box).forEach(b => b.onclick = () => { P.theme = b.dataset.th; P.accent = ''; const ac = $('#pn-accent'); if (ac) ac.value = PC.THEMES[P.theme].accent; save(); drawThemes(); drawPreview(); });
    };
    let selKey = '';
    const drawSel = () => {
      const box = $('#pn-sel'); if (!box) return;
      $$('#pn-preview [data-drag]').forEach(g => g.classList.toggle('sel', g.dataset.drag === selKey));
      if (!selKey) { box.innerHTML = '<span class="small muted">✋ <b>Klik</b> teks, foto, atau logo di kartu untuk memilihnya, lalu <b>geser</b> atau atur ukurannya. Perubahan berlaku untuk semua kartu.</span>'; return; }
      const v = Object.assign({ x: 0, y: 0, s: 1 }, (P.off || {})[selKey]);
      box.innerHTML = `<div class="btns" style="align-items:center"><b>✏️ ${esc(PC.PARTS[selKey] || selKey)}</b><span class="small muted">geser 1 mm:</span>
        <button class="btn soft sm" data-nd="-1,0" title="Kiri">←</button><button class="btn soft sm" data-nd="0,-1" title="Atas">↑</button><button class="btn soft sm" data-nd="0,1" title="Bawah">↓</button><button class="btn soft sm" data-nd="1,0" title="Kanan">→</button>
        <span class="small muted" style="margin-left:6px">ukuran:</span><button class="btn soft sm" data-ns="-0.1" title="Perkecil">A−</button><b class="small">${Math.round((+v.s || 1) * 100)}%</b><button class="btn soft sm" data-ns="0.1" title="Perbesar">A+</button>
        <button class="btn ghost sm" data-nr title="Kembalikan posisi & ukuran elemen ini">↺</button><button class="btn ghost sm" data-nx title="Selesai">✕</button></div>`;
      const put = f => { const cur = Object.assign({ x: 0, y: 0, s: 1 }, (P.off || {})[selKey]); f(cur); P.off = Object.assign({}, P.off, { [selKey]: cur }); save(); drawPreview(); };
      $$('[data-nd]', box).forEach(b => b.onclick = () => put(c => { const [a, d2] = b.dataset.nd.split(',').map(Number); c.x = +(c.x + a).toFixed(2); c.y = +(c.y + d2).toFixed(2); }));
      $$('[data-ns]', box).forEach(b => b.onclick = () => put(c => { c.s = Math.max(0.4, Math.min(2.5, +((+c.s || 1) + +b.dataset.ns).toFixed(2))); }));
      $('[data-nr]', box).onclick = () => { const o2 = Object.assign({}, P.off); delete o2[selKey]; P.off = o2; save(); drawPreview(); };
      $('[data-nx]', box).onclick = () => { selKey = ''; drawSel(); };
    };
    const drawPreview = () => {
      const box = $('#pn-preview'); if (!box) return;
      const d = dims(), list = chosen();
      box.style.gridTemplateColumns = `repeat(auto-fill, minmax(${d.w > d.h ? 230 : 160}px, 1fr))`;
      $$('.pn-custom').forEach(x => x.classList.toggle('hidden', P.size !== 'custom'));
      const lay = PC.layoutA4(list.length, d.w, d.h);
      $('#pn-sum').textContent = list.length ? `${list.length} kartu · ${d.w}×${d.h} mm · ${lay.per} kartu per A4 → ${lay.pages.length} lembar` : '';
      box.innerHTML = list.length ? list.map(m => `<div class="pn-card"><div class="pn-svg">${card(m)}</div><div class="pn-cap"><span class="small ellipsis">${esc(m.name || '–')}</span><button class="btn ghost sm" data-act="pn-jpg1" data-id="${m.id}" title="Unduh JPG kartu ini">⬇ JPG</button></div></div>`).join('')
        : '<div class="card empty">Tambahkan anggota panitia di kiri: ketik manual, ambil dari akun guru, atau tempel daftar nama.</div>';
      drawSel();
    };
    const drawMembers = () => {
      const box = $('#pn-members'); if (!box) return;
      box.innerHTML = P.members.length ? P.members.map((m, i) => `<div class="pn-mem">
          <input type="checkbox" data-mon="${i}" ${m.on !== false ? 'checked' : ''} title="Ikut dicetak">
          <button class="ph-btn" data-act="pn-photo" data-i="${i}" title="Foto" ${m.photo ? `data-ph="${esc(m.photo)}"` : ''}>📷</button>
          <div class="pn-mem-f"><input data-mf="name" data-i="${i}" value="${esc(m.name)}" placeholder="Nama lengkap"><div class="row" style="gap:6px;margin:0"><input data-mf="role" data-i="${i}" value="${esc(m.role)}" placeholder="Jabatan" list="pn-roles"><input data-mf="nip" data-i="${i}" value="${esc(m.nip || '')}" placeholder="NIP (opsional)"></div></div>
          <div class="pn-mem-b"><button class="btn ghost sm" data-mv="${i}" data-d="-1" ${i ? '' : 'disabled'}>↑</button><button class="btn ghost sm" data-mv="${i}" data-d="1" ${i < P.members.length - 1 ? '' : 'disabled'}>↓</button><button class="btn ghost sm" data-mdel="${i}">🗑</button></div></div>`).join('')
        : '<p class="small muted" style="margin:4px 0">Belum ada anggota.</p>';
      $$('[data-mf]', box).forEach(x => x.oninput = () => { P.members[+x.dataset.i][x.dataset.mf] = x.value; save(); drawPreview(); });
      $$('[data-mon]', box).forEach(x => x.onchange = () => { P.members[+x.dataset.mon].on = x.checked; save(); drawPreview(); });
      $$('[data-mv]', box).forEach(x => x.onclick = () => { const i = +x.dataset.mv, j = i + +x.dataset.d; const t = P.members[i]; P.members[i] = P.members[j]; P.members[j] = t; save(); drawMembers(); drawPreview(); });
      $$('[data-mdel]', box).forEach(x => x.onclick = () => { P.members.splice(+x.dataset.mdel, 1); save(); drawMembers(); drawPreview(); drawThemes(); });
      fillPhotos(box);
    };
    const refreshPhotos = async () => { photoGet = await photoResolver(P.members.map(m => m.photo)); };
    const exportSvgs = async list => { const css = await PC.fontCss(''); return list.map(m => card(m, { fontCss: css })); };
    const busy = async (label, fn) => { const tt = toast(label + '…'); try { await fn(); } catch (e) { toast(e.message || String(e), 'bad'); } };
    const fname = s2 => String(s2 || 'kartu').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'kartu';
    const needList = () => { const l = chosen(); if (!l.length) { toast('Belum ada anggota panitia yang dicentang.', 'bad'); return null; } return l; };
    return {
      html,
      async mount(v) {
        await refreshPhotos();
        drawThemes(); drawMembers(); drawPreview();
        $('#pn-rpos', v).onchange = e => { P.rolePos = e.target.value; P.off = Object.assign({}, P.off, { role: { x: 0, y: 0 } }); save(); drawPreview(); };
        const pv = $('#pn-preview', v);
        pv.addEventListener('pointerdown', e => {
          const g = e.target.closest('[data-drag]'); if (!g) return;
          const sv = g.ownerSVGElement; if (!sv) return;
          e.preventDefault();
          const k = g.dataset.drag, vb = sv.viewBox.baseVal, r = sv.getBoundingClientRect(), sc = vb.width / r.width;
          const base = Object.assign({ x: 0, y: 0 }, (P.off || {})[k]);
          const x0 = e.clientX, y0 = e.clientY;
          // semua kartu ikut bergeser bersamaan agar posisinya seragam
          const groups = $$(`#pn-preview [data-drag="${k}"]`);
          g.setPointerCapture && g.setPointerCapture(e.pointerId);
          document.body.classList.add('pn-dragging');
          const move = ev => { const dx = (ev.clientX - x0) * sc, dy = (ev.clientY - y0) * sc; groups.forEach(gg => gg.setAttribute('transform', `translate(${(base.x * 10 + dx).toFixed(1)} ${(base.y * 10 + dy).toFixed(1)}) ${gg.dataset.sc || ''}`)); };
          const up = ev => {
            window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
            document.body.classList.remove('pn-dragging');
            const dx = (ev.clientX - x0) * sc / 10, dy = (ev.clientY - y0) * sc / 10;
            selKey = k;
            if (Math.abs(dx) + Math.abs(dy) < 0.2) { drawSel(); return; }
            P.off = Object.assign({}, P.off, { [k]: Object.assign({}, base, { x: +(base.x + dx).toFixed(2), y: +(base.y + dy).toFixed(2) }) }); save(); drawPreview();
          };
          window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
        });
        $('#pn-size', v).onchange = e => { P.size = e.target.value; const z = PC.SIZES.find(x => x.id === P.size); if (P.size === 'custom' && z) { $('#pn-w', v).value = P.w = P.w || z.w; $('#pn-h', v).value = P.h = P.h || z.h; } save(); drawPreview(); };
        $('#pn-w', v).oninput = e => { P.w = +e.target.value; save(); drawPreview(); };
        $('#pn-h', v).oninput = e => { P.h = +e.target.value; save(); drawPreview(); };
        $('#pn-scale', v).oninput = e => { P.scale = +e.target.value; save(); drawPreview(); };
        $('#pn-pscale', v).oninput = e => { P.photoScale = +e.target.value; save(); drawPreview(); };
        $('#pn-accent', v).oninput = e => { P.accent = e.target.value; save(); drawPreview(); };
        $('#pn-nip', v).onchange = e => { P.showNip = e.target.checked; save(); drawPreview(); };
        $('#pn-cut', v).onchange = e => { P.cut = e.target.checked; save(); };
        $$('[data-pt]', v).forEach(x => x.oninput = () => { T[x.dataset.pt] = x.value; save(); drawPreview(); clearTimeout(x._t); x._t = setTimeout(drawThemes, 500); });
        const sheet = () => {
          const d = dims(), list = chosen(), lay = PC.layoutA4(list.length, d.w, d.h);
          let el = document.getElementById('print-sheet'); if (!el) { el = document.createElement('div'); el.id = 'print-sheet'; document.body.appendChild(el); }
          el.innerHTML = lay.pages.map(pg => `<div class="pn-page">${pg.map(sl => `<div class="pn-slot ${P.cut ? 'cut' : ''}" style="left:${sl.x}mm;top:${sl.y}mm;width:${d.w}mm;height:${d.h}mm">${card(list[sl.i])}</div>`).join('')}</div>`).join('');
          document.body.classList.add('print-cards');
        };
        const unsheet = () => { const el = document.getElementById('print-sheet'); if (el) el.remove(); document.body.classList.remove('print-cards'); };
        window.__panitiaSheet = sheet;
        window.addEventListener('beforeprint', sheet); window.addEventListener('afterprint', unsheet);
        window.addEventListener('hashchange', () => { unsheet(); window.removeEventListener('beforeprint', sheet); window.removeEventListener('afterprint', unsheet); }, { once: true });
      },
      actions: {
        'pn-offreset': () => { P.off = {}; selKey = ''; save(); drawPreview(); toast('Posisi & ukuran semua elemen dikembalikan.'); },
        'pn-accent0': () => { P.accent = ''; $('#pn-accent').value = PC.THEMES[P.theme].accent; save(); drawPreview(); },
        'pn-add': () => { P.members.push({ id: S.uid('pn'), name: '', role: 'Anggota', nip: '', on: true }); save(); drawMembers(); drawPreview(); const ins = $$('[data-mf=name]'); if (ins.length) ins[ins.length - 1].focus(); },
        'pn-paste': () => {
          const m = modal(`<h2>📋 Tempel Daftar Panitia</h2><p class="small muted" style="margin-top:0">Satu orang per baris: <span class="kbd">Nama | Jabatan | NIP</span> (jabatan & NIP boleh kosong). Bisa juga disalin langsung dari Excel (kolom dipisah tab).</p>
            <textarea id="pn-txt" style="min-height:200px" placeholder="Aco Yaqub, S.Pd. | Ketua Panitia | 199411012024211007\nSiti Aminah, S.Pd | Sekretaris\nMuh. Rais | Pengawas Ruang"></textarea><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="pn-ok">Tambahkan</button></div>`);
          $('#pn-ok', m).onclick = () => {
            const rows = $('#pn-txt', m).value.split('\n').map(l => l.split(/\s*[|\t;]\s*/).map(x => x.trim())).filter(r => r[0]);
            rows.forEach(r => P.members.push({ id: S.uid('pn'), name: r[0], role: r[1] || 'Anggota', nip: (r[2] || '').replace(/^NIP\.?\s*/i, ''), on: true }));
            S.save(); closeModal(); toast(rows.length + ' anggota ditambahkan.'); drawMembers(); drawPreview(); drawThemes();
          };
        },
        'pn-teachers': async () => {
          try {
            const r = await S.api('users'); const have = new Set(P.members.map(m => (m.name || '').toLowerCase()));
            const add = r.users.filter(u => !have.has((u.name || '').toLowerCase()));
            add.forEach(u => P.members.push({ id: S.uid('pn'), name: u.name, role: 'Pengawas Ruang', nip: '', on: true }));
            S.save(); toast(add.length ? add.length + ' guru ditambahkan. Atur jabatannya masing-masing.' : 'Semua akun guru sudah ada di daftar.'); drawMembers(); drawPreview(); drawThemes();
          } catch (e) { toast(e.message, 'bad'); }
        },
        'pn-photos': () => {
          if (!P.members.length) return toast('Tambahkan anggota panitia dulu, baru pasang fotonya.', 'bad');
          photoBulk([{ name: 'Panitia', students: P.members }], async () => { await refreshPhotos(); drawMembers(); drawPreview(); drawThemes(); },
            { title: 'Pasang Foto Panitia', tip: 'Tips: beri nama file sesuai nama atau NIP, mis. <span class="kbd">Aco Yaqub.jpg</span> / <span class="kbd">199411012024211007.jpg</span>. Yang belum cocok bisa dipilih manual.' });
        },
        'pn-photo': el => {
          const m = P.members[+el.dataset.i]; if (!m) return;
          photoOne(el, m, async () => { await refreshPhotos(); drawMembers(); drawPreview(); drawThemes(); });
        },
        'pn-logo': async () => {
          const f = (await pickFiles('image/*'))[0]; if (!f) return;
          const img = new Image(), url = URL.createObjectURL(f);
          img.onload = () => { const k = Math.min(1, 240 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); K.logo = c.toDataURL('image/png'); S.save(); route(); };
          img.src = url;
        },
        'pn-print': () => { if (!needList()) return; window.__panitiaSheet(); window.print(); },
        'pn-jpg1': el => busy('Membuat JPG', async () => { const m = P.members.find(x => x.id === el.dataset.id); const d = dims(); const [sv] = await exportSvgs([m]); const c = await PC.cardCanvas(sv, d.w, d.h, 12); PC.saveBlob(await PC.canvasBlob(c), 'Kartu Panitia - ' + fname(m.name) + '.jpg'); }),
        'pn-jpg': () => { const l = needList(); if (!l) return; busy('Membuat ' + l.length + ' JPG', async () => { const d = dims(), svgs = await exportSvgs(l); for (let i = 0; i < l.length; i++) { const c = await PC.cardCanvas(svgs[i], d.w, d.h, 12); PC.saveBlob(await PC.canvasBlob(c), 'Kartu Panitia - ' + fname(l[i].name) + '.jpg'); await new Promise(r => setTimeout(r, 350)); } toast(l.length + ' file JPG diunduh.'); }); },
        'pn-jpga4': () => { const l = needList(); if (!l) return; busy('Membuat lembar A4', async () => { const d = dims(), svgs = await exportSvgs(l), lay = PC.layoutA4(l.length, d.w, d.h); for (let p = 0; p < lay.pages.length; p++) { const c = await PC.sheetCanvas(svgs, d.w, d.h, lay.pages[p], 8, P.cut); PC.saveBlob(await PC.canvasBlob(c), `Kartu Panitia - lembar ${p + 1}.jpg`); await new Promise(r => setTimeout(r, 350)); } toast(lay.pages.length + ' lembar JPG diunduh.'); }); },
        'pn-pdf': () => { const l = needList(); if (!l) return; busy('Membuat PDF', async () => { const d = dims(), svgs = await exportSvgs(l), lay = PC.layoutA4(l.length, d.w, d.h), pages = []; for (const pg of lay.pages) pages.push({ canvas: await PC.sheetCanvas(svgs, d.w, d.h, pg, 8, P.cut), wmm: 210, hmm: 297 }); PC.saveBlob(PC.pdfFromCanvases(pages), 'Kartu Panitia Ujian (A4).pdf'); toast('PDF siap: ' + pages.length + ' halaman A4.'); }); },
        'pn-pdf1': () => { const l = needList(); if (!l) return; busy('Membuat PDF', async () => { const d = dims(), svgs = await exportSvgs(l), pages = []; for (const sv of svgs) pages.push({ canvas: await PC.cardCanvas(sv, d.w, d.h, 12), wmm: d.w, hmm: d.h }); PC.saveBlob(PC.pdfFromCanvases(pages), 'Kartu Panitia Ujian (per kartu).pdf'); toast('PDF siap: ' + pages.length + ' kartu.'); }); }
      }
    };
  }

  /* ================= Kelas Online (LMS) — sisi guru ================= */
  const LMS_SUBJ_IC = ['📘', '📗', '📙', '📕', '📒', '📓', '🧪', '🌏', '🧮', '🎨', '⚽', '🎵', '💻', '🕌'];
  const lmsSubjIc = id => { const i = st().subjects.findIndex(x => x.id === id); return i < 0 ? '📚' : LMS_SUBJ_IC[i % LMS_SUBJ_IC.length]; };
  const lmsLink = code => location.origin + location.pathname.replace(/[^/]*$/, '') + 'belajar.html?kelas=' + encodeURIComponent(code);
  const lmsCanEdit = it => !it.ownerId || (S.user && (S.user.role === 'admin' || +it.ownerId === +S.user.id));
  const dtLocal = iso => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
  const tglJam = iso => { if (!iso) return ''; const d = new Date(String(iso).replace(' ', 'T')); return isNaN(d) ? '' : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  function viewLms() {
    setTitle('🏫 Kelas Online', 'Materi & tugas untuk semua mapel. Siswa masuk dengan kode kelas lalu belajar dan mengerjakan tugas dari HP');
    renderCtx(false);
    if (S.mode !== 'server') return { html: '<div class="card note warn">Kelas Online membutuhkan mode server (aplikasi dipasang di hosting dengan login guru).</div>' };
    const s = st(); s.lmsItems = s.lmsItems || [];
    if (!s.ui.lmsClass || !S.cls(s.ui.lmsClass)) s.ui.lmsClass = (s.classes[0] || {}).id || '';
    const cls = S.cls(s.ui.lmsClass);
    let sum = { submitted: {}, viewed: {}, activeStudents: {} };
    const subjF = s.ui.lmsSubj || '';
    const html = `
      <div class="card"><div class="field" style="margin:0"><span>Kelas</span><div class="pz-nums">${s.classes.map(c => `<button class="btn ${c.id === s.ui.lmsClass ? '' : 'soft'} sm" data-act="lms-cls" data-id="${c.id}">${esc(c.name)} <small>(${c.students.length})</small></button>`).join('') || '<span class="muted">Belum ada kelas. Tambahkan di menu Kelas, Murid & Mapel.</span>'}</div></div></div>
      ${cls ? `<div class="card lms-access" id="lms-access"></div>` : ''}
      <div class="card"><div class="card-head"><h3>📚 Materi & Tugas ${cls ? '— ' + esc(cls.name) : ''}</h3>
        <div class="btns"><select id="lms-subj" style="max-width:220px"><option value="">Semua mapel</option>${s.subjects.map(x => `<option value="${x.id}" ${subjF === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <button class="btn soft" data-act="lms-new" data-k="materi">＋ Materi</button><button class="btn" data-act="lms-new" data-k="tugas">＋ Tugas</button></div></div>
        <div id="lms-list"></div></div>`;
    const drawAccess = () => {
      const box = $('#lms-access'); if (!box || !cls) return;
      const active = sum.activeStudents[cls.id] || 0;
      if (!cls.lmsCode) { box.innerHTML = `<div class="lms-acc-empty"><div style="font-size:2.4rem">🔑</div><div><h3 style="margin:0 0 4px">Buka kelas online untuk ${esc(cls.name)}</h3><p class="small muted" style="margin:0 0 10px">Buat kode kelas, lalu bagikan ke siswa. Siswa masuk dengan kode kelas, memilih nama, dan memasukkan NIS.</p><button class="btn" data-act="lms-code">🔑 Buat Kode Kelas</button></div></div>`; return; }
      const link = lmsLink(cls.lmsCode);
      box.innerHTML = `<div class="lms-acc"><div><div class="small muted">Kode kelas ${esc(cls.name)}</div><div class="host-code" style="font-size:2.6rem">${esc(cls.lmsCode)}</div>
          <div class="small" style="word-break:break-all">${esc(link)}</div>
          <div class="btns" style="margin-top:10px"><button class="btn soft sm" data-act="lms-copy">🔗 Salin tautan</button><button class="btn ok sm" data-act="lms-wa">💬 Bagikan WhatsApp</button><button class="btn ghost sm" data-act="lms-code" data-reset="1" title="Kode lama tidak berlaku & semua siswa kelas ini keluar">♻ Ganti kode</button></div>
          <p class="small muted" style="margin:8px 0 0">👥 ${active} siswa pernah masuk (30 hari terakhir). Siswa masuk dengan <b>kode kelas + pilih nama + NIS</b>. Siswa hanya melihat materi & tugas yang <b>diterbitkan</b>, tanpa kunci jawaban.</p></div>
        <div class="lms-qr" id="lms-qr"></div></div>`;
      loadQR().then(() => { const q = window.qrcode(0, 'M'); q.addData(link); q.make(); const el = $('#lms-qr'); if (el) el.innerHTML = q.createSvgTag({ cellSize: 3, margin: 2, scalable: true }) + '<small>Pindai untuk masuk</small>'; }).catch(() => {});
    };
    const drawList = () => {
      const box = $('#lms-list'); if (!box) return;
      const items = s.lmsItems.filter(it => (!cls || (it.classIds || []).indexOf(cls.id) >= 0) && (!subjF || it.subjectId === subjF)).slice().sort((a, b) => (b.created || 0) - (a.created || 0));
      const size = it => (it.studentIds && it.studentIds.length) ? it.studentIds.length : (it.classIds || []).reduce((n, id) => n + ((S.cls(id) || { students: [] }).students.length), 0);
      box.innerHTML = items.length ? items.map(it => {
        const sub = S.subj(it.subjectId), n = size(it), done = it.kind === 'tugas' ? (sum.submitted[it.id] || 0) : (sum.viewed[it.id] || 0), qs = it.kind === 'tugas' ? S.qset(it.qsetId) : null;
        const late = it.due && new Date(it.due) < new Date();
        return `<div class="lms-item ${it.published ? '' : 'draft'}"><div class="lms-ic ${it.kind}">${it.kind === 'tugas' ? '📝' : lmsSubjIc(it.subjectId)}</div>
          <div class="lms-body"><div class="lms-t"><b>${esc(it.title || '(tanpa judul)')}</b> ${it.published ? '' : '<span class="pill">Draf</span>'} <span class="pill ${it.kind === 'tugas' ? 'pri' : 'ok'}">${it.kind === 'tugas' ? 'Tugas' : 'Materi'}</span>${it.adaptif ? ` <span class="pill" style="background:color-mix(in srgb,#8b5cf6 18%,transparent);color:#8b5cf6" title="Latihan adaptif ${it.adaptif.n} soal">🧠 Adaptif</span>` : ''}${it.studentIds && it.studentIds.length ? ` <span class="pill warn" title="Hanya untuk murid tertentu">🎯 ${it.studentIds.length} murid</span>` : ''}</div>
            <div class="small muted">${esc(sub ? sub.name : 'Tanpa mapel')} · ${esc((it.classIds || []).map(id => (S.cls(id) || {}).name).filter(Boolean).join(', '))}${it.kind === 'tugas' ? ` · ${qs ? qs.questions.length + ' soal' : '<b style="color:var(--bad)">paket soal hilang</b>'}${it.due ? ' · batas ' + esc(tglJam(it.due)) + (late ? ' (lewat)' : '') : ''}` : ''}${it.ownerName ? ' · ' + esc(it.ownerName) : ''}</div>
            <div class="lms-prog"><div class="bar"><i style="width:${n ? Math.round(done / n * 100) : 0}%"></i></div><span class="small">${done}/${n} ${it.kind === 'tugas' ? 'mengumpulkan' : 'membuka'}</span></div></div>
          <div class="btns lms-act"><button class="btn soft sm" data-act="lms-res" data-id="${it.id}">📊 Hasil</button>${lmsCanEdit(it) ? `<button class="btn ghost sm" data-act="lms-edit" data-id="${it.id}">✏️</button><button class="btn ghost sm" data-act="lms-pub" data-id="${it.id}" title="${it.published ? 'Sembunyikan dari siswa' : 'Terbitkan ke siswa'}">${it.published ? '🙈' : '🚀'}</button><button class="btn ghost sm" data-act="lms-del" data-id="${it.id}">🗑</button>` : ''}</div></div>`;
      }).join('') : `<div class="empty" style="padding:26px 10px"><div style="font-size:2.6rem">🗂️</div><p>Belum ada materi atau tugas${cls ? ' untuk ' + esc(cls.name) : ''}.</p><p class="small muted">Klik <b>＋ Materi</b> untuk bahan bacaan/video, atau <b>＋ Tugas</b> untuk soal dari Bank Soal.</p></div>`;
    };
    const editor = (kind, it) => {
      const isNew = !it; it = it ? JSON.parse(JSON.stringify(it)) : { id: S.uid('lm'), kind, title: '', subjectId: subjF || (s.subjects[0] || {}).id || '', classIds: cls ? [cls.id] : [], published: true, attempts: 1, showScore: true, reveal: 'submit', shuffle: true, images: [], links: [] };
      const qsets = s.questionSets.filter(q => (q.questions || []).length);
      const m = modal(`<h2>${isNew ? (kind === 'tugas' ? '📝 Tugas Baru' : '📘 Materi Baru') : '✏️ Ubah ' + (kind === 'tugas' ? 'Tugas' : 'Materi')}</h2>
        <label class="field"><span>Judul</span><input id="lm-title" value="${esc(it.title)}" placeholder="${kind === 'tugas' ? 'mis. Latihan Pecahan Bab 2' : 'mis. Materi Fotosintesis'}"></label>
        <div class="row"><label class="field"><span>Mata pelajaran</span><select id="lm-subj">${s.subjects.map(x => `<option value="${x.id}" ${it.subjectId === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('') || '<option value="">(belum ada mapel)</option>'}</select></label>
          <label class="field" style="max-width:220px"><span>Status</span><select id="lm-pub"><option value="1" ${it.published ? 'selected' : ''}>🚀 Terbitkan ke siswa</option><option value="" ${it.published ? '' : 'selected'}>📝 Simpan sebagai draf</option></select></label></div>
        <div class="field"><span>Untuk kelas</span><div class="pz-nums">${s.classes.map(c => `<label class="pz-num"><input type="checkbox" value="${c.id}" data-lmc ${(it.classIds || []).indexOf(c.id) >= 0 ? 'checked' : ''}><span style="padding:0 10px">${esc(c.name)}</span></label>`).join('')}</div></div>
        ${kind === 'materi' ? `
          <label class="field"><span>Isi materi <small class="muted">(baris baru = paragraf baru; tabel: <span class="kbd">| a | b |</span>; pecahan: <span class="kbd">1/2</span>)</small></span><textarea id="lm-body" style="min-height:180px">${esc(it.body || '')}</textarea></label>
          <div class="field"><span>Gambar</span><div class="lm-imgs" id="lm-imgs"></div><button class="btn soft sm" id="lm-addimg" style="margin-top:6px">🖼 Tambah gambar</button></div>
          <label class="field"><span>Video YouTube <small class="muted">(opsional)</small></span><input id="lm-yt" value="${esc(it.youtube || '')}" placeholder="https://youtu.be/…"></label>
          <label class="field"><span>Tautan lain <small class="muted">(satu per baris: Judul | https://…, mis. Google Drive / PDF)</small></span><textarea id="lm-links" style="min-height:70px">${esc((it.links || []).map(l => (l.t ? l.t + ' | ' : '') + l.u).join('\n'))}</textarea></label>`
        : `<label class="field"><span>Petunjuk untuk siswa <small class="muted">(opsional)</small></span><textarea id="lm-desc" style="min-height:70px">${esc(it.desc || '')}</textarea></label>
          <label class="field"><span>Soal dari Bank Soal</span><select id="lm-qs">${qsets.map(q => `<option value="${q.id}" ${it.qsetId === q.id ? 'selected' : ''}>${esc(q.title)} — ${q.questions.length} soal</option>`).join('') || '<option value="">(Bank Soal masih kosong)</option>'}</select></label>
          <div class="row"><label class="field"><span>Batas waktu <small class="muted">(opsional)</small></span><input type="datetime-local" id="lm-due" value="${dtLocal(it.due)}"></label>
            <label class="field" style="max-width:150px"><span>Durasi (menit)</span><input type="number" min="0" id="lm-dur" value="${+it.duration || 0}" title="0 = bebas"></label>
            <label class="field" style="max-width:170px"><span>Kesempatan</span><select id="lm-att">${[[1, '1 kali'], [2, '2 kali'], [3, '3 kali'], [0, 'Tak terbatas']].map(([v, l]) => `<option value="${v}" ${+it.attempts === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
          <div class="row"><label class="field"><span>Pembahasan (kunci) untuk siswa</span><select id="lm-rev">${[['submit', 'Setelah mengumpulkan'], ['due', 'Setelah batas waktu lewat'], ['never', 'Tidak ditampilkan']].map(([v, l]) => `<option value="${v}" ${it.reveal === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
            <div class="field" style="justify-content:flex-end"><label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="lm-score" ${it.showScore !== false ? 'checked' : ''}> Tampilkan nilai ke siswa</label>
            <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="lm-shuf" ${it.shuffle ? 'checked' : ''}> Acak urutan soal & pilihan</label>
            <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="lm-lock" ${it.lockAfterDue ? 'checked' : ''}> Tutup setelah batas waktu</label></div></div>
          <label class="field"><span>🛡 Anti-nyontek (siswa tidak boleh keluar dari halaman soal)</span><select id="lm-viol">${[[-1, 'Mati — tugas rumah biasa'], [0, 'Layar penuh, peringatan & catat pelanggaran'], [1, 'Kumpulkan otomatis setelah 1× keluar'], [2, 'Kumpulkan otomatis setelah 2× keluar'], [3, 'Kumpulkan otomatis setelah 3× keluar'], [5, 'Kumpulkan otomatis setelah 5× keluar']].map(([v, l]) => `<option value="${v}" ${(it.maxViol === undefined || it.maxViol === null ? -1 : +it.maxViol) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <div class="lm-ad"><label class="lm-ad-h"><input type="checkbox" id="lm-ad" ${it.adaptif ? 'checked' : ''}><span><b>🧠 Latihan adaptif</b><small>Soal muncul satu per satu. Jawaban benar → soal berikutnya lebih sulit; salah → lebih mudah. Murid langsung tahu benar/salah dan kunci jawabannya. Cocok untuk latihan mandiri & remedial.</small></span></label>
            <div id="lm-ad-o" class="${it.adaptif ? '' : 'hidden'}"><div class="row"><label class="field" style="max-width:220px"><span>Jumlah soal per latihan</span><input type="number" id="lm-adn" min="3" max="50" value="${(it.adaptif || {}).n || 10}"></label>
              <p class="small muted" style="flex:1;align-self:center;margin:0">Nilai = 60% ketepatan + 40% tingkat kesulitan yang dicapai. Hanya soal yang dinilai otomatis yang dipakai (uraian/rekaman dilewati).</p></div>
              <details class="lm-ad-lv"><summary>🎚 Atur tingkat kesulitan soal <small class="muted">(opsional — "Otomatis" memakai data jawaban murid, atau urutan soal)</small></summary><div id="lm-ad-list"></div></details></div></div>`}
        <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="lm-ok">💾 Simpan</button></div>`, { wide: true, noFocus: true });
      const adLvl = Object.assign({}, (it.adaptif || {}).lvl);
      const AD_AUTO = ['pg', 'pgk', 'bs', 'isian', 'angka', 'jodoh', 'urut', 'kelompok', 'seret', 'dropdown', 'titik', 'label'];
      const drawAd = () => {
        const box = $('#lm-ad-list', m); if (!box) return; const q0 = S.qset($('#lm-qs', m).value);
        const list = q0 ? q0.questions.filter(q => AD_AUTO.includes(q.type)) : [];
        box.innerHTML = list.length ? `<div class="lm-ad-rows">${list.map((q, i) => `<div class="lm-ad-row"><span class="lm-ad-n">${i + 1}</span><span class="lm-ad-t">${esc(String(q.text || '').replace(/\[\[|\]\]/g, '').slice(0, 110)) || '(soal bergambar)'}</span>
            <div class="seg lm-ad-seg">${[[0, 'Otomatis'], [1, '🌱 Mudah'], [2, '🌿 Sedang'], [3, '🌳 Sulit']].map(([v, l]) => `<button type="button" class="${(+adLvl[q.id] || 0) === v ? 'on' : ''}" data-adq="${q.id}" data-adv="${v}">${l}</button>`).join('')}</div></div>`).join('')}</div>
            <p class="small muted">${list.length} soal bisa dipakai${q0.questions.length > list.length ? ` · ${q0.questions.length - list.length} soal uraian/rekaman/polling dilewati` : ''}.</p>` : '<p class="small muted">Paket soal ini belum punya soal yang dinilai otomatis.</p>';
        $$('[data-adq]', box).forEach(b => b.onclick = () => { const v = +b.dataset.adv; if (v) adLvl[b.dataset.adq] = v; else delete adLvl[b.dataset.adq]; drawAd(); });
      };
      if (kind === 'tugas') {
        $('#lm-ad', m).onchange = e => { $('#lm-ad-o', m).classList.toggle('hidden', !e.target.checked); if (e.target.checked) drawAd(); };
        $('#lm-qs', m).addEventListener('change', drawAd); if (it.adaptif) drawAd();
      }
      let imgs = (it.images || []).slice();
      const drawImgs = async () => {
        const box = $('#lm-imgs', m); if (!box) return;
        box.innerHTML = imgs.map((r, i) => `<div class="lm-img"><span data-ph="${esc(r)}">🖼</span><button class="btn ghost sm" data-rm="${i}">✕</button></div>`).join('') || '<span class="small muted">Belum ada gambar.</span>';
        $$('[data-rm]', box).forEach(b => b.onclick = () => { imgs.splice(+b.dataset.rm, 1); drawImgs(); });
        await fillPhotos(box);
      };
      if (kind === 'materi') {
        drawImgs();
        $('#lm-addimg', m).onclick = async () => {
          const files = await pickFiles('image/*'); if (!files.length) return;
          for (const f of files) { try { const url = await resizeImage(f, 1400); const r = await S.api('photos', { body: { data: url.length > 590000 ? await resizeImage(f, 1000) : url } }); imgs.push(r.ref); } catch (e) { toast(e.message, 'bad'); } }
          drawImgs();
        };
      }
      $('#lm-ok', m).onclick = () => {
        it.title = $('#lm-title', m).value.trim(); if (!it.title) return toast('Isi judulnya dulu.', 'bad');
        it.subjectId = $('#lm-subj', m).value; it.published = !!$('#lm-pub', m).value;
        it.classIds = $$('[data-lmc]:checked', m).map(x => x.value); if (!it.classIds.length) return toast('Centang minimal satu kelas.', 'bad');
        if (kind === 'materi') {
          it.body = $('#lm-body', m).value; it.youtube = $('#lm-yt', m).value.trim(); it.images = imgs;
          it.links = $('#lm-links', m).value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); const u = p[p.length - 1]; return { t: p.length > 1 ? p[0] : '', u: /^https?:\/\//i.test(u) ? u : 'https://' + u }; });
          if (!it.body.trim() && !it.youtube && !imgs.length && !it.links.length) return toast('Isi materinya: teks, gambar, video, atau tautan.', 'bad');
        } else {
          it.desc = $('#lm-desc', m).value; it.qsetId = $('#lm-qs', m).value; if (!it.qsetId) return toast('Pilih paket soal dari Bank Soal.', 'bad');
          const dv = $('#lm-due', m).value; it.due = dv ? new Date(dv).toISOString() : '';
          it.duration = Math.max(0, +$('#lm-dur', m).value || 0); it.attempts = +$('#lm-att', m).value; it.reveal = $('#lm-rev', m).value;
          it.showScore = $('#lm-score', m).checked; it.shuffle = $('#lm-shuf', m).checked; it.lockAfterDue = $('#lm-lock', m).checked; it.maxViol = +$('#lm-viol', m).value;
          if ($('#lm-ad', m).checked) { const q0 = S.qset(it.qsetId), okN = q0 ? q0.questions.filter(q => AD_AUTO.includes(q.type)).length : 0; if (okN < 3) return toast('Latihan adaptif butuh minimal 3 soal yang dinilai otomatis (PG, benar-salah, isian, dll).', 'bad');
            const lvl = {}; Object.keys(adLvl).forEach(k => { if (q0.questions.some(q => q.id === k)) lvl[k] = adLvl[k]; }); it.adaptif = { n: Math.max(3, Math.min(50, +$('#lm-adn', m).value || 10)), lvl }; } else delete it.adaptif;
        }
        it.updated = Date.now(); if (!it.created) it.created = Date.now();
        const i = s.lmsItems.findIndex(x => x.id === it.id); if (i >= 0) s.lmsItems[i] = it; else s.lmsItems.push(it);
        S.save(); closeModal(); toast(it.published ? 'Tersimpan & terbit untuk siswa.' : 'Tersimpan sebagai draf.'); drawList();
      };
    };
    const results = async it => {
      const m = modal(`<h2>📊 ${esc(it.title)}</h2><div id="lr" class="muted">Memuat…</div><div class="foot"><button class="btn soft" id="lr-xls">⬇ Excel</button><button class="btn" data-close>Tutup</button></div>`, { wide: true });
      let d; try { d = await S.api('lms/hasil/' + encodeURIComponent(it.id)); } catch (e) { $('#lr', m).textContent = e.message; return; }
      const box = $('#lr', m);
      if (it.kind === 'materi') {
        const n = d.rows.filter(r => r.viewed).length;
        box.innerHTML = `<p class="small">${n} dari ${d.rows.length} siswa sudah membuka materi · ${d.rows.filter(r => r.done).length} menandai selesai dipelajari.</p>
          <div class="table-wrap"><table id="lr-t"><thead><tr><th class="num">No</th><th>Nama</th><th>Kelas</th><th>Status</th><th>Dibuka</th></tr></thead><tbody>${d.rows.map((r, i) => `<tr><td class="num">${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.cls)}</td><td>${r.done ? '<span class="pill ok">✔ Selesai</span>' : r.viewed ? '<span class="pill">Dibuka</span>' : '<span class="pill bad">Belum</span>'}</td><td class="small">${esc(tglJam(r.viewed))}</td></tr>`).join('')}</tbody></table></div>`;
      } else {
        const done = d.rows.filter(r => r.work.done.length), avg = done.length ? done.reduce((a, r) => a + (r.work.best || 0), 0) / done.length : 0;
        box.innerHTML = `<p class="small">${done.length} dari ${d.rows.length} siswa sudah mengumpulkan${done.length ? ' · rata-rata nilai terbaik <b>' + fmt(avg, 1) + '</b>' : ''}.</p>
          <div class="table-wrap"><table id="lr-t"><thead><tr><th class="num">No</th><th>Nama</th><th>Kelas</th><th>Status</th><th class="num">Nilai terbaik</th><th class="num">Percobaan</th><th>Terakhir kumpul</th><th></th></tr></thead><tbody>
          ${d.rows.map((r, i) => { const w = r.work, last = w.done[w.done.length - 1]; return `<tr><td class="num">${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.cls)}</td>
            <td>${w.viol ? `<span class="pill bad" title="${w.viol}× keluar dari halaman soal${w.done.some(x => x.auto) ? ' — dikumpulkan otomatis' : ''}">⚠ ${w.viol}${w.done.some(x => x.auto) ? ' ⛔' : ''}</span> ` : ''}${w.done.length ? (last && last.needsReview ? '<span class="pill warn">Perlu koreksi</span>' : '<span class="pill ok">Selesai</span>') : w.open ? '<span class="pill pri">Mengerjakan</span>' : '<span class="pill bad">Belum</span>'}</td>
            <td class="num"><b>${w.best === null ? '–' : fmt(w.best, 1)}</b></td><td class="num">${w.done.length}</td><td class="small">${esc(tglJam(last && last.at))}</td>
            <td class="btns">${w.done.map(x => `<button class="btn ghost sm" data-ans="${esc(r.id)}" data-att="${x.attempt}" data-n="${esc(r.name)}" title="Lihat jawaban percobaan ${x.attempt}">👁 ${x.attempt}</button>`).join('')}${w.done.length || w.open ? `<button class="btn ghost sm" data-redo="${esc(r.id)}" data-n="${esc(r.name)}" title="Hapus jawaban agar siswa bisa mengerjakan ulang">↺</button>` : ''}</td></tr>`; }).join('')}
          </tbody></table></div>`;
        $$('[data-ans]', box).forEach(b => b.onclick = async () => {
          const qs = S.qset(it.qsetId); if (!qs) return toast('Paket soal tidak ditemukan.', 'bad');
          try {
            const a = await S.api('lms/jawaban?item=' + encodeURIComponent(it.id) + '&student=' + encodeURIComponent(b.dataset.ans) + '&attempt=' + b.dataset.att);
            const det = {}; ((a.result && a.result.detail) || []).forEach(x => { det[x.id] = x; });
            const sm = modal(`<h2>Jawaban ${esc(b.dataset.n)} · percobaan ${b.dataset.att}</h2><p class="small">Nilai <b>${a.score === null ? '–' : fmt(a.score, 1)}</b> · dikumpulkan ${esc(tglJam(a.at))}</p>
              ${a.result && a.result.adaptif ? `<p class="small">🧠 Latihan adaptif · tingkat akhir <b>${esc(a.result.adaptif.tingkat)}</b> · ${((a.result.detail) || []).filter(x => x.status === 'benar').length} dari ${((a.result.detail) || []).length} soal benar</p>` : ''}
              ${(it.adaptif && a.result ? (a.result.detail || []).map(x => qs.questions.find(q => q.id === x.id)).filter(Boolean) : qs.questions).map((q, i) => { const x = det[q.id] || {}; return `<div class="card" style="margin-bottom:8px"><div class="small muted">No. ${i + 1} · ${esc(x.status || '')} · ${fmt(x.got || 0, 1)}/${fmt(x.pts || 0, 1)}</div><div>${QT.rich(q.text, q)}</div><div style="margin-top:6px"><b>Jawaban:</b> ${QT.answerHTML(q, (a.answers || {})[q.id])}</div><div class="small muted"><b>Kunci:</b> ${esc(QT.keyText(q))}</div></div>`; }).join('')}
              <div class="foot"><button class="btn" data-close>Tutup</button></div>`, { wide: true });
            fillPhotos(sm);
          } catch (e) { toast(e.message, 'bad'); }
        });
        $$('[data-redo]', box).forEach(b => b.onclick = async () => {
          if (!await confirmBox(`Hapus semua jawaban <b>${esc(b.dataset.n)}</b> untuk tugas ini supaya bisa mengerjakan ulang?`, 'Ulangi')) return;
          try { await S.api('lms/ulang', { body: { itemId: it.id, studentId: b.dataset.redo } }); toast('Siswa bisa mengerjakan ulang.'); closeModal(); results(it); } catch (e) { toast(e.message, 'bad'); }
        });
      }
      $('#lr-xls', m).onclick = () => exportTable($('#lr-t', m), (it.kind === 'tugas' ? 'Tugas_' : 'Materi_') + it.title.replace(/[^\w\s-]/g, ''));
    };
    const findIt = id => s.lmsItems.find(x => x.id === id);
    return {
      html,
      async mount(v) {
        drawList(); drawAccess();
        $('#lms-subj', v).onchange = e => { s.ui.lmsSubj = e.target.value; S.save(); route(); };
        try { sum = await S.api('lms/ringkasan'); drawList(); drawAccess(); } catch (e) { /* abaikan */ }
      },
      actions: {
        'lms-cls': el => { s.ui.lmsClass = el.dataset.id; S.save(); route(); },
        'lms-code': async el => {
          if (el.dataset.reset && !await confirmBox('Ganti kode kelas? Kode lama tidak berlaku dan <b>semua siswa kelas ini harus masuk lagi</b> dengan kode baru.', 'Ganti Kode')) return;
          try { const r = await S.api('lms/kode-kelas', { body: { classId: cls.id, reset: !!el.dataset.reset } }); cls.lmsCode = r.code; S.save(); toast('Kode kelas: ' + r.code); drawAccess(); } catch (e) { toast(e.message, 'bad'); }
        },
        'lms-copy': () => { const t = lmsLink(cls.lmsCode); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Tautan disalin.'), () => prompt('Salin tautan ini:', t)); },
        'lms-wa': () => window.open('https://wa.me/?text=' + encodeURIComponent(`Kelas Online ${cls.name}\nBuka: ${lmsLink(cls.lmsCode)}\nKode kelas: ${cls.lmsCode}\nMasuk dengan memilih nama lalu isi NIS.`), '_blank'),
        'lms-new': el => { if (!s.classes.length) return toast('Buat kelas dulu di menu Kelas, Murid & Mapel.', 'bad'); editor(el.dataset.k, null); },
        'lms-edit': el => { const it = findIt(el.dataset.id); if (it) editor(it.kind, it); },
        'lms-pub': el => { const it = findIt(el.dataset.id); if (!it) return; it.published = !it.published; S.save(); toast(it.published ? 'Terbit untuk siswa.' : 'Disembunyikan dari siswa.'); drawList(); },
        'lms-del': async el => { const it = findIt(el.dataset.id); if (!it || !await confirmBox(`Hapus <b>${esc(it.title)}</b>? Siswa tidak bisa melihatnya lagi.`, 'Hapus')) return; s.lmsItems = s.lmsItems.filter(x => x !== it); S.save(); drawList(); },
        'lms-res': el => { const it = findIt(el.dataset.id); if (it) results(it); }
      }
    };
  }

  /* ================= Ujian berjalan & riwayat ================= */
  let monitorPoll = null, monitorFilter = 'all';
  /* ===== Papan peringkat langsung ujian token: urutan murid yang sedang mengerjakan, bisa ditonton / ditayangkan ===== */
  let livePoll = null;
  const lbPref = { show: localStorage.getItem('lb-show') !== '0', sound: localStorage.getItem('lb-sound') === '1' };
  function viewLiveBoard(idStr) {
    const ids = String(idStr).split(',').filter(Boolean);
    setTitle('🏆 Peringkat Langsung', 'Urutan murid saat mengerjakan ujian — diperbarui otomatis tiap 3 detik, cocok ditayangkan di proyektor');
    renderCtx(false);
    let last = null, prevRank = {}, prevDone = {};
    const out = {
      html: `<div class="lb-wrap" id="lb">
        <div class="lb-top">
          <div class="lb-title"><div class="lb-live"><i></i>LANGSUNG</div><h2 id="lb-h">Memuat…</h2><div class="small muted" id="lb-sub"></div></div>
          <div class="lb-tools no-print">
            <label class="lb-sw" title="Matikan untuk ditayangkan ke murid tanpa memperlihatkan nilai"><input type="checkbox" id="lb-show" ${lbPref.show ? 'checked' : ''}><span></span> Tampilkan poin</label>
            <label class="lb-sw" title="Bunyi singkat saat ada murid selesai"><input type="checkbox" id="lb-snd" ${lbPref.sound ? 'checked' : ''}><span></span> Bunyi</label>
            <button class="btn soft sm" id="lb-fs">⛶ Layar penuh</button>
            <a class="btn ghost sm" href="#/pantau">← Ujian Berjalan</a>
          </div>
        </div>
        <div class="lb-stats" id="lb-stats"></div>
        <div class="lb-list" id="lb-list"><div class="muted" style="padding:30px;text-align:center">Memuat peringkat…</div></div>
        <p class="small muted lb-foot">Urutan: bila <b>Tampilkan poin</b> aktif, murid diurutkan menurut <b>poin sementara</b> (jawaban benar sejauh ini), lalu jumlah soal terjawab. Bila dimatikan (untuk ditayangkan ke murid), urutan menurut <b>siapa selesai lebih dulu</b> lalu <b>jumlah soal terjawab</b> — nilai tidak terlihat. Soal uraian dinilai setelah dikoreksi.</p>
      </div>`,
      async mount(v) {
        const load = async () => {
          if (!$('#lb-list')) return;
          let d; try { d = await S.api('exam-live', { body: { assessmentIds: ids } }); } catch (e) { $('#lb-list').innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
          last = d; draw(d);
        };
        $('#lb-show', v).onchange = e => { lbPref.show = e.target.checked; localStorage.setItem('lb-show', lbPref.show ? '1' : '0'); if (last) draw(last); };
        $('#lb-snd', v).onchange = e => { lbPref.sound = e.target.checked; localStorage.setItem('lb-sound', lbPref.sound ? '1' : '0'); };
        $('#lb-fs', v).onclick = () => {
          const on = !document.body.classList.contains('lb-full'); document.body.classList.toggle('lb-full', on);
          try { if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); else if (!on && document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* */ }
          $('#lb-fs').textContent = on ? '✕ Keluar layar penuh' : '⛶ Layar penuh';
        };
        document.onfullscreenchange = () => { if (!document.fullscreenElement && document.body.classList.contains('lb-full')) { document.body.classList.remove('lb-full'); const b = $('#lb-fs'); if (b) b.textContent = '⛶ Layar penuh'; } };
        await load();
        clearInterval(livePoll); livePoll = setInterval(load, 3000);
      }
    };
    const mmss = ms => { if (ms === null || ms === undefined || ms < 0) return '–'; const t = Math.floor(ms / 1000); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
    const beep = () => { try { const c = new (window.AudioContext || window.webkitAudioContext)(); [660, 880].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(.0001, c.currentTime + i * .12); g.gain.exponentialRampToValueAtTime(.18, c.currentTime + i * .12 + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + i * .12 + .18); o.connect(g).connect(c.destination); o.start(c.currentTime + i * .12); o.stop(c.currentTime + i * .12 + .2); }); setTimeout(() => c.close(), 800); } catch (e) { /* */ } };
    function draw(d) {
      const show = lbPref.show, nq = d.questions || 0, now = d.now || Date.now();
      const W = { selesai: 0, mengerjakan: 0, menunggu: 1, belum: 2 };
      // poin disembunyikan (ditayangkan ke murid) → urut menurut kemajuan saja, agar nilai tidak tertebak dari urutan
      const list = d.students.slice().sort((a, b) => (W[a.status] - W[b.status]) || (show ? 0 : ((b.status === 'selesai') - (a.status === 'selesai')) || (a.status === 'selesai' && b.status === 'selesai' ? (a.doneMs || 0) - (b.doneMs || 0) : 0)) || (show ? (b.score || 0) - (a.score || 0) : 0) || (b.answered - a.answered) || ((a.status === 'selesai' ? (a.duration || 1e9) : 1e9) - (b.status === 'selesai' ? (b.duration || 1e9) : 1e9)) || String(a.name).localeCompare(String(b.name)));
      const active = list.filter(x => x.status === 'selesai' || x.status === 'mengerjakan');
      const cnt = k => list.filter(x => x.status === k).length;
      $('#lb-h').textContent = d.title || 'Ujian';
      const classes = [...new Set(list.map(x => x.cls).filter(Boolean))];
      $('#lb-sub').innerHTML = `${d.code ? `Token <b>${esc(d.code)}</b> · ` : '<span class="pill">ujian ditutup</span> · '}${nq} soal${d.duration ? ' · ' + d.duration + ' menit' : ''}${classes.length ? ' · 🏫 ' + esc(classes.join(', ')) : ''}`;
      const avgArr = active.filter(x => x.score !== null && x.score !== undefined);
      $('#lb-stats').innerHTML = [['🟢', cnt('mengerjakan'), 'sedang mengerjakan'], ['✅', cnt('selesai'), 'selesai'], ['⏳', cnt('menunggu'), 'menunggu'], ['💤', cnt('belum'), 'belum masuk']]
        .concat(show && avgArr.length ? [['📈', fmt(avgArr.reduce((t, x) => t + x.score, 0) / avgArr.length, 1), 'rata-rata poin']] : [])
        .map(([i, n, l]) => `<div class="lb-stat"><span>${i}</span><b>${n}</b><small>${l}</small></div>`).join('');
      // FLIP: catat posisi lama
      const box = $('#lb-list'); const old = {}; $$('.lb-row', box).forEach(el => { old[el.dataset.id] = el.getBoundingClientRect().top; });
      let rank = 0; const medal = ['🥇', '🥈', '🥉'];
      let newDone = false;
      box.innerHTML = list.map(x => {
        const ranked = x.status === 'selesai' || x.status === 'mengerjakan'; if (ranked) rank++;
        const pct = nq ? Math.round(x.answered / nq * 100) : 0;
        const up = ranked && prevRank[x.id] && prevRank[x.id] > rank;
        if (x.status === 'selesai' && prevDone[x.id] === false) newDone = true;
        const chip = x.status === 'mengerjakan' ? `<span class="lb-chip work"><i></i>Mengerjakan · ${mmss(now - x.startedMs)}</span>`
          : x.status === 'selesai' ? `<span class="lb-chip done">✅ Selesai${x.duration ? ' · ' + mmss(x.duration * 1000) : ''}${x.auto ? ' · otomatis' : ''}</span>`
          : x.status === 'menunggu' ? '<span class="lb-chip wait">⏳ Menunggu</span>' : '<span class="lb-chip off">Belum masuk</span>';
        return `<div class="lb-row ${x.status} ${ranked && rank <= 3 ? 'top' + rank : ''} ${up ? 'up' : ''}" data-id="${esc(x.id)}">
          <div class="lb-rank">${ranked ? (rank <= 3 ? `<span class="lb-medal">${medal[rank - 1]}</span>` : rank) : '–'}</div>
          <div class="lb-av" style="--h2:${[...String(x.name)].reduce((t, c) => t + c.charCodeAt(0), 0) % 360}">${esc(String(x.name).trim().charAt(0).toUpperCase() || '?')}</div>
          <div class="lb-who"><b>${esc(x.name)}</b>${up ? '<span class="lb-upi">▲</span>' : ''}<div class="lb-meta">${chip}${x.violations ? `<span class="lb-chip bad">⚠ ${x.violations}× keluar</span>` : ''}${x.needsReview ? '<span class="lb-chip wait">✍ uraian dikoreksi</span>' : ''}</div></div>
          <div class="lb-prog"><div class="lb-bar"><i style="width:${pct}%"></i></div><small>${x.answered}/${nq} terjawab${show && ranked ? ` · ${x.correct} benar` : ''}</small></div>
          <div class="lb-score">${show && ranked && x.score !== null && x.score !== undefined ? `<b>${fmt(x.score, x.score % 1 ? 1 : 0)}</b><small>poin</small>` : ranked ? `<b>${pct}%</b><small>terjawab</small>` : ''}</div>
        </div>`;
      }).join('') || '<div class="card empty">Belum ada murid di kelas ini.</div>';
      // FLIP: animasikan perpindahan urutan
      $$('.lb-row', box).forEach(el => { const o = old[el.dataset.id]; if (o === undefined) return; const dy = o - el.getBoundingClientRect().top; if (!dy) return; el.style.transform = `translateY(${dy}px)`; el.style.transition = 'none'; requestAnimationFrame(() => { el.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1)'; el.style.transform = ''; }); });
      rank = 0; prevRank = {}; list.forEach(x => { if (x.status === 'selesai' || x.status === 'mengerjakan') prevRank[x.id] = ++rank; });
      list.forEach(x => { prevDone[x.id] = x.status === 'selesai'; });
      if (newDone && lbPref.sound) beep();
    }
    return out;
  }
  const sinceText = t => { if (!t) return ''; const d = (Date.now() - new Date(String(t).replace(' ', 'T')).getTime()) / 60000; return d < 1 ? 'baru saja' : d < 60 ? Math.floor(d) + ' menit lalu' : d < 1440 ? Math.floor(d / 60) + ' jam lalu' : tgl(t); };
  function viewMonitor() {
    setTitle('📡 Ujian Berjalan & Riwayat', 'Pantau semua ujian & kuis yang sedang berlangsung di sekolah — diperbarui otomatis');
    renderCtx(false);
    const out = {
      html: `<div class="btns no-print" style="margin-bottom:12px"><div class="tabs" style="margin:0"><button class="${monitorFilter === 'all' ? 'on' : ''}" data-act="mf" data-f="all">Semua guru</button><button class="${monitorFilter === 'mine' ? 'on' : ''}" data-act="mf" data-f="mine">Milik saya</button></div>
        <span class="small muted" id="mon-upd" style="margin-left:auto"></span><button class="btn ghost sm" data-act="mrefresh">🔄 Muat ulang</button></div><div id="mon" class="muted">Memuat…</div>`,
      async mount(v) {
        const load = async () => {
          const box = $('#mon'); if (!box) return;
          let d; try { d = await S.api('monitor'); } catch (e) { box.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
          out.data = d; draw(d);
          const u = $('#mon-upd'); if (u) u.textContent = 'Diperbarui ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        };
        out.load = load;
        await load();
        clearInterval(monitorPoll); monitorPoll = setInterval(load, 8000);
      },
      actions: {
        mf: el => { monitorFilter = el.dataset.f; route(); },
        mrefresh: () => out.load && out.load(),
        'mon-end': async el => {
          if (!await confirmBox('Akhiri kuis/ujian ini sekarang? Lembar yang belum dikumpulkan akan dikumpulkan otomatis.', 'Akhiri')) return;
          try { await S.api('games/' + el.dataset.id + '/end', { body: {} }); toast('Diakhiri.'); out.load(); } catch (e) { toast(e.message, 'bad'); }
        },
        'mon-close': async el => {
          const a = S.asm(el.dataset.id); if (!a) return toast('Asesmen tidak ditemukan. Muat ulang halaman.', 'bad');
          if (!canEditAsm(a)) return toast('Hanya pembuat atau admin sekolah yang bisa menutup ujian ini.', 'bad');
          const ids = linkedAsm(a).filter(x => canEditAsm(x)).map(x => x.id);
          let dry = { count: 0, students: [] }; try { dry = await S.api('exam-close', { body: { assessmentIds: ids, dry: true } }); } catch (e) { /* */ }
          if (!await confirmBox(dry.count ? `Tutup ujian token <b>${esc(a.examCode)}</b>?<br><b>${dry.count} murid masih mengerjakan</b> (${dry.students.map(x => esc(x.name)).join(', ')}) — jawaban terakhir mereka akan <b>dikumpulkan & dinilai otomatis</b>.` : `Tutup ujian token <b>${esc(a.examCode)}</b>? Murid tidak bisa masuk lagi.`, dry.count ? '⏹ Tutup & Kumpulkan' : 'Tutup')) return;
          let done = { count: 0 }; if (dry.count) { try { done = await S.api('exam-close', { body: { assessmentIds: ids } }); } catch (e) { return toast(e.message, 'bad'); } }
          linkedAsm(a).forEach(x => { if (canEditAsm(x)) x.examOpen = false; }); S.save(); await S.flush(); toast(done.count ? `Ujian ditutup. ${done.count} jawaban dikumpulkan otomatis.` : 'Ujian ditutup.'); out.load();
        }
      }
    };
    function draw(d) {
      const mine = x => monitorFilter !== 'mine' || +x.ownerId === +S.user.id;
      const games = d.games.filter(mine), tokens = d.tokens.filter(mine);
      // ujian token yang berbagi token digabung jadi satu kartu
      const tokGroups = []; const seen = {};
      tokens.forEach(t => { const k = t.open && t.linkId ? 'L' + t.linkId : 'A' + t.id; if (seen[k]) { const g = seen[k]; g.classes = g.classes.concat(t.classes); g.expected += t.expected; g.finished += t.finished; g.ids.push(t.id); if (t.firstAt && (!g.firstAt || t.firstAt < g.firstAt)) g.firstAt = t.firstAt; if (t.lastAt && (!g.lastAt || t.lastAt > g.lastAt)) g.lastAt = t.lastAt; if (t.avg !== null) { g._s += t.avg * t.finished; g._n += t.finished; } return; } const g = Object.assign({}, t, { ids: [t.id], _s: t.avg !== null ? t.avg * t.finished : 0, _n: t.avg !== null ? t.finished : 0 }); seen[k] = g; tokGroups.push(g); });
      tokGroups.forEach(g => { g.avg = g._n ? Math.round(g._s / g._n * 10) / 10 : null; });
      const live = games.filter(g => g.status !== 'ended').concat(tokGroups.filter(t => t.open));
      const hist = games.filter(g => g.status === 'ended').concat(tokGroups.filter(t => !t.open)).sort((a, b) => String(b.endedAt || b.lastAt || b.createdAt).localeCompare(String(a.endedAt || a.lastAt || a.createdAt)));
      const kindPill = x => x.kind === 'token' ? '<span class="pill pri">🔑 Ujian Token</span>' : x.mode === 'exam' ? '<span class="pill pri">📝 Mode Ujian</span>' : '<span class="pill ok">🎮 Permainan</span>';
      const card = x => {
        const total = x.expected || x.players || 0, done = x.finished, pct = total ? Math.min(100, Math.round(done / total * 100)) : 0;
        const status = x.kind === 'token' ? '● Token dibuka' : x.status === 'lobby' ? '⏳ Menunggu dimulai' : '● Berlangsung';
        const stale = x.kind !== 'token' && (Date.now() - new Date(String(x.startedAt || x.createdAt).replace(' ', 'T')).getTime()) > 86400000;
        return `<div class="card mon-card"><div class="card-head"><h3>${esc(x.title)}</h3><span class="pill ${x.status === 'lobby' ? 'warn' : 'ok'} mon-live">${status}</span></div>
          <div class="btns" style="gap:6px;margin-bottom:8px">${stale ? '<span class="pill warn" title="Mungkin lupa diakhiri">⚠ lebih dari sehari</span>' : ''}${kindPill(x)}${x.classes.length ? `<span class="pill">🏫 ${x.classes.map(esc).join(', ')}</span>` : '<span class="pill">nama bebas</span>'}<span class="pill">${x.kind === 'token' ? 'Token' : 'Kode'} <b>${esc(x.code)}</b></span>${x.owner ? `<span class="pill">👤 ${esc(x.owner)}</span>` : ''}</div>
          <div class="mon-stats"><div><b>${x.kind === 'token' ? done : x.players}</b><small>${x.kind === 'token' ? 'mengumpulkan' : 'bergabung'}</small></div>${x.kind === 'token' ? '' : `<div><b>${x.working}</b><small>${x.mode === 'exam' ? 'sedang mengerjakan' : 'bermain'}</small></div><div><b>${done}</b><small>selesai</small></div>`}<div><b>${total || '–'}</b><small>${x.expected ? 'murid di kelas' : 'peserta'}</small></div>${x.violations ? `<div><b style="color:var(--bad)">${x.violations}</b><small>pelanggaran</small></div>` : ''}${x.avg !== null && x.avg !== undefined ? `<div><b>${fmt(x.avg, x.kind !== 'token' && x.mode === 'game' ? 0 : 1)}</b><small>${x.kind !== 'token' && x.mode === 'game' ? 'rata-rata poin' : 'rata-rata nilai'}</small></div>` : ''}</div>
          <div class="bar" style="margin:8px 0"><i style="width:${pct}%"></i></div>
          <div class="small muted">${x.kind === 'token' ? (x.firstAt ? 'Pengumpulan pertama ' + sinceText(x.firstAt) : 'Belum ada yang mengumpulkan') : x.startedAt ? 'Dimulai ' + sinceText(x.startedAt) : 'Dibuat ' + sinceText(x.createdAt)}${x.duration ? ' · durasi ' + x.duration + ' menit' : ''}</div>
          <div class="btns" style="margin-top:10px">${x.kind === 'token' ? `<a class="btn sm lb-cta" href="#/pantau/live/${x.ids.join(',')}">🏆 Peringkat Langsung</a><a class="btn soft sm" href="#/asesmen/${x.type}/${x.id}">👁 Nilai & Token</a><button class="btn danger sm" data-act="mon-close" data-id="${esc(x.id)}">■ Tutup Ujian</button>` : `<a class="btn sm" href="#/kuis/${x.id}">👁 Buka Layar ${x.mode === 'exam' ? 'Pengawas' : 'Kuis'}</a>${+x.ownerId === +S.user.id || S.user.role === 'admin' ? `<button class="btn danger sm" data-act="mon-end" data-id="${x.id}">■ Akhiri</button>` : ''}`}</div></div>`;
      };
      const row = x => `<tr><td class="small">${x.kind === 'token' ? (x.lastAt ? tgl(x.lastAt) : '–') : tgl(x.endedAt || x.createdAt)}</td><td><b>${esc(x.title)}</b></td><td>${kindPill(x)}</td><td>${x.classes.map(esc).join(', ') || '<span class="muted">nama bebas</span>'}</td>
        <td class="num">${x.finished}${x.expected ? '/' + x.expected : ''}</td><td class="num">${x.avg !== null && x.avg !== undefined ? fmt(x.avg, x.kind !== 'token' && x.mode === 'game' ? 0 : 1) + (x.kind !== 'token' && x.mode === 'game' ? ' poin' : '') : '–'}</td><td class="small">${esc(x.owner || '')}</td>
        <td><a class="btn ghost sm" href="#/hasil/${x.kind === 'token' ? 'a' : 'g'}/${x.id}">📊 Laporan</a></td></tr>`;
      $('#mon').innerHTML = `<div class="grid g4 mon-top">
          <div class="card stat"><div class="num">${live.length}</div><div class="lbl">ujian/kuis berjalan</div></div>
          <div class="card stat"><div class="num">${live.reduce((t, x) => t + (x.kind === 'token' ? 0 : x.working || 0), 0)}</div><div class="lbl">murid sedang mengerjakan</div></div>
          <div class="card stat"><div class="num">${live.reduce((t, x) => t + (x.finished || 0), 0)}</div><div class="lbl">sudah selesai</div></div>
          <div class="card stat"><div class="num">${hist.length}</div><div class="lbl">riwayat</div></div></div>
        <h2 style="margin:18px 0 10px">● Sedang berjalan</h2>
        ${live.length ? `<div class="grid auto">${live.map(card).join('')}</div>` : '<div class="card empty"><div class="big">😴</div>Tidak ada ujian atau kuis yang sedang berjalan. Buat dari menu <a href="#/kuis">Kuis Seru</a> atau buka token di halaman asesmen.</div>'}
        <h2 style="margin:22px 0 10px">🕘 Riwayat</h2>
        ${hist.length ? `<div class="card"><div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Judul</th><th>Jenis</th><th>Kelas</th><th class="num">Selesai</th><th class="num">Rata-rata</th><th>Guru</th><th></th></tr></thead><tbody>${hist.map(row).join('')}</tbody></table></div></div>` : '<div class="card empty">Belum ada riwayat ujian.</div>'}`;
    }
    return out;
  }

  /* ================= Panel Pemilik Platform ================= */
  function viewOwner(tab) {
    tab = tab || 'sekolah';
    setTitle('👑 Panel Pemilik', 'Kelola sekolah pelanggan, pembayaran, harga, dan rekening');
    renderCtx(false);
    const out = {
      html: `<div class="tabs"><button class="${tab === 'sekolah' ? 'on' : ''}" data-act="tab" data-t="sekolah">🏫 Sekolah</button><button class="${tab === 'bayar' ? 'on' : ''}" data-act="tab" data-t="bayar">💸 Pembayaran <span id="pend-badge"></span></button><button class="${tab === 'statistik' ? 'on' : ''}" data-act="tab" data-t="statistik">📊 Statistik</button><button class="${tab === 'komunitas' ? 'on' : ''}" data-act="tab" data-t="komunitas">🌐 Komunitas</button><button class="${tab === 'atur' ? 'on' : ''}" data-act="tab" data-t="atur">⚙️ Harga & Rekening</button></div><div id="owner" class="muted">Memuat…</div>`,
      async mount(v) {
        let d;
        try { d = await S.api('owner/overview'); } catch (e) { $('#owner', v).innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
        out.data = d;
        if (d.pending) $('#pend-badge', v).innerHTML = `<span class="pill bad">${d.pending}</span>`;
        const box = $('#owner', v);
        if (tab === 'sekolah') {
          const act = d.tenants.filter(t => t.active).length;
          box.innerHTML = `<div class="grid g4">
            <div class="card stat tilt"><div class="blob"><span>🏫</span></div><div class="z1"><div class="num">${d.tenants.length}</div><div class="lbl">Sekolah terdaftar</div></div></div>
            <div class="card stat tilt"><div class="blob"><span>✅</span></div><div class="z1"><div class="num">${act}</div><div class="lbl">Pelanggan aktif</div></div></div>
            <div class="card stat tilt"><div class="blob"><span>💰</span></div><div class="z1"><div class="num" style="font-size:1.5rem">${rupiah(d.revenueMonth)}</div><div class="lbl">Pendapatan bulan ini</div></div></div>
            <div class="card stat tilt"><div class="blob"><span>📈</span></div><div class="z1"><div class="num" style="font-size:1.5rem">${rupiah(d.revenue)}</div><div class="lbl">Total pendapatan</div></div></div></div>
            <div class="card" style="margin-top:18px"><div class="card-head"><h3>Daftar Pelanggan</h3><input id="t-q" placeholder="Cari guru / sekolah / email…" style="max-width:260px"></div>
            <p class="small muted" style="margin-top:0">Sejak v5.31 setiap guru berlangganan sendiri (1 akun = 1 guru = 1 mapel). Baris bertanda <span class="pill warn">Sekolah</span> adalah data lama berisi beberapa guru — buka <b>Kelola</b> → <b>✂ Pisahkan jadi akun guru</b> agar tiap guru punya langganan & data sendiri (data asli tetap disimpan sebagai arsip).</p>
            <div class="table-wrap"><table id="t-table"><thead><tr><th>Pelanggan</th><th>Kontak</th><th>Status</th><th>Aktif sampai</th><th class="num">Guru</th><th class="num">Murid</th><th class="num">Asesmen</th><th class="num">Pendapatan</th><th></th></tr></thead><tbody>
            ${d.tenants.map(t => `<tr data-q="${esc((t.name + ' ' + (t.school || '') + ' ' + (t.contactEmail || '') + ' ' + (t.contactName || '')).toLowerCase())}"><td><b>${esc(t.name)}</b> ${t.kind === 'guru' ? '<span class="pill ok">Guru</span>' : t.kind === 'arsip' ? '<span class="pill">Arsip</span>' : '<span class="pill warn">Sekolah</span>'}<div class="small muted">${t.school ? '🏫 ' + esc(t.school) + ' · ' : ''}${t.mapelNames && t.mapelNames.length ? '📚 ' + esc(t.mapelNames.join(', ')) + ' · ' : ''}Daftar ${tgl(t.createdAt)}</div></td>
              <td class="small">${esc(t.contactName || '')}<br>${esc(t.contactEmail || '')}${t.contactPhone ? `<br><a target="_blank" href="https://wa.me/${esc(t.contactPhone.replace(/^0/, '62').replace(/\D/g, ''))}">${esc(t.contactPhone)}</a>` : ''}</td>
              <td><span class="sub-badge ${t.active ? t.status : 'expired'}">${subLabel(t)}</span></td><td class="small">${t.status === 'unlimited' ? '∞' : tgl(t.paidUntil)}</td>
              <td class="num">${t.users}</td><td class="num">${t.students}</td><td class="num">${t.assessments}</td><td class="num">${rupiah(t.revenue)}</td>
              <td class="btns" style="flex-wrap:nowrap"><button class="btn soft sm" data-act="manage" data-id="${t.id}">Kelola</button><button class="btn ghost sm" data-act="people" data-id="${t.id}" title="Akun guru, mapel, pemisahan">👥</button></td></tr>`).join('')}
            </tbody></table></div></div>`;
          box.insertAdjacentHTML('beforeend', '<div class="card" id="og-card" style="margin-top:18px"><p class="muted small" style="margin:0">Memuat paket sekolah…</p></div>');
          drawOwnerGrup(d);
          $('#t-q', box).oninput = e => { const f = e.target.value.toLowerCase(); $$('#t-table tbody tr', box).forEach(tr => { tr.style.display = !f || tr.dataset.q.includes(f) ? '' : 'none'; }); };
        } else if (tab === 'statistik') {
          drawStatistik(box);
        } else if (tab === 'komunitas') {
          drawOwnerKom(box);
        } else if (tab === 'bayar') {
          const r = await S.api('owner/payments?status=' + (out.all ? 'all' : 'pending'));
          box.innerHTML = `<div class="card"><div class="card-head"><h3>${out.all ? 'Semua Pembayaran' : 'Menunggu Verifikasi'}</h3><button class="btn ghost sm" data-act="toggle-all">${out.all ? 'Tampilkan yang menunggu saja' : 'Tampilkan semua'}</button></div>
            ${r.payments.length ? r.payments.map(x => `<div class="pay-row">
              ${x.proof ? `<a href="#" data-act="proof" data-id="${x.id}"><img src="${x.proof}" alt="bukti"></a>` : `<div class="noimg">${x.method && x.method !== 'manual' ? '⚡ Otomatis' : 'Tanpa bukti'}</div>`}
              <div style="flex:1;min-width:200px"><b>${esc(x.tenant_name)}</b> <span class="pill ${PAY_STATUS[x.status][0]}">${PAY_STATUS[x.status][1]}</span>${x.method && x.method !== 'manual' ? ` <span class="pill pri">⚡ ${x.method === 'midtrans' ? 'Midtrans' : 'Xendit'}</span>` : ''}${+x.discount ? ` <span class="pill ok">referal −${rupiah(x.discount)}</span>` : ''}
                <div>${esc(x.plan_name)} · ${x.months} bulan${+x.seats ? ` · <span class="pill pri">🏫 Paket Sekolah ${x.seats} guru</span>` : ''} · <b>${rupiah(x.amount)}</b></div>
                <div class="small muted">Dikirim ${tgl(x.created_at)}${x.note ? ' · “' + esc(x.note) + '”' : ''}${x.admin_note ? ' · Catatan: ' + esc(x.admin_note) : ''}</div></div>
              ${x.status === 'pending' ? `<div class="btns"><button class="btn ok sm" data-act="approve" data-id="${x.id}">✔ Setujui</button><button class="btn danger sm" data-act="reject" data-id="${x.id}">✕ Tolak</button></div>` : ''}
            </div>`).join('') : '<p class="muted">Tidak ada pembayaran.</p>'}</div>`;
          out.payments = r.payments;
        } else {
          const p = d.platform;
          setTimeout(() => S.api('owner/gateway').then(r => drawGateway(r.gateway)).catch(e => { const b = $('#gw-card'); if (b) b.innerHTML = esc(e.message); }), 0);
          setTimeout(() => S.api('owner/ai').then(drawAIOwner).catch(e => { const b = $('#ai-card'); if (b) b.innerHTML = esc(e.message); }), 0);
          box.innerHTML = `<div class="grid g2" style="align-items:start">
            <div class="card"><h3>Identitas & Kontak</h3>
              <label class="field"><span>Nama layanan</span><input id="pf-brand" value="${esc(p.brand)}"></label>
              <label class="field"><span>Slogan di halaman utama</span><input id="pf-tag" value="${esc(p.tagline)}"></label>
              <div class="row"><label class="field"><span>Masa coba gratis (hari)</span><input type="number" id="pf-trial" min="0" value="${p.trialDays}"></label>
              <label class="field"><span>WhatsApp admin (62…)</span><input id="pf-wa" value="${esc(p.whatsapp)}" placeholder="628123456789"></label></div>
              <label class="field"><span>Email admin</span><input id="pf-email" value="${esc(p.email)}"></label>
              <label class="field"><span>Metode pembayaran langganan</span><select id="pf-method">${[['qris', 'QRIS saja'], ['both', 'QRIS & transfer bank'], ['bank', 'Transfer bank saja']].map(([v, l]) => `<option value="${v}" ${(p.payMethod || 'qris') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
              <div class="field"><span>Gambar QRIS statis</span><div class="qris-cfg">
                <div id="pf-qris-prev">${p.qris ? `<img src="${p.qris}" alt="QRIS">` : '<div class="small muted">Belum ada QRIS. Unggah foto/screenshot QRIS toko Anda.</div>'}</div>
                <div class="btns"><button class="btn soft sm" data-act="qris-up">📷 ${p.qris ? 'Ganti' : 'Unggah'} QRIS</button>${p.qris ? '<button class="btn ghost sm" data-act="qris-del">Hapus</button>' : ''}</div></div>
                <div class="small muted" style="margin-top:6px">QRIS statis tidak memuat nominal: sekolah memasukkan sendiri jumlah yang tertera (harga + kode unik), lalu mengunggah bukti bayar untuk Anda setujui di tab Pembayaran.</div></div>
              <label class="field"><span>Info rekening untuk transfer</span><textarea id="pf-bank" style="min-height:110px">${esc(p.bankInfo)}</textarea></label></div>
            <div class="card"><div class="card-head"><h3>Paket & Harga</h3><button class="btn soft sm" data-act="add-plan">+ Paket</button></div>
              <div id="plans">${p.plans.map(planRow).join('')}</div>
              <p class="small muted">Kode paket hanya huruf kecil/angka (mis. <span class="kbd">tahunan</span>). Harga dalam rupiah.</p>
              <h3 style="margin-top:18px">🤝 Program Ajak Teman (Referal)</h3>
              <div class="row"><label class="field"><span>Diskon bayar pertama bagi yang diajak (%)</span><input type="number" id="pf-rdisc" min="0" max="50" value="${p.refDiscount ?? 10}"></label>
                <label class="field"><span>Bonus coba gratis bagi yang diajak (hari)</span><input type="number" id="pf-rtrial" min="0" max="60" value="${p.refTrialBonus ?? 7}"></label></div>
              <label class="field"><span>Hadiah bagi pengajak setelah temannya membayar (hari gratis)</span><input type="number" id="pf-rbonus" min="0" max="365" value="${p.refBonusDays ?? 30}"></label>
              <p class="small muted" style="margin:0">Isi 0 untuk mematikan salah satu hadiah. Setiap guru mendapat kode & tautan ajakan di menu Langganan.</p></div></div>
            <div class="btns"><button class="btn lg" data-act="save-config">💾 Simpan Pengaturan</button></div>
            <div class="card" style="margin-top:18px" id="gw-card"><p class="muted">Memuat pengaturan pembayaran otomatis…</p></div>
            <div class="card" style="margin-top:18px" id="ai-card"><p class="muted">Memuat pengaturan AI…</p></div>
            <div class="card" style="margin-top:18px"><div class="card-head"><h3>📧 Pengiriman Email (Lupa Password)</h3></div>
              <p class="small muted" style="margin-top:0">Tanpa SMTP, email dikirim dengan fungsi bawaan hosting dari <b>${esc(d.mail.defaultFrom)}</b> — sering masuk Spam. Lebih andal: buat akun email di <b>cPanel → Email Accounts</b> (mis. <span class="kbd">no-reply@${esc(d.mail.defaultFrom.split('@')[1])}</span>), lalu isi SMTP di bawah (lihat <b>Connect Devices</b> di cPanel untuk host & port).</p>
              <div class="row"><label class="field"><span>Nama pengirim</span><input id="ml-name" value="${esc(d.mail.fromName)}" placeholder="${esc(p.brand)}"></label><label class="field"><span>Email pengirim</span><input id="ml-from" value="${esc(d.mail.fromEmail)}" placeholder="${esc(d.mail.defaultFrom)}"></label></div>
              <div class="row"><label class="field" style="flex:2"><span>SMTP host (kosongkan = fungsi bawaan hosting)</span><input id="ml-host" value="${esc(d.mail.smtpHost)}" placeholder="mail.${esc(d.mail.defaultFrom.split('@')[1])}"></label>
                <label class="field" style="max-width:110px"><span>Port</span><input id="ml-port" inputmode="numeric" value="${d.mail.smtpPort}"></label>
                <label class="field" style="max-width:150px"><span>Keamanan</span><select id="ml-sec">${[['ssl', 'SSL (465)'], ['tls', 'STARTTLS (587)'], ['none', 'Tanpa']].map(([v, l]) => `<option value="${v}" ${d.mail.smtpSecure === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
              <div class="row"><label class="field"><span>Username SMTP (alamat email)</span><input id="ml-user" value="${esc(d.mail.smtpUser)}" autocomplete="off"></label>
                <label class="field"><span>Password SMTP</span><input id="ml-pass" type="password" autocomplete="new-password" placeholder="${d.mail.hasPass ? '•••••• (tersimpan — isi untuk mengganti)' : ''}"></label></div>
              <div class="btns"><button class="btn" data-act="save-mail">💾 Simpan Pengaturan Email</button><input id="ml-to" type="email" placeholder="email tujuan uji" style="max-width:240px" value="${esc(S.user.email || (/@/.test(S.user.username) ? S.user.username : ''))}"><button class="btn soft" data-act="test-mail">📨 Kirim Email Uji</button></div></div>`;
        }
        bindTilt(box);
      },
      actions: {
        tab: el => { location.hash = '#/pemilik/' + el.dataset.t; },
        'toggle-all': () => { out.all = !out.all; out.mount($('#view')); },
        proof: el => { const x = out.payments.find(p => p.id === +el.dataset.id); modal(`<h2>Bukti Transfer — ${esc(x.tenant_name)}</h2><img src="${x.proof}" style="width:100%;border-radius:12px"><div class="foot"><button class="btn" data-close>Tutup</button></div>`, { wide: true, noFocus: true }); },
        approve: async el => {
          const x = out.payments.find(p => p.id === +el.dataset.id);
          if (!await confirmBox(`Setujui pembayaran <b>${rupiah(x.amount)}</b> dari <b>${esc(x.tenant_name)}</b>? Masa aktif bertambah ${x.months} bulan.`, 'Setujui')) return;
          try { await S.api('owner/payments/' + x.id, { body: { action: 'approve' } }); toast('Pembayaran disetujui, masa aktif diperpanjang.'); route(); } catch (e) { toast(e.message, 'bad'); }
        },
        reject: el => {
          const m = modal(`<h2>Tolak Pembayaran</h2><label class="field"><span>Alasan (akan terlihat oleh sekolah)</span><input id="rj" placeholder="mis. nominal tidak sesuai / bukti tidak terbaca"></label><div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn danger" id="rj-ok">Tolak</button></div>`);
          $('#rj-ok', m).onclick = async () => { try { await S.api('owner/payments/' + el.dataset.id, { body: { action: 'reject', note: $('#rj', m).value.trim() } }); closeModal(); toast('Pembayaran ditolak.'); route(); } catch (e) { toast(e.message, 'bad'); } };
        },
        manage: el => {
          const t = out.data.tenants.find(x => x.id === +el.dataset.id);
          const m = modal(`<h2>${esc(t.name)}</h2><p class="small muted" style="margin-top:0">${subLabel(t)} · aktif sampai ${t.status === 'unlimited' ? 'tanpa batas' : tgl(t.paidUntil)} · admin: ${esc(t.adminUser || '-')}</p>
            <h3>Perpanjang / atur masa aktif</h3>
            <div class="btns" style="margin-bottom:10px"><button class="btn soft sm" data-days="7">+7 hari</button><button class="btn soft sm" data-days="30">+30 hari</button><button class="btn soft sm" data-days="182">+6 bulan</button><button class="btn soft sm" data-days="365">+1 tahun</button></div>
            <div class="row"><label class="field"><span>Atur tanggal berakhir</span><input type="date" id="mt-date"></label><button class="btn ghost" id="mt-set" style="margin-bottom:12px">Atur</button><button class="btn ghost" id="mt-unl" style="margin-bottom:12px">∞ Tanpa batas</button></div>
            <h3>Lainnya</h3>
            <div class="btns"><button class="btn ${t.status === 'suspended' ? 'ok' : 'danger'} sm" id="mt-susp">${t.status === 'suspended' ? 'Aktifkan kembali' : '⏹ Hentikan langganan'}</button>${t.adminId ? '<button class="btn ghost sm" id="mt-pw">🔑 Atur ulang password admin</button>' : ''}<button class="btn soft sm" id="mt-ppl">👥 Guru & mapel${t.kind !== 'guru' && t.kind !== 'arsip' ? ' · ✂ Pisahkan / jadikan akun guru' : ''}</button></div>
            <div class="foot"><button class="btn" data-close>Tutup</button></div>`, { noFocus: true });
          const upd = async body => { try { await S.api('owner/tenants/' + t.id, { method: 'PUT', body }); closeModal(); toast('Tersimpan.'); route(); } catch (e) { toast(e.message, 'bad'); } };
          $$('[data-days]', m).forEach(b => b.onclick = () => upd({ addDays: +b.dataset.days }));
          $('#mt-set', m).onclick = () => { const v = $('#mt-date', m).value; if (v) upd({ setUntil: v }); };
          $('#mt-unl', m).onclick = () => upd({ unlimited: true });
          $('#mt-susp', m).onclick = () => upd({ suspended: t.status !== 'suspended' });
          $('#mt-ppl', m).onclick = () => { closeModal(); out.actions.people(el); };
          const pw = $('#mt-pw', m);
          if (pw) pw.onclick = async () => {
            const np = prompt('Password baru untuk ' + t.adminUser + ' (min. 6 karakter):'); if (!np) return;
            try { await S.api('owner/users/' + t.adminId + '/password', { method: 'PUT', body: { password: np } }); toast('Password admin diatur ulang.'); } catch (e) { toast(e.message, 'bad'); }
          };
        },
        people: async el => {
          const tid = +el.dataset.id; let d;
          try { d = await S.api('owner/tenants/' + tid + '/detail'); } catch (e) { return toast(e.message, 'bad'); }
          const subOpts = sel => d.subjects.map(x => `<option value="${x.id}" ${sel.indexOf(x.id) >= 0 ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
          const teachers = d.users.filter(u => !u.super);
          const multi = teachers.length > 1 && d.tenant.kind !== 'guru' && d.tenant.kind !== 'arsip';
          const single = teachers.length === 1 && d.tenant.kind !== 'guru' && d.tenant.kind !== 'arsip';
          const m = modal(`<h2>👥 ${esc(d.tenant.name)}</h2><p class="small muted" style="margin-top:0">${d.tenant.kind === 'guru' ? 'Akun guru individu' : d.tenant.kind === 'arsip' ? 'Arsip data sekolah (sudah dipisah)' : 'Data sekolah lama'} · ${subLabel(d.tenant)}${d.tenant.school ? ' · ' + esc(d.tenant.school) : ''}</p>
            <div class="table-wrap"><table><thead><tr><th>Guru</th><th>Mapel akun</th><th class="num">Asesmen</th><th class="num">Soal</th><th class="num">Perangkat</th><th></th></tr></thead><tbody>
            ${d.users.map(u => `<tr><td><b>${esc(u.name)}</b>${u.super ? ' <span class="pill pri">Pemilik</span>' : ''}<div class="small muted">${esc(u.email || u.username)}</div></td>
              <td>${u.super ? '<span class="muted small">semua</span>' : `<select data-um="${u.id}" multiple size="${Math.min(4, Math.max(2, d.subjects.length))}" style="min-width:180px">${subOpts(u.mapel)}</select><div class="small muted">${u.usedSubjects.length ? 'dipakai: ' + esc(u.usedSubjects.map(id => (d.subjects.find(x => x.id === id) || {}).name || '?').join(', ')) : ''}</div>`}</td>
              <td class="num">${u.assessments}</td><td class="num">${u.questionSets}</td><td class="num">${u.devices}/2</td>
              <td class="btns">${u.super ? '' : `<button class="btn soft sm" data-save-um="${u.id}">💾 Mapel</button><button class="btn ghost sm" data-new-um="${u.id}" title="Tambah mapel baru">＋</button>`}${u.mfa ? `<button class="btn ghost sm" data-mfa-rs="${u.id}" data-n="${esc(u.name)}" title="Atur ulang verifikasi dua langkah (HP guru hilang)">🔐 Reset 2FA</button>` : ''}</td></tr>`).join('')}
            </tbody></table></div>
            <p class="small muted">Tahan Ctrl/⌘ untuk memilih lebih dari satu mapel. Kosongkan pilihan = akun tidak dibatasi mapel (perilaku lama).</p>
            ${multi ? `<div class="note warn" style="margin-top:12px"><b>✂ Pisahkan jadi akun guru</b><br><span class="small">Setiap guru di bawah mendapat <b>ruang kerja & langganan sendiri</b> (masa aktif sama dengan sekolah ini) berisi salinan kelas & murid, asesmen + nilai + jawaban ujian, paket soal, tugas Kelas Online, dan jurnal untuk mapel yang dipilih. <b>Data asli sekolah tidak dihapus</b> — disimpan sebagai arsip. Gambar & foto lama tetap tampil. Kode Kelas Online perlu dibuat ulang oleh guru.</span>
              <div class="table-wrap" style="margin-top:8px"><table><tbody>${teachers.map(u => `<tr><td><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-sp="${u.id}" checked> <b>${esc(u.name)}</b></label></td><td><select data-sps="${u.id}" multiple size="${Math.min(4, Math.max(2, d.subjects.length))}">${subOpts(u.mapel.length ? u.mapel : u.usedSubjects)}</select></td></tr>`).join('')}</tbody></table></div>
              <button class="btn danger" id="sp-go" style="margin-top:8px">✂ Pisahkan sekarang</button></div>` : ''}
            ${single ? `<div class="note warn" style="margin-top:12px"><b>🔁 Jadikan akun guru individu</b><br><span class="small">Data sekolah ini hanya berisi <b>satu guru (${esc(teachers[0].name)})</b>, jadi tidak perlu dipisah. Pilih mapelnya lalu tekan tombol di bawah: akun berubah menjadi langganan guru, nama sekolah dicatat sebagai asal sekolah. <b>Semua data tetap di tempat — tidak ada yang disalin atau dihapus.</b></span>
              <div style="margin-top:8px"><select id="tg-sj" multiple size="${Math.min(4, Math.max(2, d.subjects.length))}" style="min-width:220px">${subOpts(teachers[0].mapel.length ? teachers[0].mapel : teachers[0].usedSubjects.length ? teachers[0].usedSubjects : d.subjects.length === 1 ? [d.subjects[0].id] : [])}</select>
              <input id="tg-new" placeholder="atau ketik mapel baru…" style="max-width:240px;margin-left:6px"></div>
              <button class="btn danger" id="tg-go" style="margin-top:8px">🔁 Jadikan akun guru</button></div>` : ''}
            ${!multi && !single && d.tenant.kind !== 'guru' && d.tenant.kind !== 'arsip' && !teachers.length ? '<p class="small muted">Belum ada akun guru di data sekolah ini.</p>' : ''}
            <div class="foot"><button class="btn" data-close>Tutup</button></div>`, { wide: true, noFocus: true });
          const vals = sel => [...sel.selectedOptions].map(o => o.value);
          $$('[data-mfa-rs]', m).forEach(b => b.onclick = async () => { if (!await confirmBox(`Matikan verifikasi dua langkah untuk <b>${esc(b.dataset.n)}</b>? Lakukan hanya bila guru tersebut sudah dipastikan identitasnya (mis. HP hilang). Guru bisa mengaktifkannya lagi di Akun Saya.`, 'Atur ulang')) return; try { await S.api('owner/users/' + b.dataset.mfaRs + '/reset-2fa', { body: {} }); toast('Verifikasi dua langkah guru diatur ulang.'); b.remove(); } catch (e) { toast(e.message, 'bad'); } });
          $$('[data-save-um]', m).forEach(b => b.onclick = async () => { try { await S.api('owner/users/' + b.dataset.saveUm + '/mapel', { method: 'PUT', body: { subjectIds: vals($(`[data-um="${b.dataset.saveUm}"]`, m)) } }); toast('Mapel akun disimpan. Berlaku saat guru memuat ulang aplikasi.'); } catch (e) { toast(e.message, 'bad'); } });
          $$('[data-new-um]', m).forEach(b => b.onclick = async () => { const nm = prompt('Nama mapel baru untuk akun ini:'); if (!nm) return; try { await S.api('owner/users/' + b.dataset.newUm + '/mapel', { method: 'PUT', body: { subjectIds: vals($(`[data-um="${b.dataset.newUm}"]`, m)), newName: nm } }); closeModal(); toast('Mapel ditambahkan.'); out.actions.people(el); } catch (e) { toast(e.message, 'bad'); } });
          const tg = $('#tg-go', m);
          if (tg) tg.onclick = async () => {
            const sids = vals($('#tg-sj', m)), nn = $('#tg-new', m).value.trim();
            if (!sids.length && !nn) return toast('Pilih atau ketik mapel guru ini.', 'bad');
            if (!await confirmBox(`Jadikan <b>${esc(teachers[0].name)}</b> akun guru individu? Data tidak berubah.`, '🔁 Jadikan akun guru')) return;
            try { await S.api('owner/tenants/' + tid + '/to-guru', { body: { subjectIds: sids, newName: nn } }); closeModal(); toast('Sudah menjadi akun guru. Data tetap utuh.'); route(); } catch (e) { toast(e.message, 'bad'); }
          };
          const sp = $('#sp-go', m);
          if (sp) sp.onclick = async () => {
            const plan = teachers.filter(u => $(`[data-sp="${u.id}"]`, m).checked).map(u => ({ userId: u.id, subjectIds: vals($(`[data-sps="${u.id}"]`, m)) }));
            if (!plan.length) return toast('Pilih minimal satu guru.', 'bad');
            const empty = plan.find(x => !x.subjectIds.length); if (empty) return toast('Pilih mapel untuk setiap guru yang dipisahkan.', 'bad');
            if (!await confirmBox(`Pisahkan <b>${plan.length} guru</b> menjadi akun individu? Data asli sekolah tetap disimpan sebagai arsip.`, '✂ Pisahkan')) return;
            try { let r = await S.api('owner/tenants/' + tid + '/split', { body: { plan } });
              if (r.needChoice) {
                // ada data yang tidak cocok dengan mapel/pemilik mana pun → pemilik memilih penerimanya, tidak ada yang tertinggal diam-diam
                const KN = { assessments: 'Asesmen', questionSets: 'Paket soal', lmsItems: 'Tugas Kelas Online', jurnal: 'Jurnal' };
                const choice = await new Promise(res => {
                  const m2 = modal(`<h2>⚠️ ${r.leftover.length} data belum punya pemilik</h2><p class="small" style="margin-top:0">Data di bawah tidak cocok dengan mapel/guru mana pun yang dipilih. Agar <b>tidak ada yang hilang dari tampilan guru</b>, pilih guru yang menerimanya (mapelnya ikut ditambahkan ke akun guru itu).</p>
                    <div class="table-wrap" style="max-height:240px;overflow:auto"><table><thead><tr><th>Jenis</th><th>Judul</th><th>Mapel</th></tr></thead><tbody>${r.leftover.map(x => `<tr><td>${KN[x.kind] || x.kind}</td><td>${esc(x.title || '(tanpa judul)')}</td><td>${esc(x.mapel || '—')}</td></tr>`).join('')}</tbody></table></div>
                    <label class="field" style="margin-top:10px"><span>Salin data ini ke</span><select id="lf-to">${r.preview.map(x => `<option value="${x.userId}">${esc(x.user)}</option>`).join('')}<option value="0">Biarkan di arsip saja (tetap tersimpan, tidak tampil di akun guru)</option></select></label>
                    <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn danger" id="lf-go">✂ Lanjutkan pemisahan</button></div>`, { wide: true, noFocus: true, sticky: true });
                  $$('[data-close]', m2).forEach(b => b.addEventListener('click', () => res(null)));
                  $('#lf-go', m2).onclick = () => { const v = +$('#lf-to', m2).value; closeModal(); res(v); };
                });
                if (choice === null) return;
                r = await S.api('owner/tenants/' + tid + '/split', { body: choice ? { plan, leftTo: choice } : { plan, force: true } });
              }
              closeModal(); route();
              modal(`<h2>✅ Selesai dipisahkan</h2><div class="table-wrap"><table><thead><tr><th>Guru</th><th class="num">Kelas</th><th class="num">Asesmen</th><th class="num">Paket soal</th><th class="num">Tugas LMS</th></tr></thead><tbody>${r.made.map(x => `<tr><td>${esc(x.user)}</td><td class="num">${x.classes}</td><td class="num">${x.assessments}</td><td class="num">${x.questionSets}</td><td class="num">${x.lmsItems}</td></tr>`).join('')}</tbody></table></div><p class="small muted">${r.archived ? 'Data asli sekolah disimpan utuh sebagai <b>Arsip</b>. ' : ''}${r.leftover && r.leftover.length ? r.leftover.length + ' data dibiarkan di arsip sesuai pilihan Anda. ' : ''}Guru cukup memuat ulang aplikasi (login tetap sama).</p><div class="foot"><button class="btn" data-close>Tutup</button></div>`);
            } catch (e) { toast(e.message, 'bad'); }
          };
        },
        'ai-save': async () => {
          const body = { enabled: $('#ai-on').checked, quota: Math.max(0, +$('#ai-quota').value || 0), apiKey: $('#ai-key').value.trim() };
          try { await S.api('owner/ai', { method: 'PUT', body }); drawAIOwner(await S.api('owner/ai')); toast(body.enabled ? 'AI Asisten Guru aktif untuk semua sekolah.' : 'Pengaturan AI disimpan (AI nonaktif).'); } catch (e) { toast(e.message, 'bad'); }
        },
        'ai-clear': async () => { if (!await confirmBox('Hapus kunci API Claude dari server? Fitur AI akan nonaktif.', 'Hapus kunci')) return; try { await S.api('owner/ai', { method: 'PUT', body: { enabled: false, clearKey: true } }); drawAIOwner(await S.api('owner/ai')); toast('Kunci dihapus.'); } catch (e) { toast(e.message, 'bad'); } },
        'gw-save': async () => {
          const prov = $('#gw-prov').value, body = { provider: prov, mode: $('#gw-mode').value, midtransServerKey: $('#gw-mk').value.trim(), xenditSecretKey: $('#gw-xk').value.trim(), xenditCallbackToken: $('#gw-xt').value.trim() };
          try { const r = await S.api('owner/gateway', { method: 'PUT', body }); drawGateway(r.gateway); toast(prov === 'off' ? 'Pembayaran otomatis dimatikan.' : 'Pembayaran otomatis aktif. Jangan lupa pasang URL notifikasi di dasbor ' + (prov === 'midtrans' ? 'Midtrans' : 'Xendit') + '.'); } catch (e) { toast(e.message, 'bad'); }
        },
        'add-plan': () => { $('#plans').insertAdjacentHTML('beforeend', planRow({ id: '', name: '', price: 0, months: 1, desc: '' })); },
        'del-plan': el => { el.closest('.plan-row').remove(); },
        'save-mail': async () => {
          try {
            await S.api('owner/mail', { method: 'PUT', body: { fromName: $('#ml-name').value.trim(), fromEmail: $('#ml-from').value.trim(), smtpHost: $('#ml-host').value.trim(), smtpPort: +$('#ml-port').value || 465, smtpSecure: $('#ml-sec').value, smtpUser: $('#ml-user').value.trim(), smtpPass: $('#ml-pass').value } });
            toast('Pengaturan email tersimpan. Coba tombol Kirim Email Uji.'); $('#ml-pass').value = '';
          } catch (e) { toast(e.message, 'bad'); }
        },
        'test-mail': async el => {
          el.disabled = true; el.textContent = 'Mengirim…';
          try { await S.api('owner/mail-test', { body: { to: $('#ml-to').value.trim() } }); toast('Email uji terkirim. Periksa kotak masuk / Spam.'); }
          catch (e) { modal(`<h2>Email uji gagal</h2><div class="note warn">${esc(e.message)}</div><p class="small muted">Periksa host, port, keamanan, username & password SMTP (sama dengan pengaturan aplikasi email di cPanel → Email Accounts → Connect Devices).</p><div class="foot"><button class="btn" data-close>Tutup</button></div>`); }
          el.disabled = false; el.textContent = '📨 Kirim Email Uji';
        },
        'qris-up': async () => {
          const f = await pickFile('image/*'); if (!f) return;
          // QR perlu tajam: diperkecil seperlunya saja, simpan PNG
          const url = await new Promise((res, rej) => { const img = new Image(), u0 = URL.createObjectURL(f); img.onload = () => { const k = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u0); res(c.toDataURL('image/png')); }; img.onerror = rej; img.src = u0; });
          out.qris = url; $('#pf-qris-prev').innerHTML = `<img src="${url}" alt="QRIS">`; toast('QRIS siap. Klik 💾 Simpan Pengaturan.');
        },
        'qris-del': () => { out.qris = ''; $('#pf-qris-prev').innerHTML = '<div class="small muted">QRIS akan dihapus setelah disimpan.</div>'; },
        'save-config': async () => {
          const plans = $$('.plan-row').map(r => ({ id: $('[data-k=id]', r).value.trim(), name: $('[data-k=name]', r).value.trim(), price: +$('[data-k=price]', r).value || 0, months: +$('[data-k=months]', r).value || 1, seats: +$('[data-k=seats]', r).value || 0, desc: $('[data-k=desc]', r).value.trim() }));
          try {
            const body = { brand: $('#pf-brand').value, tagline: $('#pf-tag').value, trialDays: +$('#pf-trial').value, whatsapp: $('#pf-wa').value, email: $('#pf-email').value, bankInfo: $('#pf-bank').value, payMethod: $('#pf-method').value, plans, refDiscount: +$('#pf-rdisc').value || 0, refTrialBonus: +$('#pf-rtrial').value || 0, refBonusDays: +$('#pf-rbonus').value || 0 };
            if (out.qris !== undefined) body.qris = out.qris;
            if (body.payMethod !== 'bank' && !(out.qris !== undefined ? out.qris : out.data.platform.qris)) return toast('Unggah gambar QRIS dulu, atau pilih "Transfer bank saja".', 'bad');
            const r = await S.api('owner/config', { method: 'PUT', body });
            out.data.platform = r.platform; delete out.qris;
            toast('Pengaturan tersimpan. Harga baru langsung tampil di halaman utama.');
          } catch (e) { toast(e.message, 'bad'); }
        }
      }
    };
    return out;
  }
  /* ---- Pemilik: statistik pemakaian (v5.39) ---- */
  /** grafik batang satu seri (tanpa legenda — judul kartu yang menamai) + tooltip saat disorot */
  function barChart(rows, o) {
    o = o || {}; const max = Math.max(1, ...rows.map(r => r[1])), every = Math.max(1, Math.ceil(rows.length / (o.ticks || 6)));
    const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))), f = max / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; })();
    const fmt = o.fmt || (v => v.toLocaleString('id-ID'));
    return `<div class="bc" role="img" aria-label="${esc(o.label || '')}"><div class="bc-y"><span>${esc(fmt(nice))}</span><span>${esc(fmt(nice / 2))}</span><span>0</span></div>
      <div class="bc-plot"><div class="bc-grid"><i></i><i></i><i></i></div><div class="bc-bars">${rows.map((r, i) => `<div class="bc-col" tabindex="0"><div class="bc-bar ${r[1] ? '' : 'zero'}" style="height:${(r[1] / nice * 100).toFixed(1)}%"></div><div class="bc-tip"><b>${esc(fmt(r[1]))}</b><small>${esc(r[2] || r[0])}</small></div>${i % every === 0 || i === rows.length - 1 ? `<span class="bc-x">${esc(r[0])}</span>` : ''}</div>`).join('')}</div></div></div>`;
  }
  async function drawStatistik(box) {
    box.innerHTML = '<div class="card muted">Menghitung statistik…</div>';
    let r; try { r = await S.api('owner/statistik'); } catch (e) { box.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
    const K = r.kpi, BL3 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const dd = k => { const d = new Date(k + 'T00:00:00'); return [d.getDate() + ' ' + BL3[d.getMonth()], d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })]; };
    const tile = (ic, num, lbl, sub) => `<div class="card stat tilt"><div class="blob"><span>${ic}</span></div><div class="z1"><div class="num" style="font-size:1.7rem">${num}</div><div class="lbl">${lbl}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div></div>`;
    const ST = [['active', 'Berlangganan', '#16a34a', '✅'], ['trial', 'Masa coba', '#d97706', '🎁'], ['unlimited', 'Tanpa batas', '#2563eb', '∞'], ['expired', 'Berakhir', '#dc2626', '⛔'], ['suspended', 'Dihentikan', '#64748b', '⏹']];
    const tot = Object.values(r.status).reduce((a, b) => a + b, 0) || 1;
    const ago = t => { const d = Math.floor((Date.now() - new Date(t)) / 864e5); return d <= 0 ? 'hari ini' : d === 1 ? 'kemarin' : d + ' hari lalu'; };
    const wa = (ph, nm) => ph ? `https://wa.me/${ph.replace(/^0/, '62').replace(/\D/g, '')}?text=${encodeURIComponent(`Halo ${nm}, terima kasih sudah memakai ${(S.platform || {}).brand || 'Asesmen Merdeka'} 🙏 Masa aktif akun Anda segera berakhir. Perpanjang di menu Langganan agar data & fitur tetap bisa dipakai. Ada yang bisa kami bantu?`)}` : '';
    box.innerHTML = `<div class="grid g4">
        ${tile('👩‍🏫', K.tenants, 'Akun guru/sekolah', `+${K.signup30} dalam 30 hari`)}
        ${tile('🔥', K.active7, 'Aktif 7 hari terakhir', `${K.active30} aktif dalam 30 hari`)}
        ${tile('💳', K.conversion + '%', 'Sudah pernah membayar', `${K.paid} pelanggan berbayar`)}
        ${tile('💰', K.revenue30 >= 1e6 ? 'Rp' + (K.revenue30 / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : rupiah(K.revenue30), 'Pendapatan 30 hari', `${rupiah(K.revenue30)} · ${K.students.toLocaleString('id-ID')} murid terdaftar`)}</div>
      <div class="grid g2 st-grid" style="margin-top:18px;align-items:start">
        <div class="card"><div class="card-head"><h3>Guru aktif per hari</h3><span class="small muted">30 hari · akun yang mengubah data</span></div>${barChart(Object.entries(r.daily).map(([k, v]) => { const x = dd(k); return [x[0], v, x[1] + ' · guru aktif']; }), { label: 'Guru aktif per hari' })}</div>
        <div class="card"><div class="card-head"><h3>Pendaftaran baru per hari</h3><span class="small muted">30 hari</span></div>${barChart(Object.entries(r.signup).map(([k, v]) => { const x = dd(k); return [x[0], v, x[1] + ' · pendaftar']; }), { label: 'Pendaftaran per hari' })}</div>
        <div class="card"><div class="card-head"><h3>Pendapatan per bulan</h3><span class="small muted">12 bulan · pembayaran disetujui</span></div>${barChart(Object.entries(r.revenue).map(([k, v]) => [BL3[+k.slice(5) - 1], v, BL3[+k.slice(5) - 1] + ' ' + k.slice(0, 4)]), { fmt: v => v >= 1e6 ? 'Rp' + (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : v >= 1e3 ? 'Rp' + Math.round(v / 1e3) + ' rb' : 'Rp' + v, ticks: 12, label: 'Pendapatan per bulan' })}</div>
        <div class="card"><div class="card-head"><h3>Status langganan</h3><span class="small muted">${tot} akun</span></div>
          <div class="st-stack">${ST.filter(x => r.status[x[0]]).map(x => `<i style="flex:${r.status[x[0]]};background:${x[2]}" title="${x[1]}: ${r.status[x[0]]}"></i>`).join('')}</div>
          <div class="st-leg">${ST.map(x => `<div><span style="background:${x[2]}"></span>${x[3]} ${x[1]}<b>${r.status[x[0]] || 0}</b><small>${Math.round((r.status[x[0]] || 0) / tot * 100)}%</small></div>`).join('')}</div></div>
      </div>
      <div class="card" style="margin-top:18px"><div class="card-head"><h3>Fitur yang dipakai</h3><span class="small muted">jumlah dalam 30 hari terakhir · total sepanjang waktu</span></div>
        <div class="st-feat">${r.features.map(f => `<div><span class="st-fi">${f.ic}</span><span class="st-fl">${esc(f.label)}</span><b>${f.d30 === null ? '–' : f.d30.toLocaleString('id-ID')}</b><small>${f.total === null ? '' : 'total ' + f.total.toLocaleString('id-ID')}</small></div>`).join('')}</div></div>
      <div class="grid g2" style="margin-top:18px;align-items:start">
        <div class="card"><div class="card-head"><h3>🏆 Guru paling aktif</h3><span class="small muted">30 hari</span></div>
          ${r.top.length ? `<div class="table-wrap"><table><thead><tr><th>Guru</th><th class="num">Perubahan</th><th>Terakhir</th></tr></thead><tbody>${r.top.map(x => `<tr><td><b>${esc(x.name)}</b><div class="small muted">${esc(x.school || '')}</div></td><td class="num">${x.changes}</td><td class="small">${ago(x.last)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small">Belum ada aktivitas.</p>'}</div>
        <div class="card"><div class="card-head"><h3>⏳ Segera berakhir</h3><span class="small muted">14 hari ke depan — hubungi agar memperpanjang</span></div>
          ${r.soon.length ? `<div class="table-wrap"><table><thead><tr><th>Guru</th><th>Status</th><th class="num">Sisa</th><th></th></tr></thead><tbody>${r.soon.map(x => `<tr><td><b>${esc(x.name)}</b><div class="small muted">${esc(x.school || x.email || '')}</div></td><td><span class="sub-badge ${x.status}">${x.status === 'trial' ? 'Masa coba' : 'Berlangganan'}</span></td><td class="num">${x.daysLeft} hari</td><td>${x.phone ? `<a class="btn ok sm" target="_blank" rel="noopener" href="${wa(x.phone, x.name)}">💬 WA</a>` : x.email ? `<a class="btn ghost sm" href="mailto:${esc(x.email)}">✉️</a>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small">Tidak ada yang berakhir dalam 14 hari.</p>'}</div>
      </div>`;
    bindTilt(box);
  }
  /* ---- Pemilik: daftar Paket Sekolah (v5.38) ---- */
  async function drawOwnerGrup(d) {
    const box = $('#og-card'); if (!box) return;
    let r; try { r = await S.api('owner/grup'); } catch (e) { box.innerHTML = esc(e.message); return; }
    box.innerHTML = `<div class="card-head"><h3>🏫 Paket Sekolah</h3><button class="btn soft sm" id="og-new">+ Buat paket sekolah manual</button></div>
      <p class="small muted" style="margin-top:0">Paket sekolah dibuat otomatis saat koordinator membayar paket dengan "Jumlah guru" &gt; 0. Buat manual untuk kerja sama yang dibayar langsung (mis. transfer dari bendahara sekolah).</p>
      ${r.groups.length ? `<div class="table-wrap"><table><thead><tr><th>Sekolah</th><th>Koordinator</th><th>Kode</th><th class="num">Guru</th><th>Aktif sampai</th><th></th></tr></thead><tbody>
      ${r.groups.map(g => `<tr><td><b>${esc(g.name)}</b>${g.suspended ? ' <span class="pill bad">Dihentikan</span>' : g.active ? ' <span class="pill ok">Aktif</span>' : ' <span class="pill warn">Berakhir</span>'}</td><td>${esc(g.owner)}</td><td><code>${esc(g.code)}</code></td><td class="num">${g.used} / ${g.seats}</td><td class="small">${g.paidUntil ? tgl(g.paidUntil) : '∞'}</td>
        <td><button class="btn ghost sm" data-og="${g.id}">Atur</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small" style="margin:0">Belum ada paket sekolah.</p>'}`;
    const edit = g => {
      const ym = x => x ? String(x).slice(0, 10) : '';
      const m = modal(`<h2>${g ? 'Atur Paket Sekolah' : 'Buat Paket Sekolah'}</h2>
        ${g ? '' : `<label class="field"><span>Akun koordinator (yang memegang kode)</span><select id="og-t">${d.tenants.filter(t => t.kind !== 'arsip').map(t => `<option value="${t.id}">${esc(t.name)}${t.school ? ' — ' + esc(t.school) : ''}</option>`).join('')}</select></label>`}
        <label class="field"><span>Nama sekolah</span><input id="og-n" value="${esc(g ? g.name : '')}" placeholder="mis. SD Negeri 1 Contoh"></label>
        <div class="row"><label class="field"><span>Kuota guru</span><input type="number" id="og-s" min="1" value="${g ? g.seats : 10}"></label>
        <label class="field"><span>Aktif sampai (kosong = tanpa batas)</span><input type="date" id="og-u" value="${g ? ym(g.paidUntil) : ymd(new Date(Date.now() + 365 * 864e5))}"></label></div>
        ${g ? `<label class="chip-check"><input type="checkbox" id="og-x" ${g.suspended ? 'checked' : ''}><span>Hentikan paket ini</span></label>` : ''}
        <div class="foot"><button class="btn ghost" data-close>Batal</button><button class="btn" id="og-ok">Simpan</button></div>`);
      $('#og-ok', m).onclick = async () => {
        const body = { name: $('#og-n', m).value, seats: +$('#og-s', m).value, until: $('#og-u', m).value };
        if (g) { body.id = g.id; body.suspended = $('#og-x', m).checked; } else body.ownerTenant = +$('#og-t', m).value;
        try { await S.api('owner/grup', { body }); closeModal(); toast('Tersimpan.'); drawOwnerGrup(d); } catch (e) { toast(e.message, 'bad'); }
      };
    };
    $('#og-new', box).onclick = () => edit(null);
    $$('[data-og]', box).forEach(b => b.onclick = () => edit(r.groups.find(x => x.id === +b.dataset.og)));
  }
  function planRow(p) {
    return `<div class="plan-row"><div class="row">
      <label class="field" style="max-width:120px"><span>Kode</span><input data-k="id" value="${esc(p.id)}" placeholder="tahunan"></label>
      <label class="field"><span>Nama paket</span><input data-k="name" value="${esc(p.name)}"></label>
      <label class="field" style="max-width:140px"><span>Harga (Rp)</span><input type="number" min="0" data-k="price" value="${p.price}"></label>
      <label class="field" style="max-width:90px"><span>Bulan</span><input type="number" min="1" data-k="months" value="${p.months}"></label>
      <label class="field" style="max-width:130px" title="Isi 0 untuk paket perorangan. Isi jumlah guru (mis. 10) untuk Paket Sekolah."><span>Jumlah guru</span><input type="number" min="0" data-k="seats" value="${p.seats || 0}" placeholder="0 = perorangan"></label>
      <button class="btn ghost sm" data-act="del-plan" style="margin-bottom:12px">🗑</button></div>
      <label class="field"><span>Keterangan singkat</span><input data-k="desc" value="${esc(p.desc || '')}"></label></div>`;
  }

  let started = false;
  function startApp() {
    if (S.mode === 'server' && !S.themeSaved && window.ThemeMode) st().theme.mode = ThemeMode.get();
    applyTheme();
    route();
    if (started) return;
    started = true;
    window.addEventListener('hashchange', route);
    if (S.mode === 'server') {
      S.onStatus(paintSync);
      // Ambil data terbaru secara berkala (mis. hasil ujian murid) tanpa mengganggu yang sedang mengetik
      const idle = () => document.visibilityState === 'visible' && !$('#modal-root').innerHTML && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) && !/bank-soal\/|ujian\//.test(location.hash);
      const tick = async () => { if (!idle()) return; try { if (await S.pull()) keepScroll(); } catch (e) { /* abaikan */ } };
      setInterval(tick, 20000);
      window.addEventListener('focus', tick);
      window.addEventListener('beforeunload', e => { if (S.pending()) { S.flush(); e.preventDefault(); e.returnValue = ''; } });
      // v5.42: cadangan otomatis mingguan di server (dibuat diam-diam bila sudah lebih dari 7 hari)
      if (S.user && S.user.role === 'admin') setTimeout(() => { S.api('cadangan/auto', { body: {} }).catch(() => {}); }, 8000);
    }
  }

  $('#menu-btn').onclick = () => document.body.classList.toggle('nav-open');
  $('#nav-backdrop').onclick = () => document.body.classList.remove('nav-open');
  window.App = { toast, route };
  S.onAuthLost = () => { if (!$('#auth')) authScreen(false, 'Sesi berakhir. Silakan login kembali.'); };
  S.onLocked = () => { renderUserBox(); if (!/^#\/(langganan|akun|pemilik)/.test(location.hash)) { toast('Masa langganan berakhir — data hanya bisa dilihat. Perpanjang di menu Langganan.', 'bad'); location.hash = '#/langganan'; } };
  applyTheme(true);
  const resetTok = (location.hash.match(/^#reset=([a-f0-9]{64})$/) || [])[1];
  S.init().then(r => {
    if (r.needsConfig) configScreen();
    else if (resetTok) resetScreen(resetTok);
    else if (location.hash === '#lupa') forgotScreen();
    else if (r.needsSetup) authScreen(true);
    else if (r.needLogin) authScreen(location.hash === '#daftar' ? 'register' : 'login');
    else startApp();
  }).catch(e => {
    $('#view').innerHTML = `<div class="card"><h2>Tidak bisa memuat data</h2><p>${esc(e.message)}</p><p class="small muted">${S.backend === 'php' ? 'Periksa database di cPanel → MySQL® Databases. Untuk mengisi ulang pengaturan database, hapus file <b>api/config.php</b> lewat File Manager lalu muat ulang halaman ini.' : 'Periksa pengaturan database di cPanel → Setup Node.js App → Environment variables (DB_HOST, DB_NAME, DB_USER, DB_PASSWORD), lalu Restart. Detail juga tercatat di file log-aplikasi.txt di folder aplikasi.'}</p><button class="btn" onclick="location.reload()">Coba Lagi</button></div>`;
  });
  // :active di layar sentuh iOS langsung terasa
  document.addEventListener('touchstart', () => {}, { passive: true });
})();
