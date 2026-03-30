<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$data = file_get_contents('php://input');

if (!$data) {
    http_response_code(400);
    echo json_encode(['error' => 'No data received']);
    exit;
}

if (!json_decode($data)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid JSON']);
    exit;
}

$file = __DIR__ . '/site-data.json';

// Пишем файл и возвращаем отладочную информацию
$bytes = @file_put_contents($file, $data);
clearstatcache(true, $file);
$exists = file_exists($file);
$size = $exists ? @filesize($file) : 0;

if ($bytes === false || !$exists) {
  http_response_code(500);
  echo json_encode([
    'success' => false,
    'error' => 'Could not write file. Check folder permissions.',
    'file_path' => $file,
    'bytes_written' => $bytes,
    'exists_after_write' => $exists,
    'size_after_write' => $size,
  ], JSON_UNESCAPED_UNICODE);
  exit;
}

echo json_encode([
  'success' => true,
  'file_path' => $file,
  'bytes_written' => $bytes,
  'exists_after_write' => $exists,
  'size_after_write' => $size,
], JSON_UNESCAPED_UNICODE);
