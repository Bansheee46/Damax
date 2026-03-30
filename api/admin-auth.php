<?php
/**
 * Server-side admin authentication endpoint.
 * Credentials are read from a config file OUTSIDE the web root.
 *
 * Expected location of credentials file: one directory above web root.
 * Example path: /var/www/admin-credentials.php (NOT inside public_html)
 *
 * If the credentials file is not found, a fallback ENV-var approach is used.
 * Set environment variables ADMIN_PASS_L1 and ADMIN_PASS_L2 on the server.
 *
 * POST /api/admin-auth.php
 * Body: { "password": "..." }
 * Response: { "success": true, "level": 1|2 }
 *        or { "success": false, "error": "..." }
 */

header('Content-Type: application/json');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// Rate limiting via session (3 attempts → 30 s lockout)
session_start();
$now = time();
if (!isset($_SESSION['auth_attempts'])) {
    $_SESSION['auth_attempts'] = 0;
    $_SESSION['auth_locked_until'] = 0;
}
if ($now < $_SESSION['auth_locked_until']) {
    $wait = $_SESSION['auth_locked_until'] - $now;
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => "Too many attempts. Wait {$wait}s.", 'retry_after' => $wait]);
    exit;
}

// Parse request body
$body = json_decode(file_get_contents('php://input'), true);
$password = isset($body['password']) ? (string)$body['password'] : '';

if ($password === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Password required']);
    exit;
}

// Load credentials — try external config file first, then env vars
$passL1 = null;
$passL2 = null;

$credFile = dirname(__DIR__, 1) . DIRECTORY_SEPARATOR . 'admin-credentials.php';
if (file_exists($credFile)) {
    // The credentials file should define $ADMIN_PASS_L1 and $ADMIN_PASS_L2
    include $credFile;
    $passL1 = isset($ADMIN_PASS_L1) ? $ADMIN_PASS_L1 : null;
    $passL2 = isset($ADMIN_PASS_L2) ? $ADMIN_PASS_L2 : null;
}

// Fall back to environment variables
if (!$passL1) $passL1 = getenv('ADMIN_PASS_L1') ?: null;
if (!$passL2) $passL2 = getenv('ADMIN_PASS_L2') ?: null;

if (!$passL1 || !$passL2) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Server credentials not configured']);
    exit;
}

// Constant-time comparison to prevent timing attacks
if (hash_equals($passL2, $password)) {
    $_SESSION['auth_attempts'] = 0;
    $_SESSION['admin_level'] = 2;
    echo json_encode(['success' => true, 'level' => 2]);
    exit;
}
if (hash_equals($passL1, $password)) {
    $_SESSION['auth_attempts'] = 0;
    $_SESSION['admin_level'] = 1;
    echo json_encode(['success' => true, 'level' => 1]);
    exit;
}

// Wrong password
$_SESSION['auth_attempts']++;
if ($_SESSION['auth_attempts'] >= 3) {
    $_SESSION['auth_locked_until'] = $now + 30;
    $_SESSION['auth_attempts'] = 0;
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => 'Too many attempts. Locked for 30s.', 'retry_after' => 30]);
} else {
    $remaining = 3 - $_SESSION['auth_attempts'];
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Invalid password', 'attempts_left' => $remaining]);
}
