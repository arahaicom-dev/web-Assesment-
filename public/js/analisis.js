/* Analisis butir soal (Teori Tes Klasik) untuk laporan hasil ujian.
 * - Tingkat kesukaran p = rata-rata skor butir (0..1)
 * - Daya beda D = rata-rata kelompok atas − kelompok bawah (27% bila peserta ≥ 20, selain itu 50%)
 * - Pengecoh: tiap pilihan salah efektif bila dipilih ≥ 5% peserta dan lebih banyak oleh kelompok bawah
 * - Reliabilitas: Cronbach α (= KR-20 untuk butir benar/salah), SEM = SD·√(1−α)
 * Dipakai oleh app.js: ItemAnalysis.compute(R, graded) → hasil; ItemAnalysis.html(res, R) → HTML tab.
 */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const vari = a => { if (a.length < 2) return 0; const m = mean(a); return a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1); };
  const f2 = (x, d) => (x === null || x === undefined || isNaN(x)) ? '–' : (+x).toLocaleString('id-ID', { minimumFractionDigits: d === undefined ? 2 : d, maximumFractionDigits: d === undefined ? 2 : d });
  const CHOICE = ['pg', 'pgk', 'bs'];

  function pCat(p) { return p > 0.7 ? ['Mudah', 'ok'] : p >= 0.3 ? ['Sedang', 'pri'] : ['Sukar', 'bad']; }
  function dCat(d) { return d >= 0.4 ? ['Sangat baik', 'ok'] : d >= 0.3 ? ['Baik', 'ok'] : d >= 0.2 ? ['Cukup', 'warn'] : d >= 0 ? ['Jelek', 'bad'] : ['Negatif', 'bad']; }
  function aCat(a) { return a === null ? ['–', ''] : a >= 0.9 ? ['Sangat tinggi', 'ok'] : a >= 0.7 ? ['Tinggi (baik)', 'ok'] : a >= 0.5 ? ['Sedang', 'warn'] : ['Rendah', 'bad']; }

  /** R.rows: [{id,name,score,det:{qid:{got,pts,status}},ans:{qid:jawaban}}]; graded: soal yang dinilai */
  function compute(R, graded) {
    const rows = R.rows.filter(r => r.finished !== false && r.score !== null && r.score !== undefined && Object.keys(r.det || {}).length);
    const n = rows.length;
    // skor butir 0..1 (soal yang menunggu koreksi dihitung dari skor sementara)
    const X = rows.map(r => graded.map(q => { const d = r.det[q.id]; if (!d) return 0; const pts = +d.pts || 0; return pts > 0 ? Math.max(0, Math.min(1, (+d.got || 0) / pts)) : 0; }));
    const W = graded.map((q, j) => { const d = rows.map(r => r.det[q.id]).find(x => x && +x.pts > 0); return d ? +d.pts : (+q.points || 1); });
    const tot = X.map(xs => xs.reduce((s, x, j) => s + x * W[j], 0));
    const order = rows.map((r, i) => i).sort((a, b) => tot[b] - tot[a]);
    const frac = n >= 20 ? 0.27 : 0.5, g = Math.max(1, Math.round(n * frac));
    const up = order.slice(0, g), lo = order.slice(Math.max(g, n - g));
    const pending = rows.some(r => graded.some(q => r.det[q.id] && r.det[q.id].status === 'perlu koreksi'));
    const items = graded.map((q, j) => {
      const col = X.map(xs => xs[j]);
      const p = mean(col), D = n >= 2 ? mean(up.map(i => col[i])) - mean(lo.map(i => col[i])) : null;
      // korelasi butir–total terkoreksi (tanpa butir itu sendiri)
      const rest = tot.map((t, i) => t - col[i] * W[j]);
      let rit = null;
      if (n >= 3) { const mx = mean(col), my = mean(rest); let sxy = 0, sxx = 0, syy = 0; col.forEach((x, i) => { sxy += (x - mx) * (rest[i] - my); sxx += (x - mx) ** 2; syy += (rest[i] - my) ** 2; }); rit = sxx && syy ? sxy / Math.sqrt(sxx * syy) : null; }
      // pengecoh
      let opts = null;
      if (CHOICE.indexOf(q.type) >= 0) {
        const list = q.type === 'bs' ? [['B', 'Benar'], ['S', 'Salah']] : (q.options || []).map(o => [String(o.label).toUpperCase(), o.text]);
        const key = String(q.answer || '').toUpperCase().split(',').map(s => s.trim());
        const pick = rows.map(r => String(r.ans[q.id] == null ? '' : r.ans[q.id]).toUpperCase().split(',').map(s => s.trim()).filter(Boolean));
        opts = list.map(([l, t]) => {
          const who = pick.map((ps, i) => ps.indexOf(l) >= 0 ? i : -1).filter(i => i >= 0);
          const cnt = who.length, pct = n ? cnt / n : 0;
          const nu = who.filter(i => up.indexOf(i) >= 0).length, nl = who.filter(i => lo.indexOf(i) >= 0).length;
          const isKey = key.indexOf(l) >= 0;
          const ok = isKey ? nu >= nl : (pct >= 0.05 && nl >= nu);
          return { l, t, cnt, pct, nu, nl, isKey, ok };
        });
        const kosong = pick.filter(ps => !ps.length).length;
        opts.kosong = kosong;
      }
      const distBad = opts ? opts.filter(o => !o.isKey && !o.ok).length : 0;
      // keputusan
      let dec, decCls, why = [];
      const waiting = rows.some(r => r.det[q.id] && r.det[q.id].status === 'perlu koreksi');
      const flat = col.every(x => x === col[0]);
      if (waiting) { dec = 'Menunggu koreksi'; decCls = ''; why.push('koreksi jawaban uraian/rekaman dulu agar bisa dinilai'); }
      else if (flat && n >= 2) { dec = col[0] >= 1 ? 'Revisi (semua benar)' : 'Revisi (semua salah/kosong)'; decCls = 'warn'; why.push('tidak membedakan murid — ' + (col[0] >= 1 ? 'terlalu mudah' : 'periksa kunci atau terlalu sukar')); }
      else if (D !== null && D < 0) { dec = 'Periksa kunci / buang'; decCls = 'bad'; why.push('kelompok bawah lebih banyak benar daripada kelompok atas — kunci jawaban mungkin salah'); }
      else if (D !== null && D < 0.2) { dec = 'Revisi / buang'; decCls = 'bad'; why.push('daya beda jelek'); }
      else if (p < 0.1 || p > 0.95) { dec = 'Revisi'; decCls = 'warn'; why.push(p < 0.1 ? 'terlalu sukar' : 'terlalu mudah'); }
      else if (D !== null && D < 0.3) { dec = 'Revisi ringan'; decCls = 'warn'; why.push('daya beda cukup'); }
      else { dec = 'Diterima'; decCls = 'ok'; }
      if (distBad && dec === 'Diterima') { dec = 'Diterima (perbaiki pengecoh)'; decCls = 'ok'; }
      if (distBad) why.push(distBad + ' pengecoh tidak berfungsi');
      return { q, j, p, D: waiting ? null : D, rit: waiting ? null : rit, opts, dec, decCls, why, w: W[j], waiting };
    });
    // reliabilitas
    const k = graded.length;
    let alpha = null, sem = null;
    const totVar = vari(tot);
    if (n >= 3 && k >= 2 && totVar > 0) {
      const sumItemVar = graded.reduce((s, q, j) => s + vari(X.map(xs => xs[j] * W[j])), 0);
      alpha = (k / (k - 1)) * (1 - sumItemVar / totVar);
      sem = Math.sqrt(totVar) * Math.sqrt(Math.max(0, 1 - alpha));
    }
    const maxTot = W.reduce((s, w) => s + w, 0);
    return { n, k, items, alpha, sem, semPct: sem !== null && maxTot ? sem / maxTot * 100 : null, frac, g, pending, meanP: mean(items.map(x => x.p)), meanD: mean(items.filter(x => x.D !== null).map(x => x.D)) };
  }

  function html(res, R, TYPE_LABEL, rich) {
    if (!res.n) return '<div class="card empty">Belum ada jawaban yang bisa dianalisis.</div>';
    const ac = aCat(res.alpha);
    const cnt = c => res.items.filter(x => x.decCls === c).length;
    const tile = (v, l, cls) => `<div class="card stat rep-tile ${cls || ''}"><div class="num">${v}</div><div class="lbl">${l}</div></div>`;
    return `<div class="ia">
      ${res.n < 10 ? `<div class="note warn" style="margin-bottom:12px">⚠ Baru <b>${res.n} peserta</b>. Analisis butir paling dapat dipercaya bila peserta ≥ 20 — gunakan hasil ini sebagai gambaran awal.</div>` : ''}
      ${res.pending ? '<div class="note" style="margin-bottom:12px">✍ Ada jawaban uraian yang belum dikoreksi — skornya dihitung sementara. Koreksi dulu agar analisis akurat.</div>' : ''}
      <div class="grid g4 rep-tiles">
        ${tile(f2(res.alpha), 'Reliabilitas (α / KR-20)<br><span class="pill ' + ac[1] + '">' + ac[0] + '</span>', '')}
        ${tile(res.semPct === null ? '–' : '±' + f2(res.semPct, 1) + '%', 'Kesalahan baku (SEM)')}
        ${tile(f2(res.meanP), 'Rata-rata tingkat kesukaran')}
        ${tile(`<span style="color:var(--ok)">${cnt('ok')}</span> · <span style="color:var(--warn)">${cnt('warn')}</span> · <span style="color:var(--bad)">${cnt('bad')}</span>`, 'Diterima · Revisi · Buang')}
      </div>
      <div class="card"><div class="card-head"><h3>📐 Analisis Butir Soal</h3><span class="small muted">${res.n} peserta · kelompok atas/bawah ${Math.round(res.frac * 100)}% (${res.g} orang)</span></div>
      <div class="table-wrap"><table class="ia-table" id="ia-table"><thead><tr><th class="num">No</th><th>Jenis</th><th>Soal</th><th class="num">Tingkat kesukaran (p)</th><th class="num">Daya beda (D)</th><th class="num">r butir–total</th><th>Pengecoh</th><th>Keputusan</th></tr></thead><tbody>
      ${res.items.map(x => { const pc = pCat(x.p), dc = x.D === null ? ['–', ''] : dCat(x.D); const no = R.questions.indexOf(x.q) + 1;
        const txt = String(x.q.text || '').replace(/\{\{arab:[^}]+\}\}/g, '[teks Arab]').replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF][\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s]*/g, ' [teks Arab] ').replace(/\[\[(.+?)\]\]/g, '___').replace(/\s+/g, ' ').trim();
        return `<tr><td class="num"><b>${no}</b></td><td class="small">${esc(TYPE_LABEL[x.q.type] || x.q.type)}</td>
          <td class="small ia-q">${esc(txt.length > 90 ? txt.slice(0, 88) + '…' : txt)}</td>
          <td class="num"><b>${f2(x.p)}</b><br><span class="pill ${pc[1]}">${pc[0]}</span></td>
          <td class="num"><b>${f2(x.D)}</b><br><span class="pill ${dc[1]}">${dc[0]}</span></td>
          <td class="num">${f2(x.rit)}</td>
          <td class="small">${x.opts ? x.opts.map(o => `<span class="ia-opt ${o.isKey ? 'key' : o.ok ? 'ok' : 'bad'}" title="${esc(o.isKey ? 'Kunci' : o.ok ? 'Pengecoh berfungsi' : 'Pengecoh tidak berfungsi')} · atas ${o.nu} / bawah ${o.nl}">${o.l} ${Math.round(o.pct * 100)}%${o.isKey ? ' 🔑' : o.ok ? '' : ' ✖'}</span>`).join('') + (x.opts.kosong ? `<span class="ia-opt">kosong ${x.opts.kosong}</span>` : '') : '<span class="muted">–</span>'}</td>
          <td><span class="pill ${x.decCls}">${esc(x.dec)}</span>${x.why.length ? `<div class="small muted" style="margin-top:4px">${esc(x.why.join('; '))}</div>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>
      <details class="small" style="margin-top:12px"><summary><b>Cara membaca</b></summary>
        <ul style="margin:8px 0 0 18px;line-height:1.6">
          <li><b>Tingkat kesukaran (p)</b>: proporsi skor yang diperoleh peserta. &gt; 0,70 mudah · 0,30–0,70 sedang · &lt; 0,30 sukar.</li>
          <li><b>Daya beda (D)</b>: selisih rata-rata kelompok atas dan bawah. ≥ 0,40 sangat baik · 0,30–0,39 baik · 0,20–0,29 cukup (revisi ringan) · &lt; 0,20 jelek · negatif = kunci mungkin salah.</li>
          <li><b>Pengecoh</b> berfungsi bila dipilih ≥ 5% peserta dan lebih banyak dipilih kelompok bawah. ✖ = perlu diganti.</li>
          <li><b>Reliabilitas α</b> ≥ 0,70 berarti skor ujian konsisten. <b>SEM</b> = perkiraan kesalahan skor tiap siswa.</li>
        </ul></details></div></div>`;
  }
  root.ItemAnalysis = { compute, html, pCat, dCat };
})(typeof window !== 'undefined' ? window : globalThis);
