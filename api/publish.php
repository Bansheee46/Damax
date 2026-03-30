<?php
/**
 * CMS Publish endpoint.
 * Saves catalog data (categories, subcategories, products) to site-data.json
 * so changes made in the admin panel are immediately live on the server.
 *
 * POST /api/publish.php
 * Headers: X-Admin-Level: 1|2  (set by admin-auth.js after login)
 * Body: { "categories": [...], "subcategories": [...], "products": [...] }
 *
 * The admin session level is re-validated server-side via PHP session.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// Verify admin session
session_start();
$level = (int)($_SESSION['admin_level'] ?? 0);
if ($level < 1) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Admin authentication required']);
    exit;
}

$body = file_get_contents('php://input');
$data = json_decode($body, true);

if (!$data) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid JSON payload']);
    exit;
}

$siteDataFile = __DIR__ . '/../site-data.json';

// Load existing site-data.json to preserve fields not managed by this endpoint
$existing = [];
if (file_exists($siteDataFile)) {
    $existing = json_decode(file_get_contents($siteDataFile), true) ?: [];
}

// Merge only provided keys
$allowed = ['categories', 'subcategories', 'products'];
$updated = false;
foreach ($allowed as $key) {
    if (isset($data[$key]) && is_array($data[$key])) {
        $existing[$key] = $data[$key];
        $updated = true;
    }
}

if (!$updated) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'No valid data fields to publish']);
    exit;
}

$existing['updated_at'] = date('c');
$existing['updated_by'] = $_SESSION['adminName'] ?? 'admin';

$bytes = file_put_contents(
    $siteDataFile,
    json_encode($existing, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
);

if ($bytes === false) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Failed to write site-data.json — check file permissions']);
    exit;
}

echo json_encode([
    'success'    => true,
    'message'    => 'Data published successfully',
    'updated_at' => $existing['updated_at'],
    'bytes'      => $bytes,
    'counts'     => [
        'categories'    => count($existing['categories'] ?? []),
        'subcategories' => count($existing['subcategories'] ?? []),
        'products'      => count($existing['products'] ?? []),
    ]
], JSON_UNESCAPED_UNICODE);
