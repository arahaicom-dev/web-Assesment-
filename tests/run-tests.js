/* Jalankan: node tests/run-tests.js */
const assert = require('assert');
const P = require('../public/js/parser.js');
const C = require('../public/js/calc.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + '\n    ' + e.message); }
}

console.log('Parser soal');

t('format standar: nomor titik, opsi per baris, kunci di akhir', () => {
  const r = P.parse(`
SUMATIF TENGAH SEMESTER GANJIL
Mata Pelajaran : IPA
I. PILIHAN GANDA
Pilihlah jawaban yang paling tepat!
1. Planet terdekat dengan matahari adalah ....
A. Venus
B. Merkurius
C. Bumi
D. Mars
2. Air mendidih pada suhu ... °C
a. 50
b. 75
c. 100
d. 125
II. ISIAN
1. Ibu kota Indonesia adalah ....
2. Rumus kimia air adalah ....
III. URAIAN
1. Jelaskan proses fotosintesis!
KUNCI JAWABAN
Pilihan Ganda
1. B 2. C
Isian
1. Jakarta / Nusantara
2. H2O
Uraian
1. Proses tumbuhan membuat makanan dengan bantuan cahaya matahari, air, dan karbon dioksida.
`);
  assert.strictEqual(r.stats.total, 5);
  assert.deepStrictEqual(r.questions.map(q => q.type), ['pg', 'pg', 'isian', 'isian', 'uraian']);
  assert.strictEqual(r.questions[0].answer, 'B');
  assert.strictEqual(r.questions[1].answer, 'C');
  assert.strictEqual(r.questions[1].options.length, 4);
  assert.strictEqual(r.questions[2].answer, 'Jakarta / Nusantara');
  assert.strictEqual(r.questions[3].answer, 'H2O');
  assert.ok(/tumbuhan/.test(r.questions[4].answer));
});

t('opsi sebaris & kurung, kunci inline', () => {
  const r = P.parse(`1) Hasil dari 12 x 3 = .... (A) 36 (B) 38 (C) 40 (D) 42
Jawaban: A
2) 3/4 jika dijadikan persen adalah ...
A. 25%   B. 50%   C. 75%   D. 80%
Kunci: C`);
  assert.strictEqual(r.stats.total, 2);
  assert.strictEqual(r.questions[0].options.length, 4);
  assert.strictEqual(r.questions[0].text, 'Hasil dari 12 x 3 = ....');
  assert.strictEqual(r.questions[0].answer, 'A');
  assert.deepStrictEqual(r.questions[1].options.map(o => o.text), ['25%', '50%', '75%', '80%']);
  assert.strictEqual(r.questions[1].answer, 'C');
});

t('kunci berupa angka tetap dianggap kunci sebaris', () => {
  const r = P.parse('1. 5 + 7 = ....\nKunci: 12\n2. 3 x 4 = ....\nJawaban: 12,5');
  assert.strictEqual(r.stats.total, 2);
  assert.strictEqual(r.questions[0].answer, '12');
  assert.strictEqual(r.questions[1].answer, '12,5');
});

t('pilihan berupa gambar (baris huruf saja)', () => {
  const r = P.parse('1. Bangun yang berbentuk segitiga adalah ....\nA.   B.   C.   D.\nKunci: B');
  assert.strictEqual(r.questions[0].type, 'pg');
  assert.strictEqual(r.questions[0].options.length, 4);
  assert.strictEqual(r.questions[0].answer, 'B');
});

t('gambar dipetakan ke soal di atasnya, kop sekolah dilewati', () => {
  const qs = [{ line: 2 }, { line: 5 }];
  const meta = [{ page: 1, group: 0, y: 800 }, { page: 1, group: 0, y: 780 }, { page: 1, group: 0, y: 700 }, { page: 1, group: 0, y: 500 }, null, { page: 2, group: 0, y: 760 }];
  const imgs = [{ page: 1, group: 0, x1: 50, x2: 100, y1: 805, y2: 840 }, { page: 1, group: 0, x1: 60, x2: 300, y1: 520, y2: 690 }, { page: 2, group: 0, x1: 60, x2: 300, y1: 600, y2: 750 }];
  const m = P.assignImages(qs, meta, imgs, -1);
  assert.deepStrictEqual(Object.keys(m), ['0', '1']);
  assert.strictEqual(m[0].length, 1); assert.strictEqual(m[1].length, 1);
});

