<?php
/* Keamanan & jejak data (v5.42):
 * - Riwayat perubahan (audit log): siapa mengubah nilai, presensi, data rapor, kelas, atau menghapus data — kapan, dari perangkat apa, nilai lama → baru.
 * - Cadangan otomatis di server (mingguan + manual + sebelum pemulihan) dan pemulihan satu klik.
 * - Verifikasi dua langkah (aplikasi autentikator / TOTP + kode cadangan), daftar perangkat aktif, keluarkan perangkat.
 * Semua tabel/kolom baru bersifat tambahan; data lama tidak diubah. */

function sec_ready() {
  static $done = false; if ($done) return; $done = true;
  $pdo = db(); $e = ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
  if (!has_table($pdo, 'audit_log')) $pdo->exec("CREATE TABLE IF NOT EXISTS audit_log (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      tenant_id INT UNSIGNED NOT NULL,
      user_id INT UNSIGNED NOT NULL DEFAULT 0,
      user_name VARCHAR(150) NOT NULL DEFAULT '',
      at_ms BIGINT NOT NULL DEFAULT 0,
      kind VARCHAR(16) NOT NULL,
      act VARCHAR(16) NOT NULL DEFAULT 'ubah',
      target VARCHAR(64) NOT NULL DEFAULT '',
      label VARCHAR(200) NOT NULL DEFAULT '',
      cls VARCHAR(100) NOT NULL DEFAULT '',
      n INT NOT NULL DEFAULT 0,
      detail MEDIUMTEXT NULL,
      ip VARCHAR(45) NOT NULL DEFAULT '',
      dev VARCHAR(80) NOT NULL DEFAULT '',
      INDEX ta (tenant_id, at_ms),
      INDEX tt (tenant_id, target),
      INDEX tu (tenant_id, user_id, at_ms)
    )$e");
  if (!has_table($pdo, 'backups')) $pdo->exec("CREATE TABLE IF NOT EXISTS backups (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      tenant_id INT UNSIGNED NOT NULL,
      kind VARCHAR(12) NOT NULL DEFAULT 'manual',
      label VARCHAR(150) NOT NULL DEFAULT '',
      user_id INT UNSIGNED NOT NULL DEFAULT 0,
      user_name VARCHAR(150) NOT NULL DEFAULT '',
      created_ms BIGINT NOT NULL DEFAULT 0,
      n_docs INT NOT NULL DEFAULT 0,
      n_scores INT NOT NULL DEFAULT 0,
      size INT NOT NULL DEFAULT 0,
      data LONGBLOB NOT NULL,
      INDEX tk (tenant_id, kind, created_ms)
    )$e");
  if (!has_table($pdo, 'mfa_tickets')) $pdo->exec("CREATE TABLE IF NOT EXISTS mfa_tickets (
      hash CHAR(64) NOT NULL PRIMARY KEY,
      user_id INT UNSIGNED NOT NULL,
      expires INT NOT NULL,
      tries INT NOT NULL DEFAULT 0
    )$e");
  if (!has_table($pdo, 'mfa_trust')) $pdo->exec("CREATE TABLE IF NOT EXISTS mfa_trust (
      hash CHAR(64) NOT NULL PRIMARY KEY,
      user_id INT UNSIGNED NOT NULL,
      expires INT NOT NULL,
      INDEX (user_id)
    )$e");
  if (!has_column($pdo, 'sessions', 'last_ms')) $pdo->exec("ALTER TABLE sessions ADD created_ms BIGINT NOT NULL DEFAULT 0, ADD last_ms BIGINT NOT NULL DEFAULT 0, ADD ua VARCHAR(255) NOT NULL DEFAULT '', ADD ip VARCHAR(45) NOT NULL DEFAULT ''");
  if (!has_column($pdo, 'users', 'totp_on')) $pdo->exec("ALTER TABLE users ADD totp_secret VARCHAR(64) NULL, ADD totp_on TINYINT NOT NULL DEFAULT 0, ADD totp_codes TEXT NULL, ADD totp_last BIGINT NOT NULL DEFAULT 0");
}

/* ================= perangkat ================= */
function sec_ua() { return isset($_SERVER['HTTP_USER_AGENT']) ? substr((string)$_SERVER['HTTP_USER_AGENT'], 0, 255) : ''; }
/** "Chrome · Android" dari user-agent. */
function sec_device($ua) {
  $b = 'Peramban';
  if (preg_match('/Edg\//', $ua)) $b = 'Edge'; elseif (preg_match('/OPR\/|Opera/', $ua)) $b = 'Opera'; elseif (preg_match('/SamsungBrowser/', $ua)) $b = 'Samsung Internet';
  elseif (preg_match('/Firefox\//', $ua)) $b = 'Firefox'; elseif (preg_match('/Chrome\//', $ua)) $b = 'Chrome'; elseif (preg_match('/Safari\//', $ua)) $b = 'Safari';
  if (preg_match('/; wv\)/', $ua)) $b = 'Aplikasi';
  $o = 'Perangkat';
  if (preg_match('/Android/', $ua)) $o = 'Android'; elseif (preg_match('/iPhone|iPad|iPod/', $ua)) $o = 'iPhone/iPad'; elseif (preg_match('/Windows/', $ua)) $o = 'Windows';
  elseif (preg_match('/Macintosh|Mac OS/', $ua)) $o = 'Mac'; elseif (preg_match('/CrOS/', $ua)) $o = 'Chromebook'; elseif (preg_match('/Linux/', $ua)) $o = 'Linux';
  return $b . ' · ' . $o;
}
/** dipanggil new_session(): catat waktu, perangkat, alamat IP sesi baru */
function sec_session_meta($token) {
  try { sec_ready(); q('UPDATE sessions SET created_ms = ?, last_ms = ?, ua = ?, ip = ? WHERE token = ?', array(now_ms(), now_ms(), sec_ua(), substr(client_ip(), 0, 45), $token)); }
  catch (Exception $e) { log_error('sesi: ' . $e->getMessage()); }
}

