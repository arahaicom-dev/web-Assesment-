<?php
/* Paket Sekolah (v5.38): satu pembayaran untuk banyak akun guru.
 * Koordinator (yang membayar) mendapat kode gabung; guru lain memasukkan kode itu di menu Langganan.
 * Data setiap guru tetap terpisah — koordinator hanya melihat ringkasan (jumlah kelas, asesmen, aktivitas). */

function grup_ready() { if (!has_table(db(), 'school_groups') || !has_column(db(), 'tenants', 'group_id') || !has_column(db(), 'payments', 'seats')) migrate(); }
function grup_code() {
  $a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  do { $c = 'SK'; for ($i = 0; $i < 6; $i++) $c .= $a[random_int(0, 31)]; } while (one('SELECT id FROM school_groups WHERE code = ?', array($c)));
  return $c;
}
function grup_of($t) {
  if (!is_array($t) || empty($t['group_id'])) return null;
  static $cache = array(); $g = (int)$t['group_id'];
  if (!array_key_exists($g, $cache)) $cache[$g] = one('SELECT * FROM school_groups WHERE id = ?', array($g));
  return $cache[$g];
}
function grup_active($g) { return $g && !(int)$g['suspended'] && ($g['paid_until'] === null || strtotime($g['paid_until']) >= time()); }
function grup_used($gid) { return (int)one('SELECT COUNT(*) n FROM tenants WHERE group_id = ?', array((int)$gid))['n']; }
function grup_public($g, $withCode) {
  $o = array('id' => (int)$g['id'], 'name' => $g['name'], 'seats' => (int)$g['seats'], 'used' => grup_used($g['id']), 'paidUntil' => $g['paid_until'] ? date('c', strtotime($g['paid_until'])) : null,
    'active' => grup_active($g), 'daysLeft' => $g['paid_until'] ? max(0, (int)ceil((strtotime($g['paid_until']) - time()) / 86400)) : null, 'ownerTenant' => (int)$g['owner_tid']);
  $ow = one('SELECT name FROM tenants WHERE id = ?', array((int)$g['owner_tid'])); $o['owner'] = $ow ? $ow['name'] : '';
  if ($withCode) $o['code'] = $g['code'];
  return $o;
}
/** dipanggil saat pembayaran paket sekolah disetujui */
function grup_apply_payment($p, $t) {
  $seats = (int)$p['seats']; $months = (int)$p['months'];
  $g = one('SELECT * FROM school_groups WHERE owner_tid = ? FOR UPDATE', array((int)$t['id']));
  if ($g) {
    $base = ($g['paid_until'] && strtotime($g['paid_until']) > time()) ? strtotime($g['paid_until']) : time();
    q('UPDATE school_groups SET paid_until = ?, seats = GREATEST(?, 1), plan_id = ? WHERE id = ?', array(date('Y-m-d H:i:s', strtotime('+' . $months . ' months', $base)), $seats, $p['plan_id'], $g['id']));
    $gid = (int)$g['id'];
  } else {
    $name = $t['school'] ?: $t['name'];
    q('INSERT INTO school_groups (owner_tid, name, code, seats, paid_until, plan_id, created_ms) VALUES (?,?,?,?,?,?,?)',
      array((int)$t['id'], str_cut($name, 200), grup_code(), max(1, $seats), date('Y-m-d H:i:s', strtotime('+' . $months . ' months')), $p['plan_id'], now_ms()));
    $gid = (int)db()->lastInsertId();
  }
  q('UPDATE tenants SET group_id = ? WHERE id = ?', array($gid, (int)$t['id']));
}

