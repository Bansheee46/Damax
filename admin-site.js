/**
 * Администрирование сайта
 * Управление товарами, категориями, подкатегориями и настройками
 */

class SiteAdmin {
    constructor() {
        this.currentTab = 'products';
        this.products = [];
        this.categories = [];
        this.subcategories = [];
        this.settings = {};
        this.documentsSettings = {};
        this.privacyPolicySections = [];
        this.deliveryPaymentSections = [];
        this.aboutCompanySections = [];
        this.advantagesSections = [];
        this.editingProductId = null; // ID товара, который редактируется
        this.filteredProducts = []; // Отфильтрованные товары для поиска
        this.searchQuery = ''; // Текущий поисковый запрос
        
        this.init();
    }

    init() {
        
        // Загружаем данные из localStorage
        this.loadData();
        
        // Инициализируем обработчики событий
        this.initEventListeners();
        
        // Загружаем контент текущей вкладки
        this.loadTabContent();
        
        // Загружаем настройки в форму
        this.loadSettings();
    }

    initEventListeners() {
        // Обработчики вкладок
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', (e) => {
                const tabId = e.target.getAttribute('data-tab');
                this.switchTab(tabId);
            });
        });

        // Обработчики форм
        document.getElementById('productForm').addEventListener('submit', (e) => this.handleProductSubmit(e));
        document.getElementById('settingsForm').addEventListener('submit', (e) => this.handleSettingsSubmit(e));
        document.getElementById('documentsForm').addEventListener('submit', (e) => this.handleDocumentsSubmit(e));
        
        // Обработчики форм категорий
        document.getElementById('categoryForm').addEventListener('submit', (e) => this.handleCategorySubmit(e));
        document.getElementById('subcategoryForm').addEventListener('submit', (e) => this.handleSubcategorySubmit(e));
        
        // Обработчик формы политики конфиденциальности
        const privacyPolicyForm = document.getElementById('privacyPolicyForm');
        if (privacyPolicyForm) {
            privacyPolicyForm.addEventListener('submit', (e) => this.handlePrivacyPolicySubmit(e));
        }
        
        // Обработчики форм для новых страниц
        const deliveryPaymentForm = document.getElementById('deliveryPaymentForm');
        if (deliveryPaymentForm) {
            deliveryPaymentForm.addEventListener('submit', (e) => this.handleDeliveryPaymentSubmit(e));
        }
        
        const aboutCompanyForm = document.getElementById('aboutCompanyForm');
        if (aboutCompanyForm) {
            aboutCompanyForm.addEventListener('submit', (e) => this.handleAboutCompanySubmit(e));
        }
        
        const advantagesForm = document.getElementById('advantagesForm');
        if (advantagesForm) {
            advantagesForm.addEventListener('submit', (e) => this.handleAdvantagesSubmit(e));
        }
        
        // Обработчик формы информационной панели
        const infoPanelForm = document.getElementById('infoPanelForm');
        if (infoPanelForm) {
            infoPanelForm.addEventListener('submit', (e) => this.handleInfoPanelSubmit(e));
        }

        // Обработчик для показа/скрытия поля скидки
        const hasDiscountCheckbox = document.getElementById('productHasDiscount');
        if (hasDiscountCheckbox) {
            hasDiscountCheckbox.addEventListener('change', (e) => {
                const discountWrapper = document.getElementById('discountFieldWrapper');
                if (discountWrapper) {
                    if (e.target.checked) {
                        discountWrapper.style.display = 'block';
                    } else {
                        discountWrapper.style.display = 'none';
                        // Очищаем значение скидки при скрытии поля
                        const discountInput = document.getElementById('productDiscount');
                        if (discountInput) {
                            discountInput.value = '';
                        }
                    }
                }
            });
        }

    }

    async loadData() {
        try {
            // Сначала читаем локальные данные (как и раньше)
            this.products = JSON.parse(localStorage.getItem('products') || '[]');
            this.filteredProducts = [...this.products]; // Инициализируем отфильтрованный список
            this.categories = JSON.parse(localStorage.getItem('categories') || '[]');
            this.subcategories = JSON.parse(localStorage.getItem('subcategories') || '[]');
            this.settings = JSON.parse(localStorage.getItem('siteSettings') || '{}');
            this.documentsSettings = JSON.parse(localStorage.getItem('documentsSettings') || '{}');

            // Если доступен Firestore — пробуем загрузить актуальные данные из облака
            const db = window.firebaseDB;
            if (db) {
                try {
                    const [productsSnap, categoriesSnap, subcategoriesSnap] = await Promise.all([
                        db.collection('products').get(),
                        db.collection('categories').get(),
                        db.collection('subcategories').get()
                    ]);

                    const cloudProducts = productsSnap.docs.map(doc => {
                        const data = doc.data();
                        return {
                            id: data.id || doc.id,
                            ...data
                        };
                    });
                    const cloudCategories = categoriesSnap.docs.map(doc => {
                        const data = doc.data();
                        return {
                            id: data.id || doc.id,
                            ...data
                        };
                    });
                    const cloudSubcategories = subcategoriesSnap.docs.map(doc => {
                        const data = doc.data();
                        return {
                            id: data.id || doc.id,
                            ...data
                        };
                    });

                    if (cloudProducts.length) {
                        this.products = cloudProducts;
                        localStorage.setItem('products', JSON.stringify(this.products));
                    }
                    if (cloudCategories.length) {
                        this.categories = cloudCategories;
                        localStorage.setItem('categories', JSON.stringify(this.categories));
                    }
                    if (cloudSubcategories.length) {
                        this.subcategories = cloudSubcategories;
                        localStorage.setItem('subcategories', JSON.stringify(this.subcategories));
                    }
                } catch (cloudError) {
                }
            } else {
            }

        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
            this.showNotification('Ошибка загрузки данных', 'error');
        }
    }


    switchTab(tabId) {
        // Обновляем активную кнопку
        document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');

        // Обновляем активный контент
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        document.getElementById(tabId).classList.add('active');

        this.currentTab = tabId;
        this.loadTabContent();
    }

    loadTabContent() {
        switch (this.currentTab) {
            case 'products':
                this.loadProductsTab();
                break;
            case 'categories':
                this.loadCategoriesTab();
                break;
            case 'documents':
                this.loadDocumentsTab();
                break;
            case 'privacy-policy':
                this.loadPrivacyPolicyTab();
                break;
            case 'delivery-payment':
                this.loadDeliveryPaymentTab();
                break;
            case 'about-company':
                this.loadAboutCompanyTab();
                break;
            case 'advantages':
                this.loadAdvantagesTab();
                break;
            case 'info-panel':
                this.loadInfoPanelTab();
                break;
            case 'settings':
                this.loadSettingsTab();
                break;
        }
    }

    loadInfoPanelTab() {
        // Загружаем сохраненные данные информационной панели
        this.loadInfoPanelData();
    }

    loadProductsTab() {
        // Инициализируем фильтрованный список всеми товарами
        this.filteredProducts = [...this.products];
        this.searchQuery = '';
        
        // Загружаем список товаров
        this.renderProductsList();
        // Обновляем селекторы категорий и подкатегорий
        this.updateProductCategorySelect();
        this.updateProductSubcategorySelect();
        
        // Обновляем статистику
        this.updateSearchStats();
    }

    loadCategoriesTab() {
        // Загружаем списки категорий и подкатегорий
        this.renderCategoriesList();
        this.renderSubcategoriesList();
        this.updateCategorySelect();
    }

    loadDocumentsTab() {
        // Загружаем настройки документов в форму
        this.loadDocumentsSettings();
    }

    loadSettingsTab() {
        // Настройки уже загружены в loadSettings()
    }

    loadPrivacyPolicyTab() {
        // Загружаем разделы политики конфиденциальности
        this.loadPrivacyPolicySections();
    }

    loadDeliveryPaymentTab() {
        // Загружаем разделы страницы "Доставка и оплата"
        this.loadDeliveryPaymentSections();
    }

    loadAboutCompanyTab() {
        // Загружаем разделы страницы "О компании"
        this.loadAboutCompanySections();
    }

    loadAdvantagesTab() {
        // Загружаем разделы страницы "Наши преимущества"
        this.loadAdvantagesSections();
    }

    async handleProductSubmit(e) {
        e.preventDefault();
        
        // Логирование начала операции (если доступно)
        if (window.AdminLogger) {
            window.AdminLogger.log('info', 'Начато сохранение товара');
        }
        
        const hasDiscountCheckbox = document.getElementById('productHasDiscount');
        const discountInput = document.getElementById('productDiscount');
        const popularInput = document.getElementById('productPopular');
        
        // Скидка применяется только если установлен чекбокс "Добавить скидку"
        const hasDiscount = hasDiscountCheckbox ? hasDiscountCheckbox.checked : false;
        const discountValue = (hasDiscount && discountInput) ? parseFloat(discountInput.value) || 0 : 0;
        
        // Получаем изображение (URL или base64)
        let productImage = '';
        if (typeof window.getProductImage === 'function') {
            productImage = window.getProductImage();
        } else {
            // Fallback на старый способ
            const imageInput = document.getElementById('productImage');
            productImage = imageInput ? imageInput.value.trim() : '';
        }
        
        // Если изображение не указано, используем дефолтное
        if (!productImage) {
            productImage = 'images/image.png';
        }
        
        // Проверяем размер изображения
        let imageSizeKB = 0;
        if (productImage.startsWith('data:image')) {
            imageSizeKB = Math.round(productImage.length * 2 / 1024); // bytes to KB
            
            // Проверяем оставшееся место в хранилище
            try {
                let totalSize = 0;
                for (let key in localStorage) {
                    if (localStorage.hasOwnProperty(key)) {
                        totalSize += localStorage[key].length * 2;
                    }
                }
                const remainingMB = (5 * 1024 * 1024 - totalSize) / (1024 * 1024);
                
                if (imageSizeKB > 1500) { // > 1.5MB
                    this.showNotification(
                        `⚠️ Изображение очень большое (${imageSizeKB}KB). Это может вызвать проблемы с сохранением. ` +
                        `Рекомендуется использовать URL внешнего хранилища.`, 
                        'warning'
                    );
                    if (window.AdminLogger) {
                        window.AdminLogger.log('warn', 'Большое изображение', { sizeKB: imageSizeKB });
                    }
                }
                
                if (remainingMB < 1) {
                    this.showNotification(
                        `❌ Ошибка! В хранилище осталось только ${remainingMB.toFixed(1)}MB. ` +
                        `Очистите старые товары с фото или используйте URL изображений.`, 
                        'error'
                    );
                    if (window.AdminLogger) {
                        window.AdminLogger.log('error', 'Недостаточно места в localStorage', { remainingMB });
                    }
                    return;
                }
            } catch (storageError) {
                console.warn('Не удалось проверить размер хранилища:', storageError);
            }
        }
        
        // Вариант без Firebase Storage:
        // просто используем то, что ввёл админ (URL или base64),
        // ничего никуда не загружаем
        let finalImageUrl = productImage;
        
        const productData = {
            name: document.getElementById('productName').value.trim(),
            price: parseFloat(document.getElementById('productPrice').value),
            sku: document.getElementById('productSku').value.trim(),
            stock: parseInt(document.getElementById('productStock').value) || 0,
            quantity_in_stock: parseInt(document.getElementById('productStock').value) || 0,
            description: document.getElementById('productDescription').value.trim(),
            image: finalImageUrl,
            image_url: finalImageUrl, // Сохраняем в оба поля для совместимости
            category: document.getElementById('productCategory').value,
            subcategory: document.getElementById('productSubcategory').value,
            discount: discountValue,
            popular: popularInput ? popularInput.checked : false
        };

        // Валидация
        if (!productData.name || !productData.price || !productData.category) {
            this.showNotification('Заполните все обязательные поля (название, цена, категория)', 'error');
            return;
        }

        try {
            // Проверяем, редактируем ли мы существующий товар
            if (this.editingProductId !== null) {
                // Обновляем существующий товар
                const productIndex = this.products.findIndex(p => p.id === this.editingProductId);
                if (productIndex !== -1) {
                    const existingProduct = this.products[productIndex];
                    // Сохраняем оригинальные id и createdAt
                    this.products[productIndex] = {
                        ...existingProduct,
                        ...productData,
                        id: existingProduct.id,
                        createdAt: existingProduct.createdAt,
                        updatedAt: new Date().toISOString()
                    };
                    
                    this.showNotification('Товар успешно обновлен', 'success');
                } else {
                    this.showNotification('Товар не найден', 'error');
                    this.resetProductForm();
                    return;
                }
            } else {
                // Добавляем новый товар с простой последовательной нумерацией
                const maxId = this.products.reduce((max, p) => {
                    const n = parseInt(p.id, 10);
                    return (!isNaN(n) && n > max) ? n : max;
                }, 0);
                const product = {
                    ...productData,
                    id: maxId + 1,
                    createdAt: new Date().toISOString()
                };
                
                this.products.push(product);
                this.showNotification('Товар успешно добавлен', 'success');
                
                // Обновляем фильтрованный список
                if (this.searchQuery === '') {
                    this.filteredProducts = [...this.products];
                } else {
                    // Перезапускаем поиск с текущим запросом
                    this.searchProducts(this.searchQuery);
                }
            }
            
            // Сохраняем локально (для офлайна)
            this.saveProducts();

            // Пытаемся сохранить/обновить товар в Firestore (если доступен)
            const db = window.firebaseDB;
            if (db) {
                try {
                    const productToSave = this.editingProductId !== null
                        ? this.products.find(p => p.id === this.editingProductId)
                        : this.products[this.products.length - 1];

                    if (productToSave) {
                        const docId = String(productToSave.id);
                        await db.collection('products').doc(docId).set({
                            ...productToSave,
                            id: docId
                        }, { merge: true });
                    }
                } catch (cloudError) {
                    console.warn('Firestore save error (non-critical):', cloudError);
                    if (window.AdminLogger) {
                        window.AdminLogger.log('warn', 'Ошибка сохранения в Firestore', { error: cloudError.message });
                    }
                    // Не прерываем выполнение — локальное сохранение уже выполнено
                }
            }
            
            // Синхронизируем с мобильным сайтом
            if (window.MobileSync) {
                try { 
                    window.MobileSync.publish('products', this.products); 
                } catch (error) {
                    console.error('❌ Ошибка синхронизации товаров:', error);
                    if (window.AdminLogger) {
                        window.AdminLogger.log('error', 'Ошибка MobileSync', { error: error.message });
                    }
                }
            }
            
            // Сбрасываем форму
            this.resetProductForm();
            
            // Обновляем список
            this.renderProductsList();
            
            if (window.AdminLogger) {
                window.AdminLogger.log('success', 'Товар сохранен успешно', { 
                    productId: this.editingProductId || this.products[this.products.length - 1]?.id,
                    hasImage: productImage.startsWith('data:image') || productImage.includes('http')
                });
            }
            
        } catch (error) {
            console.error('❌ Ошибка сохранения товара:', error);
            
            let errorMessage = 'Ошибка сохранения товара';
            
            // Диагностика типичных ошибок
            if (error.name === 'QuotaExceededError') {
                errorMessage = '❌ Хранилище переполнено! Удалите старые товары с фото или используйте URL вместо загрузки файлов.';
            } else if (error.message && error.message.includes('exceeded')) {
                errorMessage = '❌ Превышен лимит хранилища. localStorage заполнен.';
            } else if (error.message) {
                errorMessage = `❌ Ошибка: ${error.message}`;
            }
            
            this.showNotification(errorMessage, 'error');
            
            if (window.AdminLogger) {
                window.AdminLogger.log('error', 'Критическая ошибка сохранения товара', { 
                    error: error.message,
                    name: error.name,
                    stack: error.stack?.substring(0, 500)
                });
            }
        }
    }

    handleCategorySubmit(e) {
        e.preventDefault();
        
        const category = {
            id: Date.now(),
            name: document.getElementById('categoryName').value.trim(),
            code: document.getElementById('categoryCode').value.trim(),
            image_url: document.getElementById('categoryImage').value.trim()
        };

        // Валидация
        if (!category.name || !category.code) {
            this.showNotification('Заполните все обязательные поля', 'error');
            return;
        }

        // Проверяем уникальность кода
        if (this.categories.some(cat => cat.code.toLowerCase() === category.code.toLowerCase())) {
            this.showNotification('Категория с таким кодом уже существует', 'error');
            return;
        }

        // Добавляем категорию
        this.categories.push(category);
        this.saveCategories();
        
        // Синхронизируем с мобильным сайтом
        if (window.MobileSync) {
            try { 
                window.MobileSync.publish('categories', this.categories); 
            } catch (error) {
                console.error('Ошибка синхронизации категорий:', error);
            }
        }
        
        // Очищаем форму
        e.target.reset();
        
        // Обновляем списки
        this.renderCategoriesList();
        this.updateCategorySelect();
        
        this.showNotification('Категория успешно добавлена', 'success');
    }

    handleSubcategorySubmit(e) {
        e.preventDefault();
        
        const subcategory = {
            id: Date.now(),
            name: document.getElementById('subcategoryName').value.trim(),
            code: document.getElementById('subcategoryCode').value.trim(),
            category_code: document.getElementById('subcategoryCategory').value.trim()
        };

        // Валидация
        if (!subcategory.name || !subcategory.code || !subcategory.category_code) {
            this.showNotification('Заполните все обязательные поля', 'error');
            return;
        }

        // Проверяем, что категория существует
        if (!this.categories.some(cat => cat.code === subcategory.category_code)) {
            this.showNotification('Выбранная категория не найдена', 'error');
            return;
        }

        // Проверяем уникальность кода
        if (this.subcategories.some(sub => sub.code.toLowerCase() === subcategory.code.toLowerCase())) {
            this.showNotification('Подкатегория с таким кодом уже существует', 'error');
            return;
        }

        // Добавляем подкатегорию
        this.subcategories.push(subcategory);
        this.saveSubcategories();
        
        // Синхронизируем с мобильным сайтом
        if (window.MobileSync) {
            try { 
                window.MobileSync.publish('subcategories', this.subcategories); 
            } catch (error) {
                console.error('Ошибка синхронизации подкатегорий:', error);
            }
        }
        
        // Очищаем форму
        e.target.reset();
        
        // Обновляем список
        this.renderSubcategoriesList();
        
        this.showNotification('Подкатегория успешно добавлена', 'success');
    }

    handleDocumentsSubmit(e) {
        e.preventDefault();
        
        // Получаем способы доставки из скрытого поля (JSON)
        let deliveryMethods = [];
        try {
            const deliveryMethodsJson = document.getElementById('doc_delivery_methods').value;
            if (deliveryMethodsJson) {
                deliveryMethods = JSON.parse(deliveryMethodsJson);
            }
        } catch (error) {
            console.error('Ошибка парсинга способов доставки:', error);
        }
        
        // Получаем способы оплаты из скрытого поля (JSON)
        let paymentMethods = [];
        try {
            const paymentMethodsJson = document.getElementById('doc_payment_methods').value;
            if (paymentMethodsJson) {
                paymentMethods = JSON.parse(paymentMethodsJson);
            }
        } catch (error) {
            console.error('Ошибка парсинга способов оплаты:', error);
        }
        
        const documentsSettings = {
            // Общая информация
            company_name: document.getElementById('doc_company_name').value,
            company_inn: document.getElementById('doc_company_inn').value,
            company_ogrn: document.getElementById('doc_company_ogrn').value,
            documents_last_update: document.getElementById('doc_documents_last_update').value,
            company_legal_address: document.getElementById('doc_company_legal_address').value,
            company_actual_address: document.getElementById('doc_company_actual_address').value,
            company_postal_address: document.getElementById('doc_company_postal_address').value,
            company_phone: document.getElementById('doc_company_phone').value,
            company_email: document.getElementById('doc_company_email').value,
            company_privacy_email: document.getElementById('doc_company_privacy_email').value,
            company_claims_email: document.getElementById('doc_company_claims_email').value,
            
            // Доставка и оплата
            free_delivery_threshold: parseInt(document.getElementById('doc_free_delivery_threshold').value) || 0,
            delay_compensation_percent: parseFloat(document.getElementById('doc_delay_compensation_percent').value) || 0,
            claim_review_days: parseInt(document.getElementById('doc_claim_review_days').value) || 0,
            delay_threshold_days: parseInt(document.getElementById('doc_delay_threshold_days').value) || 0,
            delivery_methods: deliveryMethods,
            payment_methods: paymentMethods,
            
            // Гарантии и возврат
            warranty_tech_months: parseInt(document.getElementById('doc_warranty_tech_months').value) || 0,
            warranty_accessories_months: parseInt(document.getElementById('doc_warranty_accessories_months').value) || 0,
            return_period_days: parseInt(document.getElementById('doc_return_period_days').value) || 0,
            repair_max_days: parseInt(document.getElementById('doc_repair_max_days').value) || 0,
            warranty_claim_review_days: parseInt(document.getElementById('doc_warranty_claim_review_days').value) || 0,
            expertise_days: parseInt(document.getElementById('doc_expertise_days').value) || 0,
            
            // Политика конфиденциальности
            orders_data_storage_years: parseInt(document.getElementById('doc_orders_data_storage_years').value) || 0,
            consent_revoke_days: parseInt(document.getElementById('doc_consent_revoke_days').value) || 0,
            
            updatedAt: new Date().toISOString()
        };

        this.documentsSettings = documentsSettings;
        this.saveDocumentsSettings();
        
        this.showNotification('Настройки документов сохранены! Изменения применены локально.', 'success');
    }

    handleSettingsSubmit(e) {
        e.preventDefault();
        
        const settings = {
            siteTitle: document.getElementById('siteTitle').value,
            siteDescription: document.getElementById('siteDescription').value,
            footerCompany: document.getElementById('footerCompany').value,
            footerAddress: document.getElementById('footerAddress').value,
            footerPhone: document.getElementById('footerPhone').value,
            footerEmail: document.getElementById('footerEmail').value,
            footerWorkingHours: document.getElementById('footerWorkingHours').value,
            updatedAt: new Date().toISOString()
        };

        // Сохраняем настройки Telegram отдельно для безопасности
        const telegramSettings = {
            botToken: document.getElementById('telegramBotToken').value,
            chatId: document.getElementById('telegramChatId').value
        };

        // Сохраняем Telegram настройки только если они заполнены
        if (telegramSettings.botToken && telegramSettings.chatId) {
            localStorage.setItem('telegramSettings', JSON.stringify(telegramSettings));
        } else if (telegramSettings.botToken || telegramSettings.chatId) {
            // Если заполнено только одно поле - показываем предупреждение
            this.showNotification('Заполните оба поля для Telegram или оставьте их пустыми', 'warning');
            return;
        }

        this.settings = { ...this.settings, ...settings };
        this.saveSettings();
        
        // Синхронизируем с мобильным сайтом
        if (window.MobileSync) {
            try { 
                window.MobileSync.publish('settings', this.settings); 
            } catch (error) {
                console.error('Ошибка синхронизации настроек:', error);
            }
        }
        
        // Попытка обновить настройки в реальном времени
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'updateSettings', settings: this.settings }, '*');
        }
        
        this.showNotification('Настройки сохранены! Изменения применены мгновенно.', 'success');
    }

    // Поиск товаров
    searchProducts(query) {
        this.searchQuery = query.trim().toLowerCase();
        
        if (this.searchQuery === '') {
            // Если запрос пустой, показываем все товары
            this.filteredProducts = [...this.products];
        } else {
            // Фильтруем товары по названию, артикулу и описанию
            this.filteredProducts = this.products.filter(product => {
                const name = (product.name || '').toLowerCase();
                const sku = (product.sku || '').toLowerCase();
                const description = (product.description || '').toLowerCase();
                
                return name.includes(this.searchQuery) || 
                       sku.includes(this.searchQuery) || 
                       description.includes(this.searchQuery);
            });
        }
        
        // Обновляем статистику поиска
        this.updateSearchStats();
        
        // Перерисовываем список
        this.renderProductsList();
    }
    
    // Обновление статистики поиска
    updateSearchStats() {
        const statsContainer = document.getElementById('productSearchStats');
        if (!statsContainer) return;
        
        const total = this.products.length;
        const filtered = this.filteredProducts.length;
        
        if (this.searchQuery === '') {
            statsContainer.innerHTML = `Всего товаров: <strong>${total}</strong>`;
        } else {
            statsContainer.innerHTML = `Найдено: <strong>${filtered}</strong> из <strong>${total}</strong> товаров`;
            
            if (filtered === 0) {
                statsContainer.innerHTML += ' <span style="color: #C9897B;">• Ничего не найдено</span>';
            }
        }
    }

    renderProductsList() {
        const container = document.getElementById('productsList');
        
        // Используем отфильтрованный список, если он есть, иначе все товары
        const productsToRender = this.filteredProducts.length > 0 || this.searchQuery !== '' 
            ? this.filteredProducts 
            : this.products;
        
        if (this.products.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 20px;">Товары не найдены</p>';
            this.updateSearchStats();
            return;
        }

        if (productsToRender.length === 0 && this.searchQuery !== '') {
            container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 20px;">По вашему запросу ничего не найдено</p>';
            return;
        }

        container.innerHTML = productsToRender.map(product => {
            // Находим названия категории и подкатегории
            const category = this.categories.find(cat => cat.code === product.category);
            const subcategory = this.subcategories.find(sub => sub.code === product.subcategory);
            
            // Вычисляем цену со скидкой
            const discount = product.discount || 0;
            const originalPrice = product.price || 0;
            const discountedPrice = discount > 0 ? originalPrice * (1 - discount / 100) : originalPrice;
            
            // Формируем информацию о цене
            let priceInfo = `Цена: ${originalPrice.toFixed(2)} ₽`;
            if (discount > 0) {
                priceInfo += ` | <span style="color: #e74c3c; font-weight: bold;">Скидка ${discount}%</span> | <span style="color: #27ae60; font-weight: bold;">Цена со скидкой: ${discountedPrice.toFixed(2)} ₽</span>`;
            }
            
            // Формируем бейджи
            const badges = [];
            if (product.popular) {
                badges.push('<span style="background: #f39c12; color: white; padding: 3px 8px; border-radius: 4px; font-size: 12px; margin-right: 5px;"><i class="fas fa-star"></i> Популярный</span>');
            }
            if (discount > 0) {
                badges.push('<span style="background: #e74c3c; color: white; padding: 3px 8px; border-radius: 4px; font-size: 12px;"><i class="fas fa-tag"></i> -' + discount + '%</span>');
            }
            
            const stock = product.stock || product.quantity_in_stock || 0;
            const stockInfo = `<p>Количество в наличии: <strong>${stock}</strong> шт.</p>`;
            
            // Формируем URL изображения
            const imageUrl = product.image || product.image_url || 'https://via.placeholder.com/300x200?text=Нет+изображения';
            
            return `
                <div class="item-card product-card__content" data-product-id="${product.id}" style="cursor: pointer;">
                    <div class="product-card-image" style="width: 150px; height: 150px; border-radius: 8px; overflow: hidden; margin-right: 15px; flex-shrink: 0;">
                        <img src="${imageUrl}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: cover;">
                    </div>
                    <div class="item-info" style="flex: 1;">
                        <h3>${product.name} ${badges.join('')}</h3>
                        <p>${priceInfo} | Артикул: ${product.sku || 'Не указан'}</p>
                        ${stockInfo}
                        <p>Категория: ${category ? category.name : product.category || 'Не указана'}</p>
                        ${subcategory ? `<p>Подкатегория: ${subcategory.name}</p>` : ''}
                    </div>
                    <div class="item-actions" style="flex-shrink: 0;">
                        <button class="btn btn-secondary btn-small" onclick="event.stopPropagation(); siteAdmin.editProduct(${product.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger btn-small" onclick="event.stopPropagation(); siteAdmin.deleteProduct(${product.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
        
        // Добавляем обработчики клика на карточки
        this.attachProductCardHandlers();
    }
    
    attachProductCardHandlers() {
        const cards = document.querySelectorAll('.product-card__content');
        cards.forEach(card => {
            card.addEventListener('click', (e) => {
                // Игнорируем клик по кнопкам
                if (e.target.closest('.item-actions')) {
                    return;
                }
                
                const productId = parseInt(card.getAttribute('data-product-id'));
                this.showProductModal(productId);
            });
        });
    }
    
    showProductModal(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;
        
        // Находим названия категории и подкатегории
        const category = this.categories.find(cat => cat.code === product.category);
        const subcategory = this.subcategories.find(sub => sub.code === product.subcategory);
        
        // Вычисляем цену со скидкой
        const discount = product.discount || 0;
        const originalPrice = product.price || 0;
        const discountedPrice = discount > 0 ? originalPrice * (1 - discount / 100) : originalPrice;
        
        const imageUrl = product.image || product.image_url || 'https://via.placeholder.com/600x400?text=Нет+изображения';
        const stock = product.stock || product.quantity_in_stock || 0;
        
        // Создаем модальное окно
        const modal = document.createElement('div');
        modal.className = 'product-modal';
        modal.innerHTML = `
            <div class="product-modal-overlay" onclick="this.parentElement.remove()"></div>
            <div class="product-modal-content">
                <button class="product-modal-close" onclick="this.closest('.product-modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
                <div class="product-modal-body">
                    <div class="product-modal-image">
                        <img src="${imageUrl}" alt="${product.name}">
                    </div>
                    <div class="product-modal-info">
                        <h2>${product.name}</h2>
                        ${product.popular ? '<span style="background: #f39c12; color: white; padding: 5px 12px; border-radius: 4px; font-size: 14px; display: inline-block; margin-bottom: 10px;"><i class="fas fa-star"></i> Популярный товар</span>' : ''}
                        ${discount > 0 ? `<span style="background: #e74c3c; color: white; padding: 5px 12px; border-radius: 4px; font-size: 14px; display: inline-block; margin-bottom: 10px; margin-left: 5px;"><i class="fas fa-tag"></i> Скидка ${discount}%</span>` : ''}
                        
                        <div style="margin: 20px 0;">
                            ${discount > 0 ? `
                                <div style="font-size: 18px; color: #999; text-decoration: line-through;">${originalPrice.toFixed(2)} ₽</div>
                                <div style="font-size: 32px; font-weight: bold; color: #27ae60;">${discountedPrice.toFixed(2)} ₽</div>
                            ` : `
                                <div style="font-size: 32px; font-weight: bold; color: var(--text-primary);">${originalPrice.toFixed(2)} ₽</div>
                            `}
                        </div>
                        
                        <div style="border-top: 1px solid var(--border-color); padding-top: 20px; margin-top: 20px;">
                            <p><strong>Артикул:</strong> ${product.sku || 'Не указан'}</p>
                            <p><strong>Количество в наличии:</strong> <span style="color: ${stock > 0 ? '#27ae60' : '#e74c3c'}; font-weight: bold;">${stock} шт.</span></p>
                            <p><strong>Категория:</strong> ${category ? category.name : product.category || 'Не указана'}</p>
                            ${subcategory ? `<p><strong>Подкатегория:</strong> ${subcategory.name}</p>` : ''}
                        </div>
                        
                        ${product.description ? `
                            <div style="border-top: 1px solid var(--border-color); padding-top: 20px; margin-top: 20px;">
                                <h3 style="margin-bottom: 10px;">Описание товара</h3>
                                <p style="line-height: 1.6; color: var(--text-secondary);">${product.description}</p>
                            </div>
                        ` : ''}
                        
                        <div style="margin-top: 30px; display: flex; gap: 10px;">
                            <button class="btn btn-secondary" onclick="event.stopPropagation(); this.closest('.product-modal').remove(); siteAdmin.editProduct(${product.id})">
                                <i class="fas fa-edit"></i> Редактировать
                            </button>
                            <button class="btn" onclick="this.closest('.product-modal').remove()">
                                <i class="fas fa-check"></i> Закрыть
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Анимация появления
        setTimeout(() => {
            modal.classList.add('active');
        }, 10);
    }

    renderCategoriesList() {
        const container = document.getElementById('categoriesList');
        
        if (this.categories.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 20px;">Категории не найдены</p>';
            return;
        }

        container.innerHTML = this.categories.map(category => `
            <div class="item-card">
                <div class="item-info">
                    <h3>${category.name}</h3>
                    <p>Код: ${category.code} | ID: ${category.id}</p>
                    ${category.image_url ? `<p>Изображение: ${category.image_url}</p>` : ''}
                </div>
                <div class="item-actions">
                    <button class="btn btn-secondary btn-small" onclick="siteAdmin.editCategory(${category.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger btn-small" onclick="siteAdmin.deleteCategory(${category.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    renderSubcategoriesList() {
        const container = document.getElementById('subcategoriesList');
        
        if (this.subcategories.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 20px;">Подкатегории не найдены</p>';
            return;
        }

        container.innerHTML = this.subcategories.map(subcategory => {
            const category = this.categories.find(cat => cat.code === subcategory.category_code);
            return `
                <div class="item-card">
                    <div class="item-info">
                        <h3>${subcategory.name}</h3>
                        <p>Код: ${subcategory.code} | ID: ${subcategory.id}</p>
                        <p>Категория: ${category ? category.name : subcategory.category_code}</p>
                    </div>
                    <div class="item-actions">
                        <button class="btn btn-secondary btn-small" onclick="siteAdmin.editSubcategory(${subcategory.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger btn-small" onclick="siteAdmin.deleteSubcategory(${subcategory.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateCategorySelect() {
        const select = document.getElementById('subcategoryCategory');
        select.innerHTML = '<option value="">Выберите категорию</option>';
        
        this.categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.code;
            option.textContent = `${category.name} (${category.code})`;
            select.appendChild(option);
        });
    }

    updateProductCategorySelect() {
        const select = document.getElementById('productCategory');
        if (!select) {
            return;
        }
        
        select.innerHTML = '<option value="">Выберите категорию</option>';
        
        this.categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.code;
            option.textContent = `${category.name} (${category.code})`;
            select.appendChild(option);
        });
        
        
        // Добавляем обработчик изменения категории для обновления подкатегорий
        select.addEventListener('change', () => {
            this.updateProductSubcategorySelect();
        });
    }

    updateProductSubcategorySelect() {
        const categorySelect = document.getElementById('productCategory');
        const subcategorySelect = document.getElementById('productSubcategory');
        
        if (!subcategorySelect) {
            return;
        }
        
        subcategorySelect.innerHTML = '<option value="">Выберите подкатегорию (необязательно)</option>';
        
        const selectedCategory = categorySelect ? categorySelect.value : '';
        
        if (selectedCategory) {
            const categorySubcategories = this.subcategories.filter(sub => sub.category_code === selectedCategory);
            
            categorySubcategories.forEach(subcategory => {
                const option = document.createElement('option');
                option.value = subcategory.code;
                option.textContent = `${subcategory.name} (${subcategory.code})`;
                subcategorySelect.appendChild(option);
            });
            
        } else {
        }
    }

    loadSettings() {
        // Загружаем настройки в форму
        Object.keys(this.settings).forEach(key => {
            const input = document.getElementById(key);
            if (input && this.settings[key]) {
                input.value = this.settings[key];
            }
        });
        
        // Загружаем настройки карты
        if (this.settings.mapAddress) {
            const mapAddressInput = document.getElementById('footerMapAddress');
            if (mapAddressInput) mapAddressInput.value = this.settings.mapAddress;
        }
        if (this.settings.mapEmbed) {
            const mapEmbedInput = document.getElementById('footerMapEmbed');
            if (mapEmbedInput) mapEmbedInput.value = this.settings.mapEmbed;
        }
        if (this.settings.showMap !== undefined) {
            const showMapCheckbox = document.getElementById('footerShowMap');
            if (showMapCheckbox) showMapCheckbox.checked = this.settings.showMap;
        }
        
        // Загружаем настройки прайс-листа
        if (this.settings.pricelistUrl) {
            const pricelistUrlInput = document.getElementById('pricelistUrl');
            const pricelistInfo = document.getElementById('pricelistInfo');
            const pricelistFileName = document.getElementById('pricelistFileName');
            
            if (pricelistUrlInput) pricelistUrlInput.value = this.settings.pricelistUrl;
            if (pricelistInfo) pricelistInfo.style.display = 'block';
            if (pricelistFileName) pricelistFileName.textContent = this.settings.pricelistFileName || 'Прайс-лист';
        }

        // Загружаем настройки Telegram
        try {
            let telegramSettings = JSON.parse(localStorage.getItem('telegramSettings') || '{}');
            
            // Встроенные настройки по умолчанию
            const defaultTelegramSettings = {
                botToken: 'YOUR_BOT_TOKEN_HERE',
                chatId: '5214842448'
            };
            
            // Если настройки не найдены, используем встроенные
            if (!telegramSettings.botToken || !telegramSettings.chatId) {
                telegramSettings = defaultTelegramSettings;
                localStorage.setItem('telegramSettings', JSON.stringify(telegramSettings));
            }
            
            if (telegramSettings.botToken) {
                document.getElementById('telegramBotToken').value = telegramSettings.botToken;
            }
            if (telegramSettings.chatId) {
                document.getElementById('telegramChatId').value = telegramSettings.chatId;
            }
        } catch (error) {
        }
        
        // Загружаем настройки социальных сетей
        loadSocialNetworks();
    }


    // Методы сохранения данных
    saveProducts() {
        localStorage.setItem('products', JSON.stringify(this.products));
    }

    saveCategories() {
        localStorage.setItem('categories', JSON.stringify(this.categories));
    }

    saveSubcategories() {
        localStorage.setItem('subcategories', JSON.stringify(this.subcategories));
    }

    saveSettings() {
        localStorage.setItem('siteSettings', JSON.stringify(this.settings));
    }

    saveDocumentsSettings() {
        localStorage.setItem('documentsSettings', JSON.stringify(this.documentsSettings));
    }

    loadDocumentsSettings() {
        try {
            const saved = JSON.parse(localStorage.getItem('documentsSettings') || '{}');
            
            // Заполняем форму сохраненными значениями
            if (saved.company_name) document.getElementById('doc_company_name').value = saved.company_name;
            if (saved.company_inn) document.getElementById('doc_company_inn').value = saved.company_inn;
            if (saved.company_ogrn) document.getElementById('doc_company_ogrn').value = saved.company_ogrn;
            if (saved.documents_last_update) document.getElementById('doc_documents_last_update').value = saved.documents_last_update;
            if (saved.company_legal_address) document.getElementById('doc_company_legal_address').value = saved.company_legal_address;
            if (saved.company_actual_address) document.getElementById('doc_company_actual_address').value = saved.company_actual_address;
            if (saved.company_postal_address) document.getElementById('doc_company_postal_address').value = saved.company_postal_address;
            if (saved.company_phone) document.getElementById('doc_company_phone').value = saved.company_phone;
            if (saved.company_email) document.getElementById('doc_company_email').value = saved.company_email;
            if (saved.company_privacy_email) document.getElementById('doc_company_privacy_email').value = saved.company_privacy_email;
            if (saved.company_claims_email) document.getElementById('doc_company_claims_email').value = saved.company_claims_email;
            
            // Доставка и оплата
            if (saved.free_delivery_threshold) document.getElementById('doc_free_delivery_threshold').value = saved.free_delivery_threshold;
            if (saved.delay_compensation_percent) document.getElementById('doc_delay_compensation_percent').value = saved.delay_compensation_percent;
            if (saved.claim_review_days) document.getElementById('doc_claim_review_days').value = saved.claim_review_days;
            if (saved.delay_threshold_days) document.getElementById('doc_delay_threshold_days').value = saved.delay_threshold_days;
            // Способы доставки и оплаты загружаются через отдельные функции в admin-site.html
            
            // Гарантии и возврат
            if (saved.warranty_tech_months) document.getElementById('doc_warranty_tech_months').value = saved.warranty_tech_months;
            if (saved.warranty_accessories_months) document.getElementById('doc_warranty_accessories_months').value = saved.warranty_accessories_months;
            if (saved.return_period_days) document.getElementById('doc_return_period_days').value = saved.return_period_days;
            if (saved.repair_max_days) document.getElementById('doc_repair_max_days').value = saved.repair_max_days;
            if (saved.warranty_claim_review_days) document.getElementById('doc_warranty_claim_review_days').value = saved.warranty_claim_review_days;
            if (saved.expertise_days) document.getElementById('doc_expertise_days').value = saved.expertise_days;
            
            // Политика конфиденциальности
            if (saved.orders_data_storage_years) document.getElementById('doc_orders_data_storage_years').value = saved.orders_data_storage_years;
            if (saved.consent_revoke_days) document.getElementById('doc_consent_revoke_days').value = saved.consent_revoke_days;
            
            this.documentsSettings = saved;
        } catch (error) {
            console.error('Ошибка загрузки настроек документов:', error);
        }
    }

    // Методы удаления
    deleteProduct(id) {
        if (confirm('Вы уверены, что хотите удалить этот товар?')) {
            this.products = this.products.filter(product => product.id !== id);
            this.saveProducts();
            
            // Обновляем фильтрованный список
            if (this.searchQuery === '') {
                this.filteredProducts = [...this.products];
            } else {
                // Перезапускаем поиск с текущим запросом
                this.searchProducts(this.searchQuery);
            }
            
            // Синхронизируем с мобильным сайтом
            if (window.MobileSync) {
                try { 
                    window.MobileSync.publish('products', this.products); 
                } catch (error) {
                    console.error('Ошибка синхронизации товаров:', error);
                }
            }
            
            this.renderProductsList();
            this.showNotification('Товар удален', 'success');
        }
    }

    /**
     * Удаление всех товаров из каталога
     */
    deleteAllProducts() {
        // Первое предупреждение
        const firstConfirm = confirm(
            '⚠️ ВНИМАНИЕ!\n\n' +
            'Вы собираетесь удалить ВСЕ товары из каталога.\n\n' +
            'Это действие:\n' +
            '• Удалит все товары без возможности восстановления\n' +
            '• Не затронет категории и подкатегории\n' +
            '• Не затронет настройки сайта\n\n' +
            'Вы уверены, что хотите продолжить?'
        );

        if (!firstConfirm) {
            return;
        }

        // Второе подтверждение с указанием количества
        const productCount = this.products.length;
        const secondConfirm = confirm(
            `⚠️ ФИНАЛЬНОЕ ПОДТВЕРЖДЕНИЕ\n\n` +
            `Будет удалено товаров: ${productCount}\n\n` +
            `Это действие НЕОБРАТИМО!\n\n` +
            `Введите "УДАЛИТЬ" в следующем окне для подтверждения.`
        );

        if (!secondConfirm) {
            return;
        }

        // Третье подтверждение с вводом текста
        const textConfirm = prompt(
            'Для подтверждения удаления всех товаров введите слово "УДАЛИТЬ" (заглавными буквами):'
        );

        if (textConfirm !== 'УДАЛИТЬ') {
            if (typeof showNotification === 'function') {
                showNotification('❌ Удаление отменено. Неверный текст подтверждения.', 'error');
            } else {
                alert('Удаление отменено. Неверный текст подтверждения.');
            }
            return;
        }

        // Удаляем все товары
        const deletedCount = this.products.length;
        this.products = [];
        this.filteredProducts = [];
        this.searchQuery = '';

        // Сохраняем изменения
        this.saveProducts();

        // Синхронизируем с мобильным сайтом
        if (window.MobileSync) {
            try { 
                window.MobileSync.publish('products', this.products); 
            } catch (error) {
                console.error('Ошибка синхронизации товаров:', error);
            }
        }

        // Обновляем список товаров
        this.loadProductsTab();

        // Показываем уведомление
        if (typeof showNotification === 'function') {
            showNotification(`✅ Удалено товаров: ${deletedCount}`, 'success');
        } else {
            alert(`Успешно удалено товаров: ${deletedCount}`);
        }

    }

    /**
     * Показать диалог выборочного удаления товаров и категорий
     */
    showProductDeleteDialog() {
        // Создаем модальное окно для выборочного удаления
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.cssText = 'display: flex !important; position: fixed; z-index: 10000; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0, 0, 0, 0.5); backdrop-filter: blur(5px); align-items: center; justify-content: center;';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px; max-height: 90vh; overflow-y: auto; background-color: white; margin: 5% auto; padding: 20px; border-radius: 12px; width: 90%; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h2 style="margin: 0; color: #dc2626;">
                        <i class="fas fa-trash-alt"></i> Выборочное удаление
                    </h2>
                    <button onclick="this.closest('.modal').remove()" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
                </div>
                
                <div style="margin-bottom: 20px; padding: 15px; background: #fef2f2; border-radius: 8px; border-left: 4px solid #dc2626;">
                    <p style="margin: 0; color: #991b1b; font-weight: 600;">
                        <i class="fas fa-exclamation-triangle"></i> Внимание! Это действие необратимо.
                    </p>
                </div>

                <div style="margin-bottom: 25px;">
                    <label style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px; cursor: pointer; font-size: 16px; font-weight: 600;">
                        <input type="checkbox" id="selectAllProducts" style="width: 20px; height: 20px; cursor: pointer;">
                        <span>Выбрать все товары (${this.products.length})</span>
                    </label>
                    
                    <div style="max-height: 300px; overflow-y: auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px;">
                        ${this.products.map((product, index) => `
                            <label style="display: flex; align-items: center; gap: 10px; padding: 8px; cursor: pointer; border-radius: 4px; transition: background 0.2s;" 
                                   onmouseover="this.style.background='#f3f4f6'" 
                                   onmouseout="this.style.background='transparent'">
                                <input type="checkbox" class="product-checkbox" value="${product.id}" style="width: 18px; height: 18px; cursor: pointer;">
                                <span style="flex: 1;">${product.name} (${product.sku || 'без артикула'})</span>
                                <span style="color: #6b7280; font-size: 14px;">${product.price} ₽</span>
                            </label>
                        `).join('')}
                    </div>
                </div>

                <div style="margin-bottom: 25px;">
                    <label style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px; cursor: pointer; font-size: 16px; font-weight: 600;">
                        <input type="checkbox" id="selectAllCategories" style="width: 20px; height: 20px; cursor: pointer;">
                        <span>Выбрать все категории (${this.categories.length})</span>
                    </label>
                    
                    <div style="max-height: 200px; overflow-y: auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px;">
                        ${this.categories.map((category, index) => `
                            <label style="display: flex; align-items: center; gap: 10px; padding: 8px; cursor: pointer; border-radius: 4px; transition: background 0.2s;" 
                                   onmouseover="this.style.background='#f3f4f6'" 
                                   onmouseout="this.style.background='transparent'">
                                <input type="checkbox" class="category-checkbox" value="${category.id}" style="width: 18px; height: 18px; cursor: pointer;">
                                <span style="flex: 1;">${category.name} (${category.code})</span>
                            </label>
                        `).join('')}
                    </div>
                </div>

                <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 25px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                    <button onclick="this.closest('.modal').remove()" 
                            style="padding: 10px 20px; background: #6b7280; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                        Отмена
                    </button>
                    <button id="confirmDeleteBtn" 
                            style="padding: 10px 20px; background: linear-gradient(135deg, #dc2626, #991b1b); color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                        <i class="fas fa-trash-alt"></i> Удалить выбранное
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Обработчики для "Выбрать все"
        const selectAllProducts = modal.querySelector('#selectAllProducts');
        const selectAllCategories = modal.querySelector('#selectAllCategories');
        const productCheckboxes = modal.querySelectorAll('.product-checkbox');
        const categoryCheckboxes = modal.querySelectorAll('.category-checkbox');

        selectAllProducts.addEventListener('change', (e) => {
            productCheckboxes.forEach(cb => cb.checked = e.target.checked);
        });

        selectAllCategories.addEventListener('change', (e) => {
            categoryCheckboxes.forEach(cb => cb.checked = e.target.checked);
        });

        // Обработчик подтверждения удаления
        modal.querySelector('#confirmDeleteBtn').addEventListener('click', () => {
            const selectedProductIds = Array.from(productCheckboxes)
                .filter(cb => cb.checked)
                .map(cb => cb.value);
            
            const selectedCategoryIds = Array.from(categoryCheckboxes)
                .filter(cb => cb.checked)
                .map(cb => cb.value);

            if (selectedProductIds.length === 0 && selectedCategoryIds.length === 0) {
                if (typeof showNotification === 'function') {
                    showNotification('❌ Выберите хотя бы один товар или категорию для удаления', 'error');
                } else {
                    alert('Выберите хотя бы один товар или категорию для удаления');
                }
                return;
            }

            // Финальное подтверждение
            const confirmText = `Вы уверены, что хотите удалить:\n\n` +
                `${selectedProductIds.length > 0 ? `• ${selectedProductIds.length} товар(ов)\n` : ''}` +
                `${selectedCategoryIds.length > 0 ? `• ${selectedCategoryIds.length} категорию(й)\n` : ''}\n\n` +
                `Это действие необратимо!`;

            if (!confirm(confirmText)) {
                return;
            }

            // Удаляем выбранные товары
            let deletedProductsCount = 0;
            if (selectedProductIds.length > 0) {
                this.products = this.products.filter(p => !selectedProductIds.includes(String(p.id)));
                deletedProductsCount = selectedProductIds.length;
            }

            // Удаляем выбранные категории и связанные подкатегории
            let deletedCategoriesCount = 0;
            if (selectedCategoryIds.length > 0) {
                const selectedCategoryCodes = this.categories
                    .filter(c => selectedCategoryIds.includes(String(c.id)))
                    .map(c => c.code);
                
                // Удаляем товары, связанные с удаляемыми категориями
                this.products = this.products.filter(p => 
                    !selectedCategoryCodes.includes(p.category)
                );

                // Удаляем подкатегории, связанные с удаляемыми категориями
                this.subcategories = this.subcategories.filter(sub => 
                    !selectedCategoryCodes.includes(sub.category_code)
                );

                // Удаляем категории
                this.categories = this.categories.filter(c => 
                    !selectedCategoryIds.includes(String(c.id))
                );
                
                deletedCategoriesCount = selectedCategoryIds.length;
            }

            // Сохраняем изменения
            this.saveProducts();
            this.saveCategories();
            this.saveSubcategories();

            // Синхронизируем с мобильным сайтом
            if (window.MobileSync) {
                try { 
                    window.MobileSync.publish('products', this.products);
                    window.MobileSync.publish('categories', this.categories);
                    window.MobileSync.publish('subcategories', this.subcategories);
                } catch (error) {
                    console.error('Ошибка синхронизации:', error);
                }
            }

            // Обновляем списки
            this.filteredProducts = [];
            this.searchQuery = '';
            this.renderProductsList();
            this.updateSearchStats();
            this.renderCategoriesList();
            this.renderSubcategoriesList();
            this.updateProductCategorySelect();
            this.updateProductSubcategorySelect();

            // Закрываем модальное окно
            modal.remove();

            // Показываем уведомление
            const message = [];
            if (deletedProductsCount > 0) {
                message.push(`товаров: ${deletedProductsCount}`);
            }
            if (deletedCategoriesCount > 0) {
                message.push(`категорий: ${deletedCategoriesCount}`);
            }

            if (typeof showNotification === 'function') {
                showNotification(`✅ Удалено ${message.join(', ')}`, 'success');
            } else {
                alert(`Успешно удалено ${message.join(', ')}`);
            }

        });

        // Закрытие по клику вне модального окна
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    /**
     * Удаление всех категорий
     */
    deleteAllCategories() {
        // Первое предупреждение
        const firstConfirm = confirm(
            '⚠️ ВНИМАНИЕ!\n\n' +
            'Вы собираетесь удалить ВСЕ категории и подкатегории из каталога.\n\n' +
            'Это действие:\n' +
            '• Удалит все категории и подкатегории без возможности восстановления\n' +
            '• Товары останутся, но потеряют связь с категориями\n' +
            '• Не затронет настройки сайта\n\n' +
            'Вы уверены, что хотите продолжить?'
        );

        if (!firstConfirm) {
            return;
        }

        // Второе подтверждение с указанием количества
        const categoryCount = this.categories.length;
        const subcategoryCount = this.subcategories.length;
        const secondConfirm = confirm(
            `⚠️ ФИНАЛЬНОЕ ПОДТВЕРЖДЕНИЕ\n\n` +
            `Будет удалено:\n` +
            `• Категорий: ${categoryCount}\n` +
            `• Подкатегорий: ${subcategoryCount}\n\n` +
            `Это действие НЕОБРАТИМО!\n\n` +
            `Введите "УДАЛИТЬ" в следующем окне для подтверждения.`
        );

        if (!secondConfirm) {
            return;
        }

        // Третье подтверждение с вводом текста
        const textConfirm = prompt(
            'Для подтверждения удаления всех категорий введите слово "УДАЛИТЬ" (заглавными буквами):'
        );

        if (textConfirm !== 'УДАЛИТЬ') {
            if (typeof showNotification === 'function') {
                showNotification('❌ Удаление отменено. Неверный текст подтверждения.', 'error');
            } else {
                alert('Удаление отменено. Неверный текст подтверждения.');
            }
            return;
        }

        // Удаляем все категории и подкатегории
        const deletedCategoriesCount = this.categories.length;
        const deletedSubcategoriesCount = this.subcategories.length;
        
        this.categories = [];
        this.subcategories = [];

        // Сохраняем изменения
        this.saveCategories();
        this.saveSubcategories();

        // Обновляем списки
        this.loadCategoriesTab();

        // Показываем уведомление
        if (typeof showNotification === 'function') {
            showNotification(`✅ Удалено категорий: ${deletedCategoriesCount}, подкатегорий: ${deletedSubcategoriesCount}`, 'success');
        } else {
            alert(`Успешно удалено категорий: ${deletedCategoriesCount}, подкатегорий: ${deletedSubcategoriesCount}`);
        }

    }

    /**
     * Показать диалог выборочного удаления категорий
     */
    showCategoryDeleteDialog() {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        modal.style.zIndex = '10000';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px; max-height: 90vh; overflow-y: auto; background-color: white; margin: 5% auto; padding: 20px; border-radius: 12px; width: 90%; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h2 style="margin: 0; color: #dc2626;">
                        <i class="fas fa-folder-minus"></i> Выборочное удаление категорий
                    </h2>
                    <button onclick="this.closest('.modal').remove()" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
                </div>
                
                <div style="margin-bottom: 20px; padding: 15px; background: #fef2f2; border-radius: 8px; border-left: 4px solid #dc2626;">
                    <p style="margin: 0; color: #991b1b; font-weight: 600;">
                        <i class="fas fa-exclamation-triangle"></i> Внимание! Это действие необратимо. При удалении категории все связанные подкатегории также будут удалены.
                    </p>
                </div>

                <div style="margin-bottom: 25px;">
                    <label style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px; cursor: pointer; font-size: 16px; font-weight: 600;">
                        <input type="checkbox" id="selectAllCategoriesDialog" style="width: 20px; height: 20px; cursor: pointer;">
                        <span>Выбрать все категории (${this.categories.length})</span>
                    </label>
                    
                    <div style="max-height: 400px; overflow-y: auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px;">
                        ${this.categories.map((category) => {
                            const subcategoriesCount = this.subcategories.filter(s => s.category_code === category.code).length;
                            return `
                                <label style="display: flex; align-items: center; gap: 10px; padding: 8px; cursor: pointer; border-radius: 4px; transition: background 0.2s;" 
                                       onmouseover="this.style.background='#f3f4f6'" 
                                       onmouseout="this.style.background='transparent'">
                                    <input type="checkbox" class="category-checkbox-dialog" value="${category.id}" style="width: 18px; height: 18px; cursor: pointer;">
                                    <span style="flex: 1;">
                                        <strong>${category.name}</strong> (${category.code})
                                        ${subcategoriesCount > 0 ? `<span style="color: #6b7280; font-size: 12px;">- ${subcategoriesCount} подкатегорий</span>` : ''}
                                    </span>
                                </label>
                            `;
                        }).join('')}
                    </div>
                </div>

                <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 25px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                    <button onclick="this.closest('.modal').remove()" 
                            style="padding: 10px 20px; background: #6b7280; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                        Отмена
                    </button>
                    <button id="confirmDeleteCategoriesBtn" 
                            style="padding: 10px 20px; background: linear-gradient(135deg, #dc2626, #991b1b); color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                        <i class="fas fa-trash-alt"></i> Удалить выбранные
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Обработчики для "Выбрать все"
        const selectAllCategories = modal.querySelector('#selectAllCategoriesDialog');
        const categoryCheckboxes = modal.querySelectorAll('.category-checkbox-dialog');

        selectAllCategories.addEventListener('change', (e) => {
            categoryCheckboxes.forEach(cb => cb.checked = e.target.checked);
        });

        // Обработчик подтверждения удаления
        modal.querySelector('#confirmDeleteCategoriesBtn').addEventListener('click', () => {
            const selectedCategoryIds = Array.from(categoryCheckboxes)
                .filter(cb => cb.checked)
                .map(cb => cb.value);

            if (selectedCategoryIds.length === 0) {
                alert('Выберите хотя бы одну категорию для удаления');
                return;
            }

            const confirmText = prompt(
                `Вы уверены, что хотите удалить ${selectedCategoryIds.length} категорий?\n\n` +
                `Введите "УДАЛИТЬ" для подтверждения:`
            );

            if (confirmText !== 'УДАЛИТЬ') {
                return;
            }

            // Удаляем выбранные категории и их подкатегории
            let deletedCategories = 0;
            let deletedSubcategories = 0;

            selectedCategoryIds.forEach(categoryId => {
                const category = this.categories.find(c => c.id == categoryId);
                if (category) {
                    // Удаляем все подкатегории этой категории
                    const subcategoriesToDelete = this.subcategories.filter(s => s.category_code === category.code);
                    deletedSubcategories += subcategoriesToDelete.length;
                    this.subcategories = this.subcategories.filter(s => s.category_code !== category.code);
                    
                    // Удаляем категорию
                    this.categories = this.categories.filter(c => c.id != categoryId);
                    deletedCategories++;
                }
            });

            // Сохраняем изменения
            this.saveCategories();
            this.saveSubcategories();

            // Обновляем списки
            this.loadCategoriesTab();
            this.loadProductsTab();

            // Закрываем модальное окно
            modal.remove();

            // Показываем уведомление
            if (typeof showNotification === 'function') {
                showNotification(`✅ Удалено категорий: ${deletedCategories}, подкатегорий: ${deletedSubcategories}`, 'success');
            } else {
                alert(`Успешно удалено категорий: ${deletedCategories}, подкатегорий: ${deletedSubcategories}`);
            }

        });
    }

    deleteCategory(id) {
        if (confirm('Вы уверены, что хотите удалить эту категорию? Все связанные подкатегории также будут удалены.')) {
            const category = this.categories.find(cat => cat.id === id);
            
            // Удаляем связанные подкатегории
            this.subcategories = this.subcategories.filter(sub => sub.category_code !== category?.code);
            
            // Удаляем категорию
            this.categories = this.categories.filter(cat => cat.id !== id);
            
            this.saveCategories();
            this.saveSubcategories();
            
            // Синхронизируем с мобильным сайтом
            if (window.MobileSync) {
                try { 
                    window.MobileSync.publish('categories', this.categories); 
                    window.MobileSync.publish('subcategories', this.subcategories); 
                } catch (error) {
                    console.error('Ошибка синхронизации категорий:', error);
                }
            }
            
            this.renderCategoriesList();
            this.renderSubcategoriesList();
            this.updateCategorySelect();
            this.showNotification('Категория и связанные подкатегории удалены', 'success');
        }
    }

    deleteSubcategory(id) {
        if (confirm('Вы уверены, что хотите удалить эту подкатегорию?')) {
            this.subcategories = this.subcategories.filter(sub => sub.id !== id);
            this.saveSubcategories();
            
            // Синхронизируем с мобильным сайтом
            if (window.MobileSync) {
                try { 
                    window.MobileSync.publish('subcategories', this.subcategories); 
                } catch (error) {
                    console.error('Ошибка синхронизации подкатегорий:', error);
                }
            }
            
            this.renderSubcategoriesList();
            this.showNotification('Подкатегория удалена', 'success');
        }
    }


    // Методы редактирования
    editProduct(id) {
        const product = this.products.find(p => p.id === id);
        
        if (!product) {
            this.showNotification('Товар не найден', 'error');
            return;
        }
        
        // Переключаемся на вкладку товаров, если мы не на ней
        if (this.currentTab !== 'products') {
            this.switchTab('products');
            // Ждем немного, чтобы форма успела загрузиться
            setTimeout(() => this.fillProductForm(product), 100);
        } else {
            this.fillProductForm(product);
        }
        
        // Прокручиваем к форме
        const form = document.getElementById('productForm');
        if (form) {
            form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
    
    fillProductForm(product) {
        // Заполняем форму данными товара
        document.getElementById('productName').value = product.name || '';
        document.getElementById('productPrice').value = product.price || '';
        document.getElementById('productSku').value = product.sku || '';
        document.getElementById('productStock').value = product.stock || product.quantity_in_stock || 0;
        document.getElementById('productDescription').value = product.description || '';
        
        // Обрабатываем изображение (URL с сервера, внешний URL или base64)
        const imageValue = product.image || product.image_url || '';
        if (imageValue) {
            // Проверяем, является ли это base64 изображением
            if (imageValue.startsWith('data:image/')) {
                // Это base64 - переключаемся на режим встраивания и показываем предпросмотр
                if (typeof window.toggleImageUploadMode === 'function') {
                    window.toggleImageUploadMode('file');
                }
                // Сохраняем base64 в глобальную переменную
                if (typeof window !== 'undefined') {
                    window.uploadedImageBase64 = imageValue;
                    // Показываем предпросмотр после небольшой задержки (чтобы форма успела переключиться)
                    setTimeout(() => {
                        if (typeof window.showImagePreview === 'function') {
                            window.showImagePreview(imageValue);
                        }
                    }, 100);
                }
            } else if (imageValue.includes('/photos/') || imageValue.includes('upload-photo.php')) {
                // Это URL с нашего сервера - используем режим сервера
                if (typeof window.toggleImageUploadMode === 'function') {
                    window.toggleImageUploadMode('server');
                }
                // Сохраняем URL как загруженный на сервер
                if (typeof window !== 'undefined') {
                    window.uploadedServerUrl = imageValue;
                    // Показываем предпросмотр после небольшой задержки
                    setTimeout(() => {
                        if (typeof window.showServerImagePreview === 'function') {
                            window.showServerImagePreview(imageValue);
                        }
                    }, 100);
                }
            } else {
                // Это внешний URL - используем режим URL
                if (typeof window.toggleImageUploadMode === 'function') {
                    window.toggleImageUploadMode('url');
                }
                const imageInput = document.getElementById('productImage');
                if (imageInput) {
                    imageInput.value = imageValue;
                }
            }
        }
        
        // Заполняем скидку (показываем поле только если есть скидка)
        const hasDiscountCheckbox = document.getElementById('productHasDiscount');
        const discountInput = document.getElementById('productDiscount');
        const discountWrapper = document.getElementById('discountFieldWrapper');
        const discount = product.discount || 0;
        
        if (hasDiscountCheckbox && discountWrapper) {
            if (discount > 0) {
                hasDiscountCheckbox.checked = true;
                discountWrapper.style.display = 'block';
                if (discountInput) {
                    discountInput.value = discount;
                }
            } else {
                hasDiscountCheckbox.checked = false;
                discountWrapper.style.display = 'none';
                if (discountInput) {
                    discountInput.value = '';
                }
            }
        }
        
        // Заполняем флаг популярного товара
        const popularInput = document.getElementById('productPopular');
        if (popularInput) {
            popularInput.checked = product.popular || false;
        }
        
        // Устанавливаем категорию
        const categorySelect = document.getElementById('productCategory');
        if (categorySelect) {
            categorySelect.value = product.category || '';
            // Обновляем подкатегории для выбранной категории
            this.updateProductSubcategorySelect();
        }
        
        // Устанавливаем подкатегорию после небольшой задержки (чтобы подкатегории успели загрузиться)
        setTimeout(() => {
            const subcategorySelect = document.getElementById('productSubcategory');
            if (subcategorySelect) {
                subcategorySelect.value = product.subcategory || '';
            }
        }, 100);
        
        // Устанавливаем режим редактирования
        this.editingProductId = product.id;
        
        // Меняем текст кнопки
        const submitButton = document.querySelector('#productForm button[type="submit"]');
        if (submitButton) {
            submitButton.innerHTML = '<i class="fas fa-save"></i> Сохранить изменения';
        }
        
    }
    
    resetProductForm() {
        // Сбрасываем форму
        const form = document.getElementById('productForm');
        if (form) {
            form.reset();
        }
        
        // Скрываем поле скидки
        const discountWrapper = document.getElementById('discountFieldWrapper');
        if (discountWrapper) {
            discountWrapper.style.display = 'none';
        }
        
        // Сбрасываем форму изображения
        if (typeof window.resetProductImageForm === 'function') {
            window.resetProductImageForm();
        }
        
        // Сбрасываем режим редактирования
        this.editingProductId = null;
        
        // Возвращаем текст кнопки
        const submitButton = document.querySelector('#productForm button[type="submit"]');
        if (submitButton) {
            submitButton.innerHTML = '<i class="fas fa-plus"></i> Добавить товар';
        }
        
        // Обновляем селекторы
        this.updateProductCategorySelect();
        this.updateProductSubcategorySelect();
    }

    editCategory(id) {
        this.showNotification('Функция редактирования категорий будет добавлена в следующей версии', 'warning');
    }

    editSubcategory(id) {
        this.showNotification('Функция редактирования подкатегорий будет добавлена в следующей версии', 'warning');
    }


    showNotification(message, type = 'success') {
        // Удаляем предыдущие уведомления
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());

        // Создаем новое уведомление
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        document.body.appendChild(notification);

        // Показываем уведомление
        setTimeout(() => notification.classList.add('show'), 100);

        // Скрываем уведомление через 3 секунды
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Методы для работы с политикой конфиденциальности
    loadPrivacyPolicySections() {
        try {
            const saved = JSON.parse(localStorage.getItem('privacyPolicySections') || '[]');
            
            if (saved.length === 0) {
                // Загружаем дефолтные разделы из текущего HTML
                this.loadDefaultPrivacyPolicySections();
            } else {
                this.privacyPolicySections = saved;
                this.renderPrivacyPolicySections();
            }
        } catch (error) {
            console.error('Ошибка загрузки разделов политики конфиденциальности:', error);
            this.loadDefaultPrivacyPolicySections();
        }
    }

    loadDefaultPrivacyPolicySections() {
        // Дефолтные разделы политики конфиденциальности
        this.privacyPolicySections = [
            {
                id: Date.now(),
                title: '1. Общие положения',
                content: 'Настоящая политика конфиденциальности описывает, как ООО "Дамакс" (далее - "Компания") собирает, использует и защищает информацию, которую вы предоставляете при использовании нашего сайта.\n\nРеквизиты компании:\nООО "Дамакс"\nИНН: [заполняется автоматически]\nОГРН: [заполняется автоматически]\nЮридический адрес: [заполняется автоматически]\nФактический адрес: [заполняется автоматически]\nТелефон: [заполняется автоматически]\nEmail: [заполняется автоматически]'
            },
            {
                id: Date.now() + 1,
                title: '2. Правовые основания обработки данных',
                content: 'Обработка персональных данных осуществляется на следующих правовых основаниях:\n\n- Согласие субъекта персональных данных на обработку\n- Заключение и исполнение договора\n- Выполнение требований законодательства РФ\n- Осуществление прав и законных интересов Компании'
            },
            {
                id: Date.now() + 2,
                title: '3. Собираемая информация',
                content: 'Мы собираем следующие виды информации:\n\n- Контактная информация (имя, email, телефон)\n- Информация о заказах и покупках\n- Данные об использовании сайта\n- Техническая информация о вашем устройстве\n- Адрес доставки и платежные данные'
            },
            {
                id: Date.now() + 3,
                title: '4. Использование информации',
                content: 'Собранная информация используется для:\n\n- Обработки и доставки заказов\n- Улучшения качества обслуживания\n- Отправки важных уведомлений\n- Персонализации вашего опыта\n- Выполнения требований законодательства'
            },
            {
                id: Date.now() + 4,
                title: '5. Сроки хранения данных',
                content: 'Персональные данные хранятся в течение следующих сроков:\n\n- Данные аккаунта - до момента удаления аккаунта\n- Данные заказов - [заполняется автоматически] лет (согласно требованиям законодательства)\n- Данные для маркетинговых целей - до отзыва согласия\n- Технические данные - до окончания сессии'
            },
            {
                id: Date.now() + 5,
                title: '6. Защита информации',
                content: 'Мы принимаем все необходимые меры для защиты вашей личной информации от несанкционированного доступа, изменения, раскрытия или уничтожения:\n\n- Использование защищенных серверов\n- Шифрование данных при передаче\n- Регулярное обновление систем безопасности\n- Ограничение доступа к персональным данным'
            },
            {
                id: Date.now() + 6,
                title: '7. Трансграничная передача данных',
                content: 'Мы не передаем персональные данные за пределы Российской Федерации, за исключением случаев, когда:\n\n- Это необходимо для выполнения договора\n- Имеется письменное согласие субъекта персональных данных\n- Это предусмотрено международными договорами РФ'
            },
            {
                id: Date.now() + 7,
                title: '8. Права пользователей',
                content: 'Вы имеете право:\n\n- Получить доступ к своим данным\n- Исправить неточные данные\n- Запросить удаление данных\n- Отозвать согласие на обработку\n- Ограничить обработку данных\n- Получить данные в структурированном виде'
            },
            {
                id: Date.now() + 8,
                title: '9. Порядок отзыва согласия',
                content: 'Для отзыва согласия на обработку персональных данных вы можете:\n\n- Отправить письменное заявление по адресу компании\n- Направить электронное письмо на адрес [заполняется автоматически]\n- Использовать форму в личном кабинете\n\nОтзыв согласия влечет прекращение обработки данных в течение [заполняется автоматически] дней.'
            },
            {
                id: Date.now() + 9,
                title: '10. Контактная информация',
                content: 'По всем вопросам, связанным с обработкой персональных данных, обращайтесь:\n\n- Email: [заполняется автоматически]\n- Телефон: [заполняется автоматически]\n- Адрес: [заполняется автоматически]'
            }
        ];
        
        this.renderPrivacyPolicySections();
    }

    renderPrivacyPolicySections() {
        const container = document.getElementById('privacyPolicySections');
        if (!container) return;

        container.innerHTML = '';

        this.privacyPolicySections.forEach((section, index) => {
            const sectionElement = document.createElement('div');
            sectionElement.className = 'privacy-section';
            sectionElement.dataset.sectionId = section.id;
            
            sectionElement.innerHTML = `
                <div class="privacy-section-header">
                    <div class="privacy-section-number">${index + 1}</div>
                    <input type="text" 
                           class="privacy-section-title-input" 
                           value="${this.escapeHtml(section.title)}" 
                           placeholder="Заголовок раздела"
                           data-section-id="${section.id}">
                    <div class="privacy-section-actions">
                        <button type="button" 
                                class="btn-move-section" 
                                onclick="movePrivacyPolicySection(${section.id}, 'up')"
                                ${index === 0 ? 'disabled' : ''}>
                            <i class="fas fa-arrow-up"></i>
                        </button>
                        <button type="button" 
                                class="btn-move-section" 
                                onclick="movePrivacyPolicySection(${section.id}, 'down')"
                                ${index === this.privacyPolicySections.length - 1 ? 'disabled' : ''}>
                            <i class="fas fa-arrow-down"></i>
                        </button>
                        <button type="button" 
                                class="btn-remove-section" 
                                onclick="removePrivacyPolicySection(${section.id})">
                            <i class="fas fa-trash"></i>
                            Удалить
                        </button>
                    </div>
                </div>
                <div class="privacy-section-content">
                    <textarea 
                        data-section-id="${section.id}"
                        placeholder="Введите текст раздела...">${this.escapeHtml(section.content)}</textarea>
                    <div class="help-text">
                        <i class="fas fa-lightbulb"></i>
                        <strong>Совет:</strong> Для создания списка начинайте каждую строку с дефиса "-". 
                        Для разделения абзацев используйте пустую строку.
                    </div>
                </div>
            `;
            
            container.appendChild(sectionElement);
        });
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    handlePrivacyPolicySubmit(e) {
        e.preventDefault();
        
        // Собираем данные из всех разделов
        const sections = [];
        const sectionElements = document.querySelectorAll('.privacy-section');
        
        sectionElements.forEach((element, index) => {
            const sectionId = element.dataset.sectionId;
            const titleInput = element.querySelector('.privacy-section-title-input');
            const contentTextarea = element.querySelector('textarea');
            
            if (titleInput && contentTextarea) {
                sections.push({
                    id: sectionId ? parseInt(sectionId) : Date.now() + index,
                    title: titleInput.value.trim() || `Раздел ${index + 1}`,
                    content: contentTextarea.value.trim()
                });
            }
        });

        if (sections.length === 0) {
            this.showNotification('Добавьте хотя бы один раздел', 'error');
            return;
        }

        // Сохраняем разделы
        this.privacyPolicySections = sections;
        localStorage.setItem('privacyPolicySections', JSON.stringify(sections));
        
        this.showNotification('Политика конфиденциальности успешно сохранена!', 'success');
    }

    addPrivacyPolicySection() {
        const newSection = {
            id: Date.now(),
            title: `Раздел ${this.privacyPolicySections.length + 1}`,
            content: ''
        };
        
        this.privacyPolicySections.push(newSection);
        this.renderPrivacyPolicySections();
        
        // Прокручиваем к новому разделу
        setTimeout(() => {
            const lastSection = document.querySelector(`[data-section-id="${newSection.id}"]`);
            if (lastSection) {
                lastSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                const titleInput = lastSection.querySelector('.privacy-section-title-input');
                if (titleInput) titleInput.focus();
            }
        }, 100);
    }

    removePrivacyPolicySection(sectionId) {
        if (confirm('Вы уверены, что хотите удалить этот раздел?')) {
            this.privacyPolicySections = this.privacyPolicySections.filter(s => s.id !== sectionId);
            this.renderPrivacyPolicySections();
            this.showNotification('Раздел удален', 'success');
        }
    }

    movePrivacyPolicySection(sectionId, direction) {
        const index = this.privacyPolicySections.findIndex(s => s.id === sectionId);
        if (index === -1) return;

        if (direction === 'up' && index > 0) {
            [this.privacyPolicySections[index - 1], this.privacyPolicySections[index]] = 
            [this.privacyPolicySections[index], this.privacyPolicySections[index - 1]];
        } else if (direction === 'down' && index < this.privacyPolicySections.length - 1) {
            [this.privacyPolicySections[index], this.privacyPolicySections[index + 1]] = 
            [this.privacyPolicySections[index + 1], this.privacyPolicySections[index]];
        }

        this.renderPrivacyPolicySections();
    }

    // Методы для работы со страницей "Доставка и оплата"
    loadDeliveryPaymentSections() {
        try {
            const saved = JSON.parse(localStorage.getItem('deliveryPaymentSections') || '[]');
            
            if (saved.length === 0) {
                this.loadDefaultDeliveryPaymentSections();
            } else {
                this.deliveryPaymentSections = saved;
                this.renderDeliveryPaymentSections();
            }
        } catch (error) {
            console.error('Ошибка загрузки разделов страницы "Доставка и оплата":', error);
            this.loadDefaultDeliveryPaymentSections();
        }
    }

    loadDefaultDeliveryPaymentSections() {
        this.deliveryPaymentSections = [
            {
                id: Date.now(),
                title: 'Способы доставки',
                content: 'ООО "ДАМАКС" предлагает несколько удобных способов доставки ваших заказов:\n\n- Курьерская доставка по Москве и Санкт-Петербургу (1-2 дня)\n- Доставка в пункты выдачи (2-4 дня)\n- Почтовую доставку по России (3-7 дней)\n\nЭкспресс-доставка (1-3 дня)\n\nДля удобства предлагаем Вам воспользоваться калькулятором стоимости доставки https://transportnye-kompanii.com/transport/\n\nУважаемый Покупатель, прошу обратить внимание, что расчет будет носить ориентировочный характер, это ознакомительная информация.'
            },
            {
                id: Date.now() + 1,
                title: 'Способы оплаты',
                content: 'Мы предлагаем следующие способы оплаты:\n\n- Банковской картой (Visa, MasterCard, МИР)\n- Наличными при получении заказа\n- Электронными кошельками (ЮMoney, QIWI, WebMoney)'
            }
        ];
        
        this.renderDeliveryPaymentSections();
    }

    renderDeliveryPaymentSections() {
        const container = document.getElementById('deliveryPaymentSections');
        if (!container) return;

        container.innerHTML = '';

        this.deliveryPaymentSections.forEach((section, index) => {
            const sectionElement = document.createElement('div');
            sectionElement.className = 'privacy-section';
            sectionElement.dataset.sectionId = section.id;
            
            sectionElement.innerHTML = `
                <div class="privacy-section-header">
                    <div class="privacy-section-number">${index + 1}</div>
                    <input type="text" 
                           class="privacy-section-title-input" 
                           value="${this.escapeHtml(section.title)}" 
                           placeholder="Заголовок раздела"
                           data-section-id="${section.id}">
                    <div class="privacy-section-actions">
                        <button type="button" 
                                class="btn-move-section" 
                                onclick="moveDeliveryPaymentSection(${section.id}, 'up')"
                                ${index === 0 ? 'disabled' : ''}>
                            <i class="fas fa-arrow-up"></i>
                        </button>
                        <button type="button" 
                                class="btn-move-section" 
                                onclick="moveDeliveryPaymentSection(${section.id}, 'down')"
                                ${index === this.deliveryPaymentSections.length - 1 ? 'disabled' : ''}>
                            <i class="fas fa-arrow-down"></i>
                        </button>
                        <button type="button" 
                                class="btn-remove-section" 
                                onclick="removeDeliveryPaymentSection(${section.id})">
                            <i class="fas fa-trash"></i>
                            Удалить
                        </button>
                    </div>
                </div>
                <div class="privacy-section-content">
                    <textarea 
                        data-section-id="${section.id}"
                        placeholder="Введите текст раздела...">${this.escapeHtml(section.content)}</textarea>
                    <div class="help-text">
                        <i class="fas fa-lightbulb"></i>
                        <strong>Совет:</strong> Для создания списка начинайте каждую строку с дефиса "-". 
                        Для разделения абзацев используйте пустую строку.
                    </div>
                </div>
            `;
            
            container.appendChild(sectionElement);
        });
    }

    handleDeliveryPaymentSubmit(e) {
        e.preventDefault();
        
        const sections = [];
        const sectionElements = document.querySelectorAll('#deliveryPaymentSections .privacy-section');
        
        sectionElements.forEach((element, index) => {
            const sectionId = element.dataset.sectionId;
            const titleInput = element.querySelector('.privacy-section-title-input');
            const contentTextarea = element.querySelector('textarea');
            
            if (titleInput && contentTextarea) {
                sections.push({
                    id: sectionId ? parseInt(sectionId) : Date.now() + index,
                    title: titleInput.value.trim() || `Раздел ${index + 1}`,
                    content: contentTextarea.value.trim()
                });
            }
        });

        if (sections.length === 0) {
            this.showNotification('Добавьте хотя бы один раздел', 'error');
            return;
        }

        this.deliveryPaymentSections = sections;
        localStorage.setItem('deliveryPaymentSections', JSON.stringify(sections));
        
        this.showNotification('Страница "Доставка и оплата" успешно сохранена!', 'success');
    }

    addDeliveryPaymentSection() {
        const newSection = {
            id: Date.now(),
            title: `Раздел ${this.deliveryPaymentSections.length + 1}`,
            content: ''
        };
        
        this.deliveryPaymentSections.push(newSection);
        this.renderDeliveryPaymentSections();
        
        setTimeout(() => {
            const lastSection = document.querySelector(`#deliveryPaymentSections [data-section-id="${newSection.id}"]`);
            if (lastSection) {
                lastSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                const titleInput = lastSection.querySelector('.privacy-section-title-input');
                if (titleInput) titleInput.focus();
            }
        }, 100);
    }

    removeDeliveryPaymentSection(sectionId) {
        if (confirm('Вы уверены, что хотите удалить этот раздел?')) {
            this.deliveryPaymentSections = this.deliveryPaymentSections.filter(s => s.id !== sectionId);
            this.renderDeliveryPaymentSections();
            this.showNotification('Раздел удален', 'success');
        }
    }

    moveDeliveryPaymentSection(sectionId, direction) {
        const index = this.deliveryPaymentSections.findIndex(s => s.id === sectionId);
        if (index === -1) return;

        if (direction === 'up' && index > 0) {
            [this.deliveryPaymentSections[index - 1], this.deliveryPaymentSections[index]] = 
            [this.deliveryPaymentSections[index], this.deliveryPaymentSections[index - 1]];
        } else if (direction === 'down' && index < this.deliveryPaymentSections.length - 1) {
            [this.deliveryPaymentSections[index], this.deliveryPaymentSections[index + 1]] = 
            [this.deliveryPaymentSections[index + 1], this.deliveryPaymentSections[index]];
        }

        this.renderDeliveryPaymentSections();
    }

    // Методы для работы со страницей "О компании"
    loadAboutCompanySections() {
        try {
            const saved = JSON.parse(localStorage.getItem('aboutCompanySections') || '[]');
            
            if (saved.length === 0) {
                this.loadDefaultAboutCompanySections();
            } else {
                this.aboutCompanySections = saved;
                this.renderAboutCompanySections();
            }
            
            // Загружаем настройки страницы
            this.loadAboutPageSettings();
        } catch (error) {
            console.error('Ошибка загрузки разделов страницы "О компании":', error);
            this.loadDefaultAboutCompanySections();
        }
    }

    loadAboutPageSettings() {
        try {
            const settings = JSON.parse(localStorage.getItem('aboutPageSettings') || '{}');
            
            // Устанавливаем значения в форму
            const subtitleInput = document.getElementById('about_page_subtitle');
            const showContactsCheckbox = document.getElementById('about_show_contacts');
            const showCompanyInfoCheckbox = document.getElementById('about_show_company_info');
            
            if (subtitleInput) {
                subtitleInput.value = settings.subtitle || 'Оригинальные запчасти для грузовых автомобилей';
            }
            
            if (showContactsCheckbox) {
                showContactsCheckbox.checked = settings.showContacts !== false;
            }
            
            if (showCompanyInfoCheckbox) {
                showCompanyInfoCheckbox.checked = settings.showCompanyInfo !== false;
            }
            
            // Загружаем реквизиты компании
            this.loadCompanyDetails();
            
        } catch (error) {
            console.error('Ошибка загрузки настроек страницы "О компании":', error);
        }
    }

    loadCompanyDetails() {
        try {
            const documentsSettings = JSON.parse(localStorage.getItem('documentsSettings') || '{}');
            
            // Заполняем поля реквизитов
            const companyNameInput = document.getElementById('about_company_name');
            const companyInnInput = document.getElementById('about_company_inn');
            const companyOgrnInput = document.getElementById('about_company_ogrn');
            const companyLegalAddressInput = document.getElementById('about_company_legal_address');
            
            if (companyNameInput) {
                companyNameInput.value = documentsSettings.company_name || '';
            }
            if (companyInnInput) {
                companyInnInput.value = documentsSettings.company_inn || '';
            }
            if (companyOgrnInput) {
                companyOgrnInput.value = documentsSettings.company_ogrn || '';
            }
            if (companyLegalAddressInput) {
                companyLegalAddressInput.value = documentsSettings.company_legal_address || '';
            }
            
        } catch (error) {
            console.error('Ошибка загрузки реквизитов компании:', error);
        }
    }

    saveCompanyDetails() {
        try {
            // Получаем текущие настройки документов
            const documentsSettings = JSON.parse(localStorage.getItem('documentsSettings') || '{}');
            
            // Обновляем реквизиты компании
            const companyNameInput = document.getElementById('about_company_name');
            const companyInnInput = document.getElementById('about_company_inn');
            const companyOgrnInput = document.getElementById('about_company_ogrn');
            const companyLegalAddressInput = document.getElementById('about_company_legal_address');
            
            if (companyNameInput) {
                documentsSettings.company_name = companyNameInput.value.trim();
            }
            if (companyInnInput) {
                documentsSettings.company_inn = companyInnInput.value.trim();
            }
            if (companyOgrnInput) {
                documentsSettings.company_ogrn = companyOgrnInput.value.trim();
            }
            if (companyLegalAddressInput) {
                documentsSettings.company_legal_address = companyLegalAddressInput.value.trim();
            }
            
            // Сохраняем обновленные настройки
            localStorage.setItem('documentsSettings', JSON.stringify(documentsSettings));
            
            this.showNotification('Реквизиты компании успешно сохранены!', 'success');
        } catch (error) {
            console.error('Ошибка сохранения реквизитов компании:', error);
            this.showNotification('Ошибка при сохранении реквизитов', 'error');
        }
    }

    saveAboutPageSettings() {
        const settings = {
            subtitle: document.getElementById('about_page_subtitle')?.value || '',
            showContacts: document.getElementById('about_show_contacts')?.checked !== false,
            showCompanyInfo: document.getElementById('about_show_company_info')?.checked !== false
        };
        
        localStorage.setItem('aboutPageSettings', JSON.stringify(settings));
        this.showNotification('Настройки страницы "О компании" сохранены!', 'success');
    }

    loadDefaultAboutCompanySections() {
        this.aboutCompanySections = [
            {
                id: Date.now(),
                title: 'О компании',
                content: 'Компания ООО «ДАМАКС» предлагает Вам только оригинальные запасные части для грузовых автомобилей. В коммерческом предложении представлены позиции в наличии, с отгрузкой в течение 1 рабочего дня. Также готовы найти и отгрузить любые позиции завода-изготовителя ПАО «КАМАЗ» по выгодным ценам.'
            },
            {
                id: Date.now() + 1,
                title: 'Наши преимущества',
                content: '- Оригинальные запчасти: Только оригинальные запасные части для грузовых автомобилей\n- Быстрая отгрузка: Отгрузка в течение 1 рабочего дня для позиций в наличии\n- Запчасти КАМАЗ: Любые позиции завода-изготовителя ПАО «КАМАЗ» по выгодным ценам'
            },
            {
                id: Date.now() + 2,
                title: 'Заключение',
                content: 'Ждем обратную связь и надеемся на долгосрочное и взаимовыгодное сотрудничество!'
            }
        ];
        
        this.renderAboutCompanySections();
    }

    renderAboutCompanySections() {
        const container = document.getElementById('aboutCompanySections');
        if (!container) return;

        container.innerHTML = '';

        this.aboutCompanySections.forEach((section, index) => {
            const sectionElement = document.createElement('div');
            sectionElement.className = 'privacy-section';
            sectionElement.dataset.sectionId = section.id;
            
            sectionElement.innerHTML = `
                <div class="privacy-section-header">
                    <div class="privacy-section-number">${index + 1}</div>
                    <input type="text" 
                           class="privacy-section-title-input" 
                           value="${this.escapeHtml(section.title)}" 
                           placeholder="Заголовок раздела"
                           data-section-id="${section.id}">
                    <div class="privacy-section-actions">
                        <button type="button" 
                                class="btn-move-section" 
                                onclick="moveAboutCompanySection(${section.id}, 'up')"
                                ${index === 0 ? 'disabled' : ''}>
                            <i class="fas fa-arrow-up"></i>
                        </button>
                        <button type="button" 
                                class="btn-move-section" 
                                onclick="moveAboutCompanySection(${section.id}, 'down')"
                                ${index === this.aboutCompanySections.length - 1 ? 'disabled' : ''}>
                            <i class="fas fa-arrow-down"></i>
                        </button>
                        <button type="button" 
                                class="btn-remove-section" 
                                onclick="removeAboutCompanySection(${section.id})">
                            <i class="fas fa-trash"></i>
                            Удалить
                        </button>
                    </div>
                </div>
                <div class="privacy-section-content">
                    <textarea 
                        data-section-id="${section.id}"
                        placeholder="Введите текст раздела...">${this.escapeHtml(section.content)}</textarea>
                    <div class="help-text">
                        <i class="fas fa-lightbulb"></i>
                        <strong>Совет:</strong> Для создания списка начинайте каждую строку с дефиса "-". 
                        Для разделения абзацев используйте пустую строку.
                    </div>
                </div>
            `;
            
            container.appendChild(sectionElement);
        });
    }

    handleAboutCompanySubmit(e) {
        e.preventDefault();
        
        const sections = [];
        const sectionElements = document.querySelectorAll('#aboutCompanySections .privacy-section');
        
        sectionElements.forEach((element, index) => {
            const sectionId = element.dataset.sectionId;
            const titleInput = element.querySelector('.privacy-section-title-input');
            const contentTextarea = element.querySelector('textarea');
            
            if (titleInput && contentTextarea) {
                sections.push({
                    id: sectionId ? parseInt(sectionId) : Date.now() + index,
                    title: titleInput.value.trim() || `Раздел ${index + 1}`,
                    content: contentTextarea.value.trim()
                });
            }
        });

        if (sections.length === 0) {
            this.showNotification('Добавьте хотя бы один раздел', 'error');
            return;
        }

        this.aboutCompanySections = sections;
        localStorage.setItem('aboutCompanySections', JSON.stringify(sections));
        
        this.showNotification('Страница "О компании" успешно сохранена!', 'success');
    }

    addAboutCompanySection() {
        const newSection = {
            id: Date.now(),
            title: `Раздел ${this.aboutCompanySections.length + 1}`,
            content: ''
        };
        
        this.aboutCompanySections.push(newSection);
        this.renderAboutCompanySections();
        
        setTimeout(() => {
            const lastSection = document.querySelector(`#aboutCompanySections [data-section-id="${newSection.id}"]`);
            if (lastSection) {
                lastSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                const titleInput = lastSection.querySelector('.privacy-section-title-input');
                if (titleInput) titleInput.focus();
            }
        }, 100);
    }

    // Методы для работы со страницей "Наши преимущества"
    loadAdvantagesSections() {
        try {
            const saved = JSON.parse(localStorage.getItem('advantagesSections') || '[]');
            
            if (saved.length === 0) {
                this.loadDefaultAdvantagesSections();
            } else {
                this.advantagesSections = saved;
                this.renderAdvantagesSections();
            }
        } catch (error) {
            console.error('Ошибка загрузки преимуществ:', error);
            this.loadDefaultAdvantagesSections();
        }
    }

    loadDefaultAdvantagesSections() {
        this.advantagesSections = [
            {
                id: 1,
                title: 'Оригинальные запчасти',
                icon: 'fas fa-check-circle',
                content: 'Мы поставляем только сертифицированные и оригинальные комплектующие напрямую от заводов-изготовителей.'
            },
            {
                id: 2,
                title: 'Быстрая доставка',
                icon: 'fas fa-truck-loading',
                content: 'Собственная логистика и наличие на складе позволяют нам отгружать заказы в день оформления.'
            },
            {
                id: 3,
                title: 'Гибкие цены',
                icon: 'fas fa-percentage',
                content: 'Для постоянных клиентов и оптовых покупателей действует система скидок и специальные условия оплаты.'
            }
        ];
        this.renderAdvantagesSections();
    }

    // Синхронизирует текущие значения из полей ввода в массив advantagesSections
    syncAdvantagesFromInputs() {
        const sectionElements = document.querySelectorAll('#advantagesSections .privacy-section');
        
        sectionElements.forEach((element) => {
            const sectionId = parseInt(element.dataset.sectionId);
            const section = this.advantagesSections.find(s => s.id === sectionId);
            
            if (section) {
                const iconInput = element.querySelector('.advantage-icon-input');
                const titleInput = element.querySelector('.advantage-title-input');
                const contentTextarea = element.querySelector('textarea');
                
                if (iconInput) section.icon = iconInput.value.trim();
                if (titleInput) section.title = titleInput.value.trim();
                if (contentTextarea) section.content = contentTextarea.value.trim();
            }
        });
    }

    renderAdvantagesSections() {
        const container = document.getElementById('advantagesSections');
        if (!container) return;

        container.innerHTML = '';
        
        this.advantagesSections.forEach((section, index) => {
            const sectionElement = document.createElement('div');
            sectionElement.className = 'privacy-section';
            sectionElement.dataset.sectionId = section.id;
            
            sectionElement.innerHTML = `
                <div class="privacy-section-header">
                    <div class="privacy-section-number">${index + 1}</div>
                    <div style="display: flex; flex-direction: column; flex: 1; gap: 10px; margin: 0 15px;">
                        <input type="text" class="advantage-icon-input" value="${section.icon || 'fas fa-star'}" placeholder="Иконка (fas fa-star)">
                        <input type="text" class="advantage-title-input" value="${section.title}" placeholder="Заголовок преимущества">
                    </div>
                    <div class="privacy-section-actions">
                        <button type="button" class="btn-move-section" onclick="moveAdvantagesSection(${section.id}, 'up')" ${index === 0 ? 'disabled' : ''}>
                            <i class="fas fa-arrow-up"></i>
                        </button>
                        <button type="button" class="btn-move-section" onclick="moveAdvantagesSection(${section.id}, 'down')" ${index === this.advantagesSections.length - 1 ? 'disabled' : ''}>
                            <i class="fas fa-arrow-down"></i>
                        </button>
                        <button type="button" class="btn-remove-section" onclick="removeAdvantagesSection(${section.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="privacy-section-content">
                    <textarea placeholder="Описание преимущества...">${section.content}</textarea>
                </div>
            `;
            
            container.appendChild(sectionElement);
        });
    }

    handleAdvantagesSubmit(e) {
        e.preventDefault();
        
        const sections = [];
        const sectionElements = document.querySelectorAll('#advantagesSections .privacy-section');

        sectionElements.forEach((element, index) => {
            const sectionId = element.dataset.sectionId;
            const iconInput = element.querySelector('.advantage-icon-input');
            const titleInput = element.querySelector('.advantage-title-input');
            const contentTextarea = element.querySelector('textarea');
            
            if (titleInput && contentTextarea) {
                sections.push({
                    id: sectionId ? parseInt(sectionId) : Date.now() + index,
                    icon: iconInput ? iconInput.value.trim() : 'fas fa-star',
                    title: titleInput.value.trim() || `Преимущество ${index + 1}`,
                    content: contentTextarea.value.trim()
                });
            }
        });

        if (sections.length === 0) {
            this.showNotification('Добавьте хотя бы одно преимущество', 'error');
            return;
        }

        this.advantagesSections = sections;
        localStorage.setItem('advantagesSections', JSON.stringify(sections));
        
        this.showNotification('Преимущества успешно сохранены!', 'success');
    }

    addAdvantagesSection() {
        const newSection = {
            id: Date.now(),
            title: `Преимущество ${this.advantagesSections.length + 1}`,
            icon: 'fas fa-star',
            content: ''
        };
        
        this.advantagesSections.push(newSection);
        this.renderAdvantagesSections();
    }

    removeAdvantagesSection(sectionId) {
        if (confirm('Вы уверены, что хотите удалить это преимущество?')) {
            // Сначала синхронизируем текущие значения из полей
            this.syncAdvantagesFromInputs();
            // Удаляем секцию
            this.advantagesSections = this.advantagesSections.filter(s => s.id !== sectionId);
            // Сохраняем в localStorage
            localStorage.setItem('advantagesSections', JSON.stringify(this.advantagesSections));
            // Перерисовываем
            this.renderAdvantagesSections();
        }
    }

    moveAdvantagesSection(sectionId, direction) {
        // Сначала синхронизируем текущие значения из полей
        this.syncAdvantagesFromInputs();
        
        const index = this.advantagesSections.findIndex(s => s.id === sectionId);
        if (index === -1) return;

        if (direction === 'up' && index > 0) {
            [this.advantagesSections[index - 1], this.advantagesSections[index]] = 
            [this.advantagesSections[index], this.advantagesSections[index - 1]];
        } else if (direction === 'down' && index < this.advantagesSections.length - 1) {
            [this.advantagesSections[index], this.advantagesSections[index + 1]] = 
            [this.advantagesSections[index + 1], this.advantagesSections[index]];
        }

        // Сохраняем изменения в localStorage
        localStorage.setItem('advantagesSections', JSON.stringify(this.advantagesSections));
        this.renderAdvantagesSections();
    }

    // ============================================
    // МЕТОДЫ ДЛЯ РАБОТЫ С ИНФОРМАЦИОННОЙ ПАНЕЛЬЮ
    // ============================================

    handleInfoPanelSubmit(e) {
        e.preventDefault();
        
        // Собираем данные из формы
        const infoPanelData = {
            contacts: {
                title: document.getElementById('info_contacts_title')?.value || 'Контакты',
                icon: document.getElementById('info_contacts_icon')?.value || 'fas fa-phone-alt',
                phone_label: document.getElementById('info_contacts_phone_label')?.value || 'Телефон',
                phone: document.getElementById('info_contacts_phone')?.value || '',
                telegram_label: document.getElementById('info_contacts_telegram_label')?.value || 'Telegram',
                telegram: document.getElementById('info_contacts_telegram')?.value || '',
                email_label: document.getElementById('info_contacts_email_label')?.value || 'Email',
                email: document.getElementById('info_contacts_email')?.value || ''
            },
            delivery: {
                title: document.getElementById('info_delivery_title')?.value || 'Доставка',
                icon: document.getElementById('info_delivery_icon')?.value || 'fas fa-truck',
                city_label: document.getElementById('info_delivery_city_label')?.value || 'По городу',
                city: document.getElementById('info_delivery_city')?.value || '',
                russia_label: document.getElementById('info_delivery_russia_label')?.value || 'По России',
                russia: document.getElementById('info_delivery_russia')?.value || '',
                pickup_label: document.getElementById('info_delivery_pickup_label')?.value || 'Самовывоз',
                pickup: document.getElementById('info_delivery_pickup')?.value || ''
            },
            schedule: {
                title: document.getElementById('info_schedule_title')?.value || 'График работы',
                icon: document.getElementById('info_schedule_icon')?.value || 'fas fa-clock',
                weekdays_label: document.getElementById('info_schedule_weekdays_label')?.value || 'Пн-Пт',
                weekdays: document.getElementById('info_schedule_weekdays')?.value || '',
                weekend_label: document.getElementById('info_schedule_weekend_label')?.value || 'Сб-Вс',
                weekend: document.getElementById('info_schedule_weekend')?.value || '',
                address_label: document.getElementById('info_schedule_address_label')?.value || 'Адрес',
                address: document.getElementById('info_schedule_address')?.value || ''
            },
            map: {
                embed: document.getElementById('info_map_embed')?.value || '',
                url: document.getElementById('info_map_url')?.value || ''
            }
        };

        // Сохраняем в localStorage
        localStorage.setItem('infoPanelData', JSON.stringify(infoPanelData));
        
        // Обновляем информационную панель на главной странице
        this.updateInfoPanelOnMainPage(infoPanelData);
        
        this.showNotification('Информационная панель успешно сохранена!', 'success');
    }

    loadInfoPanelData() {
        try {
            const saved = localStorage.getItem('infoPanelData');
            if (!saved) return;
            
            const data = JSON.parse(saved);
            
            // Загружаем данные контактов
            if (data.contacts) {
                document.getElementById('info_contacts_title').value = data.contacts.title || 'Контакты';
                document.getElementById('info_contacts_icon').value = data.contacts.icon || 'fas fa-phone-alt';
                document.getElementById('info_contacts_phone_label').value = data.contacts.phone_label || 'Телефон';
                document.getElementById('info_contacts_phone').value = data.contacts.phone || '';
                document.getElementById('info_contacts_telegram_label').value = data.contacts.telegram_label || 'Telegram';
                document.getElementById('info_contacts_telegram').value = data.contacts.telegram || '';
                document.getElementById('info_contacts_email_label').value = data.contacts.email_label || 'Email';
                document.getElementById('info_contacts_email').value = data.contacts.email || '';
            }
            
            // Загружаем данные доставки
            if (data.delivery) {
                document.getElementById('info_delivery_title').value = data.delivery.title || 'Доставка';
                document.getElementById('info_delivery_icon').value = data.delivery.icon || 'fas fa-truck';
                document.getElementById('info_delivery_city_label').value = data.delivery.city_label || 'По городу';
                document.getElementById('info_delivery_city').value = data.delivery.city || '';
                document.getElementById('info_delivery_russia_label').value = data.delivery.russia_label || 'По России';
                document.getElementById('info_delivery_russia').value = data.delivery.russia || '';
                document.getElementById('info_delivery_pickup_label').value = data.delivery.pickup_label || 'Самовывоз';
                document.getElementById('info_delivery_pickup').value = data.delivery.pickup || '';
            }
            
            // Загружаем данные графика работы
            if (data.schedule) {
                document.getElementById('info_schedule_title').value = data.schedule.title || 'График работы';
                document.getElementById('info_schedule_icon').value = data.schedule.icon || 'fas fa-clock';
                document.getElementById('info_schedule_weekdays_label').value = data.schedule.weekdays_label || 'Пн-Пт';
                document.getElementById('info_schedule_weekdays').value = data.schedule.weekdays || '';
                document.getElementById('info_schedule_weekend_label').value = data.schedule.weekend_label || 'Сб-Вс';
                document.getElementById('info_schedule_weekend').value = data.schedule.weekend || '';
                document.getElementById('info_schedule_address_label').value = data.schedule.address_label || 'Адрес';
                document.getElementById('info_schedule_address').value = data.schedule.address || '';
            }
            
            // Загружаем данные карты
            if (data.map) {
                document.getElementById('info_map_embed').value = data.map.embed || '';
                document.getElementById('info_map_url').value = data.map.url || '';
            }
            
        } catch (error) {
            console.error('Ошибка загрузки данных информационной панели:', error);
        }
    }

    updateInfoPanelOnMainPage(data) {
        // Эта функция будет вызвана из desktop.js для обновления информационной панели
        // Пока просто сохраняем данные, а обновление будет происходить при перезагрузке страницы
    }

    removeAboutCompanySection(sectionId) {
        if (confirm('Вы уверены, что хотите удалить этот раздел?')) {
            this.aboutCompanySections = this.aboutCompanySections.filter(s => s.id !== sectionId);
            this.renderAboutCompanySections();
            this.showNotification('Раздел удален', 'success');
        }
    }

    moveAboutCompanySection(sectionId, direction) {
        const index = this.aboutCompanySections.findIndex(s => s.id === sectionId);
        if (index === -1) return;

        if (direction === 'up' && index > 0) {
            [this.aboutCompanySections[index - 1], this.aboutCompanySections[index]] = 
            [this.aboutCompanySections[index], this.aboutCompanySections[index - 1]];
        } else if (direction === 'down' && index < this.aboutCompanySections.length - 1) {
            [this.aboutCompanySections[index], this.aboutCompanySections[index + 1]] = 
            [this.aboutCompanySections[index + 1], this.aboutCompanySections[index]];
        }

        this.renderAboutCompanySections();
    }

    // ===== ИМПОРТ ТОВАРОВ ИЗ EXCEL !Временное решение! =====

    /**
     * Скачивание шаблона Excel файла
     */
    downloadExcelTemplate() {
        
        // ===== ФОРМАТ 1: С ЗАГОЛОВКАМИ (полный) =====
        const templateDataFull = [
            {
                'Название': 'Пример товара 1',
                'Артикул': 'ART-001',
                'Цена': 1500,
                'Количество': 10,
                'Описание': 'Описание товара',
                'Категория': 'Электроника',
                'Подкатегория': 'Смартфоны',
                'Изображение': 'https://example.com/image.jpg',
                'Скидка': 10,
                'Популярный': 'да'
            },
            {
                'Название': 'Пример товара 2',
                'Артикул': 'ART-002',
                'Цена': 2500,
                'Количество': 5,
                'Описание': 'Описание второго товара',
                'Категория': 'Одежда',
                'Подкатегория': '',
                'Изображение': '',
                'Скидка': 0,
                'Популярный': 'нет'
            }
        ];

        // ===== ФОРМАТ 2: С РАСШИРЕННЫМИ ЗАГОЛОВКАМИ =====
        const templateDataExtended = [
            {
                'Название товара': 'Диск сцепления DAF CF75, CF85, XF95, XF105 (430MMGTZ 2"-10N)',
                'Артикул': '3,767',
                'Цена': '10,000.0 ₽',
                'Количество в наличии': 14,
                'Категория': 'Сцепление'
            },
            {
                'Название товара': 'Турбокомпрессор VOLVO FH/FM/FH16S151 / ZF',
                'Артикул': '0501 208 795',
                'Цена': '3,500.0 ₽',
                'Количество в наличии': 2,
                'Категория': 'Датчики'
            },
            {
                'Название товара': 'Маховик для двигателя WP6NG WP7NG G260E51 / Weichai',
                'Артикул': '1001169941',
                'Цена': '18,000.0 ₽',
                'Количество в наличии': 2,
                'Категория': 'Двигатель Weichai'
            }
        ];

        // ===== ФОРМАТ 3: УПРОЩЕННЫЙ (по порядку колонок) =====
        // Название - Артикул - Цена - Количество - Категория
        const templateDataSimple = [
            ['Смартфон Samsung Galaxy S21', 'SM-G991', '45,000₽', '15', 'Электроника'],
            ['Ноутбук ASUS ROG', 'ROG-STR-15', '120,500₽', '8', 'Компьютеры'],
            ['Наушники Sony WH-1000XM4', 'WH-1000XM4', '25,000₽', '20', 'Аксессуары'],
            ['Джинсы Levi\'s 501', 'LEV-501-BLU', '8,500₽', '50', 'Одежда'],
            ['Кроссовки Nike Air Max', 'AIR-MAX-270', '12,000₽', '30', 'Обувь']
        ];

        // Создаем рабочую книгу
        const wb = XLSX.utils.book_new();
        
        // ===== Лист 1: Полный формат =====
        const ws1 = XLSX.utils.json_to_sheet(templateDataFull);
        ws1['!cols'] = [
            { wch: 30 }, // Название
            { wch: 15 }, // Артикул
            { wch: 10 }, // Цена
            { wch: 12 }, // Количество
            { wch: 40 }, // Описание
            { wch: 20 }, // Категория
            { wch: 20 }, // Подкатегория
            { wch: 40 }, // Изображение
            { wch: 10 }, // Скидка
            { wch: 12 }  // Популярный
        ];
        XLSX.utils.book_append_sheet(wb, ws1, 'Полный формат');

        // ===== Лист 2: Формат с расширенными заголовками =====
        const ws2 = XLSX.utils.json_to_sheet(templateDataExtended);
        ws2['!cols'] = [
            { wch: 60 }, // Название товара
            { wch: 18 }, // Артикул
            { wch: 15 }, // Цена
            { wch: 20 }, // Количество в наличии
            { wch: 25 }  // Категория
        ];
        XLSX.utils.book_append_sheet(wb, ws2, 'Расширенные заголовки');

        // ===== Лист 3: Упрощенный формат =====
        const ws3 = XLSX.utils.aoa_to_sheet(templateDataSimple);
        ws3['!cols'] = [
            { wch: 35 }, // Название
            { wch: 18 }, // Артикул
            { wch: 15 }, // Цена
            { wch: 12 }, // Количество
            { wch: 20 }  // Категория
        ];
        XLSX.utils.book_append_sheet(wb, ws3, 'Упрощенный формат');

        // ===== Лист 4: Инструкция =====
        const instructions = [
            ['ИНСТРУКЦИЯ ПО ИМПОРТУ ТОВАРОВ'],
            [''],
            ['Система поддерживает 3 формата импорта:'],
            [''],
            ['ФОРМАТ 1: ПОЛНЫЙ (с заголовками)'],
            ['• Первая строка содержит названия колонок: Название, Артикул, Цена и т.д.'],
            ['• Обязательные колонки: Название, Цена'],
            ['• Опциональные: Артикул, Количество, Категория, Подкатегория, Описание, Изображение, Скидка, Популярный'],
            ['• См. лист "Полный формат"'],
            [''],
            ['ФОРМАТ 2: С РАСШИРЕННЫМИ ЗАГОЛОВКАМИ'],
            ['• Использует более подробные названия колонок:'],
            ['  - "Название товара" вместо "Название"'],
            ['  - "Количество в наличии" вместо "Количество"'],
            ['• Поддерживает формат цен: 10,000.0 ₽ (с запятой и точкой)'],
            ['• Подходит для каталогов запчастей и детальных прайс-листов'],
            ['• См. лист "Расширенные заголовки"'],
            [''],
            ['ФОРМАТ 3: УПРОЩЕННЫЙ (без заголовков)'],
            ['• Данные расположены по порядку колонок (слева направо):'],
            ['  1. Название товара (обязательно)'],
            ['  2. Артикул (может содержать спецсимволы, пробелы)'],
            ['  3. Цена (поддерживает форматы: 10,000₽ или 10000 или 10 000)'],
            ['  4. Количество в наличии'],
            ['  5. Категория'],
            ['  6. Подкатегория (опционально)'],
            ['  7. Описание (опционально)'],
            ['  8. URL изображения (опционально)'],
            ['• См. лист "Упрощенный формат"'],
            [''],
            ['ПРИМЕРЫ ФОРМАТОВ ЦЕН:'],
            ['• 10,000₽ - с запятой как разделитель тысяч'],
            ['• 10,000.0 ₽ - комбинированный (запятая+точка+пробел)'],
            ['• 10000 - простое число'],
            ['• 10 000 - с пробелом'],
            ['• 10.50 - с копейками'],
            [''],
            ['АРТИКУЛЫ:'],
            ['• Поддерживаются любые символы: цифры, буквы, дефисы, точки, запятые, пробелы'],
            ['• Примеры: "SM-G991", "ART.001", "3,767", "ROG/STR-15"'],
            [''],
            ['РЕКОМЕНДАЦИИ:'],
            ['• До 500 товаров: импорт ~30 секунд'],
            ['• 500-1000 товаров: импорт ~1-2 минуты'],
            ['• 1000-3000 товаров: импорт 3-5 минут'],
            ['• Более 3000 товаров: импортируйте порциями по 1000-2000 товаров'],
            [''],
            ['ВАЖНО:'],
            ['• Удалите этот лист "Инструкция" перед импортом'],
            ['• Используйте любой из форматов: все 3 поддерживаются автоматически'],
            ['• Система сама определит формат вашего файла']
        ];
        
        const ws4 = XLSX.utils.aoa_to_sheet(instructions);
        ws4['!cols'] = [{ wch: 100 }];
        XLSX.utils.book_append_sheet(wb, ws4, 'Инструкция');

        // Скачиваем файл
        XLSX.writeFile(wb, 'шаблон_импорта_товаров.xlsx');

        if (typeof showNotification === 'function') {
            showNotification('✅ Шаблон Excel с тремя форматами скачан', 'success');
        }

    }

    /**
     * Экспорт товаров в Excel
     */
    exportProductsToExcel() {
        
        if (!this.products || this.products.length === 0) {
            this.showNotification('Нет товаров для экспорта', 'error');
            return;
        }

        // Функция для обрезки текста до максимальной длины Excel (32767 символов)
        const truncateText = (text, maxLength = 32767) => {
            if (!text) return '';
            const str = String(text);
            // Не обрезаем base64 изображения - они будут заменены на метку
            if (str.startsWith('data:image/')) {
                return '[Base64 изображение]';
            }
            return str.length > maxLength ? str.substring(0, maxLength) : str;
        };

        // Подготавливаем данные для экспорта
        const exportData = this.products.map(product => {
            // Находим названия категории и подкатегории
            const category = this.categories.find(cat => cat.code === product.category);
            const subcategory = this.subcategories.find(sub => sub.code === product.subcategory);
            
            // Обрабатываем изображение отдельно
            const imageValue = product.image || product.image_url || '';
            let imageExport = '';
            if (imageValue) {
                if (String(imageValue).startsWith('data:image/')) {
                    // Base64 изображение - не экспортируем (слишком длинное для Excel)
                    // Оставляем пустым, при импорте сохранится старое изображение
                    imageExport = '';
                } else {
                    // Обычный URL - обрезаем если нужно
                    imageExport = truncateText(imageValue);
                }
            }
            
            return {
                'ID': product.id || '',
                'Название': truncateText(product.name || product.title || ''),
                'Артикул': truncateText(product.sku || ''),
                'Цена': product.price || 0,
                'Количество': product.stock || product.quantity_in_stock || 0,
                'Категория': truncateText(category ? category.name : (product.category || '')),
                'Подкатегория': truncateText(subcategory ? subcategory.name : (product.subcategory || '')),
                'Описание': truncateText(product.description || ''),
                'Изображение': imageExport,
                'Скидка': product.discount || 0,
                'Популярный': product.popular ? 'да' : 'нет'
            };
        });

        // Создаем рабочую книгу
        const wb = XLSX.utils.book_new();
        
        // Создаем лист с данными
        const ws = XLSX.utils.json_to_sheet(exportData);
        
        // Настраиваем ширину колонок
        ws['!cols'] = [
            { wch: 15 }, // ID
            { wch: 40 }, // Название
            { wch: 20 }, // Артикул
            { wch: 12 }, // Цена
            { wch: 12 }, // Количество
            { wch: 25 }, // Категория
            { wch: 25 }, // Подкатегория
            { wch: 50 }, // Описание
            { wch: 50 }, // Изображение
            { wch: 10 }, // Скидка
            { wch: 12 }  // Популярный
        ];
        
        XLSX.utils.book_append_sheet(wb, ws, 'Товары');

        // Генерируем файл и скачиваем
        const fileName = `catalog_products_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(wb, fileName);
        
        this.showNotification(`✅ Экспортировано ${this.products.length} товаров`, 'success');
    }

    /**
     * Обработка импорта товаров из Excel
     */
    async handleExcelImport(event) {
        const file = event.target.files[0];
        if (!file) return;


        // Проверка типа файла
        if (!file.name.match(/\.(xlsx|xls)$/)) {
            if (typeof showNotification === 'function') {
                showNotification('❌ Пожалуйста, выберите Excel файл (.xlsx или .xls)', 'error');
            }
            event.target.value = ''; // Сбрасываем input
            return;
        }

        // Предупреждение для больших файлов
        if (file.size > 5 * 1024 * 1024) { // 5 MB
            const confirmed = confirm(
                '⚠️ ВНИМАНИЕ!\n\n' +
                'Размер файла превышает 5 MB. Импорт большого количества товаров может:\n' +
                '• Занять несколько минут\n' +
                '• Превысить лимит хранилища браузера (localStorage)\n' +
                '• Замедлить работу панели администратора\n\n' +
                'Рекомендуется импортировать товары порциями по 1000-2000 штук.\n\n' +
                'Продолжить импорт?'
            );
            
            if (!confirmed) {
                event.target.value = '';
                return;
            }
        }

        // Показываем прогресс
        const progressContainer = document.getElementById('importProgress');
        const progressBar = document.getElementById('importProgressBar');
        const progressText = document.getElementById('importProgressText');
        const resultsContainer = document.getElementById('importResults');

        progressContainer.style.display = 'block';
        progressBar.style.width = '0%';
        progressText.textContent = '0 / 0';
        resultsContainer.innerHTML = '<p style="margin: 0;"><i class="fas fa-spinner fa-spin"></i> Обработка файла...</p>';

        try {
            // Читаем файл
            const data = await this.readExcelFile(file);
            
            if (!data || data.length === 0) {
                throw new Error('Файл пуст или не содержит данных');
            }


            // Статистика импорта
            const stats = {
                total: data.length,
                success: 0,
                updated: 0,
                created: 0,
                failed: 0,
                errors: []
            };

            // Импортируем товары по одному
            for (let i = 0; i < data.length; i++) {
                const row = data[i];
                
                try {
                    const result = await this.importProductFromRow(row, i + 1);
                    stats.success++;
                    if (result && result.updated) {
                        stats.updated++;
                    } else {
                        stats.created++;
                    }
                } catch (error) {
                    stats.failed++;
                    stats.errors.push({
                        row: i + 2, // +2 потому что 1 это заголовок, и индекс с 0
                        error: error.message,
                        data: row
                    });
                    console.error(`❌ Ошибка импорта строки ${i + 2}:`, error);
                }

                // Обновляем прогресс
                const progress = ((i + 1) / data.length) * 100;
                progressBar.style.width = progress + '%';
                progressText.textContent = `${i + 1} / ${data.length}`;

                // Задержка для плавности UI (меньше для больших импортов)
                if (data.length <= 100) {
                    await new Promise(resolve => setTimeout(resolve, 50));
                } else if (data.length <= 500) {
                    await new Promise(resolve => setTimeout(resolve, 10));
                } else {
                    // Для больших импортов обновляем UI только каждые 10 товаров
                    if ((i + 1) % 10 === 0) {
                        await new Promise(resolve => setTimeout(resolve, 0));
                    }
                }
            }

            // Сохраняем данные
            try {
                this.saveProducts();
                this.saveCategories();
                this.saveSubcategories();
            } catch (error) {
                if (error.name === 'QuotaExceededError' || error.code === 22) {
                    console.error('❌ Превышен лимит хранилища localStorage');
                    throw new Error(
                        'Превышен лимит хранилища браузера! ' +
                        'Импортировано товаров: ' + stats.success + '. ' +
                        'Рекомендуется удалить часть товаров или использовать базу данных.'
                    );
                }
                throw error;
            }

            // Перезагружаем список товаров и обновляем селекторы категорий
            this.loadProductsTab();

            // Показываем результаты
            this.displayImportResults(stats);

            // Сбрасываем input
            event.target.value = '';


        } catch (error) {
            console.error('❌ Ошибка импорта:', error);
            resultsContainer.innerHTML = `
                <p style="margin: 0; color: #fee;">
                    <i class="fas fa-exclamation-triangle"></i> 
                    Ошибка: ${error.message}
                </p>
            `;
            
            if (typeof showNotification === 'function') {
                showNotification(`❌ Ошибка импорта: ${error.message}`, 'error');
            }

            // Скрываем прогресс через 5 секунд
            setTimeout(() => {
                progressContainer.style.display = 'none';
            }, 5000);
        }
    }

    /**
     * Чтение Excel файла
     */
    readExcelFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });

                    // Берем первый лист
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];

                    // Конвертируем в JSON
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, {
                        raw: false,
                        defval: ''
                    });

                    resolve(jsonData);
                } catch (error) {
                    reject(new Error('Ошибка чтения файла: ' + error.message));
                }
            };

            reader.onerror = () => {
                reject(new Error('Ошибка загрузки файла'));
            };

            reader.readAsArrayBuffer(file);
        });
    }

    /**
     * Определение формата Excel файла
     */
    detectExcelFormat(row) {
        const keys = Object.keys(row);
        
        // Проверяем, есть ли именованные колонки (текстовые заголовки)
        const hasNamedColumns = keys.some(key => {
            const normalized = key.trim().toLowerCase().replace(/\s+/g, ' ');
            return normalized.includes('название') || 
                   normalized.includes('наименование') ||
                   normalized.includes('name') || 
                   normalized.includes('цена') || 
                   normalized.includes('price') ||
                   normalized.includes('товар') ||
                   normalized.includes('артикул') ||
                   normalized.includes('категория');
        });

        // Если есть именованные колонки - это формат с заголовками
        if (hasNamedColumns) {
            return 'named';
        }

        // Проверяем формат по индексам (колонки имеют имена типа "A", "B", "C" или "__EMPTY")
        const hasIndexColumns = keys.some(key => 
            /^[A-Z]$/.test(key) || 
            key.startsWith('__EMPTY') ||
            key.startsWith('Колонка') ||
            /^\d+$/.test(key)
        );

        if (hasIndexColumns) {
            return 'indexed';
        }

        // По умолчанию считаем что это индексный формат
        // (название-артикул-цена-количество-категория)
        return 'indexed';
    }

    /**
     * Импорт одного товара из строки Excel
     */
    async importProductFromRow(row, rowNumber) {
        // Определяем формат файла
        const format = this.detectExcelFormat(row);
        
        // Логируем формат только для первой строки
        if (rowNumber === 1) {
            if (format === 'named') {
            }
        }
        
        let name, sku, price, stock, category, subcategory, description, image, discount, popular, productId = null;

        if (format === 'indexed') {
            // Формат по порядку колонок: Название-Артикул-Цена-Количество-Категория
            const values = Object.values(row);
            
            // В индексном формате ID может быть в первой колонке, если файл экспортирован
            // Проверяем, является ли первое значение числом (ID)
            const firstValue = values[0];
            if (firstValue && !isNaN(firstValue) && String(firstValue).trim() !== '') {
                productId = String(firstValue).trim();
                name = values[1] || '';
                sku = values[2] || '';
                price = values[3] || '';
                stock = values[4] || '';
                category = values[5] || '';
                subcategory = values[6] || ''; // Опционально
                description = values[7] || ''; // Опционально
                image = values[8] || ''; // Опционально
                discount = values[9] || ''; // Опционально
                popular = values[10] || ''; // Опционально
            } else {
                // Обычный формат без ID
                name = values[0] || '';
                sku = values[1] || '';
                price = values[2] || '';
                stock = values[3] || '';
                category = values[4] || '';
                subcategory = values[5] || ''; // Опционально
                description = values[6] || ''; // Опционально
                image = values[7] || ''; // Опционально
                discount = values[8] || ''; // Опционально
                popular = values[9] || ''; // Опционально
            }
            
        } else {
            // Формат с именованными колонками
            const normalizedRow = {};
            Object.keys(row).forEach(key => {
                // Нормализуем: убираем лишние пробелы, приводим к нижнему регистру
                const normalizedKey = key.trim().toLowerCase().replace(/\s+/g, ' ');
                normalizedRow[normalizedKey] = row[key];
            });

            // Получаем значения с учетом возможных вариантов названий колонок
            // Используем частичное совпадение для гибкости
            name = this.getColumnValue(normalizedRow, ['название', 'наименование', 'товар', 'name', 'product']);
            price = this.getColumnValue(normalizedRow, ['цена', 'price', 'стоимость', 'cost']);
            sku = this.getColumnValue(normalizedRow, ['артикул', 'код', 'sku', 'арт', 'article']);
            stock = this.getColumnValue(normalizedRow, ['количество', 'наличие', 'stock', 'qty', 'остаток', 'в наличии']);
            description = this.getColumnValue(normalizedRow, ['описание', 'description', 'desc']);
            category = this.getColumnValue(normalizedRow, ['категория', 'category', 'cat']);
            subcategory = this.getColumnValue(normalizedRow, ['подкатегория', 'subcategory', 'subcat']);
            image = this.getColumnValue(normalizedRow, ['изображение', 'картинка', 'image', 'url', 'фото', 'photo']);
            discount = this.getColumnValue(normalizedRow, ['скидка', 'discount', 'sale']);
            popular = this.getColumnValue(normalizedRow, ['популярный', 'popular', 'хит', 'hit']);
        }
        
        // Проверяем обязательные поля
        if (!name || !price) {
            throw new Error(`Строка ${rowNumber}: отсутствуют обязательные поля (Название и Цена)`);
        }

        // Парсим цену с поддержкой форматов: "10,000₽", "10000", "10 000.50" и т.д.
        let priceString = String(price);
        
        // Убираем символ рубля и другие валюты
        priceString = priceString.replace(/[₽$€£]/g, '');
        
        // Определяем разделитель: если есть и точка и запятая, то запятая - разделитель тысяч
        if (priceString.includes(',') && priceString.includes('.')) {
            priceString = priceString.replace(/,/g, ''); // Убираем запятые (разделители тысяч)
        } 
        // Если только запятая, проверяем - это разделитель тысяч или десятичный
        else if (priceString.includes(',')) {
            const commaPos = priceString.lastIndexOf(',');
            const afterComma = priceString.substring(commaPos + 1);
            
            // Если после запятой 3 цифры или больше - это разделитель тысяч
            if (afterComma.length >= 3) {
                priceString = priceString.replace(/,/g, '');
            } else {
                // Иначе это десятичный разделитель
                priceString = priceString.replace(',', '.');
            }
        }
        
        // Убираем пробелы и все нечисловые символы кроме точки
        priceString = priceString.replace(/[^\d.]/g, '');
        
        const parsedPrice = parseFloat(priceString);
        if (isNaN(parsedPrice) || parsedPrice < 0) {
            throw new Error(`Строка ${rowNumber}: некорректная цена "${price}"`);
        }

        // Парсим количество
        let parsedStock = 0;
        if (stock) {
            parsedStock = parseInt(String(stock).replace(/[^\d]/g, ''));
            if (isNaN(parsedStock) || parsedStock < 0) {
                parsedStock = 0;
            }
        }

        // Парсим скидку
        let parsedDiscount = 0;
        if (discount) {
            parsedDiscount = parseFloat(String(discount).replace(/[^\d.,]/g, '').replace(',', '.'));
            if (isNaN(parsedDiscount) || parsedDiscount < 0) {
                parsedDiscount = 0;
            } else if (parsedDiscount > 100) {
                parsedDiscount = 100;
            }
        }

        // Парсим популярность
        const isPopular = popular && 
            (String(popular).toLowerCase() === 'да' || 
             String(popular).toLowerCase() === 'yes' || 
             String(popular) === '1' ||
             String(popular).toLowerCase() === 'true');

        // Ищем или создаем категорию и подкатегорию
        let categoryCode = '';
        let subcategoryCode = '';

        if (category && String(category).trim()) {
            const categoryName = String(category).trim();
            const categoryObj = this.findOrCreateCategory(categoryName);
            categoryCode = categoryObj.code || '';
            

            if (subcategory && String(subcategory).trim()) {
                const subcategoryName = String(subcategory).trim();
                const subcategoryObj = this.findOrCreateSubcategory(subcategoryName, categoryCode);
                subcategoryCode = subcategoryObj.code || '';
                
            }
        }

        // Проверяем, есть ли ID в файле (для обновления существующих товаров)
        let existingProductIndex = -1;
        
        if (format === 'named' && !productId) {
            const normalizedRow = {};
            Object.keys(row).forEach(key => {
                const normalizedKey = key.trim().toLowerCase().replace(/\s+/g, ' ');
                normalizedRow[normalizedKey] = row[key];
            });
            const idValue = this.getColumnValue(normalizedRow, ['id', 'ид', 'номер']);
            if (idValue) {
                productId = String(idValue).trim();
            }
        }

        // Ищем существующий товар по ID или артикулу
        if (productId) {
            existingProductIndex = this.products.findIndex(p => String(p.id) === productId);
        }
        
        // Если не нашли по ID, ищем по артикулу (если артикул указан)
        if (existingProductIndex === -1 && sku && String(sku).trim()) {
            const skuTrimmed = String(sku).trim();
            existingProductIndex = this.products.findIndex(p => p.sku && String(p.sku).trim() === skuTrimmed);
        }

        // Обрабатываем изображение: если поле пустое, 
        // то для существующих товаров сохраняем старое изображение
        let imageValue = image ? String(image).trim() : '';
        const shouldPreserveImage = imageValue === '' || imageValue === '[Base64 изображение]';
        
        // Создаем или обновляем товар
        const productData = {
            name: String(name).trim(),
            price: parsedPrice,
            sku: sku ? String(sku).trim() : '',
            stock: parsedStock,
            quantity_in_stock: parsedStock,
            description: description ? String(description).trim() : '',
            category: categoryCode, // Используем код категории напрямую
            subcategory: subcategoryCode, // Используем код подкатегории напрямую
            discount: parsedDiscount,
            popular: isPopular
        };

        if (existingProductIndex !== -1) {
            // Обновляем существующий товар
            const existingProduct = this.products[existingProductIndex];
            productData.id = existingProduct.id;
            productData.createdAt = existingProduct.createdAt || new Date().toISOString();
            productData.updatedAt = new Date().toISOString();
            
            // Сохраняем title, если оно было
            if (existingProduct.title) {
                productData.title = productData.name;
            }
            
            // Если изображение не указано, сохраняем существующее изображение
            if (shouldPreserveImage) {
                productData.image = existingProduct.image || existingProduct.image_url || '';
                productData.image_url = existingProduct.image_url || existingProduct.image || '';
            } else {
                // Обновляем изображение новым значением
                productData.image = imageValue;
                productData.image_url = imageValue;
            }
            
            this.products[existingProductIndex] = { ...existingProduct, ...productData };
            return { updated: true };
        } else {
            // Создаем новый товар
            // Для новых товаров используем указанное изображение (или пустое, если не указано)
            productData.image = imageValue;
            productData.image_url = imageValue;
            
            const product = {
                id: Date.now() + rowNumber + Math.random(),
                title: String(name).trim(),
                ...productData,
                createdAt: new Date().toISOString()
            };
            
            this.products.push(product);
            return { updated: false };
        }
    }

    /**
     * Получение значения колонки с учетом различных вариантов названий
     */
    getColumnValue(row, possibleNames) {
        // Сначала пробуем точное совпадение
        for (const name of possibleNames) {
            if (row[name] !== undefined && row[name] !== null && row[name] !== '') {
                return row[name];
            }
        }
        
        // Если точного совпадения нет, ищем по частичному совпадению
        // Это позволит найти "Название товара" когда ищем "название"
        const rowKeys = Object.keys(row);
        for (const searchName of possibleNames) {
            for (const key of rowKeys) {
                // Проверяем, содержится ли искомое слово в ключе
                if (key.includes(searchName)) {
                    const value = row[key];
                    if (value !== undefined && value !== null && value !== '') {
                        return value;
                    }
                }
            }
        }
        
        return null;
    }

    /**
     * Поиск или создание категории
     */
    findOrCreateCategory(categoryName) {
        const name = String(categoryName).trim();
        
        // Ищем существующую категорию
        let category = this.categories.find(c => 
            c.name.toLowerCase() === name.toLowerCase()
        );

        // Если не найдена, создаем новую
        if (!category) {
            const code = this.generateCode(name);
            category = {
                id: Date.now() + Math.random(),
                name: name,
                code: code,
                image: '',
                subcategories: []
            };
            this.categories.push(category);
        }

        return category;
    }

    /**
     * Поиск или создание подкатегории
     */
    findOrCreateSubcategory(subcategoryName, categoryCode) {
        const name = String(subcategoryName).trim();

        // Ищем существующую подкатегорию
        let subcategory = this.subcategories.find(s => 
            s.name.toLowerCase() === name.toLowerCase() && 
            s.category_code === categoryCode
        );

        // Если не найдена, создаем новую
        if (!subcategory) {
            const code = this.generateCode(name);
            subcategory = {
                id: Date.now() + Math.random(),
                name: name,
                code: code,
                category_code: categoryCode
            };
            this.subcategories.push(subcategory);
        }

        return subcategory;
    }

    /**
     * Генерация кода из названия
     */
    generateCode(name) {
        // Транслитерация
        const translitMap = {
            'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
            'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
            'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
            'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
            'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
        };

        let code = String(name).toLowerCase();
        
        // Заменяем русские буквы
        code = code.split('').map(char => translitMap[char] || char).join('');
        
        // Убираем все кроме букв, цифр и дефисов
        code = code.replace(/[^a-z0-9-]/g, '-');
        
        // Убираем множественные дефисы
        code = code.replace(/-+/g, '-');
        
        // Убираем дефисы в начале и конце
        code = code.replace(/^-|-$/g, '');

        return code || 'category';
    }

    /**
     * Отображение результатов импорта
     */
    displayImportResults(stats) {
        const resultsContainer = document.getElementById('importResults');
        
        let html = '<div style="display: grid; gap: 10px;">';
        
        // Успешно импортировано
        if (stats.success > 0) {
            let detailsHtml = '';
            if (stats.updated > 0 || stats.created > 0) {
                detailsHtml = '<div style="margin-top: 5px; font-size: 13px; opacity: 0.9;">';
                if (stats.created > 0) {
                    detailsHtml += `• Создано: ${stats.created}<br>`;
                }
                if (stats.updated > 0) {
                    detailsHtml += `• Обновлено: ${stats.updated}`;
                }
                detailsHtml += '</div>';
            }
            
            html += `
                <div style="padding: 10px; background: rgba(34, 197, 94, 0.2); border-radius: 6px; border-left: 4px solid #22c55e;">
                    <i class="fas fa-check-circle" style="color: #22c55e;"></i>
                    <strong>Успешно обработано:</strong> ${stats.success} товар(ов)
                    ${detailsHtml}
                </div>
            `;
        }

        // Ошибки
        if (stats.failed > 0) {
            html += `
                <div style="padding: 10px; background: rgba(239, 68, 68, 0.2); border-radius: 6px; border-left: 4px solid #ef4444;">
                    <i class="fas fa-exclamation-circle" style="color: #ef4444;"></i>
                    <strong>Ошибок:</strong> ${stats.failed}
                </div>
            `;

            // Показываем первые 5 ошибок
            if (stats.errors.length > 0) {
                html += '<details style="margin-top: 5px;"><summary style="cursor: pointer; padding: 5px; background: rgba(255,255,255,0.1); border-radius: 4px;">Показать ошибки</summary>';
                html += '<div style="margin-top: 10px; max-height: 200px; overflow-y: auto; font-size: 13px;">';
                
                const errorsToShow = stats.errors.slice(0, 10);
                errorsToShow.forEach(err => {
                    html += `
                        <div style="padding: 5px; margin-bottom: 5px; background: rgba(255,255,255,0.05); border-radius: 4px;">
                            <strong>Строка ${err.row}:</strong> ${err.error}
                        </div>
                    `;
                });

                if (stats.errors.length > 10) {
                    html += `<p style="margin-top: 5px; opacity: 0.8;">... и еще ${stats.errors.length - 10} ошибок</p>`;
                }

                html += '</div></details>';
            }
        }

        html += '</div>';
        resultsContainer.innerHTML = html;

        // Показываем уведомление
        if (typeof showNotification === 'function') {
            if (stats.failed === 0) {
                showNotification(`✅ Импортировано ${stats.success} товаров`, 'success');
            } else {
                showNotification(`⚠️ Импортировано ${stats.success} товаров, ошибок: ${stats.failed}`, 'warning');
            }
        }

        // Автоматически скрываем прогресс через 10 секунд если нет ошибок
        if (stats.failed === 0) {
            setTimeout(() => {
                document.getElementById('importProgress').style.display = 'none';
            }, 10000);
        }
    }
}

// Глобальные переменные для селектора иконок
let currentIconInput = null;

// Проверяем доступность функций сразу после загрузки скрипта

// Добавляем функции в глобальную область для отладки
if (typeof window !== 'undefined') {
    
    // Проверяем, что функции действительно добавлены
    setTimeout(() => {
        
        if (typeof window.saveFooterSettings !== 'function') {
            console.error('❌ Функция saveFooterSettings не найдена в глобальной области!');
        }
    }, 100);
}
const POPULAR_ICONS = [
    'fas fa-laptop', 'fas fa-mobile-alt', 'fas fa-tablet-alt', 'fas fa-desktop',
    'fas fa-tshirt', 'fas fa-shoe-prints', 'fas fa-hat-cowboy', 'fas fa-glasses',
    'fas fa-blender', 'fas fa-microwave', 'fas fa-tv', 'fas fa-washing-machine',
    'fas fa-gamepad', 'fas fa-puzzle-piece', 'fas fa-dice', 'fas fa-robot',
    'fas fa-gem', 'fas fa-ring', 'fas fa-watch', 'fas fa-crown',
    'fas fa-home', 'fas fa-car', 'fas fa-bicycle', 'fas fa-plane',
    'fas fa-book', 'fas fa-music', 'fas fa-film', 'fas fa-camera',
    'fas fa-utensils', 'fas fa-coffee', 'fas fa-wine-glass', 'fas fa-pizza-slice',
    'fas fa-heart', 'fas fa-star', 'fas fa-fire', 'fas fa-bolt',
    'fas fa-leaf', 'fas fa-tree', 'fas fa-flower', 'fas fa-sun',
    'fas fa-tools', 'fas fa-wrench', 'fas fa-hammer', 'fas fa-screwdriver',
    'fas fa-paint-brush', 'fas fa-palette', 'fas fa-scissors', 'fas fa-pen',
    'fas fa-shopping-cart', 'fas fa-store', 'fas fa-gift', 'fas fa-tag',
    'fas fa-user', 'fas fa-users', 'fas fa-baby', 'fas fa-child'
];

// Функция для открытия селектора иконок
function openIconSelector(inputId) {
    currentIconInput = inputId;
    const modal = document.getElementById('iconModal');
    const iconGrid = document.getElementById('iconGrid');
    
    // Очищаем сетку иконок
    iconGrid.innerHTML = '';
    
    // Заполняем сетку популярными иконками
    POPULAR_ICONS.forEach(iconClass => {
        const iconOption = document.createElement('div');
        iconOption.className = 'icon-option';
        iconOption.onclick = () => selectIcon(iconClass);
        
        const iconName = iconClass.split(' ')[1].replace('fa-', '');
        
        iconOption.innerHTML = `
            <i class="${iconClass}"></i>
            <span>${iconName}</span>
        `;
        
        iconGrid.appendChild(iconOption);
    });
    
    // Показываем модальное окно
    modal.classList.add('show');
    
    // Очищаем поиск
    document.getElementById('iconSearch').value = '';
}

// Функция для закрытия селектора иконок
function closeIconSelector() {
    const modal = document.getElementById('iconModal');
    modal.classList.remove('show');
    currentIconInput = null;
}

// Функция для выбора иконки
function selectIcon(iconClass) {
    if (currentIconInput) {
        const input = document.getElementById(currentIconInput);
        input.value = iconClass;
        
        // Обновляем отображение иконки в кнопке
        const button = input.parentElement.querySelector('.icon-selector-btn i');
        if (button) {
            button.className = iconClass;
        }
    }
    
    closeIconSelector();
}

// Функция для фильтрации иконок
function filterIcons() {
    const searchTerm = document.getElementById('iconSearch').value.toLowerCase();
    const iconOptions = document.querySelectorAll('.icon-option');
    
    iconOptions.forEach(option => {
        const iconName = option.querySelector('span').textContent.toLowerCase();
        if (iconName.includes(searchTerm)) {
            option.style.display = 'flex';
        } else {
            option.style.display = 'none';
        }
    });
}

// Функция для сохранения только настроек футера
window.saveFooterSettings = function() {
    
    const button = document.getElementById('saveFooterSettings');
    if (!button) {
        console.error('❌ Кнопка saveFooterSettings не найдена');
        return;
    }
    
    const originalText = button.innerHTML;
    
    try {
        // Показываем загрузку
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Сохранение...';
        button.disabled = true;
        
        
        // Собираем только настройки футера
        const footerSettings = {};
        
        // Безопасно получаем значения полей
        const fields = ['footerCompany', 'footerPhone', 'footerEmail', 'footerAddress', 'footerWorkingHours', 'siteTitle'];
        fields.forEach(field => {
            const element = document.getElementById(field);
            if (element) {
                footerSettings[field] = element.value;
            } else {
                footerSettings[field] = '';
            }
        });
        
        // Добавляем настройки карты
        const mapAddress = document.getElementById('footerMapAddress');
        const mapEmbed = document.getElementById('footerMapEmbed');
        const showMap = document.getElementById('footerShowMap');
        
        footerSettings.mapAddress = mapAddress ? mapAddress.value : '';
        footerSettings.mapEmbed = mapEmbed ? mapEmbed.value : '';
        footerSettings.showMap = showMap ? showMap.checked : false;
        
        // Добавляем настройки прайс-листа
        const pricelistUrl = document.getElementById('pricelistUrl');
        const pricelistFileName = document.getElementById('pricelistFileName');
        
        footerSettings.pricelistUrl = pricelistUrl ? pricelistUrl.value : '';
        footerSettings.pricelistFileName = pricelistFileName ? pricelistFileName.textContent : '';
        
        
        // Получаем существующие настройки
        const existingSettings = JSON.parse(localStorage.getItem('siteSettings') || '{}');
        
        // Объединяем с новыми настройками футера
        const updatedSettings = { ...existingSettings, ...footerSettings };
        
        // Сохраняем в localStorage
        localStorage.setItem('siteSettings', JSON.stringify(updatedSettings));
        
        // Отправляем сообщение главной странице для обновления в реальном времени
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({
                type: 'updateSettings',
                settings: updatedSettings
            }, '*');
        }
        
        // Также пытаемся обновить футер напрямую, если мы на той же странице
        if (typeof updateFooterFromSettings === 'function') {
            setTimeout(() => {
                updateFooterFromSettings();
            }, 100);
        }
        
        // Показываем успешное сохранение
        button.innerHTML = '<i class="fas fa-check"></i> Сохранено!';
        button.style.background = 'linear-gradient(135deg, #10b981, #059669)';
        
        // Показываем уведомление
        if (typeof showNotification === 'function') {
            showNotification('✅ Настройки футера сохранены и применены!', 'success');
        } else {
        }
        
        // Возвращаем кнопку в исходное состояние через 2 секунды
        setTimeout(() => {
            button.innerHTML = originalText;
            button.style.background = 'linear-gradient(135deg, #22c55e, #16a34a)';
            button.disabled = false;
        }, 2000);
        
    } catch (error) {
        console.error('❌ Ошибка при сохранении настроек футера:', error);
        
        // Показываем ошибку
        button.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Ошибка';
        button.style.background = 'linear-gradient(135deg, #C9897B, #BCB88A)';
        
        if (typeof showNotification === 'function') {
            showNotification('❌ Ошибка при сохранении настроек футера', 'error');
        }
        
        // Возвращаем кнопку в исходное состояние через 2 секунды
        setTimeout(() => {
            button.innerHTML = originalText;
            button.style.background = 'linear-gradient(135deg, #22c55e, #16a34a)';
            button.disabled = false;
        }, 2000);
    }
}

// Функция для предпросмотра настроек футера
window.testFooterUpdate = function() {
    
    // Собираем текущие значения из полей
    const footerSettings = {};
    
    // Безопасно получаем значения полей
    const fields = ['footerCompany', 'footerPhone', 'footerEmail', 'footerAddress', 'footerWorkingHours', 'siteTitle'];
    fields.forEach(field => {
        const element = document.getElementById(field);
        if (element) {
            footerSettings[field] = element.value || 'Не задано';
        } else {
            footerSettings[field] = 'Поле не найдено';
        }
    });
    
    // Создаем красивое модальное окно для предпросмотра
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background: rgba(0,0,0,0.7); z-index: 10000; display: flex; 
        align-items: center; justify-content: center; backdrop-filter: blur(5px);
    `;
    
    const content = document.createElement('div');
    content.style.cssText = `
        background: var(--bg-primary); border-radius: 12px; padding: 30px; 
        max-width: 600px; width: 90%; box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        max-height: 80vh; overflow-y: auto; position: relative;
    `;
    
    content.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 2px solid var(--border-color);">
            <h2 style="margin: 0; color: var(--text-primary); display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-eye" style="color: #3b82f6;"></i>
                Предпросмотр настроек футера
            </h2>
            <button onclick="this.closest('.preview-modal').remove()" style="background: none; border: none; font-size: 24px; cursor: pointer; color: var(--text-secondary); padding: 5px;">
                <i class="fas fa-times"></i>
            </button>
        </div>
        
        <div style="background: var(--bg-secondary); padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 15px 0; color: var(--text-primary); font-size: 18px;">
                <i class="fas fa-building"></i> Предпросмотр футера:
            </h3>
            
            <div style="display: grid; gap: 15px;">
                <div style="padding: 12px; background: var(--bg-primary); border-radius: 6px; border-left: 4px solid #22c55e;">
                    <strong style="color: var(--text-primary);">🏢 Название компании:</strong><br>
                    <span style="color: var(--text-secondary); font-size: 14px;">${footerSettings.footerCompany}</span>
                </div>
                
                <div style="padding: 12px; background: var(--bg-primary); border-radius: 6px; border-left: 4px solid #3b82f6;">
                    <strong style="color: var(--text-primary);">📱 Телефон:</strong><br>
                    <span style="color: var(--text-secondary); font-size: 14px;">${footerSettings.footerPhone}</span>
                </div>
                
                <div style="padding: 12px; background: var(--bg-primary); border-radius: 6px; border-left: 4px solid #f59e0b;">
                    <strong style="color: var(--text-primary);">📧 Email:</strong><br>
                    <span style="color: var(--text-secondary); font-size: 14px;">${footerSettings.footerEmail}</span>
                </div>
                
                <div style="padding: 12px; background: var(--bg-primary); border-radius: 6px; border-left: 4px solid #C9897B;">
                    <strong style="color: var(--text-primary);">📍 Адрес:</strong><br>
                    <span style="color: var(--text-secondary); font-size: 14px;">${footerSettings.footerAddress}</span>
                </div>
                
                <div style="padding: 12px; background: var(--bg-primary); border-radius: 6px; border-left: 4px solid #8b5cf6;">
                    <strong style="color: var(--text-primary);">🕐 Режим работы:</strong><br>
                    <span style="color: var(--text-secondary); font-size: 14px;">${footerSettings.footerWorkingHours}</span>
                </div>
                
                <div style="padding: 12px; background: var(--bg-primary); border-radius: 6px; border-left: 4px solid #06b6d4;">
                    <strong style="color: var(--text-primary);">📝 Заголовок страницы:</strong><br>
                    <span style="color: var(--text-secondary); font-size: 14px;">${footerSettings.siteTitle}</span>
                </div>
            </div>
        </div>
        
        <div style="display: flex; gap: 15px; justify-content: flex-end;">
            <button onclick="this.closest('.preview-modal').remove()" class="btn btn-secondary" style="padding: 10px 20px;">
                <i class="fas fa-times"></i> Закрыть
            </button>
            <button onclick="this.closest('.preview-modal').remove(); saveFooterSettings();" class="btn" style="background: linear-gradient(135deg, #22c55e, #16a34a); padding: 10px 20px;">
                <i class="fas fa-save"></i> Сохранить эти настройки
            </button>
        </div>
    `;
    
    modal.className = 'preview-modal';
    modal.appendChild(content);
    document.body.appendChild(modal);
    
    // Закрытие по клику на фон
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
}

// Обработчик загрузки прайс-листа
document.addEventListener('DOMContentLoaded', function() {
    const pricelistFileInput = document.getElementById('pricelistFile');
    if (pricelistFileInput) {
        pricelistFileInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (!file) return;
            
            // Проверяем размер файла (максимум 10MB)
            if (file.size > 10 * 1024 * 1024) {
                if (window.siteAdmin) {
                    window.siteAdmin.showNotification('Файл слишком большой. Максимальный размер: 10MB', 'error');
                } else {
                    alert('Файл слишком большой. Максимальный размер: 10MB');
                }
                e.target.value = '';
                return;
            }
            
            // Читаем файл как Data URL
            const reader = new FileReader();
            reader.onload = function(event) {
                const dataUrl = event.target.result;
                
                // Сохраняем в скрытое поле
                const pricelistUrlInput = document.getElementById('pricelistUrl');
                const pricelistInfo = document.getElementById('pricelistInfo');
                const pricelistFileName = document.getElementById('pricelistFileName');
                
                if (pricelistUrlInput) pricelistUrlInput.value = dataUrl;
                if (pricelistInfo) pricelistInfo.style.display = 'block';
                if (pricelistFileName) pricelistFileName.textContent = file.name;
                
                if (window.siteAdmin) {
                    window.siteAdmin.showNotification('✅ Файл загружен! Не забудьте сохранить настройки.', 'success');
                } else {
                    alert('✅ Файл загружен! Не забудьте сохранить настройки.');
                }
            };
            
            reader.onerror = function() {
                if (window.siteAdmin) {
                    window.siteAdmin.showNotification('Ошибка при чтении файла', 'error');
                } else {
                    alert('Ошибка при чтении файла');
                }
            };
            
            reader.readAsDataURL(file);
        });
    }
});

// Функция удаления прайс-листа
window.removePricelist = function() {
    if (!confirm('Вы уверены, что хотите удалить прайс-лист?')) {
        return;
    }
    
    const pricelistUrlInput = document.getElementById('pricelistUrl');
    const pricelistFileInput = document.getElementById('pricelistFile');
    const pricelistInfo = document.getElementById('pricelistInfo');
    const pricelistFileName = document.getElementById('pricelistFileName');
    
    if (pricelistUrlInput) pricelistUrlInput.value = '';
    if (pricelistFileInput) pricelistFileInput.value = '';
    if (pricelistInfo) pricelistInfo.style.display = 'none';
    if (pricelistFileName) pricelistFileName.textContent = '';
    
    if (window.siteAdmin) {
        window.siteAdmin.showNotification('Прайс-лист удален. Сохраните настройки.', 'info');
    } else {
        alert('Прайс-лист удален. Сохраните настройки.');
    }
};

// Функция для генерации карты из адреса
window.generateMapFromAddress = function() {
    const addressInput = document.getElementById('footerMapAddress');
    const mapEmbedInput = document.getElementById('footerMapEmbed');
    const showMapCheckbox = document.getElementById('footerShowMap');
    
    if (!addressInput || !addressInput.value.trim()) {
        if (window.siteAdmin) {
            window.siteAdmin.showNotification('Пожалуйста, введите адрес', 'error');
        } else {
            alert('Пожалуйста, введите адрес');
        }
        return;
    }
    
    const address = addressInput.value.trim();
    
    // Кодируем адрес для URL
    const encodedAddress = encodeURIComponent(address);
    
    // Генерируем iframe для Google Maps
    const mapIframe = `<iframe src="https://maps.google.com/maps?q=${encodedAddress}&t=&z=15&ie=UTF8&iwloc=&output=embed" width="100%" height="300" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
    
    // Сохраняем iframe
    if (mapEmbedInput) {
        mapEmbedInput.value = mapIframe;
    }
    
    // Автоматически включаем показ карты
    if (showMapCheckbox) {
        showMapCheckbox.checked = true;
    }
    
    if (window.siteAdmin) {
        window.siteAdmin.showNotification('✅ Карта успешно сгенерирована! Не забудьте сохранить настройки.', 'success');
    } else {
        alert('✅ Карта успешно сгенерирована! Не забудьте сохранить настройки.');
    }
    
};

// Функция для открытия главной страницы
window.openMainPage = function() {
    
    // Определяем URL главной страницы
    const currentUrl = window.location.href;
    const baseUrl = currentUrl.substring(0, currentUrl.lastIndexOf('/'));
    const mainPageUrl = baseUrl + '/desktop';
    
    // Открываем в новой вкладке
    window.open(mainPageUrl, '_blank');
    
    // Показываем уведомление
    if (typeof showNotification === 'function') {
        showNotification('🌐 Главная страница открыта в новой вкладке', 'info');
    } else {
    }
}

// ===== УПРАВЛЕНИЕ СОЦИАЛЬНЫМИ СЕТЯМИ =====

// Функция для переключения видимости социальной сети
window.toggleSocialNetwork = function(fieldId) {
    const input = document.getElementById(fieldId);
    const button = input.nextElementSibling;
    
    if (input.value.trim() === '') {
        // Если поле пустое, показываем его
        input.value = '';
        input.placeholder = `Введите ссылку на ${getSocialNetworkName(fieldId)}`;
        button.innerHTML = '<i class="fas fa-eye-slash"></i> Скрыть';
        button.classList.remove('btn-danger');
        button.classList.add('btn-secondary');
    } else {
        // Если поле заполнено, очищаем его
        input.value = '';
        input.placeholder = `${getSocialNetworkName(fieldId)} скрыт`;
        button.innerHTML = '<i class="fas fa-eye"></i> Показать';
        button.classList.remove('btn-secondary');
        button.classList.add('btn-danger');
    }
    
};

// Функция для получения названия социальной сети
function getSocialNetworkName(fieldId) {
    const names = {
        'socialInstagram': 'Instagram',
        'socialFacebook': 'Facebook',
        'socialTwitter': 'Twitter/X',
        'socialYouTube': 'YouTube',
        'socialTelegram': 'Telegram',
        'socialWhatsApp': 'WhatsApp'
    };
    return names[fieldId] || 'социальную сеть';
}

// Функция для сохранения настроек социальных сетей
window.saveSocialNetworks = function() {
    
    const socialNetworks = {
        social_instagram: document.getElementById('socialInstagram').value.trim(),
        social_facebook: document.getElementById('socialFacebook').value.trim(),
        social_twitter: document.getElementById('socialTwitter').value.trim(),
        social_youtube: document.getElementById('socialYouTube').value.trim(),
        social_telegram: document.getElementById('socialTelegram').value.trim(),
        social_whatsapp: document.getElementById('socialWhatsApp').value.trim()
    };
    
    
    // Сохраняем в localStorage
    localStorage.setItem('socialNetworks', JSON.stringify(socialNetworks));
    
    // Отправляем сообщение главной странице для обновления в реальном времени
    if (window.parent && window.parent !== window) {
        window.parent.postMessage({
            type: 'updateSocialNetworks',
            socialNetworks: socialNetworks
        }, '*');
    }
    
    // Показываем уведомление об успехе
    if (typeof showNotification === 'function') {
        showNotification('✅ Настройки социальных сетей сохранены!', 'success');
    } else {
    }
};

// Функция для предпросмотра социальных сетей
window.previewSocialNetworks = function() {
    
    const socialNetworks = {
        social_instagram: document.getElementById('socialInstagram').value.trim(),
        social_facebook: document.getElementById('socialFacebook').value.trim(),
        social_twitter: document.getElementById('socialTwitter').value.trim(),
        social_youtube: document.getElementById('socialYouTube').value.trim(),
        social_telegram: document.getElementById('socialTelegram').value.trim(),
        social_whatsapp: document.getElementById('socialWhatsApp').value.trim()
    };
    
    // Создаем модальное окно для предпросмотра
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background: rgba(0,0,0,0.7); z-index: 10000; display: flex; 
        align-items: center; justify-content: center; backdrop-filter: blur(5px);
    `;
    
    const content = document.createElement('div');
    content.style.cssText = `
        background: var(--bg-primary); border-radius: 12px; padding: 30px; 
        max-width: 600px; width: 90%; box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        max-height: 80vh; overflow-y: auto; position: relative;
    `;
    
    // Подсчитываем активные соцсети
    const activeNetworks = Object.values(socialNetworks).filter(url => url !== '');
    const hiddenNetworks = Object.values(socialNetworks).filter(url => url === '');
    
    content.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 2px solid var(--border-color);">
            <h2 style="margin: 0; color: var(--text-primary); display: flex; align-items: center; gap: 10px;">
                <i class="fab fa-share-alt" style="color: #8b5cf6;"></i>
                Предпросмотр социальных сетей
            </h2>
            <button onclick="this.closest('.preview-modal').remove()" style="background: none; border: none; font-size: 24px; cursor: pointer; color: var(--text-secondary); padding: 5px;">
                <i class="fas fa-times"></i>
            </button>
        </div>
        
        <div style="background: var(--bg-secondary); padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 15px 0; color: var(--text-primary); font-size: 18px;">
                <i class="fas fa-chart-bar"></i> Статистика:
            </h3>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                <div style="padding: 15px; background: var(--bg-primary); border-radius: 8px; border-left: 4px solid #22c55e; text-align: center;">
                    <div style="font-size: 24px; font-weight: bold; color: #22c55e;">${activeNetworks.length}</div>
                    <div style="font-size: 14px; color: var(--text-secondary);">Активных соцсетей</div>
                </div>
                <div style="padding: 15px; background: var(--bg-primary); border-radius: 8px; border-left: 4px solid #6b7280; text-align: center;">
                    <div style="font-size: 24px; font-weight: bold; color: #6b7280;">${hiddenNetworks.length}</div>
                    <div style="font-size: 14px; color: var(--text-secondary);">Скрытых соцсетей</div>
                </div>
            </div>
            
            <h4 style="margin: 0 0 15px 0; color: var(--text-primary);">Активные социальные сети:</h4>
            <div style="display: grid; gap: 10px;">
                ${Object.entries(socialNetworks).map(([key, url]) => {
                    if (url) {
                        const name = getSocialNetworkName(key.replace('social_', 'social'));
                        const icon = getSocialNetworkIcon(key);
                        return `
                            <div style="padding: 12px; background: var(--bg-primary); border-radius: 6px; border-left: 4px solid ${getSocialNetworkColor(key)}; display: flex; align-items: center; gap: 10px;">
                                <i class="${icon}" style="color: ${getSocialNetworkColor(key)}; font-size: 18px;"></i>
                                <div style="flex: 1;">
                                    <div style="font-weight: 600; color: var(--text-primary);">${name}</div>
                                    <div style="font-size: 12px; color: var(--text-secondary); word-break: break-all;">${url}</div>
                                </div>
                            </div>
                        `;
                    }
                    return '';
                }).join('')}
            </div>
            
            ${hiddenNetworks.length > 0 ? `
                <h4 style="margin: 20px 0 15px 0; color: var(--text-primary);">Скрытые социальные сети:</h4>
                <div style="display: grid; gap: 10px;">
                    ${Object.entries(socialNetworks).map(([key, url]) => {
                        if (!url) {
                            const name = getSocialNetworkName(key.replace('social_', 'social'));
                            const icon = getSocialNetworkIcon(key);
                            return `
                                <div style="padding: 12px; background: var(--bg-primary); border-radius: 6px; border-left: 4px solid #6b7280; display: flex; align-items: center; gap: 10px; opacity: 0.6;">
                                    <i class="${icon}" style="color: #6b7280; font-size: 18px;"></i>
                                    <div style="flex: 1;">
                                        <div style="font-weight: 600; color: var(--text-secondary);">${name}</div>
                                        <div style="font-size: 12px; color: var(--text-secondary);">Скрыта</div>
                                    </div>
                                </div>
                            `;
                        }
                        return '';
                    }).join('')}
                </div>
            ` : ''}
        </div>
        
        <div style="display: flex; gap: 15px; justify-content: flex-end;">
            <button onclick="this.closest('.preview-modal').remove()" class="btn btn-secondary" style="padding: 10px 20px;">
                <i class="fas fa-times"></i> Закрыть
            </button>
            <button onclick="this.closest('.preview-modal').remove(); saveSocialNetworks();" class="btn" style="background: linear-gradient(135deg, #8b5cf6, #7c3aed); padding: 10px 20px;">
                <i class="fas fa-save"></i> Сохранить эти настройки
            </button>
        </div>
    `;
    
    modal.className = 'preview-modal';
    modal.appendChild(content);
    document.body.appendChild(modal);
    
    // Закрытие по клику на фон
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
};

// Функция для сброса настроек социальных сетей
window.resetSocialNetworks = function() {
    if (confirm('⚠️ Вы уверены, что хотите сбросить все настройки социальных сетей? Это действие нельзя отменить.')) {
        
        const fields = ['socialInstagram', 'socialFacebook', 'socialTwitter', 'socialYouTube', 'socialTelegram', 'socialWhatsApp'];
        fields.forEach(fieldId => {
            const input = document.getElementById(fieldId);
            const button = input.nextElementSibling;
            
            input.value = '';
            input.placeholder = `Введите ссылку на ${getSocialNetworkName(fieldId)}`;
            button.innerHTML = '<i class="fas fa-eye-slash"></i> Скрыть';
            button.classList.remove('btn-danger');
            button.classList.add('btn-secondary');
        });
        
        // Очищаем localStorage
        localStorage.removeItem('socialNetworks');
        
        if (typeof showNotification === 'function') {
            showNotification('🔄 Настройки социальных сетей сброшены!', 'info');
        } else {
        }
    }
};

// Функция для получения иконки социальной сети
function getSocialNetworkIcon(key) {
    const icons = {
        'social_instagram': 'fab fa-instagram',
        'social_facebook': 'fab fa-facebook-f',
        'social_twitter': 'fab fa-twitter',
        'social_youtube': 'fab fa-youtube',
        'social_telegram': 'fab fa-telegram',
        'social_whatsapp': 'fab fa-whatsapp'
    };
    return icons[key] || 'fas fa-share-alt';
}

// Функция для получения цвета социальной сети
function getSocialNetworkColor(key) {
    const colors = {
        'social_instagram': '#e4405f',
        'social_facebook': '#1877f2',
        'social_twitter': '#1da1f2',
        'social_youtube': '#ff0000',
        'social_telegram': '#0088cc',
        'social_whatsapp': '#25d366'
    };
    return colors[key] || '#6b7280';
}

// Функция для загрузки настроек социальных сетей
function loadSocialNetworks() {
    try {
        const socialNetworks = JSON.parse(localStorage.getItem('socialNetworks') || '{}');
        
        // Заполняем поля
        if (socialNetworks.social_instagram) {
            document.getElementById('socialInstagram').value = socialNetworks.social_instagram;
        }
        if (socialNetworks.social_facebook) {
            document.getElementById('socialFacebook').value = socialNetworks.social_facebook;
        }
        if (socialNetworks.social_twitter) {
            document.getElementById('socialTwitter').value = socialNetworks.social_twitter;
        }
        if (socialNetworks.social_youtube) {
            document.getElementById('socialYouTube').value = socialNetworks.social_youtube;
        }
        if (socialNetworks.social_telegram) {
            document.getElementById('socialTelegram').value = socialNetworks.social_telegram;
        }
        if (socialNetworks.social_whatsapp) {
            document.getElementById('socialWhatsApp').value = socialNetworks.social_whatsapp;
        }
        
    } catch (error) {
        console.error('❌ Ошибка при загрузке настроек социальных сетей:', error);
    }
}

// Глобальная функция для тестирования подключения к Telegram
async function testTelegramConnection() {
    const botToken = document.getElementById('telegramBotToken').value;
    const chatId = document.getElementById('telegramChatId').value;
    
    if (!botToken || !chatId) {
        if (window.siteAdmin) {
            window.siteAdmin.showNotification('Заполните токен бота и Chat ID для тестирования', 'warning');
        }
        return;
    }
    
    // Показываем индикатор загрузки
    const testButton = document.querySelector('button[onclick="testTelegramConnection()"]');
    const originalText = testButton.innerHTML;
    testButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Проверяем...';
    testButton.disabled = true;
    
    try {
        // Отправляем тестовое сообщение
        const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                chat_id: chatId,
                text: '🎉 Подключение к Telegram Bot успешно настроено!\n\nТеперь все экспорты настроек сайта будут автоматически приходить в этот чат.',
                parse_mode: 'HTML'
            })
        });
        
        if (response.ok) {
            if (window.siteAdmin) {
                window.siteAdmin.showNotification('✅ Подключение успешно! Проверьте Telegram - должно прийти тестовое сообщение.', 'success');
            }
        } else {
            const errorData = await response.json();
            throw new Error(errorData.description || 'Неизвестная ошибка');
        }
        
    } catch (error) {
        console.error('Ошибка тестирования Telegram:', error);
        let errorMessage = 'Ошибка подключения к Telegram';
        
        if (error.message.includes('chat not found')) {
            errorMessage = 'Неверный Chat ID. Убедитесь, что вы отправили сообщение боту.';
        } else if (error.message.includes('bot token')) {
            errorMessage = 'Неверный токен бота. Проверьте токен у @BotFather.';
        } else if (error.message) {
            errorMessage = `Ошибка: ${error.message}`;
        }
        
        if (window.siteAdmin) {
            window.siteAdmin.showNotification(errorMessage, 'error');
        }
    } finally {
        // Возвращаем кнопку в исходное состояние
        testButton.innerHTML = originalText;
        testButton.disabled = false;
    }
}

