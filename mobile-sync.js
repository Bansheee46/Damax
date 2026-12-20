/**
 * Mobile Sync - Синхронизация данных между мобильным сайтом и мобильным админом
 * Использует localStorage события для мгновенной синхронизации
 */

class MobileSync {
    constructor() {
        this.isAdmin = window.location.pathname.includes('admin-site.html');
        // Поддержка старых и новых URL (mobile.html и /mobile)
        this.isMobile = window.location.pathname.includes('mobile') && !window.location.pathname.includes('mobile-sync') ||
                       (window.location.pathname === '/' || window.location.pathname === '/index.html') ||
                       (!window.location.pathname.includes('admin-site.html') && 
                        !window.location.pathname.includes('desktop') &&
                        !window.location.pathname.includes('admin-'));
        
        this.init();
    }

    init() {

        // Слушаем изменения в localStorage
        this.setupStorageListener();
        
        // Если это админ-панель, настраиваем публикацию изменений
        if (this.isAdmin) {
            this.setupAdminSync();
        }
        
        // Если это мобильный сайт, настраиваем получение изменений
        if (this.isMobile) {
            this.setupMobileSync();
        }
    }

    setupStorageListener() {
        // Слушаем изменения в localStorage
        window.addEventListener('storage', (e) => {
            if (e.key && e.key.startsWith('mobile_')) {
                this.handleStorageChange(e.key, e.newValue);
            }
        });

        // Также слушаем события от других вкладок
        window.addEventListener('message', (e) => {
            if (e.data && e.data.type === 'mobile_sync') {
                this.handleSyncEvent(e.data);
            }
        });
    }

    setupAdminSync() {
        
        // Переопределяем методы сохранения для автоматической синхронизации
        this.overrideAdminMethods();
    }

    setupMobileSync() {
        
        // Слушаем изменения данных
        this.listenForDataChanges();
    }

    overrideAdminMethods() {
        // Перехватываем методы сохранения в SiteAdmin после его создания
        setTimeout(() => {
            if (window.siteAdmin) {
                // Перехватываем сохранение товаров
                const originalSaveProducts = window.siteAdmin.saveProducts;
                window.siteAdmin.saveProducts = function() {
                    originalSaveProducts.call(this);
                    window.MobileSync.publish('products', this.products);
                };

                // Перехватываем сохранение настроек
                const originalSaveSettings = window.siteAdmin.saveSettings;
                window.siteAdmin.saveSettings = function() {
                    originalSaveSettings.call(this);
                    window.MobileSync.publish('settings', this.settings);
                };

                // Перехватываем сохранение категорий
                const originalSaveCategories = window.siteAdmin.saveCategories;
                window.siteAdmin.saveCategories = function() {
                    originalSaveCategories.call(this);
                    window.MobileSync.publish('categories', this.categories);
                };

                // Перехватываем сохранение подкатегорий
                const originalSaveSubcategories = window.siteAdmin.saveSubcategories;
                window.siteAdmin.saveSubcategories = function() {
                    originalSaveSubcategories.call(this);
                    window.MobileSync.publish('subcategories', this.subcategories);
                };

            }
        }, 1000);
    }

    publish(type, data) {
        try {
            const key = `mobile_${type}`;
            const syncData = {
                data: data,
                timestamp: Date.now(),
                source: 'admin'
            };
            
            localStorage.setItem(key, JSON.stringify(syncData));
            
            window.postMessage({
                type: 'mobile_sync',
                syncType: type,
                data: syncData
            }, '*');

            // Debounce server publish so rapid consecutive saves result in one request
            clearTimeout(this._publishTimer);
            this._pendingTypes = this._pendingTypes || new Set();
            this._pendingTypes.add(type);
            this._publishTimer = setTimeout(() => this._flushToServer(), 800);

        } catch (error) {
            console.error('MobileSync: Ошибка публикации данных', error);
        }
    }

    _flushToServer() {
        const types = this._pendingTypes || new Set();
        this._pendingTypes = new Set();

        // Collect latest data for each pending type from localStorage
        const payload = {};
        const typeToLsKey = { products: 'products', categories: 'categories', subcategories: 'subcategories' };
        for (const type of types) {
            const lsKey = typeToLsKey[type];
            if (!lsKey) continue;
            try {
                const raw = localStorage.getItem(`mobile_${type}`);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    payload[type] = parsed.data ?? parsed;
                }
            } catch {}
        }

        if (!Object.keys(payload).length) return;

        fetch('/api/publish.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(r => r.json())
        .then(result => {
            if (result.success) {
                console.info('MobileSync: данные опубликованы на сервере', result.counts);
            } else {
                console.warn('MobileSync: сервер отклонил публикацию:', result.error);
            }
        })
        .catch(err => {
            // Non-fatal: data is still in localStorage
            console.warn('MobileSync: не удалось опубликовать на сервер:', err.message);
        });
    }

    handleStorageChange(key, newValue) {
        if (!newValue) return;
        
        try {
            const syncData = JSON.parse(newValue);
            const type = key.replace('mobile_', '');
            
            
            // Обрабатываем изменения в зависимости от типа
            switch (type) {
                case 'products':
                    this.handleProductsChange(syncData.data);
                    break;
                case 'settings':
                    this.handleSettingsChange(syncData.data);
                    break;
                case 'categories':
                    this.handleCategoriesChange(syncData.data);
                    break;
                case 'subcategories':
                    this.handleSubcategoriesChange(syncData.data);
                    break;
            }
        } catch (error) {
            console.error('MobileSync: Ошибка обработки изменений', error);
        }
    }

