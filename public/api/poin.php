<?php
/*
 * Poin, lencana & papan juara siswa.
 * Poin dihitung ulang dari data yang sudah ada (tugas, materi, nilai, kehadiran, diskusi) + poin bonus dari guru,
 * jadi tidak ada data lama yang berubah dan perhitungan selalu konsisten.
 */

function poin_ready() { if (!has_table(db(), 'student_points')) migrate(); }
function poin_score_num($v) {
  if (is_object($v) || is_array($v)) { $v = (object)$v; $v = is_numeric(prop($v, 'final')) ? $v->final : prop($v, 'score'); }
  return is_numeric($v) ? (float)$v : null;
}
/** rentang tanggal semester berjalan dari pengaturan */
function poin_semester($set) {
  $y = (int)substr((string)prop($set, 'tahunAjaran', date('Y')), 0, 4) ?: (int)date('Y'); $gen = prop($set, 'semester') === 'genap';
  return $gen ? array(($y + 1) . '-01-01', ($y + 1) . '-06-30') : array($y . '-07-01', $y . '-12-31');
}
function poin_levels() {
  return array(array(0, 'Pemula', '🌱'), array(60, 'Penjelajah', '🧭'), array(150, 'Pejuang Ilmu', '⚔️'), array(300, 'Bintang', '⭐'), array(500, 'Juara', '🏆'), array(800, 'Legenda', '👑'));
}
function poin_level($p) {
  $L = poin_levels(); $i = 0; foreach ($L as $k => $l) if ($p >= $l[0]) $i = $k;
  $next = isset($L[$i + 1]) ? $L[$i + 1][0] : null;
  return array('no' => $i + 1, 'name' => $L[$i][1], 'icon' => $L[$i][2], 'min' => $L[$i][0], 'next' => $next, 'nextName' => $next !== null ? $L[$i + 1][1] : null);
}
/** daftar lencana: kunci → [ikon, nama, cara mendapatkan] */
function poin_badges() {
  return array(
    'mulai' => array('🚀', 'Langkah Pertama', 'Kumpulkan tugas pertamamu'),
    'rajin' => array('🔥', 'Rajin Banget', 'Kumpulkan 10 tugas'),
    'tepat' => array('⏰', 'Tepat Waktu', 'Kumpulkan 5 tugas sebelum batas waktu'),
    'sempurna' => array('🎯', 'Nilai Sempurna', 'Dapat nilai 100 di tugas atau penilaian'),
    'bintang' => array('⭐', 'Bintang Kelas', 'Rata-rata nilai 90 ke atas (minimal 3 nilai)'),
    'gigih' => array('🧠', 'Pantang Menyerah', 'Mengulang tugas dan nilainya naik'),
    'kutu' => array('📚', 'Kutu Buku', 'Selesai mempelajari 5 materi'),
    'tanya' => array('💬', 'Aktif Bertanya', 'Menulis 5 pertanyaan/balasan di diskusi'),
    'hadir' => array('🙌', 'Selalu Hadir', 'Hadir 20 hari tanpa alpa'),
    'juara' => array('🏆', 'Juara Kelas', 'Peringkat 1 poin di kelas'),
    'apresiasi' => array('💖', 'Apresiasi Guru', 'Mendapat poin bonus dari guru'),
  );
}
/** hitung poin semua murid satu kelas → [sid => [...]] terurut peringkat */
function poin_kelas($tid, $cid) {
  $c = lms_doc($tid, 'classes', $cid); if (!$c) return array();
  $set = lms_doc($tid, 'settings', 'main');
  $S = array();
  foreach ((array)prop($c, 'students', array()) as $m) $S[(string)$m->id] = array('id' => (string)$m->id, 'name' => prop($m, 'name', ''),
    'tugas' => 0, 'tepat' => 0, 'tugasPts' => 0, 'materi' => 0, 'materiPts' => 0, 'nilai' => array(), 'nilaiPts' => 0, 'post' => 0, 'postPts' => 0,
    'hadir' => 0, 'alpa' => 0, 'bonus' => 0, 'gigih' => false, 'sempurna' => false);
  if (!$S) return array();
  $ids = array_keys($S);
  // item Kelas Online kelas ini
  $items = array(); foreach (rows("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'lmsItems'", array($tid)) as $r) { $it = json_decode($r['data']); if ($it && prop($it, 'published') && in_array($cid, (array)prop($it, 'classIds', array()), true)) $items[$it->id] = $it; }
  if ($items && has_table(db(), 'lms_work')) {
    $ph = implode(',', array_fill(0, count($items), '?'));
    $agg = array();
    foreach (rows("SELECT item_id, student_id, attempt, score, submitted_at FROM lms_work WHERE tenant_id = ? AND submitted_at IS NOT NULL AND item_id IN ($ph) ORDER BY attempt", array_merge(array($tid), array_keys($items))) as $w) {
      $sid = (string)$w['student_id']; if (!isset($S[$sid])) continue; $k = $w['item_id'] . '|' . $sid;
      if (!isset($agg[$k])) $agg[$k] = array('item' => $w['item_id'], 'sid' => $sid, 'first' => $w['score'], 'best' => $w['score'], 'at' => $w['submitted_at'], 'n' => 0);
      $agg[$k]['n']++; if ($w['score'] !== null && ($agg[$k]['best'] === null || (float)$w['score'] > (float)$agg[$k]['best'])) $agg[$k]['best'] = $w['score'];
    }
    foreach ($agg as $a) {
      $x = &$S[$a['sid']]; $it = $items[$a['item']]; $best = $a['best'] === null ? null : (float)$a['best'];
      $x['tugas']++; $p = 10 + ($best !== null ? (int)round($best / 10) : 5);
      $due = prop($it, 'due'); if ($due && strtotime($due) && strtotime($a['at']) <= strtotime($due)) { $x['tepat']++; $p += 3; }
      $x['tugasPts'] += $p;
      if ($best !== null) { $x['nilai'][] = $best; if ($best >= 100) $x['sempurna'] = true; }
      if ($a['n'] > 1 && $a['first'] !== null && $best !== null && $best > (float)$a['first']) $x['gigih'] = true;
      unset($x);
    }
    foreach (rows("SELECT item_id, student_id, done FROM lms_views WHERE tenant_id = ? AND item_id IN ($ph)", array_merge(array($tid), array_keys($items))) as $v) {
      $sid = (string)$v['student_id']; if (!isset($S[$sid]) || prop($items[$v['item_id']], 'kind') !== 'materi') continue;
      if ((int)$v['done']) { $S[$sid]['materi']++; $S[$sid]['materiPts'] += 5; } else $S[$sid]['materiPts'] += 2;
    }
  }
  // nilai penilaian kelas ini
  $aids = array(); foreach (rows("SELECT id, data FROM docs WHERE tenant_id = ? AND kind = 'assessments'", array($tid)) as $r) { $a = json_decode($r['data']); if ($a && (string)prop($a, 'classId') === $cid) $aids[] = $r['id']; }
  if ($aids) { $ph = implode(',', array_fill(0, count($aids), '?'));
    foreach (rows("SELECT student_id, value FROM scores WHERE tenant_id = ? AND assessment_id IN ($ph)", array_merge(array($tid), $aids)) as $r) {
      $sid = (string)$r['student_id']; if (!isset($S[$sid])) continue; $v = poin_score_num(json_decode($r['value'])); if ($v === null) continue;
      $S[$sid]['nilai'][] = $v; $S[$sid]['nilaiPts'] += (int)round(max(0, min(100, $v)) / 10); if ($v >= 100) $S[$sid]['sempurna'] = true;
    } }
  // kehadiran semester berjalan
  list($from, $to) = poin_semester($set);
  foreach (rows("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'presensi'", array($tid)) as $r) {
    $d = json_decode($r['data']); if (!$d || (string)prop($d, 'classId') !== $cid) continue; $dt = (string)prop($d, 'date'); if ($dt < $from || $dt > $to) continue;
    foreach ((array)prop($d, 'marks', array()) as $sid => $mk) { if (!isset($S[$sid])) continue; if ($mk === 'H') $S[$sid]['hadir']++; elseif ($mk === 'A') $S[$sid]['alpa']++; }
  }
  // diskusi (maks 30 poin)
  if (has_table(db(), 'class_posts')) foreach (rows("SELECT author_id, COUNT(*) n FROM class_posts WHERE tenant_id = ? AND class_id = ? AND author_type = 'siswa' AND hidden = 0 GROUP BY author_id", array($tid, $cid)) as $r)
    if (isset($S[(string)$r['author_id']])) { $S[(string)$r['author_id']]['post'] = (int)$r['n']; $S[(string)$r['author_id']]['postPts'] = min(30, 2 * (int)$r['n']); }
  // bonus guru
  if (has_table(db(), 'student_points')) foreach (rows('SELECT student_id, SUM(pts) p FROM student_points WHERE tenant_id = ? AND class_id = ? GROUP BY student_id', array($tid, $cid)) as $r)
    if (isset($S[(string)$r['student_id']])) $S[(string)$r['student_id']]['bonus'] = (int)$r['p'];
  // total, lencana, peringkat
  $B = poin_badges();
  foreach ($S as &$x) {
    $x['total'] = max(0, $x['tugasPts'] + $x['materiPts'] + $x['nilaiPts'] + $x['postPts'] + $x['hadir'] + $x['bonus']);
    $avg = $x['nilai'] ? array_sum($x['nilai']) / count($x['nilai']) : null; $x['rata'] = $avg === null ? null : round($avg, 1);
    $b = array();
    if ($x['tugas'] >= 1) $b[] = 'mulai'; if ($x['tugas'] >= 10) $b[] = 'rajin'; if ($x['tepat'] >= 5) $b[] = 'tepat';
    if ($x['sempurna']) $b[] = 'sempurna'; if ($avg !== null && count($x['nilai']) >= 3 && $avg >= 90) $b[] = 'bintang'; if ($x['gigih']) $b[] = 'gigih';
    if ($x['materi'] >= 5) $b[] = 'kutu'; if ($x['post'] >= 5) $b[] = 'tanya'; if ($x['hadir'] >= 20 && !$x['alpa']) $b[] = 'hadir'; if ($x['bonus'] > 0) $b[] = 'apresiasi';
    $x['badges'] = $b; unset($x['nilai'], $x['sempurna'], $x['gigih']);
  }
  unset($x);
  uasort($S, function ($a, $b) { return ($b['total'] - $a['total']) ?: strcmp($a['name'], $b['name']); });
  $rank = 0; $prev = null; $i = 0;
  foreach ($S as &$x) { $i++; if ($x['total'] !== $prev) { $rank = $i; $prev = $x['total']; } $x['rank'] = $rank; if ($rank === 1 && $x['total'] > 0) $x['badges'][] = 'juara'; $x['level'] = poin_level($x['total']); }
  unset($x);
  return $S;
}
/** bentuk ringkas untuk siswa / orang tua */
function poin_public($x) {
  $B = poin_badges(); $all = array();
  foreach ($B as $k => $b) $all[] = array('key' => $k, 'icon' => $b[0], 'name' => $b[1], 'how' => $b[2], 'got' => in_array($k, $x['badges'], true));
  return array('total' => $x['total'], 'rank' => $x['rank'], 'level' => $x['level'], 'badges' => $all,
    'rincian' => array(array('📝', 'Tugas dikumpulkan', $x['tugasPts']), array('📘', 'Materi dipelajari', $x['materiPts']), array('📊', 'Nilai penilaian', $x['nilaiPts']),
      array('🗓️', 'Kehadiran', $x['hadir']), array('💬', 'Diskusi', $x['postPts']), array('💖', 'Bonus guru', $x['bonus'])));
}
