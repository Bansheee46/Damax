/**
 * API для работы с товарами
 * Этот модуль обеспечивает взаимодействие с серверным API для получения и отображения товаров
 */


// Импортируем функцию addToCart из desktop.js или mobile.js
// Эта функция будет доступна после загрузки соответствующего скрипта
let addToCart;
let openProductModal;

// Fallback функция addToCart на случай, если desktop.js не загрузился
function createFallbackAddToCart() {
  return function(productId, title, price, image) {
    
    // Проверяем, что productId существует и является числом
    if (!productId || isNaN(parseInt(productId))) {
      console.error('Ошибка: Невозможно добавить товар в корзину без корректного ID');
      if (typeof window.showNotification === 'function') {
        window.showNotification('Ошибка при добавлении товара в корзину', 'error');
      }
      return;
    }
    
    // Создаем объект товара с корректным ID
    const item = {
      id: parseInt(productId),
      title: title,
      price: parseInt(price.toString().replace(/[^\d]/g, '')),
      image: image,
      quantity: 1
    };
    
    // Получаем актуальные данные корзины из localStorage
    let currentCartItems = [];
    try {
      const stored = localStorage.getItem('cartItems');
      if (stored) {
        currentCartItems = JSON.parse(stored);
      }
    } catch (e) {
      console.error('Ошибка при чтении корзины из localStorage:', e);
      currentCartItems = [];
    }
    
    // Проверяем, есть ли товар уже в корзине
    const existingItemIndex = currentCartItems.findIndex(cartItem => cartItem.id === item.id);
    
    if (existingItemIndex !== -1) {
      currentCartItems[existingItemIndex].quantity += 1;
    } else {
      currentCartItems.push(item);
    }
    
    // Сохраняем в localStorage
    localStorage.setItem('cartItems', JSON.stringify(currentCartItems));
    
    // Обновляем счетчик корзины
    const cartCountEl = document.querySelector('.cart-count') || 
                        document.querySelector('[data-cart-count]') ||
                        document.querySelector('.header__cart-count');
    if (cartCountEl) {
      const totalItems = currentCartItems.reduce((sum, item) => sum + (item.quantity || 1), 0);
      cartCountEl.textContent = totalItems;
      cartCountEl.classList.add('updating');
      setTimeout(() => cartCountEl.classList.remove('updating'), 500);
    }
    
    // Показываем уведомление об успешном добавлении
    if (typeof window.showNotification === 'function') {
      window.showNotification(`Товар "${title}" добавлен в корзину`, 'success');
    }
    
    // Скрываем товар из списка после добавления в корзину
    const productCard = document.querySelector(`.product-card[data-id="${productId}"]`);
    if (productCard) {
      // Добавляем плавную анимацию исчезновения
      productCard.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      productCard.style.opacity = '0';
      productCard.style.transform = 'scale(0.9)';
      
      // Удаляем элемент после анимации
      setTimeout(() => {
        productCard.remove();
      }, 300);
    }
    
  };
}

// Проверяем наличие функции сразу после загрузки модуля
if (typeof window.addToCart === 'function') {
  addToCart = window.addToCart;
} else {
  
  // Создаем fallback функцию на случай, если desktop.js не загрузится
  const fallbackFn = createFallbackAddToCart();
  window.addToCart = fallbackFn;
  addToCart = fallbackFn;
  
  // Слушаем событие о готовности функции из desktop.js
  window.addEventListener('addToCartReady', function(event) {
    if (typeof window.addToCart === 'function' && window.addToCart !== fallbackFn) {
      addToCart = window.addToCart;
    }
  });
  
  // Пытаемся подождать немного и проверить снова (на случай, если скрипты загружаются параллельно)
  setTimeout(() => {
    if (typeof window.addToCart === 'function' && window.addToCart !== fallbackFn) {
      addToCart = window.addToCart;
    }
  }, 100);
}

// Функция для получения addToCart с проверкой
function getAddToCart() {
  // Сначала проверяем глобальную переменную
  if (typeof window.addToCart === 'function') {
    return window.addToCart;
  }
  // Если не найдена, возвращаем null
  return null;
}