// Глобальные функции для работы с политикой конфиденциальности
window.addPrivacyPolicySection = function() {
    if (window.siteAdmin) {
        window.siteAdmin.addPrivacyPolicySection();
    }
};

window.removePrivacyPolicySection = function(sectionId) {
    if (window.siteAdmin) {
        window.siteAdmin.removePrivacyPolicySection(sectionId);
    }
};

window.movePrivacyPolicySection = function(sectionId, direction) {
    if (window.siteAdmin) {
        window.siteAdmin.movePrivacyPolicySection(sectionId, direction);
    }
};

// Глобальные функции для работы со страницей "Доставка и оплата"
window.addDeliveryPaymentSection = function() {
    if (window.siteAdmin) {
        window.siteAdmin.addDeliveryPaymentSection();
    }
};

window.removeDeliveryPaymentSection = function(sectionId) {
    if (window.siteAdmin) {
        window.siteAdmin.removeDeliveryPaymentSection(sectionId);
    }
};

window.moveDeliveryPaymentSection = function(sectionId, direction) {
    if (window.siteAdmin) {
        window.siteAdmin.moveDeliveryPaymentSection(sectionId, direction);
    }
};

// Глобальные функции для работы со страницей "О компании"
window.addAboutCompanySection = function() {
    if (window.siteAdmin) {
        window.siteAdmin.addAboutCompanySection();
    }
};

