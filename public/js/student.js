/* Halaman ujian murid: token → pilih nama → NIS → kerjakan → kumpulkan */
(function () {
  'use strict';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const QT = window.QT;
  const TYPE = {}; QT.ORDER.forEach(k => { TYPE[k] = QT.TYPES[k].icon + ' ' + QT.TYPES[k].label; });
  function isAns(v) { if (v === undefined || v === null || !String(v).trim()) return false; try { const j = JSON.parse(v); if (Array.isArray(j)) return j.some(x => x !== null && x !== ''); if (j && typeof j === 'object') return Object.keys(j).length > 0; } catch (e) { /* teks */ } return true; }
  const view = $('#view');
  const S = { token: '', info: null, student: null, nis: '', questions: [], answers: {}, idx: 0, startedAt: 0, duration: 0, timer: null };

  function toast(msg, kind) {
    const el = document.createElement('div'); el.className = 'toast ' + (kind || 'ok'); el.textContent = msg;
    $('#toasts').appendChild(el); setTimeout(() => el.remove(), 3500);
  }
  async function api(path, body) {
    const r = await fetch('api/' + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    let d = {}; try { d = await r.json(); } catch (e) { /* */ }
    if (!r.ok) { const e = new Error(d.error || 'Gagal terhubung ke server.'); e.status = r.status; throw e; }
    return d;
  }
  function confirmBox(msg) {
    return new Promise(res => {
      const root = $('#modal-root');
      root.innerHTML = `<div class="modal-bg"><div class="modal" style="width:min(440px,100%)"><h2>Konfirmasi</h2><p>${msg}</p><div class="foot"><button class="btn ghost" id="cf-no">Batal</button><button class="btn ok" id="cf-ok">Ya, kumpulkan</button></div></div></div>`;
      $('#cf-ok').onclick = () => { root.innerHTML = ''; res(true); };
      $('#cf-no').onclick = () => { root.innerHTML = ''; res(false); };
    });
  }
  const saveKey = () => 'ujian:' + S.token + ':' + (S.student && S.student.id);
  let syncT = null;
  function persist() {
    try { localStorage.setItem(saveKey(), JSON.stringify({ answers: S.answers, idx: S.idx, startedAt: S.startedAt })); } catch (e) { /* */ }
    if (!S.student || !S.startedAt) return;
    clearTimeout(syncT);
    syncT = setTimeout(() => { api('exam/' + encodeURIComponent(S.token) + '/save', { studentId: S.student.id, nis: S.nis, answers: S.answers, startedAt: S.startedAt }).then(r => { if (r && r.submitted) checkClosed(true); }).catch(e => { if (e.status === 404 || e.status === 410) checkClosed(true); }); }, 2500);
  }
  /* Guru menutup ujian (Tutup & Kumpulkan) atau durasi habis: jawaban sudah dikumpulkan server → tampilkan hasil */
  let watchT = null;
  async function checkClosed(force) {
    if (!S.ref || !S.student || sending) return false;
    let r; try { r = await api('exam-res', { ref: S.ref, studentId: S.student.id }); } catch (e) { return false; }
    if (r.submitted) {
      clearInterval(watchT); clearInterval(S.timer); clearTimeout(syncT); if (window.Awas) Awas.stop();
      try { localStorage.removeItem(saveKey()); } catch (e) { /* */ }
      showResult(r.result, false, r.auto === 'close' ? '⏹ Ujian sudah ditutup oleh guru. Jawabanmu dikumpulkan otomatis.' : r.auto === 'time' ? '⏱ Waktu habis. Jawabanmu dikumpulkan otomatis.' : '');
      return true;
    }
    if (force && !r.open) toast('Ujian sudah ditutup guru. Jawabanmu tersimpan — beri tahu guru.', 'bad');
    return false;
  }
  function watchClose() { clearInterval(watchT); watchT = setInterval(() => { if (S.startedAt && $('#qt-host')) checkClosed(false); else clearInterval(watchT); }, 20000); }
  function restore() { try { const d = JSON.parse(localStorage.getItem(saveKey()) || 'null'); if (d) { S.answers = d.answers || {}; S.idx = d.idx || 0; S.startedAt = d.startedAt || 0; } } catch (e) { /* */ } }

  /* 1. Token */
  function stepToken(msg) {
    clearInterval(S.timer);
    view.innerHTML = `<div class="card tilt" style="max-width:480px;margin:30px auto;text-align:center"><div style="font-size:52px">🔑</div>
      <h2>Masukkan Token Ujian</h2><p class="muted small">Token diberikan oleh guru.</p>
      ${msg ? `<div class="note warn" style="margin-bottom:12px;text-align:left">${esc(msg)}</div>` : ''}
      <form id="f"><input class="token-input" id="tok" maxlength="12" autocomplete="off" autocapitalize="characters" value="${esc(S.token)}">
      <button class="btn lg" style="width:100%;margin-top:14px" type="submit">Lanjut →</button></form></div>`;
    $('#tok').focus();
    $('#f').onsubmit = async e => {
      e.preventDefault();
      S.token = $('#tok').value.trim().toUpperCase();
      if (!S.token) return;
      try { S.info = await api('exam/' + encodeURIComponent(S.token)); stepName(); }
      catch (err) { if (/^\d{6}$/.test(S.token) && await isGameCode(S.token)) { location.href = 'kuis.html?kode=' + S.token + (S.prefName ? '&nama=' + encodeURIComponent(S.prefName) : ''); return; } stepToken(err.message); }
    };
  }

  /* 2. Pilih nama */
  function stepName() {
    const i = S.info;
    const clsList = []; i.students.forEach(s => { if (s.cls && clsList.indexOf(s.cls) < 0) clsList.push(s.cls); });
    let pickCls = '';
    $('#school').textContent = i.schoolName || 'Asesmen Merdeka';
    view.innerHTML = `<div class="card"><h2>${esc(i.assessment.title)}</h2>
      <p class="muted">${esc(i.subjectName)} · Kelas ${esc(i.className)} · ${i.assessment.questionCount} soal${i.assessment.duration ? ' · ' + i.assessment.duration + ' menit' : ''}</p>
      ${clsList.length > 1 ? `<div class="field"><span>Pilih kelasmu</span><div class="btns" id="cls-pick">${clsList.map(c => `<button class="btn soft sm" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>` : ''}
      <label class="field"><span>Cari nama kamu</span><input id="q" placeholder="Ketik nama..."></label>
      <div class="student-list" id="list"></div>
      <div class="btns" style="margin-top:14px"><button class="btn ghost" id="back">← Ganti token</button></div></div>`;
    const draw = () => {
      const f = $('#q').value.trim().toLowerCase();
      $('#list').innerHTML = i.students.filter(s => (!f || s.name.toLowerCase().includes(f)) && (!pickCls || s.cls === pickCls)).map(s =>
        `<button class="btn ${s.done ? 'ghost' : 'soft'}" data-id="${esc(s.id)}"><span>${esc(s.name)}${s.cls && !pickCls ? ` <small class="muted">· ${esc(s.cls)}</small>` : ''}</span>${s.done ? '<span class="pill ok">✔ selesai</span>' : ''}</button>`).join('') || '<p class="muted small">Nama tidak ditemukan.</p>';
      $$('#list button').forEach(b => b.onclick = () => stepNis(i.students.find(s => s.id === b.dataset.id)));
    };
    if (S.prefName && !$('#q').value) $('#q').value = S.prefName;
    $('#q').oninput = draw; draw();
    if (S.prefName) { const hit = i.students.filter(s => s.name.toLowerCase().includes(S.prefName.toLowerCase())); S.prefName = ''; if (hit.length === 1) { stepNis(hit[0]); return; } }
    $$('#cls-pick button').forEach(b => b.onclick = () => { pickCls = pickCls === b.dataset.c ? '' : b.dataset.c; $$('#cls-pick button').forEach(x => { x.className = 'btn sm ' + (x.dataset.c === pickCls ? '' : 'soft'); }); draw(); });
    $('#back').onclick = () => stepToken();
  }

  /* 3. Verifikasi NIS */
  async function stepNis(st, msg) {
    if (!st.needNis && !msg) return start(st, '');
    view.innerHTML = `<div class="card" style="max-width:460px;margin:20px auto"><h2>Halo, ${esc(st.name)} 👋</h2>
      <p class="muted small">Masukkan NIS kamu untuk memastikan ini benar kamu.</p>
      ${msg ? `<div class="note warn" style="margin-bottom:12px">${esc(msg)}</div>` : ''}
      <form id="f"><label class="field"><span>NIS</span><input id="nis" inputmode="numeric" autocomplete="off"></label>
      <div class="btns"><button type="button" class="btn ghost" id="back">← Bukan saya</button><button class="btn" type="submit">Masuk</button></div></form></div>`;
    $('#nis').focus();
    $('#back').onclick = stepName;
    $('#f').onsubmit = e => { e.preventDefault(); start(st, $('#nis').value.trim()); };
  }

  async function start(st, nis) {
    try {
      const r = await api('exam/' + encodeURIComponent(S.token) + '/start', { studentId: st.id, nis });
      S.student = st; S.nis = nis;
      if (r.submitted) return showResult(r.result, true);
      if (window.Quran) await Quran.fixAll(r.questions);
      S.questions = r.questions; S.duration = r.duration; S.ref = r.ref || null; S.wait = !!r.wait; S.watch = typeof r.watch === 'number' ? r.watch : 3; S.instructions = r.instructions || ''; S.answers = {}; S.idx = 0; S.startedAt = 0;
      restore();
      const rs = r.resume;
      if (rs) {
        if (rs.reopenedAt && (!S.startedAt || S.startedAt < rs.reopenedAt)) {
          // guru membuka kembali ujian untuk murid ini: pakai jawaban dari server, waktu mulai lagi dari awal
          S.answers = Object.assign({}, rs.answers || {}); S.startedAt = 0; S.idx = 0; S.reopened = true; persist();
        } else if (!Object.keys(S.answers).length && rs.answers && Object.keys(rs.answers).length) {
          // pindah perangkat: lanjutkan jawaban & waktu yang tersimpan di server
          S.answers = Object.assign({}, rs.answers); if (!S.startedAt && rs.startedAt) S.startedAt = rs.startedAt;
        }
      }
      if (S.startedAt) return renderQ();
      view.innerHTML = `<div class="card tilt" style="max-width:600px;margin:20px auto;text-align:center"><div style="font-size:52px">📝</div>
        <h2>${esc(S.info.assessment.title)}</h2><p>Halo <b>${esc(st.name)}</b>! Ada <b>${S.questions.length} soal</b>.</p>
        <p class="muted small">${QT.ORDER.map(t => { const n = S.questions.filter(q => q.type === t).length; return n ? n + ' ' + TYPE[t] : ''; }).filter(Boolean).join(' · ')}${S.duration ? ' · Waktu ' + S.duration + ' menit' : ''}</p>
        ${S.reopened ? `<div class="note ok" style="text-align:left;margin-bottom:10px">✅ Guru membuka kembali ujianmu.${Object.keys(S.answers).length ? ` <b>${Object.keys(S.answers).length} jawabanmu sebelumnya</b> masih tersimpan — lanjutkan mengerjakan.` : ' Silakan mengerjakan dari awal.'}</div>` : ''}
        <div style="text-align:left">${QT.instructionsHTML(S.instructions, S.questions.map(q => q.type))}</div>
        <p class="small muted">Jawaban tersimpan otomatis di perangkat ini. Jangan lupa tekan <b>Kumpulkan</b> di akhir.</p>
        ${S.watch >= 0 ? `<div class="note warn" style="text-align:left;margin:10px 0">🛡 <b>Ujian ini diawasi.</b> Layar akan menjadi penuh. <b>Jangan keluar dari halaman soal</b> (pindah aplikasi/tab, membuka notifikasi, menekan tombol Kembali) — setiap kali keluar tercatat sebagai pelanggaran dan dilaporkan ke guru${S.watch > 0 ? `; setelah <b>${S.watch} kali</b>, jawaban <b>dikumpulkan otomatis</b>` : ''}. Salin/tempel juga dinonaktifkan.</div>` : ''}
        <label class="ins-ok"><input type="checkbox" id="ins-ok"> Saya sudah membaca petunjuk</label>
        <p class="small muted">⏱ Waktu${S.duration ? ' ' + S.duration + ' menit' : ''} baru mulai dihitung setelah tombol <b>Mulai</b> ditekan.</p>
        <button class="btn lg" id="go" disabled>${S.wait ? 'Saya Siap ✋' : 'Mulai Mengerjakan ▶'}</button></div>`;
      $('#ins-ok').onchange = e => { $('#go').disabled = !e.target.checked; };
      $('#go').onclick = () => { if (S.wait) return waitRoom(); S.startedAt = Date.now(); persist(); renderQ(); };
    } catch (err) {
      if (err.status === 401) stepNis(st, err.message);
      else if (err.status === 404 || err.status === 410) stepToken(err.message);
      else toast(err.message, 'bad');
    }
  }

  /* 3b. Ruang tunggu: murid sudah siap, menunggu guru menekan Mulai (dengan musik agar tidak bosan) */
  const WR_TRACKS = [['santai', '🎸 Santai'], ['arkade', '🕹️ Arkade'], ['lofi', '🎧 Lo-fi'], ['alam', '🌿 Alam']];
  const WR_TIPS = ['Tarik napas dalam-dalam, lalu hembuskan pelan-pelan 😌', 'Baca setiap soal sampai selesai sebelum menjawab 📖', 'Kerjakan soal yang mudah lebih dulu 💡',
    'Jawabanmu tersimpan otomatis — tidak perlu panik 💾', 'Tetap di halaman ujian ya, jangan pindah aplikasi 🛡️', 'Periksa lagi jawabanmu sebelum menekan Kumpulkan ✅',
    'Kamu sudah belajar, kamu pasti bisa! 💪', 'Berdoa dulu sebelum mulai mengerjakan 🤲'];
  let wrPoll = null, wrTip = null;
  function wrPref() { try { return Object.assign({ on: true, t: 'santai', v: 0.45 }, JSON.parse(localStorage.getItem('ruang-tunggu') || '{}')); } catch (e) { return { on: true, t: 'santai', v: 0.45 }; } }
  function wrSave(p) { try { localStorage.setItem('ruang-tunggu', JSON.stringify(p)); } catch (e) { /* */ } }
  function wrMusic() { const p = wrPref(); if (!window.Music) return; Music.unlock(); Music.setVolume(p.v); if (p.on) Music.play(p.t); else Music.stop(true); }
  function wrStop() { clearInterval(wrPoll); clearInterval(wrTip); wrPoll = wrTip = null; if (window.Music) Music.stop(); }
  function beep(f, d) { try { const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = .15; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) { /* */ } }
  function waitRoom() {
    const p = wrPref(); let tip = 0;
    view.innerHTML = `<div class="card wr-card"><div class="wr-mascot"><span>🧑‍🎓</span><i></i><i></i><i></i></div>
      <h2>Kamu sudah siap, ${esc((S.student.name || '').split(' ')[0])}!</h2>
      <p class="muted">Tunggu sebentar ya, ujian dimulai saat <b>guru menekan Mulai</b>.</p>
      <div class="wr-dots"><i></i><i></i><i></i></div>
      <div class="wr-count" id="wr-count">Menghubungkan…</div>
      <div class="wr-tip" id="wr-tip">${WR_TIPS[0]}</div>
      <div class="wr-music"><button class="btn ghost sm" id="wr-mute">${p.on ? '🎵 Musik: nyala' : '🔇 Musik: mati'}</button>
        ${WR_TRACKS.map(([id, l]) => `<button class="btn sm ${p.t === id && p.on ? 'soft on' : 'ghost'}" data-wr="${id}">${l}</button>`).join('')}
        <input type="range" id="wr-vol" min="0" max="1" step="0.05" value="${p.v}" aria-label="Volume musik"></div>
      <p class="small muted" style="margin-top:12px">Jangan tutup halaman ini. Soal terbuka otomatis.</p></div>`;
    wrMusic();
    $('#wr-mute').onclick = () => { const q = wrPref(); q.on = !q.on; wrSave(q); wrMusic(); waitRoomPaint(); };
    $$('[data-wr]').forEach(b => b.onclick = () => { const q = wrPref(); q.t = b.dataset.wr; q.on = true; wrSave(q); wrMusic(); waitRoomPaint(); });
    $('#wr-vol').oninput = e => { const q = wrPref(); q.v = +e.target.value; wrSave(q); if (window.Music) Music.setVolume(q.v); };
    wrTip = setInterval(() => { tip = (tip + 1) % WR_TIPS.length; const el = $('#wr-tip'); if (el) { el.classList.remove('in'); void el.offsetWidth; el.textContent = WR_TIPS[tip]; el.classList.add('in'); } }, 5000);
    const check = async () => {
      let r; try { r = await api('exam/' + encodeURIComponent(S.token) + '/wait', { studentId: S.student.id, nis: S.nis }); } catch (e) {
        if (e.status === 404 || e.status === 410) { wrStop(); stepToken(e.message); } return;
      }
      const el = $('#wr-count'); if (el) el.innerHTML = `👥 <b>${r.ready}</b> dari ${r.total} teman sudah siap`;
      if (r.go) { clearInterval(wrPoll); wrPoll = null; goCountdown(); }
    };
    check(); wrPoll = setInterval(check, 3000);
  }
  function waitRoomPaint() {
    const p = wrPref(), m = $('#wr-mute'); if (m) m.textContent = p.on ? '🎵 Musik: nyala' : '🔇 Musik: mati';
    $$('[data-wr]').forEach(b => { const on = b.dataset.wr === p.t && p.on; b.className = 'btn sm ' + (on ? 'soft on' : 'ghost'); });
  }
  function goCountdown() {
    clearInterval(wrTip); wrTip = null; if (window.Music) Music.stop();
    let n = 3;
    const show = () => { view.innerHTML = `<div class="wr-go"><div class="wr-go-n">${n}</div><div class="muted">Ujian dimulai…</div></div>`; beep(660, .12); };
    show();
    const t = setInterval(() => { n--; if (n > 0) show(); else { clearInterval(t); beep(990, .25); S.wait = false; S.startedAt = Date.now(); persist(); renderQ(); } }, 900);
  }

  /* 4. Mengerjakan */
  function answered(q) { return isAns(S.answers[q.id]); }
  async function uploadMedia(dataUrl) { const r = await api('exam/' + encodeURIComponent(S.token) + '/media', { studentId: S.student.id, nis: S.nis, data: dataUrl }); return 'media:' + r.id; }
  // Pengawasan anti-nyontek (diatur guru di pengaturan ujian token)
  function watch() {
    if (!window.Awas || Awas.active() || S.watch < 0) return;
    Awas.start({
      max: S.watch,
      report: () => api('exam/' + encodeURIComponent(S.token) + '/violation', { studentId: S.student.id, nis: S.nis, startedAt: S.startedAt }),
      onLocked: () => { persist(); return submit(true, true); }
    });
  }
  function renderQ() {
    clearInterval(S.timer); watch(); if (!watchT) watchClose();
    const qs = S.questions, q = qs[S.idx], ans = S.answers[q.id];
    const done = qs.filter(answered).length;
    view.innerHTML = `
      <div class="card" style="margin-bottom:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <b style="flex:1">${esc(S.student.name)}</b>
        ${S.duration ? '<span class="pill warn" style="font-size:1rem">⏱ <span id="timer">--:--</span></span>' : ''}
        <span class="small muted" id="done-n">Terjawab ${done}/${qs.length}</span>
        <div class="bar" style="flex-basis:100%"><i style="width:${done / qs.length * 100}%"></i></div>
      </div>
      <div class="card">
        <div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><span class="grade">${S.idx + 1}</span><span class="pill">${TYPE[q.type]}</span><span class="muted small" style="margin-left:auto">Soal ${S.idx + 1} dari ${qs.length}</span></div>
        ${QT.passageHTML(q)}
        ${q.image && ['titik', 'label', 'gambar'].indexOf(q.type) < 0 ? `<img src="${q.image}" alt="" class="q-img zoomable">` : ''}
        ${q.type === 'seret' || q.type === 'dropdown' ? '' : `${QT.speakBtn(q)}<div class="q-text" style="font-size:1.1rem;margin-bottom:14px">${QT.rich(q.text, q)}</div>`}
        <div id="qt-host"></div>
        <div class="btns" style="justify-content:space-between;margin-top:16px">
          <button class="btn ghost" id="prev" ${S.idx === 0 ? 'disabled' : ''}>← Sebelumnya</button>
          ${S.idx < qs.length - 1 ? '<button class="btn" id="next">Berikutnya →</button>' : '<button class="btn ok" id="sub">✔ Kumpulkan</button>'}
        </div>
      </div>
      <div class="card"><div class="qnav">${qs.map((x, i) => `<button class="${i === S.idx ? 'cur' : answered(x) ? 'done' : ''}" data-i="${i}">${i + 1}</button>`).join('')}</div>
        <button class="btn ok" style="width:100%;margin-top:14px" id="sub2">✔ Kumpulkan Jawaban</button></div>`;
    const go = i => { S.idx = i; persist(); renderQ(); window.scrollTo(0, 0); };
    QT.mount($('#qt-host'), q, ans, {
      media: uploadMedia,
      onChange: v => {
        S.answers[q.id] = v; persist();
        const b = $$('.qnav button')[S.idx]; if (b) b.classList.toggle('done', answered(q));
        const dn = $('#done-n'); if (dn) dn.textContent = 'Terjawab ' + qs.filter(answered).length + '/' + qs.length;
      }
    });
    if ($('#prev')) $('#prev').onclick = () => go(S.idx - 1);
    if ($('#next')) $('#next').onclick = () => go(S.idx + 1);
    $$('.qnav button').forEach(b => b.onclick = () => go(+b.dataset.i));
    [$('#sub'), $('#sub2')].forEach(b => b && (b.onclick = () => submit(false)));
    if (S.duration) {
      const tick = () => {
        const left = S.duration * 60 - Math.floor((Date.now() - S.startedAt) / 1000);
        const el = $('#timer'); if (!el) return clearInterval(S.timer);
        if (left <= 0) { clearInterval(S.timer); toast('Waktu habis! Jawaban dikumpulkan otomatis.', 'bad'); return submit(true); }
        el.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
      };
      tick(); S.timer = setInterval(tick, 1000);
    }
  }

  let sending = false;
  async function submit(force, auto) {
    if (sending) return;
    const left = S.questions.filter(q => q.type !== 'slide' && !answered(q)).length;
    if (!force && !await confirmBox(left ? `Masih ada <b>${left} soal</b> yang belum dijawab. Tetap kumpulkan?` : 'Kumpulkan jawaban sekarang? Jawaban tidak bisa diubah lagi.')) return;
    sending = true; clearInterval(S.timer);
    try {
      const r = await api('exam/' + encodeURIComponent(S.token) + '/submit', { studentId: S.student.id, nis: S.nis, answers: S.answers, startedAt: S.startedAt, auto: !!auto });
      localStorage.removeItem(saveKey());
      showResult(r.result, false);
    } catch (err) {
      sending = false;
      if (err.status === 409) { localStorage.removeItem(saveKey()); if (!await checkClosed(false)) showResult(null, true); }
      else if ((err.status === 404 || err.status === 410) && await checkClosed(true)) { /* sudah dikumpulkan otomatis */ }
      else { toast(err.message + ' — coba tekan Kumpulkan lagi.', 'bad'); renderQ(); }
    } finally { sending = false; }
  }

  function showResult(res, already, info) {
    clearInterval(S.timer); clearInterval(watchT); watchT = null; if (window.Awas) Awas.stop();
    const sc = res && typeof res.score === 'number' ? res.score : null;
    view.innerHTML = `<div class="card tilt" style="max-width:560px;margin:20px auto;text-align:center"><div style="font-size:56px">${info ? '📨' : '🎉'}</div>
      ${info ? `<div class="note warn" style="text-align:left;margin-bottom:10px">${esc(info)}</div>` : ''}
      <h2>${already ? 'Kamu sudah mengumpulkan' : 'Jawaban terkirim!'}</h2>
      <p>${esc(S.student ? S.student.name : '')}</p>
      ${sc !== null ? `<div class="score-big">${sc.toLocaleString('id-ID', { maximumFractionDigits: 1 })}</div>${res.needsReview ? '<p class="note warn">Soal uraian/gambar/rekaman akan dikoreksi guru, nilai bisa berubah.</p>' : ''}` : '<p class="muted">Nilai akan diumumkan oleh guru.</p>'}
      <button class="btn ghost" id="again" style="margin-top:12px">Selesai</button></div>`;
    $('#again').onclick = () => { S.student = null; stepName(); api('exam/' + encodeURIComponent(S.token)).then(i => { S.info = i; stepName(); }).catch(() => stepToken()); };
  }

  document.addEventListener('click', e => {
    const im = e.target.closest && e.target.closest('img.zoomable'); if (!im) return;
    const ov = document.createElement('div'); ov.className = 'img-zoom';
    ov.innerHTML = '<img alt=""><button class="btn ghost sm">✕ Tutup</button>'; ov.querySelector('img').src = im.src;
    ov.onclick = () => ov.remove(); document.body.appendChild(ov);
  });
  // Tema dari pengaturan guru di perangkat ini (bila ada)
  try {
    const t = JSON.parse(localStorage.getItem('asesmen-merdeka-v1') || '{}').theme;
    if (t) { document.documentElement.style.setProperty('--h', t.h); document.documentElement.style.setProperty('--s', t.s); }
  } catch (e) { /* */ }
  window.addEventListener('beforeunload', e => { if (S.startedAt && S.questions.length && !sending && $('#timer, .qnav')) { e.preventDefault(); e.returnValue = ''; } });

  async function isGameCode(c) { try { const r = await fetch('api/play/' + c, { cache: 'no-store' }); return r.ok; } catch (e) { return false; } }
  const qp = new URLSearchParams(location.search);
  S.prefName = qp.get('nama') || '';
  S.token = (qp.get('token') || qp.get('kode') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (S.token) api('exam/' + encodeURIComponent(S.token)).then(i => { S.info = i; stepName(); }).catch(async e => { if (/^\d{6}$/.test(S.token) && await isGameCode(S.token)) { location.replace('kuis.html?kode=' + S.token + (S.prefName ? '&nama=' + encodeURIComponent(S.prefName) : '')); return; } stepToken(e.message); });
  else stepToken();
  // :active di layar sentuh iOS langsung terasa
  document.addEventListener('touchstart', () => {}, { passive: true });
})();