function grup_route($route, $seg, $method, $body) {
  if (!$seg || ($seg[0] !== 'grup' && $route !== 'owner/grup' && strpos($route, 'owner/grup/') !== 0)) return;
  grup_ready();

  /* ---- pemilik platform: daftar & atur paket sekolah ---- */
  if ($seg[0] === 'owner') {
    $u = auth(); if (empty($u['is_super'])) bad(403, 'Khusus pemilik aplikasi.');
    if ($route === 'owner/grup' && $method === 'GET') {
      $out = array(); foreach (rows('SELECT * FROM school_groups ORDER BY id DESC LIMIT 300') as $g) $out[] = grup_public($g, true) + array('suspended' => (int)$g['suspended'] === 1);
      out(array('groups' => $out));
    }
    if ($route === 'owner/grup' && $method === 'POST') { // buat / ubah manual (mis. kerja sama sekolah yang bayar langsung)
      $id = (int)prop($body, 'id', 0); $seats = max(1, min(1000, (int)prop($body, 'seats', 10)));
      $until = (string)prop($body, 'until', ''); $until = preg_match('/^\d{4}-\d{2}-\d{2}$/', $until) ? $until . ' 23:59:59' : null;
      $name = str_cut(trim((string)prop($body, 'name', '')), 200);
      if ($id) {
        q('UPDATE school_groups SET seats = ?, paid_until = ?, suspended = ?' . ($name !== '' ? ', name = ' . db()->quote($name) : '') . ' WHERE id = ?', array($seats, $until, prop($body, 'suspended') ? 1 : 0, $id));
        out(array('ok' => true));
      }
      $ot = (int)prop($body, 'ownerTenant', 0); $t = one('SELECT * FROM tenants WHERE id = ?', array($ot)); if (!$t) bad(400, 'Akun koordinator tidak ditemukan.');
      if (one('SELECT id FROM school_groups WHERE owner_tid = ?', array($ot))) bad(409, 'Akun ini sudah menjadi koordinator paket sekolah.');
      q('INSERT INTO school_groups (owner_tid, name, code, seats, paid_until, plan_id, created_ms) VALUES (?,?,?,?,?,?,?)', array($ot, $name !== '' ? $name : ($t['school'] ?: $t['name']), grup_code(), $seats, $until, 'manual', now_ms()));
      q('UPDATE tenants SET group_id = ? WHERE id = ?', array((int)db()->lastInsertId(), $ot));
      out(array('ok' => true));
    }
    bad(404, 'Tidak ditemukan.');
  }

  $u = auth(); $tid = tenant_of($u); $t = one('SELECT * FROM tenants WHERE id = ?', array($tid));
  $g = grup_of($t); $isOwner = $g && (int)$g['owner_tid'] === $tid;

  if ($route === 'grup' && $method === 'GET') {
    if (!$g) out(array('group' => null));
    $res = array('group' => grup_public($g, $isOwner), 'isOwner' => $isOwner);
    if ($isOwner) {
      $mem = array();
      foreach (rows('SELECT t.id, t.name, t.school, t.contact_email, t.kind, t.created_at FROM tenants t WHERE t.group_id = ? ORDER BY t.id = ? DESC, t.name', array((int)$g['id'], $tid)) as $m) {
        $mid = (int)$m['id']; $c = array();
        foreach (rows("SELECT kind, COUNT(*) n, MAX(updated_at) last FROM docs WHERE tenant_id = ? AND kind IN ('classes','assessments','questionSets','lmsItems','jurnal') GROUP BY kind", array($mid)) as $r) $c[$r['kind']] = $r;
        $last = null; foreach ($c as $r) if ($r['last'] && (!$last || $r['last'] > $last)) $last = $r['last'];
        $sn = array(); foreach (rows("SELECT id, data FROM docs WHERE tenant_id = ? AND kind = 'subjects'", array($mid)) as $r) { $o = json_decode($r['data']); if ($o) $sn[$r['id']] = (string)prop($o, 'name', ''); }
        $mp = array(); foreach (rows('SELECT mapel FROM users WHERE tenant_id = ?', array($mid)) as $x) foreach ((array)json_decode((string)$x['mapel'], true) as $s) if (is_string($s) && isset($sn[$s]) && $sn[$s] !== '') $mp[] = $sn[$s];
        if (!$mp) $mp = array_values(array_filter($sn));
        $nStud = 0; foreach (rows("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'classes'", array($mid)) as $r) { $o = json_decode($r['data']); $nStud += $o ? count((array)prop($o, 'students', array())) : 0; }
        $mem[] = array('id' => $mid, 'name' => $m['name'], 'email' => $m['contact_email'], 'mapel' => array_values(array_unique($mp)), 'owner' => $mid === $tid,
          'classes' => isset($c['classes']) ? (int)$c['classes']['n'] : 0, 'students' => $nStud, 'assessments' => isset($c['assessments']) ? (int)$c['assessments']['n'] : 0,
          'questionSets' => isset($c['questionSets']) ? (int)$c['questionSets']['n'] : 0, 'materi' => isset($c['lmsItems']) ? (int)$c['lmsItems']['n'] : 0, 'jurnal' => isset($c['jurnal']) ? (int)$c['jurnal']['n'] : 0,
          'lastActive' => $last ? date('c', strtotime($last)) : null, 'joined' => $m['created_at']);
      }
      $res['members'] = $mem;
    }
    out($res);
  }

  if ($route === 'grup/gabung' && $method === 'POST') {
    admin_only($u);
    $k = lock_key('grup'); if (is_locked($k, 10)) bad(429, 'Terlalu banyak percobaan. Tunggu 10 menit.');
    $code = preg_replace('/[^A-Z0-9]/', '', strtoupper((string)prop($body, 'code', '')));
    $ng = $code !== '' ? one('SELECT * FROM school_groups WHERE code = ?', array($code)) : null;
    if (!$ng) { add_fail($k); bad(400, 'Kode paket sekolah tidak ditemukan. Minta kode terbaru ke koordinator sekolah.'); }
    if ($g && (int)$g['id'] === (int)$ng['id']) out(array('ok' => true, 'group' => grup_public($ng, false)));
    if ($isOwner) bad(400, 'Anda koordinator paket sekolah lain, jadi tidak bisa bergabung ke paket lain.');
    if (!grup_active($ng)) bad(400, 'Paket sekolah ini sudah tidak aktif. Hubungi koordinator sekolah.');
    $pdo = db(); $pdo->beginTransaction();
    try {
      one('SELECT id FROM school_groups WHERE id = ? FOR UPDATE', array((int)$ng['id']));
      if (grup_used($ng['id']) >= (int)$ng['seats']) { $pdo->rollBack(); bad(400, 'Kuota guru pada paket sekolah ini sudah penuh (' . (int)$ng['seats'] . ' guru). Minta koordinator menambah kuota.'); }
      q('UPDATE tenants SET group_id = ? WHERE id = ?', array((int)$ng['id'], $tid));
      $pdo->commit();
    } catch (Exception $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    clear_fail($k);
    out(array('ok' => true, 'group' => grup_public($ng, false), 'subscription' => tenant_info($tid)));
  }
  if ($route === 'grup/keluar' && $method === 'POST') {
    admin_only($u); if (!$g) out(array('ok' => true)); if ($isOwner) bad(400, 'Koordinator tidak bisa keluar dari paketnya sendiri.');
    q('UPDATE tenants SET group_id = NULL WHERE id = ?', array($tid)); out(array('ok' => true, 'subscription' => tenant_info($tid)));
  }

  /* ---- khusus koordinator ---- */
  if (!$isOwner) bad(403, 'Khusus koordinator paket sekolah.');
  admin_only($u);
  if ($route === 'grup/keluarkan' && $method === 'POST') {
    $mid = (int)prop($body, 'tenantId', 0); if ($mid === $tid) bad(400, 'Tidak bisa mengeluarkan akun sendiri.');
    q('UPDATE tenants SET group_id = NULL WHERE id = ? AND group_id = ?', array($mid, (int)$g['id'])); out(array('ok' => true));
  }
  if ($route === 'grup/kode' && $method === 'POST') { $c = grup_code(); q('UPDATE school_groups SET code = ? WHERE id = ?', array($c, (int)$g['id'])); out(array('code' => $c)); }
  if ($route === 'grup/nama' && $method === 'POST') {
    $n = str_cut(trim((string)prop($body, 'name', '')), 200); if (strlen($n) < 3) bad(400, 'Nama sekolah terlalu pendek.');
    q('UPDATE school_groups SET name = ? WHERE id = ?', array($n, (int)$g['id'])); out(array('ok' => true));
  }
  bad(404, 'Tidak ditemukan.');
}