window.removeAboutCompanySection = function(sectionId) {
    if (window.siteAdmin) {
        window.siteAdmin.removeAboutCompanySection(sectionId);
    }
};

window.moveAboutCompanySection = function(sectionId, direction) {
    if (window.siteAdmin) {
        window.siteAdmin.moveAboutCompanySection(sectionId, direction);
    }
};

window.saveAboutPageSettings = function() {
    if (window.siteAdmin) {
        window.siteAdmin.saveAboutPageSettings();
    }
};

window.openAboutPage = function() {
    window.open('about.html', '_blank');
};

window.saveCompanyDetails = function() {
    if (window.siteAdmin) {
        window.siteAdmin.saveCompanyDetails();
    }
};

// Глобальные функции для работы с преимуществами
window.addAdvantagesSection = function() {
    if (window.siteAdmin) window.siteAdmin.addAdvantagesSection();
};

window.removeAdvantagesSection = function(sectionId) {
    if (window.siteAdmin) window.siteAdmin.removeAdvantagesSection(sectionId);
};

window.moveAdvantagesSection = function(sectionId, direction) {
    if (window.siteAdmin) window.siteAdmin.moveAdvantagesSection(sectionId, direction);
};

window.previewAdvantages = function() {
    if (!window.siteAdmin) return;
    
    const sections = [];
    const sectionElements = document.querySelectorAll('#advantagesSections .privacy-section');
    
    sectionElements.forEach((element) => {
        const iconInput = element.querySelector('.advantage-icon-input');
        const titleInput = element.querySelector('.advantage-title-input');
        const contentTextarea = element.querySelector('textarea');
        
        if (titleInput && contentTextarea) {
            sections.push({
                icon: iconInput ? iconInput.value.trim() : 'fas fa-star',
                title: titleInput.value.trim() || 'Без названия',
                content: contentTextarea.value.trim()
            });
        }
    });

    // Создаем модальное окно предпросмотра
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background: rgba(0,0,0,0.8); z-index: 10000; display: flex; 
        align-items: center; justify-content: center; backdrop-filter: blur(5px);
        overflow-y: auto; padding: 20px;
    `;
    
    const content = document.createElement('div');
    content.style.cssText = `
        background: var(--bg-primary); border-radius: 12px; padding: 30px; 
        max-width: 900px; width: 100%; box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        max-height: 90vh; overflow-y: auto; position: relative;
    `;
    
    let previewHtml = '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;">';
    sections.forEach(s => {
        previewHtml += `
            <div style="background: var(--bg-secondary); padding: 20px; border-radius: 10px; text-align: center; border-top: 4px solid #C9897B;">
                <i class="${s.icon}" style="font-size: 3rem; color: #C9897B; margin-bottom: 15px; display: block;"></i>
                <h3 style="font-family: Cinzel, serif; color: var(--text-primary); margin-bottom: 10px;">${s.title}</h3>
                <p style="color: var(--text-secondary); line-height: 1.6;">${s.content.replace(/\n/g, '<br>')}</p>
            </div>
        `;
    });
    previewHtml += '</div>';
    
    content.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 25px; padding-bottom: 15px; border-bottom: 2px solid var(--border-color);">
            <h2 style="margin: 0; color: var(--text-primary); display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-eye" style="color: #8b5cf6;"></i>
                Предпросмотр "Наши преимущества"
            </h2>
            <button onclick="this.closest('.preview-modal').remove()" style="background: none; border: none; font-size: 24px; cursor: pointer; color: var(--text-secondary); padding: 5px;">
                <i class="fas fa-times"></i>
            </button>
        </div>
        ${previewHtml}
        <div style="display: flex; gap: 15px; justify-content: flex-end; margin-top: 25px; padding-top: 20px; border-top: 2px solid var(--border-color);">
            <button onclick="this.closest('.preview-modal').remove()" class="btn btn-secondary" style="padding: 10px 20px;">
                <i class="fas fa-times"></i> Закрыть
            </button>
        </div>
    `;
    
    modal.className = 'preview-modal';
    modal.appendChild(content);
    document.body.appendChild(modal);
};