// Функция для ожидания инициализации addToCart с таймаутом
function waitForAddToCart(maxWaitTime = 5000) {
  return new Promise((resolve) => {
    // Сначала проверяем, может функция уже доступна
    if (typeof window.addToCart === 'function') {
      resolve(window.addToCart);
      return;
    }
    
    
    // Если не доступна, ждем с проверкой через интервалы
    const startTime = Date.now();
    const checkInterval = 100; // Проверяем каждые 100мс
    let checkCount = 0;
    
    const intervalId = setInterval(() => {
      checkCount++;
      if (typeof window.addToCart === 'function') {
        clearInterval(intervalId);
        resolve(window.addToCart);
      } else if (Date.now() - startTime >= maxWaitTime) {
        clearInterval(intervalId);
        resolve(null);
      } else if (checkCount % 10 === 0) {
        // Логируем каждые 10 проверок
      }
    }, checkInterval);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  
  // После загрузки DOM проверяем наличие функций в глобальном объекте
  if (typeof window.addToCart === 'function') {
    addToCart = window.addToCart;
  } else {
    
    // Если функция все еще не доступна, пытаемся загрузить desktop.js динамически
    // (на случай, если он не был загружен по какой-то причине)
    if (!document.querySelector('script[src="desktop.js"]')) {
      const script = document.createElement('script');
      script.src = 'desktop.js';
      script.onload = () => {
        if (typeof window.addToCart === 'function') {
          addToCart = window.addToCart;
        }
      };
      script.onerror = () => {
        console.error('❌ Ошибка при загрузке desktop.js');
      };
      document.head.appendChild(script);
    }
  }
  
  if (typeof window.openProductModal === 'function') {
    openProductModal = window.openProductModal;
  }
});

// Базовый URL API сервера (не используется напрямую — fetch патчен api-client.js)
const API_BASE_URL = '';

/**
 * Получение всех товаров
 * Приоритет: Firestore (если доступен и настроен) → localStorage → window.LOCAL_PRODUCTS
 * @param {string} category - Категория товаров (опционально)
 * @returns {Promise<Array>} - Массив товаров
 */
async function getProducts(category = '') {
  try {
    let products = [];

    const db = window.firebaseDB;
    const useFirebase = !!db;

    if (useFirebase) {
      try {
        let query = db.collection('products');
        if (category) {
          query = query.where('category', '==', String(category).toLowerCase());
        }
        const snap = await query.get();
        products = snap.docs.map(doc => {
          const data = doc.data();
          return {
            id: data.id || doc.id,
            ...data
          };
        });

        // Кэшируем в localStorage, чтобы на мобильной/оффлайн-версии было что показать
        localStorage.setItem('products', JSON.stringify(products));
      } catch (firebaseError) {
      }
    }

    // Если Firestore недоступен или вернул пусто — fallback
    if (!Array.isArray(products) || products.length === 0) {
      let storedProducts = null;
      if (typeof window.getCatalogStorageArray === 'function') {
        storedProducts = window.getCatalogStorageArray('products');
      } else {
        const stored = localStorage.getItem('products');
        storedProducts = stored ? JSON.parse(stored) : null;
      }

      if (Array.isArray(storedProducts) && storedProducts.length > 0) {
        products = storedProducts;
      } else if (Array.isArray(window.LOCAL_PRODUCTS)) {
        products = window.LOCAL_PRODUCTS;
      } else {
        products = [];
      }

      // Фильтрация по категории для локального режима
      if (category) {
        const categoryLower = String(category).toLowerCase();
        products = products.filter(p => (p.category || '').toLowerCase() === categoryLower);
      }
    }

    return products;
  } catch (error) {
    console.error('Ошибка при загрузке товаров:', error);
    if (typeof window.showNotification === 'function') {
      window.showNotification('Не удалось загрузить товары', 'error');
    }
    return [];
  }
}

/**
 * Получение информации о товаре по ID
 * @param {number} productId - ID товара
 * @returns {Promise<Object|null>} - Информация о товаре или null в случае ошибки
 */
async function getProductById(productId) {
  const products = await getProducts();
  return products.find(p => String(p.id) === String(productId)) || null;
}

/**
 * Отображение товаров на странице
 * @param {Array} products - Массив товаров для отображения
 * @param {string} activeCategory - Активная категория (опционально)
 */
function renderProducts(products, activeCategory = '') {
  const productsGrid = document.querySelector('.products__grid');
  
  if (!productsGrid) {
    return;
  }
  
  // Очищаем контейнер перед добавлением новых товаров
  productsGrid.innerHTML = '';
  
  // Если товаров нет, показываем сообщение
  if (!products || products.length === 0) {
    let message = 'Товары не найдены';
    if (activeCategory) {
      message = `В категории "${getCategoryName(activeCategory)}" нет товаров`;
    }
    productsGrid.innerHTML = `<div class="no-products">${message}</div>`;
    return;
  }
  
  // Добавляем товары на страницу
  products.forEach((product, index) => {
    const productCard = document.createElement('article');
    productCard.className = 'product-card';
    productCard.dataset.id = product.id;
    productCard.dataset.category = product.category || 'other';
    productCard.dataset.aos = 'fade-up';
    
    // Добавляем артикул в data-атрибут для поиска
    if (product.sku) {
      productCard.dataset.sku = product.sku;
    }
    
    // Скрываем товары, не соответствующие активной категории
    if (activeCategory && product.category) {
      const productCategoryLower = product.category.toLowerCase();
      const activeCategoryLower = activeCategory.toLowerCase();
      if (productCategoryLower !== activeCategoryLower) {
        productCard.style.display = 'none';
      }
    }
    
    // Формируем URL изображения
    let imageUrl = product.image_url || product.image;
    // Проверяем, не является ли это base64 изображением (data:image/...) или абсолютным URL
    if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('/') && !imageUrl.startsWith('data:')) {
      imageUrl = `${window.location.origin}/${imageUrl}`;
    }
    
    // Создаем HTML для карточки товара
    const title = product.title || product.name || '';
    const imageHtml = imageUrl ? `<img src="${imageUrl}" alt="${title || 'Товар'}" loading="lazy">` : '';
    
    // Обработка скидки и цены
    const originalPrice = Number(product.price || 0);
    const discount = product.discount || 0;
    const hasDiscount = discount > 0;
    const discountedPrice = hasDiscount ? originalPrice * (1 - discount / 100) : originalPrice;
    
    // Формируем HTML для цены
    let priceHtml = '';
    if (hasDiscount) {
      priceHtml = `
        <div class="product-card__price">
          <span class="product-card__price-old">${originalPrice.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })}</span>
          <span class="product-card__price-new">${discountedPrice.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })}</span>
        </div>
      `;
    } else {
      priceHtml = `<div class="product-card__price">${originalPrice.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })}</div>`;
    }
    
    // Формируем бейджи
    const badges = [];
    if (product.popular) {
      badges.push('<span class="product-badge product-badge--popular"><i class="fas fa-star"></i> Популярный</span>');
    }
    if (hasDiscount) {
      badges.push(`<span class="product-badge product-badge--discount">-${discount}%</span>`);
    }
    const badgesHtml = badges.length > 0 ? `<div class="product-card__badges">${badges.join('')}</div>` : '';
    
    const skuHtml = product.sku ? `<div class="product-card__sku" style="display:none;">${product.sku}</div>` : '';
    
    productCard.innerHTML = `
      <div class="product-card__content">
        <div class="product-card__image">
          ${imageHtml}
        </div>
        <div class="product-card__info">
          ${badgesHtml}
          <h3 class="product-card__title">${title}</h3>
          ${priceHtml}
          ${skuHtml}
        </div>
        <div class="product-card__actions">
          <button class="btn btn-primary" data-action="add-to-cart">Добавить в корзину</button>
        </div>
      </div>
    `;

    // Обработчики кнопок
    const addBtn = productCard.querySelector('[data-action="add-to-cart"]');
    if (addBtn) {
      addBtn.addEventListener('click', async (e) => {
        e.stopPropagation(); // Предотвращаем открытие карточки при клике на кнопку
        
        // Всегда проверяем функцию заново при каждом клике
        let fn = getAddToCart();
        
        // Если функция не найдена сразу, ждем её инициализации
        if (!fn) {
          fn = await waitForAddToCart(3000);
        }
        
        // Проверяем еще раз перед вызовом (на случай, если функция была перезаписана)
        if (!fn || typeof fn !== 'function') {
          fn = getAddToCart();
        }
        
        if (typeof fn === 'function') {
          try {
            // Поддержка обеих сигнатур: desktop (4 аргумента) и mobile (объект)
            // Проверяем количество параметров функции
            if (fn.length >= 2) {
              // Desktop версия: (productId, title, price, image)
              fn(product.id, title, priceValue, imageUrl);
            } else {
              // Mobile версия: (item)
              fn({
                id: product.id,
                title,
                price: priceValue,
                image: imageUrl,
                quantity: 1
              });
            }
            
            // Скрываем товар из списка после добавления в корзину
            productCard.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
            productCard.style.opacity = '0';
            productCard.style.transform = 'scale(0.9)';
            
            // Удаляем элемент после анимации
            setTimeout(() => {
              productCard.remove();
            }, 300);
          } catch (error) {
            console.error('Ошибка при добавлении товара в корзину:', error);
            if (typeof window.showNotification === 'function') {
              window.showNotification('Не удалось добавить товар в корзину', 'error');
            }
          }
        } else {
          console.error('addToCart не инициализирован. Убедитесь, что загружен desktop.js или mobile.js');
          console.error('Текущее значение window.addToCart:', typeof window.addToCart, window.addToCart);
          if (typeof window.showNotification === 'function') {
            window.showNotification('Не удалось добавить товар в корзину. Попробуйте обновить страницу', 'error');
          }
        }
      });
    }

    // Добавляем обработчик клика на карточку для открытия модального окна
    productCard.addEventListener('click', (e) => {
      // Игнорируем клик на кнопку "Добавить в корзину"
      if (e.target.closest('[data-action="add-to-cart"]')) {
        return;
      }
      
      // Открываем модальное окно с информацией о товаре
      if (typeof window.openProductModal === 'function') {
        window.openProductModal(product);
      }
    });
    
    // Добавляем стиль курсора для карточки
    productCard.style.cursor = 'pointer';

    productsGrid.appendChild(productCard);
    
    // Обновляем отображение наличия товара после добавления в DOM
    if (typeof window.updateProductStockDisplay === 'function') {
      window.updateProductStockDisplay(product.id);
    }
  });
  
  // Обновляем данные о товарах в модуле поиска после рендеринга
  if (window.productSearch && typeof window.productSearch.updateProductsData === 'function') {
    window.productSearch.updateProductsData(products);
  }
}