t('pilihan ganda kompleks dari kunci "A, C"', () => {
  const r = P.parse('1. Bilangan prima di bawah ini adalah ... (jawaban lebih dari satu)\nA. 2\nB. 4\nC. 5\nD. 9\nKunci: A, C\n2. Pilih buah!\nA. apel\nB. batu\nC. jeruk\nKunci Jawaban\n2. A dan C');
  assert.strictEqual(r.questions[0].type, 'pgk'); assert.strictEqual(r.questions[0].answer, 'A,C');
  assert.strictEqual(r.questions[1].type, 'pgk'); assert.strictEqual(r.questions[1].answer, 'A,C');
});

t('bagian Jodohkan digabung jadi satu soal menjodohkan', () => {
  const r = P.parse('I. PILIHAN GANDA\n1. 2+2 = ...\nA. 3\nB. 4\nKunci: B\nII. Jodohkanlah pernyataan berikut!\n1. Ibu kota Jawa Barat   a. Surabaya\n2. Ibu kota Jawa Timur   b. Bandung\n3. Ibu kota Jawa Tengah   c. Semarang\nKUNCI JAWABAN\nI. 1. B\nII. 1. b 2. a 3. c');
  const j = r.questions.find(q => q.type === 'jodoh');
  assert.ok(j, JSON.stringify(r.questions.map(q => q.type)));
  assert.strictEqual(r.questions.length, 2);
  assert.deepStrictEqual(j.pairs, [{ l: 'Ibu kota Jawa Barat', r: 'Bandung' }, { l: 'Ibu kota Jawa Timur', r: 'Surabaya' }, { l: 'Ibu kota Jawa Tengah', r: 'Semarang' }]);
});

t('penilaian jenis soal baru (nilai sebagian)', () => {
  const g = P.gradeOne;
  assert.strictEqual(g({ type: 'pgk', answer: 'A,C' }, 'A,C'), 1);
  assert.strictEqual(g({ type: 'pgk', answer: 'A,C' }, 'A'), 0.5);
  assert.strictEqual(g({ type: 'pgk', answer: 'A,C' }, 'A,B'), 0);
  assert.strictEqual(g({ type: 'angka', answer: '3,14', tol: 0.01 }, '3.141'), 1);
  assert.strictEqual(g({ type: 'angka', answer: '12' }, '13'), 0);
  assert.strictEqual(g({ type: 'jodoh', pairs: [{}, {}, {}, {}] }, '[0,1,3,2]'), 0.5);
  assert.strictEqual(g({ type: 'urut', items: ['a', 'b', 'c'] }, '[0,1,2]'), 1);
  assert.strictEqual(g({ type: 'kelompok', cats: [{ items: ['x', 'y'] }, { items: ['z'] }] }, '{"0-0":0,"0-1":1,"1-0":1}'), 2 / 3);
  assert.strictEqual(g({ type: 'seret', text: 'Ibu kota [[Jakarta/Nusantara]] di pulau [[Jawa]]' }, '["nusantara","Sumatra"]'), 0.5);
  assert.strictEqual(g({ type: 'dropdown', text: 'Air [[mendidih|membeku]] pada 100°C' }, '["mendidih"]'), 1);
  assert.strictEqual(g({ type: 'titik', spot: { x: 0.5, y: 0.5, r: 0.1, ar: 1 } }, '0.55,0.52'), 1);
  assert.strictEqual(g({ type: 'titik', spot: { x: 0.5, y: 0.5, r: 0.1, ar: 1 } }, '0.9,0.9'), 0);
  assert.strictEqual(g({ type: 'label', marks: [{ label: 'Akar' }, { label: 'Daun' }] }, '["akar","Batang"]'), 0.5);
  assert.strictEqual(g({ type: 'polling' }, 'A'), undefined);
  assert.strictEqual(g({ type: 'gambar' }, 'data:...'), null);
  const r = P.grade([{ id: 'a', type: 'pg', answer: 'A', points: 2 }, { id: 'b', type: 'polling', points: 5 }, { id: 'c', type: 'jodoh', pairs: [{}, {}], points: 2 }], { a: 'A', b: 'B', c: '[0,0]' });
  assert.strictEqual(r.total, 4); assert.strictEqual(r.earned, 3); assert.strictEqual(r.score, 75);
});