// Глобальные функции для работы с информационной панелью
window.previewInfoPanel = function() {
    if (!window.siteAdmin) return;
    
    // Собираем данные из формы
    const contactsTitle = document.getElementById('info_contacts_title')?.value || 'Контакты';
    const contactsIcon = document.getElementById('info_contacts_icon')?.value || 'fas fa-phone-alt';
    const contactsPhone = document.getElementById('info_contacts_phone_label')?.value + ': ' + document.getElementById('info_contacts_phone')?.value;
    const contactsTelegram = document.getElementById('info_contacts_telegram_label')?.value + ': ' + document.getElementById('info_contacts_telegram')?.value;
    const contactsEmail = document.getElementById('info_contacts_email_label')?.value + ': ' + document.getElementById('info_contacts_email')?.value;
    
    const deliveryTitle = document.getElementById('info_delivery_title')?.value || 'Доставка';
    const deliveryIcon = document.getElementById('info_delivery_icon')?.value || 'fas fa-truck';
    const deliveryCity = document.getElementById('info_delivery_city_label')?.value + ': ' + document.getElementById('info_delivery_city')?.value;
    const deliveryRussia = document.getElementById('info_delivery_russia_label')?.value + ': ' + document.getElementById('info_delivery_russia')?.value;
    const deliveryPickup = document.getElementById('info_delivery_pickup_label')?.value + ': ' + document.getElementById('info_delivery_pickup')?.value;
    
    const scheduleTitle = document.getElementById('info_schedule_title')?.value || 'График работы';
    const scheduleIcon = document.getElementById('info_schedule_icon')?.value || 'fas fa-clock';
    const scheduleWeekdays = document.getElementById('info_schedule_weekdays_label')?.value + ': ' + document.getElementById('info_schedule_weekdays')?.value;
    const scheduleWeekend = document.getElementById('info_schedule_weekend_label')?.value + ': ' + document.getElementById('info_schedule_weekend')?.value;
    const scheduleAddress = document.getElementById('info_schedule_address_label')?.value + ': ' + document.getElementById('info_schedule_address')?.value;
    
    // Создаем модальное окно предпросмотра
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background: rgba(0,0,0,0.8); z-index: 10000; display: flex; 
        align-items: center; justify-content: center; backdrop-filter: blur(5px);
        overflow-y: auto; padding: 20px;
    `;
    
    const content = document.createElement('div');
    content.style.cssText = `
        background: var(--bg-primary); border-radius: 12px; padding: 30px; 
        max-width: 1000px; width: 100%; box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        max-height: 90vh; overflow-y: auto; position: relative;
    `;
    
    content.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 25px; padding-bottom: 15px; border-bottom: 2px solid var(--border-color);">
            <h2 style="margin: 0; color: var(--text-primary); display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-eye" style="color: #8b5cf6;"></i>
                Предпросмотр информационной панели
            </h2>
            <button onclick="this.closest('.preview-modal').remove()" style="background: none; border: none; font-size: 24px; cursor: pointer; color: var(--text-secondary); padding: 5px;">
                <i class="fas fa-times"></i>
            </button>
        </div>
        
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 20px;">
            <!-- Секция Контакты -->
            <div style="background: var(--bg-secondary); padding: 20px; border-radius: 10px; border: 2px solid var(--border-color);">
                <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 15px;">
                    <i class="${contactsIcon}" style="font-size: 24px; color: var(--primary-color);"></i>
                    <h3 style="margin: 0; color: var(--text-primary);">${contactsTitle}</h3>
                </div>
                <div style="color: var(--text-primary); line-height: 1.8;">
                    <p style="margin: 5px 0;"><strong>${contactsPhone}</strong></p>
                    <p style="margin: 5px 0;"><strong>${contactsTelegram}</strong></p>
                    <p style="margin: 5px 0;"><strong>${contactsEmail}</strong></p>
                </div>
            </div>
            
            <!-- Секция Доставка -->
            <div style="background: var(--bg-secondary); padding: 20px; border-radius: 10px; border: 2px solid var(--border-color);">
                <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 15px;">
                    <i class="${deliveryIcon}" style="font-size: 24px; color: var(--primary-color);"></i>
                    <h3 style="margin: 0; color: var(--text-primary);">${deliveryTitle}</h3>
                </div>
                <div style="color: var(--text-primary); line-height: 1.8;">
                    <p style="margin: 5px 0;"><strong>${deliveryCity}</strong></p>
                    <p style="margin: 5px 0;"><strong>${deliveryRussia}</strong></p>
                    <p style="margin: 5px 0;"><strong>${deliveryPickup}</strong></p>
                </div>
            </div>
            
            <!-- Секция График работы -->
            <div style="background: var(--bg-secondary); padding: 20px; border-radius: 10px; border: 2px solid var(--border-color);">
                <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 15px;">
                    <i class="${scheduleIcon}" style="font-size: 24px; color: var(--primary-color);"></i>
                    <h3 style="margin: 0; color: var(--text-primary);">${scheduleTitle}</h3>
                </div>
                <div style="color: var(--text-primary); line-height: 1.8;">
                    <p style="margin: 5px 0;"><strong>${scheduleWeekdays}</strong></p>
                    <p style="margin: 5px 0;"><strong>${scheduleWeekend}</strong></p>
                    <p style="margin: 5px 0;"><strong>${scheduleAddress}</strong></p>
                </div>
            </div>
        </div>
        
        <div style="display: flex; gap: 15px; justify-content: flex-end; margin-top: 25px; padding-top: 20px; border-top: 2px solid var(--border-color);">
            <button onclick="this.closest('.preview-modal').remove()" class="btn btn-secondary" style="padding: 10px 20px;">
                <i class="fas fa-times"></i> Закрыть
            </button>
        </div>
    `;
    
    modal.className = 'preview-modal';
    modal.appendChild(content);
    document.body.appendChild(modal);
    
    // Закрытие по клику на фон
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
};

