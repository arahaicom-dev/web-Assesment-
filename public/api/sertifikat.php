<?php
/* Sertifikat & Piagam (v5.37): diterbitkan guru, setiap lembar punya kode unik + QR.
 * Siapa pun yang memindai QR bisa memeriksa keasliannya di halaman cek.html (tanpa login). */

function cert_ready() { if (!has_table(db(), 'certificates')) migrate(); }
function cert_code() {
  $a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  do { $c = ''; for ($i = 0; $i < 8; $i++) $c .= $a[random_int(0, 31)]; $c = substr($c, 0, 4) . '-' . substr($c, 4); }
  while (one('SELECT code FROM certificates WHERE code = ?', array($c)));
  return $c;
}
function cert_school($tid) {
  $st = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'settings' AND id = 'main'", array($tid));
  $o = $st ? json_decode($st['data']) : null;
  $k = $o ? prop($o, 'kartu') : null;
  return array('school' => $o ? (string)prop($o, 'schoolName', '') : '', 'logo' => $k ? (string)prop($k, 'logo', '') : '');
}
function cert_row($r, $withSchool) {
  $d = json_decode((string)$r['data'], true); if (!is_array($d)) $d = array();
  $o = array('code' => $r['code'], 'batch' => $r['batch'], 'recipient' => $r['recipient'], 'className' => $r['class_name'], 'studentId' => $r['student_id'], 'title' => $r['title'], 'predikat' => $r['predikat'],
    'body' => (string)$r['body'], 'date' => $r['issued_on'], 'design' => $d, 'revoked' => (int)$r['revoked'] === 1, 'created' => (int)$r['created_ms']);
  if ($withSchool) $o = array_merge($o, cert_school((int)$r['tenant_id']));
  return $o;
}
/** Sertifikat milik satu murid (untuk portal murid & orang tua). */
function cert_of_student($tid, $sid) {
  if (!has_table(db(), 'certificates')) return array();
  $out = array();
  foreach (rows('SELECT code, title, predikat, issued_on FROM certificates WHERE tenant_id = ? AND student_id = ? AND revoked = 0 ORDER BY created_ms DESC LIMIT 30', array($tid, $sid)) as $r)
    $out[] = array('code' => $r['code'], 'title' => $r['title'], 'predikat' => $r['predikat'], 'date' => $r['issued_on']);
  return $out;
}