    handleSyncEvent(eventData) {
        if (eventData.syncType && eventData.data) {
            this.handleStorageChange(`mobile_${eventData.syncType}`, JSON.stringify(eventData.data));
        }
    }

    handleProductsChange(products) {
        if (this.isMobile) {
            
            // Сохраняем товары в localStorage для mobile.js
            localStorage.setItem('products', JSON.stringify(products));
            
            // Перезагружаем товары на странице
            if (typeof window.getProducts === 'function') {
                window.getProducts().then(() => {
                });
            }
            
            // Отправляем событие для обновления интерфейса
            document.dispatchEvent(new CustomEvent('mobileProductsUpdated', {
                detail: { products: products }
            }));
        }
    }

    handleSettingsChange(settings) {
        if (this.isMobile) {
            
            // Сохраняем настройки в localStorage
            localStorage.setItem('siteSettings', JSON.stringify(settings));
            
            // Обновляем SITE_CONFIG
            if (window.SITE_CONFIG) {
                Object.assign(window.SITE_CONFIG, settings);
            }
            
            // Обновляем футер
            this.updateFooter(settings);
            
            // Отправляем событие для обновления интерфейса
            document.dispatchEvent(new CustomEvent('mobileSettingsUpdated', {
                detail: { settings: settings }
            }));
        }
    }

    handleCategoriesChange(categories) {
        if (this.isMobile) {
            
            // Сохраняем категории в localStorage
            localStorage.setItem('categories', JSON.stringify(categories));
            
            // Обновляем каталог если он открыт
            if (window.catalogManager) {
                window.catalogManager.categories = categories;
                if (window.catalogManager.isCatalogOpen) {
                    window.catalogManager.renderCategories();
                }
            }
            
            // Отправляем событие для обновления интерфейса
            document.dispatchEvent(new CustomEvent('mobileCategoriesUpdated', {
                detail: { categories: categories }
            }));
        }
    }

    handleSubcategoriesChange(subcategories) {
        if (this.isMobile) {
            
            // Сохраняем подкатегории в localStorage
            localStorage.setItem('subcategories', JSON.stringify(subcategories));
            
            // Обновляем каталог если он открыт
            if (window.catalogManager) {
                // Группируем подкатегории по категориям
                window.catalogManager.subcategories = window.catalogManager.groupSubcategoriesByCategory(subcategories);
                if (window.catalogManager.isSubcategoriesOpen) {
                    window.catalogManager.renderSubcategories(window.catalogManager.selectedCategory);
                }
            }
            
            // Отправляем событие для обновления интерфейса
            document.dispatchEvent(new CustomEvent('mobileSubcategoriesUpdated', {
                detail: { subcategories: subcategories }
            }));
        }
    }

    updateFooter(settings) {
        
        // Обновляем контактную информацию
        if (settings.footerPhone) {
            const phoneLink = document.querySelector('.footer__phone a');
            if (phoneLink) {
                phoneLink.textContent = settings.footerPhone;
                phoneLink.href = 'tel:' + settings.footerPhone.replace(/[^+\d]/g, '');
            }
        }
        
        if (settings.footerEmail) {
            const emailLink = document.querySelector('.footer__email a');
            if (emailLink) {
                emailLink.textContent = settings.footerEmail;
                emailLink.href = 'mailto:' + settings.footerEmail;
            }
        }
        
        if (settings.footerAddress) {
            const addressEl = document.querySelector('.footer__address');
            if (addressEl) {
                addressEl.textContent = 'Адрес: ' + settings.footerAddress;
            }
        }
        
        if (settings.siteTitle) {
            const companyName = document.querySelector('.footer__company-name');
            if (companyName) {
                companyName.textContent = settings.siteTitle;
            }
        }
        
        // Обновляем социальные сети
        const socialMap = [
            ['.footer__social-instagram', settings.social_instagram],
            ['.footer__social-facebook', settings.social_facebook],
            ['.footer__social-twitter', settings.social_twitter],
            ['.footer__social-telegram', settings.social_telegram],
            ['.footer__social-whatsapp', settings.social_whatsapp]
        ];
        
        socialMap.forEach(([selector, url]) => {
            document.querySelectorAll(selector).forEach(link => {
                if (url) {
                    link.href = url;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.style.display = '';
                } else {
                    link.style.display = 'none';
                }
            });
        });
    }

    listenForDataChanges() {
        // Слушаем события обновления данных
        document.addEventListener('mobileProductsUpdated', (e) => {
            // Дополнительная обработка если нужно
        });
        
        document.addEventListener('mobileSettingsUpdated', (e) => {
            // Дополнительная обработка если нужно
        });

        document.addEventListener('mobileCategoriesUpdated', (e) => {
            // Дополнительная обработка если нужно
        });

        document.addEventListener('mobileSubcategoriesUpdated', (e) => {
            // Дополнительная обработка если нужно
        });
    }
}

// Инициализируем синхронизацию
window.MobileSync = new MobileSync();

// Экспортируем для использования в других скриптах
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MobileSync;
}
