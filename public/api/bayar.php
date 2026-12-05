<?php
/*
 * Pembayaran otomatis (Midtrans Snap / Xendit Invoice) + kode referal.
 * Kunci rahasia gateway disimpan di tabel platform oleh Pemilik (Panel Pemilik), tidak pernah dikirim ke browser.
 * Pembayaran dianggap lunas hanya bila gateway mengonfirmasi (webhook bertanda tangan atau cek status ke gateway).
 */

function pay_ready() {
  if (!has_column(db(), 'payments', 'method') || !has_column(db(), 'tenants', 'ref_code')) migrate();
}
function gateway_config() {
  $d = array('provider' => 'off', 'mode' => 'sandbox', 'midtransServerKey' => '', 'xenditSecretKey' => '', 'xenditCallbackToken' => '');
  $r = one('SELECT v FROM platform WHERE k = ?', array('gateway'));
  if ($r) { $v = json_decode($r['v'], true); if (is_array($v)) $d = array_merge($d, $v); }
  return $d;
}
function gateway_public() {
  $g = gateway_config();
  return array('provider' => $g['provider'], 'mode' => $g['mode'], 'hasMidtrans' => $g['midtransServerKey'] !== '', 'hasXendit' => $g['xenditSecretKey'] !== '', 'hasXenditToken' => $g['xenditCallbackToken'] !== '',
    'notifyMidtrans' => app_base_url() . 'api/pay/notify/midtrans', 'notifyXendit' => app_base_url() . 'api/pay/notify/xendit');
}
function gateway_on() { $g = gateway_config(); return ($g['provider'] === 'midtrans' && $g['midtransServerKey'] !== '') || ($g['provider'] === 'xendit' && $g['xenditSecretKey'] !== ''); }
function gateway_base($which) {
  $g = gateway_config(); $live = $g['mode'] === 'production';
  if (defined('PAY_TEST_BASE')) return PAY_TEST_BASE . '/' . $which; // hanya untuk uji lokal
  if ($which === 'snap') return $live ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com';
  if ($which === 'midapi') return $live ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
  return 'https://api.xendit.co';
}
function pay_http($method, $url, $user, $body = null) {
  $h = array('Accept: application/json', 'Content-Type: application/json', 'Authorization: Basic ' . base64_encode($user . ':'));
  if (function_exists('curl_init')) {
    $c = curl_init($url);
    curl_setopt_array($c, array(CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $h, CURLOPT_TIMEOUT => 25, CURLOPT_CONNECTTIMEOUT => 10));
    if ($body !== null) curl_setopt($c, CURLOPT_POSTFIELDS, json_encode($body));
    $res = curl_exec($c); $code = (int)curl_getinfo($c, CURLINFO_HTTP_CODE); $err = curl_error($c); curl_close($c);
    if ($res === false) throw new Exception('Gagal menghubungi layanan pembayaran: ' . $err);
  } else {
    $ctx = stream_context_create(array('http' => array('method' => $method, 'header' => implode("\r\n", $h), 'content' => $body !== null ? json_encode($body) : '', 'timeout' => 25, 'ignore_errors' => true)));
    $res = @file_get_contents($url, false, $ctx); if ($res === false) throw new Exception('Gagal menghubungi layanan pembayaran.');
    $code = 0; if (isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) $code = (int)$m[1];
  }
  $j = json_decode($res, true);
  return array($code, is_array($j) ? $j : array());
}
/** buat tagihan di gateway → [url, ref] */
function gateway_create($p, $tenant, $user) {
  $g = gateway_config();
  $ret = app_base_url() . 'app.html#/langganan?bayar=' . (int)$p['id'];
  if ($g['provider'] === 'midtrans') {
    $body = array('transaction_details' => array('order_id' => $p['order_id'], 'gross_amount' => (int)$p['amount']),
      'item_details' => array(array('id' => substr($p['plan_id'], 0, 50), 'price' => (int)$p['amount'], 'quantity' => 1, 'name' => substr('Langganan ' . $p['plan_name'], 0, 50))),
      'customer_details' => array('first_name' => substr($user['name'], 0, 50), 'email' => $user['email'] ?: $tenant['contact_email'], 'phone' => $tenant['contact_phone'] ?: ''),
      'callbacks' => array('finish' => $ret), 'expiry' => array('unit' => 'hours', 'duration' => 24));
    list($code, $j) = pay_http('POST', gateway_base('snap') . '/snap/v1/transactions', $g['midtransServerKey'], $body);
    if ($code >= 300 || empty($j['redirect_url'])) throw new Exception('Midtrans menolak: ' . (isset($j['error_messages']) ? implode('; ', (array)$j['error_messages']) : 'HTTP ' . $code));
    return array($j['redirect_url'], isset($j['token']) ? $j['token'] : '');
  }
  if ($g['provider'] === 'xendit') {
    $body = array('external_id' => $p['order_id'], 'amount' => (int)$p['amount'], 'payer_email' => $user['email'] ?: $tenant['contact_email'], 'description' => 'Langganan ' . platform()['brand'] . ' — ' . $p['plan_name'],
      'invoice_duration' => 86400, 'success_redirect_url' => $ret, 'failure_redirect_url' => $ret, 'currency' => 'IDR');
    if (!$body['payer_email']) unset($body['payer_email']);
    list($code, $j) = pay_http('POST', gateway_base('xendit') . '/v2/invoices', $g['xenditSecretKey'], $body);
    if ($code >= 300 || empty($j['invoice_url'])) throw new Exception('Xendit menolak: ' . (isset($j['message']) ? $j['message'] : 'HTTP ' . $code));
    return array($j['invoice_url'], isset($j['id']) ? $j['id'] : '');
  }
  throw new Exception('Pembayaran otomatis belum diaktifkan pemilik.');
}
/** tanya status ke gateway → 'paid' | 'pending' | 'failed' */
function gateway_check($p) {
  $g = gateway_config();
  if ($p['method'] === 'midtrans' && $g['midtransServerKey'] !== '') {
    list($code, $j) = pay_http('GET', gateway_base('midapi') . '/v2/' . rawurlencode($p['order_id']) . '/status', $g['midtransServerKey']);
    return midtrans_state($j);
  }
  if ($p['method'] === 'xendit' && $g['xenditSecretKey'] !== '' && $p['gateway_ref']) {
    list($code, $j) = pay_http('GET', gateway_base('xendit') . '/v2/invoices/' . rawurlencode($p['gateway_ref']), $g['xenditSecretKey']);
    return xendit_state(isset($j['status']) ? $j['status'] : '');
  }
  return 'pending';
}
function midtrans_state($j) {
  $s = isset($j['transaction_status']) ? $j['transaction_status'] : ''; $f = isset($j['fraud_status']) ? $j['fraud_status'] : 'accept';
  if ($s === 'settlement' || ($s === 'capture' && $f === 'accept')) return 'paid';
  if (in_array($s, array('deny', 'cancel', 'expire', 'failure'), true)) return 'failed';
  return 'pending';
}
function xendit_state($s) { $s = strtoupper((string)$s); return ($s === 'PAID' || $s === 'SETTLED') ? 'paid' : ($s === 'EXPIRED' ? 'failed' : 'pending'); }
/** setujui pembayaran: perpanjang langganan + hadiah referal (aman dipanggil berulang) */
function pay_approve($id, $note) {
  pay_ready(); grup_ready();
  $pdo = db(); $pdo->beginTransaction();
  try {
    $p = one('SELECT * FROM payments WHERE id = ? FOR UPDATE', array((int)$id));
    if (!$p || $p['status'] !== 'pending') { $pdo->commit(); return false; }
    $t = one('SELECT * FROM tenants WHERE id = ? FOR UPDATE', array($p['tenant_id']));
    if (isset($p['seats']) && (int)$p['seats'] > 0) grup_apply_payment($p, $t); // paket sekolah: masa aktif dipasang pada paket, bukan akun pribadi
    elseif ($t['paid_until'] !== null) {
      $base = strtotime($t['paid_until']) > time() ? strtotime($t['paid_until']) : time();
      q('UPDATE tenants SET paid_until = ?, plan = ? WHERE id = ?', array(date('Y-m-d H:i:s', strtotime('+' . (int)$p['months'] . ' months', $base)), $p['plan_id'], $p['tenant_id']));
    }
    q("UPDATE payments SET status = 'approved', admin_note = ?, decided_at = NOW() WHERE id = ?", array($note, $p['id']));
    // hadiah untuk pengajak: pembayaran pertama sekolah/guru yang diajak
    if ($t['referred_by'] && !(int)$t['ref_rewarded']) {
      $days = max(0, (int)platform()['refBonusDays']);
      $r = one('SELECT * FROM tenants WHERE id = ? FOR UPDATE', array((int)$t['referred_by']));
      if ($r && $days && $r['paid_until'] !== null) { $base = strtotime($r['paid_until']) > time() ? strtotime($r['paid_until']) : time(); q('UPDATE tenants SET paid_until = ? WHERE id = ?', array(date('Y-m-d H:i:s', $base + $days * 86400), $r['id'])); }
      q('UPDATE tenants SET ref_rewarded = 1, ref_days = ? WHERE id = ?', array($r ? $days : 0, $t['id']));
    }
    $pdo->commit(); return true;
  } catch (Exception $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
}
function pay_fail($id, $note) { q("UPDATE payments SET status = 'rejected', admin_note = ?, decided_at = NOW() WHERE id = ? AND status = 'pending'", array($note, (int)$id)); }
function ref_code_of($tid) {
  $t = one('SELECT ref_code FROM tenants WHERE id = ?', array((int)$tid)); if ($t && $t['ref_code']) return $t['ref_code'];
  $abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for ($k = 0; $k < 40; $k++) { $c = ''; for ($i = 0; $i < 6; $i++) $c .= $abc[random_int(0, 31)]; if (!one('SELECT id FROM tenants WHERE ref_code = ?', array($c))) { q('UPDATE tenants SET ref_code = ? WHERE id = ?', array($c, (int)$tid)); return $c; } }
  return '';
}
/** pasang kode referal pada akun yang belum pernah diajak & belum pernah membayar */
function ref_bind($tid, $code) {
  $r = ref_find($code); if (!$r) bad(400, 'Kode referal tidak ditemukan.'); if ((int)$r['id'] === (int)$tid) bad(400, 'Tidak bisa memakai kode referal sendiri.');
  $t = one('SELECT referred_by FROM tenants WHERE id = ?', array((int)$tid)); if ($t && $t['referred_by']) bad(409, 'Akun ini sudah memakai kode referal.');
  if ((int)one("SELECT COUNT(*) n FROM payments WHERE tenant_id = ? AND status = 'approved'", array((int)$tid))['n']) bad(400, 'Kode referal hanya berlaku sebelum pembayaran pertama.');
  q('UPDATE tenants SET referred_by = ? WHERE id = ?', array((int)$r['id'], (int)$tid)); return (int)$r['id'];
}
function ref_find($code) { $code = preg_replace('/[^A-Z0-9]/', '', strtoupper((string)$code)); return strlen($code) >= 4 ? one('SELECT id, name FROM tenants WHERE ref_code = ?', array($code)) : null; }
/** potongan harga referal: hanya untuk pembayaran pertama yang diajak */
function ref_discount($tid, $price) {
  $t = one('SELECT referred_by FROM tenants WHERE id = ?', array((int)$tid)); if (!$t || !$t['referred_by']) return 0;
  if ((int)one("SELECT COUNT(*) n FROM payments WHERE tenant_id = ? AND status = 'approved'", array((int)$tid))['n']) return 0;
  $pct = max(0, min(50, (int)platform()['refDiscount'])); return (int)round($price * $pct / 100);
}

function bayar_route($route, $seg, $method, $body) {
  /* webhook gateway (publik, wajib tanda tangan/token) */
  if ($seg && $seg[0] === 'pay' && isset($seg[1]) && $seg[1] === 'notify' && $method === 'POST') {
    pay_ready(); $g = gateway_config(); $prov = isset($seg[2]) ? $seg[2] : '';
    if ($prov === 'midtrans') {
      $oid = (string)prop($body, 'order_id', ''); $sig = hash('sha512', $oid . prop($body, 'status_code', '') . prop($body, 'gross_amount', '') . $g['midtransServerKey']);
      if ($g['midtransServerKey'] === '' || !hash_equals($sig, (string)prop($body, 'signature_key', ''))) bad(403, 'Tanda tangan tidak valid.');
      $p = one('SELECT * FROM payments WHERE order_id = ?', array($oid)); if (!$p) out(array('ok' => true, 'ignored' => true));
      if ((int)round((float)prop($body, 'gross_amount', 0)) !== (int)$p['amount']) bad(400, 'Jumlah tidak cocok.');
      $st = midtrans_state((array)$body);
    } elseif ($prov === 'xendit') {
      $tok = isset($_SERVER['HTTP_X_CALLBACK_TOKEN']) ? (string)$_SERVER['HTTP_X_CALLBACK_TOKEN'] : '';
      if ($g['xenditCallbackToken'] === '' || !hash_equals($g['xenditCallbackToken'], $tok)) bad(403, 'Token tidak valid.');
      $p = one('SELECT * FROM payments WHERE order_id = ?', array((string)prop($body, 'external_id', ''))); if (!$p) out(array('ok' => true, 'ignored' => true));
      if (prop($body, 'amount') !== null && (int)prop($body, 'amount') !== (int)$p['amount']) bad(400, 'Jumlah tidak cocok.');
      $st = xendit_state(prop($body, 'status', ''));
    } else bad(404, 'Tidak ditemukan.');
    if ($st === 'paid') pay_approve($p['id'], 'Lunas otomatis via ' . ucfirst($prov));
    elseif ($st === 'failed') pay_fail($p['id'], 'Pembayaran ' . ucfirst($prov) . ' kedaluwarsa/dibatalkan');
    out(array('ok' => true));
  }
  if ($route === 'public/ref' && $method === 'GET') { $r = ref_find(isset($_GET['code']) ? $_GET['code'] : ''); $p = platform(); out(array('valid' => (bool)$r, 'by' => $r ? $r['name'] : null, 'discount' => (int)$p['refDiscount'], 'trialBonus' => (int)$p['refTrialBonus'])); }

  /* ---------- guru: bayar otomatis ---------- */
  if ($route === 'billing/checkout' && $method === 'POST') {
    pay_ready(); $u = auth(); admin_only($u); $tid = tenant_of($u);
    if (!gateway_on()) bad(400, 'Pembayaran otomatis belum aktif. Silakan bayar manual (QRIS/transfer).');
    $plan = find_plan((string)prop($body, 'planId', '')); if (!$plan) bad(400, 'Paket tidak ditemukan.');
    $t = one('SELECT * FROM tenants WHERE id = ?', array($tid));
    $rc = (string)prop($body, 'ref', ''); if ($rc !== '' && !$t['referred_by']) $t['referred_by'] = ref_bind($tid, $rc);
    $disc = ref_discount($tid, (int)$plan['price']); $amount = max(1000, (int)$plan['price'] - $disc);
    $g = gateway_config();
    // pakai lagi tagihan yang sama bila masih berlaku (hindari tagihan ganda)
    $old = one("SELECT * FROM payments WHERE tenant_id = ? AND status = 'pending' AND method = ? AND plan_id = ? AND amount = ? AND pay_url IS NOT NULL AND created_at > NOW() - INTERVAL 20 HOUR ORDER BY id DESC LIMIT 1", array($tid, $g['provider'], $plan['id'], $amount));
    if ($old) out(array('id' => (int)$old['id'], 'url' => $old['pay_url']));
    if ((int)one("SELECT COUNT(*) AS n FROM payments WHERE tenant_id = ? AND status = 'pending' AND created_at > NOW() - INTERVAL 1 HOUR", array($tid))['n'] >= 5) bad(429, 'Terlalu banyak tagihan. Tunggu sebentar.');
    grup_ready();
    q('INSERT INTO payments (tenant_id, user_id, plan_id, plan_name, months, amount, note, method, discount, ref_code, seats) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      array($tid, $u['id'], $plan['id'], $plan['name'], (int)$plan['months'], $amount, $disc ? 'Potongan referal Rp' . number_format($disc, 0, ',', '.') : '', $g['provider'], $disc, $rc !== '' ? strtoupper($rc) : null, plan_seats($plan)));
    $id = (int)db()->lastInsertId(); $oid = 'AM' . $tid . '-' . $id . '-' . substr(bin2hex(random_bytes(3)), 0, 5);
    q('UPDATE payments SET order_id = ? WHERE id = ?', array($oid, $id));
    $p = one('SELECT * FROM payments WHERE id = ?', array($id));
    try { list($url, $ref) = gateway_create($p, $t, $u); }
    catch (Exception $e) { pay_fail($id, 'Gagal membuat tagihan: ' . str_cut($e->getMessage(), 200)); log_error('gateway: ' . $e->getMessage()); bad(502, 'Layanan pembayaran sedang bermasalah. Coba lagi atau bayar manual. (' . str_cut($e->getMessage(), 160) . ')'); }
    q('UPDATE payments SET pay_url = ?, gateway_ref = ? WHERE id = ?', array($url, str_cut($ref, 100), $id));
    out(array('id' => $id, 'url' => $url));
  }
  // cek status (dipakai saat kembali dari halaman pembayaran — tidak bergantung pada webhook)
  if (preg_match('#^billing/cek/(\d+)$#', $route, $m) && $method === 'GET') {
    pay_ready(); $u = auth(); $tid = tenant_of($u);
    $p = one('SELECT * FROM payments WHERE id = ? AND tenant_id = ?', array((int)$m[1], $tid)); if (!$p) bad(404, 'Tagihan tidak ditemukan.');
    if ($p['status'] === 'pending' && $p['method'] !== 'manual') {
      try { $st = gateway_check($p); if ($st === 'paid') pay_approve($p['id'], 'Lunas otomatis via ' . ucfirst($p['method'])); elseif ($st === 'failed') pay_fail($p['id'], 'Pembayaran kedaluwarsa/dibatalkan'); } catch (Exception $e) { /* coba lagi nanti */ }
      $p = one('SELECT * FROM payments WHERE id = ?', array($p['id']));
    }
    out(array('status' => $p['status'], 'amount' => (int)$p['amount'], 'plan' => $p['plan_name'], 'url' => $p['status'] === 'pending' ? $p['pay_url'] : null, 'subscription' => tenant_info($tid)));
  }
  if ($route === 'billing/ref' && $method === 'POST') {
    pay_ready(); $u = auth(); admin_only($u); $tid = tenant_of($u);
    $k = lock_key('ref'); if (is_locked($k, 10)) bad(429, 'Terlalu banyak percobaan. Tunggu 10 menit.');
    if (!ref_find(prop($body, 'code', ''))) { add_fail($k); bad(400, 'Kode referal tidak ditemukan.'); }
    ref_bind($tid, prop($body, 'code', ''));
    out(array('ok' => true, 'discount' => ref_discount($tid, 100)));
  }
  // referal: kode saya + statistik
  if ($route === 'billing/referal' && $method === 'GET') {
    pay_ready(); $u = auth(); $tid = tenant_of($u); $p = platform();
    $code = ref_code_of($tid);
    $list = rows('SELECT name, created_at, ref_rewarded, ref_days FROM tenants WHERE referred_by = ? ORDER BY id DESC LIMIT 100', array($tid));
    $me = one('SELECT referred_by FROM tenants WHERE id = ?', array($tid)); $by = $me && $me['referred_by'] ? one('SELECT name FROM tenants WHERE id = ?', array($me['referred_by'])) : null;
    out(array('code' => $code, 'link' => app_base_url() . 'index.html?ref=' . $code, 'discount' => (int)$p['refDiscount'], 'bonusDays' => (int)$p['refBonusDays'], 'trialBonus' => (int)$p['refTrialBonus'],
      'joined' => count($list), 'paid' => count(array_filter($list, function ($x) { return (int)$x['ref_rewarded']; })), 'daysEarned' => array_sum(array_map(function ($x) { return (int)$x['ref_days']; }, $list)),
      'list' => array_map(function ($x) { return array('name' => $x['name'], 'at' => $x['created_at'], 'paid' => (bool)(int)$x['ref_rewarded']); }, array_slice($list, 0, 20)),
      'referredBy' => $by ? $by['name'] : null, 'myDiscount' => ref_discount($tid, 100), 'gateway' => gateway_on() ? gateway_config()['provider'] : 'off'));
  }
  /* ---------- pemilik: pengaturan gateway ---------- */
  if ($route === 'owner/gateway') {
    pay_ready(); $u = auth(); if (!$u['is_super']) bad(403, 'Khusus pemilik platform.');
    if ($method === 'GET') out(array('gateway' => gateway_public()));
    if ($method === 'PUT') {
      $cur = gateway_config();
      $prov = (string)prop($body, 'provider', $cur['provider']); if (!in_array($prov, array('off', 'midtrans', 'xendit'), true)) $prov = 'off';
      $new = array('provider' => $prov, 'mode' => prop($body, 'mode') === 'production' ? 'production' : 'sandbox');
      foreach (array('midtransServerKey', 'xenditSecretKey', 'xenditCallbackToken') as $k) { $v = trim((string)prop($body, $k, '')); $new[$k] = $v !== '' ? str_cut($v, 200) : $cur[$k]; if (prop($body, 'clear_' . $k)) $new[$k] = ''; }
      if ($prov === 'midtrans' && $new['midtransServerKey'] === '') bad(400, 'Isi Server Key Midtrans.');
      if ($prov === 'xendit' && ($new['xenditSecretKey'] === '' || $new['xenditCallbackToken'] === '')) bad(400, 'Isi Secret Key dan Callback Token Xendit.');
      q('REPLACE INTO platform (k, v) VALUES (?,?)', array('gateway', jenc($new)));
      out(array('ok' => true, 'gateway' => gateway_public()));
    }
  }
}