window.resetInfoPanel = function() {
    if (!window.siteAdmin) return;
    
    if (confirm('Вы уверены, что хотите сбросить все настройки информационной панели к значениям по умолчанию?')) {
        // Сбрасываем форму к значениям по умолчанию
        const defaultData = {
            contacts: {
                title: 'Контакты',
                icon: 'fas fa-phone-alt',
                phone_label: 'Телефон',
                phone: '8-917-244-10-83',
                telegram_label: 'Telegram',
                telegram: '8-960-070-66-66',
                email_label: 'Email',
                email: 'info@damax.ru'
            },
            delivery: {
                title: 'Доставка',
                icon: 'fas fa-truck',
                city_label: 'По городу',
                city: 'от 500 руб.',
                russia_label: 'По России',
                russia: 'транспортными компаниями',
                pickup_label: 'Самовывоз',
                pickup: 'бесплатно'
            },
            schedule: {
                title: 'График работы',
                icon: 'fas fa-clock',
                weekdays_label: 'Пн-Пт',
                weekdays: '9:00 - 18:00',
                weekend_label: 'Сб-Вс',
                weekend: 'выходной',
                address_label: 'Адрес',
                address: 'г. Москва, ул. Примерная, 123'
            },
            map: {
                embed: '',
                url: ''
            }
        };
        
        // Сохраняем в localStorage
        localStorage.setItem('infoPanelData', JSON.stringify(defaultData));
        
        // Перезагружаем данные в форму
        window.siteAdmin.loadInfoPanelData();
        
        window.siteAdmin.showNotification('Настройки информационной панели сброшены к значениям по умолчанию', 'success');
    }
};