t('huruf pilihan ganda dobel "a) A." dibuang', () => {
  const r = P.parse('1. Pecahan yang senilai 1/2 adalah ....\na) A. 2/4   b) B. 2/3\nc) C. 3/4   d) D. 1/3\nKunci: A');
  assert.deepStrictEqual(r.questions[0].options.map(o => o.label + ':' + o.text), ['A:2/4', 'B:2/3', 'C:3/4', 'D:1/3']);
});
t('baris label saja diikuti baris isi (pecahan bersusun dari PDF)', () => {
  const r = P.parse('1. Daerah yang diarsir menunjukkan pecahan ....\na) A.    b) B.\n15⁄16   11⁄16\nc) C.   d) D.\n12⁄32   15⁄32\n2. Soal berikutnya?\nA. ya\nB. tidak');
  assert.deepStrictEqual(r.questions[0].options.map(o => o.label + ':' + o.text), ['A:15/16', 'B:11/16', 'C:12/32', 'D:15/32']);
  assert.strictEqual(r.questions.length, 2);
});

t('teks bacaan untuk beberapa soal (nomor 6–8) tidak menempel ke pilihan soal sebelumnya', () => {
  const r = P.parse('5. Contoh sikap toleransi adalah ....\nA. Menghargai teman\nB. Mengejek\nC. Memaksa\nD. Menolak pendapat orang lain\nBacalah teks berikut untuk menjawab soal nomor 6–8!\nTeks 2: Penerapan Nilai-Nilai Pancasila di Sekolah\nSMP Negeri Satap Ratte melaksanakan kerja bakti setiap Jumat.\nKetika ada teman kesulitan, siswa lain membantu.\n6. Kerja bakti mencerminkan sila ke ....\nA. 1\nB. 3\n7. Membantu teman mencerminkan ....\nA. toleransi\nB. egois\n8. Pemilihan ketua kelas melalui ....\nA. musyawarah\nB. undian\n9. Soal lepas?\nA. x\nB. y');
  const q = n => r.questions.find(x => x.num === n);
  assert.strictEqual(q(5).options[3].text, 'Menolak pendapat orang lain');
  [6, 7, 8].forEach(n => { assert.ok(q(n).passage, 'soal ' + n); assert.strictEqual(q(n).passage.title, 'Teks 2: Penerapan Nilai-Nilai Pancasila di Sekolah'); });
  assert.ok(/kerja bakti/.test(q(6).passage.text) && /membantu/.test(q(6).passage.text));
  assert.strictEqual(q(9).passage, undefined); assert.strictEqual(q(5).passage, undefined);
});
t('bentuk lain: "s.d.", "dan", dan tanpa nomor (1 soal)', () => {
  const a = P.parse('Perhatikan teks berikut untuk soal no. 1 s.d. 2.\nAni pergi ke pasar.\n1. Siapa?\nA. Ani\nB. Budi\n2. Ke mana?\nA. pasar\nB. sekolah\n3. Lain?\nA. x\nB. y');
  assert.deepStrictEqual(a.questions.map(q => !!q.passage), [true, true, false]);
  const b = P.parse('1. Q1?\nA. x\nB. y\nBacalah teks berikut!\nHujan turun deras sejak pagi.\n2. Kapan hujan?\nA. pagi\nB. malam\n3. Lain?\nA. x\nB. y');
  assert.deepStrictEqual(b.questions.map(q => !!q.passage), [false, true, false]);
  const c = P.parse('1. Perhatikan gambar berikut!\nBangun di atas adalah ....\nA. persegi\nB. segitiga');
  assert.strictEqual(c.questions[0].passage, undefined);
});

t('tabel dari PDF/Excel menjadi baris tabel; pilihan sebaris bukan tabel', () => {
  const a = P.parse('3. Tabel jumlah murid:\nKelas   Jumlah\nIV A   15\nIV B   16\nKelas terbanyak adalah ....\nA. IV A\nB. IV B');
  assert.strictEqual(a.questions[0].text, 'Tabel jumlah murid:\n| Kelas | Jumlah |\n| IV A | 15 |\n| IV B | 16 |\nKelas terbanyak adalah ....');
  const b = P.parse('1. Data:\nNama\tNilai\nAni\t80\nBudi\t70\nSiapa?\nA. Ani\nB. Budi');
  assert.ok(/\| Ani \| 80 \|/.test(b.questions[0].text));
  const c = P.parse('1. Q?\nA. 2   B. 4   C. 6   D. 8');
  assert.strictEqual(c.questions[0].options.length, 4);
});
t('petunjuk umum sebelum soal pertama diambil (bernomor & berbutir)', () => {
  const a = P.parse('PETUNJUK UMUM\n1. Berdoalah.\n2. Tulis nama\ndengan jelas.\nI. PILIHAN GANDA\n1. Ibu kota?\nA. a\nB. b');
  assert.strictEqual(a.instructions, '1. Berdoalah.\n2. Tulis nama dengan jelas.'); assert.strictEqual(a.questions.length, 1);
  const b = P.parse('Petunjuk Pengerjaan:\n1. Bacalah doa.\n2. Kerjakan yang mudah.\n1. Soal satu?\nA. a\nB. b\n2. Soal dua?\nA. a\nB. b');
  assert.strictEqual(b.questions.length, 2); assert.ok(/Bacalah doa/.test(b.instructions));
  const c = P.parse('PETUNJUK\n- Gunakan pensil\n1. Soal?\nA. a\nB. b');
  assert.strictEqual(c.instructions, '• Gunakan pensil'); assert.strictEqual(c.questions.length, 1);
  assert.strictEqual(P.parse('Petunjuk: Pilihlah jawaban yang tepat!\n1. Soal?\nA. a\nB. b').instructions, '');
});