/* ================= riwayat perubahan ================= */
function aud_val($v) {
  if ($v === null) return null;
  if (is_object($v) || is_array($v)) { $a = (array)$v;
    if (array_key_exists('score', $a) || array_key_exists('cat', $a)) {
      $sc = isset($a['score']) && $a['score'] !== '' ? $a['score'] : (isset($a['cat']) && $a['cat'] !== '' ? (string)$a['cat'] : null);
      if (isset($a['remedial']) && $a['remedial'] !== '' && $a['remedial'] !== null) return ($sc === null ? '–' : $sc) . ' (remedial ' . $a['remedial'] . ')';
      return $sc;
    } $s = jenc($v); return strlen($s) > 80 ? substr($s, 0, 77) . '…' : $s; }
  if (is_string($v)) return str_cut($v, 300);
  return $v;
}
/** Tambah satu catatan. Perubahan beruntun oleh orang yang sama pada data yang sama (≤10 menit) digabung jadi satu baris. */
function aud_add($tid, $u, $kind, $act, $target, $label, $cls, $changes, $extra = null) {
  try {
    sec_ready();
    $uid = $u ? (int)$u['id'] : 0; $now = now_ms(); $changes = array_values($changes);
    if (in_array($kind, array('nilai', 'presensi', 'rapor', 'data'), true) && $act === 'ubah' && $target !== '') {
      $last = one('SELECT id, detail FROM audit_log WHERE tenant_id = ? AND user_id = ? AND kind = ? AND act = ? AND target = ? AND at_ms > ? ORDER BY id DESC LIMIT 1', array($tid, $uid, $kind, $act, $target, $now - 600000));
      if ($last) {
        $d = json_decode($last['detail'], true); $m = array();
        foreach ((isset($d['c']) ? $d['c'] : array()) as $c) $m[(isset($c['s']) ? $c['s'] : '') . '|' . (isset($c['f']) ? $c['f'] : '')] = $c;
        foreach ($changes as $c) { $k = (isset($c['s']) ? $c['s'] : '') . '|' . (isset($c['f']) ? $c['f'] : ''); if (isset($m[$k])) { $m[$k]['v'] = $c['v']; if (isset($c['n'])) $m[$k]['n'] = $c['n']; } else $m[$k] = $c; }
        $m = array_values(array_filter($m, function ($c) { return jenc(isset($c['o']) ? $c['o'] : null) !== jenc(isset($c['v']) ? $c['v'] : null); }));
        if (!$m) { q('DELETE FROM audit_log WHERE id = ?', array($last['id'])); return; }
        q('UPDATE audit_log SET detail = ?, n = ?, at_ms = ?, label = ?, cls = ? WHERE id = ?', array(jenc(array('c' => array_slice($m, 0, 600), 'x' => $extra)), count($m), $now, str_cut($label, 200), str_cut($cls, 100), $last['id']));
        return;
      }
    }
    if (!$changes && $kind !== 'keamanan' && $kind !== 'cadangan' && $act !== 'hapus') return;
    q('INSERT INTO audit_log (tenant_id, user_id, user_name, at_ms, kind, act, target, label, cls, n, detail, ip, dev) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
      array($tid, $uid, $u ? str_cut($u['name'], 150) : '', $now, $kind, $act, (string)$target, str_cut($label, 200), str_cut($cls, 100), count($changes), jenc(array('c' => array_slice($changes, 0, 600), 'x' => $extra)), substr(client_ip(), 0, 45), sec_device(sec_ua())));
    if (mt_rand(1, 200) === 1) q('DELETE FROM audit_log WHERE at_ms < ?', array($now - 730 * 86400000)); // simpan 2 tahun
  } catch (Exception $e) { log_error('audit: ' . $e->getMessage()); }
}
function aud_sec($u, $label, $extra = null) { if ($u && $u['tenant_id'] !== null) aud_add((int)$u['tenant_id'], $u, 'keamanan', 'info', 'u' . $u['id'], $label, '', array(), $extra); }

/** Konteks nama: judul asesmen, nama kelas, nama murid (disimpan dalam catatan agar tetap terbaca walau murid dihapus). */
function aud_class($tid, $cid) {
  static $cache = array(); $k = $tid . '|' . $cid; if (isset($cache[$k])) return $cache[$k];
  $r = $cid ? one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'classes' AND id = ?", array($tid, $cid)) : null;
  $o = $r ? json_decode($r['data']) : null; $names = array();
  if ($o) foreach ((array)prop($o, 'students', array()) as $s) if (is_object($s) && isset($s->id)) $names[$s->id] = (string)prop($s, 'name', '');
  return $cache[$k] = array('name' => $o ? (string)prop($o, 'name', '') : '', 'names' => $names);
}
function aud_asm($tid, $aid) {
  static $cache = array(); $k = $tid . '|' . $aid; if (isset($cache[$k])) return $cache[$k];
  $r = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'assessments' AND id = ?", array($tid, $aid));
  $o = $r ? json_decode($r['data']) : null; $c = aud_class($tid, $o ? (string)prop($o, 'classId', '') : '');
  return $cache[$k] = array('title' => $o ? (string)prop($o, 'title', 'Asesmen') : 'Asesmen (terhapus)', 'cls' => $c['name'], 'names' => $c['names']);
}

