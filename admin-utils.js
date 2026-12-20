/**
 * Утилиты для управления фото и диагностики
 * Добавь этот скрипт в admin-site.html перед закрывающим </body>
 * 
 * Использование:
 * 1. Открыть админку
 * 2. Нажать F12 → Console
 * 3. Ввести: cleanupLargePhotos()
 * 4. Или: checkStorageHealth()
 */

// Глобальные функции для диагностики
window.checkStorageHealth = function() {
    const logs = [];
    
    // Подсчитываем размер
    let totalSize = 0;
    let productsSize = 0;
    let imageCount = 0;
    let totalImageSize = 0;
    
    for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
            const size = localStorage[key].length * 2;
            totalSize += size;
            
            if (key === 'products') {
                productsSize = size;
                try {
                    const products = JSON.parse(localStorage[key]);
                    products.forEach((p, idx) => {
                        if (p.image && p.image.startsWith('data:image')) {
                            imageCount++;
                            totalImageSize += p.image.length * 2;
                            logs.push(`Товар #${p.id} "${p.name?.substring(0, 30)}": ${(p.image.length * 2 / 1024).toFixed(1)}KB`);
                        }
                        if (p.image_url && p.image_url.startsWith('data:image')) {
                            imageCount++;
                            totalImageSize += p.image_url.length * 2;
                            logs.push(`Товар #${p.id} "${p.name?.substring(0, 30)}": ${(p.image_url.length * 2 / 1024).toFixed(1)}KB (image_url)`);
                        }
                    });
                } catch (e) {}
            }
        }
    }
    
    const limit = 5 * 1024 * 1024;
    const remaining = limit - totalSize;
    
    console.log('═══════════════════════════════════════════');
    console.log('📊 ДИАГНОСТИКА ХРАНИЛИЩА');
    console.log('═══════════════════════════════════════════');
    console.log(`Всего занято: ${(totalSize / 1024).toFixed(1)} KB (${((totalSize / limit) * 100).toFixed(1)}%)`);
    console.log(`Осталось: ${(remaining / 1024).toFixed(1)} KB`);
    console.log(`Товары занимают: ${(productsSize / 1024).toFixed(1)} KB`);
    console.log(`Встроенных фото: ${imageCount} шт`);
    console.log(`Фото занимают: ${(totalImageSize / 1024).toFixed(1)} KB`);
    console.log('═══════════════════════════════════════════');
    
    if (logs.length > 0) {
        console.log('\n📷 Фото в товарах:');
        logs.forEach(log => console.log('  ' + log));
    }
    
    if (remaining < 500 * 1024) {
        console.log('\n⚠️  ХРАНИЛИЩЕ ПОЧТИ ПОЛНОЕ! Нужна очистка');
        console.log('💡 Введи: cleanupLargePhotos() для очистки больших фото');
    }
    
    return {
        totalSize,
        remaining,
        imageCount,
        totalImageSize,
        isCritical: remaining < 500 * 1024
    };
};

// Очистка больших фото (замена на placeholder)
window.cleanupLargePhotos = function(maxSizeKB = 500) {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    let cleaned = 0;
    let savedSpace = 0;
    
    const updatedProducts = products.map(p => {
        const imageSize = (p.image?.length || 0) * 2;
        const imageUrlSize = (p.image_url?.length || 0) * 2;
        
        if (imageSize > maxSizeKB * 1024 || imageUrlSize > maxSizeKB * 1024) {
            const oldSize = Math.max(imageSize, imageUrlSize);
            savedSpace += oldSize;
            cleaned++;
            
            console.log(`🧹 Очищено товар #${p.id} "${p.name}" (${(oldSize / 1024).toFixed(1)}KB)`);
            
            return {
                ...p,
                image: 'images/image.png',
                image_url: 'images/image.png'
            };
        }
        return p;
    });
    
    localStorage.setItem('products', JSON.stringify(updatedProducts));
    
    console.log('═══════════════════════════════════════════');
    console.log(`✅ Очищено ${cleaned} товаров`);
    console.log(`💾 Освобождено: ${(savedSpace / 1024).toFixed(1)} KB`);
    console.log('═══════════════════════════════════════════');
    console.log('🔄 Перезагрузи страницу для применения');
    
    return { cleaned, savedSpace };
};

// Конвертация всех base64 фото в URL (через Cloudinary если настроен)
window.convertPhotosToUrls = async function() {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const needsConversion = products.filter(p => 
        (p.image && p.image.startsWith('data:image')) ||
        (p.image_url && p.image_url.startsWith('data:image'))
    );
    
    if (needsConversion.length === 0) {
        console.log('✅ Нет фото для конвертации (все уже URL)');
        return;
    }
    
    console.log(`📷 Найдено ${needsConversion.length} товаров с встроенными фото`);
    console.log('💡 Загрузи их на Cloudinary и замени URL вручную,');
    console.log('   или используй cleanupLargePhotos() чтобы заменить на placeholder');
    
    return needsConversion.map(p => ({
        id: p.id,
        name: p.name,
        hasImage: !!p.image?.startsWith('data:image'),
        hasImageUrl: !!p.image_url?.startsWith('data:image')
    }));
};