window.previewPrivacyPolicy = function() {
    if (!window.siteAdmin) return;
    
    // Собираем данные из всех разделов
    const sections = [];
    const sectionElements = document.querySelectorAll('#privacyPolicySections .privacy-section');
    
    sectionElements.forEach((element) => {
        const titleInput = element.querySelector('.privacy-section-title-input');
        const contentTextarea = element.querySelector('textarea');
        
        if (titleInput && contentTextarea) {
            sections.push({
                title: titleInput.value.trim() || 'Без названия',
                content: contentTextarea.value.trim()
            });
        }
    });

    createPreviewModal('Политика конфиденциальности', sections);
};

window.previewDeliveryPayment = function() {
    if (!window.siteAdmin) return;
    
    const sections = [];
    const sectionElements = document.querySelectorAll('#deliveryPaymentSections .privacy-section');
    
    sectionElements.forEach((element) => {
        const titleInput = element.querySelector('.privacy-section-title-input');
        const contentTextarea = element.querySelector('textarea');
        
        if (titleInput && contentTextarea) {
            sections.push({
                title: titleInput.value.trim() || 'Без названия',
                content: contentTextarea.value.trim()
            });
        }
    });

    createPreviewModal('Доставка и оплата', sections);
};

window.previewAboutCompany = function() {
    if (!window.siteAdmin) return;
    
    const sections = [];
    const sectionElements = document.querySelectorAll('#aboutCompanySections .privacy-section');
    
    sectionElements.forEach((element) => {
        const titleInput = element.querySelector('.privacy-section-title-input');
        const contentTextarea = element.querySelector('textarea');
        
        if (titleInput && contentTextarea) {
            sections.push({
                title: titleInput.value.trim() || 'Без названия',
                content: contentTextarea.value.trim()
            });
        }
    });

    createPreviewModal('О компании', sections);
};