/**
 * Рендеринг товаров в конкретный контейнер
 * @param {Array} products - Массив товаров для отображения
 * @param {HTMLElement} container - Контейнер для рендеринга
 */
function renderProductsToContainer(products, container) {
  if (!container) {
    return;
  }
  
  // Очищаем контейнер перед добавлением новых товаров
  container.innerHTML = '';
  
  // Если товаров нет, показываем сообщение
  if (!products || products.length === 0) {
    container.innerHTML = '<div class="no-products">Товары не найдены</div>';
    return;
  }
  
  // Добавляем товары на страницу
  products.forEach((product, index) => {
    const productCard = document.createElement('article');
    productCard.className = 'product-card';
    productCard.dataset.id = product.id;
    productCard.dataset.category = product.category || 'other';
    productCard.dataset.aos = 'fade-up';
    
    // Добавляем артикул в data-атрибут для поиска
    if (product.sku) {
      productCard.dataset.sku = product.sku;
    }
    
    // Формируем URL изображения
    let imageUrl = product.image_url || product.image;
    // Проверяем, не является ли это base64 изображением (data:image/...) или абсолютным URL
    if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('/') && !imageUrl.startsWith('data:')) {
      imageUrl = `${window.location.origin}/${imageUrl}`;
    }
    
    // Создаем HTML для карточки товара
    const title = product.title || product.name || '';
    const imageHtml = imageUrl ? `<img src="${imageUrl}" alt="${title || 'Товар'}" loading="lazy">` : '';
    
    // Обработка скидки и цены
    const originalPrice = Number(product.price || 0);
    const discount = product.discount || 0;
    const hasDiscount = discount > 0;
    const discountedPrice = hasDiscount ? originalPrice * (1 - discount / 100) : originalPrice;
    const priceValue = hasDiscount ? discountedPrice : originalPrice;
    
    // Формируем HTML для цены
    let priceHtml = '';
    if (hasDiscount) {
      priceHtml = `
        <div class="product-card__price">
          <span class="product-card__price-old">${originalPrice.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })}</span>
          <span class="product-card__price-new">${discountedPrice.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })}</span>
        </div>
      `;
    } else {
      priceHtml = `<div class="product-card__price">${originalPrice.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })}</div>`;
    }
    
    // Формируем бейджи
    const badges = [];
    if (product.popular) {
      badges.push('<span class="product-badge product-badge--popular"><i class="fas fa-star"></i> Популярный</span>');
    }
    if (hasDiscount) {
      badges.push(`<span class="product-badge product-badge--discount">-${discount}%</span>`);
    }
    const badgesHtml = badges.length > 0 ? `<div class="product-card__badges">${badges.join('')}</div>` : '';
    
    const skuHtml = product.sku ? `<div class="product-card__sku" style="display:none;">${product.sku}</div>` : '';
    
    productCard.innerHTML = `
      <div class="product-card__content">
        <div class="product-card__image">
          ${imageHtml}
        </div>
        <div class="product-card__info">
          ${badgesHtml}
          <h3 class="product-card__title">${title}</h3>
          ${priceHtml}
          ${skuHtml}
        </div>
        <div class="product-card__actions">
          <button class="btn btn-primary" data-action="add-to-cart">Добавить в корзину</button>
        </div>
      </div>
    `;

    // Обработчики кнопок
    const addBtn = productCard.querySelector('[data-action="add-to-cart"]');
    if (addBtn) {
      addBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        
        let fn = getAddToCart();
        
        if (!fn) {
          fn = await waitForAddToCart(3000);
        }
        
        if (!fn || typeof fn !== 'function') {
          fn = getAddToCart();
        }
        
        if (typeof fn === 'function') {
          try {
            if (fn.length >= 2) {
              fn(product.id, title, priceValue, imageUrl);
            } else {
              fn({
                id: product.id,
                title,
                price: priceValue,
                image: imageUrl,
                quantity: 1
              });
            }
            
            // Скрываем товар из списка после добавления в корзину
            productCard.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
            productCard.style.opacity = '0';
            productCard.style.transform = 'scale(0.9)';
            
            // Удаляем элемент после анимации
            setTimeout(() => {
              productCard.remove();
            }, 300);
          } catch (error) {
            console.error('Ошибка при добавлении товара в корзину:', error);
            if (typeof window.showNotification === 'function') {
              window.showNotification('Не удалось добавить товар в корзину', 'error');
            }
          }
        } else {
          console.error('addToCart не инициализирован');
          if (typeof window.showNotification === 'function') {
            window.showNotification('Не удалось добавить товар в корзину. Попробуйте обновить страницу', 'error');
          }
        }
      });
    }

    // Добавляем обработчик клика на карточку для открытия модального окна
    productCard.addEventListener('click', (e) => {
      // Игнорируем клик на кнопку "Добавить в корзину"
      if (e.target.closest('[data-action="add-to-cart"]')) {
        return;
      }
      
      // Открываем модальное окно с информацией о товаре
      if (typeof window.openProductModal === 'function') {
        window.openProductModal(product);
      }
    });
    
    // Добавляем стиль курсора для карточки
    productCard.style.cursor = 'pointer';

    container.appendChild(productCard);
    
    // Обновляем отображение наличия товара после добавления в DOM
    if (typeof window.updateProductStockDisplay === 'function') {
      window.updateProductStockDisplay(product.id);
    }
  });
  
  // Обновляем данные о товарах в модуле поиска после рендеринга
  if (window.productSearch && typeof window.productSearch.updateProductsData === 'function') {
    window.productSearch.updateProductsData(products);
  }
}

