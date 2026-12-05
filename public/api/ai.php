<?php
/* AI Asisten Guru (v5.36): buat soal, modul ajar, saran koreksi uraian, deskripsi rapor.
 * - Kunci API Claude disimpan pemilik platform di server (tabel platform, k='ai'); TIDAK pernah dikirim ke browser.
 * - Data pribadi murid tidak dikirim: koreksi hanya teks soal/pedoman/jawaban, rapor memakai label anonim.
 * - Kuota per sekolah per bulan diatur pemilik (0 = tanpa batas). */

define('AI_MODEL', 'claude-opus-5-5');

function ai_ready() { if (!has_table(db(), 'ai_docs')) migrate(); }
function ai_config() {
  $d = array('enabled' => false, 'apiKey' => '', 'quota' => 100);
  $r = one('SELECT v FROM platform WHERE k = ?', array('ai'));
  if ($r) { $v = json_decode($r['v'], true); if (is_array($v)) $d = array_merge($d, $v); }
  return $d;
}
function ai_on() { $c = ai_config(); return !empty($c['enabled']) && $c['apiKey'] !== ''; }
function ai_month_start() { return (int)(strtotime(date('Y-m-01 00:00:00')) * 1000); }
function ai_used($tid) { $r = one('SELECT COUNT(*) n FROM ai_usage WHERE tenant_id = ? AND ok = 1 AND at_ms >= ?', array($tid, ai_month_start())); return $r ? (int)$r['n'] : 0; }
function ai_status($tid) {
  $c = ai_config(); $q = (int)$c['quota'];
  return array('on' => ai_on(), 'quota' => $q, 'used' => ai_used($tid));
}
function ai_public_owner() {
  $c = ai_config();
  return array('enabled' => !empty($c['enabled']), 'hasKey' => $c['apiKey'] !== '', 'keyHint' => $c['apiKey'] !== '' ? '…' . substr($c['apiKey'], -4) : '', 'quota' => (int)$c['quota'], 'model' => AI_MODEL);
}

/* ---------- skema JSON (structured outputs) ---------- */
function js_s() { return array('type' => 'string'); }
function js_i() { return array('type' => 'integer'); }
function js_e($vals) { return array('type' => 'string', 'enum' => $vals); }
function js_a($items) { return array('type' => 'array', 'items' => $items); }
function js_o($props) { return array('type' => 'object', 'properties' => $props, 'required' => array_keys($props), 'additionalProperties' => false); }

