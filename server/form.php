<?php
// Buksh Landscapes quote form -> email. Lives next to index.html on HostGator (see README, "Quote form").
// Fixed recipient, no database: nothing the visitor types is stored on the server.
declare(strict_types=1);
ini_set('display_errors', '0');

const TO = 'info@bukshlandscapes.com';
const ORIGINS = ['https://samisayyed1.github.io', 'https://bukshlandscapes.com', 'https://www.bukshlandscapes.com'];
const MAX_PHOTOS = 5;
const MAX_BYTES = 15 * 1024 * 1024;   // all photos together; Gmail refuses messages over 25 MB
const PER_HOUR = 8;                   // requests per visitor

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
header('Vary: Origin');

function finish(int $code, bool $ok, string $why = ''): void {
  http_response_code($code);
  echo json_encode($why === '' ? ['ok' => $ok] : ['ok' => $ok, 'error' => $why]);
  exit;
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (!in_array($origin, ORIGINS, true)) finish(403, false, 'origin');
header("Access-Control-Allow-Origin: $origin");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { header('Access-Control-Allow-Methods: POST'); header('Access-Control-Allow-Headers: Accept'); http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') finish(405, false, 'method');

$field = function (string $k, int $max): string {
  $v = $_POST[$k] ?? '';
  if (!is_string($v) || !mb_check_encoding($v, 'UTF-8')) return '';
  return mb_substr(trim(str_replace("\0", '', $v)), 0, $max);
};
$line = fn(string $k, int $max = 200): string => trim((string) preg_replace('/[\x00-\x1F\x7F]+/', ' ', $field($k, $max)));

if ($line('website') !== '') finish(200, true);   // honeypot: say yes, send nothing

// Everything except photos is required, same as on the page.
$name = $line('name', 100); $phone = $line('phone', 40); $email = $line('email', 200); $services = $line('services', 600);
$address = $line('address'); $property = $line('property'); $timeline = $line('timeline'); $budget = $line('budget'); $notes = $field('notes', 3000);
if (strlen((string) preg_replace('/\D/', '', $phone)) < 10) finish(422, false, 'phone');
foreach ([$name, $address, $notes] as $v) if (mb_strlen($v) < 2) finish(422, false, 'fields');
foreach ([$services, $property, $timeline, $budget] as $v) if ($v === '') finish(422, false, 'fields');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) finish(422, false, 'email');

// Light rate limit. Only a hash of the address is kept, in the temp folder.
$slot = sys_get_temp_dir() . '/buksh_form_' . hash('sha256', __FILE__ . ($_SERVER['REMOTE_ADDR'] ?? ''));
$fh = @fopen($slot, 'c+');
if ($fh && flock($fh, LOCK_EX)) {
  $hits = array_filter(explode(',', (string) stream_get_contents($fh)), fn($t) => (int) $t > time() - 3600);
  $over = count($hits) >= PER_HOUR;
  if (!$over) { $hits[] = time(); ftruncate($fh, 0); rewind($fh); fwrite($fh, implode(',', $hits)); }
  fclose($fh);
  if ($over) finish(429, false, 'busy');
}

$photos = []; $bytes = 0; $skipped = 0;
$types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif', 'image/heic' => 'heic', 'image/heif' => 'heif'];
foreach ($_FILES as $f) {
  if (is_array($f['error']) || $f['error'] === UPLOAD_ERR_NO_FILE) continue;
  $type = $f['error'] === UPLOAD_ERR_OK && is_uploaded_file($f['tmp_name']) ? (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) : '';
  if (!isset($types[$type]) || count($photos) >= MAX_PHOTOS || $bytes + $f['size'] > MAX_BYTES) { $skipped++; continue; }
  $bytes += $f['size'];
  $photos[] = [$type, 'yard-photo-' . (count($photos) + 1) . '.' . $types[$type], file_get_contents($f['tmp_name'])];
}

$text = "New quote request from the website\n\n"
  . "Name: $name\nPhone: $phone\nEmail: $email\nAddress / neighbourhood: $address\n\n"
  . "Services: $services\nProperty: $property\nTimeline: $timeline\nBudget: $budget\n\n"
  . "Project description:\n$notes\n\n"
  . 'Yard photos attached: ' . count($photos) . ($skipped ? " ($skipped could not be attached, ask for them)" : '') . "\n\n"
  . "Reply to this email to answer $name directly.\n";

$b = 'bk' . bin2hex(random_bytes(16));
$body = "--$b\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text));
foreach ($photos as [$type, $file, $data])
  $body .= "--$b\r\nContent-Type: $type; name=\"$file\"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename=\"$file\"\r\n\r\n" . chunk_split(base64_encode($data));
$body .= "--$b--\r\n";

// Sent as the hosting account's own address, which is the one its SPF record covers. Replies go to the customer.
$user = posix_getpwuid(posix_geteuid())['name'];
$headers = ["Reply-To: $email", "From: Buksh Landscapes website <$user@" . gethostname() . '>', 'MIME-Version: 1.0', "Content-Type: multipart/mixed; boundary=\"$b\""];
$subject = '=?UTF-8?B?' . base64_encode(mb_substr("Quote request: $name", 0, 40)) . '?=';

$sent = mail(TO, $subject, $body, implode("\r\n", $headers));
if (!$sent) error_log('Buksh form: mail() refused a message');
finish($sent ? 200 : 502, $sent, $sent ? '' : 'mail');