t('gaya AKM: petunjuk umum bukan teks bacaan; kasus per bagian hanya untuk nomornya', () => {
  const src = require('fs').readFileSync(__dirname + '/data/akm.txt', 'utf8');
  const r = P.parse(src);
  assert.ok(/Semua angka pada kasus/.test(r.instructions), r.instructions);
  const has = n => !!r.questions.find(q => q.num === n).passage;
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 7, 8].map(has), [true, true, true, false, false, true, true, true]);
  assert.strictEqual(r.questions[0].passage.title, 'Mengantar buku ke sekolah');
  assert.ok(!/PILIHAN GANDA|langkah hitung/.test(r.questions[0].passage.text));
  assert.strictEqual(r.questions.find(q => q.num === 8).answer, 'Rp17.500');
});

t('essay dengan bagian a, b, c tidak dibaca pilihan ganda', () => {
  const a = P.parse('I. PILIHAN GANDA\n1. Ibu kota?\nA. Bandung\nB. Jakarta\nC. Surabaya\nD. Medan\nII. ESAI\n2. Sebuah keluarga memakai listrik:\nLampu   20 watt   5 jam\nTV   100 watt   3 jam\nHitunglah:\na. Energi listrik lampu dalam Wh.\nb. Energi listrik TV dalam Wh.\nKUNCI JAWABAN\n1. B\n2. a. 100 Wh b. 300 Wh');
  assert.strictEqual(a.questions[0].type, 'pg');
  assert.strictEqual(a.questions[1].type, 'uraian'); assert.strictEqual(a.questions[1].options.length, 0);
  assert.ok(/\na\. Energi listrik lampu dalam Wh\.\nb\. Energi/.test(a.questions[1].text)); assert.strictEqual(a.questions[1].answer, 'a. 100 Wh b. 300 Wh');
  const b = P.parse('1. Hitunglah:\na. Luas persegi bersisi 4 cm.\nb. Keliling persegi bersisi 4 cm.\n2. Jawablah!\na. Apa itu fotosintesis?\nb. Mengapa daun hijau?\n3. Tentukan hasil dari:\nA. 5\nB. 6\nC. 7\n4. Sikap yang tepat adalah sebagai berikut:\nA. Menghargai pendapat teman.\nB. Mengejek teman.');
  assert.deepStrictEqual(b.questions.map(q => q.type), ['uraian', 'uraian', 'pg', 'pg']);
  const c = P.parse('1. Soal?\nA. a\nB. b\nKUNCI\n1. a. teks panjang b. teks lain');
  assert.strictEqual(c.questions[0].type, 'uraian');
});

t('sub-daftar pernyataan tidak dianggap soal baru', () => {
  const r = P.parse(`1. Perhatikan pernyataan berikut!
1) Matahari terbit dari timur
2) Bulan memancarkan cahaya sendiri
3) Bumi berotasi
Pernyataan yang benar adalah ....
A. 1 dan 2
B. 1 dan 3
C. 2 dan 3
D. semua benar
2. Hewan pemakan tumbuhan disebut ....
A. karnivora
B. herbivora
C. omnivora
D. insektivora
Kunci Jawaban
1. B
2. B`);
  assert.strictEqual(r.stats.total, 2);
  assert.ok(/Bumi berotasi/.test(r.questions[0].text));
  assert.strictEqual(r.questions[0].options.length, 4);
  assert.strictEqual(r.questions[0].answer, 'B');
  assert.strictEqual(r.questions[1].answer, 'B');
});

