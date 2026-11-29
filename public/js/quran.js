/* Ayat Al-Qur'an resmi untuk soal: kenali rujukan ("Q.S. az-Zukhruf/43:13"), ganti teks Arab yang rusak
 * (hasil ekstrak PDF) dengan teks Mushaf Al-Qur'an Standar Indonesia (Kemenag) dari lib/quran/ (rioastamal/quran-json, MIT). */
(function (root) {
  'use strict';
  const AR = '؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿';
  const AR_ANY = new RegExp('[' + AR + ']');
  const LETTER = /[ء-غف-يٱ-ۓ]/g;
  let base = '', idx = null; const cache = {};
  const setBase = b => { base = b || ''; };
  async function index() {
    if (idx) return idx;
    const r = await fetch(base + 'lib/quran/index.json'); if (!r.ok) throw new Error('Data Al-Qur\'an tidak termuat.');
    return (idx = await r.json());
  }
  async function surah(n) {
    if (cache[n]) return cache[n];
    const r = await fetch(base + 'lib/quran/' + n + '.json'); if (!r.ok) throw new Error('Surah ' + n + ' tidak termuat.');
    return (cache[n] = await r.json());
  }
  // nama surah → nomor (ejaan Indonesia/Inggris bermacam-macam: al-/an-/az-, kh/k, sy/sh, dz/dh, '…)
  const key = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^(al|an|ar|as|at|az|ad|adz|asy|ash|ath|azh|ats|ad|adh)[\s'’‘ʼ`-]+/, '')
    .replace(/sy/g, 'sh').replace(/dz|dh/g, 'd').replace(/ts|th/g, 't').replace(/kh/g, 'k').replace(/gh/g, 'g').replace(/[^a-z]/g, '')
    .replace(/(.)\1+/g, '$1').replace(/[aiueo]/g, '');
  const EXTRA = { 'yasin': 36, 'ysn': 36, 'yasn': 36, 'ali imran': 3, 'imran': 3, 'mrn': 3, 'al-maidah': 5, 'mdh': 5, 'al-anam': 6, 'al-araf': 7, 'at-taubah': 9, 'taubah': 9, 'tbh': 9, 'al-baqarah': 2, 'al-hujurat': 49, 'luqman': 31, 'lqmn': 31, 'al-ikhlas': 112, 'an-nas': 114 };
  async function surahByName(name) {
    const list = await index(), k = key(name);
    if (!k) return null;
    for (const s of list) if (key(s.tr) === k) return s.n;
    for (const n in EXTRA) if (key(n) === k) return EXTRA[n];
    // mirip (selisih ≤ 1 huruf)
    const near = list.filter(s => { const a = key(s.tr); return Math.abs(a.length - k.length) <= 1 && (a.indexOf(k) >= 0 || k.indexOf(a) >= 0); });
    return near.length === 1 ? near[0].n : null;
  }
  /** Cari rujukan ayat dalam teks: [{s, a1, a2, at, end}] */
  async function refs(text) {
    const t = String(text || ''), out = [];
    const reNum = /(?:Q\.?\s*S\.?|surah|surat)\s*([\p{L}\p{M}'’‘ʼ`\- ]{0,40}?)\s*[/(]?\s*\(?(\d{1,3})\)?\s*[:.,]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?/giu;
    let m;
    while ((m = reNum.exec(t))) { const s = +m[2]; if (s >= 1 && s <= 114) out.push({ s, a1: +m[3], a2: m[4] ? +m[4] : +m[3], at: m.index, end: reNum.lastIndex }); }
    if (!out.length) {
      const reName = /(?:Q\.?\s*S\.?|surah|surat)\s+([\p{L}\p{M}'’‘ʼ`\-]+(?:[\s-][\p{L}\p{M}'’‘ʼ`]+)?)\s*(?:ayat|:)\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?/giu;
      while ((m = reName.exec(t))) { const s = await surahByName(m[1]); if (s) out.push({ s, a1: +m[2], a2: m[3] ? +m[3] : +m[2], at: m.index, end: reName.lastIndex }); }
    }
    return out;
  }
  async function verses(r) {
    const a = await surah(r.s), list = [];
    for (let i = r.a1; i <= Math.min(r.a2, a.length); i++) if (a[i - 1]) list.push(a[i - 1]);
    return list;
  }
  // rentang ayat: tiap ayat diakhiri nomor ﴿١﴾ (angka Arab) agar tidak menyatu
  const AD = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const joinVs = (vs, r) => r.a2 > r.a1 ? vs.map((v, i) => v + ' ﴿' + AD(r.a1 + i) + '﴾').join(' ') : vs.join(' ');
  const letters = s => (String(s || '').match(LETTER) || []).map(c => c.replace(/[آأإٱ]/, 'ا').replace('ى', 'ي'));
  const bag = arr => arr.reduce((m, c) => (m[c] = (m[c] || 0) + 1, m), {});
  /**
   * Potongan ayat untuk kutipan sebagian: urutan huruf yang masih terbaca dijajarkan (local alignment,
   * Smith-Waterman) dengan huruf ayat → rentang kata yang benar-benar dikutip. Bila rentang itu ≥ 80% ayat
   * (atau ragu), ayat dipakai utuh.
   */
  function bestExcerpt(full, garbled) {
    const g = letters(garbled), words = full.split(/\s+/).filter(Boolean);
    const f = [], wi = [];
    words.forEach((w, k) => letters(w).forEach(c => { f.push(c); wi.push(k); }));
    if (g.length < 4 || !f.length) return full;
    const M = 2, X = -1, G = -1, n = g.length, m = f.length;
    let prev = new Int32Array(m + 1), prevS = new Int32Array(m + 1), best = 0, bi = -1, bs = 0;
    for (let a = 1; a <= n; a++) {
      const cur = new Int32Array(m + 1), curS = new Int32Array(m + 1);
      for (let b = 1; b <= m; b++) {
        let v = 0, st = b;
        const d = prev[b - 1] + (g[a - 1] === f[b - 1] ? M : X); if (d > v) { v = d; st = prev[b - 1] > 0 ? prevS[b - 1] : b; }
        const u = prev[b] + G; if (u > v) { v = u; st = prevS[b]; }
        const l = cur[b - 1] + G; if (l > v) { v = l; st = curS[b - 1]; }
        cur[b] = v; curS[b] = v > 0 ? st : b + 1;
        if (v > best) { best = v; bi = b; bs = curS[b]; }
      }
      prev = cur; prevS = curS;
    }
    if (bi < 0 || best < 8) return full;
    // perkiraan panjang kutipan asli: huruf terbaca + simbol rusak (tiap simbol = huruf yang hilang)
    const est = g.length + (String(garbled).match(new RegExp(JUNK.source, 'g')) || []).length;
    if (est >= m * 0.6) return full;
    const w1 = wi[Math.max(0, bs - 1)], w2 = wi[bi - 1];
    const span = w2 - w1 + 1;
    if (span >= words.length * 0.8 || (w1 === 0 && w2 >= words.length - 2)) return full;
    return words.slice(w1, w2 + 1).join(' ');
  }
  /** Simbol rusak hasil ekstrak PDF: ≡ ≣ □ � huruf area pribadi (PUA), simbol matematika/kotak, dsb. */
  const JUNK = /[ -⁯←-⯿■-◿�-\u0080-¿]/;
  const hasJunk = s => JUNK.test(String(s).replace(/[‌-‏]/g, ''));
  /** Baris "berbahasa Arab" (boleh rusak): tidak ada huruf Latin, ada huruf Arab / simbol rusak / penanda {{arab:..}}. */
  const isArLine = l => {
    const t = String(l).replace(/\{\{arab:[A-Za-z0-9_-]+\}\}/g, 'ا');
    return !/[A-Za-z]/.test(t) && (AR_ANY.test(t) || hasJunk(t)) && t.trim().length > 0;
  };
  const broken = s => hasJunk(s) || /\{\{arab:/.test(s) || /(?:^|\s)[ء-ي](?:\s|$)(?:.*(?:^|\s)[ء-ي](?:\s|$)){3,}/.test(s);
  /** Teks Arab sudah sama persis (urutan huruf) dengan bagian ayat resmi? */
  const exact = (block, full) => { const sq = x => String(x).replace(/[\s\u200C-\u200F\u0640]/g, ''); const b = sq(block); return letters(b).length >= 3 && sq(full).indexOf(b) >= 0; };
  /**
   * Perbaiki satu teks: blok baris Arab (rusak) di bawah — atau tepat di atas — rujukan → teks resmi.
   * opts.force = ganti walau tidak tampak rusak. Mengembalikan {text, changed, used:[id gambar {{arab:..}} yang dibuang]}.
   */
  async function fixText(text, opts) {
    opts = opts || {};
    let t = String(text || ''), changed = 0; const used = [], done = new Set();
    for (let guard = 0; guard < 10; guard++) {
      const rs = (await refs(t)).filter(r => !done.has(r.at));
      if (!rs.length) break;
      let hit = false;
      for (const r of rs) {
        done.add(r.at);
        const lines = t.split('\n'); let pos = 0, li = 0;
        for (let i = 0; i < lines.length; i++) { if (pos + lines[i].length >= r.at) { li = i; break; } pos += lines[i].length + 1; }
        // blok sesudah rujukan; bila tidak ada, blok tepat sebelum baris rujukan
        // (baris kosong di sela potongan yang rusak ikut dilompati)
        const ext = e => { while (e < lines.length) { if (isArLine(lines[e])) { e++; continue; } if (!lines[e].trim() && e + 1 < lines.length && isArLine(lines[e + 1]) && hasJunk(lines[e + 1])) { e += 2; continue; } break; } return e; };
        let s0 = li + 1;
        while (s0 < lines.length && !lines[s0].trim() && s0 + 1 < lines.length && isArLine(lines[s0 + 1])) s0++;
        let e0 = ext(s0);
        if (e0 === s0) { e0 = li; s0 = li; while (s0 > 0 && isArLine(lines[s0 - 1])) s0--; }
        if (e0 === s0) continue;
        const block = lines.slice(s0, e0).join(' ');
        let vs; try { vs = await verses(r); } catch (err) { continue; }
        if (!vs.length) continue;
        const full = joinVs(vs, r);
        // biarkan bila sudah sama persis dengan mushaf Kemenag; selain itu (rusak, terbalik, ejaan lain) → ganti
        if (!opts.force && !broken(block) && exact(block, full)) continue;
        (block.match(/\{\{arab:([A-Za-z0-9_-]+)\}\}/g) || []).forEach(x => used.push(x.slice(7, -2)));
        lines.splice(s0, e0 - s0, r.a1 === r.a2 ? bestExcerpt(full, block) : full);
        t = lines.join('\n'); changed++; hit = true;
        break; // posisi bergeser: cari ulang rujukan
      }
      if (!hit) break;
    }
    return { text: t, changed, used };
  }
  /** Perbaiki satu soal (teks soal & teks bacaan). Mengembalikan jumlah ayat yang diperbaiki. */
  async function fixQuestion(q, opts) {
    let n = 0;
    const one = async (obj, field, holder) => {
      if (!obj || !obj[field]) return;
      const r = await fixText(obj[field], opts);
      if (r.changed) { obj[field] = r.text; n += r.changed; (r.used || []).forEach(id => { if (holder && holder.inl) delete holder.inl[id]; }); }
    };
    await one(q, 'text', q);
    if (q.passage) await one(q.passage, 'text', q.passage);
    return n;
  }
  /** Teks ayat untuk disisipkan manual: "43:13", "43:13-14", "az-Zukhruf 13". */
  async function lookup(ref) {
    const t = String(ref || '').trim();
    let m = t.match(/^(\d{1,3})\s*[:.,\s]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/), r = null;
    if (m) r = { s: +m[1], a1: +m[2], a2: m[3] ? +m[3] : +m[2] };
    else if ((m = t.match(/^(.+?)\s*[:\s]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/))) { const s = await surahByName(m[1]); if (s) r = { s, a1: +m[2], a2: m[3] ? +m[3] : +m[2] }; }
    if (!r || r.s < 1 || r.s > 114) return null;
    const list = await index(), su = list[r.s - 1];
    if (r.a1 < 1 || r.a1 > su.v) return null;
    r.a2 = Math.min(Math.max(r.a1, r.a2), su.v);
    return { ref: `Q.S. ${su.tr}/${r.s}:${r.a1}${r.a2 > r.a1 ? '-' + r.a2 : ''}`, text: joinVs(await verses(r), r), surah: su };
  }
  /** Perbaiki sekumpulan soal sebelum ditampilkan; dibatasi waktu agar halaman tidak menunggu lama. */
  async function fixAll(list, ms) {
    let n = 0;
    const job = (async () => { for (const q of list || []) { try { if (q && (/Q\.?\s*S\.?|surah|surat/i.test(q.text || '') || (q.passage && /Q\.?\s*S\.?|surah|surat/i.test(q.passage.text || '')))) n += await fixQuestion(q); } catch (e) { /* */ } } })();
    await Promise.race([job, new Promise(r => setTimeout(r, ms || 2500))]);
    return n;
  }
  root.Quran = { setBase, index, refs, fixText, fixQuestion, fixAll, lookup, bestExcerpt };
})(typeof self !== 'undefined' ? self : this);
