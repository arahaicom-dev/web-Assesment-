<?php
/* Bank Soal Komunitas (v5.41): guru membagikan paket soal ke semua pengguna platform,
 * guru lain mencari, mempratinjau, dan mengambil salinannya. Hanya isi soal yang dibagikan —
 * tidak ada data murid, nilai, atau identitas lain selain nama penyusun & sekolah (bisa disembunyikan). */

function kom_ready() {
  if (has_table(db(), 'community_sets') && has_table(db(), 'community_marks')) return;
  $e = ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
  db()->exec("CREATE TABLE IF NOT EXISTS community_sets (
      id VARCHAR(24) NOT NULL PRIMARY KEY,
      tenant_id INT UNSIGNED NOT NULL,
      user_id INT UNSIGNED NOT NULL,
      source_id VARCHAR(64) NOT NULL DEFAULT '',
      author VARCHAR(150) NOT NULL DEFAULT '',
      school VARCHAR(200) NOT NULL DEFAULT '',
      anon TINYINT NOT NULL DEFAULT 0,
      title VARCHAR(200) NOT NULL,
      mapel VARCHAR(100) NOT NULL DEFAULT '',
      fase VARCHAR(2) NOT NULL DEFAULT '',
      kelas VARCHAR(20) NOT NULL DEFAULT '',
      topik VARCHAR(200) NOT NULL DEFAULT '',
      descr TEXT NULL,
      n_q INT NOT NULL DEFAULT 0,
      types VARCHAR(200) NOT NULL DEFAULT '',
      data LONGTEXT NOT NULL,
      status VARCHAR(10) NOT NULL DEFAULT 'pub',
      uses INT NOT NULL DEFAULT 0,
      likes INT NOT NULL DEFAULT 0,
      reports INT NOT NULL DEFAULT 0,
      created_ms BIGINT NOT NULL DEFAULT 0,
      updated_ms BIGINT NOT NULL DEFAULT 0,
      INDEX st (status, updated_ms),
      INDEX tu (tenant_id, user_id),
      UNIQUE KEY src (tenant_id, source_id)
    )$e");
  // tanda per pengguna: suka / ambil / lapor (satu baris per jenis)
  db()->exec("CREATE TABLE IF NOT EXISTS community_marks (
      set_id VARCHAR(24) NOT NULL,
      tenant_id INT UNSIGNED NOT NULL,
      user_id INT UNSIGNED NOT NULL,
      kind VARCHAR(8) NOT NULL,
      note VARCHAR(300) NOT NULL DEFAULT '',
      at_ms BIGINT NOT NULL DEFAULT 0,
      PRIMARY KEY (set_id, user_id, kind),
      INDEX sk (set_id, kind)
    )$e");
}
function kom_jenjang($fase) { $f = strtoupper((string)$fase); return in_array($f, array('A', 'B', 'C'), true) ? 'SD' : ($f === 'D' ? 'SMP' : (in_array($f, array('E', 'F'), true) ? 'SMA/SMK' : '')); }
function kom_public($r, $me = null, $withData = false) {
  $o = array('id' => $r['id'], 'title' => $r['title'], 'mapel' => $r['mapel'], 'fase' => $r['fase'], 'jenjang' => kom_jenjang($r['fase']), 'kelas' => $r['kelas'], 'topik' => $r['topik'],
    'desc' => (string)$r['descr'], 'n' => (int)$r['n_q'], 'types' => $r['types'] === '' ? array() : explode(',', $r['types']),
    'author' => (int)$r['anon'] ? 'Guru Indonesia' : $r['author'], 'school' => (int)$r['anon'] ? '' : $r['school'],
    'uses' => (int)$r['uses'], 'likes' => (int)$r['likes'], 'created' => (int)$r['created_ms'], 'updated' => (int)$r['updated_ms'], 'status' => $r['status']);
  if ($me) { $o['mine'] = (int)$r['tenant_id'] === (int)$me['tenant_id'] && (int)$r['user_id'] === (int)$me['id']; }
  if ($withData) { $d = json_decode($r['data'], true); $o['questions'] = isset($d['questions']) ? $d['questions'] : array(); $o['instructions'] = isset($d['instructions']) ? $d['instructions'] : ''; }
  return $o;
}
function kom_marks($uid, $ids) {
  if (!$ids) return array();
  $ph = implode(',', array_fill(0, count($ids), '?')); $out = array();
  foreach (rows("SELECT set_id, kind FROM community_marks WHERE user_id = ? AND set_id IN ($ph)", array_merge(array((int)$uid), $ids)) as $m) $out[$m['set_id']][$m['kind']] = true;
  return $out;
}