t('opsi bertanda bintang sebagai kunci, skor dalam kurung', () => {
  const r = P.parse(`Soal 1: Lambang negara Indonesia adalah ... (skor 2)
A. Garuda Pancasila*
B. Elang Jawa
C. Merpati
2. Sebutkan tiga sila Pancasila! [6 poin]`);
  assert.strictEqual(r.questions[0].answer, 'A');
  assert.strictEqual(r.questions[0].points, 2);
  assert.strictEqual(r.questions[0].options[0].text, 'Garuda Pancasila');
  assert.strictEqual(r.questions[1].type, 'uraian');
  assert.strictEqual(r.questions[1].points, 6);
});

t('benar/salah', () => {
  const r = P.parse(`C. Tentukan Benar atau Salah pernyataan berikut!
1. Indonesia merdeka tahun 1945.
2. Matahari mengelilingi bumi.
Kunci jawaban: 1. B 2. S`);
  assert.deepStrictEqual(r.questions.map(q => q.type), ['bs', 'bs']);
  assert.deepStrictEqual(r.questions.map(q => q.answer), ['B', 'S']);
});

t('angka desimal tidak dianggap nomor soal', () => {
  const r = P.parse(`1. Sebuah benda bermassa
2.5 kg bergerak dengan kecepatan tetap. Besar energi kinetiknya ...
A. 10 J
B. 20 J
2. Nilai pi kira-kira ...
A. 3.14
B. 2.71`);
  assert.strictEqual(r.stats.total, 2);
  assert.ok(/2\.5 kg/.test(r.questions[0].text));
});

t('baris kop surat sebelum soal diabaikan', () => {
  const r = P.parse(`PEMERINTAH KABUPATEN CONTOH
SMP NEGERI 1 CONTOH
Nama : ........  Kelas: ......
1. Ibukota Jawa Barat adalah ....
Halaman 1 dari 2
2. Gunung tertinggi di Jawa adalah ....`);
  assert.strictEqual(r.stats.total, 2);
  assert.strictEqual(r.questions[0].type, 'isian');
});

t('penilaian otomatis', () => {
  const qs = [
    { id: 'a', type: 'pg', answer: 'B', points: 1 },
    { id: 'b', type: 'bs', answer: 'S', points: 1 },
    { id: 'c', type: 'isian', answer: 'Jakarta / Nusantara', points: 2 },
    { id: 'd', type: 'uraian', answer: 'fotosintesis cahaya matahari klorofil', points: 4 }
  ];
  const g = P.grade(qs, { a: 'b', b: 'Salah', c: 'nusantara', d: 'tumbuhan butuh cahaya matahari dan klorofil' });
  assert.strictEqual(g.detail[0].got, 1);
  assert.strictEqual(g.detail[1].got, 1);
  assert.strictEqual(g.detail[2].got, 2);
  assert.ok(g.detail[3].got > 0);
  const g2 = P.grade(qs, { a: 'b', b: 'Salah', c: 'nusantara', d: 'x' }, { d: 4 });
  assert.strictEqual(g2.score, 100);
  assert.ok(P.matchShort('Jakrta', 'Jakarta'));
  assert.ok(P.matchShort('0,5', '0.5'));
  assert.ok(!P.matchShort('Bandung', 'Jakarta'));
});

t('susun baris dari item PDF (dua kolom)', () => {
  const items = [
    { str: '1. Soal kiri', x: 40, y: 700, w: 150, h: 10 },
    { str: 'A. satu', x: 40, y: 685, w: 60, h: 10 },
    { str: '3. Soal kanan', x: 320, y: 700, w: 150, h: 10 },
    { str: 'A. tiga', x: 320, y: 685, w: 60, h: 10 },
    { str: '2. Soal kiri dua', x: 40, y: 600, w: 150, h: 10 },
    { str: '4. Soal kanan dua', x: 320, y: 600, w: 150, h: 10 }
  ];
  const lines = P.itemsToLines(items, 595);
  assert.deepStrictEqual(lines, ['1. Soal kiri', 'A. satu', '2. Soal kiri dua', '3. Soal kanan', 'A. tiga', '4. Soal kanan dua']);
});

console.log('Penghitungan nilai');

const ctx = {
  settings: Object.assign({}, C.DEFAULT_SETTINGS, { semester: 'ganjil' }),
  tps: [{ id: 't1', code: 'TP1', desc: 'Mengidentifikasi ciri makhluk hidup' }, { id: 't2', code: 'TP2', desc: 'Menjelaskan klasifikasi makhluk hidup' }],
  assessments: [
    { id: 's1', type: 'slm', tpIds: ['t1'] }, { id: 's2', type: 'slm', tpIds: ['t2'] },
    { id: 'm', type: 'sts', tpIds: [] }, { id: 'e', type: 'sas', tpIds: [] }, { id: 'f', type: 'formatif', tpIds: ['t1'] }
  ],
  scores: { s1: { u: 80 }, s2: { u: 90 }, m: { u: 70 }, e: { u: 90 }, f: { u: 10 } }
};