/** Perbedaan dokumen presensi / data rapor / kelas sebelum dan sesudah disimpan. */
function aud_doc_diff($tid, $kind, $old, $new) {
  $ch = array();
  if ($kind === 'presensi') {
    $c = aud_class($tid, (string)prop($new ?: $old, 'classId', ''));
    $om = (array)prop($old, 'marks', array()); $nm = (array)prop($new, 'marks', array());
    foreach (array_unique(array_merge(array_keys($om), array_keys($nm))) as $s) {
      $o = isset($om[$s]) ? $om[$s] : null; $v = isset($nm[$s]) ? $nm[$s] : null;
      if ($o !== $v) $ch[] = array('s' => $s, 'n' => isset($c['names'][$s]) ? $c['names'][$s] : '', 'o' => $o, 'v' => $v);
    }
    $on = (array)prop($old, 'notes', array()); $nn = (array)prop($new, 'notes', array());
    foreach (array_unique(array_merge(array_keys($on), array_keys($nn))) as $s) {
      $o = isset($on[$s]) ? (string)$on[$s] : ''; $v = isset($nn[$s]) ? (string)$nn[$s] : '';
      if ($o !== $v) $ch[] = array('s' => $s, 'f' => 'ket', 'n' => isset($c['names'][$s]) ? $c['names'][$s] : '', 'o' => $o === '' ? null : str_cut($o, 200), 'v' => $v === '' ? null : str_cut($v, 200));
    }
    return array($ch, (string)prop($new ?: $old, 'date', ''), $c['name']);
  }
  if ($kind === 'raporx') {
    $c = aud_class($tid, (string)prop($new ?: $old, 'classId', ''));
    foreach (array('wali', 'waliNip', 'tanggal', 'kepsek', 'kepsekNip') as $f) { $o = prop($old, $f); $v = prop($new, $f); if (jenc($o) !== jenc($v) && ($o !== null || $v !== '')) $ch[] = array('s' => '', 'f' => $f, 'o' => aud_val($o), 'v' => aud_val($v)); }
    $os = (array)prop($old, 'students', array()); $ns = (array)prop($new, 'students', array());
    foreach (array_unique(array_merge(array_keys($os), array_keys($ns))) as $s) {
      $a = isset($os[$s]) ? (array)$os[$s] : array(); $b = isset($ns[$s]) ? (array)$ns[$s] : array();
      foreach (array_unique(array_merge(array_keys($a), array_keys($b))) as $f) {
        $o = isset($a[$f]) ? $a[$f] : null; $v = isset($b[$f]) ? $b[$f] : null;
        if (jenc($o) === jenc($v)) continue;
        if ((is_object($o) || $o === null) && (is_object($v) || $v === null) && ($o !== null || $v !== null)) {
          $oo = (array)$o; $vv = (array)$v;
          foreach (array_unique(array_merge(array_keys($oo), array_keys($vv))) as $k2) { $x = isset($oo[$k2]) ? $oo[$k2] : null; $y = isset($vv[$k2]) ? $vv[$k2] : null; if (jenc($x) !== jenc($y)) $ch[] = array('s' => $s, 'f' => $f . ':' . $k2, 'n' => isset($c['names'][$s]) ? $c['names'][$s] : '', 'o' => aud_val($x), 'v' => aud_val($y)); }
        } else $ch[] = array('s' => $s, 'f' => $f, 'n' => isset($c['names'][$s]) ? $c['names'][$s] : '', 'o' => aud_val($o), 'v' => aud_val($v));
      }
    }
    return array($ch, (string)prop($new ?: $old, 'periode', ''), $c['name']);
  }
  if ($kind === 'classes') {
    $od = array(); foreach ((array)prop($old, 'students', array()) as $s) if (is_object($s) && isset($s->id)) $od[$s->id] = $s;
    $nd = array(); foreach ((array)prop($new, 'students', array()) as $s) if (is_object($s) && isset($s->id)) $nd[$s->id] = $s;
    foreach ($od as $id => $s) if (!isset($nd[$id])) $ch[] = array('s' => $id, 'n' => (string)prop($s, 'name', ''), 'f' => 'murid', 'o' => 'terdaftar', 'v' => 'dikeluarkan');
    foreach ($nd as $id => $s) if (!isset($od[$id])) $ch[] = array('s' => $id, 'n' => (string)prop($s, 'name', ''), 'f' => 'murid', 'o' => null, 'v' => 'ditambahkan');
    foreach ($nd as $id => $s) if (isset($od[$id])) foreach (array('name', 'nis', 'nisn') as $f) { $o = (string)prop($od[$id], $f, ''); $v = (string)prop($s, $f, ''); if ($o !== $v) $ch[] = array('s' => $id, 'n' => (string)prop($s, 'name', ''), 'f' => $f, 'o' => $o, 'v' => $v); }
    $on = (string)prop($old, 'name', ''); $nn = (string)prop($new, 'name', '');
    if ($old && $on !== $nn) $ch[] = array('s' => '', 'f' => 'nama kelas', 'o' => $on, 'v' => $nn);
    return array($ch, $nn ?: $on, $nn ?: $on);
  }
  return array(array(), '', '');
}
function aud_doc_title($kind, $o) {
  foreach (array('title', 'name', 'judul', 'topik') as $k) { $v = prop($o, $k); if (is_string($v) && trim($v) !== '') return $v; }
  if ($kind === 'presensi') return 'Presensi ' . prop($o, 'date', '');
  if ($kind === 'raporx') return 'Data rapor ' . prop($o, 'periode', '');
  if ($kind === 'jurnal') return 'Jurnal ' . prop($o, 'date', '');
  return '';
}

