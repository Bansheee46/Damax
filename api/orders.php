<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

$body = file_get_contents('php://input');
$order = json_decode($body, true);

if (!$order) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid JSON']);
    exit;
}

$ordersFile = __DIR__ . '/../orders.json';
$siteDataFile = __DIR__ . '/../site-data.json';

// --- Генерируем номер заказа если нет ---
if (empty($order['order_number'])) {
    $order['order_number'] = 'ORD-' . date('ymd') . '-' . rand(10000, 99999);
}
$order['created_at'] = date('c');
$order['status'] = $order['status'] ?? 'Новый';

// --- Сохраняем заказ ---
$orders = [];
if (file_exists($ordersFile)) {
    $existing = file_get_contents($ordersFile);
    $orders = json_decode($existing, true) ?: [];
}
array_unshift($orders, $order); // новые сверху
file_put_contents($ordersFile, json_encode($orders, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));

// --- Обновляем остатки в site-data.json ---
$stockUpdates = [];
if (file_exists($siteDataFile) && !empty($order['items'])) {
    $siteData = json_decode(file_get_contents($siteDataFile), true);
    if ($siteData && !empty($siteData['products'])) {
        foreach ($siteData['products'] as &$product) {
            foreach ($order['items'] as $item) {
                $itemId = (string)($item['product_id'] ?? $item['id'] ?? '');
                $productId = (string)($product['id'] ?? '');
                if ($itemId && $productId && $itemId === $productId) {
                    if (isset($product['stock']) && $product['stock'] !== null) {
                        $qty = (int)($item['quantity'] ?? 1);
                        $oldStock = (int)$product['stock'];
                        $newStock = max(0, $oldStock - $qty);
                        $product['stock'] = $newStock;
                        $stockUpdates[] = ['id' => $productId, 'old' => $oldStock, 'new' => $newStock];
                    }
                }
            }
        }
        unset($product);
        file_put_contents($siteDataFile, json_encode($siteData, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    }
}

echo json_encode([
    'success' => true,
    'order_number' => $order['order_number'],
    'stock_updates' => $stockUpdates
], JSON_UNESCAPED_UNICODE);