t('nilai akhir semester = 50% SLM + 25% STS + 25% SAS', () => {
  const r = C.studentReport(ctx, 'u', 'Budi Santoso');
  assert.strictEqual(r.slmAvg, 85);
  assert.strictEqual(r.nilaiTengah, 78); // (85*50+70*50)/100 = 77.5 -> 78
  assert.strictEqual(r.nilaiAkhir, 83);  // 42.5+17.5+22.5 = 82.5 -> 83
  assert.strictEqual(r.predikat.label, 'B');
  assert.ok(r.akhirComplete);
  assert.ok(/Ananda Budi menunjukkan penguasaan yang (sangat )?baik/.test(r.deskripsi), r.deskripsi);
});

t('formatif tidak dihitung kecuali diaktifkan', () => {
  const s = Object.assign({}, ctx.settings, { includeFormatif: true, weightsAkhir: { slm: 40, formatif: 10, sts: 25, akhir: 25 } });
  const r = C.studentReport(Object.assign({}, ctx, { settings: s }), 'u', 'Budi');
  assert.strictEqual(r.nilaiAkhir, Math.round(85 * .4 + 10 * .1 + 70 * .25 + 90 * .25));
});

t('komponen kosong dinormalisasi & ditandai belum lengkap', () => {
  const r = C.studentReport(Object.assign({}, ctx, { scores: { s1: { u: 80 } } }), 'u', 'Budi');
  assert.strictEqual(r.nilaiAkhir, 80);
  assert.ok(!r.akhirComplete);
  assert.deepStrictEqual(r.akhirMissing, ['STS', 'SAS']);
});

t('semester genap memakai SAT', () => {
  const c2 = JSON.parse(JSON.stringify(ctx));
  c2.settings.semester = 'genap';
  c2.assessments.push({ id: 'y', type: 'sat', tpIds: [] });
  c2.scores.y = { u: 50 };
  const r = C.studentReport(c2, 'u', 'Budi');
  assert.strictEqual(r.akhirKey, 'sat');
  assert.strictEqual(r.nilaiAkhir, Math.round(85 * .5 + 70 * .25 + 50 * .25));
});

t('peringkat & statistik', () => {
  assert.deepStrictEqual(C.rank([80, 90, null, 80]), [2, 1, null, 2]);
  const s = C.stats([80, 60, 100], { kktp: 75 });
  assert.strictEqual(s.tuntas, 2); assert.strictEqual(s.avg, 80);
});

