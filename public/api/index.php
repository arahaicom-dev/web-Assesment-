<?php
/*
 * Asesmen Merdeka — API versi PHP + MySQL, multi-sekolah (SaaS)
 * - Tiap sekolah (tenant) punya data terpisah, masa coba gratis, dan langganan berbayar.
 * - Pemilik platform (akun pertama) mengelola sekolah, pembayaran, harga, dan rekening.
 * Semua permintaan ke /api/... diarahkan ke file ini oleh .htaccess. Butuh PHP 7.2+ (PDO MySQL).
 */
error_reporting(E_ALL);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

define('APP_VERSION', '5.42.0');
define('CONFIG_FILE', __DIR__ . '/config.php');
define('SESSION_DAYS', 30);
require __DIR__ . '/lib.php';
require __DIR__ . '/lms.php';
require __DIR__ . '/poin.php';
require __DIR__ . '/bayar.php';
require __DIR__ . '/ai.php';
require __DIR__ . '/sertifikat.php';
require __DIR__ . '/sekolah.php';
require __DIR__ . '/statistik.php';
require __DIR__ . '/komunitas.php';
require __DIR__ . '/keamanan.php';

$CFG = null;
if (is_file(CONFIG_FILE)) { $CFG = include CONFIG_FILE; if (!is_array($CFG)) $CFG = null; }

/* ================= routing ================= */
$path = parse_url(isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '/', PHP_URL_PATH);
$pos = strrpos($path, '/api/');
$route = $pos === false ? '' : substr($path, $pos + 5);
if ($route === 'index.php' || $route === false) $route = '';
if (isset($_GET['r'])) $route = $_GET['r'];
$route = trim($route, '/');
$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';
$raw = file_get_contents('php://input');
$body = $raw ? json_decode($raw) : null;
if (!is_object($body)) $body = new stdClass();
$seg = $route === '' ? array() : explode('/', $route);

