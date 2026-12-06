<?php
/*
 * Kelas Online (LMS): materi & tugas per mapel, siswa login dengan kode kelas + NIS.
 * Siswa TIDAK pernah menerima kunci jawaban (kecuali pembahasan yang sengaja dibuka guru)
 * dan tidak bisa mengakses data guru: semua rute siswa ada di bawah /siswa/... dengan token siswa sendiri.
 * Dipanggil dari index.php: lms_route($route, $seg, $method, $body) — keluar dengan out()/bad() bila cocok.
 */

function lms_schema() {
  $e = ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
  return array(
    "CREATE TABLE IF NOT EXISTS lms_sessions (
      token CHAR(64) NOT NULL PRIMARY KEY,
      tenant_id INT UNSIGNED NOT NULL,
      student_id VARCHAR(64) NOT NULL,
      class_id VARCHAR(64) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      last_seen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX (tenant_id, student_id)
    )$e",
    "CREATE TABLE IF NOT EXISTS lms_work (
      tenant_id INT UNSIGNED NOT NULL,
      item_id VARCHAR(64) NOT NULL,
      student_id VARCHAR(64) NOT NULL,
      attempt INT NOT NULL DEFAULT 1,
      answers LONGTEXT NULL,
      result LONGTEXT NULL,
      score DECIMAL(6,2) NULL,
      started_ms BIGINT NOT NULL DEFAULT 0,
      submitted_at DATETIME NULL,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (tenant_id, item_id, student_id, attempt)
    )$e",
    "CREATE TABLE IF NOT EXISTS lms_views (
      tenant_id INT UNSIGNED NOT NULL,
      item_id VARCHAR(64) NOT NULL,
      student_id VARCHAR(64) NOT NULL,
      viewed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      done TINYINT NOT NULL DEFAULT 0,
      PRIMARY KEY (tenant_id, item_id, student_id)
    )$e"
  );
}
function lms_migrate() { foreach (lms_schema() as $sql) db()->exec($sql); }

