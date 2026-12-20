<?php
/**
 * Получение списка загруженных фото
 * GET запрос
 * Возвращает JSON со списком файлов
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

// Фото хранятся в ../photos/ (в корне сайта)
$photosDir = dirname(__DIR__) . '/photos/';

if (!is_dir($photosDir)) {
    echo json_encode([
        'success' => true,
        'photos' => [],
        'count' => 0,
        'totalSize' => 0
    ]);
    exit;
}

$files = glob($photosDir . '*.{jpg,jpeg,png,gif,webp}', GLOB_BRACE);
$photos = [];
$totalSize = 0;

$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'];
$basePath = dirname(dirname($_SERVER['SCRIPT_NAME'])); // /api/ → /
if ($basePath === '\\' || $basePath === '/') $basePath = '';

foreach ($files as $file) {
    $filename = basename($file);
    $size = filesize($file);
    $totalSize += $size;
    
    // Пропускаем thumbnails в основном списке
    if (strpos($filename, 'thumb_') === 0) continue;
    
    $info = getimagesize($file);
    
    $photos[] = [
        'filename' => $filename,
        'url' => $protocol . '://' . $host . $basePath . '/photos/' . $filename,
        'thumbnailUrl' => $protocol . '://' . $host . $basePath . '/photos/thumb_' . $filename,
        'size' => $size,
        'width' => $info[0] ?? null,
        'height' => $info[1] ?? null,
        'modified' => filemtime($file)
    ];
}

// Сортируем по дате (новые первые)
usort($photos, function($a, $b) {
    return $b['modified'] - $a['modified'];
});

echo json_encode([
    'success' => true,
    'photos' => $photos,
    'count' => count($photos),
    'totalSize' => $totalSize,
    'dir' => $photosDir
]);