// Поиск дубликатов фото
window.findDuplicatePhotos = function() {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const hashes = {};
    const duplicates = [];
    
    products.forEach(p => {
        const img = p.image || p.image_url;
        if (img && img.startsWith('data:image')) {
            // Простой хеш первых 100 символов
            const hash = img.substring(0, 100);
            if (hashes[hash]) {
                duplicates.push({
                    first: { id: hashes[hash].id, name: hashes[hash].name },
                    second: { id: p.id, name: p.name }
                });
            } else {
                hashes[hash] = p;
            }
        }
    });
    
    if (duplicates.length > 0) {
        console.log('⚠️ Найдены возможные дубликаты фото:');
        duplicates.forEach(d => {
            console.log(`  Товар #${d.first.id} и #${d.second.id}`);
        });
    } else {
        console.log('✅ Дубликатов не найдено');
    }
    
    return duplicates;
};

// Экстренное освобождение места (удалить все фото, оставить только URL)
window.emergencyCleanup = function() {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    let count = 0;
    
    const updated = products.map(p => {
        if (p.image?.startsWith('data:image') || p.image_url?.startsWith('data:image')) {
            count++;
            return {
                ...p,
                image: 'images/image.png',
                image_url: 'images/image.png'
            };
        }
        return p;
    });
    
    localStorage.setItem('products', JSON.stringify(updated));
    
    console.log(`🆘 Экстренная очистка: удалено ${count} фото`);
    console.log('🔄 Перезагрузи страницу');
    
    return count;
};

// Показать топ-10 самых больших фото
window.showLargestPhotos = function() {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    
    const withSizes = products.map(p => {
        const imgSize = (p.image?.length || 0) * 2;
        const imgUrlSize = (p.image_url?.length || 0) * 2;
        const totalSize = imgSize + imgUrlSize;
        
        return {
            id: p.id,
            name: p.name,
            size: totalSize,
            sizeKB: (totalSize / 1024).toFixed(1)
        };
    }).filter(p => p.size > 0).sort((a, b) => b.size - a.size);
    
    console.log('📸 Топ-10 самых больших фото:');
    withSizes.slice(0, 10).forEach((p, i) => {
        console.log(`  ${i+1}. Товар #${p.id} "${p.name?.substring(0, 40)}": ${p.sizeKB} KB`);
    });
    
    return withSizes;
};

// Проверка работоспособности PHP загрузки
window.checkServerUpload = async function() {
    try {
        const response = await fetch('api/list-photos.php');
        if (response.ok) {
            const data = await response.json();
            return {
                status: 'ok',
                photos: data.count || 0,
                message: `PHP работает! Загружено фото: ${data.count || 0}`
            };
        }
        return { status: 'error', message: 'PHP не отвечает' };
    } catch (e) {
        return { status: 'error', message: 'Ошибка: ' + e.message };
    }
};