const SI = require('../public/js/siswa-import.js');
console.log('\nImpor daftar murid (Excel)');
t('format Dapodik: kop, header di tengah, header berulang, kaki tanda tangan', () => {
  const rows = [['DAFTAR PESERTA DIDIK'], ['SMP NEGERI 1 CONTOH'], ['Kecamatan Maju, Kabupaten Jaya'], [],
    ['No', 'Nama', 'NIPD', 'JK', 'NISN', 'Tempat Lahir', 'Tanggal Lahir', 'NIK', 'Agama', 'Alamat', 'Rombel Saat Ini'],
    ['1', 'ADINDA PUTRI LESTARI', '2401', 'P', '0123456789', 'Bandung', '2012-01-02', '3273', 'Islam', 'Jl. Mawar', 'Kelas VII-A'],
    ['2', "MUHAMMAD RIZKY AL-FARIZI", '2402', 'L', '0123456790', 'Bandung', '', '', '', '', 'Kelas VII-A'],
    ['No', 'Nama', 'NIPD', 'JK', 'NISN', '', '', '', '', '', 'Rombel Saat Ini'],
    ['3', 'Citra Ayu', '2403', 'P', '0123456791', '', '', '', '', '', 'VII B'], [],
    ['', 'Mengetahui,'], ['', 'Kepala Sekolah'], ['', 'Drs. Budi Santoso'], ['', 'NIP. 1970']];
  const r = SI.parseSheet(rows);
  assert.strictEqual(r.rows.length, 3, JSON.stringify(r.rows.map(x => x.name)));
  assert.deepStrictEqual(r.rows.map(x => [x.nis, x.nisn, x.jk, x.kelas]), [['2401', '0123456789', 'P', 'VII A'], ['2402', '0123456790', 'L', 'VII A'], ['2403', '0123456791', 'P', 'VII B']]);
  assert.strictEqual(SI.titleCase(r.rows[1].name), 'Muhammad Rizky Al-Farizi');
  const w = SI.parseWorkbook([{ name: 'Sheet1', rows }]); assert.strictEqual(w.suggest, 'column'); assert.deepStrictEqual(w.classes, ['VII A', 'VII B']);
});
t('tanpa header: kolom ditebak dari isi', () => {
  const r = SI.parseSheet([['1', 'Adinda Putri', '2401'], ['2', 'Bagas Pratama', '2402'], ['3', 'Citra Ayu', '2403']]);
  assert.deepStrictEqual(r.rows.map(x => x.nis + ':' + x.name), ['2401:Adinda Putri', '2402:Bagas Pratama', '2403:Citra Ayu']);
});
t('header dua baris, kolom acak, NIS bentuk angka ilmiah', () => {
  const r = SI.parseSheet([['DATA SISWA KELAS XI'], ['No', 'Identitas', '', 'Keterangan'], ['', 'Nama Lengkap Siswa', 'NIS', ''], ['1', 'Dewi Sartika', '1.23456789E+9', ''], ['2', 'Eko', "'000123", '']]);
  assert.deepStrictEqual(r.rows.map(x => x.name + '/' + x.nis), ['Dewi Sartika/1234567890', 'Eko/000123']);
  assert.strictEqual(SI.faseOf('XI IPA 1'), 'F'); assert.strictEqual(SI.faseOf('Kelas 7B'), 'D'); assert.strictEqual(SI.faseOf('X'), 'E'); assert.strictEqual(SI.faseOf('IV'), 'B');
});
t('banyak sheet = banyak kelas; kolom nama ayah/ibu tidak tertukar', () => {
  const w = SI.parseWorkbook([{ name: 'VII A', rows: [['Nama Siswa', 'Nama Ayah', 'NISN'], ['Ani', 'Pak Ahmad', '0011223344']] }, { name: 'VII B', rows: [['Nama Siswa', 'Nama Ibu'], ['Budi', 'Bu Siti']] }, { name: 'Petunjuk', rows: [['Isi data di sheet kelas']] }]);
  assert.strictEqual(w.total, 2); assert.strictEqual(w.suggest, 'sheets'); assert.strictEqual(w.sheets[0].rows[0].nisn, '0011223344'); assert.strictEqual(w.sheets[1].rows[0].name, 'Budi');
});

/* ---------- Kunci jawaban di bagian bawah soal: berbagai format ---------- */
const SOAL6 = 'A. PILIHAN GANDA\n1. Ibu kota Indonesia adalah ...\nA. Bandung B. Jakarta C. Surabaya D. Medan\n2. 5 + 3 = ...\nA. 7 B. 8 C. 9 D. 10\n3. Bilangan prima adalah ...\nA. 2 B. 4 C. 5 D. 9\nB. BENAR ATAU SALAH\n4. Matahari terbit dari timur. (B/S)\n5. Es itu panas. (B/S)\nC. MENJODOHKAN\nPasangkanlah!\n6. Ibu kota Jawa Barat     A. Semarang\n7. Ibu kota Jawa Tengah    B. Bandung\nD. ISIAN\nIsilah titik-titik berikut!\n8. Planet terdekat matahari adalah ....\nE. URAIAN\n9. Jelaskan proses hujan!\n';
const cekKunci = (nama, kunci) => t('kunci di bawah soal: ' + nama, () => {
  const r = P.parse(SOAL6 + kunci), q = n => r.questions.find(x => x.num === n);
  assert.strictEqual(q(1).answer, 'B'); assert.strictEqual(q(2).answer, 'B');
  assert.strictEqual(q(3).type, 'pgk'); assert.strictEqual(q(3).answer, 'A,C');
  assert.strictEqual(q(4).answer, 'B'); assert.strictEqual(q(5).answer, 'S');
  assert.deepStrictEqual(q(6).pairs.map(p => p.r), ['Bandung', 'Semarang']);
  assert.strictEqual(q(8).answer, 'Merkurius'); assert.ok(/menguap/.test(q(9).answer));
});
cekKunci('per nomor sebaris', 'KUNCI JAWABAN\n1. B 2. B\n3. A, C\n4. Benar 5. Salah\n6. B 7. A\n8. Merkurius\n9. Air menguap lalu mengembun.');
cekKunci('tabel mendatar No/Kunci', 'KUNCI JAWABAN\nNo 1 2 3 4 5 6 7\nKunci B B A,C B S B A\n8. Merkurius\n9. Air menguap lalu mengembun.');
cekKunci('tabel tegak terpisah per baris', 'Kunci Jawaban\n1\nB\n2\nB\n3\nA dan C\n4\nB\n5\nS\n6\nB\n7\nA\n8\nMerkurius\n9\nAir menguap lalu mengembun.');
cekKunci('tabel No|Kunci dua kolom + judul pedoman', 'PEDOMAN PENSKORAN DAN KUNCI JAWABAN\nNo Kunci No Kunci\n1 B 5 S\n2 B 6 B\n3 AC 7 A\n4 B 8 Merkurius\n9. Air menguap lalu mengembun.');
t('kunci uraian berisi angka tidak terpecah', () => {
  const r = P.parse('1. Berapa provinsi di Jawa?\n2. Hitunglah 12 + 13!\nKUNCI JAWABAN\n1. Ada 6 provinsi di Pulau Jawa.\n2. 12 + 13 = 25');
  assert.strictEqual(r.questions[0].answer, 'Ada 6 provinsi di Pulau Jawa.'); assert.strictEqual(r.questions[1].answer, '12 + 13 = 25');
});