/** Panggil Claude Messages API. Mengembalikan array hasil JSON sesuai skema. */
function ai_call($kind, $u, $system, $prompt, $schema, $effort, $maxTok) {
  $c = ai_config();
  if (!ai_on()) bad(503, 'Fitur AI belum diaktifkan oleh pemilik aplikasi.');
  $tid = tenant_of($u);
  $q = (int)$c['quota'];
  if ($q > 0 && ai_used($tid) >= $q) bad(429, 'Kuota AI sekolah Anda bulan ini sudah habis (' . $q . ' permintaan). Kuota terisi lagi awal bulan depan.');
  $recent = one('SELECT COUNT(*) n FROM ai_usage WHERE user_id = ? AND at_ms > ?', array((int)$u['id'], now_ms() - 60000));
  if ($recent && (int)$recent['n'] >= 6) bad(429, 'Terlalu banyak permintaan AI dalam 1 menit. Tunggu sebentar lalu coba lagi.');
  @set_time_limit(300); @ignore_user_abort(true);
  $payload = array(
    'model' => AI_MODEL,
    'max_tokens' => $maxTok,
    'system' => $system,
    'messages' => array(array('role' => 'user', 'content' => $prompt)),
    'output_config' => array('effort' => $effort, 'format' => array('type' => 'json_schema', 'schema' => $schema))
  );
  $base = defined('AI_TEST_BASE') ? AI_TEST_BASE : 'https://api.anthropic.com'; // AI_TEST_BASE hanya untuk uji lokal
  $h = array('Content-Type: application/json', 'x-api-key: ' . $c['apiKey'], 'anthropic-version: 2026-10-21');
  $code = 0; $res = false;
  if (function_exists('curl_init')) {
    $ch = curl_init($base . '/v1/messages');
    curl_setopt_array($ch, array(CURLOPT_RETURNTRANSFER => true, CURLOPT_POST => true, CURLOPT_HTTPHEADER => $h, CURLOPT_POSTFIELDS => json_encode($payload), CURLOPT_TIMEOUT => 280, CURLOPT_CONNECTTIMEOUT => 15));
    $res = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  } else {
    $ctx = stream_context_create(array('http' => array('method' => 'POST', 'header' => implode("\r\n", $h), 'content' => json_encode($payload), 'timeout' => 280, 'ignore_errors' => true)));
    $res = @file_get_contents($base . '/v1/messages', false, $ctx);
    if (isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) $code = (int)$m[1];
  }
  $log = function ($ok, $in, $outT) use ($tid, $u, $kind) { q('INSERT INTO ai_usage (tenant_id, user_id, kind, in_tok, out_tok, ok, at_ms) VALUES (?,?,?,?,?,?,?)', array($tid, (int)$u['id'], $kind, (int)$in, (int)$outT, $ok ? 1 : 0, now_ms())); };
  if ($res === false) { $log(false, 0, 0); bad(502, 'Tidak bisa menghubungi layanan AI. Periksa koneksi server lalu coba lagi.'); }
  $j = json_decode($res, true); if (!is_array($j)) $j = array();
  if ($code < 200 || $code >= 300) {
    $log(false, 0, 0);
    $et = isset($j['error']['type']) ? $j['error']['type'] : '';
    if (function_exists('log_error')) log_error('ai ' . $kind . ' ' . $code . ' ' . $et . ' ' . (isset($j['error']['message']) ? $j['error']['message'] : ''));
    if ($code === 401 || $et === 'authentication_error') bad(502, 'Kunci API AI tidak valid. Hubungi pemilik aplikasi.');
    if ($code === 403 || $et === 'permission_error' || $et === 'billing_error') bad(502, 'Akun AI pemilik aplikasi tidak bisa dipakai saat ini (izin/saldo). Hubungi pemilik aplikasi.');
    if ($code === 429 || $et === 'rate_limit_error') bad(429, 'Layanan AI sedang ramai. Coba lagi 1 menit lagi.');
    if ($code === 529 || $code >= 500 || $et === 'overloaded_error') bad(503, 'Layanan AI sedang sibuk. Coba lagi beberapa saat lagi.');
    bad(502, 'Permintaan AI gagal (' . $code . '). Coba ubah isian lalu ulangi.');
  }
  $usage = isset($j['usage']) ? $j['usage'] : array();
  $in = isset($usage['input_tokens']) ? $usage['input_tokens'] : 0; $outT = isset($usage['output_tokens']) ? $usage['output_tokens'] : 0;
  $stop = isset($j['stop_reason']) ? $j['stop_reason'] : '';
  if ($stop === 'refusal') { $log(false, $in, $outT); bad(422, 'AI menolak permintaan ini. Ubah topik atau catatan lalu coba lagi.'); }
  if ($stop === 'max_tokens') { $log(false, $in, $outT); bad(422, 'Hasil AI terlalu panjang dan terpotong. Kurangi jumlah soal/pertemuan lalu coba lagi.'); }
  $text = '';
  foreach ((isset($j['content']) ? $j['content'] : array()) as $b) if (isset($b['type']) && $b['type'] === 'text') $text .= $b['text'];
  $data = json_decode($text, true);
  if (!is_array($data)) { $log(false, $in, $outT); bad(502, 'Hasil AI tidak terbaca. Silakan coba lagi.'); }
  $log(true, $in, $outT);
  return $data;
}

function ai_txt($b, $k, $max) { return str_cut(trim(preg_replace('/\s+/u', ' ', (string)prop($b, $k, ''))), $max); }

