<?php
/**
 * Загрузка фото на сервер
 * POST multipart/form-data с файлом
 * Возвращает JSON с URL загруженного файла
 */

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
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// Настройки
// Фото сохраняем в ../photos/ (в корне сайта, не в api/)
$uploadDir = dirname(__DIR__) . '/photos/';
$maxFileSize = 10 * 1024 * 1024; // 10MB
$allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/jpg'];
$allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

// Создаем директорию если нет
if (!is_dir($uploadDir)) {
    if (!mkdir($uploadDir, 0755, true)) {
        http_response_code(500);
        echo json_encode([
            'success' => false, 
            'error' => 'Не удалось создать директорию для загрузки',
            'dir' => $uploadDir
        ]);
        exit;
    }
}

// Проверяем что файл загружен
if (!isset($_FILES['photo'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Файл не загружен (нет поля photo)']);
    exit;
}

$file = $_FILES['photo'];

// Проверяем ошибки загрузки
if ($file['error'] !== UPLOAD_ERR_OK) {
    $errorMessages = [
        UPLOAD_ERR_INI_SIZE => 'Файл слишком большой (превышен upload_max_filesize)',
        UPLOAD_ERR_FORM_SIZE => 'Файл слишком большой (превышен MAX_FILE_SIZE)',
        UPLOAD_ERR_PARTIAL => 'Файл загружен частично',
        UPLOAD_ERR_NO_FILE => 'Файл не загружен',
        UPLOAD_ERR_NO_TMP_DIR => 'Отсутствует временная папка',
        UPLOAD_ERR_CANT_WRITE => 'Не удалось записать файл на диск',
        UPLOAD_ERR_EXTENSION => 'Загрузка остановлена расширением PHP'
    ];
    
    http_response_code(400);
    echo json_encode([
        'success' => false, 
        'error' => $errorMessages[$file['error']] ?? 'Неизвестная ошибка загрузки: ' . $file['error']
    ]);
    exit;
}

// Проверяем размер
if ($file['size'] > $maxFileSize) {
    http_response_code(400);
    echo json_encode([
        'success' => false, 
        'error' => 'Файл слишком большой. Максимум: ' . ($maxFileSize / 1024 / 1024) . 'MB',
        'fileSize' => $file['size'],
        'maxSize' => $maxFileSize
    ]);
    exit;
}

// Определяем расширение
$originalName = $file['name'];
$extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

// Проверяем расширение
if (!in_array($extension, $allowedExtensions)) {
    http_response_code(400);
    echo json_encode([
        'success' => false, 
        'error' => 'Недопустимое расширение файла. Разрешены: ' . implode(', ', $allowedExtensions),
        'received' => $extension
    ]);
    exit;
}

// Проверяем MIME-тип (более надежно)
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

// Проверяем что это реально изображение
if (!in_array($mimeType, $allowedTypes)) {
    // Дополнительная проверка через getimagesize
    $imageInfo = getimagesize($file['tmp_name']);
    if (!$imageInfo) {
        http_response_code(400);
        echo json_encode([
            'success' => false, 
            'error' => 'Файл не является изображением',
            'mimeType' => $mimeType
        ]);
        exit;
    }
}

// Генерируем уникальное имя файла
$timestamp = time();
$random = bin2hex(random_bytes(8));
$newFilename = "{$timestamp}_{$random}.{$extension}";
$targetPath = $uploadDir . $newFilename;

// Перемещаем файл
if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    http_response_code(500);
    echo json_encode([
        'success' => false, 
        'error' => 'Не удалось сохранить файл',
        'targetPath' => $targetPath,
        'isWritable' => is_writable($uploadDir)
    ]);
    exit;
}

// Получаем URL файла (фото в корне /photos/, не в /api/photos/)
$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'];
$basePath = dirname(dirname($_SERVER['SCRIPT_NAME'])); // /api/ → /
if ($basePath === '\\' || $basePath === '/') $basePath = '';
$fileUrl = $protocol . '://' . $host . $basePath . '/photos/' . $newFilename;

// Опционально: создаем thumbnail (если есть GD)
$thumbnailUrl = null;
if (function_exists('imagecreatetruecolor') && $extension !== 'gif') {
    $thumbFilename = "thumb_{$newFilename}";
    $thumbPath = $uploadDir . $thumbFilename;
    
    if (createThumbnail($targetPath, $thumbPath, 300)) {
        $thumbnailUrl = $protocol . '://' . $host . $basePath . '/photos/' . $thumbFilename;
    }
}

// Успех!
echo json_encode([
    'success' => true,
    'url' => $fileUrl,
    'thumbnailUrl' => $thumbnailUrl,
    'filename' => $newFilename,
    'originalName' => $originalName,
    'size' => filesize($targetPath),
    'width' => $imageInfo[0] ?? null,
    'height' => $imageInfo[1] ?? null
]);

/**
 * Создает thumbnail изображения
 */
function createThumbnail($sourcePath, $targetPath, $maxWidth = 300) {
    // Получаем информацию об изображении
    $info = getimagesize($sourcePath);
    if (!$info) return false;
    
    $width = $info[0];
    $height = $info[1];
    $mime = $info['mime'];
    
    // Вычисляем новые размеры
    if ($width > $maxWidth) {
        $newWidth = $maxWidth;
        $newHeight = ($height / $width) * $maxWidth;
    } else {
        $newWidth = $width;
        $newHeight = $height;
    }
    
    // Создаем новое изображение
    $thumb = imagecreatetruecolor($newWidth, $newHeight);
    
    // Загружаем исходное
    switch ($mime) {
        case 'image/jpeg':
        case 'image/jpg':
            $source = imagecreatefromjpeg($sourcePath);
            break;
        case 'image/png':
            $source = imagecreatefrompng($sourcePath);
            // Сохраняем прозрачность
            imagealphablending($thumb, false);
            imagesavealpha($thumb, true);
            break;
        case 'image/webp':
            $source = imagecreatefromwebp($sourcePath);
            break;
        default:
            return false;
    }
    
    if (!$source) return false;
    
    // Копируем с изменением размера
    imagecopyresampled($thumb, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
    
    // Сохраняем
    $result = false;
    switch ($mime) {
        case 'image/jpeg':
        case 'image/jpg':
            $result = imagejpeg($thumb, $targetPath, 85);
            break;
        case 'image/png':
            $result = imagepng($thumb, $targetPath, 6);
            break;
        case 'image/webp':
            $result = imagewebp($thumb, $targetPath, 85);
            break;
    }
    
    // Освобождаем память
    imagedestroy($thumb);
    imagedestroy($source);
    
    return $result;
}