// Модальное окно диагностики (вызывается из кнопки)
window.showDiagnosticsModal = async function() {
    const storage = checkStorageHealth();
    const serverStatus = await checkServerUpload();
    
    // Получаем логи
    let logs = [];
    try {
        const savedLogs = localStorage.getItem('admin_logs');
        if (savedLogs) {
            logs = JSON.parse(savedLogs).slice(-20);
        }
    } catch (e) {}
    
    const modal = document.createElement('div');
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 10000; display: flex; align-items: center; justify-content: center; font-family: system-ui, -apple-system, sans-serif;';
    modal.innerHTML = `
        <div style="background: white; border-radius: 12px; max-width: 800px; width: 90%; max-height: 90vh; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.3);">
            <div style="padding: 20px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; background: linear-gradient(135deg, #f8f9fa, #e9ecef);">
                <h3 style="margin: 0;"><i class="fas fa-stethoscope"></i> Диагностика системы</h3>
                <button onclick="this.closest('.diagnostics-modal').remove()" style="background: none; border: none; font-size: 24px; cursor: pointer;">&times;</button>
            </div>
            <div style="padding: 20px; max-height: 70vh; overflow-y: auto;">
                
                <!-- Статус сервера -->
                <div style="margin-bottom: 20px; padding: 15px; background: ${serverStatus.status === 'ok' ? '#f0fdf4' : '#fef2f2'}; border-left: 4px solid ${serverStatus.status === 'ok' ? '#22c55e' : '#ef4444'}; border-radius: 6px;">
                    <h4 style="margin: 0 0 8px 0;"><i class="fas fa-server"></i> Сервер загрузки</h4>
                    <p style="margin: 0; color: ${serverStatus.status === 'ok' ? '#16a34a' : '#dc2626'};">
                        ${serverStatus.status === 'ok' ? '✅' : '❌'} ${serverStatus.message}
                    </p>
                    ${serverStatus.status !== 'ok' ? '<p style="margin: 8px 0 0 0; font-size: 13px; color: #666;">Проверьте что файлы upload-photo.php и list-photos.php загружены на сервер</p>' : ''}
                </div>
                
                <!-- Хранилище -->
                <div style="margin-bottom: 20px; padding: 15px; background: ${storage.isCritical ? '#fef2f2' : '#f0f9ff'}; border-left: 4px solid ${storage.isCritical ? '#ef4444' : '#0ea5e9'}; border-radius: 6px;">
                    <h4 style="margin: 0 0 10px 0;"><i class="fas fa-hdd"></i> LocalStorage (base64 фото)</h4>
                    <p style="margin: 5px 0;">Использовано: <strong>${(storage.used / 1024).toFixed(1)} KB</strong> (${storage.percentUsed}%)</p>
                    <p style="margin: 5px 0;">Встроенных фото: <strong>${storage.imageCount}</strong></p>
                    <div style="background: #e5e7eb; height: 20px; border-radius: 10px; overflow: hidden; margin-top: 10px;">
                        <div style="background: ${storage.percentUsed > 80 ? '#ef4444' : storage.percentUsed > 60 ? '#f59e0b' : '#10b981'}; height: 100%; width: ${Math.min(storage.percentUsed, 100)}%; transition: width 0.3s;"></div>
                    </div>
                    ${storage.isCritical ? '<p style="color: #dc2626; margin-top: 10px;"><i class="fas fa-exclamation-triangle"></i> <strong>Хранилище переполнено!</strong><br>Используйте режим "На сервер" для новых фото</p>' : ''}
                </div>
                
                <!-- Логи -->
                <div style="margin-bottom: 20px;">
                    <h4 style="margin: 0 0 10px 0;"><i class="fas fa-list"></i> Последние события</h4>
                    <div style="background: #f9fafb; border-radius: 6px; padding: 10px; font-family: monospace; font-size: 12px; max-height: 200px; overflow-y: auto;">
                        ${logs.length === 0 ? '<p style="color: #666; margin: 0;">Логов пока нет...</p>' : 
                          logs.reverse().map(log => {
                            const color = log.level === 'error' ? '#ef4444' : log.level === 'success' ? '#22c55e' : '#6b7280';
                            const bg = log.level === 'error' ? '#fef2f2' : log.level === 'success' ? '#f0fdf4' : 'white';
                            return `<div style="margin-bottom: 6px; padding: 6px; background: ${bg}; border-left: 3px solid ${color}; border-radius: 4px; font-size: 11px;">
                                <span style="color: #9ca3af;">${new Date(log.timestamp).toLocaleTimeString()}</span>
                                <span style="font-weight: bold; color: ${color};">[${log.level.toUpperCase()}]</span>
                                ${log.message}
                            </div>`;
                          }).join('')}
                    </div>
                </div>
                
                <!-- Рекомендации -->
                <div style="padding: 15px; background: #fffbeb; border-left: 4px solid #f59e0b; border-radius: 6px;">
                    <h4 style="margin: 0 0 8px 0;"><i class="fas fa-lightbulb"></i> Рекомендации</h4>
                    <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #666;">
                        <li>Используйте режим <strong>"На сервер"</strong> для загрузки фото — они не занимают место в хранилище</li>
                        <li>Режим <strong>"Встроить"</strong> хранит фото внутри данных (base64) — быстро заполняет память</li>
                        <li>Режим <strong>"URL ссылка"</strong> — лучший вариант для фото с Imgur, Cloudinary и т.д.</li>
                    </ul>
                </div>
            </div>
            <div style="padding: 20px; border-top: 1px solid #eee; display: flex; gap: 10px; justify-content: flex-end; background: #f9fafb;">
                <button onclick="exportAllDiagnostics()" style="padding: 10px 20px; background: #3b82f6; color: white; border: none; border-radius: 6px; cursor: pointer;">
                    <i class="fas fa-download"></i> Экспорт всего
                </button>
                <button onclick="this.closest('.diagnostics-modal').remove()" style="padding: 10px 20px; background: #6b7280; color: white; border: none; border-radius: 6px; cursor: pointer;">
                    Закрыть
                </button>
            </div>
        </div>
    `;
    
    modal.className = 'diagnostics-modal';
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    document.body.appendChild(modal);
};

// Экспорт всех диагностических данных
window.exportAllDiagnostics = function() {
    const storage = checkStorageHealth();
    let logs = [];
    try {
        const savedLogs = localStorage.getItem('admin_logs');
        if (savedLogs) logs = JSON.parse(savedLogs);
    } catch (e) {}
    
    const exportData = {
        exportDate: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href,
        storage: storage,
        logs: logs,
        products: JSON.parse(localStorage.getItem('products') || '[]').length
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diagnostics-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    alert('Диагностика экспортирована! Отправьте файл разработчику.');
};

console.log('🛠️ Утилиты загружены! Доступны команды:');
console.log('  checkStorageHealth()  - проверить хранилище');
console.log('  checkServerUpload()     - проверить PHP загрузку');
console.log('  showLargestPhotos()     - показать большие фото');
console.log('  cleanupLargePhotos()    - очистить фото >500KB');
console.log('  emergencyCleanup()      - удалить ВСЕ встроенные фото');
console.log('  showDiagnosticsModal()  - открыть окно диагностики');
