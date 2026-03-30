<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Admin-Key');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

define('ADMIN_SECRET', 'chern2-admin-2026');

$key = $_SERVER['HTTP_X_ADMIN_KEY'] ?? '';
if ($key !== ADMIN_SECRET) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Unauthorized']);
    exit;
}

$body = file_get_contents('php://input');
$update = json_decode($body, true);

if (!$update || empty($update['order_number'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'order_number required']);
    exit;
}

$ordersFile = __DIR__ . '/../orders.json';

if (!file_exists($ordersFile)) {
    http_response_code(404);
    echo json_encode(['success' => false, 'error' => 'No orders found']);
    exit;
}

$orders = json_decode(file_get_contents($ordersFile), true) ?: [];
$found = false;

foreach ($orders as &$order) {
    if (($order['order_number'] ?? '') === $update['order_number']) {
        if (isset($update['status'])) {
            $order['status'] = $update['status'];
        }
        if (isset($update['admin_notes'])) {
            $order['admin_notes'] = $update['admin_notes'];
        }
        $order['updated_at'] = date('c');
        $found = true;
        break;
    }
}
unset($order);

if (!$found) {
    http_response_code(404);
    echo json_encode(['success' => false, 'error' => 'Order not found']);
    exit;
}

file_put_contents($ordersFile, json_encode($orders, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));

echo json_encode(['success' => true], JSON_UNESCAPED_UNICODE);
