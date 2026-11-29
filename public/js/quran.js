/* Ayat Al-Qur'an resmi untuk soal: kenali rujukan ("Q.S. az-Zukhruf/43:13"), ganti teks Arab yang rusak
 * (hasil ekstrak PDF) dengan teks rasm Utsmani dari lib/quran/ (quran-json, CC BY-SA 4.0). */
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
  const key = s => String(s || '').toLowerCase().replace(/^(al|an|ar|as|at|az|ad|adz|asy|ash|ath|azh|ats|ad|adh)[\s'’-]+/, '')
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
    const reNum = /(?:Q\.?\s*S\.?|surah|surat)\s*([A-Za-z'’\- ]{0,40}?)\s*[/(]?\s*\(?(\d{1,3})\)?\s*[:.,]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?/gi;
    let m;
    while ((m = reNum.exec(t))) { const s = +m[2]; if (s >= 1 && s <= 114) out.push({ s, a1: +m[3], a2: m[4] ? +m[4] : +m[3], at: m.index, end: reNum.lastIndex }); }
    if (!out.length) {
      const reName = /(?:Q\.?\s*S\.?|surah|surat)\s+([A-Za-z'’\-]+(?:[\s-][A-Za-z'’]+)?)\s*(?:ayat|:)\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?/gi;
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
   * Potongan ayat (kata berurutan) untuk kutipan sebagian: jendela kata terpendek yang memuat ≥ 90% huruf
   * yang masih terbaca. Bila jendela itu ≥ 70% panjang ayat (atau ragu), ayat dipakai utuh.
   */
  function bestExcerpt(full, garbled) {
    const g = letters(garbled), words = full.split(/\s+/).filter(Boolean);
    const fl = letters(full), total = fl.length;
    if (!g.length || !total) return full;
    const gb = bag(g), fb = bag(fl);
    let interFull = 0; for (const c in gb) interFull += Math.min(gb[c], fb[c] || 0);
    if (interFull < 4) return full;
    let best = null;
    for (let i = 0; i < words.length; i++) {
      const wb = {}; let wl = 0;
      for (let j = i; j < words.length; j++) {
        letters(words[j]).forEach(c => { wb[c] = (wb[c] || 0) + 1; wl++; });
        let inter = 0; for (const c in gb) inter += Math.min(gb[c], wb[c] || 0);
        if (inter / interFull >= 0.9) { if (!best || wl < best.wl || (wl === best.wl && inter > best.inter)) best = { i, j: j + 1, wl, inter }; break; }
      }
    }
    if (!best || best.wl >= total * 0.7) return full;
    return words.slice(best.i, best.j).join(' ');
  }
  /** Baris "berbahasa Arab" (boleh rusak): tidak ada huruf Latin, ada huruf Arab / simbol rusak / penanda {{arab:..}}. */
  const isArLine = l => {
    const t = String(l).replace(/\{\{arab:[A-Za-z0-9_-]+\}\}/g, 'ا');
    return !/[A-Za-z]/.test(t) && (AR_ANY.test(t) || /[≡�-]/.test(t)) && t.trim().length > 0;
  };
  const broken = s => /[≡�-]/.test(s) || /\{\{arab:/.test(s) || /(?:^|\s)[ء-ي](?:\s|$)(?:.*(?:^|\s)[ء-ي](?:\s|$)){3,}/.test(s);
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
        let s0 = li + 1, e0 = s0; while (e0 < lines.length && isArLine(lines[e0])) e0++;
        if (e0 === s0) { e0 = li; s0 = li; while (s0 > 0 && isArLine(lines[s0 - 1])) s0--; }
        if (e0 === s0) continue;
        const block = lines.slice(s0, e0).join(' ');
        if (!opts.force && !broken(block)) continue;
        let vs; try { vs = await verses(r); } catch (err) { continue; }
        if (!vs.length) continue;
        (block.match(/\{\{arab:([A-Za-z0-9_-]+)\}\}/g) || []).forEach(x => used.push(x.slice(7, -2)));
        const full = joinVs(vs, r);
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
  root.Quran = { setBase, index, refs, fixText, fixQuestion, lookup, bestExcerpt };
})(typeof self !== 'undefined' ? self : this);