function cert_route($route, $seg, $method, $body) {
  if (!$seg || ($seg[0] !== 'sertifikat' && !($seg[0] === 'public' && isset($seg[1]) && $seg[1] === 'sertifikat'))) return;
  cert_ready();

  /* ---- verifikasi publik ---- */
  if ($seg[0] === 'public') {
    $code = strtoupper(preg_replace('/[^A-Za-z0-9-]/', '', isset($seg[2]) ? $seg[2] : ''));
    if (strlen($code) === 8) $code = substr($code, 0, 4) . '-' . substr($code, 4);
    $r = $code !== '' ? one('SELECT * FROM certificates WHERE code = ?', array($code)) : null;
    if (!$r) bad(404, 'Kode sertifikat tidak terdaftar.');
    $o = cert_row($r, true); unset($o['studentId'], $o['batch']);
    out(array('certificate' => $o));
  }

  $u = auth(); $tid = tenant_of($u);

  if ($route === 'sertifikat' && $method === 'GET') {
    $list = rows('SELECT batch, MAX(title) title, MAX(predikat) predikat, MAX(issued_on) issued_on, MAX(created_ms) created_ms, COUNT(*) n, SUM(revoked) rv, MAX(created_by) by_id FROM certificates WHERE tenant_id = ? GROUP BY batch ORDER BY created_ms DESC LIMIT 200', array($tid));
    $names = array(); foreach (rows('SELECT id, name FROM users WHERE tenant_id = ?', array($tid)) as $x) $names[(int)$x['id']] = $x['name'];
    $out = array(); foreach ($list as $b) $out[] = array('batch' => $b['batch'], 'title' => $b['title'], 'date' => $b['issued_on'], 'created' => (int)$b['created_ms'], 'count' => (int)$b['n'], 'revoked' => (int)$b['rv'], 'by' => isset($names[(int)$b['by_id']]) ? $names[(int)$b['by_id']] : '');
    out(array('batches' => $out));
  }

  if ($route === 'sertifikat' && $method === 'POST') {
    require_active($u);
    $title = str_cut(trim((string)prop($body, 'title', '')), 190); if ($title === '') bad(400, 'Isi nama kegiatan/judul sertifikat.');
    $txt = str_cut(trim((string)prop($body, 'body', '')), 1000);
    $date = (string)prop($body, 'date', ''); if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) $date = date('Y-m-d');
    $dz = prop($body, 'design'); $design = array();
    foreach (array('jenis' => 40, 'theme' => 20, 'kota' => 80, 'sub' => 160) as $k => $mx) $design[$k] = str_cut(trim((string)prop($dz, $k, '')), $mx);
    $design['signers'] = array();
    foreach (array_slice((array)prop($dz, 'signers', array()), 0, 2) as $sg) $design['signers'][] = array('role' => str_cut((string)prop($sg, 'role', ''), 80), 'name' => str_cut((string)prop($sg, 'name', ''), 120), 'nip' => str_cut((string)prop($sg, 'nip', ''), 40));
    $items = array_slice((array)prop($body, 'items', array()), 0, 300);
    $batch = 'b' . bin2hex(random_bytes(6)); $now = now_ms(); $made = array();
    $pdo = db(); $pdo->beginTransaction();
    try {
      foreach ($items as $it) {
        $nm = str_cut(trim((string)prop($it, 'name', '')), 150); if ($nm === '') continue;
        $code = cert_code(); $sid = clean_id(prop($it, 'studentId')); $pred = str_cut(trim((string)prop($it, 'predikat', '')), 150);
        q('INSERT INTO certificates (code, tenant_id, batch, recipient, class_name, student_id, title, predikat, body, issued_on, data, created_by, created_ms) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
          array($code, $tid, $batch, $nm, str_cut((string)prop($it, 'className', ''), 80), $sid ? (string)$sid : null, $title, $pred, $txt, $date, jenc($design), (int)$u['id'], $now));
        $made[] = $code;
      }
      if (!$made) { $pdo->rollBack(); bad(400, 'Pilih minimal satu penerima.'); }
      $pdo->commit();
    } catch (Exception $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    $rows = array(); foreach (rows('SELECT * FROM certificates WHERE batch = ? ORDER BY recipient', array($batch)) as $r) $rows[] = cert_row($r, false);
    out(array('batch' => $batch, 'certificates' => $rows));
  }

  if ($seg[0] === 'sertifikat' && isset($seg[1]) && $seg[1] === 'batch' && isset($seg[2])) {
    $b = preg_replace('/[^a-z0-9]/', '', $seg[2]);
    if ($method === 'GET') { $rows = array(); foreach (rows('SELECT * FROM certificates WHERE tenant_id = ? AND batch = ? ORDER BY recipient', array($tid, $b)) as $r) $rows[] = cert_row($r, false); if (!$rows) bad(404, 'Tidak ditemukan.'); out(array('certificates' => $rows)); }
    if ($method === 'POST') { // cabut / pulihkan seluruh kelompok
      $rv = prop($body, 'revoked') ? 1 : 0; q('UPDATE certificates SET revoked = ? WHERE tenant_id = ? AND batch = ?', array($rv, $tid, $b)); out(array('ok' => true));
    }
  }
  if ($seg[0] === 'sertifikat' && isset($seg[1]) && isset($seg[2]) && $seg[2] === 'cabut' && $method === 'POST') {
    $code = strtoupper(preg_replace('/[^A-Za-z0-9-]/', '', $seg[1]));
    q('UPDATE certificates SET revoked = ? WHERE tenant_id = ? AND code = ?', array(prop($body, 'revoked') ? 1 : 0, $tid, $code)); out(array('ok' => true));
  }
  bad(404, 'Tidak ditemukan.');
}

/** Jadwal ujian mendatang untuk satu kelas (portal murid & orang tua). */
function jadwal_for_class($tid, $cid, $days = 60) {
  $today = date('Y-m-d'); $lim = date('Y-m-d', time() + $days * 86400); $subs = null; $out = array();
  foreach (rows("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'jadwal'", array($tid)) as $r) {
    $j = json_decode($r['data']); if (!$j) continue;
    $d = (string)prop($j, 'date', ''); if ($d < $today || $d > $lim) continue;
    $cs = array_map('strval', (array)prop($j, 'classIds', array())); if ($cs && !in_array((string)$cid, $cs, true)) continue;
    if ($subs === null) { $subs = array(); foreach (rows("SELECT id, data FROM docs WHERE tenant_id = ? AND kind = 'subjects'", array($tid)) as $s) $subs[$s['id']] = prop(json_decode($s['data']), 'name', ''); }
    $sj = (string)prop($j, 'subjectId', '');
    $out[] = array('date' => $d, 'start' => (string)prop($j, 'start', ''), 'end' => (string)prop($j, 'end', ''), 'jenis' => (string)prop($j, 'jenis', ''), 'title' => (string)prop($j, 'title', ''),
      'mapel' => isset($subs[$sj]) ? $subs[$sj] : '', 'room' => (string)prop($j, 'room', ''), 'note' => (string)prop($j, 'note', ''));
  }
  usort($out, function ($a, $b) { return strcmp($a['date'] . $a['start'], $b['date'] . $b['start']); });
  return array_slice($out, 0, 20);
}