/**
 * Инициализация переключения вкладок
 */
function initProductsTabs() {
  const tabs = document.querySelectorAll('.products-tab');
  const slides = document.querySelectorAll('.products-slide');
  
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.dataset.tab;
      
      // Убираем активный класс со всех вкладок и слайдов
      tabs.forEach(t => t.classList.remove('active'));
      slides.forEach(s => s.classList.remove('active'));
      
      // Добавляем активный класс к выбранной вкладке и слайду
      tab.classList.add('active');
      const targetSlide = document.querySelector(`.products-slide[data-slide="${targetTab}"]`);
      if (targetSlide) {
        targetSlide.classList.add('active');
      }
    });
  });
}

/**
 * Загрузка и отображение товаров
 * @param {string} category - Категория товаров (опционально, не используется для десктоп версии)
 */
async function loadAndRenderProducts(category = '') {
  try {
    // Получаем все товары
    const allProducts = await getProducts();
    
    // Фильтруем товары: только популярные и со скидкой
    const popularProducts = allProducts.filter(product => product.popular === true);
    const discountProducts = allProducts.filter(product => {
      const discount = product.discount || 0;
      return discount > 0;
    });
    
    // Находим контейнеры для рендеринга
    const popularGrid = document.querySelector('.products__grid--popular');
    const discountGrid = document.querySelector('.products__grid--discount');
    
    // Показываем индикатор загрузки
    if (popularGrid) {
      popularGrid.innerHTML = '<div class="loading-indicator">Загрузка товаров...</div>';
    }
    if (discountGrid) {
      discountGrid.innerHTML = '<div class="loading-indicator">Загрузка товаров...</div>';
    }
    
    // Рендерим товары в соответствующие контейнеры
    if (popularGrid) {
      renderProductsToContainer(popularProducts, popularGrid);
    }
    
    if (discountGrid) {
      renderProductsToContainer(discountProducts, discountGrid);
    }
    
    // Инициализируем переключение вкладок
    initProductsTabs();
    
  } catch (error) {
    console.error('Ошибка при загрузке товаров:', error);
    if (typeof window.showNotification === 'function') {
      window.showNotification('Не удалось загрузить товары', 'error');
    }
  }
}