// Общая функция для создания модального окна предпросмотра
function createPreviewModal(title, sections) {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background: rgba(0,0,0,0.8); z-index: 10000; display: flex; 
        align-items: center; justify-content: center; backdrop-filter: blur(5px);
        overflow-y: auto; padding: 20px;
    `;
    
    const content = document.createElement('div');
    content.style.cssText = `
        background: var(--bg-primary); border-radius: 12px; padding: 30px; 
        max-width: 900px; width: 100%; box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        max-height: 90vh; overflow-y: auto; position: relative;
    `;
    
    // Форматируем контент для предпросмотра
    let previewHtml = '<div style="font-family: \'Segoe UI\', sans-serif;">';
    previewHtml += `<h1 style="text-align: center; margin-bottom: 20px; color: var(--text-primary);">${title}</h1>`;
    
    sections.forEach((section, index) => {
        if (!section.title && !section.content) return;
        
        previewHtml += `<div style="margin-bottom: 30px;">`;
        previewHtml += `<h2 style="color: var(--accent-primary); font-size: 1.8rem; margin-bottom: 15px; font-family: 'Cinzel', serif;">${section.title || `Раздел ${index + 1}`}</h2>`;
        
        // Обрабатываем контент: разбиваем на абзацы и списки
        const paragraphs = section.content.split('\n\n');
        paragraphs.forEach(para => {
            const lines = para.split('\n');
            const isList = lines.every(line => line.trim().startsWith('-') || line.trim() === '');
            
            if (isList && lines.some(line => line.trim().startsWith('-'))) {
                previewHtml += '<ul style="list-style: none; padding-left: 0;">';
                lines.forEach(line => {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('-')) {
                        previewHtml += `<li style="position: relative; padding-left: 1.5rem; margin-bottom: 0.5rem; color: var(--text-primary);">`;
                        previewHtml += `<span style="position: absolute; left: 0; color: var(--accent-primary); font-size: 1.5rem;">•</span>`;
                        previewHtml += trimmed.substring(1).trim();
                        previewHtml += '</li>';
                    }
                });
                previewHtml += '</ul>';
            } else {
                previewHtml += `<p style="color: var(--text-primary); line-height: 1.8; margin-bottom: 1rem;">${para.replace(/\n/g, '<br>')}</p>`;
            }
        });
        
        previewHtml += '</div>';
    });
    
    previewHtml += '</div>';
    
    content.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 25px; padding-bottom: 15px; border-bottom: 2px solid var(--border-color);">
            <h2 style="margin: 0; color: var(--text-primary); display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-eye" style="color: #8b5cf6;"></i>
                Предпросмотр "${title}"
            </h2>
            <button onclick="this.closest('.preview-modal').remove()" style="background: none; border: none; font-size: 24px; cursor: pointer; color: var(--text-secondary); padding: 5px;">
                <i class="fas fa-times"></i>
            </button>
        </div>
        ${previewHtml}
        <div style="display: flex; gap: 15px; justify-content: flex-end; margin-top: 25px; padding-top: 20px; border-top: 2px solid var(--border-color);">
            <button onclick="this.closest('.preview-modal').remove()" class="btn btn-secondary" style="padding: 10px 20px;">
                <i class="fas fa-times"></i> Закрыть
            </button>
        </div>
    `;
    
    modal.className = 'preview-modal';
    modal.appendChild(content);
    document.body.appendChild(modal);
    
    // Закрытие по клику на фон
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Инициализируем админ-панель после загрузки страницы
let siteAdmin;

document.addEventListener('DOMContentLoaded', () => {
    
    // Проверяем, что функции доступны глобально
    
    siteAdmin = new SiteAdmin();
    window.siteAdmin = siteAdmin; // Делаем доступным глобально
});

// Альтернативная инициализация если DOMContentLoaded уже произошел
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(() => {
        if (!siteAdmin) {
            siteAdmin = new SiteAdmin();
        }
    }, 100);
}