/* ================= cadangan server ================= */
function bk_dump($tid) {
  $d = array('settings' => new stdClass()); $nd = 0; $ns = 0;
  foreach (array('classes', 'subjects', 'assessments', 'questionSets', 'lmsItems', 'presensi', 'jurnal', 'raporx', 'jadwal', 'projek', 'arsip', 'perangkat') as $k) $d[$k] = array();
  foreach (rows('SELECT kind, data FROM docs WHERE tenant_id = ?', array($tid)) as $r) {
    $o = json_decode($r['data']); if ($o === null) continue;
    if ($r['kind'] === 'settings') { $d['settings'] = $o; continue; }
    if (isset($d[$r['kind']])) { $d[$r['kind']][] = $o; $nd++; }
  }
  $sc = array(); foreach (rows('SELECT assessment_id a, student_id s, value FROM scores WHERE tenant_id = ?', array($tid)) as $r) { $sc[$r['a']][$r['s']] = json_decode($r['value']); $ns++; }
  $sb = array(); foreach (rows('SELECT assessment_id a, student_id s, data FROM submissions WHERE tenant_id = ?', array($tid)) as $r) $sb[$r['a']][$r['s']] = json_decode($r['data']);
  $d['scores'] = $sc ? $sc : new stdClass(); $d['submissions'] = $sb ? $sb : new stdClass();
  return array($d, $nd, $ns);
}
function bk_make($tid, $kind, $u, $label) {
  sec_ready();
  list($d, $nd, $ns) = bk_dump($tid);
  $json = jenc(array('app' => 'asesmen-merdeka', 'v' => 1, 'at' => date('c'), 'state' => $d));
  $gz = gzencode($json, 6);
  q('INSERT INTO backups (tenant_id, kind, label, user_id, user_name, created_ms, n_docs, n_scores, size, data) VALUES (?,?,?,?,?,?,?,?,?,?)',
    array($tid, $kind, str_cut($label, 150), $u ? (int)$u['id'] : 0, $u ? str_cut($u['name'], 150) : 'Sistem', now_ms(), $nd, $ns, strlen($json), $gz));
  $id = (int)db()->lastInsertId();
  $keep = array('auto' => 6, 'manual' => 10, 'pulih' => 3, 'naik' => 3);
  $lim = isset($keep[$kind]) ? $keep[$kind] : 5;
  $old = rows('SELECT id FROM backups WHERE tenant_id = ? AND kind = ? ORDER BY created_ms DESC LIMIT 100 OFFSET ' . $lim, array($tid, $kind));
  foreach ($old as $r) q('DELETE FROM backups WHERE id = ?', array($r['id']));
  return $id;
}
function bk_public($r) {
  return array('id' => (int)$r['id'], 'kind' => $r['kind'], 'label' => $r['label'], 'by' => $r['user_name'], 'at' => (int)$r['created_ms'], 'docs' => (int)$r['n_docs'], 'scores' => (int)$r['n_scores'], 'size' => (int)$r['size']);
}
function exam_code_for($kind, $data) {
  return ($kind === 'assessments' && prop($data, 'examOpen') && prop($data, 'examCode')) ? substr(strtoupper((string)$data->examCode), 0, 16) : null;
}
/** Ganti seluruh data sekolah dengan isi cadangan (format sama dengan ekspor .json). */
function bk_import($tid, $d) {
  $pdo = db(); $pdo->beginTransaction();
  try {
    foreach (array('docs', 'scores', 'submissions') as $t) q("DELETE FROM `$t` WHERE tenant_id = ?", array($tid));
    if (is_object(prop($d, 'settings'))) q('INSERT INTO docs (tenant_id, kind, id, data) VALUES (?,?,?,?)', array($tid, 'settings', 'main', jenc($d->settings)));
    foreach (array('classes', 'subjects', 'assessments', 'questionSets', 'lmsItems', 'presensi', 'jurnal', 'raporx', 'jadwal', 'projek', 'arsip', 'perangkat') as $kind) {
      foreach ((array)prop($d, $kind, array()) as $it) {
        if (is_object($it) && clean_id(prop($it, 'id'))) q('INSERT INTO docs (tenant_id, kind, id, data, exam_code) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE data = VALUES(data)', array($tid, $kind, $it->id, jenc($it), exam_code_for($kind, $it)));
      }
    }
    foreach (array('scores', 'submissions') as $k) {
      $m = prop($d, $k);
      if (!is_object($m)) continue;
      foreach (get_object_vars($m) as $a => $bys) {
        if (!clean_id((string)$a) || !is_object($bys)) continue;
        foreach (get_object_vars($bys) as $s => $v) {
          if (!clean_id((string)$s)) continue;
          if ($k === 'scores') q('INSERT INTO scores (tenant_id, assessment_id, student_id, value) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE value = VALUES(value)', array($tid, $a, $s, jenc($v)));
          else q('INSERT INTO submissions (tenant_id, assessment_id, student_id, data) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE data = VALUES(data)', array($tid, $a, $s, jenc($v)));
        }
      }
    }
    $pdo->commit();
  } catch (Exception $e) { $pdo->rollBack(); throw $e; }
}

