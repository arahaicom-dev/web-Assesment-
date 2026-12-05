/* Portal Orang Tua — hanya-baca, dibuka dari tautan rahasia yang dibagikan guru (mis. lewat WhatsApp). */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => n === null || n === undefined ? '–' : (+n).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const tgl = d => { if (!d) return ''; const x = new Date(String(d).replace(' ', 'T')); return isNaN(x) ? esc(d) : x.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };
  const JENIS = { diagnostik: 'Asesmen Diagnostik', formatif: 'Formatif', slm: 'Sumatif Lingkup Materi', sts: 'Sumatif Tengah Semester', sas: 'Sumatif Akhir Semester', sat: 'Sumatif Akhir Tahun' };
  const KET = { S: ['Sakit', '🤒'], I: ['Izin', '📝'], A: ['Tanpa keterangan', '⚠️'] };
  const rich = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener nofollow">$1</a>').replace(/\n/g, '<br>');
  const view = $('#view');
  const m = (location.hash.match(/[a-f0-9]{24}/) || location.search.match(/[a-f0-9]{24}/) || [])[0] || '';
  if (m) { try { localStorage.setItem('ortu-token', m); } catch (e) { /* */ } }
  const token = m || (function () { try { return localStorage.getItem('ortu-token') || ''; } catch (e) { return ''; } })();
  if (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.mode = 'dark';
  function fail(msg) { view.innerHTML = `<div class="bl-card po-empty"><div style="font-size:52px">🔒</div><h2>Portal tidak bisa dibuka</h2><p>${esc(msg)}</p><p class="small muted">Tautan portal dikirim oleh guru lewat WhatsApp. Bila tautan lama tidak berlaku, mintalah tautan baru.</p></div>`; }
  if (!token) return fail('Tautan tidak lengkap.');
  fetch('api/ortu/' + token, { cache: 'no-store' }).then(async r => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Koneksi bermasalah, coba lagi.'); return d; }).then(draw).catch(e => fail(e.message));

  const JDC = { harian: ['Sumatif Harian', '#0ea5e9'], sts: ['Sumatif Tengah Semester', '#8b5cf6'], sas: ['Sumatif Akhir Semester', '#ef4444'], sat: ['Sumatif Akhir Tahun', '#f97316'], anbk: ['Simulasi ANBK', '#10b981'], praktik: ['Ujian Praktik', '#eab308'], lain: ['Ujian', '#64748b'] };
  const HR = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], BL = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const jdItem = j => { const k = JDC[j.jenis] || JDC.lain, d = new Date(j.date + 'T00:00:00'), dd = Math.round((d - new Date(new Date().toDateString())) / 864e5);
    return `<div class="jd-row" style="--jc:${k[1]}"><div class="jd-day"><b>${d.getDate()}</b><small>${HR[d.getDay()]} · ${BL[d.getMonth()]}</small></div><div class="jd-info"><b>${esc(j.mapel || j.title || k[0])}</b><div class="small muted">${[j.mapel && j.title ? j.title : '', j.start ? j.start + (j.end ? '–' + j.end : '') : '', j.room ? 'Ruang ' + j.room : ''].filter(Boolean).map(esc).join(' · ')}</div>${j.note ? `<div class="small">📌 ${esc(j.note)}</div>` : ''}</div><span class="jd-tag">${dd === 0 ? 'Hari ini' : dd === 1 ? 'Besok' : dd + ' hari lagi'}</span></div>`; };
  const sfItem = c => `<a class="sf-chip" href="cek.html?k=${encodeURIComponent(c.code)}" target="_blank" rel="noopener"><span>🏅</span><span><b>${esc(c.predikat || c.title)}</b><small>${esc(c.predikat ? c.title : '')}</small></span><em>Lihat ›</em></a>`;
  function draw(d) {
    const R = d.ringkas, h = R.hadir, hari = h.H + h.S + h.I + h.A, pctHadir = hari ? Math.round(h.H / hari * 100) : null;
    $('#po-school').textContent = d.sekolah || 'Perkembangan belajar anak';
    document.title = 'Portal Orang Tua — ' + d.murid.nama;
    const good = R.rata !== null && R.rata >= d.kktp;
    const tile = (ic, val, lbl, cls, sub) => `<div class="po-tile ${cls || ''}"><span class="po-ti">${ic}</span><b>${val}</b><small>${lbl}</small>${sub ? `<em>${sub}</em>` : ''}</div>`;
    const waGuru = d.waGuru ? String(d.waGuru).replace(/\D/g, '').replace(/^0/, '62') : '';
    view.innerHTML = `
      <section class="bl-card po-hero">
        <div class="po-av">${esc((d.murid.nama || '?').trim().charAt(0).toUpperCase())}</div>
        <div class="po-who"><small>Perkembangan belajar</small><h1>${esc(d.murid.nama)}</h1>
          <div class="po-meta"><span>🏫 Kelas ${esc(d.murid.kelas)}</span>${d.murid.nis ? `<span>NIS ${esc(d.murid.nis)}</span>` : ''}${d.tahunAjaran ? `<span>📅 ${esc(d.tahunAjaran)} · ${d.semester === 'genap' ? 'Genap' : 'Ganjil'}</span>` : ''}</div>
          <div class="po-meta"><span>👩‍🏫 ${esc(d.guru)}</span>${d.mapel.length ? `<span>📚 ${esc(d.mapel.join(', '))}</span>` : ''}</div></div>
      </section>
      <section class="po-tiles">
        ${tile('📈', fmt(R.rata), 'Rata-rata nilai', R.rata === null ? '' : good ? 'ok' : 'warn', R.rata === null ? 'belum ada nilai' : good ? 'di atas KKTP ' + fmt(d.kktp) : 'di bawah KKTP ' + fmt(d.kktp))}
        ${tile('✅', R.tuntas + '/' + R.jumlahNilai, 'Penilaian tuntas', '', R.jumlahNilai ? Math.round(R.tuntas / R.jumlahNilai * 100) + '% tuntas' : '')}
        ${tile('🗓️', pctHadir === null ? '–' : pctHadir + '%', 'Kehadiran', pctHadir === null ? '' : pctHadir >= 90 ? 'ok' : 'warn', hari ? h.H + ' dari ' + hari + ' hari' : 'belum ada data')}
        ${tile('📝', R.tugasBelum, 'Tugas belum dikerjakan', R.tugasBelum ? 'warn' : 'ok', R.tugasBelum ? 'ingatkan anak ya 🙏' : 'semua beres 👍')}
      </section>
      ${(d.pengumuman || []).length ? `<section class="bl-card po-ann"><h2 class="po-h">📢 Pengumuman dari Guru</h2>${d.pengumuman.map(x => `<div class="po-ann-i ${x.pinned ? 'pin' : ''}"><div class="po-ann-h">${x.pinned ? '<span class="po-badge warn">📌 Penting</span>' : ''}<b>${esc(x.guru)}</b><small>${tgl(new Date(x.at).toISOString())}</small></div><p>${rich(x.isi)}</p></div>`).join('')}</section>` : ''}
      ${(d.jadwal || []).length ? `<section class="bl-card"><h2 class="po-h">📅 Jadwal Ujian Mendatang</h2><div class="jd-agenda">${d.jadwal.map(jdItem).join('')}</div></section>` : ''}
      ${(d.sertifikat || []).length ? `<section class="bl-card"><h2 class="po-h">🏅 Sertifikat & Piagam</h2><div class="sf-chips">${d.sertifikat.map(sfItem).join('')}</div><p class="small muted" style="margin:8px 0 0">Ketuk untuk melihat, mencetak, dan memeriksa keaslian sertifikat.</p></section>` : ''}
      ${d.prestasi ? `<section class="bl-card"><h2 class="po-h">🏅 Prestasi & Keaktifan <small>${d.prestasi.level.icon} ${esc(d.prestasi.level.name)} · ${d.prestasi.total} poin</small></h2>
        <div class="pt-bar lg"><i style="width:${d.prestasi.level.next ? Math.round((d.prestasi.total - d.prestasi.level.min) / (d.prestasi.level.next - d.prestasi.level.min) * 100) : 100}%"></i></div>
        <div class="pt-badges" style="margin-top:12px">${d.prestasi.badges.filter(b => b.got).map(b => `<div class="pt-badge got"><span>${b.icon}</span><b>${esc(b.name)}</b><small>${esc(b.how)}</small></div>`).join('') || '<p class="small muted">Belum ada lencana. Ayo dukung anak mengumpulkan tugas dan hadir setiap hari 💪</p>'}</div></section>` : ''}
      ${d.rapor.length ? `<section class="bl-card"><h2 class="po-h">🎓 Capaian Kompetensi</h2>${d.rapor.map(x => `<div class="po-rap"><div class="po-rap-h"><b>${esc(x.mapel)}</b><span class="po-badge ${x.nilai >= d.kktp ? 'ok' : 'warn'}">${fmt(x.nilai)}${x.predikat ? ' · ' + esc(x.predikat) : ''}</span></div>${x.deskripsi ? `<p>${esc(x.deskripsi)}</p>` : ''}</div>`).join('')}</section>` : ''}
      <section class="bl-card"><h2 class="po-h">📊 Nilai Penilaian <small>${d.nilai.length} nilai · KKTP ${fmt(d.kktp)}</small></h2>
        ${d.nilai.length ? `<div class="po-list">${d.nilai.map(x => `<div class="po-row"><div class="po-row-l"><b>${esc(x.judul)}</b><small>${esc(JENIS[x.jenis] || x.jenis)}${x.mapel ? ' · ' + esc(x.mapel) : ''}${x.tanggal ? ' · ' + tgl(x.tanggal) : ''}</small></div><div class="po-score ${x.tuntas ? 'ok' : 'warn'}"><b>${fmt(x.nilai)}</b><small>${x.tuntas ? 'Tuntas' : 'Perlu perbaikan'}</small></div></div>`).join('')}</div>` : '<p class="muted">Belum ada nilai yang diumumkan.</p>'}
      </section>
      <section class="bl-card"><h2 class="po-h">🗓️ Kehadiran Semester Ini</h2>
        <div class="po-att">${[['H', 'Hadir', '😊'], ['S', 'Sakit', '🤒'], ['I', 'Izin', '📝'], ['A', 'Alpa', '⚠️']].map(([k, l, i]) => `<div class="po-att-i ${k}"><span>${i}</span><b>${h[k]}</b><small>${l}</small></div>`).join('')}</div>
        ${d.absen.length ? `<div class="po-abs"><small class="muted">Tidak hadir terakhir:</small>${d.absen.map(x => `<span class="po-chip ${x.ket}">${KET[x.ket][1]} ${tgl(x.tanggal)} · ${KET[x.ket][0]}</span>`).join('')}</div>` : hari ? '<p class="small muted" style="margin:10px 0 0">Selalu hadir semester ini. Hebat! 🌟</p>' : ''}
      </section>
      ${d.tugas.length ? `<section class="bl-card"><h2 class="po-h">📚 Tugas Kelas Online</h2><div class="po-list">${d.tugas.map(x => { const late = !x.selesai && x.batas && new Date(x.batas) < new Date(); return `<div class="po-row"><div class="po-row-l"><b>${esc(x.judul)}</b><small>${x.batas ? 'Batas ' + tgl(x.batas) : 'Tanpa batas waktu'}${x.selesai && x.dikumpulkan ? ' · dikumpulkan ' + tgl(x.dikumpulkan) : ''}</small></div>${x.selesai ? `<div class="po-score ok"><b>${x.nilai === null ? '✓' : fmt(x.nilai)}</b><small>Selesai</small></div>` : `<span class="po-badge ${late ? 'bad' : 'warn'}">${late ? 'Terlambat' : 'Belum dikerjakan'}</span>`}</div>`; }).join('')}</div></section>` : ''}
      <section class="po-foot">
        ${waGuru ? `<a class="alt-btn" style="--th:142" target="_blank" rel="noopener" href="https://wa.me/${waGuru}?text=${encodeURIComponent('Assalamualaikum/Salam, saya orang tua dari ' + d.murid.nama + ' (kelas ' + d.murid.kelas + '). ')}"><span class="alt-ic">💬</span>Hubungi guru lewat WhatsApp</a>` : ''}
        <p class="small muted">Data diperbarui ${new Date(d.diperbarui).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. Tautan ini khusus untuk orang tua/wali ${esc(d.murid.nama)} — mohon tidak dibagikan.</p> <p class="small"><a href="privasi.html" target="_blank" rel="noopener" style="color:inherit">🔒 Kebijakan Privasi</a></p>
      </section>`;
  }
})();
