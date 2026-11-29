/* Pengawasan ujian (anti-nyontek) untuk halaman soal siswa: Ujian Token & Kelas Online.
 * Browser tidak bisa benar-benar mengunci HP, jadi yang dilakukan:
 *  - layar penuh saat mulai; bila keluar layar penuh → layar "Kembali ke layar penuh"
 *  - pindah aplikasi/tab, membuka notifikasi, layar terkunci → dicatat sebagai pelanggaran + peringatan merah
 *  - tombol Kembali (Back) HP ditahan, menutup/memuat ulang halaman diminta konfirmasi
 *  - salin, tempel, klik kanan, pilih teks, cetak (Ctrl+P), simpan (Ctrl+S) dinonaktifkan
 *  - setelah batas pelanggaran tercapai → jawaban dikumpulkan otomatis (diatur guru)
 * Pemakaian: Awas.start({ max, report: async () => ({violations, max, locked}), onLocked, label })
 *            Awas.stop()
 */
(function (root) {
  'use strict';
  let O = null, on = false, lastV = 0, pauseUntil = 0, pend = 0, bar = null, hiddenAt = 0;
  const $ = s => document.querySelector(s);
  const now = () => Date.now();
  const paused = () => now() < pauseUntil;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFs = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  function goFs() {
    const d = document.documentElement;
    try { const p = (d.requestFullscreen || d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* */ }
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait').catch(() => {}); } catch (e) { /* */ }
  }
  function exitFs() { try { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* */ } }

  function overlay(kind, r) {
    const old = $('.awas-ov'); if (old) old.remove();
    const ov = document.createElement('div'); ov.className = 'awas-ov ' + kind;
    if (kind === 'viol') {
      const v = r && r.violations ? r.violations : 1, max = r && r.max ? r.max : 0;
      const left = max ? Math.max(0, max - v) : 0;
      ov.innerHTML = `<div class="awas-box"><div class="awas-ico">⚠️</div><h2>Kamu keluar dari halaman ujian!</h2>
        <p>Pindah aplikasi, membuka tab lain, atau menarik notifikasi <b>tercatat sebagai pelanggaran</b> dan dilaporkan ke guru.</p>
        <div class="awas-count">Pelanggaran ke-<b>${v}</b>${max ? ` dari <b>${max}</b>` : ''}</div>
        ${max ? (left ? `<p class="awas-warn">Jika keluar <b>${left} kali lagi</b>, jawabanmu <b>dikumpulkan otomatis</b>.</p>` : '') : '<p class="awas-warn">Guru dapat melihat catatan ini.</p>'}
        <button class="awas-btn" type="button">Kembali ke Ujian</button></div>`;
    } else if (kind === 'fs') {
      ov.innerHTML = `<div class="awas-box"><div class="awas-ico">🖥️</div><h2>Ujian harus di layar penuh</h2>
        <p>Tekan tombol di bawah untuk melanjutkan mengerjakan.</p><button class="awas-btn" type="button">Lanjutkan (Layar Penuh)</button></div>`;
    } else if (kind === 'back') {
      ov.innerHTML = `<div class="awas-box"><div class="awas-ico">🔒</div><h2>Tidak bisa keluar saat ujian</h2>
        <p>Tombol <b>Kembali</b> dinonaktifkan selama ujian. Selesaikan soal lalu tekan <b>Kumpulkan</b>.</p><button class="awas-btn" type="button">Kembali ke Ujian</button></div>`;
    } else if (kind === 'locked') {
      ov.innerHTML = `<div class="awas-box"><div class="awas-ico">⛔</div><h2>Ujian dikumpulkan otomatis</h2>
        <p>Kamu sudah <b>${r && r.violations} kali</b> keluar dari halaman ujian. Jawaban yang sudah diisi telah dikirim ke guru.</p><button class="awas-btn" type="button">Mengerti</button></div>`;
    }
    document.body.appendChild(ov);
    const b = ov.querySelector('.awas-btn');
    b.onclick = () => { ov.remove(); if (on && kind !== 'locked' && canFs() && !fsEl()) goFs(); };
    setTimeout(() => b.focus(), 30);
  }

  async function violation() {
    if (!on || paused()) return;
    if (now() - lastV < 2500) return;
    lastV = now();
    pend++;
    try {
      while (pend > 0 && on) {
        const r = await O.report(); pend--;
        if (r && r.locked) { const rr = r; stop(); overlay('locked', rr); try { await O.onLocked(rr); } catch (e) { /* */ } return; }
        if (r) O._last = r;
      }
    } catch (e) { /* offline: dicoba lagi saat pelanggaran berikutnya */ }
    if (document.visibilityState === 'visible') showViol();
  }
  function showViol() { if (!on || !O._last || $('.awas-ov')) return; const r = O._last; O._last = null; overlay('viol', r); }

  function onVis() {
    if (!on) return;
    if (document.visibilityState === 'hidden') { hiddenAt = now(); violation(); }
    else { hiddenAt = 0; setTimeout(showViol, 120); }
  }
  let blurT = null;
  function onBlur() {
    if (!on || paused()) return;
    // fokus pindah ke iframe di dalam halaman (mis. video) bukan pelanggaran
    clearTimeout(blurT);
    blurT = setTimeout(() => {
      const a = document.activeElement;
      if (!on || paused() || document.hasFocus() || (a && a.tagName === 'IFRAME') || document.visibilityState === 'hidden') return;
      violation();
    }, 1200);
  }
  function onFocus() { clearTimeout(blurT); setTimeout(showViol, 120); }
  function onFs() { if (on && !fsEl() && canFs() && !paused()) setTimeout(() => { if (on && !fsEl() && !$('.awas-ov')) overlay('fs'); }, 300); }
  function onPop() { if (!on) return; history.pushState({ awas: 1 }, '', location.href); overlay('back'); }
  function onUnload(e) { if (!on) return; e.preventDefault(); e.returnValue = 'Ujian sedang berlangsung. Yakin ingin keluar?'; return e.returnValue; }
  function block(e) { if (!on) return; if (e.target && e.target.closest && e.target.closest('input, textarea, [contenteditable]') && e.type !== 'copy' && e.type !== 'cut' && e.type !== 'paste') return; e.preventDefault(); }
  function onKey(e) {
    if (!on) return;
    const k = (e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'v', 'p', 's', 'u', 'a'].includes(k) && !(k === 'a' && e.target.closest && e.target.closest('input, textarea'))) e.preventDefault();
    if (k === 'f12' || k === 'printscreen') e.preventDefault();
  }
  // Memilih berkas/kamera/izin mikrofon membuat halaman "keluar" sebentar: jangan dihitung
  function onClickCap(e) { const t = e.target; if (t && t.closest && t.closest('input[type=file], [data-awas-pause]')) pause(60000); }
  function pause(ms) { pauseUntil = Math.max(pauseUntil, now() + (ms || 15000)); }
  function resume() { pauseUntil = now() + 800; }
  function onFocusBack() { if (pauseUntil - now() > 1500) pauseUntil = now() + 1500; }

  function start(opts) {
    if (opts && opts.max < 0) return; // pengawasan dimatikan guru
    O = Object.assign({ max: 0, report: async () => null, onLocked: () => {}, label: '' }, opts || {});
    if (on) return;
    on = true; lastV = 0; pend = 0;
    document.body.classList.add('awas-on');
    bar = document.createElement('div'); bar.className = 'awas-bar';
    bar.innerHTML = `🛡 <b>Ujian diawasi</b> · jangan keluar dari halaman ini${O.max > 0 ? ` · maks. ${O.max}× keluar` : ''}`;
    document.body.appendChild(bar);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('focus', onFocusBack);
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    window.addEventListener('popstate', onPop);
    window.addEventListener('beforeunload', onUnload);
    ['copy', 'cut', 'paste', 'contextmenu', 'selectstart', 'dragstart'].forEach(t => document.addEventListener(t, block));
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClickCap, true);
    try { history.pushState({ awas: 1 }, '', location.href); } catch (e) { /* */ }
    if (canFs() && !fsEl()) { goFs(); setTimeout(() => { if (on && canFs() && !fsEl() && !$('.awas-ov')) overlay('fs'); }, 900); }
  }
  function stop() {
    if (!on) return;
    on = false; clearTimeout(blurT);
    document.body.classList.remove('awas-on');
    if (bar) { bar.remove(); bar = null; }
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('focus', onFocus);
    window.removeEventListener('focus', onFocusBack);
    document.removeEventListener('fullscreenchange', onFs);
    document.removeEventListener('webkitfullscreenchange', onFs);
    window.removeEventListener('popstate', onPop);
    window.removeEventListener('beforeunload', onUnload);
    ['copy', 'cut', 'paste', 'contextmenu', 'selectstart', 'dragstart'].forEach(t => document.removeEventListener(t, block));
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('click', onClickCap, true);
    const ov = $('.awas-ov.fs, .awas-ov.back, .awas-ov.viol'); if (ov) ov.remove();
    exitFs();
  }
  root.Awas = { start, stop, pause, resume, active: () => on };
})(window);
