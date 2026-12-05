/* Tampilan sertifikat/piagam (A4 mendatar) — dipakai aplikasi guru, halaman cek.html, portal murid & orang tua. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const THEMES = [
    { id: 'klasik', name: 'Klasik Emas', desc: 'Resmi & elegan — cocok untuk piagam juara' },
    { id: 'modern', name: 'Modern Biru', desc: 'Bersih & tegas — cocok untuk SMP/SMA' },
    { id: 'ceria', name: 'Ceria', desc: 'Warna-warni — cocok untuk SD' }
  ];
  const tglId = d => { if (!d) return ''; const z = new Date(String(d).slice(0, 10) + 'T00:00:00'); return isNaN(z) ? d : z.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };
  /** Base URL aplikasi (folder tempat cek.html berada). */
  const base = () => location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  const verifyUrl = code => base() + 'cek.html?k=' + encodeURIComponent(code);
  function qrSVG(text) {
    if (!window.qrcode) return '';
    const q = window.qrcode(0, 'M'); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 2, margin: 0, scalable: true });
  }
  /**
   * c: {code, recipient, className, title, predikat, body, date, design:{jenis, theme, kota, sub, signers:[{role,name,nip}]}, school, logo, revoked}
   */
  function html(c, opt) {
    opt = opt || {};
    const d = c.design || {}, th = THEMES.some(t => t.id === d.theme) ? d.theme : 'klasik';
    const jenis = d.jenis || 'SERTIFIKAT';
    const signers = (d.signers || []).filter(s => s && (s.name || s.role));
    const code = c.code || 'XXXX-XXXX';
    const qr = c.code && !opt.noQr ? qrSVG(verifyUrl(c.code)) : '';
    const deco = th === 'klasik' ? '<i class="sf-c tl"></i><i class="sf-c tr"></i><i class="sf-c bl"></i><i class="sf-c br"></i>'
      : th === 'modern' ? '<i class="sf-band"></i><i class="sf-band2"></i>'
        : '<i class="sf-dot d1"></i><i class="sf-dot d2"></i><i class="sf-dot d3"></i><i class="sf-dot d4"></i><i class="sf-dot d5"></i><i class="sf-star s1">★</i><i class="sf-star s2">★</i>';
    return `<div class="sf-page sf-${th}${c.revoked ? ' sf-revoked' : ''}">${deco}<div class="sf-frame">
      <div class="sf-head">${c.logo ? `<img class="sf-logo" src="${esc(c.logo)}" alt="">` : ''}<div class="sf-school">${esc(c.school || '')}</div>${d.sub ? `<div class="sf-sub">${esc(d.sub)}</div>` : ''}</div>
      <div class="sf-jenis">${esc(jenis)}</div>
      <div class="sf-no">Nomor: ${esc(code)}</div>
      <div class="sf-given">diberikan kepada</div>
      <div class="sf-name">${esc(c.recipient || 'Nama Penerima')}</div>
      ${c.className ? `<div class="sf-cls">${esc(c.className)}</div>` : ''}
      ${c.predikat ? `<div class="sf-pred"><span>${esc(c.predikat)}</span></div>` : ''}
      <div class="sf-body">${esc(c.body || '')}${c.body ? ' ' : ''}<b>${esc(c.title || '')}</b></div>
      <div class="sf-foot">
        <div class="sf-qr">${qr ? `${qr}<small>Pindai untuk cek keaslian<br><b>${esc(code)}</b></small>` : ''}</div>
        <div class="sf-signs${signers.length === 1 ? ' one' : ''}">${signers.map((s, i) => `<div class="sf-sign">${i === signers.length - 1 ? `<div class="sf-date">${esc(d.kota ? d.kota + ', ' : '')}${esc(tglId(c.date))}</div>` : '<div class="sf-date">&nbsp;</div>'}<div>${esc(s.role)}</div><div class="sf-sp"></div><b>${esc(s.name || '..............................')}</b>${s.nip ? `<div class="sf-nip">NIP. ${esc(s.nip)}</div>` : ''}</div>`).join('')}</div>
      </div></div>${c.revoked ? '<div class="sf-void">DICABUT</div>' : ''}</div>`;
  }
  window.Serti = { THEMES, html, verifyUrl, tglId };
})();