/* ---------- prompt ---------- */
function ai_sys_base() {
  return "Anda adalah asisten guru berpengalaman di Indonesia yang menguasai Kurikulum Merdeka dan pendekatan Pembelajaran Mendalam (berkesadaran, bermakna, menggembirakan; pengalaman belajar memahami-mengaplikasi-merefleksi; 8 dimensi profil lulusan). "
    . "Tulis dalam Bahasa Indonesia baku yang jelas, ramah, dan mudah dipahami guru maupun murid. Kalimat singkat dan langsung. Isi harus akurat secara keilmuan dan sesuai jenjang/fase murid. "
    . "Jangan memakai format markdown (tanpa **, #, atau bullet); tulis teks polos.";
}

function ai_route($route, $seg, $method, $body) {
  if (strpos($route, 'ai/') !== 0 && $route !== 'owner/ai') return;
  ai_ready();
  $u = auth();

  if ($route === 'owner/ai') {
    if (!$u['is_super']) bad(403, 'Khusus pemilik platform.');
    if ($method === 'GET') {
      $ms = ai_month_start();
      $top = rows('SELECT a.tenant_id, t.name, COUNT(*) n, SUM(a.in_tok) i, SUM(a.out_tok) o FROM ai_usage a LEFT JOIN tenants t ON t.id = a.tenant_id WHERE a.ok = 1 AND a.at_ms >= ? GROUP BY a.tenant_id, t.name ORDER BY n DESC LIMIT 10', array($ms));
      $kinds = rows('SELECT kind, COUNT(*) n FROM ai_usage WHERE ok = 1 AND at_ms >= ? GROUP BY kind', array($ms));
      $tot = one('SELECT COUNT(*) n, COALESCE(SUM(in_tok),0) i, COALESCE(SUM(out_tok),0) o FROM ai_usage WHERE ok = 1 AND at_ms >= ?', array($ms));
      out(array('ai' => ai_public_owner(), 'usage' => array('total' => (int)$tot['n'], 'inTok' => (int)$tot['i'], 'outTok' => (int)$tot['o'], 'kinds' => $kinds, 'top' => $top)));
    }
    if ($method === 'PUT') {
      $cur = ai_config();
      $key = trim((string)prop($body, 'apiKey', ''));
      $new = array('enabled' => (bool)prop($body, 'enabled', $cur['enabled']), 'quota' => max(0, min(100000, (int)prop($body, 'quota', $cur['quota']))), 'apiKey' => $key !== '' ? str_cut($key, 300) : $cur['apiKey']);
      if (prop($body, 'clearKey')) $new['apiKey'] = '';
      if ($new['enabled'] && $new['apiKey'] === '') bad(400, 'Isi kunci API Claude terlebih dahulu.');
      q('REPLACE INTO platform (k, v) VALUES (?,?)', array('ai', jenc($new)));
      out(array('ok' => true, 'ai' => ai_public_owner()));
    }
    bad(405, 'Metode tidak didukung.');
  }

  $tid = tenant_of($u);
  if ($route === 'ai/status') out(ai_status($tid));
  require_active($u);

  /* ---------- 1. Buat soal ---------- */
  if ($route === 'ai/soal' && $method === 'POST') {
    $mapel = ai_txt($body, 'mapel', 80); $topik = ai_txt($body, 'topik', 300);
    if ($mapel === '' || $topik === '') bad(400, 'Isi mata pelajaran dan topik/materi.');
    $kelas = ai_txt($body, 'kelas', 40); $tp = ai_txt($body, 'tp', 400); $note = ai_txt($body, 'catatan', 500);
    $lv = (string)prop($body, 'level', 'campur'); if (!in_array($lv, array('mudah', 'sedang', 'hots', 'campur'), true)) $lv = 'campur';
    $n = (array)prop($body, 'jumlah', array()); $want = array(); $total = 0;
    $lab = array('pg' => 'pilihan ganda (4 opsi A–D, satu jawaban benar)', 'pgk' => 'pilihan ganda kompleks (4–5 opsi, 2–3 jawaban benar)', 'bs' => 'benar/salah', 'isian' => 'isian singkat (jawaban 1–3 kata atau angka)', 'uraian' => 'uraian');
    foreach ($lab as $t => $l) { $k = max(0, min(30, (int)prop((object)$n, $t, 0))); if ($k) { $want[] = $k . ' soal ' . $l; $total += $k; } }
    if (!$total) bad(400, 'Tentukan jumlah soal minimal 1.');
    if ($total > 40) bad(400, 'Maksimal 40 soal sekali buat.');
    $lvTxt = array('mudah' => 'mudah (mengingat & memahami)', 'sedang' => 'sedang (menerapkan)', 'hots' => 'HOTS (menganalisis, mengevaluasi, mencipta) dengan stimulus/konteks nyata', 'campur' => 'campuran: sekitar 30% mudah, 40% sedang, 30% HOTS');
    $sys = ai_sys_base() . " Tugas Anda: menyusun butir soal asesmen berkualitas. Aturan: setiap soal hanya punya satu tafsiran; opsi pengecoh masuk akal dan sejenis panjangnya; hindari 'semua benar/salah'; jangan beri petunjuk jawaban di batang soal; soal HOTS memakai stimulus singkat (kasus, data, tabel kecil berformat | a | b |, atau cerita). "
      . "Format jawaban: pg -> satu huruf (mis. B); pgk -> huruf dipisah koma (mis. A,C); bs -> B untuk Benar atau S untuk Salah; isian -> jawaban benar, boleh beberapa variasi dipisah ' / '; uraian -> pedoman penskoran singkat berisi poin-poin jawaban yang diharapkan. "
      . "Field options hanya diisi untuk pg dan pgk (teks opsi tanpa huruf A./B.), selain itu array kosong. Field pembahasan berisi penjelasan singkat 1–2 kalimat mengapa jawaban itu benar.";
    $prompt = "Buat soal dengan rincian:\n- Mata pelajaran: $mapel\n" . ($kelas !== '' ? "- Kelas/fase: $kelas\n" : '') . "- Topik/materi: $topik\n" . ($tp !== '' ? "- Tujuan pembelajaran: $tp\n" : '')
      . "- Jumlah dan jenis: " . implode('; ', $want) . " (urutkan sesuai jenis tersebut)\n- Tingkat kesulitan: " . $lvTxt[$lv] . "\n" . ($note !== '' ? "- Catatan guru: $note\n" : '');
    $schema = js_o(array('questions' => js_a(js_o(array('type' => js_e(array('pg', 'pgk', 'bs', 'isian', 'uraian')), 'text' => js_s(), 'options' => js_a(js_s()), 'answer' => js_s(), 'pembahasan' => js_s(), 'level' => js_e(array('mudah', 'sedang', 'HOTS')))))));
    $r = ai_call('soal', $u, $sys, $prompt, $schema, 'medium', 16000);
    $qs = array(); $L = 'ABCDEFGH';
    foreach ((array)(isset($r['questions']) ? $r['questions'] : array()) as $x) {
      $t = isset($x['type']) ? $x['type'] : ''; if (!isset($lab[$t])) continue;
      $o = array('type' => $t, 'text' => str_cut(trim((string)$x['text']), 4000), 'expl' => str_cut(trim((string)$x['pembahasan']), 1000), 'level' => (string)$x['level']);
      $ans = trim((string)$x['answer']);
      if ($t === 'pg' || $t === 'pgk') {
        $opts = array_values(array_filter(array_map('trim', (array)$x['options']), 'strlen'));
        $opts = array_slice($opts, 0, 8); if (count($opts) < 2) continue;
        $o['options'] = array(); foreach ($opts as $i => $ot) $o['options'][] = array('label' => $L[$i], 'text' => str_cut(preg_replace('/^[A-H][.)]\s+/', '', $ot), 1000));
        preg_match_all('/\b([A-H])\b/', strtoupper($ans), $mm); $ls = array_values(array_unique(array_filter($mm[1], function ($c) use ($opts) { return strpos('ABCDEFGH', $c) < count($opts); })));
        if (!$ls) foreach ($opts as $i => $ot) if (strcasecmp(trim($ot), $ans) === 0) $ls[] = $L[$i]; // kunci ditulis sebagai teks opsi
        if (!$ls) continue; sort($ls);
        $o['answer'] = $t === 'pg' ? $ls[0] : implode(',', $ls);
      } elseif ($t === 'bs') {
        $a = strtoupper(substr($ans, 0, 1)); $o['answer'] = ($a === 'S' || $a === 'F') ? 'S' : 'B';
      } else $o['answer'] = str_cut($ans, 2000);
      $qs[] = $o;
    }
    if (!$qs) bad(502, 'AI belum menghasilkan soal yang valid. Coba lagi.');
    out(array('questions' => $qs, 'status' => ai_status($tid)));
  }

  /* ---------- 2. Modul ajar ---------- */
  if ($route === 'ai/modul' && $method === 'POST') {
    $mapel = ai_txt($body, 'mapel', 80); $topik = ai_txt($body, 'topik', 300);
    if ($mapel === '' || $topik === '') bad(400, 'Isi mata pelajaran dan topik.');
    $fase = ai_txt($body, 'fase', 10); $kelas = ai_txt($body, 'kelas', 40); $sem = ai_txt($body, 'semester', 20);
    $jp = max(1, min(40, (int)prop($body, 'jp', 2))); $menit = max(20, min(60, (int)prop($body, 'menitJp', 35))); $pert = max(1, min(6, (int)prop($body, 'pertemuan', 1)));
    $model = ai_txt($body, 'model', 80); $cp = ai_txt($body, 'cp', 1200); $tp = ai_txt($body, 'tp', 800); $note = ai_txt($body, 'catatan', 600);
    $per = (int)floor($jp * $menit / $pert);
    $sys = ai_sys_base() . " Tugas Anda: menyusun Modul Ajar (RPP) Kurikulum Merdeka dengan pendekatan Pembelajaran Mendalam yang siap dipakai di kelas. Prinsip penulisan: "
      . "(1) setiap langkah kegiatan konkret dan bisa langsung dilakukan, ditulis sebagai 'Guru ...' lalu 'Murid ...'; (2) total menit kegiatan setiap pertemuan sama persis dengan durasi pertemuan; "
      . "(3) Pendahuluan sekitar 10–15%, Inti 70–75%, Penutup 10–15% durasi; (4) tujuan pembelajaran memakai kata kerja operasional yang terukur; (5) LKPD berisi aktivitas murid yang menarik dan jelas petunjuknya; "
      . "(6) rubrik 3–4 aspek dengan deskriptor yang dapat diamati; (7) bahan bacaan 3–5 paragraf ringkas sesuai jenjang; (8) daftar pustaka berupa buku/sumber resmi yang umum (mis. Buku Siswa Kemendikbudristek) tanpa mengarang URL; "
      . "(9) pilih 2–4 dimensi profil lulusan yang paling relevan dan jelaskan wujud nyatanya dalam kegiatan.";
    $prompt = "Susun modul ajar dengan data berikut:\n- Mata pelajaran: $mapel\n" . ($fase !== '' ? "- Fase: $fase\n" : '') . ($kelas !== '' ? "- Kelas: $kelas\n" : '') . ($sem !== '' ? "- Semester: $sem\n" : '')
      . "- Topik/materi: $topik\n- Alokasi waktu: $jp JP x $menit menit, dibagi $pert pertemuan (masing-masing sekitar $per menit)\n"
      . ($model !== '' ? "- Model pembelajaran yang diinginkan: $model\n" : "- Model pembelajaran: pilihkan yang paling cocok (mis. Problem Based Learning, Project Based Learning, Discovery Learning, Inquiry)\n")
      . ($cp !== '' ? "- Capaian Pembelajaran (dari guru): $cp\n" : '') . ($tp !== '' ? "- Tujuan pembelajaran (dari guru): $tp\n" : '') . ($note !== '' ? "- Catatan/kondisi kelas: $note\n" : '')
      . "Buat tepat $pert pertemuan.";
    $step = js_o(array('tahap' => js_e(array('Pendahuluan', 'Inti', 'Penutup')), 'pengalaman' => js_e(array('Memahami', 'Mengaplikasi', 'Merefleksi')), 'prinsip' => js_e(array('Berkesadaran', 'Bermakna', 'Menggembirakan')), 'langkah' => js_s(), 'menit' => js_i()));
    $as = js_o(array('teknik' => js_s(), 'deskripsi' => js_s()));
    $schema = js_o(array(
      'judul' => js_s(), 'ringkasan' => js_s(),
      'identifikasi' => js_o(array('pesertaDidik' => js_s(), 'karakteristikMateri' => js_s(), 'dimensiProfil' => js_a(js_o(array('dimensi' => js_e(array('Keimanan dan Ketakwaan', 'Kewargaan', 'Penalaran Kritis', 'Kreativitas', 'Kolaborasi', 'Kemandirian', 'Kesehatan', 'Komunikasi')), 'wujud' => js_s()))))),
      'capaianPembelajaran' => js_s(), 'tujuanPembelajaran' => js_a(js_s()), 'pemahamanBermakna' => js_a(js_s()), 'pertanyaanPemantik' => js_a(js_s()),
      'desain' => js_o(array('modelPembelajaran' => js_s(), 'metode' => js_a(js_s()), 'lintasDisiplin' => js_s(), 'kemitraan' => js_s(), 'lingkunganBelajar' => js_s(), 'pemanfaatanDigital' => js_s())),
      'sarana' => js_a(js_s()),
      'pertemuan' => js_a(js_o(array('ke' => js_i(), 'judul' => js_s(), 'durasiMenit' => js_i(), 'kegiatan' => js_a($step)))),
      'asesmen' => js_o(array('awal' => $as, 'proses' => $as, 'akhir' => $as)),
      'rubrik' => js_a(js_o(array('aspek' => js_s(), 'sangatBaik' => js_s(), 'baik' => js_s(), 'cukup' => js_s(), 'perluBimbingan' => js_s()))),
      'diferensiasi' => js_o(array('pengayaan' => js_s(), 'remedial' => js_s())),
      'refleksiGuru' => js_a(js_s()), 'refleksiMurid' => js_a(js_s()),
      'lkpd' => js_o(array('judul' => js_s(), 'tujuan' => js_s(), 'petunjuk' => js_a(js_s()), 'tugas' => js_a(js_s()))),
      'bahanBacaan' => js_a(js_s()),
      'glosarium' => js_a(js_o(array('istilah' => js_s(), 'arti' => js_s()))),
      'daftarPustaka' => js_a(js_s())
    ));
    $ai = ai_call('modul', $u, $sys, $prompt, $schema, 'medium', 16000);
    $input = array('mapel' => $mapel, 'fase' => $fase, 'kelas' => $kelas, 'semester' => $sem, 'topik' => $topik, 'jp' => $jp, 'menitJp' => $menit, 'pertemuan' => $pert);
    $id = 'md' . bin2hex(random_bytes(8)); $now = now_ms();
    $doc = array('input' => $input, 'm' => $ai);
    $title = str_cut(isset($ai['judul']) && $ai['judul'] !== '' ? (string)$ai['judul'] : $topik, 190);
    q('INSERT INTO ai_docs (id, tenant_id, user_id, kind, title, data, created_ms, updated_ms) VALUES (?,?,?,?,?,?,?,?)', array($id, $tid, (int)$u['id'], 'modul', $title, jenc($doc), $now, $now));
    out(array('id' => $id, 'title' => $title, 'doc' => $doc, 'status' => ai_status($tid)));
  }
  if ($route === 'ai/modul' && $method === 'GET') {
    $list = array(); foreach (rows("SELECT id, title, data, created_ms, updated_ms FROM ai_docs WHERE tenant_id = ? AND user_id = ? AND kind = 'modul' ORDER BY updated_ms DESC LIMIT 100", array($tid, (int)$u['id'])) as $r) {
      $d = json_decode($r['data'], true); $in = isset($d['input']) ? $d['input'] : array();
      $list[] = array('id' => $r['id'], 'title' => $r['title'], 'mapel' => isset($in['mapel']) ? $in['mapel'] : '', 'kelas' => isset($in['kelas']) ? $in['kelas'] : '', 'created' => (int)$r['created_ms'], 'updated' => (int)$r['updated_ms']);
    }
    out(array('items' => $list));
  }
  if ($seg[0] === 'ai' && isset($seg[1]) && $seg[1] === 'modul' && isset($seg[2])) {
    $id = (string)clean_id($seg[2]);
    $row = one("SELECT * FROM ai_docs WHERE id = ? AND tenant_id = ? AND user_id = ? AND kind = 'modul'", array($id, $tid, (int)$u['id']));
    if (!$row) bad(404, 'Modul ajar tidak ditemukan.');
    if ($method === 'GET') out(array('id' => $row['id'], 'title' => $row['title'], 'doc' => json_decode($row['data'], true)));
    if ($method === 'PUT') {
      $doc = prop($body, 'doc'); if (!is_object($doc) && !is_array($doc)) bad(400, 'Data modul tidak valid.');
      $raw = jenc($doc); if (strlen($raw) > 900000) bad(413, 'Modul terlalu besar.');
      $d = json_decode($raw, true); $title = str_cut(isset($d['m']['judul']) ? (string)$d['m']['judul'] : $row['title'], 190);
      q('UPDATE ai_docs SET data = ?, title = ?, updated_ms = ? WHERE id = ?', array($raw, $title, now_ms(), $id));
      out(array('ok' => true));
    }
    if ($method === 'DELETE') { q('DELETE FROM ai_docs WHERE id = ?', array($id)); out(array('ok' => true)); }
  }

  /* ---------- 3. Saran koreksi uraian ---------- */
  if ($route === 'ai/koreksi' && $method === 'POST') {
    $items = array_slice((array)prop($body, 'items', array()), 0, 20);
    $lines = array(); $max = array();
    foreach ($items as $i => $it) {
      $it = (object)$it; $mx = max(0.5, min(100, (float)prop($it, 'max', 4))); $max[$i] = $mx;
      $lines[] = "BUTIR " . ($i + 1) . " (skor maksimal $mx)\nSoal: " . str_cut((string)prop($it, 'soal', ''), 3000) . "\nPedoman/kunci guru: " . (trim((string)prop($it, 'pedoman', '')) !== '' ? str_cut((string)prop($it, 'pedoman', ''), 3000) : '(tidak ada — nilai berdasarkan ketepatan keilmuan)') . "\nJawaban murid: " . (trim((string)prop($it, 'jawaban', '')) !== '' ? str_cut((string)prop($it, 'jawaban', ''), 4000) : '(kosong)');
    }
    if (!$lines) bad(400, 'Tidak ada jawaban uraian untuk dinilai.');
    $mapel = ai_txt($body, 'mapel', 80);
    $sys = ai_sys_base() . " Tugas Anda: membantu guru menilai jawaban uraian secara adil dan konsisten. Nilai isi/pemahaman, bukan ejaan. Beri skor kelipatan 0,5 antara 0 dan skor maksimal. Jawaban kosong atau tidak relevan bernilai 0. "
      . "Alasan: 1–2 kalimat untuk guru, sebutkan poin yang sudah dan belum ada. Umpan balik: 1–2 kalimat hangat untuk murid (sapa dengan 'kamu'), berisi apresiasi dan saran perbaikan. Skor ini hanya saran; keputusan akhir di tangan guru.";
    $prompt = ($mapel !== '' ? "Mata pelajaran: $mapel\n\n" : '') . implode("\n\n", $lines) . "\n\nNilai setiap butir sesuai urutan (" . count($lines) . " butir).";
    $schema = js_o(array('hasil' => js_a(js_o(array('butir' => js_i(), 'skor' => array('type' => 'number'), 'alasan' => js_s(), 'umpanBalik' => js_s())))));
    $r = ai_call('koreksi', $u, $sys, $prompt, $schema, 'low', 8000);
    $outp = array();
    foreach ((array)(isset($r['hasil']) ? $r['hasil'] : array()) as $h) {
      $i = (int)$h['butir'] - 1; if (!isset($max[$i])) continue;
      $sc = round(max(0, min($max[$i], (float)$h['skor'])) * 2) / 2;
      $outp[$i] = array('skor' => $sc, 'alasan' => str_cut((string)$h['alasan'], 600), 'umpanBalik' => str_cut((string)$h['umpanBalik'], 600));
    }
    $res = array(); foreach ($max as $i => $m) $res[] = isset($outp[$i]) ? $outp[$i] : null;
    out(array('hasil' => $res, 'status' => ai_status($tid)));
  }

  /* ---------- 4. Deskripsi capaian rapor ---------- */
  if ($route === 'ai/rapor' && $method === 'POST') {
    $mapel = ai_txt($body, 'mapel', 80); $kktp = max(0, min(100, (float)prop($body, 'kktp', 75)));
    $gaya = (string)prop($body, 'gaya', 'singkat') === 'lengkap' ? 'lengkap' : 'singkat';
    $st = array_slice((array)prop($body, 'murid', array()), 0, 45); $lines = array(); $keys = array();
    foreach ($st as $s) {
      $s = (object)$s; $k = preg_replace('/[^A-Za-z0-9]/', '', (string)prop($s, 'k', '')); if ($k === '' || isset($keys[$k])) continue; $keys[$k] = 1;
      $tps = array(); foreach (array_slice((array)prop($s, 'tp', array()), 0, 12) as $t) { $t = (object)$t; $tps[] = str_cut((string)prop($t, 'd', ''), 200) . ' = ' . (is_numeric(prop($t, 'v')) ? round((float)prop($t, 'v')) : '-'); }
      $lines[] = "$k | nilai akhir " . (is_numeric(prop($s, 'na')) ? round((float)prop($s, 'na')) : '-') . ($tps ? ' | per TP: ' . implode('; ', $tps) : '');
    }
    if (!$lines) bad(400, 'Tidak ada data nilai murid.');
    $sys = ai_sys_base() . " Tugas Anda: menulis deskripsi capaian kompetensi rapor Kurikulum Merdeka per murid. Aturan: mulai dengan '{nama}' (placeholder nama, tulis persis begitu); sebutkan capaian yang paling menonjol dan yang perlu bimbingan berdasarkan nilai per TP (KKTP = $kktp); "
      . "gunakan bahasa positif, memotivasi, tidak menghakimi, tanpa menyebut angka nilai; " . ($gaya === 'singkat' ? 'panjang 1–2 kalimat (maks 40 kata)' : 'panjang 2–3 kalimat (maks 70 kata) dengan saran tindak lanjut') . "; variasikan kalimat antar murid agar tidak seragam.";
    $prompt = "Mata pelajaran: " . ($mapel !== '' ? $mapel : '-') . "\nData murid (kode anonim | nilai):\n" . implode("\n", $lines) . "\n\nTulis deskripsi untuk setiap kode.";
    $schema = js_o(array('deskripsi' => js_a(js_o(array('kode' => js_s(), 'teks' => js_s())))));
    $r = ai_call('rapor', $u, $sys, $prompt, $schema, 'low', 12000);
    $res = array();
    foreach ((array)(isset($r['deskripsi']) ? $r['deskripsi'] : array()) as $d) { $k = preg_replace('/[^A-Za-z0-9]/', '', (string)$d['kode']); if (isset($keys[$k])) $res[$k] = str_cut(trim((string)$d['teks']), 700); }
    out(array('deskripsi' => $res, 'status' => ai_status($tid)));
  }

  bad(404, 'Tidak ditemukan.');
}