/* ================= verifikasi dua langkah (TOTP, RFC 6238) ================= */
function b32_enc($bin) {
  $al = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $bits = ''; $out = '';
  foreach (str_split($bin) as $c) $bits .= str_pad(decbin(ord($c)), 8, '0', STR_PAD_LEFT);
  foreach (str_split($bits, 5) as $ch) $out .= $al[bindec(str_pad($ch, 5, '0'))];
  return $out;
}
function b32_dec($s) {
  $al = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $bits = ''; $out = '';
  foreach (str_split(strtoupper(preg_replace('/[^A-Za-z2-7]/', '', $s))) as $c) $bits .= str_pad(decbin(strpos($al, $c)), 5, '0', STR_PAD_LEFT);
  foreach (str_split($bits, 8) as $by) if (strlen($by) === 8) $out .= chr(bindec($by));
  return $out;
}
function totp_at($secret, $step) {
  $key = b32_dec($secret); $msg = pack('N*', 0) . pack('N*', $step);
  $h = hash_hmac('sha1', $msg, $key, true); $o = ord($h[19]) & 0xf;
  $n = ((ord($h[$o]) & 0x7f) << 24) | ((ord($h[$o + 1]) & 0xff) << 16) | ((ord($h[$o + 2]) & 0xff) << 8) | (ord($h[$o + 3]) & 0xff);
  return str_pad((string)($n % 1000000), 6, '0', STR_PAD_LEFT);
}
/** Kode benar → langkah waktu yang cocok (untuk mencegah dipakai ulang); salah → false. */
function totp_check($secret, $code, $last = 0) {
  $code = preg_replace('/\D/', '', (string)$code); if (strlen($code) !== 6 || !$secret) return false;
  $now = (int)floor(time() / 30);
  for ($i = -1; $i <= 1; $i++) { $st = $now + $i; if ($st > (int)$last && hash_equals(totp_at($secret, $st), $code)) return $st; }
  return false;
}
function mfa_codes_new() { $plain = array(); $hash = array(); for ($i = 0; $i < 8; $i++) { $c = strtoupper(substr(bin2hex(random_bytes(5)), 0, 8)); $c = substr($c, 0, 4) . '-' . substr($c, 4); $plain[] = $c; $hash[] = hash('sha256', str_replace('-', '', $c)); } return array($plain, $hash); }
/** Cek kode autentikator atau kode cadangan untuk pengguna. */
function mfa_verify($u, $code) {
  $st = totp_check($u['totp_secret'], $code, (int)$u['totp_last']);
  if ($st !== false) { q('UPDATE users SET totp_last = ? WHERE id = ?', array($st, $u['id'])); return 'app'; }
  $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)$code));
  if (strlen($c) === 8) {
    $list = json_decode((string)$u['totp_codes'], true); $list = is_array($list) ? $list : array(); $h = hash('sha256', $c);
    $i = array_search($h, $list, true);
    if ($i !== false) { array_splice($list, $i, 1); q('UPDATE users SET totp_codes = ? WHERE id = ?', array(jenc($list), $u['id'])); return 'cadangan'; }
  }
  return false;
}
/** Setelah password benar: perlu kode verifikasi? (perangkat tepercaya 30 hari dilewati) */
function mfa_needed($u, $trust) {
  sec_ready();
  if (empty($u['totp_on'])) return false;
  if (is_string($trust) && preg_match('/^[a-f0-9]{64}$/', $trust)) { if (one('SELECT user_id FROM mfa_trust WHERE hash = ? AND user_id = ? AND expires > ?', array(hash('sha256', $trust), $u['id'], time()))) return false; }
  return true;
}
function mfa_ticket($u) {
  $t = bin2hex(random_bytes(32));
  q('DELETE FROM mfa_tickets WHERE expires < ?', array(time()));
  q('INSERT INTO mfa_tickets (hash, user_id, expires) VALUES (?,?,?)', array(hash('sha256', $t), $u['id'], time() + 600));
  return $t;
}
/** login berhasil: catat & beri tahu bila perangkat baru */
function sec_login_ok($u, $via = '') {
  try {
    sec_ready(); $dev = sec_device(sec_ua()); $ip = substr(client_ip(), 0, 45);
    $seen = $u['tenant_id'] !== null && one("SELECT id FROM audit_log WHERE tenant_id = ? AND user_id = ? AND kind = 'keamanan' AND label LIKE 'Masuk%' AND dev = ? AND at_ms > ? LIMIT 1", array($u['tenant_id'], $u['id'], $dev, now_ms() - 90 * 86400000));
    aud_sec($u, $seen ? 'Masuk' . ($via ? ' (' . $via . ')' : '') : 'Masuk dari perangkat baru' . ($via ? ' (' . $via . ')' : ''));
    if (!$seen && (int)one("SELECT COUNT(*) n FROM audit_log WHERE tenant_id = ? AND user_id = ? AND kind = 'keamanan' AND label LIKE 'Masuk%'", array($u['tenant_id'], $u['id']))['n'] > 1) {
      $to = function_exists('user_email') ? user_email($u) : null;
      if ($to) {
        $e = function ($s) { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); };
        $p = platform(); $brand = $p['brand'] ?: 'Asesmen Merdeka'; $when = date('d-m-Y H:i');
        $txt = "Halo {$u['name']},\n\nAkun Anda baru saja dipakai masuk dari perangkat baru: $dev (IP $ip) pada $when.\nJika itu Anda, abaikan email ini. Jika bukan, segera ganti password dan aktifkan verifikasi dua langkah di menu Akun Saya, lalu keluarkan perangkat yang tidak dikenal.\n\n$brand";
        $html = mail_layout('Login dari perangkat baru', array('Halo <b>' . $e($u['name']) . '</b>,', 'Akun Anda baru saja dipakai masuk dari <b>' . $e($dev) . '</b> (IP ' . $e($ip) . ') pada ' . $e($when) . '.', 'Jika itu Anda, abaikan email ini. Jika <b>bukan</b>, segera ganti password, aktifkan <b>verifikasi dua langkah</b> di menu Akun Saya, lalu keluarkan perangkat yang tidak dikenal.'));
        $subj = "[$brand] Login dari perangkat baru";
        sec_after(function () use ($to, $subj, $txt, $html) { send_mail($to, $subj, $txt, $html); });
      }
    }
  } catch (Exception $e) { log_error('login-ok: ' . $e->getMessage()); }
}

