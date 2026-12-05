<?php
/* Statistik pemakaian untuk Pemilik platform (v5.39) — hanya angka agregat, tanpa isi data guru/murid. */

function stat_count($sql, $p = array()) { $r = one($sql, $p); return $r ? (int)array_values($r)[0] : 0; }

function stat_route($route, $seg, $method, $body) {
  if ($route !== 'owner/statistik' || $method !== 'GET') return;
  $u = auth(); super_only($u);
  $d30 = date('Y-m-d H:i:s', time() - 30 * 86400); $d7 = date('Y-m-d H:i:s', time() - 7 * 86400); $ms30 = (int)((time() - 30 * 86400) * 1000);

  // pelanggan & status
  $status = array('trial' => 0, 'active' => 0, 'expired' => 0, 'suspended' => 0, 'unlimited' => 0); $total = 0; $tenants = array();
  foreach (rows("SELECT * FROM tenants WHERE kind <> 'arsip'") as $t) { $i = tenant_info($t); $status[$i['status']] = (isset($status[$i['status']]) ? $status[$i['status']] : 0) + 1; $total++; $tenants[(int)$t['id']] = array($t, $i); }
  $paid = stat_count("SELECT COUNT(DISTINCT tenant_id) FROM payments WHERE status = 'approved'");

  // pendaftaran 30 hari
  $signup = array(); for ($k = 29; $k >= 0; $k--) $signup[date('Y-m-d', time() - $k * 86400)] = 0;
  foreach (rows("SELECT DATE(created_at) d, COUNT(*) n FROM tenants WHERE created_at >= ? AND kind <> 'arsip' GROUP BY DATE(created_at)", array(date('Y-m-d 00:00:00', time() - 29 * 86400))) as $r) if (isset($signup[$r['d']])) $signup[$r['d']] = (int)$r['n'];
  // guru aktif per hari (ada perubahan data) 30 hari
  $daily = $signup; foreach ($daily as $k => $v) $daily[$k] = 0;
  foreach (rows('SELECT DATE(updated_at) d, COUNT(DISTINCT tenant_id) n FROM docs WHERE updated_at >= ? GROUP BY DATE(updated_at)', array(date('Y-m-d 00:00:00', time() - 29 * 86400))) as $r) if (isset($daily[$r['d']])) $daily[$r['d']] = (int)$r['n'];

  // pendapatan 12 bulan
  $rev = array(); for ($k = 11; $k >= 0; $k--) $rev[date('Y-m', strtotime(date('Y-m-01') . " -$k months"))] = 0;
  foreach (rows("SELECT DATE_FORMAT(COALESCE(decided_at, created_at), '%Y-%m') m, SUM(amount) s FROM payments WHERE status = 'approved' AND COALESCE(decided_at, created_at) >= ? GROUP BY m", array(date('Y-m-01', strtotime('-11 months')) . ' 00:00:00')) as $r) if (isset($rev[$r['m']])) $rev[$r['m']] = (int)$r['s'];

  // pemakaian fitur 30 hari
  $kinds = array(); foreach (rows('SELECT kind, COUNT(*) n, SUM(updated_at >= ?) r FROM docs GROUP BY kind', array($d30)) as $r) $kinds[$r['kind']] = array((int)$r['n'], (int)$r['r']);
  $kv = function ($k, $i) use ($kinds) { return isset($kinds[$k]) ? $kinds[$k][$i] : 0; };
  $games = rows('SELECT data, (SELECT COUNT(*) FROM game_players gp WHERE gp.game_id = g.id) p FROM games g WHERE created_at >= ?', array($d30));
  $nExam = 0; $nKuis = 0; $nPlayers = 0;
  foreach ($games as $g) { $o = json_decode($g['data'], true); $ex = is_array($o) && isset($o['settings']['mode']) && $o['settings']['mode'] === 'exam'; if ($ex) $nExam++; else $nKuis++; $nPlayers += (int)$g['p']; }
  $feat = array(
    array('📝', 'Asesmen dibuat/diubah', $kv('assessments', 1), $kv('assessments', 0)),
    array('📚', 'Paket soal dibuat/diubah', $kv('questionSets', 1), $kv('questionSets', 0)),
    array('🖥️', 'Ujian online dibuka', $nExam, stat_count('SELECT COUNT(*) FROM games')),
    array('🎮', 'Kuis seru dimainkan', $nKuis, null),
    array('🧑‍🎓', 'Murid ikut ujian/kuis', $nPlayers, null),
    array('🏫', 'Materi/tugas kelas online', $kv('lmsItems', 1), $kv('lmsItems', 0)),
    array('🗓️', 'Hari presensi dicatat', $kv('presensi', 1), $kv('presensi', 0)),
    array('📓', 'Jurnal mengajar', $kv('jurnal', 1), $kv('jurnal', 0)),
    array('📅', 'Jadwal ujian', $kv('jadwal', 1), $kv('jadwal', 0)),
    array('🌱', 'Projek P5/Kokurikuler', $kv('projek', 1), $kv('projek', 0)),
  );
  if (has_table(db(), 'ai_usage')) $feat[] = array('✨', 'Permintaan AI Asisten', stat_count('SELECT COUNT(*) FROM ai_usage WHERE at_ms >= ?', array($ms30)), stat_count('SELECT COUNT(*) FROM ai_usage'));
  if (has_table(db(), 'certificates')) $feat[] = array('🏅', 'Sertifikat diterbitkan', stat_count('SELECT COUNT(*) FROM certificates WHERE created_ms >= ?', array($ms30)), stat_count('SELECT COUNT(*) FROM certificates'));
  if (has_table(db(), 'class_posts')) $feat[] = array('📢', 'Pengumuman & diskusi', stat_count('SELECT COUNT(*) FROM class_posts WHERE at_ms >= ?', array($ms30)), stat_count('SELECT COUNT(*) FROM class_posts'));
  if (has_table(db(), 'parent_links')) $feat[] = array('👨‍👩‍👧', 'Tautan portal orang tua', null, stat_count('SELECT COUNT(*) FROM parent_links'));
  $out = array(); foreach ($feat as $f) $out[] = array('ic' => $f[0], 'label' => $f[1], 'd30' => $f[2], 'total' => $f[3]);

  // murid terdaftar
  $students = 0; foreach (rows("SELECT data FROM docs WHERE kind = 'classes'") as $r) { $o = json_decode($r['data']); if ($o) $students += count((array)prop($o, 'students', array())); }

  // guru paling aktif 30 hari
  $top = array();
  foreach (rows('SELECT tenant_id, COUNT(*) n, MAX(updated_at) last FROM docs WHERE updated_at >= ? GROUP BY tenant_id ORDER BY n DESC LIMIT 10', array($d30)) as $r) {
    $tid = (int)$r['tenant_id']; if (!isset($tenants[$tid])) continue; list($t, $i) = $tenants[$tid];
    $top[] = array('id' => $tid, 'name' => $t['name'], 'school' => $t['school'], 'changes' => (int)$r['n'], 'last' => date('c', strtotime($r['last'])), 'status' => $i['status'], 'active' => $i['active']);
  }
  // akan berakhir 14 hari (untuk ditindaklanjuti)
  $soon = array();
  foreach ($tenants as $tid => $x) { list($t, $i) = $x; if ($i['active'] && $i['daysLeft'] !== null && $i['daysLeft'] <= 14 && empty($i['group']['via'])) $soon[] = array('id' => $tid, 'name' => $t['name'], 'school' => $t['school'], 'status' => $i['status'], 'daysLeft' => $i['daysLeft'], 'phone' => (string)$t['contact_phone'], 'email' => (string)$t['contact_email']); }
  usort($soon, function ($a, $b) { return $a['daysLeft'] - $b['daysLeft']; });

  out(array(
    'kpi' => array('tenants' => $total, 'paid' => $paid, 'conversion' => $total ? round($paid / $total * 100, 1) : 0, 'active7' => stat_count('SELECT COUNT(DISTINCT tenant_id) FROM docs WHERE updated_at >= ?', array($d7)),
      'active30' => stat_count('SELECT COUNT(DISTINCT tenant_id) FROM docs WHERE updated_at >= ?', array($d30)), 'signup30' => array_sum($signup), 'students' => $students,
      'revenue30' => stat_count("SELECT COALESCE(SUM(amount),0) FROM payments WHERE status = 'approved' AND COALESCE(decided_at, created_at) >= ?", array($d30))),
    'status' => $status, 'signup' => $signup, 'daily' => $daily, 'revenue' => $rev, 'features' => $out, 'top' => $top, 'soon' => array_slice($soon, 0, 30)
  ));
}