// Функция для инициализации загрузки товаров при загрузке страницы
function initProductsApi() {
  // Проверяем, загружена ли страница
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      loadAndRenderProducts();
    });
  } else {
    loadAndRenderProducts();
  }
  
  // Добавляем обработчики событий для категорий только если они еще не были добавлены
  const categoryButtons = document.querySelectorAll('.island__category');
  
  // Проверяем, есть ли уже обработчики для категорий
  if (!window.categoryHandlersInitialized) {
    categoryButtons.forEach(button => {
      button.addEventListener('click', () => {
        const category = button.dataset.category || '';
        
        // Обновляем активную категорию
        categoryButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        
        // Загружаем товары выбранной категории
        loadAndRenderProducts(category);
      });
    });
    
    // Отмечаем, что обработчики уже инициализированы
    window.categoryHandlersInitialized = true;
  }
}

/**
 * Открывает модальное окно с подробной информацией о товаре
 * @param {Object} product - Объект товара
 */
window.openProductModal = function(product) {
  if (!product) {
    console.error('Товар не найден');
    return;
  }
  
  // Удаляем предыдущее модальное окно, если оно есть
  const existingModal = document.querySelector('.product-modal');
  if (existingModal) {
    existingModal.remove();
  }
  
  // Обработка скидки и цены
  const originalPrice = Number(product.price || 0);
  const discount = product.discount || 0;
  const hasDiscount = discount > 0;
  const discountedPrice = hasDiscount ? originalPrice * (1 - discount / 100) : originalPrice;
  
  // Формируем URL изображения
  let imageUrl = product.image_url || product.image;
  if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('/') && !imageUrl.startsWith('data:')) {
    imageUrl = `${window.location.origin}/${imageUrl}`;
  }
  if (!imageUrl) {
    imageUrl = 'https://via.placeholder.com/600x400?text=Нет+изображения';
  }
  
  const title = product.name || product.title || 'Без названия';
  const description = product.description || 'Описание товара отсутствует';
  const sku = product.sku || 'Не указан';
  const stock = product.stock || product.quantity_in_stock || 0;
  
  // Создаем модальное окно
  const modal = document.createElement('div');
  modal.className = 'product-modal';
  modal.innerHTML = `
    <div class="product-modal-overlay"></div>
    <div class="product-modal-content">
      <button class="product-modal-close">
        <i class="fas fa-times"></i>
      </button>
      <div class="product-modal-body">
        <div class="product-modal-image-wrapper">
          <div class="product-modal-image">
            <img src="${imageUrl}" alt="${title}">
          </div>
        </div>
        <div class="product-modal-info">
          <h2 class="product-modal-title">${title}</h2>
          
          ${product.popular ? '<span class="product-badge product-badge--popular product-badge--large"><i class="fas fa-star"></i> Популярный товар</span>' : ''}
          ${hasDiscount ? `<span class="product-badge product-badge--discount product-badge--large" style="margin-left: ${product.popular ? '10px' : '0'}">Скидка ${discount}%</span>` : ''}
          
          <div class="product-modal-price-block">
            ${hasDiscount ? `
              <div class="product-modal-price-old">${originalPrice.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })}</div>
              <div class="product-modal-price-new">${discountedPrice.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })}</div>
            ` : `
              <div class="product-modal-price">${originalPrice.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })}</div>
            `}
          </div>
          
          <div class="product-modal-details">
            <div class="product-modal-detail-item">
              <strong>Артикул:</strong> <span>${sku}</span>
            </div>
            <div class="product-modal-detail-item">
              <strong>Наличие:</strong> 
              <span style="color: ${stock > 0 ? '#22c55e' : '#ef4444'}; font-weight: bold;">
                ${stock > 0 ? `В наличии (${stock} шт.)` : 'Нет в наличии'}
              </span>
            </div>
            ${product.category ? `
              <div class="product-modal-detail-item">
                <strong>Категория:</strong> <span>${product.category}</span>
              </div>
            ` : ''}
          </div>
          
          <div class="product-modal-description">
            <h3>Описание товара</h3>
            <p>${description}</p>
          </div>
          
          <div class="product-modal-actions">
            <button class="btn btn-primary btn-large" data-action="add-to-cart-modal" data-product-id="${product.id}">
              <i class="fas fa-shopping-cart"></i> Добавить в корзину
            </button>
            <button class="btn btn-secondary btn-large" data-action="close-modal">
              <i class="fas fa-times"></i> Закрыть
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
  
  // Обработчики закрытия модального окна
  const closeModal = () => {
    modal.classList.remove('active');
    setTimeout(() => {
      modal.remove();
    }, 300);
  };
  
  modal.querySelector('.product-modal-overlay').addEventListener('click', closeModal);
  modal.querySelector('.product-modal-close').addEventListener('click', closeModal);
  modal.querySelector('[data-action="close-modal"]').addEventListener('click', closeModal);
  
  // Закрытие по Escape
  const escapeHandler = (e) => {
    if (e.key === 'Escape') {
      closeModal();
      document.removeEventListener('keydown', escapeHandler);
    }
  };
  document.addEventListener('keydown', escapeHandler);
  
  // Обработчик добавления в корзину из модального окна
  const addToCartBtn = modal.querySelector('[data-action="add-to-cart-modal"]');
  if (addToCartBtn) {
    addToCartBtn.addEventListener('click', async () => {
      const fn = getAddToCart();
      
      if (typeof fn === 'function') {
        try {
          const priceValue = hasDiscount ? discountedPrice : originalPrice;
          
          // Поддержка обеих сигнатур
          if (fn.length >= 2) {
            fn(product.id, title, priceValue, imageUrl);
          } else {
            fn({
              id: product.id,
              title,
              price: priceValue,
              image: imageUrl,
              quantity: 1
            });
          }
          
          // Показываем уведомление
          if (typeof window.showNotification === 'function') {
            window.showNotification('Товар добавлен в корзину', 'success');
          }
          
          // Закрываем модальное окно после добавления
          setTimeout(closeModal, 500);
        } catch (error) {
          console.error('Ошибка при добавлении товара в корзину:', error);
          if (typeof window.showNotification === 'function') {
            window.showNotification('Не удалось добавить товар в корзину', 'error');
          }
        }
      } else {
        console.error('Функция addToCart не найдена');
        if (typeof window.showNotification === 'function') {
          window.showNotification('Не удалось добавить товар в корзину', 'error');
        }
      }
    });
  }
};

// Экспортируем функции для использования в других модулях
window.productsApi = {
  getProducts,
  getProductById,
  renderProducts,
  loadAndRenderProducts,
  initProductsApi,
  openProductModal: window.openProductModal
}; 