/** Jalankan tugas lambat (mis. kirim email) setelah jawaban terkirim ke peramban, agar login tidak tertahan. */
function sec_after($fn) {
  static $q = null;
  if ($q === null) {
    $q = array();
    register_shutdown_function(function () use (&$q) {
      ignore_user_abort(true); @set_time_limit(60);
      if (function_exists('fastcgi_finish_request')) { @fastcgi_finish_request(); }
      else {
        if (!headers_sent() && ob_get_level()) { $l = ob_get_length(); if ($l !== false) { header('Content-Length: ' . $l); header('Connection: close'); } }
        while (ob_get_level()) @ob_end_flush();
        @flush();
      }
      foreach ($q as $f) { try { $f(); } catch (Exception $e) { log_error('after: ' . $e->getMessage()); } }
    });
  }
  $q[] = $fn;
}

/* ================= rute ================= */
function sec_route($route, $seg, $method, $body) {
  /* ----- langkah kedua login ----- */
  if ($route === 'login/2fa' && $method === 'POST') {
    sec_ready();
    $k = lock_key('2fa'); if (is_locked($k, 15)) bad(429, 'Terlalu banyak percobaan. Coba lagi 10 menit lagi.');
    $th = hash('sha256', (string)prop($body, 'ticket', ''));
    $t = one('SELECT * FROM mfa_tickets WHERE hash = ?', array($th));
    if (!$t || $t['expires'] < time() || $t['tries'] >= 5) { if ($t) q('DELETE FROM mfa_tickets WHERE hash = ?', array($th)); bad(410, 'Waktu verifikasi habis. Silakan masuk lagi dengan password.'); }
    $u = one('SELECT * FROM users WHERE id = ?', array($t['user_id'])); if (!$u) bad(410, 'Akun tidak ditemukan.');
    $via = mfa_verify($u, prop($body, 'code', ''));
    if (!$via) { q('UPDATE mfa_tickets SET tries = tries + 1 WHERE hash = ?', array($th)); add_fail($k); aud_sec($u, 'Kode verifikasi salah'); bad(400, 'Kode salah. Periksa kode 6 angka di aplikasi autentikator (kode berganti tiap 30 detik), atau pakai kode cadangan.'); }
    q('DELETE FROM mfa_tickets WHERE hash = ?', array($th)); clear_fail($k);
    $res = array('token' => new_session((int)$u['id']), 'user' => public_user($u));
    if (prop($body, 'remember')) { $tr = bin2hex(random_bytes(32)); q('INSERT INTO mfa_trust (hash, user_id, expires) VALUES (?,?,?)', array(hash('sha256', $tr), $u['id'], time() + 30 * 86400)); $res['trust'] = $tr; }
    if ($via === 'cadangan') { $left = json_decode((string)$u['totp_codes'], true); $res['backupLeft'] = max(0, (is_array($left) ? count($left) : 1) - 1); }
    sec_login_ok($u, $via === 'cadangan' ? 'kode cadangan' : 'verifikasi dua langkah');
    out($res);
  }

  /* ----- pengaturan keamanan akun sendiri ----- */
  if ($seg && $seg[0] === 'keamanan') {
    $u = auth(); sec_ready(); $u = one('SELECT * FROM users WHERE id = ?', array($u['id'])); $tok = $GLOBALS['TOKEN'];
    $sub = isset($seg[1]) ? $seg[1] : '';
    $pw = function () use ($u, $body) { if (!password_verify((string)prop($body, 'password', ''), $u['pass_hash'])) bad(400, 'Password salah.'); };
    if ($sub === '' && $method === 'GET') {
      $dev = array();
      foreach (rows('SELECT token, created_ms, last_ms, ua, ip, expires_at FROM sessions WHERE user_id = ? AND expires_at > NOW() ORDER BY last_ms DESC', array($u['id'])) as $s)
        $dev[] = array('id' => substr(hash('sha256', $s['token']), 0, 16), 'device' => $s['ua'] ? sec_device($s['ua']) : 'Perangkat (sebelum v5.42)', 'ip' => $s['ip'], 'created' => (int)$s['created_ms'], 'last' => (int)$s['last_ms'], 'current' => $s['token'] === $tok);
      $ev = array();
      if ($u['tenant_id'] !== null) foreach (rows("SELECT at_ms, label, ip, dev FROM audit_log WHERE tenant_id = ? AND user_id = ? AND kind = 'keamanan' ORDER BY id DESC LIMIT 15", array($u['tenant_id'], $u['id'])) as $r) $ev[] = array('at' => (int)$r['at_ms'], 'label' => $r['label'], 'ip' => $r['ip'], 'dev' => $r['dev']);
      $codes = json_decode((string)$u['totp_codes'], true);
      out(array('mfa' => !empty($u['totp_on']), 'backupLeft' => is_array($codes) ? count($codes) : 0, 'devices' => $dev, 'events' => $ev, 'maxDevices' => defined('MAX_DEVICES') ? (int)MAX_DEVICES : 2));
    }
    if ($sub === '2fa' && isset($seg[2]) && $method === 'POST') {
      $act = $seg[2];
      if ($act === 'mulai') {
        if (!empty($u['totp_on'])) bad(409, 'Verifikasi dua langkah sudah aktif.');
        $sec = b32_enc(random_bytes(20));
        q('UPDATE users SET totp_secret = ?, totp_on = 0 WHERE id = ?', array($sec, $u['id']));
        $p = platform(); $issuer = $p['brand'] ?: 'Asesmen Merdeka'; $acct = $u['email'] ?: $u['username'];
        out(array('secret' => $sec, 'uri' => 'otpauth://totp/' . rawurlencode($issuer . ':' . $acct) . '?secret=' . $sec . '&issuer=' . rawurlencode($issuer) . '&digits=6&period=30'));
      }
      if ($act === 'aktifkan') {
        if (!empty($u['totp_on'])) bad(409, 'Verifikasi dua langkah sudah aktif.');
        if (!$u['totp_secret']) bad(400, 'Mulai pengaturan dulu.');
        $st = totp_check($u['totp_secret'], prop($body, 'code', ''));
        if ($st === false) bad(400, 'Kode belum cocok. Pastikan jam di HP sudah otomatis (sesuai jaringan), lalu masukkan kode 6 angka yang sedang tampil.');
        list($plain, $hash) = mfa_codes_new();
        q('UPDATE users SET totp_on = 1, totp_codes = ?, totp_last = ? WHERE id = ?', array(jenc($hash), $st, $u['id']));
        q('DELETE FROM sessions WHERE user_id = ? AND token <> ?', array($u['id'], $tok));
        aud_sec($u, 'Verifikasi dua langkah diaktifkan');
        out(array('ok' => true, 'codes' => $plain));
      }
      if ($act === 'matikan') {
        $pw();
        q('UPDATE users SET totp_on = 0, totp_secret = NULL, totp_codes = NULL WHERE id = ?', array($u['id']));
        q('DELETE FROM mfa_trust WHERE user_id = ?', array($u['id']));
        aud_sec($u, 'Verifikasi dua langkah dimatikan');
        out(array('ok' => true));
      }
      if ($act === 'kode-baru') {
        $pw(); if (empty($u['totp_on'])) bad(400, 'Verifikasi dua langkah belum aktif.');
        list($plain, $hash) = mfa_codes_new();
        q('UPDATE users SET totp_codes = ? WHERE id = ?', array(jenc($hash), $u['id']));
        aud_sec($u, 'Kode cadangan dibuat ulang');
        out(array('ok' => true, 'codes' => $plain));
      }
    }
    if ($sub === 'perangkat' && $method === 'POST') {
      $all = prop($body, 'all'); $id = (string)prop($body, 'id', ''); $n = 0;
      foreach (rows('SELECT token FROM sessions WHERE user_id = ?', array($u['id'])) as $s) {
        if ($s['token'] === $tok) continue;
        if ($all || substr(hash('sha256', $s['token']), 0, 16) === $id) { q('DELETE FROM sessions WHERE token = ?', array($s['token'])); $n++; }
      }
      if ($all) q('DELETE FROM mfa_trust WHERE user_id = ?', array($u['id']));
      if ($n) aud_sec($u, $all ? "Semua perangkat lain dikeluarkan ($n)" : 'Satu perangkat dikeluarkan');
      out(array('ok' => true, 'removed' => $n));
    }
    bad(404, 'Tidak ditemukan.');
  }

  /* ----- pemilik platform: atur ulang verifikasi dua langkah guru yang kehilangan HP ----- */
  if (count($seg) === 4 && $seg[0] === 'owner' && $seg[1] === 'users' && $seg[3] === 'reset-2fa' && $method === 'POST') {
    $me = auth(); super_only($me); sec_ready();
    $x = one('SELECT * FROM users WHERE id = ?', array((int)$seg[2])); if (!$x) bad(404, 'Akun tidak ditemukan.');
    q('UPDATE users SET totp_on = 0, totp_secret = NULL, totp_codes = NULL WHERE id = ?', array($x['id']));
    q('DELETE FROM mfa_trust WHERE user_id = ?', array($x['id']));
    aud_sec($x, 'Verifikasi dua langkah diatur ulang oleh pemilik platform');
    out(array('ok' => true));
  }

  /* ----- riwayat perubahan ----- */
  if ($route === 'riwayat' && $method === 'GET') {
    $u = auth(); sec_ready(); $tid = tenant_of($u);
    $w = array('tenant_id = ?'); $p = array($tid);
    if ($u['role'] !== 'admin') { $w[] = 'user_id = ?'; $p[] = (int)$u['id']; }
    $kind = isset($_GET['kind']) ? (string)$_GET['kind'] : '';
    if ($kind === 'hapus') $w[] = "act = 'hapus'";
    elseif (in_array($kind, array('nilai', 'presensi', 'rapor', 'data', 'keamanan', 'cadangan'), true)) { $w[] = 'kind = ?'; $p[] = $kind; }
    elseif (empty($_GET['target'])) $w[] = "kind <> 'keamanan'"; // "Semua" = perubahan data; aktivitas login ada di tab Keamanan
    if (!empty($_GET['user'])) { $w[] = 'user_id = ?'; $p[] = (int)$_GET['user']; }
    if (!empty($_GET['target'])) { $w[] = 'target = ?'; $p[] = substr((string)$_GET['target'], 0, 64); }
    if (!empty($_GET['from']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $_GET['from'])) { $w[] = 'at_ms >= ?'; $p[] = strtotime($_GET['from'] . ' 00:00:00') * 1000; }
    if (!empty($_GET['to']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $_GET['to'])) { $w[] = 'at_ms < ?'; $p[] = (strtotime($_GET['to'] . ' 00:00:00') + 86400) * 1000; }
    if (!empty($_GET['q'])) { $s = '%' . str_replace(array('%', '_'), array('\\%', '\\_'), str_cut($_GET['q'], 60)) . '%'; $w[] = '(label LIKE ? OR cls LIKE ? OR user_name LIKE ? OR detail LIKE ?)'; array_push($p, $s, $s, $s, $s); }
    $page = max(0, (int)(isset($_GET['page']) ? $_GET['page'] : 0)); $per = isset($_GET['all']) ? 2000 : 40;
    $where = implode(' AND ', $w);
    $total = (int)one("SELECT COUNT(*) n FROM audit_log WHERE $where", $p)['n'];
    $items = array();
    foreach (rows("SELECT * FROM audit_log WHERE $where ORDER BY at_ms DESC, id DESC LIMIT $per OFFSET " . ($page * $per), $p) as $r) {
      $d = json_decode((string)$r['detail'], true);
      $items[] = array('id' => (int)$r['id'], 'at' => (int)$r['at_ms'], 'user' => $r['user_name'], 'userId' => (int)$r['user_id'], 'kind' => $r['kind'], 'act' => $r['act'], 'target' => $r['target'], 'label' => $r['label'], 'cls' => $r['cls'], 'n' => (int)$r['n'],
        'changes' => isset($d['c']) ? $d['c'] : array(), 'extra' => isset($d['x']) ? $d['x'] : null, 'ip' => $r['ip'], 'dev' => $r['dev']);
    }
    $users = array(); if ($u['role'] === 'admin') foreach (rows('SELECT user_id, MAX(user_name) n FROM audit_log WHERE tenant_id = ? GROUP BY user_id', array($tid)) as $r) $users[] = array('id' => (int)$r['user_id'], 'name' => $r['n']);
    out(array('items' => $items, 'total' => $total, 'per' => $per, 'users' => $users));
  }

  /* ----- cadangan di server ----- */
  if ($seg && $seg[0] === 'cadangan') {
    $u = auth(); admin_only($u); sec_ready(); $tid = tenant_of($u);
    if (count($seg) === 1 && $method === 'GET') {
      $list = array_map('bk_public', rows('SELECT id, kind, label, user_name, created_ms, n_docs, n_scores, size FROM backups WHERE tenant_id = ? ORDER BY created_ms DESC', array($tid)));
      out(array('items' => $list));
    }
    if (count($seg) === 1 && $method === 'POST') {
      require_active($u);
      if ((int)one('SELECT COUNT(*) n FROM backups WHERE tenant_id = ? AND kind = ? AND created_ms > ?', array($tid, 'manual', now_ms() - 86400000))['n'] >= 10) bad(429, 'Maksimal 10 cadangan manual per hari.');
      try { $id = bk_make($tid, 'manual', $u, str_cut(prop($body, 'label', ''), 150) ?: 'Cadangan manual'); }
      catch (Exception $e) { log_error('cadangan: ' . $e->getMessage()); bad(500, 'Cadangan gagal disimpan di server (data terlalu besar untuk database hosting). Gunakan Ekspor Data Lengkap untuk menyimpannya di perangkat Anda.'); }
      aud_add($tid, $u, 'cadangan', 'buat', 'b' . $id, 'Cadangan manual dibuat', '', array());
      out(array('ok' => true, 'item' => bk_public(one('SELECT id, kind, label, user_name, created_ms, n_docs, n_scores, size FROM backups WHERE id = ?', array($id)))));
    }
    if (count($seg) === 2 && $seg[1] === 'auto' && $method === 'POST') {
      $last = one("SELECT MAX(created_ms) t FROM backups WHERE tenant_id = ? AND kind = 'auto'", array($tid));
      if ($last && $last['t'] && now_ms() - (int)$last['t'] < 7 * 86400000) out(array('ok' => true, 'made' => false));
      if (!(int)one("SELECT COUNT(*) n FROM docs WHERE tenant_id = ? AND kind <> 'settings'", array($tid))['n']) out(array('ok' => true, 'made' => false));
      try { bk_make($tid, 'auto', null, 'Cadangan otomatis mingguan'); } catch (Exception $e) { log_error('cadangan-auto: ' . $e->getMessage()); out(array('ok' => false)); }
      out(array('ok' => true, 'made' => true));
    }
    $id = isset($seg[1]) ? (int)$seg[1] : 0;
    $b = $id ? one('SELECT * FROM backups WHERE id = ? AND tenant_id = ?', array($id, $tid)) : null;
    if (!$b) bad(404, 'Cadangan tidak ditemukan.');
    if (count($seg) === 3 && $seg[2] === 'unduh' && $method === 'GET') {
      aud_add($tid, $u, 'cadangan', 'unduh', 'b' . $id, 'Cadangan diunduh: ' . $b['label'], '', array());
      header('Content-Type: application/json; charset=utf-8');
      $j = gzdecode($b['data']); $o = json_decode($j);
      out(jenc(isset($o->state) ? $o->state : $o));
    }
    if (count($seg) === 3 && $seg[2] === 'pulihkan' && $method === 'POST') {
      require_active($u);
      if (prop($body, 'konfirmasi') !== 'PULIHKAN') bad(400, 'Ketik PULIHKAN untuk konfirmasi.');
      $o = json_decode(gzdecode($b['data'])); $st = isset($o->state) ? $o->state : null;
      if (!is_object($st)) bad(422, 'Isi cadangan rusak.');
      try { bk_make($tid, 'pulih', $u, 'Otomatis sebelum pemulihan ' . date('d-m-Y H:i')); } catch (Exception $e) { log_error('cadangan-pulih: ' . $e->getMessage()); bad(500, 'Gagal membuat cadangan pengaman sebelum pemulihan. Pemulihan dibatalkan agar data aman.'); }
      bk_import($tid, $st);
      aud_add($tid, $u, 'cadangan', 'pulih', 'b' . $id, 'Data dipulihkan dari cadangan ' . date('d-m-Y H:i', (int)($b['created_ms'] / 1000)), '', array(), array('label' => $b['label']));
      out(array('ok' => true));
    }
    if (count($seg) === 2 && $method === 'DELETE') {
      q('DELETE FROM backups WHERE id = ? AND tenant_id = ?', array($id, $tid));
      aud_add($tid, $u, 'cadangan', 'hapus', 'b' . $id, 'Cadangan dihapus: ' . $b['label'], '', array());
      out(array('ok' => true));
    }
    bad(404, 'Tidak ditemukan.');
  }
}
