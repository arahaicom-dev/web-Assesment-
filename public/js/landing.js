/* Halaman utama: harga dari server, tema, efek 3D */
(function () {
  'use strict';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rupiah = n => 'Rp' + Math.round(+n || 0).toLocaleString('id-ID');

  // tautan ajakan teman: ?ref=KODE → simpan untuk pendaftaran & tampilkan hadiahnya
  const refQ = (new URLSearchParams(location.search).get('ref') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (refQ) { try { localStorage.setItem('ref-code', refQ); } catch (e) { /* */ } }
  const refC = refQ || (function () { try { return localStorage.getItem('ref-code') || ''; } catch (e) { return ''; } })();
  if (refC) fetch('api/public/ref?code=' + encodeURIComponent(refC), { cache: 'no-store' }).then(r => r.json()).then(d => {
    if (!d.valid) { try { localStorage.removeItem('ref-code'); } catch (e) { /* */ } return; }
    const gift = [d.trialBonus ? `+${d.trialBonus} hari coba gratis` : '', d.discount ? `diskon ${d.discount}% pembayaran pertama` : ''].filter(Boolean).join(' & ');
    const b = document.createElement('div'); b.className = 'ref-banner';
    b.innerHTML = `<span>🎁 Anda diajak oleh <b>${esc(d.by)}</b>${gift ? ` — dapat <b>${esc(gift)}</b>` : ''}.</span><a class="pill-btn white" href="app.html#daftar">Daftar sekarang</a>`;
    document.body.insertBefore(b, document.body.firstChild);
  }).catch(() => {});

  // Ilustrasi orisinal (maskot Kubi & objek 3D)
  if (window.Art) $$('[data-art]').forEach(el => {
    const fn = window.Art[el.dataset.art]; if (!fn) return;
    let o = {}; try { o = JSON.parse(el.dataset.o || '{}'); } catch (e) { /* */ }
    el.innerHTML = fn(o);
  });

  // Kemiringan 3D kartu mengikuti kursor
  $$('.tilt').forEach(el => {
    el.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 8}deg) rotateY(${(x - 0.5) * 8}deg)`;
      el.style.setProperty('--mx', x * 100 + '%'); el.style.setProperty('--my', y * 100 + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  if (localStorage.getItem('asesmen-token')) { const b = $('#btn-login'); b.textContent = 'Buka Aplikasi'; }

  function hideSaas() { $$('[data-saas]').forEach(el => el.remove()); }

  fetch('api/public/plans', { cache: 'no-store' })
    .then(r => r.ok && (r.headers.get('content-type') || '').includes('json') ? r.json() : null)
    .then(p => {
      if (!p || !p.plans) return hideSaas();
      if (p.brand) { $$('[data-brand]').forEach(el => { el.textContent = p.brand; }); document.title = p.brand + ' — Asesmen Kurikulum Merdeka, Nilai Rapor Otomatis & Ujian Online'; }
      if (p.tagline) $$('[data-tagline]').forEach(el => { el.textContent = p.tagline; });
      $$('[data-trial]').forEach(el => { el.textContent = p.trialDays; });
      if (!p.trialDays) $$('[data-trial]').forEach(el => { el.parentNode.textContent = '🚀 Daftar Sekarang'; });
      $('#pricing').innerHTML = p.plans.map((pl, i) => `
        <div class="price-card tilt ${i === 1 ? 'featured' : ''}">
          ${i === 1 ? '<span class="badge">POPULER</span>' : ''}
          <h3>${esc(pl.name)}</h3>
          <div class="price">${rupiah(pl.price)}</div>
          <div class="per">untuk ${pl.months} bulan${pl.months > 1 ? ` · ±${rupiah(pl.price / pl.months)}/bulan` : ''}</div>
          <p>${esc(pl.desc || '')}</p>
          <ul class="checks"><li>Semua jenis asesmen</li><li>Kuis Seru & Mode Ujian</li><li>Unggah soal PDF bergambar</li><li>Rekap rapor & leger otomatis</li><li>Murid & kelas tanpa batas</li></ul>
          <a class="pill-btn ${i === 1 ? 'white' : 'dark'}" href="app.html#daftar">${p.trialDays ? 'Mulai Coba Gratis' : 'Daftar'}</a>
        </div>`).join('');
      const c = [];
      if (p.whatsapp) c.push(`<a class="alt-btn" style="--th:142" target="_blank" href="https://wa.me/${esc(p.whatsapp)}"><span class="alt-ic">💬</span>WhatsApp</a>`);
      if (p.email) c.push(`<a class="alt-btn" style="--th:215" href="mailto:${esc(p.email)}"><span class="alt-ic">✉️</span>${esc(p.email)}</a>`);
      $('#contact').innerHTML = c.join(''); $('#contact').classList.add('foot-links');
    })
    .catch(hideSaas);
})();