function kom_route($route, $seg, $method, $body) {
  if (!$seg || ($seg[0] !== 'komunitas' && $route !== 'owner/komunitas' && strpos($route, 'owner/komunitas/') !== 0)) return;
  kom_ready();

  /* ---- Pemilik platform: moderasi ---- */
  if ($seg[0] === 'owner') {
    $u = auth(); super_only($u);
    if (count($seg) === 2 && $method === 'GET') {
      $list = array();
      foreach (rows("SELECT * FROM community_sets ORDER BY (status = 'hidden') DESC, reports DESC, updated_ms DESC LIMIT 200") as $r) {
        $o = kom_public($r); $o['author'] = $r['author']; $o['school'] = $r['school']; $o['reports'] = (int)$r['reports']; $o['tenantId'] = (int)$r['tenant_id'];
        $o['notes'] = array_map(function ($x) { return $x['note']; }, rows("SELECT note FROM community_marks WHERE set_id = ? AND kind = 'lapor' ORDER BY at_ms DESC LIMIT 5", array($r['id'])));
        $list[] = $o;
      }
      $tot = one("SELECT COUNT(*) n, SUM(status = 'pub') p, SUM(uses) u FROM community_sets");
      out(array('items' => $list, 'total' => (int)$tot['n'], 'published' => (int)$tot['p'], 'uses' => (int)$tot['u']));
    }
    if (count($seg) === 3 && $method === 'POST') {
      $id = clean_id($seg[2]); $r = one('SELECT id FROM community_sets WHERE id = ?', array($id)); if (!$r) bad(404, 'Paket tidak ditemukan.');
      $act = (string)prop($body, 'action', '');
      if ($act === 'hapus') { q('DELETE FROM community_sets WHERE id = ?', array($id)); q('DELETE FROM community_marks WHERE set_id = ?', array($id)); out(array('ok' => true)); }
      if ($act === 'sembunyikan' || $act === 'tampilkan') { q('UPDATE community_sets SET status = ?' . ($act === 'tampilkan' ? ', reports = 0' : '') . ' WHERE id = ?', array($act === 'tampilkan' ? 'pub' : 'hidden', $id)); if ($act === 'tampilkan') q("DELETE FROM community_marks WHERE set_id = ? AND kind = 'lapor'", array($id)); out(array('ok' => true)); }
      bad(400, 'Tindakan tidak dikenal.');
    }
    bad(404, 'Tidak ditemukan.');
  }

  $u = auth(); $tid = tenant_of($u); $uid = (int)$u['id'];
  $sub = isset($seg[1]) ? $seg[1] : '';

  // daftar & pencarian
  if ($sub === '' && $method === 'GET') {
    $w = array("status = 'pub'"); $p = array();
    $qq = trim((string)(isset($_GET['q']) ? $_GET['q'] : ''));
    foreach (array_slice(array_filter(preg_split('/\s+/u', $qq)), 0, 5) as $word) { $w[] = '(title LIKE ? OR topik LIKE ? OR mapel LIKE ? OR descr LIKE ? OR (anon = 0 AND (author LIKE ? OR school LIKE ?)))'; $l = '%' . str_cut($word, 40) . '%'; array_push($p, $l, $l, $l, $l, $l, $l); }
    $mp = trim((string)(isset($_GET['mapel']) ? $_GET['mapel'] : '')); if ($mp !== '') { $w[] = 'mapel = ?'; $p[] = $mp; }
    $fs = strtoupper(trim((string)(isset($_GET['fase']) ? $_GET['fase'] : ''))); if (preg_match('/^[A-F]$/', $fs)) { $w[] = 'fase = ?'; $p[] = $fs; }
    $jj = (string)(isset($_GET['jenjang']) ? $_GET['jenjang'] : '');
    if ($jj === 'SD') $w[] = "fase IN ('A','B','C')"; elseif ($jj === 'SMP') $w[] = "fase = 'D'"; elseif ($jj === 'SMA') $w[] = "fase IN ('E','F')";
    $sort = (string)(isset($_GET['sort']) ? $_GET['sort'] : 'new');
    $ord = $sort === 'pop' ? 'uses DESC, likes DESC' : ($sort === 'like' ? 'likes DESC, uses DESC' : 'updated_ms DESC');
    $page = max(0, (int)(isset($_GET['page']) ? $_GET['page'] : 0)); $per = 24;
    $where = implode(' AND ', $w);
    $total = (int)one("SELECT COUNT(*) n FROM community_sets WHERE $where", $p)['n'];
    $rs = rows("SELECT id, tenant_id, user_id, author, school, anon, title, mapel, fase, kelas, topik, descr, n_q, types, status, uses, likes, created_ms, updated_ms, '' data FROM community_sets WHERE $where ORDER BY $ord LIMIT $per OFFSET " . ($page * $per), $p);
    $mk = kom_marks($uid, array_column($rs, 'id'));
    $items = array(); foreach ($rs as $r) { $o = kom_public($r, $u); $o['liked'] = !empty($mk[$r['id']]['suka']); $o['taken'] = !empty($mk[$r['id']]['ambil']); $items[] = $o; }
    $mapels = array_column(rows("SELECT mapel, COUNT(*) n FROM community_sets WHERE status = 'pub' AND mapel <> '' GROUP BY mapel ORDER BY n DESC LIMIT 40"), 'mapel');
    out(array('items' => $items, 'total' => $total, 'page' => $page, 'per' => $per, 'mapels' => $mapels));
  }
  // paket yang saya bagikan
  if ($sub === 'saya' && $method === 'GET') {
    $items = array(); foreach (rows('SELECT * FROM community_sets WHERE tenant_id = ? AND user_id = ? ORDER BY updated_ms DESC', array($tid, $uid)) as $r) { $o = kom_public($r, $u); $o['sourceId'] = $r['source_id']; $items[] = $o; }
    out(array('items' => $items));
  }
  // bagikan / perbarui paket soal milik sendiri
  if ($sub === 'bagikan' && $method === 'POST') {
    require_active($u);
    $qid = clean_id(prop($body, 'qsetId')); if (!$qid) bad(400, 'Pilih paket soal.');
    $d = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'questionSets' AND id = ?", array($tid, $qid)); if (!$d) bad(404, 'Paket soal tidak ditemukan.');
    $qs = json_decode($d['data']); if (!$qs) bad(400, 'Paket soal rusak.');
    $owner = prop($qs, 'ownerId'); if ($u['role'] !== 'admin' && $owner !== null && (int)$owner !== $uid) bad(403, 'Hanya pembuat paket soal yang bisa membagikannya.');
    if (!prop($body, 'setuju')) bad(400, 'Centang pernyataan bahwa soal boleh dibagikan.');
    $qsList = array(); $types = array();
    foreach ((array)prop($qs, 'questions', array()) as $q) { if (!is_object($q) || !in_array(prop($q, 'type'), q_types(), true)) continue; $qsList[] = $q; $types[prop($q, 'type')] = true; }
    if (count($qsList) < 3) bad(400, 'Paket soal minimal berisi 3 soal agar bermanfaat bagi guru lain.');
    if (count($qsList) > 300) bad(400, 'Paket soal terlalu banyak (maks. 300 soal).');
    $data = jenc(array('questions' => $qsList, 'instructions' => (string)prop($qs, 'instructions', '')));
    if (strlen($data) > 6000000) bad(413, 'Paket soal terlalu besar (gambar terlalu banyak). Kecilkan atau kurangi gambar.');
    $title = str_cut(prop($body, 'title', prop($qs, 'title', '')), 200); if ($title === '') bad(400, 'Judul wajib diisi.');
    $mapel = str_cut(prop($body, 'mapel', ''), 100); if ($mapel === '') bad(400, 'Pilih mata pelajaran.');
    $fase = strtoupper(str_cut(prop($body, 'fase', ''), 1)); if (!preg_match('/^[A-F]$/', $fase)) bad(400, 'Pilih fase.');
    $set = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'settings' AND id = 'main'", array($tid)); $so = $set ? json_decode($set['data']) : null;
    $school = str_cut($so ? prop($so, 'schoolName', '') : '', 200); if ($school === 'Nama Sekolah') $school = '';
    $now = now_ms(); $ex = one('SELECT id, user_id FROM community_sets WHERE tenant_id = ? AND source_id = ?', array($tid, $qid));
    $vals = array($uid, str_cut($u['name'], 150), $school, prop($body, 'anon') ? 1 : 0, $title, $mapel, $fase, str_cut(prop($body, 'kelas', ''), 20), str_cut(prop($body, 'topik', ''), 200), str_cut(prop($body, 'desc', ''), 1500), count($qsList), implode(',', array_keys($types)), $data);
    if ($ex) {
      if ((int)$ex['user_id'] !== $uid && $u['role'] !== 'admin') bad(403, 'Paket ini dibagikan oleh guru lain.');
      q("UPDATE community_sets SET user_id = ?, author = ?, school = ?, anon = ?, title = ?, mapel = ?, fase = ?, kelas = ?, topik = ?, descr = ?, n_q = ?, types = ?, data = ?, updated_ms = ? WHERE id = ?", array_merge($vals, array($now, $ex['id'])));
      out(array('ok' => true, 'id' => $ex['id'], 'updated' => true));
    }
    $n = one('SELECT COUNT(*) n FROM community_sets WHERE user_id = ? AND tenant_id = ? AND created_ms > ?', array($uid, $tid, $now - 86400000));
    if ((int)$n['n'] >= 20) bad(429, 'Batas berbagi 20 paket per hari. Coba lagi besok.');
    $id = 'KS' . strtoupper(substr(bin2hex(random_bytes(8)), 0, 12));
    q('INSERT INTO community_sets (id, tenant_id, source_id, user_id, author, school, anon, title, mapel, fase, kelas, topik, descr, n_q, types, data, created_ms, updated_ms) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      array_merge(array($id, $tid, $qid), $vals, array($now, $now)));
    out(array('ok' => true, 'id' => $id));
  }
  if ($sub === '' || !isset($seg[1])) bad(404, 'Tidak ditemukan.');
  $id = clean_id($seg[1]);
  $r = one('SELECT * FROM community_sets WHERE id = ?', array($id));
  if (!$r) bad(404, 'Paket soal komunitas tidak ditemukan.');
  $mine = (int)$r['tenant_id'] === $tid && (int)$r['user_id'] === $uid;
  if ($r['status'] !== 'pub' && !$mine && empty($u['is_super'])) bad(404, 'Paket soal ini sedang ditinjau atau sudah ditarik.');
  $act = isset($seg[2]) ? $seg[2] : '';
  $mark = function ($kind, $note = '') use ($id, $tid, $uid) {
    q('INSERT INTO community_marks (set_id, tenant_id, user_id, kind, note, at_ms) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE note = VALUES(note)', array($id, $tid, $uid, $kind, $note, now_ms()));
  };
  if ($act === '' && $method === 'GET') {
    $o = kom_public($r, $u, true); $mk = kom_marks($uid, array($id)); $o['liked'] = !empty($mk[$id]['suka']); $o['taken'] = !empty($mk[$id]['ambil']); $o['reported'] = !empty($mk[$id]['lapor']);
    $o['more'] = array_map(function ($x) use ($u) { return kom_public($x, $u); }, $r['anon'] ? array() : rows("SELECT id, tenant_id, user_id, author, school, anon, title, mapel, fase, kelas, topik, descr, n_q, types, status, uses, likes, created_ms, updated_ms, '' data FROM community_sets WHERE status = 'pub' AND tenant_id = ? AND user_id = ? AND id <> ? ORDER BY uses DESC LIMIT 4", array($r['tenant_id'], $r['user_id'], $id)));
    out($o);
  }
  if ($act === 'ambil' && $method === 'POST') {
    require_active($u);
    $had = one("SELECT 1 x FROM community_marks WHERE set_id = ? AND user_id = ? AND kind = 'ambil'", array($id, $uid));
    if (!$had && !$mine) { $mark('ambil'); q('UPDATE community_sets SET uses = uses + 1 WHERE id = ?', array($id)); }
    $o = kom_public($r, $u, true); $o['author'] = (int)$r['anon'] ? 'Guru Indonesia' : $r['author'];
    out($o);
  }
  if ($act === 'suka' && $method === 'POST') {
    if ($mine) bad(400, 'Tidak bisa menyukai paket sendiri.');
    $had = one("SELECT 1 x FROM community_marks WHERE set_id = ? AND user_id = ? AND kind = 'suka'", array($id, $uid));
    if ($had) { q("DELETE FROM community_marks WHERE set_id = ? AND user_id = ? AND kind = 'suka'", array($id, $uid)); q('UPDATE community_sets SET likes = GREATEST(0, likes - 1) WHERE id = ?', array($id)); }
    else { $mark('suka'); q('UPDATE community_sets SET likes = likes + 1 WHERE id = ?', array($id)); }
    $n = one('SELECT likes FROM community_sets WHERE id = ?', array($id));
    out(array('liked' => !$had, 'likes' => (int)$n['likes']));
  }
  if ($act === 'lapor' && $method === 'POST') {
    if ($mine) bad(400, 'Ini paket Anda sendiri.');
    $why = str_cut(prop($body, 'alasan', ''), 300); if ($why === '') bad(400, 'Pilih atau tulis alasan laporan.');
    $had = one("SELECT 1 x FROM community_marks WHERE set_id = ? AND user_id = ? AND kind = 'lapor'", array($id, $uid));
    $mark('lapor', $why);
    if (!$had) {
      q('UPDATE community_sets SET reports = reports + 1 WHERE id = ?', array($id));
      // disembunyikan otomatis bila dilaporkan 3 sekolah berbeda — menunggu tinjauan pemilik platform
      $nt = one("SELECT COUNT(DISTINCT tenant_id) n FROM community_marks WHERE set_id = ? AND kind = 'lapor'", array($id));
      if ((int)$nt['n'] >= 3) q("UPDATE community_sets SET status = 'hidden' WHERE id = ?", array($id));
    }
    out(array('ok' => true));
  }
  if ($act === 'tarik' && $method === 'POST') {
    if (!$mine && !($u['role'] === 'admin' && (int)$r['tenant_id'] === $tid) && empty($u['is_super'])) bad(403, 'Hanya pembagi paket yang bisa menariknya.');
    q('DELETE FROM community_sets WHERE id = ?', array($id)); q('DELETE FROM community_marks WHERE set_id = ?', array($id));
    out(array('ok' => true));
  }
  bad(404, 'Tidak ditemukan.');
}