try {
  /* ---------- status & pemasangan ---------- */
  if ($route === 'health') {
    $base = array('ok' => true, 'mode' => 'server', 'backend' => 'php', 'saas' => true, 'version' => APP_VERSION);
    if (!$CFG) out(array_merge($base, array('needsConfig' => true)));
    try {
      if (!has_table(db(), 'users') || !has_table(db(), 'tenants') || !has_table(db(), 'payments') || !has_table(db(), 'game_players') || !has_column(db(), 'game_players', 'violations') || !has_column(db(), 'users', 'tenant_id') || !has_table(db(), 'media') || !has_table(db(), 'pw_resets') || !has_column(db(), 'users', 'email') || !has_column(db(), 'users', 'mapel') || !has_table(db(), 'exam_drafts') || !has_table(db(), 'parent_links') || !has_table(db(), 'class_posts') || !has_table(db(), 'student_points') || !has_column(db(), 'payments', 'method') || !has_column(db(), 'tenants', 'ref_code') || !has_table(db(), 'ai_docs') || !has_table(db(), 'certificates') || !has_table(db(), 'school_groups') || !has_column(db(), 'tenants', 'group_id') || !has_column(db(), 'payments', 'seats')) migrate();
      try { sec_ready(); } catch (Exception $e) { log_error('sec_ready: ' . $e->getMessage()); }
      $n = (int)one('SELECT COUNT(*) AS n FROM users')['n'];
      out(array_merge($base, array('needsSetup' => $n === 0)));
    } catch (PDOException $e) {
      log_error($e->getMessage());
      out(array_merge($base, array('ok' => false, 'dbError' => explain_db($e) ?: ('Gagal terhubung ke database: ' . $e->getMessage()))));
    }
  }

  if ($route === 'install' && $method === 'POST') {
    if ($CFG) bad(409, 'Pengaturan database sudah ada. Untuk mengubahnya, hapus file api/config.php lewat File Manager.');
    $c = array(
      'host' => trim((string)prop($body, 'host', 'localhost')) ?: 'localhost',
      'port' => (int)prop($body, 'port', 3306) ?: 3306,
      'name' => trim((string)prop($body, 'name', '')),
      'user' => trim((string)prop($body, 'user', '')),
      'pass' => (string)prop($body, 'pass', '')
    );
    if ($c['name'] === '' || $c['user'] === '') bad(400, 'Nama database dan user database wajib diisi.');
    try { $pdo = pdo_connect($c); migrate($pdo); }
    catch (PDOException $e) { bad(400, explain_db($e) ?: ('Gagal terhubung: ' . $e->getMessage())); }
    $php = "<?php\n// Pengaturan database Asesmen Merdeka (dibuat otomatis). Jangan bagikan file ini.\nreturn " . var_export($c, true) . ";\n";
    if (@file_put_contents(CONFIG_FILE, $php) === false) bad(500, 'Koneksi berhasil, tetapi file api/config.php tidak bisa ditulis. Buat file itu lewat File Manager dengan isi: ' . $php);
    @chmod(CONFIG_FILE, 0640);
    out(array('ok' => true));
  }

  if (!$CFG) bad(503, 'Database belum diatur. Buka halaman aplikasi untuk mengisi pengaturan database.');

  /* ---------- publik: harga untuk halaman utama ---------- */
  if ($route === 'public/plans') out(public_platform());

  /* ---------- pembayaran otomatis & referal ---------- */
  bayar_route($route, $seg, $method, $body);
  ai_route($route, $seg, $method, $body);
  cert_route($route, $seg, $method, $body);
  grup_route($route, $seg, $method, $body);
  stat_route($route, $seg, $method, $body);
  kom_route($route, $seg, $method, $body);
  sec_route($route, $seg, $method, $body);

  /* ---------- pemasangan pertama: akun pemilik platform ---------- */
  if ($route === 'setup' && $method === 'POST') {
    migrate();
    if ((int)one('SELECT COUNT(*) AS n FROM users')['n'] > 0) bad(409, 'Aplikasi sudah dipasang. Silakan login.');
    $username = trim((string)prop($body, 'username', '')); $password = prop($body, 'password');
    $name = str_cut(prop($body, 'name', ''), 150) ?: $username;
    if (!valid_username($username)) bad(400, 'Username/email 3–150 karakter tanpa spasi.');
    if (!valid_password($password)) bad(400, 'Password minimal 6 karakter.');
    $school = str_cut(prop($body, 'schoolName', ''), 200) ?: 'Sekolah Saya';
    q('INSERT INTO tenants (name, plan, paid_until, contact_name, contact_email) VALUES (?,?,NULL,?,?)', array($school, 'unlimited', $name, valid_email($username) ? $username : null));
    $tid = (int)db()->lastInsertId();
    q('INSERT INTO users (tenant_id, username, name, pass_hash, role, is_super) VALUES (?,?,?,?,?,1)', array($tid, $username, $name, password_hash($password, PASSWORD_DEFAULT), 'admin'));
    $id = (int)db()->lastInsertId();
    q('INSERT INTO docs (tenant_id, kind, id, data) VALUES (?,?,?,?)', array($tid, 'settings', 'main', jenc(array('schoolName' => $school, 'teacherName' => $name))));
    $p = platform(); $p['brand'] = $p['brand'] ?: 'Asesmen Merdeka';
    out(array('token' => new_session($id), 'user' => public_user(one('SELECT * FROM users WHERE id = ?', array($id)))));
  }

  /* ---------- pendaftaran sekolah baru (masa coba gratis) ---------- */
  if ($route === 'register' && $method === 'POST') {
    if ((int)one('SELECT COUNT(*) AS n FROM users')['n'] === 0) bad(409, 'Aplikasi belum dipasang oleh pemilik.');
    $k = lock_key('register');
    if (is_locked($k, 5)) bad(429, 'Terlalu banyak pendaftaran dari jaringan ini. Coba lagi 10 menit lagi.');
    $school = str_cut(prop($body, 'schoolName', ''), 200);
    $mapel = str_cut(prop($body, 'mapel', ''), 100);
    $name = str_cut(prop($body, 'name', ''), 150);
    $email = strtolower(trim((string)prop($body, 'email', '')));
    $phone = str_cut(preg_replace('/[^0-9+]/', '', (string)prop($body, 'phone', '')), 40);
    $password = prop($body, 'password');
    if (strlen($school) < 3) bad(400, 'Nama sekolah wajib diisi.');
    if ($name === '') bad(400, 'Nama Anda wajib diisi.');
    if (strlen($mapel) < 2) bad(400, 'Pilih mata pelajaran yang Anda ampu.');
    if (!valid_email($email)) bad(400, 'Alamat email tidak valid.');
    if (!valid_password($password)) bad(400, 'Password minimal 6 karakter.');
    if (one('SELECT id FROM users WHERE username = ?', array($email))) bad(409, 'Email ini sudah terdaftar. Silakan masuk.');
    add_fail($k);
    $days = max(0, (int)platform()['trialDays']);
    // satu langganan = satu guru = satu mapel (ruang kerja sendiri)
    pay_ready(); $ref = ref_find(prop($body, 'ref', '')); // diajak lewat kode referal → bonus masa coba
    if ($ref) $days += max(0, min(60, (int)platform()['refTrialBonus']));
    q('INSERT INTO tenants (name, plan, paid_until, contact_name, contact_email, contact_phone, kind, school, referred_by) VALUES (?,?,?,?,?,?,?,?,?)',
      array($name, 'trial', date('Y-m-d H:i:s', time() + $days * 86400), $name, $email, $phone, 'guru', $school, $ref ? (int)$ref['id'] : null));
    $tid = (int)db()->lastInsertId();
    $sjid = new_uid('m');
    q('INSERT INTO users (tenant_id, username, name, pass_hash, role, email, mapel) VALUES (?,?,?,?,?,?,?)', array($tid, $email, $name, password_hash($password, PASSWORD_DEFAULT), 'admin', $email, jenc(array($sjid))));
    $id = (int)db()->lastInsertId();
    q('INSERT INTO docs (tenant_id, kind, id, data) VALUES (?,?,?,?)', array($tid, 'settings', 'main', jenc(array('schoolName' => $school, 'teacherName' => $name))));
    q('INSERT INTO docs (tenant_id, kind, id, data) VALUES (?,?,?,?)', array($tid, 'subjects', $sjid, jenc(array('id' => $sjid, 'name' => $mapel, 'tps' => array()))));
    out(array('token' => new_session($id), 'user' => public_user(one('SELECT * FROM users WHERE id = ?', array($id)))));
  }

  /* ---------- login ---------- */
  if ($route === 'login' && $method === 'POST') {
    $username = trim((string)prop($body, 'username', '')); $password = (string)prop($body, 'password', '');
    $k = lock_key($username);
    if (is_locked($k)) bad(429, 'Terlalu banyak percobaan. Coba lagi 10 menit lagi.');
    // cari akun: username (tanpa beda huruf besar/kecil), lalu email yang terdaftar
    $u = one('SELECT * FROM users WHERE username = ?', array($username));
    if (!$u) $u = one('SELECT * FROM users WHERE LOWER(username) = ? ORDER BY id LIMIT 1', array(strtolower($username)));
    if (!$u && strpos($username, '@') !== false) $u = one('SELECT * FROM users WHERE LOWER(email) = ? ORDER BY id LIMIT 1', array(strtolower($username)));
    // toleransi spasi tak sengaja di awal/akhir password (sering terjadi di HP)
    $okPw = $u && (password_verify($password, $u['pass_hash']) || (trim($password) !== $password && password_verify(trim($password), $u['pass_hash'])));
    if (!$okPw) { add_fail($k); if ($u) aud_sec($u, 'Percobaan masuk gagal (password salah)'); bad(401, $u ? 'Password salah. Periksa huruf besar/kecil, atau minta admin mengatur ulang password.' : 'Email/username tidak terdaftar.'); }
    clear_fail($k);
    // verifikasi dua langkah (bila diaktifkan pengguna): minta kode dari aplikasi autentikator
    if (mfa_needed($u, prop($body, 'trust'))) out(array('need2fa' => true, 'ticket' => mfa_ticket($u), 'name' => $u['name']));
    $tok = new_session((int)$u['id']); sec_login_ok($u);
    out(array('token' => $tok, 'user' => public_user($u)));
  }

  /* ---------- lupa password: tautan atur ulang lewat email ---------- */
  if ($route === 'password/forgot' && $method === 'POST') {
    $login = trim((string)prop($body, 'login', ''));
    $generic = array('ok' => true, 'message' => 'Jika akun tersebut terdaftar dan memiliki email, tautan untuk mengatur ulang password sudah kami kirim. Periksa kotak masuk dan folder Spam. Tautan berlaku 60 menit.');
    if ($login === '' || strlen($login) > 150) bad(400, 'Isi email atau username akun Anda.');
    $kip = lock_key('forgot-ip'); $kac = lock_key('forgot:' . strtolower($login));
    if (is_locked($kip, 10) || is_locked($kac, 3)) bad(429, 'Terlalu banyak permintaan. Coba lagi 10 menit lagi.');
    add_fail($kip); add_fail($kac);
    $u = one('SELECT * FROM users WHERE LOWER(username) = ?', array(strtolower($login)));
    if (!$u && valid_email($login)) $u = one('SELECT * FROM users WHERE LOWER(email) = ? ORDER BY id LIMIT 1', array(strtolower($login)));
    if (!$u) out($generic);
    $to = user_email($u);
    if (!$to) out(array_merge($generic, array('noEmail' => true, 'message' => 'Akun ini belum memiliki email, jadi tautan tidak bisa dikirim. Minta admin sekolah mengatur ulang password Anda di menu Akun Guru, lalu tambahkan email di menu Akun Guru agar fitur ini bisa dipakai.')));
    $tok = bin2hex(random_bytes(32));
    q('DELETE FROM pw_resets WHERE user_id = ? OR expires < ?', array($u['id'], time() - 86400));
    q('INSERT INTO pw_resets (token_hash, user_id, expires) VALUES (?,?,?)', array(hash('sha256', $tok), $u['id'], time() + 3600));
    $link = app_base_url() . 'app.html#reset=' . $tok;
    $e = function ($x) { return htmlspecialchars($x, ENT_QUOTES, 'UTF-8'); };
    list($t, $h) = mail_layout('Atur ulang password', array(
      'Halo ' . $e($u['name']) . ',',
      'Kami menerima permintaan untuk mengatur ulang password akun <b>' . $e($u['username']) . '</b>. Klik tombol di bawah untuk membuat password baru. Tautan ini hanya berlaku <b>60 menit</b> dan hanya bisa dipakai sekali.'
    ), array('Buat Password Baru', $link), 'Jika Anda tidak meminta ini, abaikan email ini — password Anda tidak berubah. Permintaan dari IP ' . $e(client_ip()) . '.');
    try { send_mail($to, 'Atur ulang password ' . platform()['brand'], $t, $h); }
    catch (Exception $ex) { log_error('forgot: ' . $ex->getMessage()); bad(500, 'Email gagal dikirim. Hubungi admin sekolah atau pengelola layanan.'); }
    out(array_merge($generic, array('sentTo' => mask_email($to))));
  }
  if ($route === 'password/check' && $method === 'POST') {
    $r = one('SELECT r.*, u.name, u.username FROM pw_resets r JOIN users u ON u.id = r.user_id WHERE r.token_hash = ?', array(hash('sha256', (string)prop($body, 'token', ''))));
    if (!$r || $r['used'] || $r['expires'] < time()) bad(410, 'Tautan sudah kedaluwarsa atau sudah dipakai. Silakan minta tautan baru lewat "Lupa password".');
    out(array('ok' => true, 'name' => $r['name'], 'username' => $r['username']));
  }
  if ($route === 'password/reset' && $method === 'POST') {
    $k = lock_key('reset');
    if (is_locked($k, 10)) bad(429, 'Terlalu banyak percobaan. Coba lagi 10 menit lagi.');
    $th = hash('sha256', (string)prop($body, 'token', ''));
    $r = one('SELECT * FROM pw_resets WHERE token_hash = ?', array($th));
    if (!$r || $r['used'] || $r['expires'] < time()) { add_fail($k); bad(410, 'Tautan sudah kedaluwarsa atau sudah dipakai. Silakan minta tautan baru lewat "Lupa password".'); }
    $np = prop($body, 'password');
    if (!valid_password($np)) bad(400, 'Password baru minimal 6 karakter.');
    if (!q('UPDATE pw_resets SET used = 1 WHERE token_hash = ? AND used = 0', array($th))->rowCount()) bad(410, 'Tautan ini sudah dipakai.');
    q('UPDATE users SET pass_hash = ? WHERE id = ?', array(password_hash($np, PASSWORD_DEFAULT), $r['user_id']));
    q('DELETE FROM pw_resets WHERE user_id = ?', array($r['user_id']));
    q('DELETE FROM sessions WHERE user_id = ?', array($r['user_id']));
    $u = one('SELECT * FROM users WHERE id = ?', array($r['user_id']));
    notify_password_changed($u, 'lewat tautan lupa password'); aud_sec($u, 'Password diatur ulang lewat tautan lupa password');
    out(array('ok' => true, 'username' => $u['username']));
  }

  if ($route === 'logout') { auth(); q('DELETE FROM sessions WHERE token = ?', array($GLOBALS['TOKEN'])); out(array('ok' => true)); }
  if ($route === 'me') { $u = auth(); out(array('user' => public_user($u), 'subscription' => tenant_info(tenant_of($u)))); }

  if ($route === 'me/password' && $method === 'PUT') {
    $u = auth();
    if (!password_verify((string)prop($body, 'oldPassword', ''), $u['pass_hash'])) bad(400, 'Password lama salah.');
    $np = prop($body, 'newPassword');
    if (!valid_password($np)) bad(400, 'Password baru minimal 6 karakter.');
    q('UPDATE users SET pass_hash = ? WHERE id = ?', array(password_hash($np, PASSWORD_DEFAULT), $u['id']));
    q('DELETE FROM sessions WHERE user_id = ? AND token <> ?', array($u['id'], $GLOBALS['TOKEN']));
    notify_password_changed($u, 'dari menu Akun Guru'); aud_sec($u, 'Password diganti (perangkat lain dikeluarkan)');
    out(array('ok' => true));
  }
  if ($route === 'me/email' && $method === 'PUT') {
    $u = auth();
    if (!password_verify((string)prop($body, 'password', ''), $u['pass_hash'])) bad(400, 'Password salah.');
    $em = strtolower(trim((string)prop($body, 'email', '')));
    if ($em !== '' && !valid_email($em)) bad(400, 'Alamat email tidak valid.');
    q('UPDATE users SET email = ? WHERE id = ?', array($em === '' ? null : $em, $u['id']));
    out(array('ok' => true, 'user' => public_user(one('SELECT * FROM users WHERE id = ?', array($u['id'])))));
  }

  /* ---------- akun guru dalam sekolah (admin sekolah) ---------- */
  if ($seg && $seg[0] === 'users') {
    $u = auth(); admin_only($u); $tid = tenant_of($u);
    if (count($seg) === 1 && $method === 'GET') {
      $list = rows('SELECT id, username, name, role, email, created_at FROM users WHERE tenant_id = ? ORDER BY id', array($tid));
      foreach ($list as &$x) $x['id'] = (int)$x['id'];
      out(array('users' => $list));
    }
    require_active($u);
    if (count($seg) === 1 && $method === 'POST') {
      if (empty($u['is_super'])) bad(403, 'Satu langganan hanya untuk satu guru. Guru lain silakan mendaftar sendiri di halaman depan dengan mapel yang diampu.');
      $un = strtolower(trim((string)prop($body, 'username', ''))); $pw = trim((string)prop($body, 'password', ''));
      if (!valid_username($un)) bad(400, 'Username/email 3–150 karakter tanpa spasi.');
      if (!valid_password($pw)) bad(400, 'Password minimal 6 karakter.');
      if (one('SELECT id FROM users WHERE LOWER(username) = ? OR LOWER(email) = ?', array($un, $un))) bad(409, 'Username sudah dipakai.');
      $nm = str_cut(prop($body, 'name', ''), 150) ?: $un;
      $em = strtolower(trim((string)prop($body, 'email', '')));
      if ($em !== '' && !valid_email($em)) bad(400, 'Alamat email tidak valid.');
      q('INSERT INTO users (tenant_id, username, name, pass_hash, role, email) VALUES (?,?,?,?,?,?)', array($tid, $un, $nm, password_hash($pw, PASSWORD_DEFAULT), prop($body, 'role') === 'admin' ? 'admin' : 'guru', $em === '' ? null : $em));
      out(array('ok' => true));
    }
    $id = isset($seg[1]) ? (int)$seg[1] : 0;
    if (!one('SELECT id FROM users WHERE id = ? AND tenant_id = ?', array($id, $tid))) bad(404, 'Akun tidak ditemukan.');
    if (count($seg) === 3 && $seg[2] === 'password' && $method === 'PUT') {
      $pw = trim((string)prop($body, 'password', ''));
      if (!valid_password($pw)) bad(400, 'Password minimal 6 karakter.');
      q('UPDATE users SET pass_hash = ? WHERE id = ?', array(password_hash($pw, PASSWORD_DEFAULT), $id));
      q('DELETE FROM sessions WHERE user_id = ?', array($id));
      out(array('ok' => true));
    }
    if (count($seg) === 3 && $seg[2] === 'email' && $method === 'PUT') {
      $em = strtolower(trim((string)prop($body, 'email', '')));
      if ($em !== '' && !valid_email($em)) bad(400, 'Alamat email tidak valid.');
      q('UPDATE users SET email = ? WHERE id = ? AND tenant_id = ?', array($em === '' ? null : $em, $id, $tid));
      out(array('ok' => true));
    }
    if (count($seg) === 2 && $method === 'DELETE') {
      if ($id === (int)$u['id']) bad(400, 'Tidak bisa menghapus akun sendiri.');
      q('DELETE FROM sessions WHERE user_id = ?', array($id));
      q('DELETE FROM users WHERE id = ? AND tenant_id = ?', array($id, $tid));
      out(array('ok' => true));
    }
  }

  /* ---------- data aplikasi per sekolah ---------- */
  $DOC_KINDS = array('settings', 'classes', 'subjects', 'assessments', 'questionSets', 'lmsItems', 'presensi', 'jurnal', 'raporx', 'jadwal', 'projek', 'arsip', 'perangkat');
  $exam_code_of = function ($kind, $data) {
    return ($kind === 'assessments' && prop($data, 'examOpen') && prop($data, 'examCode')) ? substr(strtoupper((string)$data->examCode), 0, 16) : null;
  };

  if ($route === 'state') {
    $u = auth(); $tid = tenant_of($u);
    try { token_sweep_expired($tid); } catch (Exception $e) { log_error('sweep: ' . $e->getMessage()); }
    $settings = '{}'; $lists = array('classes' => array(), 'subjects' => array(), 'assessments' => array(), 'questionSets' => array(), 'lmsItems' => array(), 'presensi' => array(), 'jurnal' => array(), 'raporx' => array(), 'jadwal' => array(), 'projek' => array(), 'arsip' => array(), 'perangkat' => array());
    $names = array(); foreach (rows('SELECT id, name FROM users WHERE tenant_id = ?', array($tid)) as $x) $names[(int)$x['id']] = $x['name'];
    $allowed = user_mapel($u); $okAsm = array();
    foreach (rows('SELECT kind, id, data, updated_by FROM docs WHERE tenant_id = ?', array($tid)) as $d) {
      if ($d['kind'] === 'settings') { $settings = $d['data']; continue; }
      if (!isset($lists[$d['kind']])) continue;
      if ($allowed && !mapel_ok($allowed, $d['kind'], $d['id'], json_decode($d['data']))) continue;
      if ($d['kind'] === 'assessments') $okAsm[$d['id']] = true;
      if ($d['kind'] === 'assessments' && $d['updated_by'] && strpos($d['data'], '"ownerId"') === false) {
        $o = json_decode($d['data']);
        if ($o) { $o->ownerId = (int)$d['updated_by']; $o->ownerName = isset($names[(int)$d['updated_by']]) ? $names[(int)$d['updated_by']] : ''; $d['data'] = jenc($o); }
      }
      $lists[$d['kind']][] = $d['data'];
    }
    $map = function ($sql, $col) use ($tid, $allowed, $okAsm) {
      $g = array();
      foreach (rows($sql, array($tid)) as $r) { if ($allowed && !isset($okAsm[$r['a']])) continue; $g[$r['a']][] = jenc((string)$r['s']) . ':' . $r[$col]; }
      $parts = array();
      foreach ($g as $a => $items) $parts[] = jenc((string)$a) . ':{' . implode(',', $items) . '}';
      return '{' . implode(',', $parts) . '}';
    };
    $themeJson = $u['theme'] ? $u['theme'] : 'null';
    $json = '{"state":{"settings":' . $settings;
    foreach ($lists as $k => $items) $json .= ',' . jenc($k) . ':[' . implode(',', $items) . ']';
    $json .= ',"scores":' . $map('SELECT assessment_id a, student_id s, value FROM scores WHERE tenant_id = ?', 'value');
    $json .= ',"submissions":' . $map('SELECT assessment_id a, student_id s, data FROM submissions WHERE tenant_id = ?', 'data');
    $json .= ',"theme":' . $themeJson . '},"user":' . jenc(public_user($u)) . ',"subscription":' . jenc(tenant_info($tid)) . '}';
    out($json);
  }

  if ($route === 'sync' && $method === 'POST') {
    $u = auth(); $uid = (int)$u['id']; $tid = tenant_of($u); $n = 0; $rejected = 0;
    $isAdmin = $u['role'] === 'admin'; $allowed = user_mapel($u);
    // Paket soal: guru hanya boleh mengubah/menghapus miliknya sendiri; admin sekolah boleh semuanya
    /** Pemilik dokumen: false = belum ada, angka = id guru, null = tidak diketahui (data lama). */
    $docOwner = function ($kind, $id) use ($tid) {
      $r = one('SELECT data, updated_by FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($tid, $kind, $id)); if (!$r) return false;
      $d = json_decode($r['data']); $o = $d ? prop($d, 'ownerId') : null;
      if ($o === null && $kind === 'assessments' && $r['updated_by']) $o = (int)$r['updated_by'];
      return $o === null ? null : (int)$o;
    };
    $qsOwner = function ($id) use ($docOwner) { return $docOwner('questionSets', $id); };
    $lmsOwner = function ($id) use ($docOwner) { return $docOwner('lmsItems', $id); };
    $asmCache = array();
    /** Boleh mengubah nilai/jawaban asesmen ini? */
    $canAsm = function ($aid) use ($docOwner, $isAdmin, $uid, &$asmCache) {
      if ($isAdmin) return true;
      if (!array_key_exists($aid, $asmCache)) $asmCache[$aid] = $docOwner('assessments', $aid);
      $o = $asmCache[$aid];
      return $o === false || $o === null || $o === $uid;
    };
    $theme = prop($body, 'theme');
    $onlyTheme = !prop($body, 'docs') && !prop($body, 'delDocs') && !prop($body, 'scores') && !prop($body, 'delScores') && !prop($body, 'subs') && !prop($body, 'delSubs');
    if (!$onlyTheme) require_active($u);
    // v5.42: kumpulkan perubahan untuk Riwayat Perubahan (ditulis setelah data tersimpan)
    $aud = array(); $audDelAsm = array();
    $audPut = function ($kind, $act, $target, $label, $cls, $changes, $extra = null) use (&$aud) {
      $k = $kind . '|' . $act . '|' . $target;
      if (!isset($aud[$k])) $aud[$k] = array('kind' => $kind, 'act' => $act, 'target' => $target, 'label' => $label, 'cls' => $cls, 'c' => array(), 'x' => $extra);
      foreach ($changes as $c) $aud[$k]['c'][] = $c;
    };
    $pdo = db(); $pdo->beginTransaction();
    try {
      foreach ((array)prop($body, 'docs', array()) as $d) {
        $kind = prop($d, 'kind'); $id = clean_id(prop($d, 'id')); $data = prop($d, 'data');
        if (!in_array($kind, $DOC_KINDS, true) || !$id || !is_object($data)) continue;
        if ($allowed && !mapel_ok($allowed, $kind, $id, $data)) { $rejected++; continue; }
        if ($allowed && $kind === 'arsip') { $oa = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'arsip' AND id = ?", array($tid, $id)); if ($oa && !mapel_ok($allowed, 'arsip', $id, json_decode($oa['data']))) { $rejected++; continue; } }
        if ($kind === 'questionSets') {
          $owner = $qsOwner($id);
          if ($owner === false) { if (!prop($data, 'ownerId') || !$isAdmin) { $data->ownerId = $uid; $data->ownerName = $u['name']; } }
          elseif (!$isAdmin && (int)$owner !== $uid) { $rejected++; continue; }
          else { $data->ownerId = $owner === null ? ($isAdmin ? prop($data, 'ownerId') : $uid) : $owner; }
        }
        if ($kind === 'jurnal') {
          $owner = $docOwner('jurnal', $id);
          if ($owner === false) { $data->ownerId = $uid; $data->ownerName = $u['name']; }
          elseif (!$isAdmin && (int)$owner !== $uid) { $rejected++; continue; }
          else { $data->ownerId = $owner === null ? $uid : $owner; }
        }
        if ($kind === 'lmsItems') {
          $owner = $lmsOwner($id);
          if ($owner === false) { if (!prop($data, 'ownerId') || !$isAdmin) { $data->ownerId = $uid; $data->ownerName = $u['name']; } }
          elseif (!$isAdmin && (int)$owner !== $uid) { $rejected++; continue; }
          else { $data->ownerId = $owner === null ? ($isAdmin ? prop($data, 'ownerId') : $uid) : $owner; }
        }
        // kode kelas online dibuat server: jangan sampai hilang tertimpa data kelas lama dari perangkat lain
        if ($kind === 'classes' && !prop($data, 'lmsCode')) { $oldC = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'classes' AND id = ?", array($tid, $id)); $oc = $oldC ? json_decode($oldC['data']) : null; if ($oc && prop($oc, 'lmsCode')) $data->lmsCode = $oc->lmsCode; }
        if ($kind === 'assessments') {
          $owner = $docOwner('assessments', $id);
          if ($owner === false || $owner === null) {
            if (!$isAdmin || !prop($data, 'ownerId')) { $data->ownerId = $uid; $data->ownerName = $u['name']; }
          } elseif (!$isAdmin && $owner !== $uid) { $rejected++; continue; }
          else { $data->ownerId = $owner; if (!prop($data, 'ownerName')) { $on = one('SELECT name FROM users WHERE id = ?', array($owner)); $data->ownerName = $on ? $on['name'] : ''; } }
          $asmCache[$id] = (int)$data->ownerId;
        }
        $audOld = in_array($kind, array('presensi', 'raporx', 'classes'), true) ? one('SELECT data FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($tid, $kind, $id)) : null;
        q('INSERT INTO docs (tenant_id, kind, id, data, exam_code, updated_by) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE data = VALUES(data), exam_code = VALUES(exam_code), updated_by = VALUES(updated_by)',
          array($tid, $kind, $id, jenc($data), $exam_code_of($kind, $data), $uid));
        $n++;
        if (in_array($kind, array('presensi', 'raporx'), true) || ($kind === 'classes' && $audOld)) {
          try { list($ch, $lb, $cn) = aud_doc_diff($tid, $kind, $audOld ? json_decode($audOld['data']) : null, $data);
            if ($ch) $audPut($kind === 'raporx' ? 'rapor' : ($kind === 'classes' ? 'data' : 'presensi'), 'ubah', $id, $kind === 'classes' ? 'Data kelas & murid' : ($kind === 'raporx' ? 'Data rapor ' . $lb : 'Presensi ' . $lb), $cn, $ch);
          } catch (Exception $e) { log_error('audit-diff: ' . $e->getMessage()); }
        }
      }
      foreach ((array)prop($body, 'delDocs', array()) as $d) {
        $kind = prop($d, 'kind'); $id = clean_id(prop($d, 'id'));
        if (!in_array($kind, $DOC_KINDS, true) || !$id) continue;
        if ($allowed) { $od = one('SELECT data FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($tid, $kind, $id)); if ($od && !mapel_ok($allowed, $kind, $id, json_decode($od['data']))) { $rejected++; continue; } if ($kind === 'subjects') { $rejected++; continue; } }
        if ($kind === 'questionSets' && !$isAdmin) { $owner = $qsOwner($id); if ($owner !== false && (int)$owner !== $uid) { $rejected++; continue; } }
        if ($kind === 'lmsItems' && !$isAdmin) { $owner = $lmsOwner($id); if ($owner !== false && (int)$owner !== $uid) { $rejected++; continue; } }
        if ($kind === 'jurnal' && !$isAdmin) { $owner = $docOwner('jurnal', $id); if ($owner !== false && (int)$owner !== $uid) { $rejected++; continue; } }
        if ($kind === 'assessments' && !$canAsm($id)) { $rejected++; continue; }
        if (($kind === 'classes' || $kind === 'subjects' || $kind === 'arsip') && !$isAdmin) { $rejected++; continue; }
        $audOld = one('SELECT data FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($tid, $kind, $id));
        if ($audOld) {
          if ($kind === 'assessments') { aud_asm($tid, $id); $audDelAsm[$id] = true; } // simpan judul & nama murid sebelum terhapus
          $oo = json_decode($audOld['data']); $cn = '';
          if ($oo && prop($oo, 'classId')) { $cc = aud_class($tid, (string)$oo->classId); $cn = $cc['name']; }
          $audPut('data', 'hapus', $id, aud_doc_title($kind, $oo), $kind === 'classes' ? (string)prop($oo, 'name', '') : $cn, array(), array('jenis' => $kind, 'murid' => $kind === 'classes' ? count((array)prop($oo, 'students', array())) : null));
        }
        q('DELETE FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($tid, $kind, $id)); $n++;
      }
      foreach ((array)prop($body, 'scores', array()) as $s) {
        $a = clean_id(prop($s, 'a')); $st = clean_id(prop($s, 's'));
        if (!$a || !$st) continue;
        if (!$canAsm($a)) { $rejected++; continue; }
        $ov = one('SELECT value FROM scores WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $a, $st));
        $o1 = $ov ? aud_val(json_decode($ov['value'])) : null; $v1 = aud_val(prop($s, 'v'));
        if (jenc($o1) !== jenc($v1)) { $ax = aud_asm($tid, $a); $audPut('nilai', 'ubah', $a, $ax['title'], $ax['cls'], array(array('s' => $st, 'n' => isset($ax['names'][$st]) ? $ax['names'][$st] : '', 'o' => $o1, 'v' => $v1))); }
        q('INSERT INTO scores (tenant_id, assessment_id, student_id, value) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE value = VALUES(value)', array($tid, $a, $st, jenc(prop($s, 'v')))); $n++;
      }
      foreach ((array)prop($body, 'delScores', array()) as $s) {
        $a = clean_id(prop($s, 'a')); $st = prop($s, 's');
        if (!$a) continue;
        if (!$canAsm($a)) { $rejected++; continue; }
        $ax = aud_asm($tid, $a); $ch = array();
        foreach (rows('SELECT student_id, value FROM scores WHERE tenant_id = ? AND assessment_id = ?' . ($st === '*' ? '' : ' AND student_id = ?'), $st === '*' ? array($tid, $a) : array($tid, $a, (string)$st)) as $r) { $o1 = aud_val(json_decode($r['value'])); if ($o1 !== null) $ch[] = array('s' => $r['student_id'], 'n' => isset($ax['names'][$r['student_id']]) ? $ax['names'][$r['student_id']] : '', 'o' => $o1, 'v' => null); }
        if ($ch) $audPut('nilai', $st === '*' || isset($audDelAsm[$a]) ? 'hapus' : 'ubah', $a, $ax['title'], $ax['cls'], $ch);
        if ($st === '*') q('DELETE FROM scores WHERE tenant_id = ? AND assessment_id = ?', array($tid, $a));
        elseif (clean_id($st)) q('DELETE FROM scores WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $a, $st));
        $n++;
      }
      foreach ((array)prop($body, 'subs', array()) as $s) {
        $a = clean_id(prop($s, 'a')); $st = clean_id(prop($s, 's'));
        if (!$a || !$st) continue;
        if (!$canAsm($a)) { $rejected++; continue; }
        q('INSERT INTO submissions (tenant_id, assessment_id, student_id, data) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE data = VALUES(data)', array($tid, $a, $st, jenc(prop($s, 'd')))); $n++;
      }
      foreach ((array)prop($body, 'delSubs', array()) as $s) {
        $a = clean_id(prop($s, 'a')); $st = prop($s, 's');
        if (!$a) continue;
        if (!$canAsm($a)) { $rejected++; continue; }
        if ($st === '*') q('DELETE FROM submissions WHERE tenant_id = ? AND assessment_id = ?', array($tid, $a));
        elseif (clean_id($st)) q('DELETE FROM submissions WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $a, $st));
        $n++;
      }
      if (is_object($theme)) { q('UPDATE users SET theme = ? WHERE id = ?', array(jenc($theme), $uid)); $n++; }
      $pdo->commit();
    } catch (Exception $e) { $pdo->rollBack(); throw $e; }
    foreach ($aud as $x) aud_add($tid, $u, $x['kind'], $x['act'], $x['target'], $x['label'], $x['cls'], $x['c'], $x['x']);
    out(array('ok' => true, 'applied' => $n, 'rejected' => $rejected));
  }

  if ($route === 'import' && $method === 'POST') {
    $u = auth(); admin_only($u); require_active($u); $tid = tenant_of($u);
    $d = prop($body, 'state');
    if (!is_object($d) || !is_array(prop($d, 'classes'))) bad(400, 'Format cadangan tidak dikenali.');
    // v5.42: simpan cadangan pengaman di server sebelum data diganti
    try { bk_make($tid, 'pulih', $u, 'Otomatis sebelum memulihkan dari file ' . date('d-m-Y H:i')); } catch (Exception $e) { log_error('cadangan-import: ' . $e->getMessage()); }
    bk_import($tid, $d);
    aud_add($tid, $u, 'cadangan', 'pulih', 'file', 'Data dipulihkan dari file cadangan (.json)', '', array());
    out(array('ok' => true));
  }

  /* ---------- langganan sekolah ---------- */
  if ($route === 'billing' && $method === 'GET') {
    $u = auth(); $tid = tenant_of($u); $p = platform();
    pay_ready(); $pays = rows('SELECT id, plan_id, plan_name, months, amount, note, status, admin_note, created_at, decided_at, method, discount, (proof IS NOT NULL AND proof <> \'\') AS has_proof FROM payments WHERE tenant_id = ? ORDER BY id DESC LIMIT 50', array($tid));
    foreach ($pays as &$x) { $x['id'] = (int)$x['id']; $x['months'] = (int)$x['months']; $x['amount'] = (int)$x['amount']; $x['has_proof'] = (bool)$x['has_proof']; }
    out(array('subscription' => tenant_info($tid), 'plans' => $p['plans'], 'bankInfo' => $p['bankInfo'], 'payMethod' => $p['payMethod'], 'qris' => $p['qris'], 'whatsapp' => $p['whatsapp'], 'email' => $p['email'], 'payments' => $pays, 'isAdmin' => $u['role'] === 'admin', 'gateway' => gateway_on() ? gateway_config()['provider'] : 'off', 'refDiscount' => ref_discount($tid, 100)));
  }
  if ($route === 'billing/pay' && $method === 'POST') {
    $u = auth(); admin_only($u); $tid = tenant_of($u);
    $plan = find_plan((string)prop($body, 'planId', ''));
    if (!$plan) bad(400, 'Paket tidak ditemukan.');
    $proof = (string)prop($body, 'proof', '');
    if ($proof !== '' && !preg_match('#^data:image/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$#', $proof)) bad(400, 'Bukti pembayaran harus berupa gambar.');
    if (strlen($proof) > 3 * 1024 * 1024) bad(400, 'Gambar bukti pembayaran terlalu besar.');
    if ($proof === '') bad(400, 'Unggah foto/screenshot bukti pembayaran.');
    if ((int)one("SELECT COUNT(*) AS n FROM payments WHERE tenant_id = ? AND status = 'pending'", array($tid))['n'] >= 3) bad(429, 'Masih ada pembayaran yang menunggu verifikasi.');
    $info = tenant_info($tid);
    pay_ready(); $disc = ref_discount($tid, (int)$plan['price']);
    $amount = (int)$plan['price'] - $disc + $info['uniqueCode'];
    grup_ready();
    q('INSERT INTO payments (tenant_id, user_id, plan_id, plan_name, months, amount, proof, note, discount, seats) VALUES (?,?,?,?,?,?,?,?,?,?)',
      array($tid, $u['id'], $plan['id'], $plan['name'], (int)$plan['months'], $amount, $proof, str_cut(prop($body, 'note', ''), 500), $disc, plan_seats($plan)));
    out(array('ok' => true));
  }

  /* ---------- Integrasi e-Rapor (v5.31) ---------- */
  // guru: buat/ganti kunci API (disimpan sebagai hash)
  if ($route === 'erapor-key') {
    $u = auth(); admin_only($u); $tid = tenant_of($u);
    if ($method === 'GET') { $t = one('SELECT erapor_key FROM tenants WHERE id = ?', array($tid)); out(array('has' => !empty($t['erapor_key']))); }
    if ($method === 'POST') { require_active($u); $key = 'er_' . bin2hex(random_bytes(20)); q('UPDATE tenants SET erapor_key = ? WHERE id = ?', array(hash('sha256', $key), $tid)); out(array('key' => $key)); }
    if ($method === 'DELETE') { q('UPDATE tenants SET erapor_key = NULL WHERE id = ?', array($tid)); out(array('ok' => true)); }
  }
  // guru: simpan rekap nilai rapor terbaru per kelas (dihitung di aplikasi dengan rumus yang sama dengan Rekap Nilai Rapor)
  if ($route === 'erapor-snap' && $method === 'POST') {
    $u = auth(); $tid = tenant_of($u);
    $cid = clean_id(prop($body, 'classId')); if (!$cid) bad(400, 'Kelas tidak valid.');
    $allowed = user_mapel($u); $rows = array();
    foreach ((array)prop($body, 'rows', array()) as $r) {
      $mp = array(); foreach ((array)prop($r, 'mapel', array()) as $m) { if ($allowed && !in_array((string)prop($m, 'subjectId'), $allowed, true)) continue; $mp[] = $m; }
      $r->mapel = $mp; $rows[] = $r;
    }
    $old = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'raporsnap' AND id = ?", array($tid, 'rs_' . $cid));
    $snap = array('classId' => $cid, 'kelas' => str_cut(prop($body, 'kelas', ''), 100), 'periode' => str_cut(prop($body, 'periode', ''), 40), 'dibuat' => date('c'), 'guru' => $u['name'], 'murid' => $rows);
    q('INSERT INTO docs (tenant_id, kind, id, data, updated_by) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE data = VALUES(data), updated_by = VALUES(updated_by)', array($tid, 'raporsnap', 'rs_' . $cid, jenc($snap), (int)$u['id']));
    out(array('ok' => true, 'dibuat' => $snap['dibuat']));
  }
  // e-Rapor (aplikasi lain): baca data dengan kunci API — hanya-baca
  if ($seg && $seg[0] === 'erapor' && $method === 'GET') {
    $key = !empty($_SERVER['HTTP_X_API_KEY']) ? trim($_SERVER['HTTP_X_API_KEY']) : (isset($_GET['key']) ? trim((string)$_GET['key']) : '');
    if (!preg_match('/^er_[a-f0-9]{40}$/', $key)) bad(401, 'Kunci API tidak valid.');
    $k = lock_key('erapor');
    if (is_locked($k, 20)) bad(429, 'Terlalu banyak percobaan.');
    $t = one('SELECT * FROM tenants WHERE erapor_key = ?', array(hash('sha256', $key)));
    if (!$t) { add_fail($k); bad(401, 'Kunci API tidak dikenal.'); }
    $tid = (int)$t['id']; $ti = tenant_info($t);
    if (!$ti['active']) bad(402, 'Langganan akun ini tidak aktif.');
    $what = isset($seg[1]) ? $seg[1] : '';
    $classes = array(); foreach (rows("SELECT id, data FROM docs WHERE tenant_id = ? AND kind = 'classes'", array($tid)) as $r) $classes[$r['id']] = json_decode($r['data']);
    $set = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'settings' AND id = 'main'", array($tid)); $set = $set ? json_decode($set['data']) : new stdClass();
    $kelas = isset($_GET['kelas']) ? clean_id($_GET['kelas']) : '';
    $info = array('guru' => $t['name'], 'sekolah' => $t['school'] ?: prop($set, 'schoolName', ''), 'tahunAjaran' => prop($set, 'tahunAjaran', ''), 'semester' => prop($set, 'semester', ''));
    if ($what === 'kelas') {
      $out = array(); foreach ($classes as $cid => $c) { if (!$c) continue; $ms = array();
        foreach ((array)prop($c, 'students', array()) as $m) $ms[] = array('id' => prop($m, 'id'), 'nama' => prop($m, 'name', ''), 'nis' => prop($m, 'nis', ''), 'nisn' => prop($m, 'nisn', ''), 'jk' => prop($m, 'gender', prop($m, 'jk', '')));
        $out[] = array('id' => $cid, 'nama' => prop($c, 'name', ''), 'fase' => prop($c, 'fase', ''), 'murid' => $ms); }
      out(array_merge($info, array('kelas' => $out)));
    }
    if ($what === 'nilai') {
      $list = array();
      foreach (rows("SELECT id, data FROM docs WHERE tenant_id = ? AND kind = 'raporsnap'", array($tid)) as $r) { $o = json_decode($r['data']); if (!$o || ($kelas && prop($o, 'classId') !== $kelas)) continue;
        foreach ((array)prop($o, 'murid', array()) as $mm) foreach ((array)prop($mm, 'mapel', array()) as $mp) if (is_object(prop($mp, 'predikat'))) { $pk = $mp->predikat; $mp->predikat = prop($pk, 'label'); $mp->predikatNama = prop($pk, 'name'); }
        $list[] = $o; }
      if ($kelas && !$list) bad(404, 'Belum ada data nilai untuk kelas ini. Guru perlu membuka menu Cetak Rapor sekali agar data dikirim.');
      out(array_merge($info, array('nilai' => $list)));
    }
    if ($what === 'kehadiran') {
      $y = (int)substr((string)prop($set, 'tahunAjaran', date('Y')), 0, 4) ?: (int)date('Y');
      $from = isset($_GET['dari']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $_GET['dari']) ? $_GET['dari'] : (prop($set, 'semester') === 'genap' ? ($y + 1) . '-01-01' : $y . '-07-01');
      $to = isset($_GET['sampai']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $_GET['sampai']) ? $_GET['sampai'] : (prop($set, 'semester') === 'genap' ? ($y + 1) . '-06-30' : $y . '-12-31');
      $acc = array();
      foreach (rows("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'presensi'", array($tid)) as $r) {
        $d = json_decode($r['data']); if (!$d) continue; $cid = (string)prop($d, 'classId'); $dt = (string)prop($d, 'date');
        if (($kelas && $cid !== $kelas) || $dt < $from || $dt > $to) continue;
        if (!isset($acc[$cid])) $acc[$cid] = array('hari' => 0, 'murid' => array()); $acc[$cid]['hari']++;
        foreach ((array)prop($d, 'marks', array()) as $sid => $mk) { if (!isset($acc[$cid]['murid'][$sid])) $acc[$cid]['murid'][$sid] = array('H' => 0, 'S' => 0, 'I' => 0, 'A' => 0); if (isset($acc[$cid]['murid'][$sid][$mk])) $acc[$cid]['murid'][$sid][$mk]++; }
      }
      // ganti manual dari menu Cetak Rapor (bila ada)
      $px = array(); foreach (rows("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'raporx'", array($tid)) as $r) { $o = json_decode($r['data']); if ($o) $px[(string)prop($o, 'classId')] = (array)prop($o, 'students', array()); }
      $out = array();
      foreach ($classes as $cid => $c) { if (!$c || ($kelas && $cid !== $kelas)) continue; $ms = array();
        foreach ((array)prop($c, 'students', array()) as $m) { $sid = (string)prop($m, 'id'); $a = isset($acc[$cid]['murid'][$sid]) ? $acc[$cid]['murid'][$sid] : array('H' => 0, 'S' => 0, 'I' => 0, 'A' => 0);
          $ov = isset($px[$cid][$sid]) ? $px[$cid][$sid] : null;
          foreach (array('S' => 'sakit', 'I' => 'izin', 'A' => 'alpa') as $kk => $nm) if ($ov && is_numeric(prop($ov, $nm))) $a[$kk] = (int)$ov->$nm;
          $ms[] = array('id' => $sid, 'nama' => prop($m, 'name', ''), 'nis' => prop($m, 'nis', ''), 'nisn' => prop($m, 'nisn', ''), 'hadir' => $a['H'], 'sakit' => $a['S'], 'izin' => $a['I'], 'alpa' => $a['A']); }
        $out[] = array('id' => $cid, 'nama' => prop($c, 'name', ''), 'hariEfektif' => isset($acc[$cid]) ? $acc[$cid]['hari'] : 0, 'murid' => $ms); }
      out(array_merge($info, array('dari' => $from, 'sampai' => $to, 'kehadiran' => $out)));
    }
    bad(404, 'Gunakan erapor/kelas, erapor/nilai, atau erapor/kehadiran.');
  }

  /* ---------- panel pemilik platform ---------- */
  if ($seg && $seg[0] === 'owner') {
    $u = auth(); super_only($u);
    $sub = isset($seg[1]) ? $seg[1] : '';

    if ($sub === 'overview' && $method === 'GET') {
      $ts = rows('SELECT * FROM tenants ORDER BY id DESC');
      $users = array(); foreach (rows('SELECT tenant_id, COUNT(*) n FROM users GROUP BY tenant_id') as $r) $users[(int)$r['tenant_id']] = (int)$r['n'];
      $students = array(); $asm = array();
      foreach (rows("SELECT tenant_id, kind, data FROM docs WHERE kind IN ('classes','assessments')") as $r) {
        $t = (int)$r['tenant_id'];
        if ($r['kind'] === 'classes') { $c = json_decode($r['data']); $students[$t] = (isset($students[$t]) ? $students[$t] : 0) + count((array)prop($c, 'students', array())); }
        else $asm[$t] = (isset($asm[$t]) ? $asm[$t] : 0) + 1;
      }
      $paid = array(); foreach (rows("SELECT tenant_id, SUM(amount) s FROM payments WHERE status = 'approved' GROUP BY tenant_id") as $r) $paid[(int)$r['tenant_id']] = (int)$r['s'];
      $list = array();
      $subName = array(); foreach (rows("SELECT tenant_id, id, data FROM docs WHERE kind = 'subjects'") as $r) { $o = json_decode($r['data']); $subName[(int)$r['tenant_id']][$r['id']] = prop($o, 'name', ''); }
      $mapelNames = function ($tid) use ($subName) { $out = array(); foreach (rows('SELECT mapel FROM users WHERE tenant_id = ? AND is_super = 0', array($tid)) as $x) foreach ((array)json_decode((string)$x['mapel'], true) as $sid) if (isset($subName[$tid][$sid])) $out[] = $subName[$tid][$sid]; return array_values(array_unique($out)); };
      foreach ($ts as $t) {
        $id = (int)$t['id'];
        $admin = one("SELECT id, username FROM users WHERE tenant_id = ? AND role = 'admin' ORDER BY id LIMIT 1", array($id));
        $list[] = array_merge(tenant_info($t), array(
          'contactName' => $t['contact_name'], 'contactEmail' => $t['contact_email'], 'contactPhone' => $t['contact_phone'], 'createdAt' => $t['created_at'],
          'users' => isset($users[$id]) ? $users[$id] : 0, 'students' => isset($students[$id]) ? $students[$id] : 0, 'assessments' => isset($asm[$id]) ? $asm[$id] : 0,
          'revenue' => isset($paid[$id]) ? $paid[$id] : 0, 'adminId' => $admin ? (int)$admin['id'] : null, 'adminUser' => $admin ? $admin['username'] : null, 'mapelNames' => $mapelNames($id)
        ));
      }
      pay_ready(); $pending = (int)one("SELECT COUNT(*) n FROM payments WHERE status = 'pending' AND method = 'manual'")['n'];
      $revenue = (int)one("SELECT COALESCE(SUM(amount),0) s FROM payments WHERE status = 'approved'")['s'];
      $month = (int)one("SELECT COALESCE(SUM(amount),0) s FROM payments WHERE status = 'approved' AND decided_at >= ?", array(date('Y-m-01 00:00:00')))['s'];
      out(array('tenants' => $list, 'pending' => $pending, 'revenue' => $revenue, 'revenueMonth' => $month, 'platform' => platform(), 'mail' => mail_config_public()));
    }

    if ($sub === 'tenants' && isset($seg[2]) && $method === 'PUT') {
      $id = (int)$seg[2];
      $t = one('SELECT * FROM tenants WHERE id = ?', array($id));
      if (!$t) bad(404, 'Sekolah tidak ditemukan.');
      if (property_exists($body, 'suspended')) q('UPDATE tenants SET suspended = ? WHERE id = ?', array($body->suspended ? 1 : 0, $id));
      if (property_exists($body, 'name') && str_cut($body->name, 200) !== '') q('UPDATE tenants SET name = ? WHERE id = ?', array(str_cut($body->name, 200), $id));
      if (property_exists($body, 'unlimited') && $body->unlimited) q("UPDATE tenants SET paid_until = NULL, plan = 'unlimited' WHERE id = ?", array($id));
      if (property_exists($body, 'addDays') && (int)$body->addDays !== 0) {
        $base = ($t['paid_until'] !== null && strtotime($t['paid_until']) > time()) ? strtotime($t['paid_until']) : time();
        q('UPDATE tenants SET paid_until = ?, plan = IF(plan = \'unlimited\', \'manual\', plan) WHERE id = ?', array(date('Y-m-d H:i:s', $base + (int)$body->addDays * 86400), $id));
      }
      if (property_exists($body, 'setUntil') && is_string($body->setUntil) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $body->setUntil)) {
        q('UPDATE tenants SET paid_until = ?, plan = IF(plan = \'unlimited\', \'manual\', plan) WHERE id = ?', array($body->setUntil . ' 23:59:59', $id));
      }
      out(array('ok' => true, 'tenant' => tenant_info($id)));
    }

    /* ---- akun guru individu: detail pelanggan, ubah mapel, pisahkan sekolah ---- */
    if ($sub === 'tenants' && isset($seg[2]) && isset($seg[3]) && $seg[3] === 'detail' && $method === 'GET') {
      $id = (int)$seg[2]; $t = one('SELECT * FROM tenants WHERE id = ?', array($id)); if (!$t) bad(404, 'Pelanggan tidak ditemukan.');
      $subs = array(); foreach (rows("SELECT id, data FROM docs WHERE tenant_id = ? AND kind = 'subjects'", array($id)) as $r) { $o = json_decode($r['data']); $subs[] = array('id' => $r['id'], 'name' => prop($o, 'name', '')); }
      $cnt = array(); // per guru: mapel yang pernah dipakai + jumlah data
      foreach (rows("SELECT kind, data, updated_by FROM docs WHERE tenant_id = ? AND kind IN ('assessments','questionSets','lmsItems')", array($id)) as $r) {
        $o = json_decode($r['data']); $own = (int)(prop($o, 'ownerId') ?: ($r['kind'] === 'assessments' ? $r['updated_by'] : 0)); if (!$own) continue;
        if (!isset($cnt[$own])) $cnt[$own] = array('assessments' => 0, 'questionSets' => 0, 'lmsItems' => 0, 'subjects' => array());
        $cnt[$own][$r['kind']]++; $sj = (string)prop($o, 'subjectId', ''); if ($sj !== '') $cnt[$own]['subjects'][$sj] = 1;
      }
      $users = array();
      foreach (rows('SELECT * FROM users WHERE tenant_id = ? ORDER BY id', array($id)) as $x) {
        $c = isset($cnt[(int)$x['id']]) ? $cnt[(int)$x['id']] : array('assessments' => 0, 'questionSets' => 0, 'lmsItems' => 0, 'subjects' => array());
        $users[] = array('id' => (int)$x['id'], 'name' => $x['name'], 'username' => $x['username'], 'email' => $x['email'], 'role' => $x['role'], 'super' => !empty($x['is_super']),
          'mapel' => user_mapel(array_merge($x, array('is_super' => 0))), 'usedSubjects' => array_keys($c['subjects']), 'assessments' => $c['assessments'], 'questionSets' => $c['questionSets'], 'lmsItems' => $c['lmsItems'],
          'devices' => (int)one('SELECT COUNT(*) n FROM sessions WHERE user_id = ? AND expires_at > NOW()', array($x['id']))['n'], 'mfa' => !empty($x['totp_on']));
      }
      out(array('tenant' => tenant_info($t), 'subjects' => $subs, 'users' => $users));
    }

    if ($sub === 'users' && isset($seg[2]) && isset($seg[3]) && $seg[3] === 'mapel' && $method === 'PUT') {
      $x = one('SELECT * FROM users WHERE id = ?', array((int)$seg[2])); if (!$x) bad(404, 'Akun tidak ditemukan.');
      if (!empty($x['is_super'])) bad(400, 'Akun pemilik tidak dibatasi mapel.');
      $tid = (int)$x['tenant_id']; $ids = array();
      $have = array(); foreach (rows("SELECT id FROM docs WHERE tenant_id = ? AND kind = 'subjects'", array($tid)) as $r) $have[$r['id']] = 1;
      foreach ((array)prop($body, 'subjectIds', array()) as $sj) { $sj = clean_id($sj); if ($sj && isset($have[$sj])) $ids[] = $sj; }
      $nm = str_cut(prop($body, 'newName', ''), 100);
      if ($nm !== '') { $sj = new_uid('m'); q('INSERT INTO docs (tenant_id, kind, id, data) VALUES (?,?,?,?)', array($tid, 'subjects', $sj, jenc(array('id' => $sj, 'name' => $nm, 'tps' => array())))); $ids[] = $sj; }
      q('UPDATE users SET mapel = ? WHERE id = ?', array($ids ? jenc(array_values(array_unique($ids))) : null, (int)$x['id']));
      out(array('ok' => true, 'mapel' => $ids));
    }

    // sekolah lama dengan satu guru → langsung jadi akun guru (data tidak disalin/diubah, hanya label & mapel akun)
    if ($sub === 'tenants' && isset($seg[2]) && isset($seg[3]) && $seg[3] === 'to-guru' && $method === 'POST') {
      $id = (int)$seg[2]; $t = one('SELECT * FROM tenants WHERE id = ?', array($id)); if (!$t) bad(404, 'Pelanggan tidak ditemukan.');
      $us = rows('SELECT * FROM users WHERE tenant_id = ? AND is_super = 0', array($id));
      if (count($us) !== 1) bad(400, 'Hanya untuk data sekolah yang berisi satu guru. Gunakan Pisahkan untuk beberapa guru.');
      $x = $us[0];
      $have = array(); foreach (rows("SELECT id FROM docs WHERE tenant_id = ? AND kind = 'subjects'", array($id)) as $r) $have[$r['id']] = 1;
      $sids = array(); foreach ((array)prop($body, 'subjectIds', array()) as $sj) { $sj = clean_id($sj); if ($sj && isset($have[$sj])) $sids[] = $sj; }
      $nm = str_cut(prop($body, 'newName', ''), 100);
      if ($nm !== '') { $sj = new_uid('m'); q('INSERT INTO docs (tenant_id, kind, id, data) VALUES (?,?,?,?)', array($id, 'subjects', $sj, jenc(array('id' => $sj, 'name' => $nm, 'tps' => array())))); $sids[] = $sj; }
      if (!$sids) bad(400, 'Pilih minimal satu mapel untuk guru ini.');
      q("UPDATE tenants SET kind = 'guru', school = COALESCE(NULLIF(school, ''), name), name = ? WHERE id = ?", array($x['name'], $id));
      q("UPDATE users SET role = 'admin', mapel = ? WHERE id = ?", array(jenc(array_values(array_unique($sids))), (int)$x['id']));
      out(array('ok' => true));
    }

    if ($sub === 'tenants' && isset($seg[2]) && isset($seg[3]) && $seg[3] === 'split' && $method === 'POST') {
      $id = (int)$seg[2]; $t = one('SELECT * FROM tenants WHERE id = ?', array($id)); if (!$t) bad(404, 'Pelanggan tidak ditemukan.');
      $plan = (array)prop($body, 'plan', array()); if (!$plan) bad(400, 'Pilih guru yang akan dipisahkan.');
      $docs = array(); foreach (rows('SELECT kind, id, data, updated_by FROM docs WHERE tenant_id = ?', array($id)) as $r) $docs[] = array('kind' => $r['kind'], 'id' => $r['id'], 'o' => json_decode($r['data']), 'raw' => $r['data'], 'by' => (int)$r['updated_by']);
      $made = array(); $moved = array();
      $dry = (bool)prop($body, 'dry', false); $leftTo = (int)prop($body, 'leftTo', 0);
      // tahap 1: hitung data yang ikut ke tiap guru (belum menulis apa pun)
      $own = function ($d) { $o = (int)prop($d['o'], 'ownerId', 0); if (!$o && $d['kind'] === 'assessments') $o = $d['by']; return $o; };
      $byId = array(); foreach ($docs as $d) $byId[$d['kind']][$d['id']] = $d;
      $deps = function (&$pick) use ($docs, $byId) { // paket soal & kelas yang dipakai asesmen/tugas yang ikut
        foreach (array_merge($pick['assessments'], $pick['lmsItems']) as $d) { $qs = (string)prop($d['o'], 'qsetId', ''); if ($qs !== '' && isset($byId['questionSets'][$qs])) $pick['questionSets'][$qs] = $byId['questionSets'][$qs]; }
        $needCls = array(); foreach ($pick['assessments'] as $d) if (prop($d['o'], 'classId')) $needCls[(string)$d['o']->classId] = 1;
        foreach ($pick['lmsItems'] as $d) foreach ((array)prop($d['o'], 'classIds', array()) as $c) $needCls[(string)$c] = 1;
        foreach ($pick['jurnal'] as $d) if (prop($d['o'], 'classId')) $needCls[(string)$d['o']->classId] = 1;
        foreach ($docs as $d) if ($d['kind'] === 'classes' && $d['o'] && (!$needCls || isset($needCls[$d['id']]))) $pick['classes'][$d['id']] = $d;
        foreach (array_merge($pick['assessments'], $pick['lmsItems'], $pick['questionSets']) as $d) { $sj = (string)prop($d['o'], 'subjectId', ''); if ($sj !== '' && isset($byId['subjects'][$sj])) $pick['subjects'][$sj] = $byId['subjects'][$sj]; }
      };
      $plans = array();
      foreach ($plan as $pl) {
        $x = one('SELECT * FROM users WHERE id = ? AND tenant_id = ?', array((int)prop($pl, 'userId'), $id));
        if (!$x || !empty($x['is_super'])) continue;
        $uid = (int)$x['id'];
        $sids = array(); foreach ((array)prop($pl, 'subjectIds', array()) as $sj) if (clean_id($sj)) $sids[] = clean_id($sj);
        if (!$sids) bad(400, 'Pilih mapel untuk ' . $x['name'] . '.');
        $pick = array('assessments' => array(), 'questionSets' => array(), 'lmsItems' => array(), 'jurnal' => array(), 'subjects' => array(), 'classes' => array());
        foreach ($docs as $d) {
          if (!$d['o']) continue; $o = $own($d); $sj = (string)prop($d['o'], 'subjectId', '');
          if ($d['kind'] === 'assessments' && in_array($sj, $sids, true) && ($o === $uid || !$o)) $pick['assessments'][$d['id']] = $d;
          if ($d['kind'] === 'lmsItems' && ($o === $uid || (!$o && in_array($sj, $sids, true))) && ($sj === '' || in_array($sj, $sids, true))) $pick['lmsItems'][$d['id']] = $d;
          if ($d['kind'] === 'jurnal' && $o === $uid) $pick['jurnal'][$d['id']] = $d;
          if ($d['kind'] === 'subjects' && in_array($d['id'], $sids, true)) $pick['subjects'][$d['id']] = $d;
          // paket soal milik guru, atau tanpa pemilik di mapelnya / tanpa mapel sama sekali (bank soal bersama)
          if ($d['kind'] === 'questionSets' && ($o === $uid || (!$o && ($sj === '' || in_array($sj, $sids, true))))) $pick['questionSets'][$d['id']] = $d;
        }
        $deps($pick);
        $plans[] = array('x' => $x, 'uid' => $uid, 'sids' => $sids, 'pick' => $pick);
      }
      if (!$plans) bad(400, 'Tidak ada guru yang bisa dipisahkan.');
      $remainUsers = array(); $planned = array(); foreach ($plans as $p) $planned[$p['uid']] = 1;
      foreach (rows('SELECT id FROM users WHERE tenant_id = ? AND is_super = 0', array($id)) as $r) if (!isset($planned[(int)$r['id']])) $remainUsers[] = (int)$r['id'];
      // data yang tidak masuk ke guru mana pun
      $subName = array(); foreach ($docs as $d) if ($d['kind'] === 'subjects' && $d['o']) $subName[$d['id']] = prop($d['o'], 'name', '');
      $left = array(); $leftDocs = array();
      foreach ($docs as $d) {
        if (!$d['o'] || !in_array($d['kind'], array('assessments', 'questionSets', 'lmsItems', 'jurnal'), true)) continue;
        $hit = false; foreach ($plans as $p) if (isset($p['pick'][$d['kind']][$d['id']])) { $hit = true; break; }
        if ($hit) continue;
        $sj = (string)prop($d['o'], 'subjectId', '');
        $left[] = array('kind' => $d['kind'], 'id' => $d['id'], 'title' => (string)prop($d['o'], 'title', prop($d['o'], 'name', prop($d['o'], 'materi', ''))), 'mapel' => $sj !== '' ? (isset($subName[$sj]) ? $subName[$sj] : '') : '');
        $leftDocs[] = $d;
      }
      // sisa data disalin ke guru yang dipilih pemilik
      if ($left && $leftTo) {
        foreach ($plans as &$p) if ($p['uid'] === $leftTo) { foreach ($leftDocs as $d) $p['pick'][$d['kind']][$d['id']] = $d; $deps($p['pick']); }
        unset($p);
      }
      // tanpa penerima & tidak ada guru tersisa di sekolah asal → tanyakan dulu ke pemilik (data tetap aman di arsip)
      if ($dry || ($left && !$leftTo && !$remainUsers && !prop($body, 'force'))) {
        $prev = array(); foreach ($plans as $p) $prev[] = array('userId' => $p['uid'], 'user' => $p['x']['name'], 'assessments' => count($p['pick']['assessments']), 'questionSets' => count($p['pick']['questionSets']), 'classes' => count($p['pick']['classes']), 'lmsItems' => count($p['pick']['lmsItems']));
        out(array('ok' => false, 'needChoice' => true, 'preview' => $prev, 'leftover' => $left));
      }
      // tahap 2: tulis
      $pdo = db(); $pdo->beginTransaction();
      try {
        foreach ($plans as $p) {
          $x = $p['x']; $uid = $p['uid']; $sids = $p['sids']; $pick = $p['pick'];
          q('INSERT INTO tenants (name, plan, paid_until, suspended, contact_name, contact_email, contact_phone, kind, school, split_from) VALUES (?,?,?,?,?,?,?,?,?,?)',
            array($x['name'], $t['plan'], $t['paid_until'], (int)$t['suspended'], $x['name'], $x['email'] ?: $x['username'], $t['contact_phone'], 'guru', $t['name'], $id));
          $nt = (int)$pdo->lastInsertId();
          $ins = function ($kind, $did, $obj) use ($nt) { q('INSERT INTO docs (tenant_id, kind, id, data, exam_code) VALUES (?,?,?,?,?)', array($nt, $kind, $did, jenc($obj), ($kind === 'assessments' && prop($obj, 'examOpen') && prop($obj, 'examCode')) ? substr(strtoupper((string)$obj->examCode), 0, 16) : null)); };
          foreach ($docs as $d) if ($d['kind'] === 'settings') { $so = $d['o'] ?: new stdClass(); $so->teacherName = $x['name']; $ins('settings', $d['id'], $so); }
          foreach ($pick as $kind => $list) foreach ($list as $d) { $o2 = json_decode($d['raw']); if ($kind === 'classes') unset($o2->lmsCode); $ins($kind, $d['id'], $o2); }
          $clsIds = array_keys($pick['classes']);
          foreach ($docs as $d) if (in_array($d['kind'], array('presensi', 'raporx', 'arsip', 'perangkat'), true) && $d['o'] && in_array((string)prop($d['o'], 'classId', ''), $clsIds, true)) $ins($d['kind'], $d['id'], json_decode($d['raw']));
          foreach ($docs as $d) if ($d['kind'] === 'jadwal' && $d['o'] && array_intersect(array_map('strval', (array)prop($d['o'], 'classIds', array())), $clsIds)) $ins('jadwal', $d['id'], json_decode($d['raw'])); // jadwal ujian kelasnya ikut
          foreach ($docs as $d) if ($d['kind'] === 'projek' && $d['o'] && array_intersect(array_map('strval', (array)prop($d['o'], 'classIds', array())), $clsIds)) $ins('projek', $d['id'], json_decode($d['raw'])); // projek P5 kelasnya ikut
          $aids = array_keys($pick['assessments']);
          if ($aids) { $ph = implode(',', array_fill(0, count($aids), '?'));
            foreach (array('scores' => 'assessment_id, student_id, value', 'submissions' => 'assessment_id, student_id, data') as $tb => $cols)
              q("INSERT INTO $tb (tenant_id, $cols) SELECT ?, $cols FROM $tb WHERE tenant_id = ? AND assessment_id IN ($ph)", array_merge(array($nt, $id), $aids)); }
          $lids = array_keys($pick['lmsItems']);
          if ($lids && has_table($pdo, 'lms_work')) { $ph = implode(',', array_fill(0, count($lids), '?'));
            $wc = has_column($pdo, 'lms_work', 'violations') ? ', violations' : '';
            q("INSERT INTO lms_work (tenant_id, item_id, student_id, attempt, answers, result, score, started_ms, submitted_at$wc) SELECT ?, item_id, student_id, attempt, answers, result, score, started_ms, submitted_at$wc FROM lms_work WHERE tenant_id = ? AND item_id IN ($ph)", array_merge(array($nt, $id), $lids));
            q("INSERT INTO lms_views (tenant_id, item_id, student_id, viewed_at, done) SELECT ?, item_id, student_id, viewed_at, done FROM lms_views WHERE tenant_id = ? AND item_id IN ($ph)", array_merge(array($nt, $id), $lids)); }
          if ($clsIds && has_table($pdo, 'class_posts')) { // pengumuman & diskusi kelas ikut disalin (id baru, balasan tetap tersambung)
            $ph = implode(',', array_fill(0, count($clsIds), '?')); $map = array();
            foreach (rows("SELECT * FROM class_posts WHERE tenant_id = ? AND class_id IN ($ph) ORDER BY parent_id ASC, id ASC", array_merge(array($id), $clsIds)) as $cp) {
              $par = (int)$cp['parent_id']; if ($par && !isset($map[$par])) continue;
              q('INSERT INTO class_posts (tenant_id, class_id, item_id, parent_id, author_type, author_id, author_name, body, announce, pinned, hidden, at_ms, edited_ms) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
                array($nt, $cp['class_id'], $cp['item_id'], $par ? $map[$par] : 0, $cp['author_type'], $cp['author_id'], $cp['author_name'], $cp['body'], $cp['announce'], $cp['pinned'], $cp['hidden'], $cp['at_ms'], $cp['edited_ms']));
              if (!$par) $map[(int)$cp['id']] = (int)$pdo->lastInsertId();
            } }
          if ($clsIds && has_table($pdo, 'student_points')) { $ph = implode(',', array_fill(0, count($clsIds), '?'));
            q("INSERT INTO student_points (tenant_id, class_id, student_id, pts, reason, by_name, at_ms) SELECT ?, class_id, student_id, pts, reason, by_name, at_ms FROM student_points WHERE tenant_id = ? AND class_id IN ($ph)", array_merge(array($nt, $id), $clsIds)); }
          if (has_table($pdo, 'games')) q('UPDATE games SET tenant_id = ? WHERE tenant_id = ? AND created_by = ?', array($nt, $id, $uid)); // riwayat kuis ikut guru pembuatnya
          // mapel akun = mapel pilihan + mapel dari data sisa yang ikut
          $acc = $sids; foreach (array_keys($pick['subjects']) as $sj) if (!in_array($sj, $acc, true) && $leftTo === $uid) $acc[] = $sj;
          q("UPDATE users SET tenant_id = ?, role = 'admin', mapel = ? WHERE id = ?", array($nt, jenc(array_values($acc)), $uid));
          $moved[] = $uid;
          $made[] = array('tenantId' => $nt, 'user' => $x['name'], 'assessments' => count($aids), 'questionSets' => count($pick['questionSets']), 'classes' => count($clsIds), 'lmsItems' => count($lids), 'jurnal' => count($pick['jurnal']));
        }
        // sekolah asal disimpan sebagai arsip (data tidak dihapus); token ujian & kode kelas online dinonaktifkan agar tidak bentrok
        $remain = (int)one('SELECT COUNT(*) n FROM users WHERE tenant_id = ? AND is_super = 0', array($id))['n'];
        if ($made && !$remain) {
          q("UPDATE tenants SET kind = 'arsip' WHERE id = ?", array($id));
          foreach ($docs as $d) {
            if ($d['kind'] === 'assessments' && $d['o'] && prop($d['o'], 'examOpen')) { $o2 = json_decode($d['raw']); $o2->examOpen = false; q('UPDATE docs SET data = ?, exam_code = NULL WHERE tenant_id = ? AND kind = ? AND id = ?', array(jenc($o2), $id, 'assessments', $d['id'])); }
            if ($d['kind'] === 'classes' && $d['o'] && prop($d['o'], 'lmsCode')) { $o2 = json_decode($d['raw']); unset($o2->lmsCode); q('UPDATE docs SET data = ? WHERE tenant_id = ? AND kind = ? AND id = ?', array(jenc($o2), $id, 'classes', $d['id'])); }
          }
        }
        $pdo->commit();
      } catch (Exception $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
      out(array('ok' => true, 'made' => $made, 'archived' => !empty($made) && !$remain, 'leftover' => $leftTo ? array() : $left));
    }

    if ($sub === 'payments' && !isset($seg[2]) && $method === 'GET') {
      $status = isset($_GET['status']) ? $_GET['status'] : 'pending';
      pay_ready(); $sql = 'SELECT p.*, t.name AS tenant_name FROM payments p JOIN tenants t ON t.id = p.tenant_id' . ($status === 'all' ? '' : " WHERE p.status = ? AND p.method = 'manual'") . ' ORDER BY p.id DESC LIMIT 100'; // tagihan otomatis yang belum dibayar tidak perlu diverifikasi
      $list = rows($sql, $status === 'all' ? array() : array($status));
      foreach ($list as &$x) { $x['id'] = (int)$x['id']; $x['amount'] = (int)$x['amount']; $x['months'] = (int)$x['months']; $x['tenant_id'] = (int)$x['tenant_id']; }
      out(array('payments' => $list));
    }

    if ($sub === 'payments' && isset($seg[2]) && $method === 'POST') {
      $id = (int)$seg[2];
      $p = one('SELECT * FROM payments WHERE id = ?', array($id));
      if (!$p) bad(404, 'Pembayaran tidak ditemukan.');
      if ($p['status'] !== 'pending') bad(409, 'Pembayaran ini sudah diproses.');
      $action = prop($body, 'action'); $note = str_cut(prop($body, 'note', ''), 500);
      if ($action === 'approve') pay_approve($id, $note);
      elseif ($action === 'reject') pay_fail($id, $note);
      else bad(400, 'Aksi tidak dikenali.');
      out(array('ok' => true, 'tenant' => tenant_info((int)$p['tenant_id'])));
    }

    if ($sub === 'mail' && $method === 'PUT') {
      $cur = mail_config();
      $sec = (string)prop($body, 'smtpSecure', 'ssl');
      $new = array(
        'fromEmail' => strtolower(trim((string)prop($body, 'fromEmail', ''))),
        'fromName' => str_cut(prop($body, 'fromName', ''), 80),
        'smtpHost' => preg_replace('/[^a-z0-9.\-]/', '', strtolower(trim((string)prop($body, 'smtpHost', '')))),
        'smtpPort' => max(1, min(65535, (int)prop($body, 'smtpPort', 465))),
        'smtpSecure' => in_array($sec, array('ssl', 'tls', 'none'), true) ? $sec : 'ssl',
        'smtpUser' => str_cut(prop($body, 'smtpUser', ''), 150),
        'smtpPass' => prop($body, 'smtpPass', '') !== '' ? (string)prop($body, 'smtpPass') : ($cur['smtpHost'] !== '' ? $cur['smtpPass'] : '')
      );
      if (prop($body, 'clearPass')) $new['smtpPass'] = '';
      if ($new['fromEmail'] !== '' && !valid_email($new['fromEmail'])) bad(400, 'Email pengirim tidak valid.');
      q('REPLACE INTO platform (k, v) VALUES (?,?)', array('mail', jenc($new)));
      out(array('ok' => true, 'mail' => mail_config_public()));
    }
    if ($sub === 'mail-test' && $method === 'POST') {
      $to = strtolower(trim((string)prop($body, 'to', '')));
      if (!valid_email($to)) bad(400, 'Isi alamat email tujuan uji.');
      list($t, $h) = mail_layout('Email uji berhasil 🎉', array('Pengiriman email dari ' . htmlspecialchars(platform()['brand']) . ' sudah berfungsi. Fitur <b>Lupa password</b> siap dipakai.'));
      try { send_mail($to, 'Email uji ' . platform()['brand'], $t, $h); } catch (Exception $ex) { bad(500, $ex->getMessage()); }
      out(array('ok' => true));
    }

    if ($sub === 'config' && $method === 'PUT') {
      $cur = platform();
      $new = array(
        'brand' => str_cut(prop($body, 'brand', $cur['brand']), 80) ?: 'Asesmen Merdeka',
        'tagline' => str_cut(prop($body, 'tagline', $cur['tagline']), 300),
        'trialDays' => max(0, min(365, (int)prop($body, 'trialDays', $cur['trialDays']))),
        'bankInfo' => str_cut(prop($body, 'bankInfo', $cur['bankInfo']), 1000),
        'whatsapp' => str_cut(preg_replace('/[^0-9]/', '', (string)prop($body, 'whatsapp', $cur['whatsapp'])), 20),
        'email' => str_cut(prop($body, 'email', $cur['email']), 150),
        'payMethod' => in_array(prop($body, 'payMethod', $cur['payMethod']), array('qris', 'bank', 'both'), true) ? prop($body, 'payMethod', $cur['payMethod']) : 'qris',
        'qris' => $cur['qris'], 'trialSet' => 1,
        'refDiscount' => max(0, min(50, (int)prop($body, 'refDiscount', $cur['refDiscount']))), 'refBonusDays' => max(0, min(365, (int)prop($body, 'refBonusDays', $cur['refBonusDays']))), 'refTrialBonus' => max(0, min(60, (int)prop($body, 'refTrialBonus', $cur['refTrialBonus']))),
        'plans' => array()
      );
      $qr = prop($body, 'qris');
      if ($qr !== null) {
        $qr = (string)$qr;
        if ($qr !== '' && !preg_match('#^data:image/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$#', $qr)) bad(400, 'Gambar QRIS harus berupa PNG/JPG.');
        if (strlen($qr) > 2 * 1024 * 1024) bad(400, 'Gambar QRIS terlalu besar.');
        $new['qris'] = $qr;
      }
      foreach ((array)prop($body, 'plans', array()) as $pl) {
        $pid = preg_replace('/[^a-z0-9_-]/', '', strtolower((string)prop($pl, 'id', '')));
        $name = str_cut(prop($pl, 'name', ''), 60);
        if ($pid === '' || $name === '' || $pid === 'trial' || $pid === 'unlimited' || $pid === 'manual' || $pid === 'sekolah') continue;
        $new['plans'][] = array('id' => $pid, 'name' => $name, 'price' => max(0, (int)prop($pl, 'price', 0)), 'months' => max(1, min(36, (int)prop($pl, 'months', 1))), 'desc' => str_cut(prop($pl, 'desc', ''), 120), 'seats' => max(0, min(1000, (int)prop($pl, 'seats', 0))));
      }
      if (!$new['plans']) bad(400, 'Minimal harus ada satu paket.');
      q('REPLACE INTO platform (k, v) VALUES (?,?)', array('config', jenc($new)));
      out(array('ok' => true, 'platform' => $new));
    }

    if ($sub === 'users' && isset($seg[2]) && isset($seg[3]) && $seg[3] === 'password' && $method === 'PUT') {
      $pw = prop($body, 'password');
      if (!valid_password($pw)) bad(400, 'Password minimal 6 karakter.');
      q('UPDATE users SET pass_hash = ? WHERE id = ?', array(password_hash($pw, PASSWORD_DEFAULT), (int)$seg[2]));
      q('DELETE FROM sessions WHERE user_id = ?', array((int)$seg[2]));
      out(array('ok' => true));
    }
  }

  /* ---------- foto murid (untuk kartu ujian) ---------- */
  if ($route === 'photos' && $method === 'POST') {
    $u = auth(); require_active($u); $tid = tenant_of($u);
    $data = (string)prop($body, 'data', '');
    if (!preg_match('#^data:image/(jpeg|png|webp);base64,#', $data)) bad(400, 'Format foto tidak didukung.');
    if (strlen($data) > 600000) bad(413, 'Foto terlalu besar.');
    $old = preg_replace('/[^a-f0-9]/', '', preg_replace('/^media:/', '', (string)prop($body, 'replace', '')));
    if ($old !== '') q('DELETE FROM media WHERE id = ? AND tenant_id = ?', array($old, $tid));
    out(array('ref' => store_media($tid, $data)));
  }
  if ($route === 'media-batch' && $method === 'POST') {
    $u = auth(); $tid = tenant_of($u); $map = array();
    $ids = array_slice(array_values(array_unique(array_filter(array_map(function ($x) { return preg_replace('/[^a-f0-9]/', '', preg_replace('/^media:/', '', (string)$x)); }, (array)prop($body, 'ids', array()))))), 0, 500);
    foreach (array_chunk($ids, 100) as $ch) {
      $ph = implode(',', array_fill(0, count($ch), '?'));
      $tids = media_tids($tid); $tph = implode(',', array_fill(0, count($tids), '?'));
      foreach (rows("SELECT id, data, tenant_id FROM media WHERE tenant_id IN ($tph) AND id IN ($ph) ORDER BY tenant_id = ? ASC", array_merge($tids, $ch, array($tid))) as $r) $map[$r['id']] = $r['data'];
    }
    out(array('map' => (object)$map));
  }

  /* ---------- berkas jawaban (gambar/rekaman) untuk koreksi guru ---------- */
  if ($seg && $seg[0] === 'media' && isset($seg[1]) && $method === 'GET') {
    $u = auth(); $tid = tenant_of($u);
    $m = media_get($tid, preg_replace('/[^a-f0-9]/', '', $seg[1]));
    if (!$m) bad(404, 'Berkas tidak ditemukan.');
    out(array('data' => $m['data']));
  }

  /* ---------- Ujian token: Tutup & Kumpulkan otomatis ---------- */
  if ($route === 'exam-close' && $method === 'POST') {
    $u = auth(); require_active($u); $tid = tenant_of($u);
    $all = array(); $dry = (bool)prop($body, 'dry', false);
    foreach ((array)prop($body, 'assessmentIds', array()) as $aid0) {
      $aid = clean_id($aid0); if (!$aid) continue;
      $row = one("SELECT data, updated_by FROM docs WHERE tenant_id = ? AND kind = 'assessments' AND id = ?", array($tid, $aid)); if (!$row) continue;
      $ad = json_decode($row['data']); $own = (int)(prop($ad, 'ownerId') ?: $row['updated_by']);
      if ($u['role'] !== 'admin' && $own && $own !== (int)$u['id']) continue;
      $all = array_merge($all, token_collect_drafts($tid, $aid, 'close', $dry));
    }
    out(array('count' => count($all), 'students' => $all, 'dry' => $dry));
  }
  /* ---------- Guru: ruang tunggu ujian token ---------- */
  if ($route === 'exam-lobby' && $method === 'POST') {
    $u = auth(); $tid = tenant_of($u); $wait = array(); $work = 0; $done = 0;
    foreach ((array)prop($body, 'assessmentIds', array()) as $aid0) {
      $aid = clean_id($aid0); if (!$aid) continue;
      $row = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'assessments' AND id = ?", array($tid, $aid)); if (!$row) continue;
      $a = json_decode($row['data']); $names = array();
      $cls = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'classes' AND id = ?", array($tid, (string)prop($a, 'classId')));
      if ($cls) foreach ((array)prop(json_decode($cls['data']), 'students', array()) as $s0) $names[(string)prop($s0, 'id')] = prop($s0, 'name', '');
      foreach (rows('SELECT student_id, started_ms, updated_at > (NOW() - INTERVAL 20 SECOND) AS live FROM exam_drafts WHERE tenant_id = ? AND assessment_id = ?', array($tid, $aid)) as $r) {
        if ((int)$r['started_ms'] > 0) $work++;
        elseif ((int)$r['live']) $wait[] = isset($names[$r['student_id']]) ? $names[$r['student_id']] : $r['student_id'];
      }
      $done += (int)one('SELECT COUNT(*) AS n FROM submissions WHERE tenant_id = ? AND assessment_id = ?', array($tid, $aid))['n'];
    }
    out(array('waiting' => $wait, 'working' => $work, 'done' => $done));
  }

  /* ---------- Guru: papan peringkat langsung ujian token (siapa mengerjakan, kemajuan, poin sementara) ---------- */
  if ($route === 'exam-live' && $method === 'POST') {
    $u = auth(); $tid = tenant_of($u); $list = array(); $meta = null;
    token_sweep_expired($tid);
    $hasV = has_column(db(), 'exam_drafts', 'violations');
    foreach (array_slice((array)prop($body, 'assessmentIds', array()), 0, 12) as $aid0) {
      $aid = clean_id($aid0); if (!$aid) continue;
      $row = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'assessments' AND id = ?", array($tid, $aid)); if (!$row) continue;
      $a = json_decode($row['data']); if (!$a) continue;
      $allowed = user_mapel($u); if ($allowed && !in_array((string)prop($a, 'subjectId'), $allowed, true)) continue;
      $qrow = prop($a, 'qsetId') ? one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'questionSets' AND id = ?", array($tid, (string)$a->qsetId)) : null;
      $questions = array(); if ($qrow) foreach ((array)prop(json_decode($qrow['data']), 'questions', array()) as $qq) if (in_array(prop($qq, 'type'), q_types(), true)) $questions[] = $qq;
      $nq = count($questions);
      $cls = one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'classes' AND id = ?", array($tid, (string)prop($a, 'classId')));
      $co = $cls ? json_decode($cls['data']) : null; $cname = $co ? prop($co, 'name', '') : '';
      if (!$meta) $meta = array('title' => prop($a, 'title', ''), 'code' => prop($a, 'examOpen') ? prop($a, 'examCode', '') : '', 'open' => (bool)prop($a, 'examOpen'), 'duration' => (int)prop($a, 'duration', 0), 'questions' => $nq, 'goAt' => prop($a, 'goAt'), 'waitStart' => (bool)prop($a, 'waitStart'));
      $rowsBy = array();
      foreach (($co ? (array)prop($co, 'students', array()) : array()) as $s0) { $sid = (string)prop($s0, 'id'); $rowsBy[$sid] = array('id' => $sid, 'name' => prop($s0, 'name', ''), 'cls' => $cname, 'status' => 'belum', 'answered' => 0, 'correct' => 0, 'score' => null, 'violations' => 0, 'startedMs' => 0, 'lastAt' => null, 'doneMs' => null); }
      foreach (rows('SELECT student_id, data, started_ms, UNIX_TIMESTAMP(updated_at) AS ts' . ($hasV ? ', violations' : '') . ' FROM exam_drafts WHERE tenant_id = ? AND assessment_id = ?', array($tid, $aid)) as $d) {
        $sid = (string)$d['student_id']; if (!isset($rowsBy[$sid])) $rowsBy[$sid] = array('id' => $sid, 'name' => $sid, 'cls' => $cname, 'status' => 'belum', 'answered' => 0, 'correct' => 0, 'score' => null, 'violations' => 0, 'startedMs' => 0, 'lastAt' => null, 'doneMs' => null);
        $r = &$rowsBy[$sid];
        $ans = json_decode($d['data'], true) ?: array();
        $r['status'] = (int)$d['started_ms'] > 0 ? 'mengerjakan' : 'menunggu';
        $r['startedMs'] = (int)$d['started_ms']; $r['lastAt'] = (int)$d['ts'] * 1000; $r['violations'] = $hasV ? (int)$d['violations'] : 0;
        if ($nq && $r['status'] === 'mengerjakan') {
          $g = grade($questions, $ans); $n = 0; $c = 0;
          foreach ($g['detail'] as $x) { if ($x['status'] !== 'kosong' && $x['status'] !== 'tidak dinilai') $n++; if ($x['status'] === 'benar') $c++; }
          $r['answered'] = $n; $r['correct'] = $c; $r['score'] = $g['score'];
        }
        unset($r);
      }
      foreach (rows('SELECT student_id, data FROM submissions WHERE tenant_id = ? AND assessment_id = ?', array($tid, $aid)) as $sb) {
        $sid = (string)$sb['student_id']; $d = json_decode($sb['data'], true) ?: array();
        if (!isset($rowsBy[$sid])) $rowsBy[$sid] = array('id' => $sid, 'name' => $sid, 'cls' => $cname);
        $n = 0; $c = 0; foreach ((isset($d['result']['detail']) ? $d['result']['detail'] : array()) as $x) { if ($x['status'] !== 'kosong' && $x['status'] !== 'tidak dinilai') $n++; if ($x['status'] === 'benar') $c++; }
        $rowsBy[$sid] = array_merge($rowsBy[$sid], array('status' => 'selesai', 'answered' => $n, 'correct' => $c, 'score' => isset($d['result']['score']) ? $d['result']['score'] : null,
          'needsReview' => !empty($d['result']['needsReview']), 'violations' => isset($d['violations']) ? (int)$d['violations'] : 0, 'doneMs' => isset($d['at']) ? (int)$d['at'] : null, 'duration' => isset($d['duration']) ? $d['duration'] : null, 'auto' => isset($d['auto']) ? $d['auto'] : false, 'startedMs' => 0, 'lastAt' => null));
      }
      foreach ($rowsBy as $r) $list[] = $r;
    }
    if (!$meta) bad(404, 'Ujian tidak ditemukan.');
    out(array_merge($meta, array('students' => $list, 'now' => now_ms())));
  }

  /* ---------- Portal Orang Tua (v5.32) ---------- */
  // guru: buat / ambil tautan orang tua untuk satu kelas
  if ($route === 'parent-links') {
    $u = auth(); $tid = tenant_of($u);
    $cid = clean_id($method === 'GET' ? (isset($_GET['classId']) ? $_GET['classId'] : '') : prop($body, 'classId'));
    $cls = $cid ? one("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'classes' AND id = ?", array($tid, $cid)) : null;
    if (!$cls) bad(404, 'Kelas tidak ditemukan.');
    if ($method === 'POST') {
      require_active($u);
      $redo = clean_id(prop($body, 'renew'));
      if ($redo) q('DELETE FROM parent_links WHERE tenant_id = ? AND class_id = ? AND student_id = ?', array($tid, $cid, $redo));
      foreach ((array)prop(json_decode($cls['data']), 'students', array()) as $m) {
        $sid = (string)prop($m, 'id'); if ($sid === '') continue;
        if (!one('SELECT 1 AS x FROM parent_links WHERE tenant_id = ? AND class_id = ? AND student_id = ?', array($tid, $cid, $sid)))
          q('INSERT INTO parent_links (token, tenant_id, class_id, student_id) VALUES (?,?,?,?)', array(bin2hex(random_bytes(12)), $tid, $cid, $sid));
      }
    }
    $out = array(); foreach (rows('SELECT student_id, token, last_view, views FROM parent_links WHERE tenant_id = ? AND class_id = ?', array($tid, $cid)) as $r) $out[$r['student_id']] = array('token' => $r['token'], 'lastView' => $r['last_view'], 'views' => (int)$r['views']);
    out(array('links' => (object)$out));
  }
  // orang tua: lihat perkembangan anak (tanpa login, cukup tautan rahasia)
  if ($seg && $seg[0] === 'ortu' && isset($seg[1]) && $method === 'GET') {
    $tok = preg_match('/^[a-f0-9]{24}$/', $seg[1]) ? $seg[1] : '';
    $k = lock_key('ortu'); if (is_locked($k, 30)) bad(429, 'Terlalu banyak percobaan. Coba lagi nanti.');
    $pl = $tok ? one('SELECT * FROM parent_links WHERE token = ?', array($tok)) : null;
    if (!$pl) { add_fail($k); bad(404, 'Tautan tidak berlaku. Mintalah tautan baru kepada guru.'); }
    $tid = (int)$pl['tenant_id']; $cid = $pl['class_id']; $sid = $pl['student_id'];
    $t = one('SELECT * FROM tenants WHERE id = ?', array($tid)); $ti = $t ? tenant_info($t) : null;
    if (!$ti || !$ti['active']) bad(402, 'Portal sedang tidak tersedia. Silakan hubungi guru.');
    $doc = function ($kind, $id) use ($tid) { $r = one('SELECT data FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($tid, $kind, $id)); return $r ? json_decode($r['data']) : null; };
    $c = $doc('classes', $cid); $st = null;
    if ($c) foreach ((array)prop($c, 'students', array()) as $m) if ((string)prop($m, 'id') === $sid) $st = $m;
    if (!$st) bad(404, 'Data murid tidak ditemukan. Mintalah tautan baru kepada guru.');
    q('UPDATE parent_links SET last_view = NOW(), views = views + 1 WHERE token = ?', array($tok));
    $set = $doc('settings', 'main'); $kktp = $set && is_numeric(prop($set, 'kktp')) ? (float)$set->kktp : 75;
    $subj = array(); foreach (rows("SELECT id, data FROM docs WHERE tenant_id = ? AND kind = 'subjects'", array($tid)) as $r) { $o = json_decode($r['data']); $subj[$r['id']] = $o ? prop($o, 'name', '') : ''; }
    $num = function ($v) { if (is_object($v) || is_array($v)) { $v = (object)$v; $v = is_numeric(prop($v, 'final')) ? $v->final : prop($v, 'score'); } return is_numeric($v) ? round((float)$v, 1) : null; };
    $sc = array(); foreach (rows('SELECT assessment_id, value FROM scores WHERE tenant_id = ? AND student_id = ?', array($tid, $sid)) as $r) $sc[$r['assessment_id']] = $num(json_decode($r['value']));
    $nilai = array();
    foreach (rows("SELECT id, data FROM docs WHERE tenant_id = ? AND kind = 'assessments'", array($tid)) as $r) {
      $a = json_decode($r['data']); if (!$a || (string)prop($a, 'classId') !== $cid) continue;
      $v = isset($sc[$r['id']]) ? $sc[$r['id']] : null; if ($v === null) continue;
      $nilai[] = array('judul' => prop($a, 'title', ''), 'jenis' => prop($a, 'type', ''), 'mapel' => isset($subj[(string)prop($a, 'subjectId')]) ? $subj[(string)prop($a, 'subjectId')] : '', 'tanggal' => prop($a, 'date', ''), 'nilai' => $v, 'tuntas' => $v >= $kktp);
    }
    usort($nilai, function ($x, $y) { return strcmp((string)$y['tanggal'], (string)$x['tanggal']); });
    // kehadiran semester berjalan
    $y = (int)substr((string)prop($set, 'tahunAjaran', date('Y')), 0, 4) ?: (int)date('Y'); $gen = prop($set, 'semester') === 'genap';
    $from = $gen ? ($y + 1) . '-01-01' : $y . '-07-01'; $to = $gen ? ($y + 1) . '-06-30' : $y . '-12-31';
    $hadir = array('H' => 0, 'S' => 0, 'I' => 0, 'A' => 0); $absen = array();
    foreach (rows("SELECT data FROM docs WHERE tenant_id = ? AND kind = 'presensi'", array($tid)) as $r) {
      $d = json_decode($r['data']); if (!$d || (string)prop($d, 'classId') !== $cid) continue; $dt = (string)prop($d, 'date');
      if ($dt < $from || $dt > $to) continue; $mk = prop(prop($d, 'marks', new stdClass()), $sid);
      if ($mk && isset($hadir[$mk])) { $hadir[$mk]++; if ($mk !== 'H') $absen[] = array('tanggal' => $dt, 'ket' => $mk); }
    }
    usort($absen, function ($x, $y) { return strcmp($y['tanggal'], $x['tanggal']); });
    // tugas Kelas Online
    $tugas = array(); $work = array();
    if (has_table(db(), 'lms_work')) foreach (rows('SELECT item_id, MAX(score) s, MAX(submitted_at) t FROM lms_work WHERE tenant_id = ? AND student_id = ? AND submitted_at IS NOT NULL GROUP BY item_id', array($tid, $sid)) as $r) $work[$r['item_id']] = $r;
    foreach (rows("SELECT id, data FROM docs WHERE tenant_id = ? AND kind = 'lmsItems'", array($tid)) as $r) {
      $it = json_decode($r['data']); if (!$it || prop($it, 'kind') !== 'tugas' || !prop($it, 'published')) continue;
      if (!in_array($cid, (array)prop($it, 'classIds', array()), true)) continue;
      $only = (array)prop($it, 'studentIds', array()); if ($only && !in_array($sid, $only, true)) continue;
      $w = isset($work[$r['id']]) ? $work[$r['id']] : null;
      $tugas[] = array('judul' => prop($it, 'title', ''), 'batas' => prop($it, 'due', ''), 'selesai' => (bool)$w, 'nilai' => $w && $w['s'] !== null ? round((float)$w['s'], 1) : null, 'dikumpulkan' => $w ? $w['t'] : null);
    }
    usort($tugas, function ($x, $y) { return ($x['selesai'] - $y['selesai']) ?: strcmp((string)$y['batas'], (string)$x['batas']); });
    // capaian rapor (bila guru sudah membuka Cetak Rapor)
    $rapor = array(); $snap = $doc('raporsnap', 'rs_' . $cid);
    if ($snap) foreach ((array)prop($snap, 'murid', array()) as $m) if ((string)prop($m, 'studentId') === $sid) foreach ((array)prop($m, 'mapel', array()) as $mp) if (prop($mp, 'nilai') !== null) $rapor[] = array('mapel' => prop($mp, 'nama', ''), 'nilai' => prop($mp, 'nilai'), 'predikat' => is_object(prop($mp, 'predikat')) ? trim(prop($mp->predikat, 'label', '') . ' ' . (prop($mp->predikat, 'name') ? '(' . $mp->predikat->name . ')' : '')) : (prop($mp, 'predikat') ? trim($mp->predikat . (prop($mp, 'predikatNama') ? ' (' . $mp->predikatNama . ')' : '')) : null), 'deskripsi' => prop($mp, 'deskripsi', ''));
    $vals = array_filter(array_map(function ($x) { return $x['nilai']; }, $nilai), 'is_numeric');
    out(array('murid' => array('nama' => prop($st, 'name', ''), 'nis' => prop($st, 'nis', ''), 'kelas' => prop($c, 'name', '')),
      'guru' => $t['contact_name'] ?: $t['name'], 'sekolah' => $t['school'] ?: prop($set, 'schoolName', ''), 'mapel' => array_values(array_filter($subj)), 'waGuru' => $t['contact_phone'] ?: '',
      'tahunAjaran' => prop($set, 'tahunAjaran', ''), 'semester' => prop($set, 'semester', ''), 'kktp' => $kktp,
      'ringkas' => array('rata' => $vals ? round(array_sum($vals) / count($vals), 1) : null, 'jumlahNilai' => count($vals), 'tuntas' => count(array_filter($nilai, function ($x) { return $x['tuntas']; })),
        'hadir' => $hadir, 'tugasBelum' => count(array_filter($tugas, function ($x) { return !$x['selesai']; }))),
      'nilai' => array_slice($nilai, 0, 60), 'absen' => array_slice($absen, 0, 20), 'tugas' => array_slice($tugas, 0, 40), 'rapor' => $rapor, 'jadwal' => jadwal_for_class($tid, $cid), 'sertifikat' => cert_of_student($tid, $sid), 'prestasi' => (function () use ($tid, $cid, $sid) { $a = poin_kelas($tid, $cid); if (!isset($a[$sid])) return null; $p = poin_public($a[$sid]); unset($p['rank']); return $p; })(), 'pengumuman' => array_map(function ($x) { return array('isi' => $x['body'], 'guru' => $x['name'], 'at' => $x['at'], 'pinned' => $x['pinned']); }, kabar_announcements($tid, $cid, 8)), 'diperbarui' => date('c')));
  }

  /* ---------- Murid: status ujian setelah ditutup (tanpa token) ---------- */
  if ($route === 'exam-res' && $method === 'POST') {
    $aid = clean_id(prop($body, 'ref')); $sid = clean_id(prop($body, 'studentId'));
    if (!$aid || !$sid) bad(400, 'Data tidak lengkap.');
    $row = one("SELECT tenant_id, data FROM docs WHERE kind = 'assessments' AND id = ?", array($aid)); if (!$row) bad(404, 'Ujian tidak ditemukan.');
    $tid = (int)$row['tenant_id']; $a = json_decode($row['data']);
    token_sweep_expired($tid);
    $sub = one('SELECT data FROM submissions WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $aid, $sid));
    if (!$sub) out(array('submitted' => false, 'open' => (bool)prop($a, 'examOpen')));
    $d = json_decode($sub['data'], true);
    out(array('submitted' => true, 'auto' => isset($d['auto']) ? $d['auto'] : false, 'open' => (bool)prop($a, 'examOpen'),
      'result' => prop($a, 'hideScore') ? null : array('score' => isset($d['result']['score']) ? $d['result']['score'] : null, 'needsReview' => !empty($d['result']['needsReview']))));
  }

  /* ---------- Ujian token: atasi masalah satu murid ---------- */
  if ($route === 'exam-admin' && $method === 'POST') {
    $u = auth(); require_active($u); $tid = tenant_of($u);
    $aid = clean_id(prop($body, 'assessmentId')); $sid = clean_id(prop($body, 'studentId')); $mode = (string)prop($body, 'mode', 'continue');
    $row = $aid ? one("SELECT data, updated_by FROM docs WHERE tenant_id = ? AND kind = 'assessments' AND id = ?", array($tid, $aid)) : null;
    if (!$row || !$sid) bad(404, 'Asesmen atau murid tidak ditemukan.');
    $ad = json_decode($row['data']); $own = (int)(prop($ad, 'ownerId') ?: $row['updated_by']);
    if ($u['role'] !== 'admin' && $own && $own !== (int)$u['id']) bad(403, 'Hanya pembuat asesmen atau admin sekolah yang bisa melakukan ini.');
    $sub = one('SELECT data FROM submissions WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $aid, $sid));
    $answers = new stdClass();
    if ($mode === 'continue') {
      if ($sub) { $sd = json_decode($sub['data'], true); if (!empty($sd['answers'])) $answers = (object)$sd['answers']; }
      else { $dr = one('SELECT data FROM exam_drafts WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $aid, $sid)); if ($dr) $answers = (object)(json_decode($dr['data'], true) ?: array()); }
    }
    $pdo = db(); $pdo->beginTransaction();
    try {
      q('DELETE FROM submissions WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $aid, $sid));
      q('DELETE FROM scores WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $aid, $sid));
      q('REPLACE INTO exam_drafts (tenant_id, assessment_id, student_id, data, started_ms, reopened_ms) VALUES (?,?,?,?,?,?)', array($tid, $aid, $sid, jenc($answers), 0, now_ms()));
      $pdo->commit();
    } catch (Exception $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    out(array('ok' => true, 'kept' => count(get_object_vars($answers))));
  }

  /* ---------- Pantau ujian berjalan & riwayat ---------- */
  /* ---------- daftar hadir ujian: siapa yang ikut ujian tertentu ---------- */
  if ($route === 'attendance' && $method === 'GET') {
    $u = auth(); $tid = tenant_of($u);
    $kind = isset($_GET['kind']) ? (string)$_GET['kind'] : ''; $id = isset($_GET['id']) ? (string)$_GET['id'] : '';
    $present = array();
    if ($kind === 'game') {
      $g = one('SELECT id FROM games WHERE id = ? AND tenant_id = ?', array((int)$id, $tid)); if (!$g) bad(404, 'Ujian tidak ditemukan.');
      foreach (rows('SELECT student_id, joined_at, finished_at FROM game_players WHERE game_id = ? AND student_id IS NOT NULL', array($g['id'])) as $r)
        $present[$r['student_id']] = array('in' => $r['joined_at'], 'done' => $r['finished_at']);
    } elseif ($kind === 'token') {
      $aid = clean_id($id);
      foreach (rows('SELECT student_id, updated_at FROM exam_drafts WHERE tenant_id = ? AND assessment_id = ?', array($tid, $aid)) as $r) $present[$r['student_id']] = array('in' => $r['updated_at'], 'done' => null);
      foreach (rows('SELECT student_id, submitted_at FROM submissions WHERE tenant_id = ? AND assessment_id = ?', array($tid, $aid)) as $r)
        $present[$r['student_id']] = array('in' => isset($present[$r['student_id']]) ? $present[$r['student_id']]['in'] : $r['submitted_at'], 'done' => $r['submitted_at']);
    } else bad(400, 'Jenis ujian tidak dikenal.');
    out(array('present' => (object)$present));
  }

  if ($route === 'monitor' && $method === 'GET') {
    $u = auth(); $tid = tenant_of($u);
    $names = array(); foreach (rows('SELECT id, name FROM users WHERE tenant_id = ?', array($tid)) as $x) $names[(int)$x['id']] = $x['name'];
    $clsName = array(); $clsSize = array();
    foreach (rows("SELECT id, data FROM docs WHERE tenant_id = ? AND kind = 'classes'", array($tid)) as $x) { $c = json_decode($x['data']); $clsName[$x['id']] = $c ? prop($c, 'name', '') : ''; $clsSize[$x['id']] = $c ? count((array)prop($c, 'students', array())) : 0; }
    // Kuis Seru / Mode Ujian
    $games = array();
    foreach (rows("SELECT * FROM games WHERE tenant_id = ? AND (status <> 'ended' OR created_at > (NOW() - INTERVAL 120 DAY)) ORDER BY id DESC LIMIT 150", array($tid)) as $g) {
      $d = json_decode($g['data'], true); $set = isset($d['settings']) ? $d['settings'] : array();
      $isExam = isset($set['mode']) && $set['mode'] === 'exam';
      $cids = !empty($set['classIds']) ? $set['classIds'] : ($g['class_id'] ? array($g['class_id']) : array());
      $st = one('SELECT COUNT(*) n, COALESCE(SUM(correct),0) c, COALESCE(SUM(answered),0) an, SUM(finished_at IS NOT NULL) f, SUM(started_ms > 0 AND finished_at IS NULL) w, AVG(CASE WHEN finished_at IS NOT NULL THEN ' . ($isExam ? 'exam_score' : 'score') . ' END) av, COALESCE(SUM(violations),0) v FROM game_players WHERE game_id = ?', array($g['id']));
      $expected = 0; foreach ($cids as $c) $expected += isset($clsSize[$c]) ? $clsSize[$c] : 0;
      $games[] = array('kind' => 'game', 'id' => (int)$g['id'], 'code' => $g['code'], 'title' => $g['title'], 'status' => $g['status'], 'mode' => $isExam ? 'exam' : 'game',
        'qsetId' => isset($set['qsetId']) ? $set['qsetId'] : '', 'subjectId' => $g['subject_id'], 'classIds' => $cids, 'questionCount' => isset($d['questions']) ? count($d['questions']) : 0,
        'acc' => (int)$st['an'] ? round($st['c'] / $st['an'] * 100, 1) : null,
        'classes' => array_values(array_filter(array_map(function ($c) use ($clsName) { return isset($clsName[$c]) ? $clsName[$c] : null; }, $cids))),
        'expected' => $expected, 'players' => (int)$st['n'], 'finished' => (int)$st['f'], 'working' => $isExam ? (int)$st['w'] : max(0, (int)$st['n'] - (int)$st['f']),
        'avg' => $st['av'] === null ? null : round((float)$st['av'], 1), 'violations' => (int)$st['v'], 'duration' => isset($set['duration']) ? (int)$set['duration'] : 0,
        'createdAt' => $g['created_at'], 'startedAt' => $g['started_at'], 'endedAt' => $g['ended_at'], 'owner' => isset($names[(int)$g['created_by']]) ? $names[(int)$g['created_by']] : '', 'ownerId' => (int)$g['created_by']);
    }
    // Ujian token (per asesmen)
    $subs = array();
    foreach (rows('SELECT assessment_id a, COUNT(*) n, MAX(submitted_at) last, MIN(submitted_at) first FROM submissions WHERE tenant_id = ? GROUP BY assessment_id', array($tid)) as $x) $subs[$x['a']] = $x;
    $work = array();
    foreach (rows('SELECT assessment_id a, COUNT(*) n FROM exam_drafts WHERE tenant_id = ? AND updated_at > (NOW() - INTERVAL 15 MINUTE) GROUP BY assessment_id', array($tid)) as $x) $work[$x['a']] = (int)$x['n'];
    $tokens = array();
    foreach (rows("SELECT id, data, updated_by FROM docs WHERE tenant_id = ? AND kind = 'assessments'", array($tid)) as $x) {
      $a = json_decode($x['data']); if (!$a) continue;
      $open = (bool)prop($a, 'examOpen') && prop($a, 'examCode');
      if (!$open && !isset($subs[$x['id']])) continue;
      $avg = null;
      if (isset($subs[$x['id']])) { $sum = 0; $k = 0; foreach (rows('SELECT data FROM submissions WHERE tenant_id = ? AND assessment_id = ?', array($tid, $x['id'])) as $sb) { $sd = json_decode($sb['data'], true); if (isset($sd['result']['score'])) { $sum += $sd['result']['score']; $k++; } } if ($k) $avg = round($sum / $k, 1); }
      $cid = prop($a, 'classId'); $own = prop($a, 'ownerId') ?: $x['updated_by'];
      $tokens[] = array('kind' => 'token', 'id' => $x['id'], 'type' => prop($a, 'type'), 'title' => prop($a, 'title', ''), 'qsetId' => prop($a, 'qsetId', ''), 'subjectId' => prop($a, 'subjectId'), 'classId' => $cid, 'date' => prop($a, 'date'), 'open' => $open, 'code' => $open ? prop($a, 'examCode') : '', 'linkId' => prop($a, 'linkId'),
        'classes' => array(isset($clsName[$cid]) ? $clsName[$cid] : ''), 'expected' => isset($clsSize[$cid]) ? $clsSize[$cid] : 0, 'finished' => isset($subs[$x['id']]) ? (int)$subs[$x['id']]['n'] : 0, 'working' => isset($work[$x['id']]) ? $work[$x['id']] : 0,
        'avg' => $avg, 'duration' => (int)prop($a, 'duration', 0), 'firstAt' => isset($subs[$x['id']]) ? $subs[$x['id']]['first'] : null, 'lastAt' => isset($subs[$x['id']]) ? $subs[$x['id']]['last'] : null,
        'owner' => isset($names[(int)$own]) ? $names[(int)$own] : '', 'ownerId' => (int)$own);
    }
    out(array('games' => $games, 'tokens' => $tokens, 'now' => date('Y-m-d H:i:s')));
  }

  /* ---------- Kuis Seru: guru ---------- */
  if ($seg && $seg[0] === 'games') {
    $u = auth(); $tid = tenant_of($u);
    $load_game = function ($id) use ($tid) { $g = one('SELECT * FROM games WHERE id = ? AND tenant_id = ?', array((int)$id, $tid)); if (!$g) bad(404, 'Kuis tidak ditemukan.'); return $g; };

    if (count($seg) === 1 && $method === 'GET') {
      $list = rows('SELECT g.id, g.code, g.title, g.status, g.class_id, g.created_at, g.ended_at, g.created_by, (g.data LIKE \'%"mode":"exam"%\') AS is_exam, COUNT(p.id) AS players, COALESCE(SUM(p.correct),0) AS correct, COALESCE(SUM(p.answered),0) AS answered
        FROM games g LEFT JOIN game_players p ON p.game_id = g.id WHERE g.tenant_id = ? GROUP BY g.id ORDER BY g.id DESC LIMIT 100', array($tid));
      $nm = array(); foreach (rows('SELECT id, name FROM users WHERE tenant_id = ?', array($tid)) as $r) $nm[(int)$r['id']] = $r['name'];
      foreach ($list as &$x) { foreach (array('id', 'players', 'correct', 'answered', 'created_by') as $k) $x[$k] = (int)$x[$k]; $x['is_exam'] = (bool)$x['is_exam']; $x['creator'] = isset($nm[$x['created_by']]) ? $nm[$x['created_by']] : ''; }
      out(array('games' => $list));
    }

    require_active($u);
    if (count($seg) === 1 && $method === 'POST') {
      $qs = one('SELECT data FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($tid, 'questionSets', (string)prop($body, 'qsetId', '')));
      if (!$qs) bad(400, 'Paket soal tidak ditemukan.');
      $set = json_decode($qs['data']);
      $mode = prop($body, 'mode') === 'exam' ? 'exam' : 'game';
      $questions = array(); $skipped = 0;
      foreach ((array)prop($set, 'questions', array()) as $q) {
        $t = prop($q, 'type');
        $okType = in_array($t, q_types(), true) && ($mode === 'exam' || game_type($t));
        $needOpts = in_array($t, array('pg', 'pgk', 'polling'), true) && count((array)prop($q, 'options', array())) < 2;
        if (!$okType || !has_key($q) || $needOpts) { $skipped++; continue; }
        $qa = json_decode(json_encode($q), true);
        unset($qa['num'], $qa['line'], $qa['ownerId']);
        $qa['id'] = (string)$q->id; $qa['text'] = (string)prop($q, 'text', ''); $qa['image'] = prop($q, 'image');
        if (!isset($qa['options'])) $qa['options'] = array();
        $qa['points'] = ungraded_type($t) ? 0 : ((float)prop($q, 'points', 0) ?: default_points($t));
        $questions[] = $qa;
      }
      if (!$questions) bad(400, $mode === 'exam' ? 'Paket soal ini belum punya soal yang bisa dipakai (periksa kunci jawabannya).' : 'Paket soal ini tidak punya soal yang bisa dipakai untuk kuis permainan (soal harus sudah lengkap kuncinya; uraian, menggambar dan rekam suara hanya untuk mode Ujian).');
      $settings = array(
        'mode' => $mode,
        'music' => substr(preg_replace('/[^a-z]/', '', (string)prop($body, 'music', '')), 0, 16),
        'duration' => max(0, min(600, (int)prop($body, 'duration', 60))),
        'showResult' => (bool)prop($body, 'showResult', true),
        'maxViolations' => max(0, min(20, (int)prop($body, 'maxViolations', 0))),
        'style' => ($mode === 'exam' && prop($body, 'style') === 'anbk') ? 'anbk' : '',
        'time' => max(5, min(300, (int)prop($body, 'time', 20))),
        'shuffleQ' => (bool)prop($body, 'shuffleQ', true), 'shuffleOpt' => (bool)prop($body, 'shuffleOpt', true),
        'showAnswer' => (bool)prop($body, 'showAnswer', true), 'speedBonus' => (bool)prop($body, 'speedBonus', true),
        'powerups' => (bool)prop($body, 'powerups', true), 'redemption' => (bool)prop($body, 'redemption', true),
        'teams' => (($tn = (int)prop($body, 'teams', 0)) >= 2 ? min(6, $tn) : 0),
        'qsetId' => (string)$set->id,
        'instructions' => str_cut(prop($set, 'instructions', ''), 6000)
      );
      do { $code = (string)random_int(100000, 999999); } while (one("SELECT id FROM games WHERE code = ? AND status <> 'ended'", array($code)));
      $title = str_cut(prop($body, 'title', '') ?: prop($set, 'title', 'Kuis'), 200);
      $cls = clean_id(prop($body, 'classId')); $subj = clean_id(prop($body, 'subjectId'));
      $cids = array(); foreach ((array)prop($body, 'classIds', array()) as $x) { $x = clean_id($x); if ($x && !in_array($x, $cids, true) && count($cids) < 30) $cids[] = $x; }
      if (!$cids && $cls) $cids = array($cls);
      if ($cids) { $cls = $cids[0]; $settings['classIds'] = $cids; }
      q('INSERT INTO games (tenant_id, code, title, data, class_id, subject_id, created_by) VALUES (?,?,?,?,?,?,?)',
        array($tid, $code, $title, jenc(array('questions' => $questions, 'settings' => $settings)), $cls, $subj, $u['id']));
      out(array('ok' => true, 'id' => (int)db()->lastInsertId(), 'code' => $code, 'skipped' => $skipped, 'count' => count($questions)));
    }

    $g = $load_game(isset($seg[1]) ? $seg[1] : 0);
    $act = isset($seg[2]) ? $seg[2] : '';
    if (!($act === '' && $method === 'GET') && $u['role'] !== 'admin' && (int)$g['created_by'] !== (int)$u['id'])
      bad(403, 'Kuis ini dibuat guru lain. Hanya pembuatnya atau admin sekolah yang bisa mengendalikan, mengoreksi, atau menghapusnya.');
    if ($act === '' && $method === 'GET') {
      $data = json_decode($g['data'], true);
      $isExam = isset($data['settings']['mode']) && $data['settings']['mode'] === 'exam';
      $players = rows('SELECT id, nickname, avatar, student_id, score, correct, answered, streak, best_streak, answers, finished_at, joined_at, exam_score, violations, started_ms, flags, extra FROM game_players WHERE game_id = ? ORDER BY ' . ($isExam ? 'id' : 'score DESC, correct DESC, id'), array($g['id']));
      $qstat = array(); foreach ($data['questions'] as $q) $qstat[$q['id']] = array('ok' => 0, 'n' => 0);
      foreach ($players as &$p) {
        foreach (array('id', 'score', 'correct', 'answered', 'streak', 'best_streak', 'violations', 'started_ms') as $k) $p[$k] = (int)$p[$k];
        $p['exam_score'] = $p['exam_score'] === null ? null : (float)$p['exam_score'];
        $ans = $p['answers'] ? json_decode($p['answers'], true) : array();
        if (!is_array($ans)) $ans = array();
        $p['finished'] = $p['finished_at'] !== null;
        $ex = $p['extra'] ? json_decode($p['extra'], true) : null;
        if ($isExam) {
          $p['answeredCount'] = count(array_filter($ans, function ($v) { return trim(is_array($v) ? (string)(isset($v['a']) ? $v['a'] : '') : (string)$v) !== ''; }));
          $p['flagCount'] = count(array_filter((array)json_decode($p['flags'] ?: '{}', true)));
          $p['remainingMs'] = ($p['started_ms'] && $data['settings']['duration']) ? max(0, $data['settings']['duration'] * 60000 - (now_ms() - $p['started_ms'])) : null;
          $p['result'] = $ex && isset($ex['result']) ? $ex['result'] : null;
          $p['manual'] = $ex && isset($ex['manual']) ? $ex['manual'] : new stdClass();
          if ($p['result']) foreach ($p['result']['detail'] as $d) if (isset($qstat[$d['id']])) { if ($d['status'] !== 'kosong') $qstat[$d['id']]['n']++; if ($d['got'] >= $d['pts'] && $d['pts'] > 0) $qstat[$d['id']]['ok']++; }
        } else {
          foreach ($ans as $qid => $a) if (isset($qstat[$qid])) { $qstat[$qid]['n']++; if (!empty($a['ok']) && empty($a['red'])) $qstat[$qid]['ok']++; }
        }
        $p['answers'] = $ans;
        if (!$isExam) { $p['team'] = $ex && isset($ex['team']) ? (int)$ex['team'] : null; $p['redeemed'] = $ex && isset($ex['redOk']) ? (int)$ex['redOk'] : 0; }
        unset($p['extra'], $p['flags']);
      }
      $qs = array();
      foreach ($data['questions'] as $i => $q) $qs[] = array_merge(array('answer' => null, 'options' => array(), 'points' => 1), $q, array('no' => $i + 1, 'ok' => $qstat[$q['id']]['ok'], 'n' => $qstat[$q['id']]['n']));
      $cr = one('SELECT name FROM users WHERE id = ?', array((int)$g['created_by']));
      out(array('game' => array('id' => (int)$g['id'], 'code' => $g['code'], 'title' => $g['title'], 'status' => $g['status'], 'classId' => $g['class_id'], 'subjectId' => $g['subject_id'], 'createdBy' => (int)$g['created_by'], 'creatorName' => $cr ? $cr['name'] : '',
        'settings' => $data['settings'], 'createdAt' => $g['created_at'], 'startedAt' => $g['started_at'], 'endedAt' => $g['ended_at']), 'questions' => $qs, 'players' => $players));
    }
    if ($act === 'start' && $method === 'POST') { q("UPDATE games SET status = 'running', started_at = NOW() WHERE id = ? AND status = 'lobby'", array($g['id'])); out(array('ok' => true)); }
    if ($act === 'end' && $method === 'POST') {
      q("UPDATE games SET status = 'ended', ended_at = NOW() WHERE id = ? AND status <> 'ended'", array($g['id']));
      $data = json_decode($g['data'], true);
      if (isset($data['settings']['mode']) && $data['settings']['mode'] === 'exam') {
        // Kumpulkan otomatis lembar murid yang belum menekan Selesai
        foreach (rows('SELECT * FROM game_players WHERE game_id = ? AND finished_at IS NULL', array($g['id'])) as $p) exam_finish_player($data['questions'], $p);
      }
      out(array('ok' => true));
    }
    if ($act === 'reopen' && $method === 'POST') {
      $pl = one('SELECT * FROM game_players WHERE id = ? AND game_id = ?', array((int)prop($body, 'playerId', 0), $g['id']));
      if (!$pl) bad(404, 'Peserta tidak ditemukan.');
      $dd = json_decode($g['data'], true); $dur = isset($dd['settings']['duration']) ? (int)$dd['settings']['duration'] : 0;
      $add = max(0, min(240, (int)prop($body, 'addMinutes', 0)));
      $started = (int)$pl['started_ms'];
      if ($dur && $started) {
        $remain = $dur * 60000 - (now_ms() - $started);
        if ($remain < 60000 && !$add) $add = 10;          // waktu habis → beri 10 menit
        $remain = max(0, $remain) + $add * 60000;
        $started = now_ms() - ($dur * 60000 - $remain);
      }
      $ex0 = $pl['extra'] ? json_decode($pl['extra'], true) : array();
      $keep = array('manual' => isset($ex0['manual']) ? (object)$ex0['manual'] : new stdClass());
      q('UPDATE game_players SET finished_at = NULL, exam_score = NULL, started_ms = ?, violations = ?, extra = ? WHERE id = ?',
        array($started, prop($body, 'clearViolations') ? 0 : (int)$pl['violations'], jenc($keep), $pl['id']));
      if ($g['status'] === 'ended') q("UPDATE games SET status = 'running', ended_at = NULL WHERE id = ?", array($g['id']));
      out(array('ok' => true, 'addedMinutes' => $add));
    }
    if ($act === 'reset' && $method === 'POST') {
      if ($g['status'] === 'ended') q("UPDATE games SET status = 'running', ended_at = NULL WHERE id = ?", array($g['id']));
      q("UPDATE game_players SET answers = '{}', flags = NULL, extra = NULL, exam_score = NULL, correct = 0, violations = 0, started_ms = 0, finished_at = NULL WHERE id = ? AND game_id = ?", array((int)prop($body, 'playerId', 0), $g['id']));
      out(array('ok' => true));
    }
    if ($act === 'grade' && $method === 'POST') {
      $p = one('SELECT * FROM game_players WHERE id = ? AND game_id = ?', array((int)prop($body, 'playerId', 0), $g['id']));
      if (!$p) bad(404, 'Peserta tidak ditemukan.');
      $data = json_decode($g['data'], true);
      $manual = array(); foreach ((array)prop($body, 'manual', array()) as $k => $v) if ($v !== '' && $v !== null) $manual[$k] = (float)$v;
      list($r) = exam_grade_player($data['questions'], $p, $manual);
      $correct = 0; foreach ($r['detail'] as $d) if ($d['status'] === 'benar') $correct++;
      $r['needsReview'] = false;
      q('UPDATE game_players SET exam_score = ?, correct = ?, extra = ? WHERE id = ?', array($r['score'], $correct, jenc(array('manual' => (object)$manual, 'result' => $r)), $p['id']));
      out(array('ok' => true, 'score' => $r['score']));
    }
    if ($act === 'kick' && $method === 'POST') { q('DELETE FROM game_players WHERE id = ? AND game_id = ?', array((int)prop($body, 'playerId', 0), $g['id'])); out(array('ok' => true)); }
    if ($act === '' && $method === 'DELETE') { q('DELETE FROM game_players WHERE game_id = ?', array($g['id'])); q('DELETE FROM games WHERE id = ?', array($g['id'])); out(array('ok' => true)); }
  }

  /* ---------- Kuis Seru: pemain (murid) ---------- */
  if ($seg && $seg[0] === 'play' && isset($seg[1])) {
    $code = preg_replace('/\D/', '', $seg[1]);
    $g = $code !== '' ? one("SELECT * FROM games WHERE code = ? ORDER BY (status = 'ended'), id DESC LIMIT 1", array($code)) : null;
    if (!$g) bad(404, 'Kode kuis tidak ditemukan. Periksa lagi kodenya.');
    $ti = tenant_info((int)$g['tenant_id']);
    if (!$ti || !$ti['active']) bad(404, 'Kuis tidak tersedia: langganan guru sedang tidak aktif.');
    $data = json_decode($g['data'], true); $qsAll = $data['questions']; $set = $data['settings'];
    $act = isset($seg[2]) ? $seg[2] : '';
    $tok = preg_replace('/[^a-f0-9]/', '', (string)(prop($body, 'token') ?: (isset($_GET['token']) ? $_GET['token'] : '')));
    $me = $tok ? one('SELECT * FROM game_players WHERE token = ? AND game_id = ?', array($tok, $g['id'])) : null;
    $rank_of = function ($p) use ($g) { return 1 + (int)one('SELECT COUNT(*) n FROM game_players WHERE game_id = ? AND (score > ? OR (score = ? AND correct > ?))', array($g['id'], $p['score'], $p['score'], $p['correct']))['n']; };
    $count = function () use ($g) { return (int)one('SELECT COUNT(*) n FROM game_players WHERE game_id = ?', array($g['id']))['n']; };
    /** Daftar murid peserta (bisa dari beberapa kelas); null = nama bebas. */
    $roster = function () use ($g, $set) {
      if (!$g['class_id']) return null;
      $ids = !empty($set['classIds']) ? $set['classIds'] : array($g['class_id']);
      $all = array();
      foreach ($ids as $cid) {
        $c = one('SELECT data FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($g['tenant_id'], 'classes', $cid));
        if (!$c) continue; $cd = json_decode($c['data']);
        foreach ((array)prop($cd, 'students', array()) as $st1) { $st1->clsName = count($ids) > 1 ? prop($cd, 'name', '') : ''; $all[] = $st1; }
      }
      return $all;
    };
    $isExam = isset($set['mode']) && $set['mode'] === 'exam';
    $pex = function ($p) { $e = $p && $p['extra'] ? json_decode($p['extra'], true) : array(); return is_array($e) ? $e : array(); };
    $nTeams = (!$isExam && !empty($set['teams'])) ? (int)$set['teams'] : 0;
    /** Klasemen tim: rata-rata poin anggota (adil walau jumlah anggota berbeda). */
    $teamBoard = function () use ($g, $nTeams) {
      if (!$nTeams) return null;
      $t = array(); for ($k = 0; $k < $nTeams; $k++) $t[$k] = array('team' => $k, 'members' => 0, 'score' => 0, 'correct' => 0);
      foreach (rows('SELECT score, correct, extra FROM game_players WHERE game_id = ?', array($g['id'])) as $r) {
        $e = $r['extra'] ? json_decode($r['extra'], true) : array(); if (!isset($e['team']) || !isset($t[(int)$e['team']])) continue;
        $k = (int)$e['team']; $t[$k]['members']++; $t[$k]['score'] += (int)$r['score']; $t[$k]['correct'] += (int)$r['correct'];
      }
      foreach ($t as &$x) $x['avg'] = $x['members'] ? (int)round($x['score'] / $x['members']) : 0;
      unset($x); $t = array_values($t);
      usort($t, function ($a, $b) { return $b['avg'] - $a['avg'] ?: $b['correct'] - $a['correct']; });
      return $t;
    };
    $meOut = function ($p) use ($rank_of, $qsAll, $isExam, $set, $pex) {
      if ($isExam) {
        $ex = $p['extra'] ? json_decode($p['extra'], true) : null;
        return array('id' => (int)$p['id'], 'nickname' => $p['nickname'], 'avatar' => $p['avatar'], 'total' => count($qsAll), 'finished' => $p['finished_at'] !== null,
          'started' => (int)$p['started_ms'] > 0, 'violations' => (int)$p['violations'],
          'remainingMs' => ((int)$p['started_ms'] && $set['duration']) ? max(0, $set['duration'] * 60000 - (now_ms() - (int)$p['started_ms'])) : null,
          'result' => ($p['finished_at'] !== null && !empty($set['showResult']) && $ex && isset($ex['result'])) ? array('score' => $ex['result']['score'], 'needsReview' => !empty($ex['result']['needsReview'])) : null);
      }
      $graded = 0; foreach ($qsAll as $x) if (!ungraded_type($x['type'])) $graded++;
      $e = $pex($p);
      return array('id' => (int)$p['id'], 'nickname' => $p['nickname'], 'avatar' => $p['avatar'], 'score' => (int)$p['score'], 'correct' => (int)$p['correct'], 'answered' => (int)$p['answered'],
        'streak' => (int)$p['streak'], 'bestStreak' => (int)$p['best_streak'], 'rank' => $rank_of($p), 'finished' => $p['finished_at'] !== null, 'total' => $graded,
        'powerups' => isset($e['pu']) ? array_values($e['pu']) : array(), 'fx' => isset($e['fx']) ? (object)$e['fx'] : new stdClass(), 'team' => isset($e['team']) ? (int)$e['team'] : null,
        'redeemed' => isset($e['redOk']) ? (int)$e['redOk'] : 0);
    };

    if ($act === '' && $method === 'GET') {
      $info = array('title' => $g['title'], 'status' => $g['status'], 'count' => count($qsAll), 'time' => $set['time'], 'players' => $count(), 'needName' => !$g['class_id'],
        'teams' => $nTeams, 'powerups' => !$isExam && !empty($set['powerups']), 'redemption' => !$isExam && !empty($set['redemption']),
        'mode' => isset($set['mode']) ? $set['mode'] : 'game', 'music' => isset($set['music']) ? $set['music'] : '', 'duration' => isset($set['duration']) ? (int)$set['duration'] : 0, 'maxViolations' => isset($set['maxViolations']) ? (int)$set['maxViolations'] : 0, 'style' => isset($set['style']) ? $set['style'] : '',
        'instructions' => isset($set['instructions']) ? $set['instructions'] : '', 'types' => array_values(array_unique(array_map(function ($x) { return $x['type']; }, $qsAll))));
      $st = one('SELECT data FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($g['tenant_id'], 'settings', 'main'));
      $info['schoolName'] = $st ? prop(json_decode($st['data']), 'schoolName', '') : '';
      $r = $roster();
      if ($r !== null) {
        $taken = array(); foreach (rows('SELECT student_id FROM game_players WHERE game_id = ? AND student_id IS NOT NULL', array($g['id'])) as $x) $taken[$x['student_id']] = true;
        $info['students'] = array(); foreach ($r as $s) $info['students'][] = array('id' => $s->id, 'name' => prop($s, 'name', ''), 'cls' => prop($s, 'clsName', ''), 'needNis' => trim((string)prop($s, 'nis', '')) !== '', 'taken' => isset($taken[$s->id]));
      }
      out($info);
    }

    if ($act === 'join' && $method === 'POST') {
      if ($g['status'] === 'ended') bad(409, 'Kuis ini sudah selesai.');
      $avatar = str_cut(prop($body, 'avatar', ''), 8);
      $r = $roster();
      if ($r !== null) {
        $sid = (string)prop($body, 'studentId', ''); $found = null;
        foreach ($r as $s) if ($s->id === $sid) $found = $s;
        if (!$found) bad(400, 'Pilih nama kamu dari daftar.');
        $k = lock_key('game:' . $g['id'] . ':' . $sid);
        if (is_locked($k)) bad(429, 'Terlalu banyak percobaan. Tunggu 10 menit.');
        $nis = trim((string)prop($found, 'nis', ''));
        if ($nis !== '' && strtolower($nis) !== strtolower(trim((string)prop($body, 'nis', '')))) { add_fail($k); bad(401, 'NIS tidak cocok.'); }
        $ex = one('SELECT * FROM game_players WHERE game_id = ? AND student_id = ?', array($g['id'], $sid));
        if ($ex) out(array('token' => $ex['token'], 'me' => $meOut($ex), 'rejoin' => true));
        $nick = str_cut(prop($found, 'name', 'Murid'), 60);
      } else {
        $nick = str_cut(preg_replace('/\s+/', ' ', (string)prop($body, 'nickname', '')), 30);
        if (str_len($nick) < 2) bad(400, 'Tulis nama panggilan minimal 2 huruf.');
        if (one('SELECT id FROM game_players WHERE game_id = ? AND LOWER(nickname) = ?', array($g['id'], lower($nick)))) bad(409, 'Nama itu sudah dipakai teman. Coba nama lain.');
        $sid = null;
      }
      if ($count() >= 300) bad(429, 'Kuis sudah penuh.');
      $order = range(0, count($qsAll) - 1);
      if ($set['shuffleQ']) $order = shuffle_keep_passages($order, function ($i) use ($qsAll) { return isset($qsAll[$i]['passage']['id']) ? $qsAll[$i]['passage']['id'] : null; });
      $token = bin2hex(random_bytes(16));
      $ex1 = null;
      if ($nTeams) {
        $cnt = array_fill(0, $nTeams, 0);
        foreach (rows('SELECT extra FROM game_players WHERE game_id = ?', array($g['id'])) as $r) { $e = $r['extra'] ? json_decode($r['extra'], true) : array(); if (isset($e['team']) && isset($cnt[(int)$e['team']])) $cnt[(int)$e['team']]++; }
        $min = min($cnt); $cands = array_keys($cnt, $min);
        $ex1 = jenc(array('team' => $cands[random_int(0, count($cands) - 1)]));
      }
      q('INSERT INTO game_players (game_id, token, nickname, avatar, student_id, qorder, answers, extra) VALUES (?,?,?,?,?,?,?,?)', array($g['id'], $token, $nick, $avatar, $sid, jenc($order), '{}', $ex1));
      $p = one('SELECT * FROM game_players WHERE token = ?', array($token));
      out(array('token' => $token, 'me' => $meOut($p)));
    }

    if (!$me) bad(401, 'Kamu belum bergabung di kuis ini.');

    if ($act === 'state') {
      $out = array('status' => $g['status'], 'players' => $count(), 'me' => $meOut($me));
      if ($nTeams) $out['teams'] = $teamBoard();
      if ($g['status'] === 'lobby') $out['lobby'] = rows('SELECT nickname, avatar FROM game_players WHERE game_id = ? ORDER BY id DESC LIMIT 60', array($g['id']));
      if ($g['status'] === 'ended') $out['top'] = rows('SELECT nickname, avatar, score, correct FROM game_players WHERE game_id = ? ORDER BY score DESC, correct DESC, id LIMIT 3', array($g['id']));
      out($out);
    }

    if ($act === 'media' && $method === 'POST') {
      if ($me['finished_at'] !== null) bad(409, 'Jawaban sudah dikumpulkan.');
      $n = (int)one("SELECT COUNT(*) n FROM media WHERE tenant_id = ? AND created_at > (NOW() - INTERVAL 1 HOUR)", array($g['tenant_id']))['n'];
      if ($n > 5000) bad(429, 'Terlalu banyak unggahan. Coba lagi nanti.');
      $ref = store_media($g['tenant_id'], prop($body, 'data', ''));
      out(array('id' => substr($ref, 6)));
    }

    /* ----- mode ujian ----- */
    if ($isExam && in_array($act, array('exam-start', 'save', 'violation', 'submit'), true)) {
      if ($g['status'] === 'lobby') bad(409, 'Ujian belum dimulai guru.');
      if ($me['finished_at'] !== null) out(array('finished' => true, 'me' => $meOut($me)));
      if ($g['status'] === 'ended') { exam_finish_player($qsAll, $me); $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id'])); out(array('finished' => true, 'me' => $meOut($me))); }
      $limitMs = $set['duration'] ? $set['duration'] * 60000 : 0;
      $started = (int)$me['started_ms'];
      $expired = $started && $limitMs && now_ms() - $started > $limitMs + 60000;
      $merge = function () use ($body, $me, $qsAll, $g) {
        $ans = $me['answers'] ? json_decode($me['answers'], true) : array(); if (!is_array($ans)) $ans = array();
        $flags = $me['flags'] ? json_decode($me['flags'], true) : array(); if (!is_array($flags)) $flags = array();
        $ids = array(); foreach ($qsAll as $q) $ids[$q['id']] = true;
        $in = prop($body, 'answers'); if (is_object($in)) foreach (get_object_vars($in) as $k => $v) if (isset($ids[$k])) $ans[$k] = clean_answer($g['tenant_id'], $v);
        $fl = prop($body, 'flags'); if (is_object($fl)) { $flags = array(); foreach (get_object_vars($fl) as $k => $v) if (isset($ids[$k]) && $v) $flags[$k] = true; }
        return array($ans, $flags);
      };
      if ($act === 'exam-start') {
        if (!$started) { q('UPDATE game_players SET started_ms = ? WHERE id = ? AND started_ms = 0', array(now_ms(), $me['id'])); $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id'])); }
        $order = json_decode($me['qorder'], true); $list = array();
        foreach ($order as $i) $list[] = public_q(json_decode(json_encode($qsAll[$i])), $me['token'], !empty($set['shuffleOpt']));
        out(array('questions' => $list, 'answers' => (object)($me['answers'] ? json_decode($me['answers'], true) : array()), 'flags' => (object)($me['flags'] ? json_decode($me['flags'], true) : array()), 'me' => $meOut($me)));
      }
      if ($act === 'save') {
        if ($expired) { exam_finish_player($qsAll, $me); $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id'])); out(array('finished' => true, 'me' => $meOut($me))); }
        list($ans, $flags) = $merge();
        q('UPDATE game_players SET answers = ?, flags = ?, answered = ? WHERE id = ? AND finished_at IS NULL', array(jenc((object)$ans), jenc((object)$flags), count(array_filter($ans, 'is_answered')), $me['id']));
        out(array('ok' => true, 'savedAt' => now_ms()));
      }
      if ($act === 'violation') {
        q('UPDATE game_players SET violations = violations + 1 WHERE id = ?', array($me['id']));
        $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id']));
        $max = (int)$set['maxViolations'];
        if ($max > 0 && (int)$me['violations'] >= $max) { exam_finish_player($qsAll, $me); $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id'])); out(array('locked' => true, 'violations' => (int)$me['violations'], 'me' => $meOut($me))); }
        out(array('locked' => false, 'violations' => (int)$me['violations'], 'max' => $max));
      }
      if ($act === 'submit') {
        if (!$expired) { list($ans, $flags) = $merge(); q('UPDATE game_players SET answers = ?, flags = ?, answered = ? WHERE id = ?', array(jenc((object)$ans), jenc((object)$flags), count(array_filter($ans, 'is_answered')), $me['id'])); }
        $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id']));
        exam_finish_player($qsAll, $me);
        $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id']));
        out(array('finished' => true, 'me' => $meOut($me)));
      }
    }

    if ($act === 'next' && $method === 'POST') {
      if ($g['status'] === 'lobby') out(array('waiting' => true));
      if ($g['status'] === 'ended') out(array('ended' => true, 'me' => $meOut($me)));
      $order = json_decode($me['qorder'], true);
      $idx = (int)$me['cur'];
      $ex = $pex($me);
      if (!(int)$me['cur_open']) {
        $idx = $idx + 1;
        // Soal penebusan: setelah soal terakhir, soal yang salah muncul lagi untuk merebut kembali poin
        if ($idx >= count($order) && !empty($set['redemption']) && !isset($ex['redFrom'])) {
          $ansA = $me['answers'] ? json_decode($me['answers'], true) : array(); if (!is_array($ansA)) $ansA = array();
          $wrong = array();
          foreach ($order as $oi) { $qq = $qsAll[$oi]; $a = isset($ansA[$qq['id']]) ? $ansA[$qq['id']] : null; if ($a && empty($a['info']) && empty($a['ok']) && !in_array($oi, $wrong, true)) $wrong[] = $oi; }
          $ex['redFrom'] = $wrong ? count($order) : -1;
          if ($wrong) { shuffle($wrong); $order = array_merge($order, array_slice($wrong, 0, count($order) >= 15 ? 3 : 2)); q('UPDATE game_players SET qorder = ? WHERE id = ?', array(jenc($order), $me['id'])); }
          q('UPDATE game_players SET extra = ? WHERE id = ?', array(jenc($ex), $me['id']));
        }
        if ($idx >= count($order)) {
          if ($me['finished_at'] === null) q('UPDATE game_players SET finished_at = NOW() WHERE id = ?', array($me['id']));
          $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id']));
          out(array('finished' => true, 'me' => $meOut($me)));
        }
        unset($ex['hide']); $ex['tadd'] = 0;
        q('UPDATE game_players SET cur = ?, cur_started = ?, cur_open = 1, extra = ? WHERE id = ?', array($idx, now_ms(), jenc($ex), $me['id']));
        $me['cur_started'] = now_ms(); $me['extra'] = jenc($ex);
      }
      $q = $qsAll[$order[$idx]];
      $elapsed = now_ms() - (int)$me['cur_started'];
      $redFrom = isset($ex['redFrom']) ? (int)$ex['redFrom'] : -1;
      $base = $redFrom > 0 ? $redFrom : count($order);
      $limitMs = $set['time'] * 1000 + (isset($ex['tadd']) ? (int)$ex['tadd'] : 0);
      out(array('question' => public_q(json_decode(json_encode($q)), $me['token'], !empty($set['shuffleOpt'])),
        'index' => min($idx + 1, $base), 'total' => $base, 'time' => $set['time'], 'limitMs' => $limitMs, 'remainingMs' => max(0, $limitMs - $elapsed),
        'hide' => isset($ex['hide']) ? $ex['hide'] : array(),
        'redemption' => ($redFrom > 0 && $idx >= $redFrom) ? array('n' => $idx - $redFrom + 1, 'of' => count($order) - $redFrom) : null, 'me' => $meOut($me)));
    }

    /* ----- power-up: dipakai murid saat bermain ----- */
    if ($act === 'power' && $method === 'POST') {
      if ($isExam || empty($set['powerups'])) bad(400, 'Power-up tidak aktif di kuis ini.');
      if ($g['status'] !== 'running') bad(409, 'Kuis tidak sedang berjalan.');
      $kind = (string)prop($body, 'kind', '');
      $ex = $pex($me); $inv = isset($ex['pu']) ? $ex['pu'] : array();
      $at = array_search($kind, $inv, true);
      if ($at === false) bad(400, 'Kamu tidak punya power-up itu.');
      $order = json_decode($me['qorder'], true);
      $q = isset($order[(int)$me['cur']]) ? $qsAll[$order[(int)$me['cur']]] : null;
      $res = array('ok' => true, 'kind' => $kind);
      if ($kind === '5050') {
        if (!(int)$me['cur_open'] || !$q || $q['type'] !== 'pg' || count($q['options']) < 3) bad(400, '50:50 hanya bisa dipakai saat menjawab soal pilihan ganda.');
        $wrongL = array(); foreach ($q['options'] as $o) if ($o['label'] !== $q['answer']) $wrongL[] = $o['label'];
        shuffle($wrongL); $ex['hide'] = array_slice($wrongL, 0, min(2, count($wrongL))); $res['hide'] = $ex['hide'];
      } elseif ($kind === 'time') {
        if (!(int)$me['cur_open']) bad(400, 'Tambah waktu dipakai saat sedang menjawab soal.');
        $ex['tadd'] = (isset($ex['tadd']) ? (int)$ex['tadd'] : 0) + 10000;
        $res['remainingMs'] = max(0, $set['time'] * 1000 + $ex['tadd'] - (now_ms() - (int)$me['cur_started'])); $res['limitMs'] = $set['time'] * 1000 + $ex['tadd'];
      } elseif ($kind === 'x2' || $kind === 'shield') {
        if (!isset($ex['fx'])) $ex['fx'] = array();
        if (!empty($ex['fx'][$kind])) bad(409, 'Power-up ini sudah aktif.');
        $ex['fx'][$kind] = true;
      } else bad(400, 'Power-up tidak dikenal.');
      array_splice($inv, $at, 1); $ex['pu'] = $inv;
      q('UPDATE game_players SET extra = ? WHERE id = ?', array(jenc($ex), $me['id']));
      $me['extra'] = jenc($ex); $res['me'] = $meOut($me);
      out($res);
    }

    if ($act === 'answer' && $method === 'POST') {
      if ($g['status'] !== 'running') bad(409, $g['status'] === 'ended' ? 'Kuis sudah diakhiri guru.' : 'Kuis belum dimulai.');
      if (!(int)$me['cur_open']) bad(409, 'Soal ini sudah dijawab.');
      $order = json_decode($me['qorder'], true);
      $q = $qsAll[$order[(int)$me['cur']]];
      if ((string)prop($body, 'qid', '') !== $q['id']) bad(409, 'Soal tidak sesuai, muat ulang halaman.');
      $ex = $pex($me);
      $limit = $set['time'] * 1000 + (isset($ex['tadd']) ? (int)$ex['tadd'] : 0);
      $elapsed = now_ms() - (int)$me['cur_started'];
      $ans = str_cut((string)prop($body, 'answer', ''), 5000);
      $isRed = isset($ex['redFrom']) && (int)$ex['redFrom'] > 0 && (int)$me['cur'] >= (int)$ex['redFrom'];
      $late = $elapsed > $limit + 1500;
      $qo = json_decode(json_encode($q));
      if (ungraded_type($q['type'])) {
        $answers = $me['answers'] ? json_decode($me['answers'], true) : array(); if (!is_array($answers)) $answers = array();
        $answers[$q['id']] = array('a' => $late ? '' : $ans, 'ok' => null, 'pts' => 0, 'ms' => min($elapsed, $limit + 1500), 'info' => true);
        q('UPDATE game_players SET cur_open = 0, answers = ? WHERE id = ? AND cur_open = 1', array(jenc((object)$answers), $me['id']));
        $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id']));
        out(array('info' => true, 'correct' => null, 'points' => 0, 'me' => $meOut($me), 'players' => $count()));
      }
      $frac = $late ? 0 : game_check($qo, $ans);
      $ok = $frac >= 1;
      $answers = $me['answers'] ? json_decode($me['answers'], true) : array();
      if (!is_array($answers)) $answers = array();
      $key = $set['showAnswer'] ? key_text($qo) : null;
      unset($ex['hide']);
      if ($isRed) {
        // soal penebusan: benar → soal dihitung benar & mendapat setengah poin; salah → tidak berubah
        $pts = $ok ? (int)round(game_points(true, min($elapsed, $limit), $limit, 0, $set['speedBonus']) / 2) : 0;
        if ($ok) { $prev = isset($answers[$q['id']]) ? $answers[$q['id']] : array(); $answers[$q['id']] = array('a' => $ans, 'ok' => true, 'f' => 1, 'pts' => (isset($prev['pts']) ? (int)$prev['pts'] : 0) + $pts, 'ms' => min($elapsed, $limit + 1500), 'red' => 1); $ex['redOk'] = (isset($ex['redOk']) ? (int)$ex['redOk'] : 0) + 1; }
        q('UPDATE game_players SET cur_open = 0, score = score + ?, correct = correct + ?, answers = ?, extra = ? WHERE id = ? AND cur_open = 1',
          array($pts, $ok ? 1 : 0, jenc((object)$answers), jenc($ex), $me['id']));
        $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id']));
        out(array('correct' => $ok, 'redemption' => true, 'partial' => 0, 'late' => $late, 'points' => $pts, 'streak' => (int)$me['streak'], 'correctLabel' => ($set['showAnswer'] && $q['type'] === 'pg') ? $q['answer'] : null, 'correctText' => $key, 'me' => $meOut($me), 'players' => $count()));
      }
      $fx = isset($ex['fx']) ? $ex['fx'] : array(); $used = array();
      $shielded = false;
      if ($ok) $streak = (int)$me['streak'] + 1;
      elseif (!empty($fx['shield'])) { $streak = (int)$me['streak']; $shielded = true; unset($fx['shield']); $used[] = 'shield'; }
      else $streak = 0;
      $pts = $ok ? game_points(true, min($elapsed, $limit), $limit, $streak, $set['speedBonus']) : (int)round(500 * $frac);
      if (!empty($fx['x2'])) { if ($pts > 0) $pts *= 2; unset($fx['x2']); $used[] = 'x2'; }
      $ex['fx'] = $fx;
      // hadiah power-up setiap 3 jawaban benar beruntun (maks. 3 disimpan)
      $got = null;
      if (!empty($set['powerups']) && $ok && $streak > 0 && $streak % 3 === 0) {
        $inv = isset($ex['pu']) ? $ex['pu'] : array();
        if (count($inv) < 3) { $pool = array('x2', 'x2', '5050', 'shield', 'time'); $got = $pool[random_int(0, count($pool) - 1)]; $inv[] = $got; $ex['pu'] = $inv; }
      }
      $answers[$q['id']] = array('a' => $ans, 'ok' => $ok, 'f' => round($frac, 4), 'pts' => $pts, 'ms' => min($elapsed, $limit + 1500));
      q('UPDATE game_players SET cur_open = 0, score = score + ?, correct = correct + ?, answered = answered + 1, streak = ?, best_streak = GREATEST(best_streak, ?), answers = ?, extra = ? WHERE id = ? AND cur_open = 1',
        array($pts, $ok ? 1 : 0, $streak, $streak, jenc((object)$answers), jenc($ex), $me['id']));
      $me = one('SELECT * FROM game_players WHERE id = ?', array($me['id']));
      out(array('correct' => $ok, 'partial' => (!$ok && $frac > 0) ? round($frac, 2) : 0, 'late' => $late, 'points' => $pts, 'streak' => $streak, 'shielded' => $shielded, 'used' => $used, 'gotPower' => $got,
        'correctLabel' => ($set['showAnswer'] && $q['type'] === 'pg') ? $q['answer'] : null, 'correctText' => $key, 'me' => $meOut($me), 'players' => $count()));
    }
  }

  /* ---------- ujian online murid ---------- */
  if ($seg && $seg[0] === 'exam' && isset($seg[1])) {
    $code = preg_replace('/[^A-Z0-9]/', '', strtoupper(urldecode($seg[1])));
    $ex = null; $exs = array(); $closedBySub = false;
    if ($code !== '') {
      foreach (rows('SELECT tenant_id, data FROM docs WHERE kind = ? AND exam_code = ?', array('assessments', $code)) as $r) {
        $a = json_decode($r['data']);
        if (!$a || !prop($a, 'examOpen') || !prop($a, 'qsetId')) continue;
        $tid = (int)$r['tenant_id'];
        $ti = tenant_info($tid);
        if (!$ti || !$ti['active']) { $closedBySub = true; continue; }
        $load = function ($kind, $id) use ($tid) { $x = one('SELECT data FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($tid, $kind, (string)$id)); return $x ? json_decode($x['data']) : null; };
        $qset = $load('questionSets', $a->qsetId); $cls = $load('classes', prop($a, 'classId'));
        if ($qset && $cls) {
          if ($exs && $exs[0]['tid'] !== $tid) continue; // token sama di sekolah lain: abaikan
          $exs[] = array('tid' => $tid, 'a' => $a, 'qset' => $qset, 'cls' => $cls, 'subj' => $load('subjects', prop($a, 'subjectId')), 'settings' => $load('settings', 'main'));
        }
      }
    }
    // Token lama (sudah diganti guru): ujian yang sedang berjalan tetap bisa disimpan & dikumpulkan
    $oldCode = false;
    if (!$exs && $code !== '' && strlen($code) >= 4) {
      foreach (rows('SELECT tenant_id, data FROM docs WHERE kind = ? AND data LIKE ? AND data LIKE ?', array('assessments', '%"prevCodes"%', '%"' . $code . '"%')) as $r) {
        $a = json_decode($r['data']);
        if (!$a || !prop($a, 'examOpen') || !prop($a, 'qsetId') || !in_array($code, array_map('strtoupper', (array)prop($a, 'prevCodes', array())), true)) continue;
        $tid = (int)$r['tenant_id'];
        $ti = tenant_info($tid);
        if (!$ti || !$ti['active']) { $closedBySub = true; continue; }
        $load = function ($kind, $id) use ($tid) { $x = one('SELECT data FROM docs WHERE tenant_id = ? AND kind = ? AND id = ?', array($tid, $kind, (string)$id)); return $x ? json_decode($x['data']) : null; };
        $qset = $load('questionSets', $a->qsetId); $cls = $load('classes', prop($a, 'classId'));
        if ($qset && $cls) {
          if ($exs && $exs[0]['tid'] !== $tid) continue;
          $exs[] = array('tid' => $tid, 'a' => $a, 'qset' => $qset, 'cls' => $cls, 'subj' => $load('subjects', prop($a, 'subjectId')), 'settings' => $load('settings', 'main'));
          $oldCode = true;
        }
      }
    }
    // Satu token bisa dipakai beberapa kelas: pilih asesmen sesuai kelas murid
    if ($exs) {
      $ex = $exs[0];
      $sidIn = (string)prop($body, 'studentId', '');
      if ($sidIn !== '') foreach ($exs as $cand) foreach ((array)prop($cand['cls'], 'students', array()) as $st0) if (prop($st0, 'id') === $sidIn) { $ex = $cand; break 2; }
    }
    if (!$ex) bad(404, $closedBySub ? 'Ujian tidak tersedia: langganan guru sedang tidak aktif. Hubungi guru.' : 'Token ujian tidak ditemukan atau ujian sudah ditutup.');
    $tid = $ex['tid'];
    $a = $ex['a']; $students = (array)prop($ex['cls'], 'students', array()); $questions = (array)prop($ex['qset'], 'questions', array());
    $find_student = function ($sid, $nis) use ($students) {
      foreach ($students as $s) if (prop($s, 'id') === $sid) {
        $sn = trim((string)prop($s, 'nis', ''));
        if ($sn !== '' && strtolower($sn) !== strtolower(trim((string)$nis))) return array('err' => 'NIS tidak cocok. Tanyakan NIS kamu ke guru.');
        return array('st' => $s);
      }
      return array('err' => 'Nama murid tidak ditemukan.');
    };
    $action = isset($seg[2]) ? $seg[2] : '';
    // Token lama: hanya murid yang sudah mulai mengerjakan (punya draf) atau sudah mengumpulkan yang boleh masuk
    if ($oldCode && $action === 'start') {
      $sid0 = (string)prop($body, 'studentId', '');
      $has = one('SELECT 1 AS x FROM exam_drafts WHERE tenant_id = ? AND assessment_id = ? AND student_id = ? AND started_ms > 0', array($tid, $a->id, $sid0))
        || one('SELECT 1 AS x FROM submissions WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $a->id, $sid0));
      if (!$has) bad(410, 'Token ini sudah diganti oleh guru. Minta token yang baru.');
    }
    // Pengawasan anti-nyontek: -1 = mati, 0 = catat saja, N = kumpulkan otomatis setelah N kali keluar (bawaan 3)
    $watch = prop($a, 'maxViol', null); $watch = ($watch === null || $watch === '') ? 3 : max(-1, min(20, (int)$watch));
    $viol_col = function () { if (!has_column(db(), 'exam_drafts', 'violations')) db()->exec('ALTER TABLE exam_drafts ADD violations INT NOT NULL DEFAULT 0'); };

    if ($action === '' && $method === 'GET') {
      $list = array(); $clsNames = array();
      foreach ($exs as $e1) {
        $done = array();
        foreach (rows('SELECT student_id FROM submissions WHERE tenant_id = ? AND assessment_id = ?', array($tid, $e1['a']->id)) as $r) $done[$r['student_id']] = true;
        $cn = prop($e1['cls'], 'name', ''); $clsNames[] = $cn;
        foreach ((array)prop($e1['cls'], 'students', array()) as $s1) $list[] = array('id' => $s1->id, 'name' => prop($s1, 'name', ''), 'cls' => count($exs) > 1 ? $cn : '', 'needNis' => trim((string)prop($s1, 'nis', '')) !== '', 'done' => isset($done[$s1->id]));
      }
      out(array(
        'assessment' => array('title' => prop($a, 'title', ''), 'type' => prop($a, 'type'), 'duration' => (int)prop($a, 'duration', 0), 'questionCount' => count($questions), 'watch' => $watch),
        'className' => implode(', ', $clsNames), 'subjectName' => $ex['subj'] ? prop($ex['subj'], 'name', '') : '',
        'schoolName' => $ex['settings'] ? prop($ex['settings'], 'schoolName', '') : '',
        'students' => $list
      ));
    }

    if ($action === 'start' && $method === 'POST') {
      $sid = (string)prop($body, 'studentId', '');
      $k = lock_key('exam:' . $tid . ':' . $sid);
      if (is_locked($k)) bad(429, 'Terlalu banyak percobaan. Tunggu 10 menit.');
      $chk = $find_student($sid, prop($body, 'nis', ''));
      if (isset($chk['err'])) { add_fail($k); bad(401, $chk['err']); }
      $sub = one('SELECT data FROM submissions WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $a->id, $sid));
      if ($sub) {
        $d = json_decode($sub['data'], true);
        out(array('submitted' => true, 'result' => prop($a, 'hideScore') ? null : array('score' => isset($d['result']['score']) ? $d['result']['score'] : null, 'needsReview' => !empty($d['result']['needsReview']))));
      }
      $qs = array();
      foreach ($questions as $qq) if (in_array(prop($qq, 'type'), q_types(), true)) $qs[] = public_q($qq, $a->id . $sid, false);
      if (prop($a, 'shuffle')) { mt_srand(crc32($a->id . $sid)); $qs = shuffle_keep_passages($qs, function ($q) { return isset($q['passage']['id']) ? $q['passage']['id'] : null; }); mt_srand(); }
      $dr = one('SELECT data, started_ms, reopened_ms FROM exam_drafts WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $a->id, $sid));
      $resume = $dr ? array('answers' => (object)(json_decode($dr['data'], true) ?: array()), 'startedAt' => (int)$dr['started_ms'], 'reopenedAt' => (int)$dr['reopened_ms']) : null;
      out(array('submitted' => false, 'resume' => $resume, 'instructions' => (string)prop($ex['qset'], 'instructions', ''), 'student' => array('id' => $chk['st']->id, 'name' => prop($chk['st'], 'name', '')), 'questions' => $qs, 'duration' => (int)prop($a, 'duration', 0), 'watch' => $watch, 'ref' => $a->id, 'wait' => (bool)prop($a, 'waitStart') && !prop($a, 'goAt'), 'serverTime' => round(microtime(true) * 1000)));
    }

    if ($action === 'save' && $method === 'POST') {
      $sid = (string)prop($body, 'studentId', '');
      $chk = $find_student($sid, prop($body, 'nis', ''));
      if (isset($chk['err'])) bad(401, $chk['err']);
      if (one('SELECT 1 AS x FROM submissions WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $a->id, $sid))) out(array('submitted' => true));
      $ids = array(); foreach ($questions as $qq) $ids[$qq->id] = true;
      $clean = array(); $given = prop($body, 'answers');
      if (is_object($given)) foreach (get_object_vars($given) as $k => $v) if (isset($ids[$k])) $clean[$k] = clean_answer($tid, $v);
      $stm = max(0, (int)prop($body, 'startedAt', 0));
      q('INSERT INTO exam_drafts (tenant_id, assessment_id, student_id, data, started_ms) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE data = VALUES(data), started_ms = IF(started_ms > 0 AND (reopened_ms = 0 OR started_ms >= reopened_ms), LEAST(started_ms, VALUES(started_ms)), VALUES(started_ms))',
        array($tid, $a->id, $sid, jenc((object)$clean), $stm));
      out(array('ok' => true));
    }

    if ($action === 'wait' && $method === 'POST') {
      $sid = (string)prop($body, 'studentId', '');
      $chk = $find_student($sid, prop($body, 'nis', ''));
      if (isset($chk['err'])) bad(401, $chk['err']);
      q("INSERT INTO exam_drafts (tenant_id, assessment_id, student_id, data, started_ms) VALUES (?,?,?,'{}',0) ON DUPLICATE KEY UPDATE updated_at = NOW()", array($tid, $a->id, $sid));
      $go = !prop($a, 'waitStart') || (bool)prop($a, 'goAt');
      $ready = (int)one('SELECT COUNT(*) AS n FROM exam_drafts WHERE tenant_id = ? AND assessment_id = ? AND (started_ms > 0 OR updated_at > (NOW() - INTERVAL 20 SECOND))', array($tid, $a->id))['n'];
      out(array('go' => $go, 'ready' => $ready, 'total' => count($students)));
    }

    if ($action === 'violation' && $method === 'POST') {
      $sid = (string)prop($body, 'studentId', '');
      $chk = $find_student($sid, prop($body, 'nis', ''));
      if (isset($chk['err'])) bad(401, $chk['err']);
      if ($watch < 0) out(array('violations' => 0, 'max' => 0, 'locked' => false));
      if (one('SELECT 1 AS x FROM submissions WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $a->id, $sid))) out(array('submitted' => true, 'locked' => true, 'violations' => 0, 'max' => $watch));
      $viol_col();
      q("INSERT INTO exam_drafts (tenant_id, assessment_id, student_id, data, started_ms, violations) VALUES (?,?,?,'{}',?,1) ON DUPLICATE KEY UPDATE violations = violations + 1", array($tid, $a->id, $sid, max(0, (int)prop($body, 'startedAt', 0))));
      $v = (int)one('SELECT violations FROM exam_drafts WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $a->id, $sid))['violations'];
      out(array('violations' => $v, 'max' => $watch, 'locked' => $watch > 0 && $v >= $watch));
    }

    if ($action === 'media' && $method === 'POST') {
      $sid = (string)prop($body, 'studentId', '');
      $chk = $find_student($sid, prop($body, 'nis', ''));
      if (isset($chk['err'])) bad(401, $chk['err']);
      if (one('SELECT 1 AS x FROM submissions WHERE tenant_id = ? AND assessment_id = ? AND student_id = ?', array($tid, $a->id, $sid))) bad(409, 'Jawaban sudah dikumpulkan.');
      $ref = store_media($tid, prop($body, 'data', ''));
      out(array('id' => substr($ref, 6)));
    }

    if ($action === 'submit' && $method === 'POST') {
      $sid = (string)prop($body, 'studentId', '');
      $chk = $find_student($sid, prop($body, 'nis', ''));
      if (isset($chk['err'])) bad(401, $chk['err']);
      $ids = array(); foreach ($questions as $qq) $ids[$qq->id] = true;
      $clean = array(); $given = prop($body, 'answers');
      if (is_object($given)) foreach (get_object_vars($given) as $k => $v) if (isset($ids[$k])) $clean[$k] = clean_answer($tid, $v);
      $result = token_finalize($tid, $a, $questions, $ex['settings'], $sid, $clean, (float)prop($body, 'startedAt', 0), array('auto' => (bool)prop($body, 'auto', false)));
      if ($result === null) bad(409, 'Jawaban kamu sudah pernah dikumpulkan.');
      out(array('ok' => true, 'result' => prop($a, 'hideScore') ? null : array('score' => $result['score'], 'earned' => $result['earned'], 'total' => $result['total'], 'needsReview' => $result['needsReview'])));
    }
  }

  /* ---------- Kelas Online (LMS): siswa & guru ---------- */
  lms_route($route, $seg, $method, $body);

  bad(404, 'Tidak ditemukan.');
} catch (PDOException $e) {
  log_error($route . ' ' . $e->getMessage());
  bad(500, explain_db($e) ?: 'Terjadi kesalahan database.');
} catch (Exception $e) {
  log_error($route . ' ' . $e->getMessage());
  bad(500, 'Terjadi kesalahan di server.');
}
