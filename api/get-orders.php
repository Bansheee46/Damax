<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Admin-Key');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}


define('ADMIN_SECRET', 'chern2-admin-2026');

$key = $_SERVER['HTTP_X_ADMIN_KEY'] ?? $_GET['key'] ?? '';
if ($key !== ADMIN_SECRET) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Unauthorized']);
    exit;
}

/**
 * Compatibility helpers:
 * - PHP 7.4 does not have str_contains()
 * - Some hosts disable mbstring => mb_strtolower() missing
 */
if (!function_exists('chern2_str_contains')) {
    function chern2_str_contains($haystack, $needle) {
        if ($needle === '') return true;
        return strpos((string)$haystack, (string)$needle) !== false;
    }
}
if (!function_exists('chern2_lower')) {
    function chern2_lower($s) {
        $s = (string)$s;
        if (function_exists('mb_strtolower')) {
            return mb_strtolower($s, 'UTF-8');
        }
        return strtolower($s);
    }
}

$ordersFile = __DIR__ . '/../orders.json';

if (!file_exists($ordersFile)) {
    echo json_encode(['success' => true, 'orders' => [], 'total' => 0]);
    exit;
}

$orders = json_decode(file_get_contents($ordersFile), true) ?: [];

// Фильтрация по статусу
$status = $_GET['status'] ?? '';
if ($status) {
    $orders = array_filter($orders, fn($o) => ($o['status'] ?? '') === $status);
    $orders = array_values($orders);
}

// Поиск по номеру заказа или имени клиента
$search = $_GET['search'] ?? '';
if ($search) {
    $searchLower = chern2_lower($search);
    $orders = array_filter($orders, function($o) use ($searchLower) {
        $num = chern2_lower($o['order_number'] ?? '');
        $name = chern2_lower($o['customer_name'] ?? ($o['user']['name'] ?? ''));
        $phone = $o['customer_phone'] ?? $o['user']['phone'] ?? '';
        return chern2_str_contains($num, $searchLower)
            || chern2_str_contains($name, $searchLower)
            || chern2_str_contains($phone, $searchLower);
    });
    $orders = array_values($orders);
}

echo json_encode([
    'success' => true,
    'orders' => $orders,
    'total' => count($orders)
], JSON_UNESCAPED_UNICODE);