function lms_doc($tid, $kind, $id) { $r = one('SELECT data FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array((int)$tid, $kind, (string)$id)); return $r ? json_decode($r['data']) : null; }
function lms_class_by_code($code) {
  $code = preg_replace('/[^A-Z0-9]/', '', strtoupper((string)$code));
  if (strlen($code) < 4) return null;
  foreach (rows("SELECT tenant_id, id, data FROM docs WHERE kind = 'classes' AND data LIKE ?", array('%"lmsCode":"' . $code . '"%')) as $r) {
    $c = json_decode($r['data']); if ($c && prop($c, 'lmsCode') === $code) return array('tid' => (int)$r['tenant_id'], 'cls' => $c);
  }
  return null;
}
function lms_new_code() {
  $abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for ($k = 0; $k < 50; $k++) {
    $c = ''; for ($i = 0; $i < 6; $i++) $c .= $abc[random_int(0, strlen($abc) - 1)];
    if (!lms_class_by_code($c)) return $c;
  }
  bad(500, 'Gagal membuat kode kelas.');
}
/** Item (materi/tugas) yang boleh dilihat siswa kelas ini. */
function lms_item_visible($it, $classId, $sid = null) {
  if (!$it || !prop($it, 'published') || !in_array($classId, (array)prop($it, 'classIds', array()), true)) return false;
  // tugas khusus (mis. remedial/pengayaan) hanya untuk siswa tertentu
  $only = (array)prop($it, 'studentIds', array());
  return !$only || ($sid !== null && in_array((string)$sid, array_map('strval', $only), true));
}
function lms_items_for($tid, $classId, $sid = null) {
  $out = array();
  foreach (rows("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'lmsItems'", array($tid)) as $r) { $it = json_decode($r['data']); if (lms_item_visible($it, $classId, $sid)) $out[] = $it; }
  return $out;
}
function lms_due_passed($it) { $d = prop($it, 'due'); return $d && strtotime($d) !== false && strtotime($d) < time(); }
/** Ringkasan pengerjaan tugas seorang siswa. */
function lms_work_summary($tid, $itemId, $sid) {
  $rows = rows('SELECT * FROM lms_work WHERE tenant_id = ? AND item_id = ? AND student_id = ? ORDER BY attempt', array($tid, $itemId, $sid));
  $done = array(); $open = null; $best = null; $viol = 0;
  foreach ($rows as $r) {
    $viol += isset($r['violations']) ? (int)$r['violations'] : 0;
    if ($r['submitted_at'] === null) { $open = (int)$r['attempt']; continue; }
    $res = json_decode((string)$r['result'], true);
    $done[] = array('attempt' => (int)$r['attempt'], 'score' => $r['score'] === null ? null : (float)$r['score'], 'at' => $r['submitted_at'], 'needsReview' => !empty($res['needsReview']), 'viol' => isset($r['violations']) ? (int)$r['violations'] : 0, 'auto' => !empty($res['auto']));
    if ($r['score'] !== null && ($best === null || (float)$r['score'] > $best)) $best = (float)$r['score'];
  }
  return array('done' => $done, 'open' => $open, 'best' => $best, 'viol' => $viol);
}
/** Pengawasan anti-nyontek tugas: -1 = mati (bawaan untuk tugas rumah), 0 = catat, N = kumpul otomatis setelah N kali keluar. */
function lms_watch($it) { $w = prop($it, 'maxViol', null); return ($w === null || $w === '') ? -1 : max(-1, min(20, (int)$w)); }
/** Tugas remedial: nilai terbaik masuk ke kolom Remedial asesmen asal (dibatasi KKTP seperti input manual). */
function lms_apply_remedial($tid, $it, $sid, $score) {
  $map = prop($it, 'remedialFor'); if (!is_object($map) || !isset($map->$sid) || !is_numeric($score)) return;
  $aid = clean_id($map->$sid); if (!$aid) return;
  $set = lms_doc($tid, 'settings', 'main');
  $kktp = $set && is_numeric(prop($set, 'kktp')) ? (float)$set->kktp : 75;
  $cap = ($set && prop($set, 'remedialCap') === false) ? 100 : $kktp;
  $row = one('SELECT value FROM scores WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $aid, $sid));
  $pv = $row ? json_decode($row['value']) : null;
  if (!is_object($pv)) $pv = (object)array('score' => is_numeric($pv) ? (float)$pv : null);
  $base = is_numeric(prop($pv, 'score')) ? (float)$pv->score : null;
  $rem = is_numeric(prop($pv, 'remedial')) ? max((float)$pv->remedial, (float)$score) : (float)$score;
  $pv->remedial = round($rem, 2);
  if ($base !== null && $base < $kktp) $pv->final = round(max($base, min($rem, $cap)), 2);
  q('INSERT INTO scores (tenant_id, assessment_id, student_id, value) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE value = VALUES(value)', array($tid, $aid, $sid, jenc($pv)));
}
/** Siswa yang sedang login (token siswa). */
function lms_student() {
  $t = bearer_token();
  if (!preg_match('/^[a-f0-9]{64}$/', $t)) bad(401, 'Silakan masuk dulu.');
  $s = one('SELECT * FROM lms_sessions WHERE token = ?', array($t));
  if (!$s) bad(401, 'Sesi berakhir, silakan masuk lagi.');
  $cls = lms_doc($s['tenant_id'], 'classes', $s['class_id']);
  $st = null; if ($cls) foreach ((array)prop($cls, 'students', array()) as $x) if (prop($x, 'id') === $s['student_id']) $st = $x;
  if (!$cls || !$st) { q('DELETE FROM lms_sessions WHERE token = ?', array($t)); bad(401, 'Akun siswa tidak ditemukan lagi. Tanyakan guru.'); }
  $ti = tenant_info((int)$s['tenant_id']);
  if (!$ti || !$ti['active']) bad(402, 'Kelas online sekolah sedang tidak aktif. Hubungi guru.');
  if (strtotime($s['last_seen']) < time() - 300) q('UPDATE lms_sessions SET last_seen = NOW() WHERE token = ?', array($t));
  return array('tid' => (int)$s['tenant_id'], 'sid' => $s['student_id'], 'cid' => $s['class_id'], 'cls' => $cls, 'st' => $st, 'token' => $t);
}
function lms_public_item($it, $withBody) {
  $o = array('id' => $it->id, 'kind' => prop($it, 'kind'), 'title' => prop($it, 'title', ''), 'subjectId' => prop($it, 'subjectId'), 'due' => prop($it, 'due'), 'created' => prop($it, 'created'),
    'desc' => str_cut((string)prop($it, 'desc', ''), 4000));
  if (prop($it, 'kind') === 'tugas') {
    $qs = prop($it, 'qsetId') ? lms_doc($GLOBALS['LMS_TID'], 'questionSets', $it->qsetId) : null;
    $o['questionCount'] = $qs ? count((array)prop($qs, 'questions', array())) : 0;
    $o['attempts'] = (int)prop($it, 'attempts', 1); $o['duration'] = (int)prop($it, 'duration', 0);
    $o['showScore'] = prop($it, 'showScore') !== false; $o['reveal'] = (string)prop($it, 'reveal', 'submit');
    if (ad_n($it)) { $o['adaptif'] = ad_n($it); $o['questionCount'] = min($o['questionCount'], ad_n($it)); }
  }
  if ($withBody) { $o['body'] = (string)prop($it, 'body', ''); $o['images'] = array_values((array)prop($it, 'images', array())); $o['youtube'] = (string)prop($it, 'youtube', ''); $o['links'] = array_values((array)prop($it, 'links', array())); }
  return $o;
}
function lms_questions($tid, $it) {
  $qs = prop($it, 'qsetId') ? lms_doc($tid, 'questionSets', $it->qsetId) : null;
  if (!$qs) bad(404, 'Soal tugas tidak ditemukan. Hubungi guru.');
  $out = array(); foreach ((array)prop($qs, 'questions', array()) as $q) if (in_array(prop($q, 'type'), q_types(), true)) $out[] = $q;
  return array($out, $qs);
}


/* ---------- Latihan adaptif (v5.41) ---------- */
/** Jenis soal yang bisa dinilai otomatis — hanya ini yang dipakai di latihan adaptif. */
// kunci untuk umpan balik adaptif: opsi PG diacak, jadi tampilkan teksnya saja (tanpa huruf asli)
function ad_key($q) {
  $t = prop($q, 'type');
  if ($t === 'pg' || $t === 'pgk') {
    $out = array();
    foreach (explode(',', (string)prop($q, 'answer')) as $l) { foreach (arr_of(prop($q, 'options', array())) as $o) { $o = arr_of($o); if ($o['label'] === trim($l)) $out[] = (isset($o['text']) && $o['text'] !== '') ? $o['text'] : ('opsi ' . $l); } }
    if ($out) return implode('; ', $out);
  }
  return key_text($q);
}
function ad_types() { return array('pg', 'pgk', 'bs', 'isian', 'angka', 'jodoh', 'urut', 'kelompok', 'seret', 'dropdown', 'titik', 'label'); }
function ad_n($it) { $a = prop($it, 'adaptif'); return $a ? max(3, min(50, (int)prop($a, 'n', 10))) : 0; }
/** Tingkat kesulitan tiap soal (1 mudah, 2 sedang, 3 sulit): pilihan guru → data jawaban murid → urutan soal. */
function ad_levels($tid, $it, $questions) {
  $set = (array)prop(prop($it, 'adaptif'), 'lvl', new stdClass()); $lv = array(); $need = array();
  foreach ($questions as $q) { $x = isset($set[$q->id]) ? (int)$set[$q->id] : 0; if ($x >= 1 && $x <= 3) $lv[$q->id] = $x; else $need[$q->id] = true; }
  if ($need) {
    $st = array();
    foreach (rows('SELECT result FROM lms_work WHERE tenant_id = ? AND submitted_at IS NOT NULL ORDER BY updated_at DESC LIMIT 600', array($tid)) as $r) {
      $res = json_decode((string)$r['result'], true); if (!$res || empty($res['detail'])) continue;
      foreach ($res['detail'] as $d) { if (!isset($need[$d['id']]) || empty($d['pts']) || !$d['auto']) continue; if (!isset($st[$d['id']])) $st[$d['id']] = array(0, 0); $st[$d['id']][0] += $d['got'] / $d['pts']; $st[$d['id']][1]++; }
    }
    $i = 0; $n = count($questions);
    foreach ($questions as $q) {
      $i++; if (!isset($need[$q->id])) continue;
      if (isset($st[$q->id]) && $st[$q->id][1] >= 8) { $p = $st[$q->id][0] / $st[$q->id][1]; $lv[$q->id] = $p >= 0.75 ? 1 : ($p < 0.45 ? 3 : 2); }
      else $lv[$q->id] = $i <= ceil($n / 3) ? 1 : ($i > ceil(2 * $n / 3) ? 3 : 2);
    }
  }
  return $lv;
}
/** Pilih soal berikutnya: tingkat terdekat dengan kemampuan saat ini, acak di antara yang setara. */
function ad_pick($questions, $lv, $th, $used, $seed) {
  $best = null; $cand = array();
  foreach ($questions as $q) { if (isset($used[$q->id])) continue; $d = abs($lv[$q->id] - round($th)); if ($best === null || $d < $best) { $best = $d; $cand = array(); } if ($d === $best) $cand[] = $q; }
  if (!$cand) return null;
  return $cand[crc32($seed . count($used)) % count($cand)];
}
function ad_score($seq, $th) {
  if (!$seq) return 0; $g = 0; foreach ($seq as $x) $g += $x['got'];
  return round(($g / count($seq)) * 60 + (($th - 1) / 2) * 40, 1);
}
function ad_tingkat($th) { return $th >= 2.5 ? 'Mahir' : ($th >= 1.75 ? 'Cakap' : 'Dasar'); }

/* ---------- Pengumuman & Diskusi kelas ---------- */
function kabar_ready() { if (!has_table(db(), 'class_posts')) migrate(); }
/** bersihkan teks kiriman: buang karakter kontrol, batasi panjang, samarkan kata kasar */
function kabar_clean($s, $max = 1500) {
  $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', str_replace("\r", '', (string)$s));
  $s = trim(preg_replace("/\n{4,}/", "\n\n\n", $s));
  if (function_exists('mb_substr')) $s = mb_substr($s, 0, $max, 'UTF-8'); else $s = substr($s, 0, $max);
  $bad = 'anjing|anjir|bangsat|babi|kontol|memek|goblok|goblog|tolol|bego|kampret|brengsek|jancok|jancuk|cok|asu|ngentot|entot|bajingan|keparat|setan|sialan|idiot|tai|taik|pepek|lonte|pelacur|bencong';
  return preg_replace_callback('/(?<![\p{L}\p{N}])(' . $bad . ')(?![\p{L}\p{N}])/iu', function ($m) { preg_match('/^./u', $m[1], $f); return $f[0] . str_repeat('*', max(2, preg_match_all('/./u', $m[1]) - 1)); }, $s);
}
function kabar_row($r, $sid = null) {
  return array('id' => (int)$r['id'], 'itemId' => $r['item_id'], 'parentId' => (int)$r['parent_id'], 'by' => $r['author_type'], 'authorId' => $r['author_id'], 'name' => $r['author_name'],
    'body' => $r['body'], 'announce' => (bool)$r['announce'], 'pinned' => (bool)$r['pinned'], 'hidden' => (bool)$r['hidden'], 'at' => (int)$r['at_ms'], 'edited' => (int)$r['edited_ms'],
    'mine' => $sid !== null && $r['author_type'] === 'siswa' && (string)$r['author_id'] === (string)$sid);
}
/** daftar utas (utama + balasan). $item: null = semua, '' = hanya utas kelas, 'id' = utas di satu materi/tugas */
function kabar_list($tid, $cid, $item, $student = null, $limit = 80) {
  kabar_ready();
  $w = 'tenant_id = ? AND class_id = ? AND parent_id = 0'; $a = array($tid, $cid);
  if ($item !== null) { $w .= ' AND item_id = ?'; $a[] = $item; }
  if ($student !== null) $w .= ' AND hidden = 0';
  $roots = rows("SELECT * FROM class_posts WHERE $w ORDER BY pinned DESC, at_ms DESC LIMIT " . (int)$limit, $a);
  if (!$roots) return array();
  $ids = array_map(function ($r) { return (int)$r['id']; }, $roots);
  $rep = array(); $ph = implode(',', array_fill(0, count($ids), '?'));
  foreach (rows("SELECT * FROM class_posts WHERE tenant_id = ? AND parent_id IN ($ph)" . ($student !== null ? ' AND hidden = 0' : '') . ' ORDER BY at_ms ASC', array_merge(array($tid), $ids)) as $r) $rep[(int)$r['parent_id']][] = kabar_row($r, $student);
  $out = array();
  foreach ($roots as $r) { $o = kabar_row($r, $student); $o['replies'] = isset($rep[$o['id']]) ? array_slice($rep[$o['id']], -60) : array(); $out[] = $o; }
  return $out;
}
function kabar_add($tid, $cid, $item, $parent, $type, $aid, $name, $body, $announce = 0, $pinned = 0) {
  q('INSERT INTO class_posts (tenant_id, class_id, item_id, parent_id, author_type, author_id, author_name, body, announce, pinned, at_ms) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    array($tid, $cid, (string)$item, (int)$parent, $type, (string)$aid, str_cut($name, 120), $body, $announce ? 1 : 0, $pinned ? 1 : 0, now_ms()));
  return (int)db()->lastInsertId();
}
/** pengumuman terbaru suatu kelas (untuk beranda siswa & portal orang tua) */
function kabar_announcements($tid, $cid, $n = 3) {
  if (!has_table(db(), 'class_posts')) return array();
  $o = array(); foreach (rows("SELECT * FROM class_posts WHERE tenant_id = ? AND class_id = ? AND parent_id = 0 AND announce = 1 AND hidden = 0 AND item_id = '' ORDER BY pinned DESC, at_ms DESC LIMIT " . (int)$n, array($tid, $cid)) as $r) $o[] = kabar_row($r);
  return $o;
}

function lms_route($route, $seg, $method, $body) {
  if (!$seg || ($seg[0] !== 'siswa' && $seg[0] !== 'lms')) return;
  if (!has_table(db(), 'lms_work') || !has_table(db(), 'lms_views')) lms_migrate();

  /* ================= SISWA ================= */
  if ($seg[0] === 'siswa') {
    $act = isset($seg[1]) ? $seg[1] : '';
    // 1. masukkan kode kelas → daftar nama
    if ($act === 'kelas' && $method === 'POST') {
      $k = lock_key('lmscode'); if (is_locked($k, 30)) bad(429, 'Terlalu banyak percobaan. Tunggu 10 menit.');
      $f = lms_class_by_code(prop($body, 'code', ''));
      if (!$f) { add_fail($k); bad(404, 'Kode kelas tidak ditemukan. Periksa lagi kode dari guru.'); }
      $ti = tenant_info($f['tid']); if (!$ti || !$ti['active']) bad(402, 'Kelas online sekolah sedang tidak aktif. Hubungi guru.');
      $set = lms_doc($f['tid'], 'settings', 'main');
      $list = array(); foreach ((array)prop($f['cls'], 'students', array()) as $s) $list[] = array('id' => $s->id, 'name' => prop($s, 'name', ''), 'needNis' => trim((string)prop($s, 'nis', '')) !== '');
      out(array('className' => prop($f['cls'], 'name', ''), 'schoolName' => $set ? prop($set, 'schoolName', '') : '', 'students' => $list));
    }
    // 2. masuk: pilih nama + NIS
    if ($act === 'masuk' && $method === 'POST') {
      $f = lms_class_by_code(prop($body, 'code', '')); if (!$f) bad(404, 'Kode kelas tidak ditemukan.');
      $sid = (string)prop($body, 'studentId', '');
      $k = lock_key('lms:' . $f['tid'] . ':' . $sid); if (is_locked($k)) bad(429, 'Terlalu banyak percobaan. Tunggu 10 menit.');
      $st = null; foreach ((array)prop($f['cls'], 'students', array()) as $s) if ($s->id === $sid) $st = $s;
      if (!$st) bad(400, 'Pilih nama kamu dari daftar.');
      $nis = trim((string)prop($st, 'nis', '')); $nisn = trim((string)prop($st, 'nisn', '')); $in = strtolower(trim((string)prop($body, 'nis', '')));
      if ($nis !== '' && $in !== strtolower($nis) && ($nisn === '' || $in !== strtolower($nisn))) { add_fail($k); bad(401, 'NIS tidak cocok. Tanyakan NIS kamu ke guru.'); }
      clear_fail($k);
      $tok = bin2hex(random_bytes(32));
      q('INSERT INTO lms_sessions (token, tenant_id, student_id, class_id) VALUES (?,?,?,?)', array($tok, $f['tid'], $sid, $f['cls']->id));
      out(array('token' => $tok));
    }
    $me = lms_student(); $tid = $me['tid']; $GLOBALS['LMS_TID'] = $tid;
    if ($act === 'keluar' && $method === 'POST') { q('DELETE FROM lms_sessions WHERE token = ?', array($me['token'])); out(array('ok' => true)); }
    // 3. beranda siswa
    if ($act === 'beranda' && $method === 'GET') {
      $set = lms_doc($tid, 'settings', 'main');
      $subs = array(); foreach (rows("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'subjects'", array($tid)) as $r) { $s = json_decode($r['data']); if ($s) $subs[$s->id] = prop($s, 'name', ''); }
      $items = array(); $used = array();
      $views = array(); foreach (rows('SELECT item_id, done FROM lms_views WHERE tenant_id = ? AND student_id = ?', array($tid, $me['sid'])) as $v) $views[$v['item_id']] = (int)$v['done'];
      foreach (lms_items_for($tid, $me['cid'], $me['sid']) as $it) {
        $o = lms_public_item($it, false);
        if ($o['kind'] === 'tugas') { $w = lms_work_summary($tid, $it->id, $me['sid']); $o['work'] = array('count' => count($w['done']), 'open' => $w['open'] !== null, 'best' => $o['showScore'] ? $w['best'] : null); $o['late'] = lms_due_passed($it); }
        else $o['read'] = isset($views[$it->id]) ? ($views[$it->id] ? 'done' : 'seen') : '';
        $items[] = $o; if ($o['subjectId']) $used[$o['subjectId']] = true;
      }
      usort($items, function ($a, $b) { return strcmp((string)$b['created'], (string)$a['created']); });
      $subjects = array(); foreach ($used as $id => $_) if (isset($subs[$id])) $subjects[] = array('id' => $id, 'name' => $subs[$id]);
      out(array('student' => array('name' => prop($me['st'], 'name', ''), 'nis' => prop($me['st'], 'nis', '')), 'className' => prop($me['cls'], 'name', ''),
        'schoolName' => $set ? prop($set, 'schoolName', '') : '', 'subjects' => $subjects, 'items' => $items,
        'poin' => (function () use ($tid, $me) { $a = poin_kelas($tid, $me['cid']); $x = isset($a[$me['sid']]) ? $a[$me['sid']] : null; return $x ? array('total' => $x['total'], 'level' => $x['level'], 'badges' => count($x['badges']), 'rank' => $x['rank']) : null; })(),
        'jadwal' => jadwal_for_class($tid, $me['cid']), 'sertifikat' => cert_of_student($tid, $me['sid']),
        'kabar' => array('pengumuman' => kabar_announcements($tid, $me['cid'], 3), 'open' => !prop($me['cls'], 'diskusiOff'),
          'terakhir' => has_table(db(), 'class_posts') ? (int)(one("SELECT MAX(at_ms) t FROM class_posts WHERE tenant_id = ? AND class_id = ? AND item_id = '' AND hidden = 0 AND NOT (author_type = 'siswa' AND author_id = ?)", array($tid, $me['cid'], $me['sid']))['t']) : 0)));
    }
    // gambar di materi
    if ($act === 'media' && isset($seg[2]) && $method === 'GET') {
      $id = preg_replace('/[^a-f0-9]/', '', $seg[2]); $ok = false;
      foreach (lms_items_for($tid, $me['cid'], $me['sid']) as $it) if (in_array('media:' . $id, (array)prop($it, 'images', array()), true)) $ok = true;
      if (!$ok) bad(404, 'Gambar tidak ditemukan.');
      $m = media_get($tid, $id); if (!$m) bad(404, 'Gambar tidak ditemukan.');
      out(array('data' => $m['data']));
    }
    // poin, lencana & papan juara
    if ($act === 'prestasi' && $method === 'GET') {
      $all = poin_kelas($tid, $me['cid']); if (!isset($all[$me['sid']])) bad(404, 'Data tidak ditemukan.');
      $board = null;
      if (!prop($me['cls'], 'papanOff')) { $board = array(); foreach ($all as $x) { if (count($board) >= 10 && $x['id'] !== $me['sid']) continue; $board[] = array('name' => $x['name'], 'total' => $x['total'], 'rank' => $x['rank'], 'icon' => $x['level']['icon'], 'badges' => count($x['badges']), 'me' => $x['id'] === $me['sid']); } }
      out(array('me' => poin_public($all[$me['sid']]), 'board' => $board, 'size' => count($all), 'levels' => poin_levels()));
    }
    // Pengumuman & diskusi kelas
    if ($act === 'kabar') {
      $open = !prop($me['cls'], 'diskusiOff');
      $sub = isset($seg[2]) ? $seg[2] : '';
      if ($sub === '' && $method === 'GET') {
        $item = (string)clean_id(isset($_GET['item']) ? $_GET['item'] : '');
        if ($item !== '' && !lms_item_visible(lms_doc($tid, 'lmsItems', $item), $me['cid'], $me['sid'])) bad(404, 'Tidak ditemukan.');
        out(array('posts' => kabar_list($tid, $me['cid'], $item, $me['sid'], 60), 'open' => $open, 'now' => now_ms()));
      }
      if ($sub === '' && $method === 'POST') {
        if (!$open) bad(403, 'Guru sedang menutup diskusi kelas ini.');
        kabar_ready();
        $txt = kabar_clean(prop($body, 'body', ''), 1000); if ($txt === '') bad(400, 'Tulis pesannya dulu.');
        $n = one('SELECT COUNT(*) n FROM class_posts WHERE tenant_id = ? AND author_type = ? AND author_id = ? AND at_ms > ?', array($tid, 'siswa', $me['sid'], now_ms() - 600000));
        if ((int)$n['n'] >= 15) bad(429, 'Kamu terlalu sering mengirim. Tunggu sebentar ya.');
        $item = (string)clean_id(prop($body, 'itemId', '')); $par = (int)prop($body, 'parentId', 0);
        if ($par) {
          $p = one('SELECT id, item_id, hidden, parent_id FROM class_posts WHERE tenant_id = ? AND class_id = ? AND id = ?', array($tid, $me['cid'], $par));
          if (!$p || (int)$p['hidden'] || (int)$p['parent_id']) bad(404, 'Utas tidak ditemukan.');
          $item = $p['item_id'];
        } elseif ($item !== '' && !lms_item_visible(lms_doc($tid, 'lmsItems', $item), $me['cid'], $me['sid'])) bad(404, 'Materi tidak ditemukan.');
        $id = kabar_add($tid, $me['cid'], $item, $par, 'siswa', $me['sid'], prop($me['st'], 'name', 'Siswa'), $txt);
        out(array('ok' => true, 'id' => $id));
      }
      if ($sub !== '' && isset($seg[3]) && $seg[3] === 'hapus' && $method === 'POST') {
        kabar_ready();
        $r = one('SELECT id, author_type, author_id FROM class_posts WHERE tenant_id = ? AND class_id = ? AND id = ?', array($tid, $me['cid'], (int)$sub));
        if (!$r || $r['author_type'] !== 'siswa' || (string)$r['author_id'] !== (string)$me['sid']) bad(403, 'Kamu hanya bisa menghapus tulisanmu sendiri.');
        q('DELETE FROM class_posts WHERE tenant_id = ? AND (id = ? OR parent_id = ?)', array($tid, (int)$sub, (int)$sub));
        out(array('ok' => true));
      }
      bad(404, 'Tidak ditemukan.');
    }
    if ($act === 'item' && isset($seg[2])) {
      $it = lms_doc($tid, 'lmsItems', clean_id($seg[2]));
      if (!lms_item_visible($it, $me['cid'], $me['sid'])) bad(404, 'Materi/tugas tidak ditemukan.');
      $sub = isset($seg[3]) ? $seg[3] : '';
      if ($sub === '' && $method === 'GET') {
        $o = lms_public_item($it, true);
        if ($o['kind'] === 'materi') { q('INSERT INTO lms_views (tenant_id, item_id, student_id) VALUES (?,?,?) ON DUPLICATE KEY UPDATE viewed_at = NOW()', array($tid, $it->id, $me['sid'])); $v = one('SELECT done FROM lms_views WHERE tenant_id = ? AND item_id = ? AND student_id = ?', array($tid, $it->id, $me['sid'])); $o['done'] = $v && (int)$v['done']; }
        else { $w = lms_work_summary($tid, $it->id, $me['sid']); if (!$o['showScore']) foreach ($w['done'] as &$d0) $d0['score'] = null; unset($d0); if (!$o['showScore']) $w['best'] = null; $o['work'] = $w; $o['late'] = lms_due_passed($it);
          $o['canReview'] = $w['done'] && ($o['reveal'] === 'submit' || ($o['reveal'] === 'due' && lms_due_passed($it))); }
        out(array('item' => $o));
      }
      if ($sub === 'selesai' && $method === 'POST') { q('INSERT INTO lms_views (tenant_id, item_id, student_id, done) VALUES (?,?,?,1) ON DUPLICATE KEY UPDATE done = 1', array($tid, $it->id, $me['sid'])); out(array('ok' => true)); }
      if (prop($it, 'kind') !== 'tugas') bad(404, 'Tidak ditemukan.');
      list($questions, $qs) = lms_questions($tid, $it);
      $w = lms_work_summary($tid, $it->id, $me['sid']);
      $max = (int)prop($it, 'attempts', 1);
      // ---- latihan adaptif: satu soal per langkah, tingkat kesulitan menyesuaikan jawaban ----
      if (ad_n($it) && ($sub === 'mulai' || $sub === 'jawab') && $method === 'POST') {
        $pool = array_values(array_filter($questions, function ($q) { return in_array(prop($q, 'type'), ad_types(), true); }));
        if (!$pool) bad(400, 'Paket soal ini tidak berisi soal yang bisa dinilai otomatis. Hubungi guru.');
        $N = min(ad_n($it), count($pool)); $lv = ad_levels($tid, $it, $pool); $byId = array(); foreach ($pool as $q) $byId[$q->id] = $q;
        $att = $w['open'];
        if ($att === null) {
          if ($sub === 'jawab') bad(409, 'Latihan ini sudah selesai. Mulai latihan baru.');
          if ($max > 0 && count($w['done']) >= $max) bad(409, 'Kesempatan mengerjakan sudah habis.');
          if (lms_due_passed($it) && prop($it, 'lockAfterDue')) bad(409, 'Batas waktu tugas sudah lewat.');
          $att = count($w['done']) + 1;
          q('INSERT INTO lms_work (tenant_id, item_id, student_id, attempt, answers, started_ms) VALUES (?,?,?,?,?,?)', array($tid, $it->id, $me['sid'], $att, '{}', now_ms()));
        }
        $row = one('SELECT answers FROM lms_work WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ?', array($tid, $it->id, $me['sid'], $att));
        $A = json_decode((string)$row['answers'], true); if (!is_array($A)) $A = array();
        $ad = isset($A['_ad']) && is_array($A['_ad']) ? $A['_ad'] : array('seq' => array(), 'th' => 2.0, 'cur' => '');
        $seed = $it->id . $me['sid'] . $att;
        $used = array(); foreach ($ad['seq'] as $x) $used[$x['id']] = true;
        $fb = null;
        if ($sub === 'jawab') {
          $cur = (string)$ad['cur']; if ($cur === '' || !isset($byId[$cur]) || (string)prop($body, 'qid', '') !== $cur) bad(409, 'Soal sudah berganti. Muat ulang halaman.');
          $q = $byId[$cur]; $ans = clean_answer($tid, prop($body, 'answer', ''));
          $f = grade_one($q, $ans); $f = $f === null || $f === false ? 0 : (float)$f; $ok = $f >= 0.999;
          $ad['seq'][] = array('id' => $cur, 'l' => $lv[$cur], 'got' => round($f, 3), 'th' => $ad['th']);
          $A[$cur] = $ans; $used[$cur] = true;
          // benar: naik setengah tingkat (lebih besar bila soalnya di atas kemampuan); salah: turun setengah tingkat
          $ad['th'] = max(1.0, min(3.0, $ad['th'] + ($ok ? 0.5 : ($f > 0 ? -0.25 : -0.5))));
          $rev = (string)prop($it, 'reveal', 'submit');
          $fb = array('correct' => $ok, 'partial' => !$ok && $f > 0, 'key' => $rev === 'never' ? null : ad_key($q), 'level' => $lv[$cur]);
          $ad['cur'] = '';
        }
        $nq = null;
        if (count($ad['seq']) < $N) {
          if ($ad['cur'] !== '' && isset($byId[$ad['cur']])) $nq = $byId[$ad['cur']];
          else { $nq = ad_pick($pool, $lv, $ad['th'], $used, $seed); $ad['cur'] = $nq ? $nq->id : ''; }
        }
        $A['_ad'] = $ad;
        $done = $nq === null;
        if ($done) {
          $score = ad_score($ad['seq'], $ad['th']); $detail = array(); $earned = 0;
          foreach ($ad['seq'] as $x) { $pts = 1; $earned += $x['got']; $detail[] = array('id' => $x['id'], 'got' => $x['got'], 'pts' => $pts, 'status' => $x['got'] >= 0.999 ? 'benar' : ($x['got'] > 0 ? 'sebagian' : 'salah'), 'auto' => true, 'lvl' => $x['l']); }
          $res = array('score' => $score, 'earned' => $earned, 'total' => count($ad['seq']), 'detail' => $detail, 'needsReview' => false, 'adaptif' => array('th' => $ad['th'], 'tingkat' => ad_tingkat($ad['th'])));
          q('UPDATE lms_work SET answers = ?, result = ?, score = ?, submitted_at = NOW() WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ? AND submitted_at IS NULL', array(jenc($A), jenc($res), $score, $tid, $it->id, $me['sid'], $att));
          lms_apply_remedial($tid, $it, $me['sid'], $score);
        } else q('UPDATE lms_work SET answers = ? WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ?', array(jenc($A), $tid, $it->id, $me['sid'], $att));
        $show = prop($it, 'showScore') !== false;
        out(array('adaptif' => true, 'attempt' => $att, 'n' => $N, 'step' => count($ad['seq']) + ($done ? 0 : 1), 'th' => $ad['th'], 'tingkat' => ad_tingkat($ad['th']),
          'path' => array_map(function ($x) { return array('l' => $x['l'], 'ok' => $x['got'] >= 0.999, 'p' => $x['got'] > 0 && $x['got'] < 0.999); }, $ad['seq']),
          'feedback' => $fb, 'question' => $nq ? public_q($nq, $seed, true) : null, 'level' => $nq ? $lv[$nq->id] : null, 'instructions' => (string)prop($qs, 'instructions', ''),
          'done' => $done ? array('score' => $show ? $score : null, 'correct' => count(array_filter($ad['seq'], function ($x) { return $x['got'] >= 0.999; })), 'total' => count($ad['seq']),
            'canReview' => (string)prop($it, 'reveal', 'submit') === 'submit' || ((string)prop($it, 'reveal', 'submit') === 'due' && lms_due_passed($it)),
            'attemptsLeft' => $max > 0 ? max(0, $max - count($w['done']) - 1) : null) : null));
      }
      if ($sub === 'mulai' && $method === 'POST') {
        $att = $w['open'];
        if ($att === null) {
          if ($max > 0 && count($w['done']) >= $max) bad(409, 'Kesempatan mengerjakan sudah habis.');
          if (lms_due_passed($it) && prop($it, 'lockAfterDue')) bad(409, 'Batas waktu tugas sudah lewat.');
          $att = count($w['done']) + 1;
          q('INSERT INTO lms_work (tenant_id, item_id, student_id, attempt, answers, started_ms) VALUES (?,?,?,?,?,?)', array($tid, $it->id, $me['sid'], $att, '{}', now_ms()));
        }
        $row = one('SELECT answers, started_ms FROM lms_work WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ?', array($tid, $it->id, $me['sid'], $att));
        $pub = array(); foreach ($questions as $q) $pub[] = public_q($q, $it->id . $me['sid'] . $att, (bool)prop($it, 'shuffle'));
        if (prop($it, 'shuffle')) { mt_srand(crc32($it->id . $me['sid'] . $att)); $pub = shuffle_keep_passages($pub, function ($q) { return isset($q['passage']['id']) ? $q['passage']['id'] : null; }); mt_srand(); }
        out(array('attempt' => $att, 'questions' => $pub, 'answers' => (object)(json_decode((string)$row['answers'], true) ?: array()), 'startedAt' => (int)$row['started_ms'],
          'duration' => (int)prop($it, 'duration', 0), 'watch' => lms_watch($it), 'instructions' => (string)prop($qs, 'instructions', ''), 'serverTime' => now_ms()));
      }
      $clean = function () use ($body, $questions, $tid) {
        $ids = array(); foreach ($questions as $q) $ids[$q->id] = true;
        $c = array(); $g = prop($body, 'answers'); if (is_object($g)) foreach (get_object_vars($g) as $k => $v) if (isset($ids[$k])) $c[$k] = clean_answer($tid, $v);
        return $c;
      };
      if (ad_n($it) && ($sub === 'simpan' || $sub === 'kumpul')) bad(409, 'Latihan adaptif dikerjakan per soal. Muat ulang halaman.');
      if ($sub === 'simpan' && $method === 'POST') {
        if ($w['open'] === null) out(array('submitted' => true));
        q('UPDATE lms_work SET answers = ? WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ? AND submitted_at IS NULL', array(jenc((object)$clean()), $tid, $it->id, $me['sid'], $w['open']));
        out(array('ok' => true));
      }
      if ($sub === 'pelanggaran' && $method === 'POST') {
        $wt = lms_watch($it);
        if ($w['open'] === null) out(array('locked' => true, 'submitted' => true, 'violations' => 0, 'max' => $wt));
        if ($wt < 0) out(array('locked' => false, 'violations' => 0, 'max' => 0));
        if (!has_column(db(), 'lms_work', 'violations')) db()->exec('ALTER TABLE lms_work ADD violations INT NOT NULL DEFAULT 0');
        q('UPDATE lms_work SET violations = violations + 1 WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ?', array($tid, $it->id, $me['sid'], $w['open']));
        $v = (int)one('SELECT violations FROM lms_work WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ?', array($tid, $it->id, $me['sid'], $w['open']))['violations'];
        out(array('violations' => $v, 'max' => $wt, 'locked' => $wt > 0 && $v >= $wt));
      }
      if ($sub === 'unggah' && $method === 'POST') { if ($w['open'] === null) bad(409, 'Tugas sudah dikumpulkan.'); $ref = store_media($tid, prop($body, 'data', '')); out(array('id' => substr($ref, 6))); }
      if ($sub === 'kumpul' && $method === 'POST') {
        if ($w['open'] === null) bad(409, 'Tugas ini sudah dikumpulkan.');
        $ans = $clean(); $res = grade($questions, $ans);
        if (lms_watch($it) > 0 && has_column(db(), 'lms_work', 'violations')) { $vr = one('SELECT violations FROM lms_work WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ?', array($tid, $it->id, $me['sid'], $w['open'])); if ($vr && (int)$vr['violations'] >= lms_watch($it)) $res['auto'] = true; }
        q('UPDATE lms_work SET answers = ?, result = ?, score = ?, submitted_at = NOW() WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ? AND submitted_at IS NULL',
          array(jenc((object)$ans), jenc($res), $res['score'], $tid, $it->id, $me['sid'], $w['open']));
        lms_apply_remedial($tid, $it, $me['sid'], $res['score']);
        $show = prop($it, 'showScore') !== false; $rev = (string)prop($it, 'reveal', 'submit');
        out(array('ok' => true, 'attempt' => $w['open'], 'result' => $show ? array('score' => $res['score'], 'earned' => $res['earned'], 'total' => $res['total'], 'needsReview' => $res['needsReview']) : null,
          'canReview' => $rev === 'submit' || ($rev === 'due' && lms_due_passed($it)),
          'attemptsLeft' => $max > 0 ? max(0, $max - count($w['done']) - 1) : null));
      }
      // pembahasan: hanya bila guru membukanya
      if ($sub === 'pembahasan' && $method === 'GET') {
        $rev = (string)prop($it, 'reveal', 'submit');
        if (!($rev === 'submit' || ($rev === 'due' && lms_due_passed($it)))) bad(403, 'Pembahasan belum dibuka oleh guru.');
        $att = isset($_GET['attempt']) ? (int)$_GET['attempt'] : 0;
        $row = $att ? one('SELECT answers, result FROM lms_work WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ? AND submitted_at IS NOT NULL', array($tid, $it->id, $me['sid'], $att))
          : one('SELECT answers, result FROM lms_work WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND submitted_at IS NOT NULL ORDER BY attempt DESC LIMIT 1', array($tid, $it->id, $me['sid']));
        if (!$row) bad(404, 'Belum ada jawaban yang dikumpulkan.');
        $ans = json_decode((string)$row['answers'], true) ?: array(); $res = json_decode((string)$row['result'], true) ?: array();
        $st = array(); foreach ((array)(isset($res['detail']) ? $res['detail'] : array()) as $d) $st[$d['id']] = $d;
        $list = array(); if (ad_n($it)) { $order = array_keys($st); $byQ = array(); foreach ($questions as $q) $byQ[$q->id] = $q; $questions = array(); foreach ($order as $k) if (isset($byQ[$k])) $questions[] = $byQ[$k]; }
        foreach ($questions as $q) { $p = public_q($q, '', false); $p['yours'] = isset($ans[$q->id]) ? $ans[$q->id] : ''; $p['key'] = key_text($q); $p['status'] = isset($st[$q->id]) ? $st[$q->id]['status'] : ''; $list[] = $p; }
        out(array('questions' => $list, 'showScore' => prop($it, 'showScore') !== false, 'score' => prop($it, 'showScore') !== false && isset($res['score']) ? $res['score'] : null));
      }
    }
    bad(404, 'Tidak ditemukan.');
  }

  /* ================= GURU ================= */
  $u = auth(); $tid = tenant_of($u);
  $act = isset($seg[1]) ? $seg[1] : '';
  $canItem = function ($it) use ($u) { return $u['role'] === 'admin' || !prop($it, 'ownerId') || (int)prop($it, 'ownerId') === (int)$u['id']; };
  // poin & lencana (guru)
  if ($act === 'poin') {
    poin_ready();
    $sub = isset($seg[2]) ? $seg[2] : '';
    if ($sub === '' && $method === 'GET') {
      $cid = (string)clean_id(isset($_GET['classId']) ? $_GET['classId'] : ''); if (!lms_doc($tid, 'classes', $cid)) bad(404, 'Kelas tidak ditemukan.');
      $hist = array(); foreach (rows('SELECT * FROM student_points WHERE tenant_id = ? AND class_id = ? ORDER BY at_ms DESC LIMIT 80', array($tid, $cid)) as $r) $hist[] = array('id' => (int)$r['id'], 'sid' => $r['student_id'], 'pts' => (int)$r['pts'], 'reason' => $r['reason'], 'by' => $r['by_name'], 'at' => (int)$r['at_ms']);
      $b = array(); foreach (poin_badges() as $k => $x) $b[$k] = array('icon' => $x[0], 'name' => $x[1], 'how' => $x[2]);
      out(array('rows' => array_values(poin_kelas($tid, $cid)), 'badges' => $b, 'levels' => poin_levels(), 'history' => $hist));
    }
    if ($sub === '' && $method === 'POST') {
      require_active($u);
      $cid = (string)clean_id(prop($body, 'classId', '')); $c = lms_doc($tid, 'classes', $cid); if (!$c) bad(404, 'Kelas tidak ditemukan.');
      $pts = (int)prop($body, 'pts', 0); if (!$pts || abs($pts) > 100) bad(400, 'Poin harus antara -100 dan 100 (bukan 0).');
      $reason = str_cut(kabar_clean(prop($body, 'reason', ''), 160), 160);
      $valid = array(); foreach ((array)prop($c, 'students', array()) as $m) $valid[(string)$m->id] = true;
      $n = 0; foreach ((array)prop($body, 'studentIds', array()) as $sid) { $sid = (string)$sid; if (!isset($valid[$sid])) continue;
        q('INSERT INTO student_points (tenant_id, class_id, student_id, pts, reason, by_name, at_ms) VALUES (?,?,?,?,?,?,?)', array($tid, $cid, $sid, $pts, $reason, str_cut($u['name'], 120), now_ms())); $n++; }
      if (!$n) bad(400, 'Pilih minimal satu murid.');
      out(array('ok' => true, 'n' => $n));
    }
    if ($sub === 'hapus' && $method === 'POST') {
      require_active($u);
      q('DELETE FROM student_points WHERE tenant_id = ? AND id = ?', array($tid, (int)prop($body, 'id', 0)));
      out(array('ok' => true));
    }
    bad(404, 'Tidak ditemukan.');
  }
  // Pengumuman & diskusi (guru)
  if ($act === 'kabar') {
    kabar_ready();
    $sub = isset($seg[2]) ? $seg[2] : '';
    $clsOk = function ($cid) use ($tid) { return (bool)lms_doc($tid, 'classes', $cid); };
    if ($sub === '' && $method === 'GET') {
      $cid = clean_id(isset($_GET['classId']) ? $_GET['classId'] : ''); if (!$clsOk($cid)) bad(404, 'Kelas tidak ditemukan.');
      out(array('posts' => kabar_list($tid, $cid, null, null, 120), 'me' => (string)$u['id'], 'now' => now_ms()));
    }
    // jumlah tulisan siswa baru sejak waktu tertentu, per kelas
    if ($sub === 'baru' && $method === 'GET') {
      // seen = {"*": ms, "<kelas>": ms} → waktu terakhir guru membuka diskusi tiap kelas
      $seen = json_decode(isset($_GET['seen']) ? (string)$_GET['seen'] : '', true); if (!is_array($seen)) $seen = array('*' => isset($_GET['since']) ? (int)$_GET['since'] : 0);
      $def = isset($seen['*']) ? (int)$seen['*'] : 0; $min = $def; foreach ($seen as $v) $min = min($min, (int)$v);
      $by = array(); $tot = 0;
      foreach (rows("SELECT class_id, at_ms FROM class_posts WHERE tenant_id = ? AND author_type = 'siswa' AND hidden = 0 AND at_ms > ? ORDER BY at_ms DESC LIMIT 2000", array($tid, $min)) as $r) {
        $lim = isset($seen[$r['class_id']]) ? (int)$seen[$r['class_id']] : $def; if ((int)$r['at_ms'] <= $lim) continue;
        $by[$r['class_id']] = (isset($by[$r['class_id']]) ? $by[$r['class_id']] : 0) + 1; $tot++;
      }
      out(array('total' => $tot, 'byClass' => (object)$by, 'now' => now_ms()));
    }
    if ($sub === '' && $method === 'POST') {
      require_active($u);
      $txt = kabar_clean(prop($body, 'body', ''), 3000); if ($txt === '') bad(400, 'Tulis isinya dulu.');
      $par = (int)prop($body, 'parentId', 0); $made = array();
      if ($par) {
        $p = one('SELECT * FROM class_posts WHERE tenant_id = ? AND id = ? AND parent_id = 0', array($tid, $par)); if (!$p) bad(404, 'Utas tidak ditemukan.');
        $made[] = kabar_add($tid, $p['class_id'], $p['item_id'], $par, 'guru', $u['id'], $u['name'], $txt);
      } else {
        $cids = array_values(array_unique(array_map('clean_id', (array)prop($body, 'classIds', array()))));
        if (!$cids) bad(400, 'Pilih minimal satu kelas.'); if (count($cids) > 40) $cids = array_slice($cids, 0, 40);
        foreach ($cids as $cid) if ($clsOk($cid)) $made[] = kabar_add($tid, $cid, '', 0, 'guru', $u['id'], $u['name'], $txt, prop($body, 'announce') ? 1 : 0, prop($body, 'pinned') ? 1 : 0);
        if (!$made) bad(404, 'Kelas tidak ditemukan.');
      }
      out(array('ok' => true, 'ids' => $made));
    }
    if ($sub !== '' && $method === 'POST') {
      require_active($u);
      $r = one('SELECT * FROM class_posts WHERE tenant_id = ? AND id = ?', array($tid, (int)$sub)); if (!$r) bad(404, 'Tulisan tidak ditemukan.');
      $mineOrStudent = $r['author_type'] === 'siswa' || (string)$r['author_id'] === (string)$u['id'] || $u['role'] === 'admin';
      $a = (string)prop($body, 'act', '');
      if ($a === 'pin' || $a === 'unpin') { if ((int)$r['parent_id']) bad(400, 'Hanya utas utama yang bisa disematkan.'); q('UPDATE class_posts SET pinned = ? WHERE id = ?', array($a === 'pin' ? 1 : 0, $r['id'])); }
      elseif ($a === 'hide' || $a === 'show') q('UPDATE class_posts SET hidden = ? WHERE id = ?', array($a === 'hide' ? 1 : 0, $r['id']));
      elseif ($a === 'edit') {
        if ($r['author_type'] !== 'guru' || (string)$r['author_id'] !== (string)$u['id']) bad(403, 'Hanya penulisnya yang bisa mengubah.');
        $txt = kabar_clean(prop($body, 'body', ''), 3000); if ($txt === '') bad(400, 'Isi tidak boleh kosong.');
        q('UPDATE class_posts SET body = ?, edited_ms = ? WHERE id = ?', array($txt, now_ms(), $r['id']));
      } elseif ($a === 'hapus') {
        if (!$mineOrStudent) bad(403, 'Tulisan guru lain hanya bisa dihapus oleh admin sekolah.');
        q('DELETE FROM class_posts WHERE tenant_id = ? AND (id = ? OR parent_id = ?)', array($tid, $r['id'], $r['id']));
      } else bad(400, 'Aksi tidak dikenal.');
      out(array('ok' => true));
    }
    bad(404, 'Tidak ditemukan.');
  }
  // kode kelas untuk siswa
  if ($act === 'kode-kelas' && $method === 'POST') {
    require_active($u);
    $cid = clean_id(prop($body, 'classId')); $c = lms_doc($tid, 'classes', $cid); if (!$c) bad(404, 'Kelas tidak ditemukan.');
    if (!prop($c, 'lmsCode') || prop($body, 'reset')) {
      $c->lmsCode = lms_new_code();
      q("UPDATE docs SET data = ? WHERE tenant_id = ? AND kind = 'classes' AND id = ?", array(jenc($c), $tid, $cid));
      if (prop($body, 'reset')) q('DELETE FROM lms_sessions WHERE tenant_id = ? AND class_id = ?', array($tid, $cid));
    }
    out(array('code' => $c->lmsCode));
  }
  // ringkasan semua item: berapa yang sudah membaca / mengumpulkan
  if ($act === 'ringkasan' && $method === 'GET') {
    $sub = array(); foreach (rows('SELECT item_id, COUNT(DISTINCT student_id) n FROM lms_work WHERE tenant_id = ? AND submitted_at IS NOT NULL GROUP BY item_id', array($tid)) as $r) $sub[$r['item_id']] = (int)$r['n'];
    $vw = array(); foreach (rows('SELECT item_id, COUNT(*) n FROM lms_views WHERE tenant_id = ? GROUP BY item_id', array($tid)) as $r) $vw[$r['item_id']] = (int)$r['n'];
    $on = array(); foreach (rows('SELECT class_id, COUNT(DISTINCT student_id) n FROM lms_sessions WHERE tenant_id = ? AND last_seen > NOW() - INTERVAL 30 DAY GROUP BY class_id', array($tid)) as $r) $on[$r['class_id']] = (int)$r['n'];
    out(array('submitted' => (object)$sub, 'viewed' => (object)$vw, 'activeStudents' => (object)$on));
  }
  // hasil satu item
  if ($act === 'hasil' && isset($seg[2]) && $method === 'GET') {
    $it = lms_doc($tid, 'lmsItems', clean_id($seg[2])); if (!$it) bad(404, 'Tidak ditemukan.');
    $rows = array();
    foreach ((array)prop($it, 'classIds', array()) as $cid) {
      $c = lms_doc($tid, 'classes', $cid); if (!$c) continue;
      $only = array_map('strval', (array)prop($it, 'studentIds', array()));
      foreach ((array)prop($c, 'students', array()) as $s) {
        if ($only && !in_array((string)$s->id, $only, true)) continue;
        $r = array('id' => $s->id, 'name' => prop($s, 'name', ''), 'cls' => prop($c, 'name', ''), 'classId' => $cid);
        if (prop($it, 'kind') === 'tugas') { $w = lms_work_summary($tid, $it->id, $s->id); $r['work'] = $w; }
        else { $v = one('SELECT viewed_at, done FROM lms_views WHERE tenant_id = ? AND item_id = ? AND student_id = ?', array($tid, $it->id, $s->id)); $r['viewed'] = $v ? $v['viewed_at'] : null; $r['done'] = $v ? (int)$v['done'] : 0; }
        $ls = one('SELECT MAX(last_seen) t FROM lms_sessions WHERE tenant_id = ? AND student_id = ?', array($tid, $s->id)); $r['lastSeen'] = $ls ? $ls['t'] : null;
        $rows[] = $r;
      }
    }
    out(array('rows' => $rows));
  }
  // jawaban seorang siswa (untuk guru)
  if ($act === 'jawaban' && $method === 'GET') {
    $it = lms_doc($tid, 'lmsItems', clean_id(isset($_GET['item']) ? $_GET['item'] : '')); if (!$it) bad(404, 'Tidak ditemukan.');
    $row = one('SELECT answers, result, score, submitted_at FROM lms_work WHERE tenant_id = ? AND item_id = ? AND student_id = ? AND attempt = ?', array($tid, $it->id, (string)(isset($_GET['student']) ? $_GET['student'] : ''), (int)(isset($_GET['attempt']) ? $_GET['attempt'] : 1)));
    if (!$row) bad(404, 'Belum ada jawaban.');
    out(array('answers' => json_decode((string)$row['answers']) ?: new stdClass(), 'result' => json_decode((string)$row['result']), 'score' => $row['score'] === null ? null : (float)$row['score'], 'at' => $row['submitted_at']));
  }
  // ulangi tugas seorang siswa
  if ($act === 'ulang' && $method === 'POST') {
    require_active($u);
    $it = lms_doc($tid, 'lmsItems', clean_id(prop($body, 'itemId'))); if (!$it) bad(404, 'Tidak ditemukan.');
    if (!$canItem($it)) bad(403, 'Tugas ini dibuat guru lain.');
    q('DELETE FROM lms_work WHERE tenant_id = ? AND item_id = ? AND student_id = ?', array($tid, $it->id, (string)prop($body, 'studentId', '')));
    out(array('ok' => true));
  }
  bad(404, 'Tidak ditemukan.');
}