t('kunci uraian: baris lanjutan yang diawali kata "benar" tidak dianggap judul bagian B/S', () => {
  const r = P.parse(`I. PILIHAN GANDA
1. Ibu kota Sulawesi Barat adalah ....
A. Mamuju
B. Makassar
II. URAIAN
2. Jelaskan letak geografis Indonesia!
KUNCI JAWABAN
I. PILIHAN GANDA
1. A
II. URAIAN
2. Indonesia terletak di antara dua benua dan dua samudra. (Dampak lain yang
benar juga diterima, misalnya kekayaan hasil laut.)`);
  assert.strictEqual(r.questions[0].answer, 'A');
  assert.ok(/benar juga diterima, misalnya kekayaan hasil laut/.test(r.questions[1].answer), r.questions[1].answer);
});

console.log('\nAnalisis butir soal');
const IA = require('../public/js/analisis.js') || globalThis.ItemAnalysis;
const IAx = globalThis.ItemAnalysis;
const mkR = (M, qs) => ({ questions: qs, rows: M.map((row, i) => ({ id: 's' + i, name: 'M' + i, finished: true, score: row.reduce((a, b) => a + b, 0) / row.length * 100,
  ans: Object.fromEntries(qs.map((q, j) => [q.id, row[j] ? q.answer : (q.wrong || 'C')])), det: Object.fromEntries(qs.map((q, j) => [q.id, { got: row[j], pts: 1, status: row[j] ? 'benar' : 'salah' }])) })) });
t('daya beda: butir yang hanya dijawab benar kelompok atas bernilai D tinggi', () => {
  const qs = [{ id: 'a', type: 'pg', answer: 'A', options: [{ label: 'A' }, { label: 'B' }, { label: 'C' }] }, { id: 'b', type: 'pg', answer: 'A', options: [{ label: 'A' }, { label: 'B' }, { label: 'C' }] }];
  const M = [[1, 1], [1, 1], [1, 0], [1, 0], [0, 0], [0, 0]];
  const r = IAx.compute(mkR(M, qs), qs);
  assert.ok(Math.abs(r.items[0].D - 2 / 3) < 1e-9, 'D butir a = ' + r.items[0].D); // atas 3/3, bawah 1/3
  assert.strictEqual(r.items[0].dec, 'Diterima (perbaiki pengecoh)'); // pengecoh B tidak pernah dipilih
});
t('daya beda negatif → periksa kunci', () => {
  const qs = [{ id: 'a', type: 'bs', answer: 'B' }, { id: 'b', type: 'bs', answer: 'B' }, { id: 'c', type: 'bs', answer: 'B' }];
  const M = [[1, 1, 0], [1, 1, 0], [0, 0, 1], [0, 0, 1]];
  const r = IAx.compute(mkR(M, qs), qs);
  assert.ok(r.items[2].D < 0); assert.strictEqual(r.items[2].dec, 'Periksa kunci / buang');
});
t('reliabilitas α = KR-20 untuk data contoh buku teks', () => {
  const qs = ['a', 'b', 'c', 'd'].map(id => ({ id, type: 'bs', answer: 'B' }));
  const M = [[1, 1, 1, 1], [1, 1, 1, 0], [1, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, 0]];
  const r = IAx.compute(mkR(M, qs), qs);
  assert.ok(Math.abs(r.alpha - 0.8) < 1e-9, 'alpha = ' + r.alpha);
});

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
