/* Kelas Online — halaman siswa: masuk dengan kode kelas + NIS, buka materi, kerjakan tugas.
 * Siswa hanya menerima soal tanpa kunci; pembahasan muncul hanya bila guru membukanya. */
(function () {
  'use strict';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const view = $('#view'), top = $('#top');
  const TK = 'lms-token', CK = 'lms-code';
  const S = { token: localStorage.getItem(TK) || '', home: null, subj: '', tab: 'tugas', run: null, saveT: null, timer: null };
  const COLORS = ['#7c5cff', '#22c55e', '#f97316', '#0ea5e9', '#ec4899', '#eab308', '#14b8a6', '#ef4444', '#8b5cf6', '#06b6d4'];
  const SUBJ_IC = ['📘', '📗', '📙', '📕', '📒', '📓', '🧪', '🌏', '🧮', '🎨', '⚽', '🎵', '💻', '🕌'];
  const subjIdx = id => { const i = (S.home ? S.home.subjects : []).findIndex(x => x.id === id); return i < 0 ? 0 : i; };
  const subjName = id => { const x = (S.home ? S.home.subjects : []).find(y => y.id === id); return x ? x.name : 'Umum'; };
  const fmtN = n => (+n || 0).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const tglJam = iso => { if (!iso) return ''; const d = new Date(String(iso).replace(' ', 'T')); return isNaN(d) ? '' : d.toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  function toast(msg, type) { const t = document.createElement('div'); t.className = 'toast ' + (type || 'ok'); t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3600); }
  function confirmBox(msg, ok) {
    return new Promise(res => {
      const r = $('#modal-root'); r.innerHTML = `<div class="modal-bg"><div class="modal"><p style="font-size:1.05rem">${msg}</p><div class="foot"><button class="btn ghost" id="cb-no">Batal</button><button class="btn" id="cb-ok">${esc(ok || 'Ya')}</button></div></div></div>`;
      $('#cb-no').onclick = () => { r.innerHTML = ''; res(false); }; $('#cb-ok').onclick = () => { r.innerHTML = ''; res(true); };
    });
  }
  async function api(path, body, method) {
    const r = await fetch('api/siswa/' + path, { method: method || (body ? 'POST' : 'GET'), cache: 'no-store', headers: Object.assign({ 'Content-Type': 'application/json' }, S.token ? { Authorization: 'Bearer ' + S.token } : {}), body: body ? JSON.stringify(body) : undefined });
    let d = {}; try { d = await r.json(); } catch (e) { /* */ }
    if (!r.ok) { const e = new Error(d.error || 'Koneksi bermasalah, coba lagi.'); e.status = r.status; if (r.status === 401 && S.token) { S.token = ''; localStorage.removeItem(TK); } throw e; }
    return d;
  }
  const mediaCache = {};
  async function fillMedia(root) {
    for (const el of $$('[data-media]', root)) {
      const id = el.dataset.media.replace(/^media:/, '');
      try { if (!mediaCache[id]) mediaCache[id] = (await api('media/' + id)).data; el.innerHTML = `<img src="${mediaCache[id]}" alt="" class="zoomable">`; } catch (e) { el.remove(); }
    }
  }
  const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{6,})/); return m ? m[1] : ''; };
  const isAns = v => { if (v === undefined || v === null || !String(v).trim()) return false; try { const j = JSON.parse(v); if (Array.isArray(j)) return j.some(x => x !== null && x !== ''); if (j && typeof j === 'object') return Object.keys(j).length > 0; } catch (e) { /* teks */ } return true; };
  function stop() { clearInterval(S.timer); clearTimeout(S.saveT); S.timer = null; }

  function header() {
    if (!S.home) { top.innerHTML = '<div class="bl-brand"><span class="bl-logo">🎒</span><b>Kelas Online</b></div>'; return; }
    const h = S.home;
    top.innerHTML = `<div class="bl-brand" data-go="home"><span class="bl-logo">🎒</span><span><b>Kelas Online</b><small>${esc(h.schoolName || '')}</small></span></div>
      <div class="bl-me"><span class="bl-av">${esc((h.student.name || '?').charAt(0).toUpperCase())}</span><span class="bl-me-t"><b>${esc(h.student.name)}</b><small>${esc(h.className)}</small></span><button class="btn ghost sm" id="bl-out" title="Keluar">⎋</button></div>`;
    $('#bl-out').onclick = async () => { if (!await confirmBox('Keluar dari Kelas Online?', 'Keluar')) return; try { await api('keluar', {}); } catch (e) { /* */ } S.token = ''; localStorage.removeItem(TK); S.home = null; stepCode(); };
    $('[data-go=home]').onclick = () => home();
  }

  /* ---------- 1. Masuk ---------- */
  function stepCode(err) {
    stop(); S.home = null; header();
    const pre = (new URLSearchParams(location.search).get('kelas') || localStorage.getItem(CK) || '').toUpperCase();
    view.innerHTML = `<div class="bl-card bl-login pop"><div class="bl-hero">🎒</div><h1>Masuk Kelas Online</h1><p class="muted">Masukkan <b>kode kelas</b> dari gurumu.</p>
      ${err ? `<div class="note warn">${esc(err)}</div>` : ''}
      <form id="f"><input id="code" class="bl-code" maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="KODE KELAS" value="${esc(pre)}"><button class="btn lg bl-go" type="submit">Lanjut →</button></form>
      <div class="alt-way"><span>Mau ikut ujian atau kuis?</span><a class="alt-btn" href="gabung.html" style="--th:330"><span class="alt-ic">🎮</span>Gabung dengan kode ujian/kuis</a></div></div>`;
    const inp = $('#code'); inp.focus();
    $('#f').onsubmit = async e => {
      e.preventDefault(); const code = inp.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length < 4) return toast('Kode kelas belum lengkap.', 'bad');
      const b = $('#f button'); b.disabled = true; b.textContent = 'Memeriksa…';
      try { const k = await api('kelas', { code }); localStorage.setItem(CK, code); stepName(code, k); } catch (er) { b.disabled = false; b.textContent = 'Lanjut →'; toast(er.message, 'bad'); }
    };
  }
  function stepName(code, k) {
    let chosen = null;
    view.innerHTML = `<div class="bl-card bl-login pop"><div class="small muted">${esc(k.schoolName || '')}</div><h1>${esc(k.className)}</h1><p class="muted">Pilih namamu, lalu isi NIS.</p>
      <input id="q" placeholder="🔍 Cari nama…" autocomplete="off"><div class="bl-names" id="names"></div>
      <form id="f" class="hidden"><label class="field"><span id="who"></span><input id="nis" inputmode="numeric" autocomplete="off" placeholder="NIS"></label><button class="btn lg bl-go" type="submit">Masuk 🚀</button></form>
      <button class="btn ghost sm" id="back" style="margin-top:10px">← Ganti kode kelas</button></div>`;
    const draw = () => {
      const f = $('#q').value.trim().toLowerCase();
      $('#names').innerHTML = k.students.filter(s => !f || s.name.toLowerCase().includes(f)).map(s => `<button type="button" class="bl-name ${chosen && chosen.id === s.id ? 'on' : ''}" data-id="${esc(s.id)}"><span class="bl-av sm">${esc(s.name.charAt(0).toUpperCase())}</span>${esc(s.name)}</button>`).join('') || '<p class="muted small">Nama tidak ditemukan.</p>';
      $$('#names .bl-name').forEach(b => b.onclick = () => { chosen = k.students.find(s => s.id === b.dataset.id); draw(); $('#f').classList.remove('hidden'); $('#who').textContent = 'NIS ' + chosen.name; if (chosen.needNis) $('#nis').focus(); else $('#f button').focus(); });
    };
    $('#q').oninput = draw; draw();
    $('#back').onclick = () => { localStorage.removeItem(CK); history.replaceState(null, '', location.pathname); stepCode(); };
    $('#f').onsubmit = async e => {
      e.preventDefault(); if (!chosen) return;
      try { const r = await api('masuk', { code, studentId: chosen.id, nis: $('#nis').value.trim() }); S.token = r.token; localStorage.setItem(TK, r.token); toast('Halo, ' + chosen.name + '! 👋'); home(); }
      catch (er) { toast(er.message, 'bad'); }
    };
  }

  /* ---------- 2. Beranda ---------- */
  async function home() {
    stop();
    try { S.home = await api('beranda'); } catch (e) { if (e.status === 401) return stepCode(); view.innerHTML = `<div class="bl-card"><p>${esc(e.message)}</p><button class="btn" id="re">Coba lagi</button></div>`; $('#re').onclick = home; return; }
    header(); drawHome();
  }
  function drawHome() {
    const h = S.home, items = h.items.filter(it => !S.subj || it.subjectId === S.subj);
    const tugas = items.filter(i => i.kind === 'tugas'), materi = items.filter(i => i.kind === 'materi');
    const todo = tugas.filter(i => !i.work.count), done = tugas.filter(i => i.work.count);
    const allTodo = h.items.filter(i => i.kind === 'tugas' && !i.work.count).length;
    const kb = h.kabar || { pengumuman: [], terakhir: 0 }, unread = S.tab !== 'kelas' && kb.terakhir > (+localStorage.getItem(SEEN) || 0);
    const card = it => {
      const c = COLORS[subjIdx(it.subjectId) % COLORS.length], ic = it.kind === 'tugas' ? '📝' : SUBJ_IC[subjIdx(it.subjectId) % SUBJ_IC.length];
      let badge = '';
      if (it.kind === 'tugas') badge = it.work.count ? `<span class="bl-badge ok">✔ Selesai${it.work.best !== null ? ' · ' + fmtN(it.work.best) : ''}</span>` : it.work.open ? '<span class="bl-badge pri">▶ Lanjutkan</span>' : it.late ? '<span class="bl-badge bad">⏰ Terlambat</span>' : it.due ? `<span class="bl-badge warn">⏳ ${esc(tglJam(it.due))}</span>` : '<span class="bl-badge">Belum dikerjakan</span>';
      else badge = it.read === 'done' ? '<span class="bl-badge ok">✔ Dipelajari</span>' : it.read ? '<span class="bl-badge">Dibuka</span>' : '<span class="bl-badge pri">Baru</span>';
      return `<button class="bl-item" data-it="${esc(it.id)}" style="--c:${c}"><span class="bl-it-ic">${ic}</span><span class="bl-it-t"><small>${esc(subjName(it.subjectId))}</small><b>${esc(it.title)}</b>${it.kind === 'tugas' ? `<small>${it.questionCount} soal${it.duration ? ' · ' + it.duration + ' menit' : ''}</small>` : ''}</span>${badge}</button>`;
    };
    view.innerHTML = `<div class="bl-hello pop"><div><h2>Halo, ${esc(h.student.name.split(' ')[0])}! 👋</h2><p>${allTodo ? `Ada <b>${allTodo} tugas</b> yang menunggu.` : 'Semua tugas sudah beres. Mantap! 🎉'}</p></div><div class="bl-hello-ic">${allTodo ? '📝' : '🏆'}</div></div>
      ${h.subjects.length ? `<div class="bl-chips"><button class="bl-chip ${!S.subj ? 'on' : ''}" data-s="">Semua</button>${h.subjects.map((x, i) => `<button class="bl-chip ${S.subj === x.id ? 'on' : ''}" data-s="${esc(x.id)}" style="--c:${COLORS[i % COLORS.length]}">${SUBJ_IC[i % SUBJ_IC.length]} ${esc(x.name)}</button>`).join('')}</div>` : ''}
      ${kb.pengumuman.length ? `<div class="kb-ann-list">${kb.pengumuman.map(p => `<button class="kb-ann ${p.pinned ? 'pin' : ''}" data-t="kelas"><span class="kb-ann-ic">${p.pinned ? '📌' : '📢'}</span><span class="kb-ann-t"><small>${esc(p.name)} · ${ago(p.at)}</small><span>${esc(p.body.length > 160 ? p.body.slice(0, 160) + '…' : p.body)}</span></span></button>`).join('')}</div>` : ''}
      ${(h.jadwal || []).length ? `<div class="bl-jd"><h3 class="bl-h">📅 Jadwal Ujian</h3><div class="jd-agenda">${h.jadwal.slice(0, 4).map(jdItem).join('')}</div></div>` : ''}
      ${(h.sertifikat || []).length ? `<div class="bl-jd"><h3 class="bl-h">🏅 Sertifikatku</h3><div class="sf-chips">${h.sertifikat.map(sfItem).join('')}</div></div>` : ''}
      ${h.poin ? `<button class="pt-strip" data-t="juara"><span class="pt-lv">${h.poin.level.icon}</span><span class="pt-st"><b>${esc(h.poin.level.name)} · ${h.poin.total} poin</b><span class="pt-bar"><i style="width:${h.poin.level.next ? Math.round((h.poin.total - h.poin.level.min) / (h.poin.level.next - h.poin.level.min) * 100) : 100}%"></i></span><small>${h.poin.level.next ? (h.poin.level.next - h.poin.total) + ' poin lagi menuju ' + esc(h.poin.level.nextName) : 'Level tertinggi!'} · 🏅 ${h.poin.badges} lencana</small></span><span class="pt-go">›</span></button>` : ''}
      <div class="bl-tabs"><button class="${S.tab === 'tugas' ? 'on' : ''}" data-t="tugas">📝 Tugas <span>${todo.length}</span></button><button class="${S.tab === 'materi' ? 'on' : ''}" data-t="materi">📘 Materi <span>${materi.length}</span></button><button class="${S.tab === 'kelas' ? 'on' : ''}" data-t="kelas">💬 Kelas ${unread ? '<i class="kb-dot"></i>' : ''}</button><button class="${S.tab === 'juara' ? 'on' : ''}" data-t="juara">🏆 Prestasi</button></div>
      ${S.tab === 'juara' ? '<div id="pt-box"><p class="muted small">Memuat…</p></div>' : S.tab === 'kelas' ? '<div id="kb-box" class="kb-box"><p class="muted small">Memuat…</p></div>' : S.tab === 'tugas' ? `${todo.length ? `<h3 class="bl-h">Belum dikerjakan</h3><div class="bl-list">${todo.map(card).join('')}</div>` : ''}${done.length ? `<h3 class="bl-h">Sudah dikerjakan</h3><div class="bl-list">${done.map(card).join('')}</div>` : ''}${!tugas.length ? '<div class="bl-empty">🎈<p>Belum ada tugas.</p></div>' : ''}`
        : (materi.length ? `<div class="bl-list">${materi.map(card).join('')}</div>` : '<div class="bl-empty">📚<p>Belum ada materi.</p></div>')}`;
    $$('[data-s]').forEach(b => b.onclick = () => { S.subj = b.dataset.s; drawHome(); });
    $$('[data-t]').forEach(b => b.onclick = () => { S.tab = b.dataset.t; drawHome(); });
    $$('[data-it]').forEach(b => b.onclick = () => openItem(b.dataset.it));
    if (S.tab === 'kelas') thread($('#kb-box'), '');
    if (S.tab === 'juara') prestasi($('#pt-box'));
    // lencana baru sejak terakhir dibuka → rayakan
    if (h.poin) { const k = 'lms-badges', prev = localStorage.getItem(k); if (prev !== null && h.poin.badges > +prev) { toast('🎉 Kamu mendapat lencana baru! Lihat di Prestasi.'); confetti(); } localStorage.setItem(k, String(h.poin.badges)); }
  }
  const JDC = { harian: ['Sumatif Harian', '#0ea5e9'], sts: ['Sumatif Tengah Semester', '#8b5cf6'], sas: ['Sumatif Akhir Semester', '#ef4444'], sat: ['Sumatif Akhir Tahun', '#f97316'], anbk: ['Simulasi ANBK', '#10b981'], praktik: ['Ujian Praktik', '#eab308'], lain: ['Ujian', '#64748b'] };
  const HR = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], BL = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const jdItem = j => { const k = JDC[j.jenis] || JDC.lain, d = new Date(j.date + 'T00:00:00'), dd = Math.round((d - new Date(new Date().toDateString())) / 864e5);
    return `<div class="jd-row" style="--jc:${k[1]}"><div class="jd-day"><b>${d.getDate()}</b><small>${HR[d.getDay()]} · ${BL[d.getMonth()]}</small></div><div class="jd-info"><b>${esc(j.mapel || j.title || k[0])}</b><div class="small muted">${[j.mapel && j.title ? j.title : '', j.start ? j.start + (j.end ? '–' + j.end : '') : '', j.room ? 'Ruang ' + j.room : ''].filter(Boolean).map(esc).join(' · ')}</div>${j.note ? `<div class="small">📌 ${esc(j.note)}</div>` : ''}</div><span class="jd-tag">${dd === 0 ? 'Hari ini' : dd === 1 ? 'Besok' : dd + ' hari lagi'}</span></div>`; };
  const sfItem = c => `<a class="sf-chip" href="cek.html?k=${encodeURIComponent(c.code)}" target="_blank" rel="noopener"><span>🏅</span><span><b>${esc(c.predikat || c.title)}</b><small>${esc(c.predikat ? c.title : '')}</small></span><em>Lihat ›</em></a>`;
  async function prestasi(box) {
    if (!box) return;
    let d; try { d = await api('prestasi'); } catch (e) { box.innerHTML = `<p class="small muted">${esc(e.message)}</p>`; return; }
    const m = d.me, L = m.level, pct = L.next ? Math.round((m.total - L.min) / (L.next - L.min) * 100) : 100, got = m.badges.filter(b => b.got).length;
    const medal = r => r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : r;
    box.innerHTML = `<div class="bl-card pt-hero pop"><div class="pt-big">${L.icon}</div><div class="pt-hero-t"><small>Level ${L.no}</small><h2>${esc(L.name)}</h2><div class="pt-pts"><b>${m.total}</b> poin${d.board ? ` · peringkat <b>${m.rank}</b> dari ${d.size}` : ''}</div>
        <div class="pt-bar lg"><i style="width:${pct}%"></i></div><small>${L.next ? `${L.next - m.total} poin lagi menuju <b>${esc(L.nextName)}</b>` : 'Kamu sudah di level tertinggi! 👑'}</small></div></div>
      <h3 class="bl-h">🏅 Lencana <small class="muted">${got}/${m.badges.length}</small></h3>
      <div class="pt-badges">${m.badges.map(b => `<div class="pt-badge ${b.got ? 'got' : ''}" title="${esc(b.how)}"><span>${b.got ? b.icon : '🔒'}</span><b>${esc(b.name)}</b><small>${esc(b.how)}</small></div>`).join('')}</div>
      <h3 class="bl-h">✨ Asal poinmu</h3>
      <div class="bl-card pt-rin">${m.rincian.map(r => `<div><span>${r[0]} ${esc(r[1])}</span><b>${r[2] > 0 ? '+' : ''}${r[2]}</b></div>`).join('')}<p class="small muted" style="margin:8px 0 0">Kumpulkan tugas (lebih awal = bonus), pelajari materi, hadir setiap hari, dan aktif bertanya untuk menambah poin.</p></div>
      ${d.board ? `<h3 class="bl-h">🏆 Papan Juara Kelas</h3><div class="bl-card pt-board">${d.board.map(x => `<div class="pt-row ${x.me ? 'me' : ''} ${x.rank <= 3 ? 'top' : ''}"><span class="pt-rk">${medal(x.rank)}</span><span class="pt-nm">${x.icon} ${esc(x.name)}${x.me ? ' <em>(kamu)</em>' : ''}</span><small>🏅 ${x.badges}</small><b>${x.total}</b></div>`).join('')}</div>` : '<p class="small muted">Papan juara kelas sedang disembunyikan guru.</p>'}`;
  }

  /* ---------- Pengumuman & diskusi kelas ---------- */
  const rich = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener nofollow">$1</a>').replace(/\n/g, '<br>');
  const ago = ms => { const d = (Date.now() - ms) / 60000; return d < 1 ? 'baru saja' : d < 60 ? Math.floor(d) + ' mnt lalu' : d < 1440 ? Math.floor(d / 60) + ' jam lalu' : new Date(ms).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }); };
  const SEEN = 'lms-kabar-seen';
  async function thread(box, itemId) {
    if (!box) return;
    const q = itemId ? '?item=' + encodeURIComponent(itemId) : '';
    let d; try { d = await api('kabar' + q); } catch (e) { box.innerHTML = `<p class="small muted">${esc(e.message)}</p>`; return; }
    if (!itemId) { try { localStorage.setItem(SEEN, String(d.now || Date.now())); } catch (e) { /* */ } }
    const av = p => `<span class="kb-av ${p.by}">${p.by === 'guru' ? '👩‍🏫' : esc((p.name || '?').charAt(0).toUpperCase())}</span>`;
    const one = (p, child) => `<div class="kb-post ${child ? 'kb-rep' : ''} ${p.announce ? 'ann' : ''} ${p.pinned ? 'pin' : ''} ${p.by}">${av(p)}<div class="kb-b">
      <div class="kb-h"><b>${esc(p.name)}</b>${p.by === 'guru' ? '<span class="kb-tag g">Guru</span>' : p.mine ? '<span class="kb-tag">Kamu</span>' : ''}${p.pinned ? '<span class="kb-tag pin">📌 Disematkan</span>' : ''}${p.announce ? '<span class="kb-tag ann">📢 Pengumuman</span>' : ''}<small>${ago(p.at)}${p.edited ? ' · diubah' : ''}</small>${p.mine ? `<button class="kb-x" data-del="${p.id}" title="Hapus">🗑</button>` : ''}</div>
      <div class="kb-txt">${rich(p.body)}</div>
      ${!child ? `${(p.replies || []).map(r => one(r, true)).join('')}${d.open ? `<button class="kb-reply" data-rep="${p.id}">↩ Balas${p.replies && p.replies.length ? ' · ' + p.replies.length + ' balasan' : ''}</button><form class="kb-rf hidden" data-rf="${p.id}"><textarea maxlength="1000" rows="2" placeholder="Tulis balasan…"></textarea><button class="btn sm">Kirim</button></form>` : ''}` : ''}</div></div>`;
    box.innerHTML = `${d.open ? `<form class="kb-new" id="kb-new"><textarea maxlength="1000" rows="2" placeholder="${itemId ? 'Ada yang belum paham? Tanyakan di sini…' : 'Tulis pertanyaan atau pesan untuk kelas…'}"></textarea><div class="kb-new-f"><small class="muted">Sopan & saling menghargai ya 🙂 Guru bisa melihat semua tulisan.</small><button class="btn sm bl-go">Kirim ➤</button></div></form>`
      : '<div class="note">🔒 Diskusi kelas sedang ditutup guru. Kamu tetap bisa membaca pengumuman.</div>'}
      <div class="kb-list">${d.posts.length ? d.posts.map(p => one(p)).join('') : `<div class="bl-empty">💬<p>${itemId ? 'Belum ada pertanyaan di sini.' : 'Belum ada pengumuman atau diskusi.'}</p></div>`}</div>`;
    const send = async (ta, extra) => {
      const body = ta.value.trim(); if (!body) return toast('Tulis pesannya dulu.', 'bad');
      const btn = ta.form.querySelector('button'); btn.disabled = true;
      try { await api('kabar', Object.assign({ body, itemId: itemId || '' }, extra || {})); toast('Terkirim ✔'); thread(box, itemId); } catch (e) { btn.disabled = false; toast(e.message, 'bad'); }
    };
    const nf = $('#kb-new', box); if (nf) nf.onsubmit = e => { e.preventDefault(); send(nf.querySelector('textarea')); };
    $$('[data-rep]', box).forEach(b => b.onclick = () => { const f = $(`[data-rf="${b.dataset.rep}"]`, box); f.classList.toggle('hidden'); f.querySelector('textarea').focus(); });
    $$('[data-rf]', box).forEach(f => f.onsubmit = e => { e.preventDefault(); send(f.querySelector('textarea'), { parentId: +f.dataset.rf }); });
    $$('[data-del]', box).forEach(b => b.onclick = async () => { if (!await confirmBox('Hapus tulisanmu ini?', 'Hapus')) return; try { await api('kabar/' + b.dataset.del + '/hapus', {}); thread(box, itemId); } catch (e) { toast(e.message, 'bad'); } });
  }

  /* ---------- 3. Materi & tugas ---------- */
  async function openItem(id) {
    stop();
    let d; try { d = (await api('item/' + encodeURIComponent(id))).item; } catch (e) { toast(e.message, 'bad'); return home(); }
    const c = COLORS[subjIdx(d.subjectId) % COLORS.length];
    const back = '<button class="btn ghost sm bl-back" id="back">← Kembali</button>';
    if (d.kind === 'materi') {
      const yt = ytId(d.youtube);
      view.innerHTML = `${back}<article class="bl-card bl-materi pop" style="--c:${c}"><div class="bl-sub">${esc(subjName(d.subjectId))}</div><h1>${esc(d.title)}</h1>
        ${yt ? `<div class="bl-video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(yt)}" title="Video materi" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>` : d.youtube ? `<p><a class="alt-btn" style="--th:0" href="${esc(d.youtube)}" target="_blank" rel="noopener"><span class="alt-ic">▶</span>Tonton video</a></p>` : ''}
        <div class="bl-text">${String(d.body || '').split(/\n{2,}/).map(p => `<div class="bl-p">${QT.rich(p)}</div>`).join('')}</div>
        ${(d.images || []).map(r => `<figure class="bl-fig" data-media="${esc(r)}">🖼 memuat gambar…</figure>`).join('')}
        ${(d.links || []).length ? `<div class="bl-links">${d.links.map(l => `<a class="btn soft" target="_blank" rel="noopener" href="${esc(l.u)}">🔗 ${esc(l.t || l.u)}</a>`).join('')}</div>` : ''}
        <button class="btn lg bl-go" id="done" ${d.done ? 'disabled' : ''}>${d.done ? '✔ Sudah dipelajari' : '✔ Saya sudah mempelajari ini'}</button></article>
        <section class="bl-card kb-box"><h3 class="bl-h" style="margin-top:0">💬 Tanya-jawab materi ini</h3><div id="kb-item"></div></section>`;
      thread($('#kb-item'), id);
      fillMedia(view);
      $('#done').onclick = async () => { try { await api('item/' + encodeURIComponent(id) + '/selesai', {}); toast('Hebat! Materi ditandai selesai. ⭐'); home(); } catch (e) { toast(e.message, 'bad'); } };
    } else {
      const w = d.work, left = d.attempts > 0 ? Math.max(0, d.attempts - w.done.length) : null;
      const canStart = w.open !== null || left === null || left > 0;
      view.innerHTML = `${back}<div class="bl-card bl-tugas pop" style="--c:${c}"><div class="bl-sub">${esc(subjName(d.subjectId))}</div><h1>${esc(d.title)}</h1>
        ${d.desc ? `<div class="bl-text">${QT.rich(d.desc)}</div>` : ''}
        ${d.adaptif ? `<div class="ad-intro"><span class="ad-intro-ic">🧠</span><div><b>Latihan adaptif</b><small>Soal muncul satu per satu dan menyesuaikan kemampuanmu: jawab benar → soal lebih menantang, salah → soal lebih mudah. Kamu langsung tahu jawabannya benar atau belum.</small></div></div>` : ''}
        <div class="bl-facts"><span>📋 ${d.questionCount} soal</span><span>⏱ ${d.duration ? d.duration + ' menit' : 'Tanpa batas waktu'}</span><span>🔁 ${d.attempts > 0 ? d.attempts + ' kesempatan' : 'Kesempatan tak terbatas'}</span>${d.due ? `<span class="${d.late ? 'late' : ''}">📅 Batas ${esc(tglJam(d.due))}${d.late ? ' (lewat)' : ''}</span>` : ''}</div>
        ${w.done.length ? `<h3 class="bl-h">Riwayat</h3><div class="bl-att">${w.done.map(x => `<div><span>Percobaan ${x.attempt}</span><small>${esc(tglJam(x.at))}</small><b>${x.score === null ? '✔ Terkirim' : fmtN(x.score)}</b>${x.needsReview ? '<small>menunggu koreksi guru</small>' : ''}</div>`).join('')}</div>` : ''}
        <div class="btns" style="margin-top:16px">${canStart ? `<button class="btn lg bl-go" id="start">${w.open !== null ? '▶ Lanjutkan Mengerjakan' : w.done.length ? '🔁 Kerjakan Lagi' : '🚀 Mulai Mengerjakan'}</button>` : '<div class="note">Kesempatan mengerjakan sudah habis.</div>'}
          ${d.canReview ? '<button class="btn soft lg" id="rev">💡 Lihat Pembahasan</button>' : ''}</div>
        ${left !== null && w.open === null && left > 0 && w.done.length ? `<p class="small muted">Sisa ${left} kesempatan. Nilai yang dipakai adalah nilai terbaikmu.</p>` : ''}</div>
        <section class="bl-card kb-box"><h3 class="bl-h" style="margin-top:0">💬 Tanya guru tentang tugas ini</h3><div id="kb-item"></div></section>`;
      thread($('#kb-item'), id);
      if ($('#start')) $('#start').onclick = () => startTask(d);
      if ($('#rev')) $('#rev').onclick = () => review(d);
    }
    $('#back').onclick = home;
    window.scrollTo(0, 0);
  }

  /* ---------- 4. Mengerjakan ---------- */
  async function startTask(item) {
    if (item.adaptif) return adStart(item);
    let r; try { r = await api('item/' + encodeURIComponent(item.id) + '/mulai', {}); } catch (e) { return toast(e.message, 'bad'); }
    if (window.Quran) await Quran.fixAll(r.questions);
    S.run = { item, qs: r.questions, ans: r.answers || {}, idx: 0, startedAt: r.startedAt, duration: r.duration, skew: Date.now() - r.serverTime, attempt: r.attempt, sending: false, watch: typeof r.watch === 'number' ? r.watch : -1 };
    const W = S.run.watch, rules = W >= 0 ? `<div class="note warn" style="text-align:left;margin:12px 0">🛡 <b>Tugas ini diawasi.</b> Layar akan menjadi penuh. <b>Jangan keluar dari halaman soal</b> (pindah aplikasi/tab, membuka notifikasi, tombol Kembali) — setiap kali keluar tercatat dan dilaporkan ke guru${W > 0 ? `; setelah <b>${W} kali</b>, jawaban <b>dikumpulkan otomatis</b>` : ''}.</div>` : '';
    if ((r.instructions || W >= 0) && !Object.keys(S.run.ans).length) {
      view.innerHTML = `<div class="bl-card pop"><h2>📋 Petunjuk</h2>${r.instructions ? QT.instructionsHTML(r.instructions, r.questions.map(q => q.type)) : ''}${rules}<button class="btn lg bl-go" id="go">Mulai →</button></div>`;
      $('#go').onclick = renderQ;
    } else renderQ();
  }
  const answered = q => isAns(S.run.ans[q.id]);
  function persist() {
    clearTimeout(S.saveT);
    S.saveT = setTimeout(() => { api('item/' + encodeURIComponent(S.run.item.id) + '/simpan', { answers: S.run.ans }).catch(() => {}); }, 1200);
  }
  async function uploadMedia(dataUrl) { const r = await api('item/' + encodeURIComponent(S.run.item.id) + '/unggah', { data: dataUrl }); return 'media:' + r.id; }
  // Pengawasan anti-nyontek (bila diaktifkan guru untuk tugas ini)
  function watch() {
    const R = S.run; if (!window.Awas || !R || R.watch < 0 || Awas.active()) return;
    Awas.start({ max: R.watch, report: () => api('item/' + encodeURIComponent(R.item.id) + '/pelanggaran', {}), onLocked: () => submit(true) });
  }
  function renderQ() {
    clearInterval(S.timer); watch();
    const R = S.run, qs = R.qs, q = qs[R.idx], done = qs.filter(answered).length;
    view.innerHTML = `<div class="bl-run-top">${R.watch >= 0 ? '<span class="pill bad small">🛡 Diawasi</span>' : '<button class="btn ghost sm" id="pause">⏸ Simpan & keluar</button>'}<div class="bl-progress"><i style="width:${done / qs.length * 100}%"></i></div>${R.duration ? '<span class="bl-timer" id="timer">--:--</span>' : `<span class="small"><b id="dn">${done}</b>/${qs.length}</span>`}</div>
      <div class="bl-card bl-q pop"><div class="bl-qn"><span>${R.idx + 1}</span><small>Soal ${R.idx + 1} dari ${qs.length}</small></div>
        ${QT.passageHTML(q)}
        ${q.image && ['titik', 'label', 'gambar'].indexOf(q.type) < 0 ? `<img src="${q.image}" alt="" class="q-img zoomable">` : ''}
        ${q.type === 'seret' || q.type === 'dropdown' ? '' : `${QT.speakBtn(q)}<div class="q-text bl-qt">${QT.rich(q.text, q)}</div>`}
        <div id="qt-host"></div>
        <div class="bl-nav"><button class="btn ghost" id="prev" ${R.idx ? '' : 'disabled'}>←</button>${R.idx < qs.length - 1 ? '<button class="btn lg" id="next">Berikutnya →</button>' : '<button class="btn ok lg" id="sub">✔ Kumpulkan</button>'}</div></div>
      <div class="bl-card"><div class="qnav">${qs.map((x, i) => `<button class="${i === R.idx ? 'cur' : answered(x) ? 'done' : ''}" data-i="${i}">${i + 1}</button>`).join('')}</div>
        <button class="btn ok" style="width:100%;margin-top:12px" id="sub2">✔ Kumpulkan Jawaban</button></div>`;
    const go = i => { R.idx = i; renderQ(); window.scrollTo(0, 0); };
    QT.mount($('#qt-host'), q, R.ans[q.id], {
      media: uploadMedia,
      onChange: v => {
        R.ans[q.id] = v; persist();
        const b = $$('.qnav button')[R.idx]; if (b) b.classList.toggle('done', answered(q));
        const n = qs.filter(answered).length, dn = $('#dn'); if (dn) dn.textContent = n; $('.bl-progress i').style.width = (n / qs.length * 100) + '%';
      }
    });
    if ($('#prev')) $('#prev').onclick = () => go(R.idx - 1);
    if ($('#next')) $('#next').onclick = () => go(R.idx + 1);
    $$('.qnav button').forEach(b => b.onclick = () => go(+b.dataset.i));
    [$('#sub'), $('#sub2')].forEach(b => b && (b.onclick = () => submit(false)));
    if ($('#pause')) $('#pause').onclick = async () => { clearTimeout(S.saveT); try { await api('item/' + encodeURIComponent(R.item.id) + '/simpan', { answers: R.ans }); } catch (e) { /* */ } toast('Jawaban tersimpan. Lanjutkan kapan saja.'); openItem(R.item.id); };
    if (R.duration) {
      const tick = () => {
        const left = R.duration * 60 - Math.floor((Date.now() - R.skew - R.startedAt) / 1000), el = $('#timer'); if (!el) return clearInterval(S.timer);
        if (left <= 0) { clearInterval(S.timer); toast('Waktu habis! Jawaban dikumpulkan otomatis.', 'bad'); return submit(true); }
        el.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'); el.classList.toggle('low', left < 60);
      };
      tick(); S.timer = setInterval(tick, 1000);
    }
  }
  async function submit(force) {
    const R = S.run; if (!R || R.sending) return;
    const left = R.qs.filter(q => q.type !== 'slide' && !answered(q)).length;
    if (!force && !await confirmBox(left ? `Masih ada <b>${left} soal</b> yang belum dijawab. Tetap kumpulkan?` : 'Kumpulkan jawaban sekarang?', 'Kumpulkan')) return;
    R.sending = true; stop();
    try {
      const r = await api('item/' + encodeURIComponent(R.item.id) + '/kumpul', { answers: R.ans });
      if (window.Awas) Awas.stop();
      const sc = r.result ? r.result.score : null;
      view.innerHTML = `<div class="bl-card bl-result pop"><div class="bl-hero">${sc === null ? '📨' : sc >= 75 ? '🏆' : sc >= 50 ? '👍' : '💪'}</div><h1>${sc === null ? 'Jawaban terkirim!' : sc >= 75 ? 'Luar biasa!' : sc >= 50 ? 'Bagus!' : 'Tetap semangat!'}</h1>
        ${sc !== null ? `<div class="bl-score">${fmtN(sc)}</div><p class="muted">${fmtN(r.result.earned)} dari ${fmtN(r.result.total)} poin</p>${r.result.needsReview ? '<p class="note warn">Soal uraian/gambar/rekaman akan dikoreksi guru. Nilai bisa berubah.</p>' : ''}` : '<p class="muted">Nilai akan diumumkan oleh guru.</p>'}
        <div class="btns" style="justify-content:center;margin-top:14px">${r.canReview ? '<button class="btn soft lg" id="rev">💡 Lihat Pembahasan</button>' : ''}<button class="btn lg" id="home">🏠 Beranda</button></div>
        ${r.attemptsLeft ? `<p class="small muted">Masih ada ${r.attemptsLeft} kesempatan lagi untuk memperbaiki nilai.</p>` : ''}</div>`;
      if (sc !== null && sc >= 75) confetti();
      if ($('#rev')) $('#rev').onclick = () => review(R.item, r.attempt);
      $('#home').onclick = home; S.run = null;
    } catch (e) { R.sending = false; toast(e.message, 'bad'); if (e.status === 409) openItem(R.item.id); else renderQ(); }
  }

  /* ---------- Latihan adaptif (v5.41) ---------- */
  const AD_LV = { 1: ['🌱', 'Mudah', '#22c55e'], 2: ['🌿', 'Sedang', '#f59e0b'], 3: ['🌳', 'Sulit', '#ef4444'] };
  function adPath(path, n) {
    const cells = []; for (let i = 0; i < n; i++) { const x = path[i]; cells.push(x ? `<i class="${x.ok ? 'ok' : x.p ? 'pt' : 'no'}" style="--lv:${x.l}" title="Soal ${i + 1}: ${AD_LV[x.l][1]} — ${x.ok ? 'benar' : x.p ? 'sebagian' : 'belum tepat'}"></i>` : `<i class="${i === path.length ? 'cur' : ''}"></i>`); }
    return `<div class="ad-path">${cells.join('')}</div>`;
  }
  function adMeter(th) { const pct = Math.round((th - 1) / 2 * 100); return `<div class="ad-meter" title="Perkiraan kemampuanmu"><span>Kemampuan</span><div><i style="width:${Math.max(6, pct)}%"></i></div><b>${th >= 2.5 ? 'Mahir' : th >= 1.75 ? 'Cakap' : 'Dasar'}</b></div>`; }
  async function adStart(item) {
    let r; try { r = await api('item/' + encodeURIComponent(item.id) + '/mulai', {}); } catch (e) { return toast(e.message, 'bad'); }
    S.run = { item, ad: r, ans: {} };
    if (r.instructions && r.step === 1 && !r.path.length) {
      view.innerHTML = `<div class="bl-card pop"><h2>📋 Petunjuk</h2>${QT.instructionsHTML(r.instructions, [])}<button class="btn lg bl-go" id="go">Mulai →</button></div>`;
      $('#go').onclick = adRender;
    } else adRender();
  }
  async function adRender() {
    const R = S.run, d = R.ad; if (!d) return;
    if (d.done) return adDone();
    const q = d.question; if (window.Quran) await Quran.fixAll([q]);
    const L = AD_LV[d.level] || AD_LV[2];
    view.innerHTML = `<div class="bl-run-top"><button class="btn ghost sm" id="pause">⏸ Lanjut nanti</button>${adPath(d.path, d.n)}<span class="bl-count">${d.step}/${d.n}</span></div>
      <div class="bl-card bl-q pop ad-q" style="--adc:${L[2]}"><div class="bl-qn"><span>${d.step}</span><small>Soal ${d.step} dari ${d.n}</small><em class="ad-lv">${L[0]} ${L[1]}</em></div>
        ${QT.passageHTML(q)}
        ${q.image && ['titik', 'label', 'gambar'].indexOf(q.type) < 0 ? `<img src="${q.image}" alt="" class="q-img zoomable">` : ''}
        ${q.type === 'seret' || q.type === 'dropdown' ? '' : `${QT.speakBtn(q)}<div class="q-text bl-qt">${QT.rich(q.text, q)}</div>`}
        <div id="qt-host"></div>
        <div id="ad-fb"></div>
        <div class="bl-nav"><span></span><button class="btn lg" id="ad-go" disabled>✔ Periksa Jawaban</button></div></div>
      <div class="bl-card">${adMeter(d.th)}</div>`;
    let val = '';
    QT.mount($('#qt-host'), q, '', { onChange: v => { val = v; $('#ad-go').disabled = !isAns(v); } });
    $('#pause').onclick = () => { toast('Progresmu tersimpan. Lanjutkan kapan saja.'); openItem(R.item.id); };
    $('#ad-go').onclick = async () => {
      const b = $('#ad-go'); if (b.disabled) return; b.disabled = true;
      let r; try { r = await api('item/' + encodeURIComponent(R.item.id) + '/jawab', { qid: q.id, answer: val }); } catch (e) { b.disabled = false; toast(e.message, 'bad'); if (e.status === 409) openItem(R.item.id); return; }
      const f = r.feedback || {};
      $$('#qt-host input, #qt-host button, #qt-host select, #qt-host textarea').forEach(x => { x.disabled = true; });
      $('#qt-host').classList.add('ad-locked');
      $('#ad-fb').innerHTML = `<div class="ad-fb ${f.correct ? 'ok' : f.partial ? 'pt' : 'no'} pop"><div class="ad-fb-ic">${f.correct ? '🎉' : f.partial ? '🙂' : '💡'}</div><div><b>${f.correct ? ['Benar! Hebat!', 'Tepat sekali!', 'Mantap, benar!'][d.step % 3] : f.partial ? 'Hampir benar!' : 'Belum tepat, tidak apa-apa!'}</b>
        ${f.key ? `<small>Jawaban benar: <b>${esc(f.key)}</b></small>` : ''}<small>${r.done ? 'Latihan selesai — lihat hasilnya.' : f.correct ? 'Soal berikutnya sedikit lebih menantang.' : 'Soal berikutnya disesuaikan agar kamu bisa menguatkan pemahaman.'}</small></div></div>`;
      b.textContent = r.done ? '🏁 Lihat Hasil' : 'Soal Berikutnya →'; b.disabled = false; b.classList.add('ok');
      const top = $('.ad-path'); if (top) top.outerHTML = adPath(r.path, r.n);
      b.onclick = () => { R.ad = r; adRender(); window.scrollTo(0, 0); };
    };
  }
  function adDone() {
    const R = S.run, d = R.ad, x = d.done, sc = x.score;
    const lv = d.path.map(p => p.l), up = lv.length ? lv[lv.length - 1] - lv[0] : 0;
    view.innerHTML = `<div class="bl-card bl-result pop"><div class="bl-hero">${d.th >= 2.5 ? '🏆' : d.th >= 1.75 ? '🌟' : '💪'}</div><h1>Latihan selesai!</h1>
      <p class="muted">${x.correct} dari ${x.total} soal benar · tingkat akhir <b>${esc(d.tingkat)}</b></p>
      ${sc !== null ? `<div class="bl-score">${fmtN(sc)}</div>` : ''}
      <div class="ad-chart">${d.path.map((p, i) => `<div class="ad-col"><i class="${p.ok ? 'ok' : p.p ? 'pt' : 'no'}" style="height:${p.l * 30}%"></i><small>${i + 1}</small></div>`).join('')}</div>
      <p class="small muted">Tinggi batang = tingkat kesulitan soal (🌱 mudah, 🌿 sedang, 🌳 sulit). ${up > 0 ? 'Kamu berhasil naik ke soal yang lebih sulit — keren!' : up < 0 ? 'Ulangi latihan setelah membaca materi lagi, kamu pasti bisa naik tingkat.' : 'Terus berlatih untuk naik ke tingkat berikutnya.'}</p>
      <div class="btns" style="justify-content:center;margin-top:14px">${x.canReview ? '<button class="btn soft lg" id="rev">💡 Pembahasan</button>' : ''}${x.attemptsLeft === null || x.attemptsLeft > 0 ? '<button class="btn soft lg" id="again">🔁 Latihan Lagi</button>' : ''}<button class="btn lg" id="home">🏠 Beranda</button></div></div>`;
    if (sc !== null && sc >= 75) confetti();
    if ($('#rev')) $('#rev').onclick = () => review(R.item, d.attempt);
    if ($('#again')) $('#again').onclick = () => adStart(R.item);
    $('#home').onclick = () => { S.run = null; home(); };
  }
  async function review(item, attempt) {
    let d; try { d = await api('item/' + encodeURIComponent(item.id) + '/pembahasan' + (attempt ? '?attempt=' + attempt : '')); } catch (e) { return toast(e.message, 'bad'); }
    if (window.Quran && d.questions) await Quran.fixAll(d.questions);
    const ST = { benar: ['ok', '✔ Benar'], salah: ['bad', '✕ Salah'], sebagian: ['warn', '◐ Sebagian'], kosong: ['', '— Kosong'], 'perlu koreksi': ['warn', '✎ Dikoreksi guru'], dikoreksi: ['ok', '✎ Dikoreksi'] };
    const show = (q, a) => { try { return QT.answerHTML(q, a); } catch (e) { return esc(a || '–'); } };
    view.innerHTML = `<button class="btn ghost sm bl-back" id="back">← Kembali</button><div class="bl-card pop"><h1>💡 Pembahasan</h1><p class="muted">${esc(item.title)}${d.score !== null ? ' · nilai <b>' + fmtN(d.score) + '</b>' : ''}</p></div>
      ${d.questions.map((q, i) => { const s2 = ST[q.status] || ['', q.status || '']; return `<div class="bl-card bl-rev ${s2[0]}"><div class="bl-qn"><span>${i + 1}</span>${s2[1] ? `<b class="bl-badge ${s2[0]}">${s2[1]}</b>` : ''}</div>${QT.passageHTML(q)}<div class="q-text">${QT.rich(q.text, q)}</div>
        <div class="bl-ans"><div><small>Jawabanmu</small><div>${show(q, q.yours)}</div></div><div class="key"><small>Jawaban benar</small><div>${esc(q.key || '–')}</div></div></div></div>`; }).join('')}
      <button class="btn lg bl-go" id="home">🏠 Kembali ke Beranda</button>`;
    $('#back').onclick = () => openItem(item.id); $('#home').onclick = home; window.scrollTo(0, 0);
  }
  function confetti() {
    const box = document.createElement('div'); box.className = 'kz-confetti';
    for (let i = 0; i < 70; i++) { const c = document.createElement('i'); c.style.left = Math.random() * 100 + '%'; c.style.background = `hsl(${Math.random() * 360} 85% 60%)`; c.style.animationDelay = Math.random() * 1.2 + 's'; c.style.animationDuration = 2.4 + Math.random() * 2 + 's'; box.appendChild(c); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 5500);
  }
  document.addEventListener('click', e => {
    const im = e.target.closest && e.target.closest('img.zoomable'); if (!im) return;
    const ov = document.createElement('div'); ov.className = 'img-zoom'; ov.innerHTML = '<img alt=""><button class="btn ghost sm">✕ Tutup</button>'; ov.querySelector('img').src = im.src;
    ov.onclick = () => ov.remove(); document.body.appendChild(ov);
  });
  window.addEventListener('beforeunload', () => { if (S.run && !S.run.sending) { try { navigator.sendBeacon && fetch('api/siswa/item/' + encodeURIComponent(S.run.item.id) + '/simpan', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.token }, body: JSON.stringify({ answers: S.run.ans }) }); } catch (e) { /* */ } } });

  const kelasQ = (new URLSearchParams(location.search).get('kelas') || '').toUpperCase();
  if (S.token) home(); else if (kelasQ) api('kelas', { code: kelasQ }).then(k => { localStorage.setItem(CK, kelasQ); stepName(kelasQ, k); }).catch(e => stepCode(e.message)); else stepCode();
})();