// ============================================================
// (orders panel is handled in desktop.js via ordersAdminButton)
// ============================================================

class OrdersManager_DISABLED {
    constructor() {
        this.orders = [];
        this.filtered = [];
        this.activeFilter = 'all';
        this.searchQuery = '';
        this.adminKey = 'chern2-admin-2026';
    }

    async load() {
        const btn = document.getElementById('ordersRefreshBtn');
        if (btn) {
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Загрузка...';
            btn.disabled = true;
        }
        try {
            const res = await fetch(`/api/get-orders.php?key=${this.adminKey}`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            this.orders = Array.isArray(data.orders) ? data.orders : [];
            this.applyFilter();
            this.updateStats();
            this.updateBadge();
        } catch (e) {
            document.getElementById('ordersList').innerHTML = `
                <div class="orders-empty">
                    <i class="fas fa-exclamation-triangle" style="color:#ef4444"></i>
                    <p>Ошибка загрузки: ${e.message}</p>
                </div>`;
        } finally {
            if (btn) {
                btn.innerHTML = '<i class="fas fa-sync-alt"></i> Обновить';
                btn.disabled = false;
            }
        }
    }

    applyFilter() {
        let list = [...this.orders];
        if (this.activeFilter !== 'all') {
            list = list.filter(o => o.status === this.activeFilter);
        }
        if (this.searchQuery) {
            const q = this.searchQuery.toLowerCase();
            list = list.filter(o =>
                (o.customer_name || '').toLowerCase().includes(q) ||
                (o.customer_phone || '').toLowerCase().includes(q) ||
                (o.order_number || '').toLowerCase().includes(q) ||
                (o.comment || '').toLowerCase().includes(q) ||
                (o.items || []).some(i => (i.title || '').toLowerCase().includes(q) || (i.sku || '').toLowerCase().includes(q))
            );
        }
        this.filtered = list;
        this.renderList();
    }

    updateStats() {
        const all = this.orders;
        const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        set('stat-total', all.length);
        set('stat-new', all.filter(o => o.status === 'Новый').length);
        set('stat-process', all.filter(o => o.status === 'В обработке').length);
        set('stat-done', all.filter(o => o.status === 'Выполнен').length);
        const revenue = all.filter(o => o.status === 'Выполнен')
            .reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
        set('stat-revenue', revenue.toLocaleString('ru-RU') + ' ₽');
    }

    updateBadge() {
        const newCount = this.orders.filter(o => o.status === 'Новый').length;
        const badge = document.getElementById('ordersTabBadge');
        if (!badge) return;
        if (newCount > 0) {
            badge.textContent = newCount;
            badge.style.display = 'inline-flex';
        } else {
            badge.style.display = 'none';
        }
    }

    statusClass(status) {
        const map = {
            'Новый': 'status--new',
            'В обработке': 'status--process',
            'Подтверждён': 'status--confirm',
            'Доставляется': 'status--deliver',
            'Выполнен': 'status--done',
            'Отменён': 'status--cancel'
        };
        return map[status] || 'status--new';
    }

    contactMethodIcon(method) {
        const map = {
            telegram: '<i class="fab fa-telegram"></i>',
            whatsapp: '<i class="fab fa-whatsapp"></i>',
            phone: '<i class="fas fa-phone"></i>',
            email: '<i class="fas fa-envelope"></i>'
        };
        return map[method] || '<i class="fas fa-comment"></i>';
    }

    contactMethodLabel(method) {
        const map = { telegram: 'Telegram', whatsapp: 'WhatsApp', phone: 'Телефон', email: 'Email' };
        return map[method] || method || '—';
    }

    formatDate(iso) {
        if (!iso) return '—';
        try {
            const d = new Date(iso);
            return d.toLocaleString('ru-RU', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' });
        } catch { return iso; }
    }

    renderList() {
        const container = document.getElementById('ordersList');
        if (!container) return;
        if (this.filtered.length === 0) {
            container.innerHTML = `
                <div class="orders-empty">
                    <i class="fas fa-inbox"></i>
                    <p>${this.orders.length === 0 ? 'Заказов пока нет' : 'Ничего не найдено'}</p>
                </div>`;
            return;
        }
        container.innerHTML = this.filtered.map(order => this.renderCard(order)).join('');
    }

    renderCard(order) {
        const items = Array.isArray(order.items) ? order.items : [];
        const total = Number(order.total_amount) || items.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0);

        // Строки товаров
        const itemsRows = items.map(item => {
            const subtotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);
            const img = item.image
                ? `<img src="${item.image}" class="order-item-img" alt="" onerror="this.style.display='none'">`
                : `<div class="order-item-img-placeholder"><i class="fas fa-box"></i></div>`;
            return `
            <tr>
                <td style="width:50px">${img}</td>
                <td>
                    <div class="order-item-name">${item.title || 'Товар'}</div>
                    ${item.sku ? `<div class="order-item-sku">Арт: ${item.sku}</div>` : ''}
                    ${item.category ? `<div class="order-item-sku">Кат: ${item.category}</div>` : ''}
                </td>
                <td style="text-align:center; white-space:nowrap">${item.quantity || 1} шт.</td>
                <td style="text-align:right; white-space:nowrap">${Number(item.price || 0).toLocaleString('ru-RU')} ₽</td>
                <td style="text-align:right; font-weight:700; white-space:nowrap">${subtotal.toLocaleString('ru-RU')} ₽</td>
            </tr>`;
        }).join('');

        // Способ связи
        const method = order.contact_method || '';
        const methodVal = order.contact_method_value || '';
        const methodTag = method
            ? `<span class="contact-method-tag ${method}">${this.contactMethodIcon(method)} ${this.contactMethodLabel(method)}${methodVal ? ': ' + methodVal : ''}</span>`
            : '—';

        // Комментарий
        const commentBlock = order.comment
            ? `<div class="order-comment"><i class="fas fa-comment-dots"></i> <span>${order.comment}</span></div>`
            : '';

        // Заметки менеджера
        const notes = order.admin_notes || '';

        const statusOptions = ['Новый','В обработке','Подтверждён','Доставляется','Выполнен','Отменён']
            .map(s => `<option value="${s}" ${order.status === s ? 'selected' : ''}>${s}</option>`)
            .join('');

        const ordNum = order.order_number || '';

        return `
        <div class="order-card" data-order-num="${ordNum}">
            <div class="order-card__header">
                <span class="order-card__num">${ordNum}</span>
                <span class="order-card__date">${this.formatDate(order.created_at)}</span>
                <span class="order-card__status-badge ${this.statusClass(order.status)}">${order.status}</span>
                <span class="order-card__total">${total.toLocaleString('ru-RU')} ₽</span>
            </div>
            <div class="order-card__body">
                <div class="order-card__cols">
                    <!-- Клиент -->
                    <div>
                        <div class="order-section__title"><i class="fas fa-user"></i> Клиент</div>
                        <div class="order-info-row">
                            <span class="order-info-row__label">Имя:</span>
                            <span class="order-info-row__value">${order.customer_name || '—'}</span>
                        </div>
                        <div class="order-info-row">
                            <span class="order-info-row__label">Телефон:</span>
                            <span class="order-info-row__value">
                                ${order.customer_phone
                                    ? `<a href="tel:${order.customer_phone.replace(/[^+\d]/g,'')}">${order.customer_phone}</a>`
                                    : '—'}
                            </span>
                        </div>
                        ${order.customer_email ? `
                        <div class="order-info-row">
                            <span class="order-info-row__label">Email:</span>
                            <span class="order-info-row__value"><a href="mailto:${order.customer_email}">${order.customer_email}</a></span>
                        </div>` : ''}
                        <div class="order-info-row">
                            <span class="order-info-row__label">Связь:</span>
                            <span class="order-info-row__value">${methodTag}</span>
                        </div>
                    </div>
                    <!-- Адрес / доп. инфо -->
                    <div>
                        <div class="order-section__title"><i class="fas fa-info-circle"></i> Детали</div>
                        ${order.shipping_address ? `
                        <div class="order-info-row">
                            <span class="order-info-row__label">Адрес:</span>
                            <span class="order-info-row__value">${order.shipping_address}</span>
                        </div>` : ''}
                        <div class="order-info-row">
                            <span class="order-info-row__label">Товаров:</span>
                            <span class="order-info-row__value">${items.length} позиц., ${items.reduce((s,i)=>s+(i.quantity||1),0)} шт.</span>
                        </div>
                        <div class="order-info-row">
                            <span class="order-info-row__label">Сумма:</span>
                            <span class="order-info-row__value" style="font-weight:700;color:var(--primary-color)">${total.toLocaleString('ru-RU')} ₽</span>
                        </div>
                    </div>
                </div>

                <!-- Комментарий клиента -->
                ${commentBlock}

                <!-- Товары -->
                <div class="order-items">
                    <div class="order-section__title"><i class="fas fa-boxes"></i> Состав заказа</div>
                    <table class="order-items-table">
                        <thead>
                            <tr>
                                <th></th>
                                <th>Товар / Артикул</th>
                                <th style="text-align:center">Кол-во</th>
                                <th style="text-align:right">Цена</th>
                                <th style="text-align:right">Сумма</th>
                            </tr>
                        </thead>
                        <tbody>${itemsRows}</tbody>
                    </table>
                    <div class="order-items-total">Итого: ${total.toLocaleString('ru-RU')} ₽</div>
                </div>
            </div>

            <!-- Управление заказом -->
            <div class="order-card__footer">
                <select class="order-status-select" data-order="${ordNum}">${statusOptions}</select>
                <input class="order-notes-input" type="text" placeholder="Заметка менеджера..." value="${notes}" data-order="${ordNum}">
                <button class="order-save-btn" onclick="window.ordersManager.saveOrder('${ordNum}', this)">
                    <i class="fas fa-save"></i> Сохранить
                </button>
            </div>
        </div>`;
    }

    async saveOrder(orderNum, btn) {
        const card = btn.closest('.order-card');
        const statusSel = card.querySelector('.order-status-select');
        const notesInp = card.querySelector('.order-notes-input');
        const newStatus = statusSel ? statusSel.value : '';
        const newNotes = notesInp ? notesInp.value : '';

        btn.classList.add('saving');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Сохранение...';

        try {
            const res = await fetch('/api/update-order.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Admin-Key': this.adminKey
                },
                body: JSON.stringify({ order_number: orderNum, status: newStatus, admin_notes: newNotes })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            // Обновляем локальный объект
            const order = this.orders.find(o => o.order_number === orderNum);
            if (order) {
                order.status = newStatus;
                order.admin_notes = newNotes;
            }

            // Обновляем бейдж статуса в карточке
            const badge = card.querySelector('.order-card__status-badge');
            if (badge) {
                badge.textContent = newStatus;
                badge.className = `order-card__status-badge ${this.statusClass(newStatus)}`;
            }

            this.updateStats();
            this.updateBadge();

            btn.classList.remove('saving');
            btn.classList.add('saved');
            btn.innerHTML = '<i class="fas fa-check"></i> Сохранено';
            setTimeout(() => {
                btn.classList.remove('saved');
                btn.innerHTML = '<i class="fas fa-save"></i> Сохранить';
            }, 2500);
        } catch (e) {
            btn.classList.remove('saving');
            btn.innerHTML = '<i class="fas fa-save"></i> Сохранить';
            if (typeof this.showNotification === 'function') {
                this.showNotification('Ошибка сохранения: ' + e.message, 'error');
            } else {
                alert('Ошибка: ' + e.message);
            }
        }
    }

    initUI() {
        // Фильтры
        document.querySelectorAll('.orders-filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.orders-filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.activeFilter = btn.dataset.filter;
                this.applyFilter();
            });
        });

        // Поиск
        const searchInput = document.getElementById('ordersSearch');
        if (searchInput) {
            let timer;
            searchInput.addEventListener('input', () => {
                clearTimeout(timer);
                timer = setTimeout(() => {
                    this.searchQuery = searchInput.value.trim();
                    this.applyFilter();
                }, 250);
            });
        }
    }
}

