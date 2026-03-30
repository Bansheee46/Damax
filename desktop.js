// Подключаем модуль настроек, интегрированный в основной код
// Импортируем функцию showNotification из файла notification.js

// Определяем функцию addToCart глобально, чтобы она была доступна сразу
// Это решает проблему с порядком загрузки скриптов

// ============================================
// ФУНКЦИИ ДЛЯ РАБОТЫ С НАЛИЧИЕМ ТОВАРОВ (STOCK)
// ============================================

/**
 * Получает информацию о наличии товара из localStorage
 * @param {number|string} productId - ID товара
 * @returns {number|null} - Количество товара в наличии или null если данных нет
 */
function getProductStock(productId) {
  try {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const product = products.find(p => String(p.id) === String(productId));
    if (!product) {
      console.warn(`Товар с ID ${productId} не найден`);
      return null;
    }
    // Возвращаем stock, по умолчанию считаем что товар в наличии (null = неограниченно)
    return product.stock !== undefined ? Number(product.stock) : null;
  } catch (e) {
    console.error('Ошибка при получении количества товара:', e);
    return null;
  }
}

/**
 * Получает полные данные о товаре
 * @param {number|string} productId - ID товара
 * @returns {object|null} - Объект товара или null
 */
function getProductData(productId) {
  try {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    return products.find(p => String(p.id) === String(productId)) || null;
  } catch (e) {
    console.error('Ошибка при получении данных товара:', e);
    return null;
  }
}

/**
 * Получает количество товара уже добавленного в корзину
 * @param {number|string} productId - ID товара
 * @returns {number} - Количество товара в корзине
 */
function getCartQuantity(productId) {
  try {
    const cartItems = JSON.parse(localStorage.getItem('cartItems') || '[]');
    const cartItem = cartItems.find(item => String(item.id) === String(productId));
    return cartItem ? (cartItem.quantity || 1) : 0;
  } catch (e) {
    console.error('Ошибка при проверке корзины:', e);
    return 0;
  }
}

/**
 * Проверяет доступность товара для добавления в корзину
 * @param {number|string} productId - ID товара
 * @param {number} requestedQuantity - Запрашиваемое количество
 * @returns {object} - {available: boolean, stock: number|null, inCart: number, requested: number, maxAvailable: number}
 */
function checkStockAvailability(productId, requestedQuantity = 1) {
  const stock = getProductStock(productId);
  
  // Если stock === null, значит товар в неограниченном количестве
  if (stock === null) {
    return { 
      available: true, 
      stock: null, 
      inCart: 0, 
      requested: requestedQuantity,
      maxAvailable: Infinity
    };
  }
  
  const cartQuantity = getCartQuantity(productId);
  const totalRequested = cartQuantity + requestedQuantity;
  const maxAvailable = Math.max(0, stock - cartQuantity);
  
  return {
    available: totalRequested <= stock,
    stock: stock,
    inCart: cartQuantity,
    requested: totalRequested,
    maxAvailable: maxAvailable
  };
}

/**
 * Обновляет отображение наличия товара на карточке
 * @param {number|string} productId - ID товара
 */
function updateProductStockDisplay(productId) {
  const productCard = document.querySelector(`.product-card[data-id="${productId}"]`);
  if (!productCard) return;
  
  const stock = getProductStock(productId);
  let stockDisplay = productCard.querySelector('.product-card__stock');
  
  // Создаем элемент отображения наличия если его нет
  if (!stockDisplay) {
    stockDisplay = document.createElement('div');
    stockDisplay.className = 'product-card__stock';
    const priceElement = productCard.querySelector('.product-card__price');
    if (priceElement) {
      priceElement.parentNode.insertBefore(stockDisplay, priceElement.nextSibling);
    } else {
      productCard.appendChild(stockDisplay);
    }
  }
  
  // Если stock === null, не показываем ничего (неограниченное количество)
  if (stock === null) {
    stockDisplay.style.display = 'none';
    return;
  }
  
  stockDisplay.style.display = 'block';
  
  // Обновляем отображение в зависимости от количества
  if (stock === 0) {
    stockDisplay.innerHTML = '<span class="stock-indicator stock-out">Нет в наличии</span>';
    
    // Делаем кнопку неактивной
    const addBtn = productCard.querySelector('[data-action="add-to-cart"]');
    if (addBtn) {
      addBtn.disabled = true;
      addBtn.textContent = 'Нет в наличии';
      addBtn.classList.add('btn-disabled');
    }
  } else if (stock < 5) {
    stockDisplay.innerHTML = `<span class="stock-indicator stock-low">Осталось ${stock} шт.</span>`;
    
    // Активируем кнопку
    const addBtn = productCard.querySelector('[data-action="add-to-cart"]');
    if (addBtn) {
      addBtn.disabled = false;
      addBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> В корзину';
      addBtn.classList.remove('btn-disabled');
    }
  } else {
    stockDisplay.innerHTML = `<span class="stock-indicator stock-available">В наличии: ${stock} шт.</span>`;
    
    // Активируем кнопку
    const addBtn = productCard.querySelector('[data-action="add-to-cart"]');
    if (addBtn) {
      addBtn.disabled = false;
      addBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> В корзину';
      addBtn.classList.remove('btn-disabled');
    }
  }
}

// Экспортируем функции глобально
window.getProductStock = getProductStock;
window.getProductData = getProductData;
window.getCartQuantity = getCartQuantity;
window.checkStockAvailability = checkStockAvailability;
window.updateProductStockDisplay = updateProductStockDisplay;


// ============================================
// ФУНКЦИЯ ДОБАВЛЕНИЯ В КОРЗИНУ С ПРОВЕРКОЙ НАЛИЧИЯ
// ============================================

// Создаем функцию
const addToCartFunction = function(productId, title, price, image) {
  // Проверяем, что productId существует и является числом
  if (!productId || isNaN(parseInt(productId))) {
    console.error('Ошибка: Невозможно добавить товар в корзину без корректного ID');
    if (typeof window.showNotification === 'function') {
      window.showNotification('Ошибка при добавлении товара в корзину', 'error');
    }
    return false;
  }
  
  // ПРОВЕРКА НАЛИЧИЯ ТОВАРА
  const stockCheck = checkStockAvailability(productId, 1);
  
  if (!stockCheck.available) {
    // Товар недоступен в нужном количестве
    let message = '';
    if (stockCheck.stock === 0) {
      message = `Товар "${title}" отсутствует в наличии`;
    } else {
      message = `Доступно только ${stockCheck.stock} шт. товара "${title}". В корзине уже ${stockCheck.inCart} шт.`;
    }
    
    if (typeof window.showNotification === 'function') {
      window.showNotification(message, 'warning');
    } else {
      alert(message);
    }
    
    console.warn('🚫 Недостаточно товара в наличии:', stockCheck);
    return false;
  }
  
  // Ищем полные данные о товаре (для артикула)
  const allProducts = window.LOCAL_PRODUCTS || JSON.parse(localStorage.getItem('products') || '[]');
  const fullProduct = allProducts.find(p => String(p.id) === String(productId));

  // Создаем объект товара с корректным ID
  const item = {
    id: parseInt(productId),
    title: title,
    price: parseInt(price.toString().replace(/[^\d]/g, '')),
    image: image,
    quantity: 1,
    sku: fullProduct ? (fullProduct.sku || '') : '',
    category: fullProduct ? (fullProduct.category || '') : ''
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
  
  // Обновляем глобальную переменную cartItems, если она существует
  if (typeof window.cartItems !== 'undefined') {
    window.cartItems = currentCartItems;
  }
  
  // Обновляем счетчик корзины, если функция доступна
  if (typeof window.updateCartCount === 'function') {
    window.updateCartCount();
  } else if (typeof updateCartCount === 'function') {
    updateCartCount();
  }
  
  // Добавляем анимацию к иконке корзины
  const cartIconEl = document.querySelector('.cart-icon') || 
                     document.querySelector('[data-cart-icon]') ||
                     document.querySelector('.header__cart-icon');
  if (cartIconEl) {
    cartIconEl.classList.add('item-added');
    setTimeout(() => cartIconEl.classList.remove('item-added'), 500);
  }
  
  // Добавляем анимацию к счетчику корзины
  const cartCountEl = document.querySelector('.cart-count') || 
                      document.querySelector('[data-cart-count]') ||
                      document.querySelector('.header__cart-count');
  if (cartCountEl) {
    cartCountEl.classList.add('updating');
    setTimeout(() => cartCountEl.classList.remove('updating'), 500);
    // Обновляем текст счетчика
    const totalItems = currentCartItems.reduce((sum, item) => sum + (item.quantity || 1), 0);
    cartCountEl.textContent = totalItems;
  }
  
  // Добавляем эффект летящего товара
  const productImage = document.querySelector(`.product-modal__image img`) || 
                      document.querySelector(`[data-id="${productId}"] img`);
  if (productImage && cartIconEl) {
    if (typeof createFlyingElement === 'function') {
      createFlyingElement(productImage, cartIconEl);
    } else if (typeof window.createFlyingElement === 'function') {
      window.createFlyingElement(productImage, cartIconEl);
    }
  }
  
  // Воспроизводим звук добавления в корзину
  if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
    window.settingsModule.playSound('add-to-cart');
  }
  
  // Показываем уведомление об успешном добавлении
  if (typeof window.showNotification === 'function') {
    window.showNotification(`Товар "${title}" добавлен в корзину`, 'success');
  }
  
  // Обновляем отображение наличия на карточке товара
  updateProductStockDisplay(productId);
  
  // Проверяем оставшееся количество товара
  const remainingStock = getProductStock(productId);
  const currentCartQty = getCartQuantity(productId);
  
  // Скрываем товар из списка только если он закончился
  if (remainingStock !== null && currentCartQty >= remainingStock) {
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
  }
  
  return true;
};

// Экспортируем функцию с защитой от перезаписи
if (typeof window.addToCart === 'undefined' || typeof window.addToCart !== 'function') {
  window.addToCart = addToCartFunction;
} else {
  console.warn('⚠️ window.addToCart уже существует, перезаписываем:', typeof window.addToCart);
  window.addToCart = addToCartFunction;
}

// Отправляем событие о готовности функции
if (typeof window.dispatchEvent === 'function') {
  try {
    window.dispatchEvent(new CustomEvent('addToCartReady', { detail: { function: window.addToCart } }));
  } catch (e) {
    console.warn('Не удалось отправить событие addToCartReady:', e);
  }
}

document.addEventListener('DOMContentLoaded', function() {
  // Импортируем функцию showNotification
  if (!window.showNotification) {
    const script = document.createElement('script');
    script.src = 'notification.js';
    document.head.appendChild(script);
    
    script.onload = function() {
    };
    
    script.onerror = function() {
      console.error('Ошибка при загрузке модуля уведомлений');
    };
  }

  // renderIslandCategories(); // Заменено на left-panel
  updateFooterFromSettings();
  updateSocialNetworks();
  
  // Инициализируем кнопку публикации
  initPublishButton();
  
  // Инициализируем кнопку импорта
  initImportButton();
  
  // Инициализируем кнопку синхронизации из Google Drive
  initSyncButton();
  
  // Инициализируем систему каталога
  initCatalogSystem();
  
  // Слушаем сообщения от админ-панели для обновления в реальном времени
  window.addEventListener('message', function(event) {
    if (event.data.type === 'updateCategories') {
      localStorage.setItem('categories', JSON.stringify(event.data.categories));
      // renderIslandCategories(); // Заменено на left-panel
    } else if (event.data.type === 'updateSubcategories') {
      localStorage.setItem('subcategories', JSON.stringify(event.data.subcategories));
    } else if (event.data.type === 'updateSettings') {
      localStorage.setItem('siteSettings', JSON.stringify(event.data.settings));
      updateFooterFromSettings();
      updateSocialNetworks();
    } else if (event.data.type === 'updateSocialNetworks') {
      localStorage.setItem('socialNetworks', JSON.stringify(event.data.socialNetworks));
      
      // Обновляем социальные сети с небольшой задержкой
      setTimeout(() => {
        updateSocialNetworks();
      }, 100);
    }
  });
  // Глобальная переменная для хранения данных пользователей
  let registeredUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
  
  // Удаляем все существующие меню пользователя при загрузке страницы
  if (typeof deleteUserMenu === 'function') {
    deleteUserMenu();
  }

  // Инициализация декоративного градиента с блестками
  initDecorativeEffects();

  // Initialize cart count after current tick (чтобы дождаться объявления DOM-переменных)
  setTimeout(() => { try { updateCartCount(); } catch(e) {} }, 0);


  // Функция для инициализации декоративных эффектов
  function initDecorativeEffects() {
    const decorativeGradients = document.querySelectorAll('.decorative-gradient');
    
    decorativeGradients.forEach(gradient => {
      // Удаляем старые блестки, если они есть
      const existingSparkles = gradient.querySelectorAll('.sparkle');
      existingSparkles.forEach(sparkle => sparkle.remove());
      
      // Добавляем новые блестки
      for (let i = 0; i < 10; i++) {
        createSparkle(gradient);
      }
    });
  }
  
  // Функция для создания блестки
  function createSparkle(container) {
    const sparkle = document.createElement('div');
    sparkle.classList.add('sparkle');
    
    // Случайное позиционирование
    sparkle.style.left = `${Math.random() * 100}%`;
    sparkle.style.top = `${Math.random() * 100}%`;
    
    // Случайная задержка для анимации
    sparkle.style.animationDelay = `${Math.random() * 3}s`;
    
    // Случайный размер
    const size = 2 + Math.random() * 3;
    sparkle.style.width = `${size}px`;
    sparkle.style.height = `${size}px`;
    
    // Случайная яркость
    const opacity = 0.3 + Math.random() * 0.7;
    sparkle.style.opacity = opacity;
    
    container.appendChild(sparkle);
    
    // Удаляем и пересоздаем блестку через случайное время
    setTimeout(() => {
      sparkle.remove();
      createSparkle(container);
    }, 3000 + Math.random() * 5000);
  }

  // Функция для очистки localStorage
  function clearLocalStorage() {
    localStorage.clear();
    registeredUsers = [];
    
    // Сбрасываем UI кнопки входа
    if (loginButton) {
      // Очищаем существующие обработчики
      const newButton = loginButton.cloneNode(true);
      loginButton.parentNode.replaceChild(newButton, loginButton);
      
      // Обновляем внешний вид кнопки
      newButton.innerHTML = `<i class="fas fa-user"></i>`;
      newButton.title = 'Войти в аккаунт';
      newButton.classList.remove('logged-in');
      
      // Устанавливаем обработчик для открытия формы входа
      newButton.addEventListener('click', showLoginModal);
    }
    
    // Удаляем все возможные меню пользователя
    deleteUserMenu();
    
    showNotification('Данные очищены', 'info');
  }

  // Функция получения IP адреса пользователя (асинхронная)
  async function getUserIP() {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      console.error('Ошибка при получении IP:', error);
      return 'unknown';
    }
  }

  // Инициализация AOS
  AOS.init({
    duration: 800,
    easing: 'ease-in-out',
    once: true
  });

  // Основные элементы интерфейса
  // const island = document.querySelector('.island'); // Заменено на left-panel
  const productCards = document.querySelectorAll('.product-card');
  const footer = document.querySelector('.footer');
  const accentButton = document.querySelector('.top-cloud__accent');
  const accentMenu = document.querySelector('.accent-menu');
  const accentMenuItems = document.querySelectorAll('.accent-menu__item');
  // const categoryButtons = document.querySelectorAll('.island__category'); // Заменено на left-panel
  const cartIcon = document.querySelector('.cart-icon');
  const cartPanel = document.querySelector('.cart-panel');
  var cartCount = document.querySelector('.cart-count');
  const cartItemsList = document.querySelector('.cart-panel__items');
  const cartTotal = document.querySelector('.cart-panel__total span');
  const cartCheckout = document.querySelector('.cart-panel__checkout');

  // Теперь, когда cartCount/cartIcon объявлены, можно безопасно обновить счётчик
  updateCartCount();

  // Создаем оверлей для затемнения страницы при открытом меню
  const overlayDiv = document.createElement('div');
  overlayDiv.className = 'overlay';
  overlayDiv.style.display = 'none';
  document.body.appendChild(overlayDiv);

  // Инициализация обработчика комбинации клавиш Left Alt + Left Ctrl
  initKeyboardShortcuts();

  // Инициализация темы при загрузке страницы
  const isDark = localStorage.getItem('theme') === 'dark';
  
  if (isDark) {
    document.body.setAttribute('data-theme', 'dark');
    document.documentElement.setAttribute('data-theme', 'dark');
    document.body.classList.add('dark');
    document.body.classList.remove('light');
    
    // Принудительно обновляем отображение иконок
    document.querySelectorAll('[data-action="toggle-theme"]').forEach(btn => {
      const sunIcon = btn.querySelector('i.fa-sun');
      const moonIcon = btn.querySelector('i.fa-moon');
      
      if (sunIcon && moonIcon) {
        sunIcon.style.cssText = 'display: none !important';
        moonIcon.style.cssText = 'display: inline-block !important';
      }
    });
    
    updateSettingsMenu();
  } else {
    // Светлая тема
    document.body.setAttribute('data-theme', 'light');
    document.documentElement.setAttribute('data-theme', 'light');
    document.body.classList.remove('dark');
    document.body.classList.add('light');
  }
  
  // Инициализация состояния звука
  if (localStorage.getItem('sound') === 'muted') {
    document.body.classList.add('muted');
    
    // Добавляем стиль для скрытия псевдоэлемента ::after
    if (!document.getElementById('fix-muted-icon-style')) {
      const fixStyle = document.createElement('style');
      fixStyle.id = 'fix-muted-icon-style';
      fixStyle.textContent = 'body.muted .accent-menu__item[data-action="toggle-sound"]::after { content: none !important; }';
      document.head.appendChild(fixStyle);
    }
    
    // Обновляем иконки звука
    const soundToggleButtons = document.querySelectorAll('[data-action="toggle-sound"]');
    soundToggleButtons.forEach(button => {
      const volumeIcon = button.querySelector('.fa-volume-up');
      const muteIcon = button.querySelector('.fa-volume-mute');
      if (volumeIcon && muteIcon) {
        // Используем !important для стилей, чтобы предотвратить конфликты стилей
        volumeIcon.style.cssText = 'display: none !important';
        muteIcon.style.cssText = 'display: inline-block !important';
      }
    });
    
    updateSettingsMenu();
  }

  // setTimeout(() => island.classList.add('visible'), 300); // Заменено на left-panel

  // Ensure all products are visible on load by default
  productCards.forEach((card, index) => {
    card.style.display = 'block';
    card.style.visibility = 'visible';
    card.style.opacity = '1';
    setTimeout(() => {
      card.classList.add('visible');
    }, index * 100);
  });

  // Set the first category button as active by default - ЗАМЕНЕНО НА LEFT-PANEL
  // if (categoryButtons.length > 0) {
  //   categoryButtons[0].classList.add('active');
  // }

  // Обработчик клика на категории - ЗАМЕНЕНО НА LEFT-PANEL
  // categoryButtons.forEach(button => {
  //   button.addEventListener('click', function() {
  //     const category = this.getAttribute('data-category');
  //     
  //     // Обновляем активную категорию
  //     categoryButtons.forEach(btn => btn.classList.remove('active'));
  //     this.classList.add('active');
  //     
  //     // Вызываем функцию загрузки товаров по категории из products-api.js
  //     if (window.productsApi && typeof window.productsApi.loadAndRenderProducts === 'function') {
  //       window.productsApi.loadAndRenderProducts(category);
  //     }
  //   });
  // });
  // 
  // // Отмечаем, что обработчики категорий уже инициализированы
  // window.categoryHandlersInitialized = true;
  // 
  // setTimeout(() => {
  //   categoryButtons.forEach((btn, index) => {
  //     setTimeout(() => {
  //       btn.classList.add('pulse');
  //       setTimeout(() => btn.classList.remove('pulse'), 500);
  //     }, index * 500);
  //   });
  // }, 600);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        footer.classList.add('visible');
        observer.unobserve(footer);
      }
    });
  }, { threshold: 0.1 });
  observer.observe(footer);

  // Обработчик клика для переключения меню
  if (accentButton) {
    accentButton.addEventListener('click', function() {
      const accentMenu = this.querySelector('.accent-menu');
      if (accentMenu) {
        const isHidden = accentMenu.hasAttribute('inert');
        
        if (isHidden) {
          accentMenu.removeAttribute('inert');
        } else {
          accentMenu.setAttribute('inert', '');
        }
      }
    });
  }

  // Закрытие меню при клике вне его
  document.addEventListener('click', function(event) {
    if (!event.target.closest('.top-cloud__accent')) {
      const accentMenu = document.querySelector('.accent-menu');
      if (accentMenu) {
        accentMenu.setAttribute('inert', '');
      }
    }
  });

  // Остальные обработчики для элементов меню и т.д.
  accentMenuItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = item.getAttribute('data-action');
      
      // Воспроизводим звук переключения
      if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
        window.settingsModule.playSound('switch');
      }
      
      if (action === 'toggle-theme') {
        // Плавное переключение темы с анимацией
        toggleThemeWithAnimation();
      } else if (action === 'toggle-sound') {
        document.body.classList.toggle('muted');
        const isMuted = document.body.classList.contains('muted');
        localStorage.setItem('sound', isMuted ? 'muted' : 'unmuted');
        
        // Переключаем иконки
        const volumeIcon = item.querySelector('.fa-volume-up');
        const muteIcon = item.querySelector('.fa-volume-mute');
        if (volumeIcon && muteIcon) {
          // Используем !important для стилей, чтобы предотвратить конфликты стилей
          volumeIcon.style.cssText = isMuted ? 'display: none !important' : 'display: inline-block !important';
          muteIcon.style.cssText = isMuted ? 'display: inline-block !important' : 'display: none !important';
        }
        
        // Добавляем стиль для скрытия псевдоэлемента ::after
        if (!document.getElementById('fix-muted-icon-style')) {
          const fixStyle = document.createElement('style');
          fixStyle.id = 'fix-muted-icon-style';
          fixStyle.textContent = 'body.muted .accent-menu__item[data-action="toggle-sound"]::after { content: none !important; }';
          document.head.appendChild(fixStyle);
        }
        
        // Обновляем настройки в модуле настроек
        if (window.settingsModule && typeof window.settingsModule.loadSettings === 'function') {
          const settings = window.settingsModule.loadSettings();
          settings.isSoundEnabled = !isMuted;
          window.settingsModule.saveSettings(settings);
        }
        
        updateSettingsMenu();
      } else if (action === 'scroll-top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (action === 'settings') {
        // Открываем модальное окно настроек
        showSettingsModal();
      } else if (action === 'orders') {
        showOrdersModal();
      }
    });
  });
  
  // Функция переключения темы с анимацией
  function toggleThemeWithAnimation() {
    // Создаем анимацию-вспышку перед сменой темы
    const flashOverlay = document.createElement('div');
    flashOverlay.className = 'theme-transition-overlay';
    document.body.appendChild(flashOverlay);
    
    // Получаем текущую тему
    const currentTheme = document.body.getAttribute('data-theme') || 'light';
    const isDarkNow = currentTheme === 'dark';
    
    // Определяем новую тему
    const newTheme = isDarkNow ? 'light' : 'dark';
    
    // Начинаем анимацию
    setTimeout(() => {
      flashOverlay.classList.add('active');
      
      // Меняем тему в середине анимации
      setTimeout(() => {
        // Устанавливаем атрибуты и классы для новой темы
        document.body.setAttribute('data-theme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
        
        // Меняем классы для обратной совместимости
        if (newTheme === 'dark') {
          document.body.classList.add('dark');
          document.body.classList.remove('light');
          document.documentElement.classList.add('dark');
          document.documentElement.classList.remove('light');
        } else {
          document.body.classList.remove('dark');
          document.body.classList.add('light');
          document.documentElement.classList.remove('dark');
          document.documentElement.classList.add('light');
        }
        
        // Принудительно обновляем отображение иконок
        document.querySelectorAll('[data-action="toggle-theme"]').forEach(btn => {
          const sunIcon = btn.querySelector('i.fa-sun');
          const moonIcon = btn.querySelector('i.fa-moon');
          
          if (sunIcon && moonIcon) {
            if (newTheme === 'dark') {
              sunIcon.style.cssText = 'display: none !important';
              moonIcon.style.cssText = 'display: inline-block !important';
            } else {
              sunIcon.style.cssText = 'display: inline-block !important';
              moonIcon.style.cssText = 'display: none !important';
            }
          }
        });
        
        // Завершаем анимацию
        setTimeout(() => {
          flashOverlay.classList.remove('active');
          setTimeout(() => {
            document.body.removeChild(flashOverlay);
          }, 300);
        }, 300);
        
        // Сохраняем состояние темы
        localStorage.setItem('theme', newTheme);
        
        // Обновляем настройки, если они поддерживаются
        if (window.settingsModule) {
          const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
          settings.isDarkMode = newTheme === 'dark';
          localStorage.setItem('userSettings', JSON.stringify(settings));
        }
        
        // Обновляем меню настроек, если оно доступно
        if (typeof updateSettingsMenu === 'function') {
          updateSettingsMenu();
        }
        
      }, 150);
    }, 50);
  }

  function updateCartCount() {
    if (!cartCount) return;
    
    const itemsCount = cartItems.length;
    cartCount.textContent = itemsCount;
    
    // Update cart icon state
    if (cartIcon) {
      if (itemsCount > 0) {
        cartIcon.classList.add('has-items');
        // Add pulse animation if first item
        if (itemsCount === 1) {
          cartIcon.classList.add('pulse');
          setTimeout(() => cartIcon.classList.remove('pulse'), 3000);
        }
      } else {
        cartIcon.classList.remove('has-items');
      }
    }
  }

  if (cartIcon) {
    cartIcon.addEventListener('click', () => {
      if (!cartPanel) return;
      cartPanel.setAttribute('aria-hidden', cartPanel.getAttribute('aria-hidden') === 'true' ? 'false' : 'true');
      renderCartItems();
    });
  }

  const cartPanelClose = document.querySelector('.cart-panel__close');
  if (cartPanelClose) {
    cartPanelClose.addEventListener('click', () => {
      if (!cartPanel) return;
      cartPanel.setAttribute('aria-hidden', 'true');
    });
  }

  const productButtons = document.querySelectorAll('.product-card__button');
  if (productButtons && productButtons.length > 0) {
    productButtons.forEach(button => {
      button.addEventListener('click', () => {
        if (!cartPanel) return;
        
        const card = button.closest('.product-card');
        if (!card) return;
        
        const titleEl = card.querySelector('.product-card__title');
        const priceEl = card.querySelector('.product-card__price');
        const imgEl = card.querySelector('img');
        
        if (!titleEl || !priceEl || !imgEl) return;
        
        const item = {
          id: Date.now(),
          title: titleEl.textContent,
          price: parseInt(priceEl.textContent.replace(/[^\d]/g, '')),
          image: imgEl.src,
          quantity: 1
        };
        
        // Add flying product effect
        createFlyingElement(imgEl, cartIcon);
        
        // Воспроизводим звук добавления в корзину
        if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
          window.settingsModule.playSound('add-to-cart');
        }
        
        // Check if item already exists
        const existingItemIndex = cartItems.findIndex(cartItem => cartItem.title === item.title);
        
        if (existingItemIndex !== -1) {
          cartItems[existingItemIndex].quantity += 1;
        } else {
          cartItems.push(item);
        }
        
        localStorage.setItem('cartItems', JSON.stringify(cartItems));
        updateCartCount();
        
        // Add animation to cart icon
        if (cartIcon) {
          cartIcon.classList.add('item-added');
          setTimeout(() => cartIcon.classList.remove('item-added'), 500);
        }
        
        // Add animation to cart count
        if (cartCount) {
          cartCount.classList.add('updating');
          setTimeout(() => cartCount.classList.remove('updating'), 500);
        }
        
        showNotification(`Товар "${item.title}" добавлен в корзину`, 'success');
      });
    });
  }
  
  // Function to create flying element animation
  function createFlyingElement(sourceImg, targetElement) {
    if (!sourceImg || !targetElement) return;
    
    // Create flying element
    const flyingImg = document.createElement('div');
    flyingImg.className = 'flying-product';
    
    // Get positions
    const imgRect = sourceImg.getBoundingClientRect();
    const targetRect = targetElement.getBoundingClientRect();
    
    // Set initial position and style
    flyingImg.style.cssText = `
      position: fixed;
      z-index: 9999;
      width: 50px;
      height: 50px;
      border-radius: 50%;
      background-image: url(${sourceImg.src});
      background-size: cover;
      background-position: center;
      top: ${imgRect.top + imgRect.height/2 - 25}px;
      left: ${imgRect.left + imgRect.width/2 - 25}px;
      box-shadow: 0 5px 15px rgba(0,0,0,0.1);
      transition: all 0.8s cubic-bezier(0.165, 0.84, 0.44, 1);
      opacity: 0;
      transform: scale(0.3);
    `;
    
    document.body.appendChild(flyingImg);
    
    // Start animation after a small delay
    setTimeout(() => {
      flyingImg.style.opacity = '1';
      flyingImg.style.transform = 'scale(1)';
    }, 50);
    
    // Move to target
    setTimeout(() => {
      flyingImg.style.top = `${targetRect.top + targetRect.height/2 - 25}px`;
      flyingImg.style.left = `${targetRect.left + targetRect.width/2 - 25}px`;
      flyingImg.style.transform = 'scale(0.2)';
      flyingImg.style.opacity = '0.8';
    }, 100);
    
    // Remove element after animation completes
    setTimeout(() => {
      if (flyingImg.parentNode) {
        flyingImg.parentNode.removeChild(flyingImg);
      }
    }, 1000);
  }

  function renderCartItems() {
    if (!cartItemsList || !cartPanel) return;
    
    // Clear the list
    cartItemsList.innerHTML = '';
    
    // Get cart items from local storage
    const items = JSON.parse(localStorage.getItem('cartItems')) || [];
    
    // Update the total
    let total = 0;
    
    if (items.length === 0) {
      // Show empty cart message with icon and animation
      cartItemsList.innerHTML = `
        <li class="cart-empty">
          <div class="cart-empty__icon">
            <i class="fas fa-shopping-basket"></i>
          </div>
          <p>Ваша корзина пуста</p>
          <small>Добавьте товары, чтобы оформить заказ</small>
        </li>`;
    } else {
      // Render each item with staggered animation
      items.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        
        const itemElement = document.createElement('li');
        itemElement.className = 'cart-item';
        itemElement.style.animationDelay = `${index * 0.1}s`;
        
        itemElement.innerHTML = `
          <div class="cart-item__image">
            <img src="${item.image}" alt="${item.title}">
          </div>
          <div class="cart-item__content">
            <div class="cart-item__top">
              <h3 class="cart-item__title">${item.title}</h3>
              <button class="cart-item__remove" data-id="${item.id}" title="Удалить товар">
                <i class="fas fa-times"></i>
              </button>
            </div>
            <div class="cart-item__bottom">
              <div class="cart-item__price">${item.price} ₽</div>
              <div class="cart-item__quantity">
                <button class="quantity-btn decrease" data-id="${item.id}">
                  <i class="fas fa-minus"></i>
                </button>
                <span>${item.quantity}</span>
                <button class="quantity-btn increase" data-id="${item.id}">
                  <i class="fas fa-plus"></i>
                </button>
              </div>
            </div>
            <div class="cart-item__total">
              Итого: <span>${itemTotal} ₽</span>
            </div>
          </div>
        `;
        
        cartItemsList.appendChild(itemElement);
        
        // Add event listeners for quantity buttons with feedback effects
        const decreaseBtn = itemElement.querySelector('.decrease');
        const increaseBtn = itemElement.querySelector('.increase');
        const removeBtn = itemElement.querySelector('.cart-item__remove');
        
        decreaseBtn.addEventListener('click', () => {
          decreaseBtn.classList.add('clicked');
          setTimeout(() => decreaseBtn.classList.remove('clicked'), 300);
          updateItemQuantity(item.id, -1);
        });
        
        increaseBtn.addEventListener('click', () => {
          increaseBtn.classList.add('clicked');
          setTimeout(() => increaseBtn.classList.remove('clicked'), 300);
          updateItemQuantity(item.id, 1);
        });
        
        removeBtn.addEventListener('click', () => {
          itemElement.classList.add('removing');
          setTimeout(() => {
            removeItemFromCart(item.id);
          }, 300);
        });
      });
    }
    
    // Update total display with animation
    if (cartTotal) {
      const oldTotal = parseInt(cartTotal.textContent.replace(/[^\d]/g, '')) || 0;
      
      if (oldTotal !== total) {
        cartTotal.classList.add('updating');
        setTimeout(() => {
          cartTotal.textContent = `${total} ₽`;
          cartTotal.classList.remove('updating');
        }, 300);
      } else {
        cartTotal.textContent = `${total} ₽`;
      }
    }
    
    // Enable/disable checkout button
    if (cartCheckout) {
      cartCheckout.disabled = items.length === 0;
      
      // Add handler for the checkout button
      cartCheckout.addEventListener('click', function(e) {
        createRippleEffect(e);
        
        // Используем только новый модуль оформления заказа
        if (window.checkoutModule && typeof window.checkoutModule.showCheckout === 'function') {
          window.checkoutModule.showCheckout();
        }
      });
    }
    
    // Add ripple effect to buttons
    function createRippleEffect(event) {
      const button = event.currentTarget;
      
      const circle = document.createElement('span');
      const diameter = Math.max(button.clientWidth, button.clientHeight);
      
      circle.style.width = circle.style.height = `${diameter}px`;
      circle.style.left = `${event.clientX - button.getBoundingClientRect().left - diameter / 2}px`;
      circle.style.top = `${event.clientY - button.getBoundingClientRect().top - diameter / 2}px`;
      circle.classList.add('ripple');
      
      const ripple = button.querySelector('.ripple');
      if (ripple) {
        ripple.remove();
      }
      
      button.appendChild(circle);
    }
  }

  function updateItemQuantity(itemId, change) {
    let items = JSON.parse(localStorage.getItem('cartItems')) || [];
    
    const itemIndex = items.findIndex(item => item.id === itemId);
    if (itemIndex === -1) return;
    
    const item = items[itemIndex];
    
    // Проверяем наличие при увеличении количества (change > 0)
    if (change > 0) {
      if (typeof window.checkStockAvailability === 'function') {
        const stockCheck = window.checkStockAvailability(itemId, change);
        
        if (!stockCheck.available && stockCheck.stock !== null) {
          // Товар недоступен в нужном количестве
          let message = '';
          if (stockCheck.stock === 0) {
            message = `Товар "${item.title}" отсутствует в наличии`;
          } else {
            message = `Доступно только ${stockCheck.stock} шт. товара "${item.title}". В корзине уже ${stockCheck.inCart} шт.`;
          }
          
          if (typeof window.showNotification === 'function') {
            window.showNotification(message, 'warning');
          }
          
          // Не увеличиваем количество
          return;
        }
      }
    }
    
    items[itemIndex].quantity += change;
    
    if (items[itemIndex].quantity <= 0) {
      items.splice(itemIndex, 1);
    }
    
    localStorage.setItem('cartItems', JSON.stringify(items));
    updateCartCount();
    renderCartItems();
  }

  function removeItemFromCart(itemId) {
    let items = JSON.parse(localStorage.getItem('cartItems')) || [];
    
    const newItems = items.filter(item => item.id !== itemId);
    
    localStorage.setItem('cartItems', JSON.stringify(newItems));
    updateCartCount();
    renderCartItems();
    
    // Воспроизводим звук уведомления
    if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
      window.settingsModule.playSound('notification');
    }
    
    showNotification('Товар удален из корзины', 'info');
  }

  function updateSettingsMenu() {
    // Используем модуль настроек, если он доступен
    if (window.settingsModule && typeof window.settingsModule.loadSettings === 'function') {
      const settings = window.settingsModule.loadSettings();
      
      // Обновляем элементы интерфейса в соответствии с текущими настройками
      const menuThemeToggle = document.querySelector('.theme-toggle');
      const menuSoundToggle = document.querySelector('[data-action="toggle-sound"]');
      
      if (menuThemeToggle) {
        const sunIcon = menuThemeToggle.querySelector('.fa-sun');
        const moonIcon = menuThemeToggle.querySelector('.fa-moon');
        
        if (settings.isDarkMode) {
          menuThemeToggle.setAttribute('data-current', 'dark');
          if (sunIcon && moonIcon) {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'inline-block';
          }
        } else {
          menuThemeToggle.setAttribute('data-current', 'light');
          if (sunIcon && moonIcon) {
            sunIcon.style.display = 'inline-block';
            moonIcon.style.display = 'none';
          }
        }
      }
      
      if (menuSoundToggle) {
        const volumeIcon = menuSoundToggle.querySelector('.fa-volume-up');
        const muteIcon = menuSoundToggle.querySelector('.fa-volume-mute');
        
        if (settings.isSoundEnabled) {
          menuSoundToggle.setAttribute('data-current', 'unmuted');
          if (volumeIcon && muteIcon) {
            volumeIcon.style.cssText = 'display: inline-block !important';
            muteIcon.style.cssText = 'display: none !important';
          }
        } else {
          menuSoundToggle.setAttribute('data-current', 'muted');
          if (volumeIcon && muteIcon) {
            volumeIcon.style.cssText = 'display: none !important';
            muteIcon.style.cssText = 'display: inline-block !important';
          }
        }
      }
      
      return;
    }
    
    
  }

  // Функция showNotification заменена на импортированную из notification.js
  function showNotification(message, type = 'info', duration = 3000) {
    // Проверяем, доступна ли глобальная функция showNotification из notification.js
    if (window.showNotification && typeof window.showNotification === 'function' && window !== this) {
      // Вызываем глобальную функцию
      return window.showNotification(message, type, duration, true);
    } else {
      console.warn('Функция showNotification из notification.js не найдена, используем локальную версию');

      // Резервная реализация (упрощенная версия)
      const notification = document.createElement('div');
      notification.className = `notification notification--${type}`;
      notification.innerHTML = `
        <div class="notification__icon">
          <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
        </div>
        <div class="notification__content">
          <p>${message}</p>
        </div>
        <button class="notification__close">&times;</button>
      `;
      
      document.body.appendChild(notification);
      setTimeout(() => notification.classList.add('active'), 10);
      
      const closeBtn = notification.querySelector('.notification__close');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => {
          notification.classList.remove('active');
          setTimeout(() => notification.remove(), 300);
        });
      }
      
      if (duration > 0) {
        setTimeout(() => {
          notification.classList.remove('active');
          setTimeout(() => notification.remove(), 300);
        }, duration);
      }
      
      return {
        close: () => {
          notification.classList.remove('active');
          setTimeout(() => notification.remove(), 300);
        },
        update: (newMessage) => {
          const messageElement = notification.querySelector('.notification__content p');
          if (messageElement) messageElement.textContent = newMessage;
        },
        setType: (newType) => {
          notification.className = `notification notification--${newType} active`;
        }
      };
    }
  }

  // Функция для создания эффекта частиц при успешном входе
  function createSuccessParticles(customColors) {
    // Воспроизводим звук успеха, если он еще не был воспроизведен
    if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
      window.settingsModule.playSound('success');
    }
    
    const particlesContainer = document.createElement('div');
    particlesContainer.className = 'login-success-particles';
    document.body.appendChild(particlesContainer);
    
    // Добавляем стили для частиц
    if (!document.getElementById('particles-styles')) {
      const style = document.createElement('style');
      style.id = 'particles-styles';
      style.textContent = `
        .login-success-particles {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 9999;
        }
        .particle {
          position: absolute;
          border-radius: 50%;
          width: 8px;
          height: 8px;
          animation: particle-animation 1s ease-out forwards;
        }
        @keyframes particle-animation {
          0% {
            opacity: 1;
            transform: scale(0);
          }
          100% {
            opacity: 0;
            transform: scale(1) translate(var(--tx), var(--ty));
          }
        }
      `;
      document.head.appendChild(style);
    }
    
    // Получаем позицию модального окна
    const modalRect = document.querySelector('.login-modal__content').getBoundingClientRect();
    const centerX = modalRect.left + modalRect.width / 2;
    const centerY = modalRect.top + modalRect.height / 2;
    
    // Используем цвета по умолчанию или пользовательские
    const colors = customColors || ['#ff7b89', '#8a5082', '#6f5980', '#4ade80', '#60a5fa'];
    
    // Создаем частицы
    for (let i = 0; i < 50; i++) {
      const particle = document.createElement('div');
      particle.className = 'particle';
      
      // Рандомное положение и траектория
      const angle = Math.random() * Math.PI * 2;
      const distance = 50 + Math.random() * 100;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance;
      
      // Рандомный цвет из палитры
      const color = colors[Math.floor(Math.random() * colors.length)];
      
      // Рандомный размер
      const size = 4 + Math.random() * 8;
      
      // Устанавливаем стили
      particle.style.backgroundColor = color;
      particle.style.width = `${size}px`;
      particle.style.height = `${size}px`;
      particle.style.left = `${centerX}px`;
      particle.style.top = `${centerY}px`;
      particle.style.setProperty('--tx', `${tx}px`);
      particle.style.setProperty('--ty', `${ty}px`);
      
      // Добавляем небольшую задержку для каждой частицы
      particle.style.animationDelay = `${Math.random() * 0.2}s`;
      
      particlesContainer.appendChild(particle);
    }
    
    // Удаляем контейнер после анимации
      setTimeout(() => {
      particlesContainer.remove();
    }, 1500);
  }

  // Добавляем стили для анимации успешного входа
  if (!document.getElementById('login-success-styles')) {
    const style = document.createElement('style');
    style.id = 'login-success-styles';
    style.textContent = `
      .success-login .login-modal__content {
        animation: success-glow 1.2s;
      }
      
      @keyframes success-glow {
        0% {
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        }
        50% {
          box-shadow: 0 0 30px 10px rgba(74, 222, 128, 0.6);
        }
        100% {
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        }
      }
    `;
    document.head.appendChild(style);
  }

  // Filter products
  categoryButtons.forEach(button => {
    button.addEventListener('click', () => {
      const category = button.getAttribute('data-category');
      
      // Update active state
      categoryButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      
      // Add animation to the active button
      button.classList.add('pulse');
      setTimeout(() => button.classList.remove('pulse'), 500);
      
      // Filter products
      productCards.forEach(card => {
        const cardCategory = card.getAttribute('data-category');
        
        if (category === 'all' || cardCategory === category) {
          card.style.display = 'block';
          setTimeout(() => {
            card.classList.add('visible');
          }, 100);
        } else {
          card.classList.remove('visible');
          setTimeout(() => {
            card.style.display = 'none';
          }, 300);
        }
      });
    });
  });

  // Search functionality - УДАЛЕНО, теперь используется модуль product-search.js

  // Helper functions
  function debounce(func, wait) {
    let timeout;
    return function() {
      const context = this, args = arguments;
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        func.apply(context, args);
      }, wait);
    };
  }

  // Обработчики для модального окна входа
  const loginButton = document.getElementById('loginButton');
  const loginModal = document.getElementById('loginModal');
  const closeLoginButton = document.querySelector('.login-modal__close');
  
  // Формы
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const forgotPasswordForm = document.getElementById('forgotPasswordForm');
  
  // Кнопки переключения форм
  const showRegisterFormButton = document.getElementById('showRegisterForm');
  const showLoginFormButton = document.getElementById('showLoginForm');
  const forgotPasswordButton = document.getElementById('forgotPassword');
  const backToLoginButton = document.getElementById('backToLogin');
  
  // Открытие модального окна входа
  if (loginButton && loginModal) {
    // Отключаем обработчик в desktop.js, так как используем login-system.js
    /*
    loginButton.addEventListener('click', function() {
      // Используем классы вместо aria-hidden для лучшей доступности
      loginModal.classList.add('active');
      document.body.style.overflow = 'hidden';
      
      // Удаляем атрибут aria-hidden, если он был установлен
      if (loginModal.hasAttribute('aria-hidden')) {
        loginModal.removeAttribute('aria-hidden');
      }
      
      // Сбросить формы при открытии
      if (loginForm) loginForm.reset();
      if (registerForm) registerForm.reset();
      if (forgotPasswordForm) forgotPasswordForm.reset();
      
      // Показать форму входа по умолчанию
      showForm('login');
    });
    */
  }
  
  // Закрытие модального окна
  if (closeLoginButton && loginModal) {
    // Отключаем обработчик в desktop.js, так как используем login-system.js
    /*
    closeLoginButton.addEventListener('click', function() {
      // Используем классы вместо aria-hidden для лучшей доступности
      loginModal.classList.remove('active');
      document.body.style.overflow = '';
      
      // Удаляем атрибут aria-hidden, если он был установлен
      if (loginModal.hasAttribute('aria-hidden')) {
        loginModal.removeAttribute('aria-hidden');
      }
    });
    */
  }
  
  // Закрытие модального окна по клику вне его содержимого
  /*
  window.addEventListener('click', function(e) {
    if (e.target === loginModal) {
      // Используем классы вместо aria-hidden для лучшей доступности
      loginModal.classList.remove('active');
      document.body.style.overflow = '';
      
      // Удаляем атрибут aria-hidden, если он был установлен
      if (loginModal.hasAttribute('aria-hidden')) {
        loginModal.removeAttribute('aria-hidden');
      }
    }
  });
  */
  
  // Переключение между формами
  if (showRegisterFormButton) {
    // Отключаем обработчик в desktop.js, так как используем login-system.js
    /*
    showRegisterFormButton.addEventListener('click', function(e) {
      e.preventDefault();
      showForm('register');
    });
    */
  }
  
  if (showLoginFormButton) {
    // Отключаем обработчик в desktop.js, так как используем login-system.js
    /*
    showLoginFormButton.addEventListener('click', function(e) {
      e.preventDefault();
      showForm('login');
    });
    */
  }
  
  if (forgotPasswordButton) {
    // Отключаем обработчик в desktop.js, так как используем login-system.js
    /*
    forgotPasswordButton.addEventListener('click', function(e) {
      e.preventDefault();
      showForm('forgot');
    });
    */
  }
  
  if (backToLoginButton) {
    // Отключаем обработчик в desktop.js, так как используем login-system.js
    /*
    backToLoginButton.addEventListener('click', function(e) {
      e.preventDefault();
      showForm('login');
    });
    */
  }
  
  // Функция для отображения нужной формы
  function showForm(formType) {
    // Используем функцию switchTab из login-system.js вместо локальной реализации
    if (typeof window.switchTab === 'function') {
      window.switchTab(formType);
      return;
    }
    
    // Используем функцию из login-system.js вместо локальной реализации
    if (typeof window.showForm === 'function' && window.showForm !== showForm) {
      window.showForm(formType);
      return;
    }
    
    
    /*
    if (loginForm) loginForm.style.display = formType === 'login' ? 'block' : 'none';
    if (registerForm) registerForm.style.display = formType === 'register' ? 'block' : 'none';
    if (forgotPasswordForm) forgotPasswordForm.style.display = formType === 'forgot' ? 'block' : 'none';
    
    // Для анимации повторно применить CSS классы
    if (formType === 'login' && loginForm) {
      refreshFormAnimation(loginForm);
    } else if (formType === 'register' && registerForm) {
      refreshFormAnimation(registerForm);
    } else if (formType === 'forgot' && forgotPasswordForm) {
      refreshFormAnimation(forgotPasswordForm);
    }
    */
  }
  
  // Функция для повторного запуска анимации формы
  function refreshFormAnimation(form) {
    const formGroups = form.querySelectorAll('.form-group');
    const formActions = form.querySelector('.form-actions');
    const loginOption = form.querySelector('.login-option');
    
    // Удалить и снова применить анимацию для полей формы
    formGroups.forEach((group, index) => {
      group.style.animation = 'none';
      group.offsetHeight; // Триггер перерисовки
      group.style.animation = `formFieldAppear 0.5s forwards ${index * 0.1}s`;
    });
    
    if (formActions) {
      formActions.style.animation = 'none';
      formActions.offsetHeight;
      formActions.style.animation = `formFieldAppear 0.5s forwards ${formGroups.length * 0.1}s`;
    }
    
    if (loginOption) {
      loginOption.style.animation = 'none';
      loginOption.offsetHeight;
      loginOption.style.animation = `formFieldAppear 0.5s forwards ${(formGroups.length * 0.1) + 0.1}s`;
    }
  }
  
  // Обработка отправки формы входа
  if (loginForm) {
    loginForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      
      // Показываем анимацию загрузки на кнопке
      const submitBtn = this.querySelector('.btn-login');
      if (!submitBtn) {
        console.error('Кнопка входа не найдена в форме');
        return;
      }
      const originalText = submitBtn.textContent || 'Вход';
      submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Вход...';
      submitBtn.disabled = true;
      
      try {
        // Логиним пользователя через сервер
        const result = await loginUser(email, password);
        
        if (result.success) {
          // Обновляем данные текущего пользователя
          const userData = { 
            name: result.user.name, 
            email: result.user.email,
            loggedIn: true,
            loginTime: new Date().toISOString()
          };
          localStorage.setItem('userData', JSON.stringify(userData));
          
          // Сбрасываем состояние кнопки
          submitBtn.innerHTML = originalText;
          submitBtn.disabled = false;
          
          // Воспроизводим звук успеха
          if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
            window.settingsModule.playSound('success');
          }
          
          // Анимация успешного входа
          loginModal.classList.add('success-login');
          
          // Добавляем эффект пульсации на форме
          const formElement = loginForm.parentElement;
          formElement.classList.add('form-success-animation');
          
          // Создаем эффект частиц успеха
          createSuccessParticles();
          
          // Закрываем модальное окно с задержкой и обновляем UI
          setTimeout(() => {
            if (loginModal.hasAttribute('aria-hidden')) {
              loginModal.removeAttribute('aria-hidden');
            }
            loginModal.classList.remove('active');
            loginModal.classList.remove('success-login');
            formElement.classList.remove('form-success-animation');
            
            // Обновить UI после входа
            updateUIAfterLogin(result.user.name);
            
            // Показываем красивое уведомление
            showNotification('Вы успешно вошли в систему', 'success');
          }, 1200);
        } else {
          // Ошибка входа
          submitBtn.innerHTML = originalText;
          submitBtn.disabled = false;
          
          // Воспроизводим звук ошибки
          if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
            window.settingsModule.playSound('error');
          }
          
          showNotification(result.message || 'Неверный email или пароль', 'error');
        }
      } catch (error) {
        console.error('Ошибка при входе:', error);
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        showNotification('Ошибка соединения с сервером', 'error');
      }
    });
  }
  
  // Обработка отправки формы регистрации
  if (registerForm) {
    registerForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const name = document.getElementById('registerName').value;
      const email = document.getElementById('registerEmail').value;
      const password = document.getElementById('registerPassword').value;
      const passwordConfirm = document.getElementById('registerPasswordConfirm').value;
      
      // Проверяем совпадение паролей
      if (password !== passwordConfirm) {
        showNotification('Пароли не совпадают', 'error');
        return;
      }
      
      // Показываем анимацию загрузки на кнопке
      const submitBtn = this.querySelector('.btn-register');
      if (!submitBtn) {
        console.error('Кнопка регистрации не найдена в форме');
        return;
      }
      const originalText = submitBtn.textContent || 'Регистрация';
      submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Регистрация...';
      submitBtn.disabled = true;
      
      try {
        // Регистрируем пользователя через сервер
        const result = await registerUser(name, email, password);
        
        if (result.success) {
          // Обновляем данные текущего пользователя
          const userData = { 
            name: name, 
            email: email,
            loggedIn: true,
            registrationDate: new Date().toISOString()
          };
          localStorage.setItem('userData', JSON.stringify(userData));
          
          // Сбрасываем состояние кнопки
          submitBtn.innerHTML = originalText;
          submitBtn.disabled = false;
          
          // Воспроизводим звук успеха
          if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
            window.settingsModule.playSound('success');
          }
          
          // Анимация успешной регистрации
          registerModal.classList.add('success-register');
          
          // Добавляем эффект пульсации на форме
          const formElement = registerForm.parentElement;
          formElement.classList.add('form-success-animation');
          
          // Создаем эффект частиц успеха
          createSuccessParticles();
          
          // Закрываем модальное окно с задержкой и обновляем UI
          setTimeout(() => {
            if (registerModal.hasAttribute('aria-hidden')) {
              registerModal.removeAttribute('aria-hidden');
            }
            registerModal.classList.remove('active');
            registerModal.classList.remove('success-register');
            formElement.classList.remove('form-success-animation');
            
            // Обновить UI после регистрации
            updateUIAfterLogin(name);
            
            // Показываем красивое уведомление
            showNotification('Регистрация прошла успешно', 'success');
          }, 1200);
        } else {
          // Ошибка регистрации
          submitBtn.innerHTML = originalText;
          submitBtn.disabled = false;
          
          // Воспроизводим звук ошибки
          if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
            window.settingsModule.playSound('error');
          }
          
          showNotification(result.message || 'Ошибка при регистрации', 'error');
        }
      } catch (error) {
        console.error('Ошибка при регистрации:', error);
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        showNotification('Ошибка соединения с сервером', 'error');
      }
    });
  }
  
  // Обработка формы восстановления пароля
  if (forgotPasswordForm) {
    // Отключаем обработчик в desktop.js, так как используем login-system.js
    /*
    forgotPasswordForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const email = document.getElementById('forgotEmail').value;
      
      // Здесь будет логика восстановления пароля
      
      // Пример успешной отправки
      showNotification('Инструкции по восстановлению пароля отправлены на ваш email', 'success');
      
      // Используем классы вместо aria-hidden для лучшей доступности
      loginModal.classList.remove('active');
      document.body.style.overflow = '';
      
      // Удаляем атрибут aria-hidden, если он был установлен
      if (loginModal.hasAttribute('aria-hidden')) {
        loginModal.removeAttribute('aria-hidden');
      }
    });
    */
  }
  
  // Функция обновления UI после авторизации
  function updateUIAfterLogin(userName) {
    // Изменяем иконку и стиль кнопки входа
    if (loginButton) {
      // Сохраняем информацию о пользователе
      localStorage.setItem('userLoggedIn', 'true');
      localStorage.setItem('userName', userName);
      
      // Обновляем UI
      loginButton.innerHTML = `<i class="fas fa-user-check"></i>`;
      loginButton.title = `Привет, ${userName}`;
      
      // Добавляем класс для стилизации авторизованного пользователя
      loginButton.classList.add('logged-in');
      
      // Добавляем обработчик для кнопки, который будет показывать меню пользователя
      loginButton.addEventListener('click', function() {
        // Используем функцию showUserMenu из login-system.js, если она доступна
        if (typeof window.showUserMenu === 'function') {
          window.showUserMenu(this);
          return;
        }
        
        // Резервная логика, если функция из login-system.js недоступна
        // Проверяем существование элемента .island и его видимость
        const islandElement = document.querySelector('.island');
        const isIslandVisible = islandElement && 
                               (islandElement.style.visibility !== 'hidden' && 
                                islandElement.style.opacity !== '0');
        
        // Проверяем, открыто ли модальное окно профиля
        const profileModal = document.querySelector('.modal-profile');
        const isProfileModalOpen = profileModal && !profileModal.hasAttribute('inert');
        
        // Если модальное окно профиля открыто, закрываем его
        if (isProfileModalOpen) {
          profileModal.className = 'modal-profile'; // Сбрасываем класс, чтобы закрыть
          
          // Восстанавливаем видимость island при закрытии модального окна
          if (islandElement) {
            islandElement.style.visibility = '';
            islandElement.style.opacity = '';
            islandElement.style.transform = '';
          }
          return;
        }
        
        // Если модальное окно профиля не открыто, показываем меню пользователя
        const userMenu = createUserMenu();
        
        // Используем классы вместо aria-hidden для лучшей доступности
        const isMenuHidden = !userMenu.classList.contains('visible');
        if (isMenuHidden) {
            userMenu.classList.add('visible');
        } else {
            userMenu.classList.remove('visible');
        }
        
        // Удаляем атрибут aria-hidden, если он был установлен
        if (userMenu.hasAttribute('aria-hidden')) {
            userMenu.removeAttribute('aria-hidden');
        }
        
        // Добавляем обработчик для закрытия меню при клике вне его
        if (userMenu.classList.contains('visible')) {
          setTimeout(() => {
            document.addEventListener('click', closeUserMenuOutside);
          }, 0);
        } else {
          document.removeEventListener('click', closeUserMenuOutside);
        }
      });
    }
  }
  
  // Функция для показа модального окна входа
  function showLoginModal() {
    // Используем функцию openModal из login-system.js, если она доступна
    if (typeof window.openModal === 'function') {
      window.openModal();
      return;
    }
    
    // Используем функцию из login-system.js вместо локальной реализации
    if (typeof window.showLoginModal === 'function' && window.showLoginModal !== showLoginModal) {
      window.showLoginModal();
      return;
    }
    
    // Резервная реализация, если функция из login-system.js недоступна
    
    /*
    // Проверяем, нет ли уже открытого модального окна
    const isModalAlreadyOpen = document.querySelector('.auth-modal.active') || 
                              document.querySelector('.modal-checkout[aria-hidden="false"]');
    
    if (isModalAlreadyOpen) {
      setTimeout(() => showLoginModal(), 500);
      return;
    }
    
    const authModal = document.querySelector('.auth-modal');
    if (!authModal) {
      return;
    }
    
    // Предотвращаем множественные вызовы
    if (window._loginModalOpening) return;
    window._loginModalOpening = true;
    
    // Задержка для гарантии успешного завершения предыдущих анимаций
    setTimeout(() => {
      authModal.classList.add('active');
      document.body.style.overflow = 'hidden';
      
      // Reset forms
      const forms = document.querySelectorAll('.auth-form');
      forms.forEach(form => {
        if (form) {
        form.reset();
        const formGroups = form.querySelectorAll('.form-group');
          formGroups.forEach(group => {
            if (group) group.classList.remove('error');
          });
        }
      });
      
      // Show login form by default
      const tabs = document.querySelectorAll('.auth-tab');
      tabs.forEach(tab => {
        if (tab) {
        if (tab.getAttribute('data-tab') === 'login') {
          tab.classList.add('active');
        } else {
          tab.classList.remove('active');
          }
        }
      });
      
      const loginForm = document.getElementById('loginForm');
      const registerForm = document.getElementById('registerForm');
      const forgotPasswordForm = document.getElementById('forgotPasswordForm');
      const successScreen = document.querySelector('.auth-success');
      
      if (loginForm) loginForm.classList.add('active');
      if (registerForm) registerForm.classList.remove('active');
      if (forgotPasswordForm) forgotPasswordForm.classList.remove('active');
      if (successScreen) successScreen.style.display = 'none';
      
      // Задержка перед созданием интерактивного фона, чтобы снизить нагрузку
      setTimeout(() => {
        // Генерация интерактивного фона
        createInteractiveBackground();
        // Сбрасываем флаг открытия
        window._loginModalOpening = false;
      }, 300);
    }, 100);
    */
  }

  // Функция для создания интерактивного фона
  function createInteractiveBackground() {
    // Проверяем, не выполняется ли уже создание фона
    if (window._creatingInteractiveBackground) return;
    window._creatingInteractiveBackground = true;
    
    // Находим нужные элементы
    const background = document.querySelector('.animated-background');
    const diagonalLines = document.querySelector('.diagonal-lines');
    
    if (!background || !diagonalLines) {
      window._creatingInteractiveBackground = false;
      return;
    }
    
    // Очищаем контейнеры
    diagonalLines.innerHTML = '';
    
    // Снижаем количество элементов для оптимизации производительности
    
    // Создаем диагональные линии (снижено количество)
    const createLines = () => {
      // Создаем только 5 линий вместо 15
      for (let i = 0; i < 5; i++) {
        createDiagonalLine(diagonalLines);
      }
      
      // Создаем элегантные подчеркивания (снижено количество)
      setTimeout(() => {
        // Проверяем, что background все еще существует
        if (!background) {
          window._creatingInteractiveBackground = false;
          return;
        }
        
        // Создаем только 2 подчеркивания вместо 6
        for (let i = 0; i < 2; i++) {
          createElegantUnderline(background);
        }
        
        // Создаем минималистичные круги с задержкой
        setTimeout(() => {
          // Проверяем, что background все еще существует
          if (!background) {
            window._creatingInteractiveBackground = false;
            return;
          }
          
          // Создаем только 2 круга вместо 4
          for (let i = 0; i < 2; i++) {
            createMinimalCircle(background);
          }
          
          // Создаем акцентные точки с задержкой (снижено количество)
          setTimeout(() => {
            // Проверяем, что background все еще существует
            if (!background) {
              window._creatingInteractiveBackground = false;
              return;
            }
            
            // Создаем только 8 точек вместо 25
            for (let i = 0; i < 8; i++) {
              createAccentDot(background);
            }
            
            // Создаем элемент фокуса для дополнительного эффекта динамичности
            setTimeout(() => {
              const focusElement = document.querySelector('.focus-element');
              if (focusElement) {
                animateFocusElementColor(focusElement);
              }
              window._creatingInteractiveBackground = false;
            }, 100);
          }, 100);
        }, 100);
      }, 100);
    };
    
    // Запускаем процесс создания элементов с небольшой задержкой
    setTimeout(createLines, 100);
  }

  // Функция анимации цвета для элемента фокуса
  function animateFocusElementColor(element) {
    const transitionDuration = 10000; // 10 секунд
    const colors = getSiteColorPalette();
    let currentIndex = 0;
    
    // Начальные стили
    element.style.background = `radial-gradient(circle, ${colors[0].replace('0.8', '0.05')} 0%, rgba(255,255,255,0) 70%)`;
    
    // Функция для циклической смены цвета
    function cycleColors() {
      currentIndex = (currentIndex + 1) % colors.length;
      const newColor = colors[currentIndex].replace('0.8', '0.05'); // Уменьшаем непрозрачность для радиального градиента
      
      element.style.transition = `background ${transitionDuration/2}ms ease-in-out`;
      element.style.background = `radial-gradient(circle, ${newColor} 0%, rgba(255,255,255,0) 70%)`;
      
      setTimeout(cycleColors, transitionDuration);
    }
    
    // Запускаем анимацию
    setTimeout(cycleColors, transitionDuration);
  }

  // Function to get site color palette
  function getSiteColorPalette() {
    return [
      'rgba(188, 184, 138, 0.8)', // --primary-color
      'rgba(201, 137, 123, 0.8)', // --primary-light
      'rgba(163, 158, 118, 0.8)', // --primary-dark
      'rgba(188, 184, 138, 0.5)',
      'rgba(201, 137, 123, 0.5)',
      'rgba(163, 158, 118, 0.5)',
      'rgba(255, 255, 255, 0.2)'
    ];
  }

  // Function to get a random color from the palette
  function getRandomColor() {
    const colors = getSiteColorPalette();
    return colors[Math.floor(Math.random() * colors.length)];
  }

  // Function to cycle to next color in the palette
  function getNextColor(currentColor) {
    const colors = getSiteColorPalette();
    const currentIndex = colors.indexOf(currentColor);
    const nextIndex = (currentIndex + 1) % colors.length;
    return colors[nextIndex] || colors[0]; // Fallback to first color if not found
  }

  function createDiagonalLine(container) {
    const line = document.createElement('div');
    line.className = 'diagonal-line';
    
    // Случайное положение
    line.style.left = (Math.random() * 120 - 10) + '%';
    
    // Устанавливаем исходный цвет из палитры
    line.style.backgroundColor = getRandomColor();
    
    // Добавляем в контейнер
    container.appendChild(line);
    
    // Инициируем циклическую смену цветов
    cycleDiagonalLineColor(line);
  }

  // Функция для циклической смены цветов диагональной линии
  function cycleDiagonalLineColor(line) {
    const transitionDuration = 5000 + Math.random() * 10000; // 5-15 сек
    
    setTimeout(() => {
      // Плавная смена цвета
      line.style.transition = `background-color ${transitionDuration/2}ms ease-in-out`;
      line.style.backgroundColor = getRandomColor();
      
      // Продолжаем цикл
      setTimeout(() => {
        cycleDiagonalLineColor(line);
      }, transitionDuration);
    }, transitionDuration/2);
  }

  // Функция создания минималистичного круга
  function createMinimalCircle(container) {
    const circle = document.createElement('div');
    circle.className = 'minimal-circle';
    
    // Случайное положение
    circle.style.left = (Math.random() * 100) + '%';
    circle.style.top = (Math.random() * 100) + '%';
    
    // Случайный размер
    const size = 120 + Math.random() * 100;
    circle.style.width = size + 'px';
    circle.style.height = size + 'px';
    
    // Цвет из палитры
    circle.style.borderColor = getRandomColor();
    
    // Начальная прозрачность
    circle.style.opacity = '0';
    
    // Добавляем в контейнер
    container.appendChild(circle);
    
    // Запускаем анимацию
    animateMinimalCircle(circle);
  }

  // Функция анимации минималистичного круга
  function animateMinimalCircle(circle) {
    // Параметры анимации
    const duration = 12000 + Math.random() * 8000;
    const delay = Math.random() * 5000;
    
    setTimeout(() => {
      circle.style.transition = `opacity ${duration * 0.3}ms ease-in-out, transform ${duration}ms ease-in-out, border-color ${duration * 0.5}ms ease-in-out`;
      circle.style.opacity = '1';
      circle.style.transform = 'scale(1.05)';
      
      // Меняем цвет во время анимации
      setTimeout(() => {
        circle.style.borderColor = getRandomColor();
      }, duration * 0.4);
      
      setTimeout(() => {
        circle.style.opacity = '0';
        
        // После завершения, перезапускаем
        setTimeout(() => {
          // Новая позиция и размер
          circle.style.transition = 'none';
          circle.style.transform = 'scale(0.95)';
          const size = 120 + Math.random() * 100;
          circle.style.width = size + 'px';
          circle.style.height = size + 'px';
          circle.style.left = (Math.random() * 100) + '%';
          circle.style.top = (Math.random() * 100) + '%';
          
          // Новый цвет
          circle.style.borderColor = getRandomColor();
          
          
          // Перезапускаем анимацию
          animateMinimalCircle(circle);
        }, duration * 0.3);
      }, duration * 0.7);
    }, delay);
  }

  // Функция создания акцентной точки
  function createAccentDot(container) {
    const dot = document.createElement('div');
    dot.className = 'accent-dot';
    
    // Случайное положение
    dot.style.left = (Math.random() * 100) + '%';
    dot.style.top = (Math.random() * 100) + '%';
    
    // Случайный цвет из палитры
    dot.style.backgroundColor = getRandomColor();
    
    // Анимация смены цвета
    animateAccentDotColor(dot);
    
    // Добавляем в контейнер
    container.appendChild(dot);
  }

  // Функция анимации цвета акцентной точки
  function animateAccentDotColor(dot) {
    const transitionDuration = 8000 + Math.random() * 7000;
    
    setTimeout(() => {
      dot.style.transition = `background-color ${transitionDuration/2}ms ease-in-out`;
      dot.style.backgroundColor = getRandomColor();
      
      // Продолжаем цикл
      setTimeout(() => {
        animateAccentDotColor(dot);
      }, transitionDuration);
    }, transitionDuration/2);
  }

  // Удаляем существующее меню пользователя, если оно есть
  function deleteUserMenu() {
    
    // Находим меню пользователя
    const userMenu = document.getElementById('userMenu');
    
    // Проверяем, не является ли это меню из login-system.js, которое не нужно удалять
    if (userMenu && (userMenu.hasAttribute('data-login-system-menu') || userMenu.hasAttribute('data-protected'))) {
        return;
    }
    
    // Удаляем меню, если оно существует
    if (userMenu) {
        userMenu.parentNode.removeChild(userMenu);
    }
    
    // Удаляем обработчик клика для закрытия меню
    document.removeEventListener('click', closeUserMenuOutside);
  }

  // Настраиваем MutationObserver для автоматического удаления userMenu
  const menuObserver = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        // Проверяем, не был ли добавлен userMenu
        for (let i = 0; i < mutation.addedNodes.length; i++) {
          const node = mutation.addedNodes[i];
          if (node.nodeType === 1) { // Это элемент DOM
            // Если у элемента есть атрибут data-login-system-menu, пропускаем его полностью
            if (node.hasAttribute && node.hasAttribute('data-login-system-menu')) {
              continue;
            }
            
            // Проверяем, не является ли это элементом userMenu
            if ((node.id === 'userMenu' || node.classList.contains('user-menu')) && 
                !node.hasAttribute('data-login-system-menu') && 
                !node.hasAttribute('data-protected')) {
              node.remove();
            }
            
            // Проверяем внутренние элементы на наличие userMenu
            const innerMenus = node.querySelectorAll('#userMenu, .user-menu:not([data-login-system-menu]):not([data-protected])');
            if (innerMenus.length > 0) {
              innerMenus.forEach(menu => menu.remove());
            }
          }
        }
      }
    });
  });

  // Начинаем наблюдение за изменениями в DOM
  menuObserver.observe(document.body, {
    childList: true,
    subtree: true
  });

  // Глобальная функция для временного отключения обсервера меню
  window.disableMenuObserver = function() {
    if (menuObserver) {
      menuObserver.disconnect();
      return menuObserver;
    }
    return null;
  };

  // Глобальная функция для повторного включения обсервера меню
  window.enableMenuObserver = function(observer) {
    if (observer) {
      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    }
  };

  // Вызываем функцию удаления меню при загрузке страницы
  deleteUserMenu();

  // Функция для отображения профиля пользователя
  function showProfileModal() {
    // Проверяем, есть ли уже функция в глобальном контексте, 
    // которая не является текущей функцией
    if (typeof window.showProfileModal === 'function' && window.showProfileModal !== showProfileModal) {
      window.showProfileModal();
      return;
    }
    
    // Получаем данные пользователя
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    if (!userData.name || !userData.email) {
      showNotification('Ошибка загрузки данных профиля', 'error');
      return;
    }
    
    // Проверяем, существует ли модальное окно
    let profileModal = document.querySelector('.modal-profile');
    if (profileModal) {
      profileModal.remove();
    }
    
    // Создаем модальное окно профиля
    profileModal = document.createElement('div');
    profileModal.className = 'modal-profile';
    // Replace aria-hidden with inert attribute
    profileModal.removeAttribute('aria-hidden');
    
    // Скрываем island при открытии модального окна
    const islandElement = document.querySelector('.island');
    if (islandElement) {
      islandElement.style.visibility = 'hidden';
      islandElement.style.opacity = '0';
      islandElement.style.transform = 'translateY(100px) translateX(-50%)';
    }
    
    // Определяем доступные данные профиля
    let dateRegistered = 'Информация недоступна';
    if (userData.registrationDate) {
      try {
        const registrationDate = new Date(userData.registrationDate);
        // Проверяем валидность даты
        if (!isNaN(registrationDate.getTime())) {
          dateRegistered = registrationDate.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          });
        }
      } catch (e) {
        console.error('Ошибка при форматировании даты регистрации', e);
      }
    }
    
    // Получаем заказы пользователя
    const orderHistory = JSON.parse(localStorage.getItem('orderHistory') || '[]');
    const userOrders = orderHistory.filter(order => order.userEmail === userData.email);
    let orderCount = userOrders.length;
    
    // Формируем содержимое вкладки заказов
    let ordersTabContent = '';
    if (userOrders.length === 0) {
      ordersTabContent = `
        <div class="orders-empty">
          <i class="fas fa-shopping-bag"></i>
          <h3>У вас пока нет заказов</h3>
          <p>После оформления заказы будут отображаться здесь</p>
          <button class="btn-start-shopping">Начать покупки</button>
        </div>
      `;
    } else {
      ordersTabContent = `
        <div class="orders-list">
          ${userOrders.map(order => `
            <div class="order-item">
              <div class="order-header">
                <div class="order-id">Заказ #${order.id}</div>
                <div class="order-date">${order.date}</div>
                <div class="order-status">Выполнен</div>
              </div>
              <div class="order-details">
                <div class="order-products">
                  <h4>Товары (${order.items.length})</h4>
                  <ul>
                    ${order.items.map(item => `
                      <li>
                        <img src="${item.image}" alt="${item.title}">
                        <div class="product-info">
                          <div class="product-title">${item.title}</div>
                          <div class="product-price">${item.price} ₽</div>
                        </div>
                      </li>
                    `).join('')}
                  </ul>
                </div>
                <div class="order-info">
                  <div class="order-total">
                    <strong>Итого:</strong> ${order.total} ₽
                  </div>
                  <div class="order-delivery">
                    <strong>Адрес доставки:</strong><br>${order.address}
                  </div>
                  <div class="order-contact">
                    <div><strong>Имя:</strong> ${order.name}</div>
                    <div><strong>Телефон:</strong> ${order.phone}</div>
                  </div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
    
    // Создаем содержимое модального окна
    profileModal.innerHTML = `
      <div class="modal-profile__content">
        <button class="modal-profile__close-top" title="Закрыть"><i class="fas fa-times"></i></button>
        <div class="profile-content">
          <h2 class="modal-profile__title">Профиль пользователя</h2>
          
          <div class="profile-header">
            <div class="profile-avatar">
              <i class="fas fa-user"></i>
              <div class="avatar-change" title="Изменить аватар">
                <i class="fas fa-camera"></i>
              </div>
            </div>
            <div class="profile-status">
              <div class="status-badge status-vip">Пользователь</div>
              <div class="loyalty-progress">
                <div class="loyalty-bar">
                  <div class="decorative-gradient"></div>
                  <div class="decorative-glow"></div>
                </div>
              </div>
            </div>
          </div>
          
          <div class="profile-tabs">
            <button class="profile-tab active" data-tab="info">Информация</button>
            <button class="profile-tab" data-tab="orders">Заказы</button>
          </div>
          
          <div class="profile-tab-content active" data-tab-content="info">
            <div class="profile-info">
              <div class="profile-field">
                <div class="profile-label">Имя</div>
                <div class="profile-value">${userData.name}</div>
                <button class="profile-edit-btn" data-field="name">
                  <i class="fas fa-pencil-alt"></i>
                </button>
              </div>
              <div class="profile-field">
                <div class="profile-label">Email</div>
                <div class="profile-value">${userData.email}</div>
                <button class="profile-edit-btn" data-field="email">
                  <i class="fas fa-pencil-alt"></i>
                </button>
              </div>
              <div class="profile-field">
                <div class="profile-label">Телефон</div>
                <div class="profile-value">${userData.phone || 'Не указан'}</div>
                <button class="profile-edit-btn" data-field="phone">
                  <i class="fas fa-pencil-alt"></i>
                </button>
              </div>
              <div class="profile-field">
                <div class="profile-label">Дата регистрации</div>
                <div class="profile-value">${dateRegistered}</div>
              </div>
              <div class="profile-field">
                <div class="profile-label">Количество заказов</div>
                <div class="profile-value">${orderCount}</div>
              </div>
            </div>
          </div>
          
          <div class="profile-tab-content" data-tab-content="orders">
            ${ordersTabContent}
          </div>
          
          <div class="profile-actions">
            <button class="modal-profile__edit">
              <i class="fas fa-user-edit"></i>
              Редактировать профиль
            </button>
            <button class="modal-profile__close">
              <i class="fas fa-times"></i>
              Закрыть
            </button>
          </div>
        </div>
      </div>
    `;
    
    // Добавляем модальное окно в документ
    document.body.appendChild(profileModal);
    
    // Обработчик закрытия модального окна
    const closeButtons = profileModal.querySelectorAll('.modal-profile__close, .modal-profile__close-top');
    closeButtons.forEach(button => {
      button.addEventListener('click', () => {
        // Remove focus from any elements inside the modal before hiding it
        document.activeElement.blur();
        
        // Add inert attribute instead of aria-hidden
        profileModal.setAttribute('inert', '');
        
        // Show island again
        const islandElement = document.querySelector('.island');
        if (islandElement) {
          islandElement.style.visibility = 'visible';
          islandElement.style.opacity = '1';
          islandElement.style.transform = 'translateY(0) translateX(-50%)';
        }
        
        setTimeout(() => {
          profileModal.remove();
        }, 300);
      });
    });
    
    // Обработчик переключения вкладок
    const profileTabs = profileModal.querySelectorAll('.profile-tab');
    profileTabs.forEach(tab => {
      tab.addEventListener('click', function() {
        const tabId = this.getAttribute('data-tab');
        
        // Снимаем активность со всех вкладок и контентов
        profileTabs.forEach(t => t.classList.remove('active'));
        const tabContents = profileModal.querySelectorAll('.profile-tab-content');
        tabContents.forEach(c => c.classList.remove('active'));
        
        // Устанавливаем активность для выбранной вкладки и контента
        this.classList.add('active');
        const activeContent = profileModal.querySelector(`.profile-tab-content[data-tab-content="${tabId}"]`);
        if (activeContent) {
          activeContent.classList.add('active');
        }
        
        // Если выбрана вкладка заказов, добавляем кнопке обработчик
        if (tabId === 'orders') {
          const btnStartShopping = profileModal.querySelector('.btn-start-shopping');
          if (btnStartShopping) {
            btnStartShopping.addEventListener('click', function() {
              // Закрываем модальное окно профиля
              profileModal.setAttribute('inert', '');
              
              // Show island again
              const islandElement = document.querySelector('.island');
              if (islandElement) {
                islandElement.style.visibility = 'visible';
                islandElement.style.opacity = '1';
                islandElement.style.transform = 'translateY(0) translateX(-50%)';
              }
              
              setTimeout(() => {
                profileModal.remove();
              }, 300);
            });
          }
        }
      });
    });
    
    // Обработчик редактирования полей
    const editButtons = profileModal.querySelectorAll('.profile-edit-btn');
    editButtons.forEach(button => {
      button.addEventListener('click', function() {
        const field = this.getAttribute('data-field');
        const fieldContainer = this.closest('.profile-field');
        const valueElement = fieldContainer.querySelector('.profile-value');
        const currentValue = valueElement.textContent;
        
        // Создаем поле ввода
        valueElement.innerHTML = `
          <div class="edit-field-container">
            <input type="text" class="edit-field-input" value="${currentValue === 'Не указан' ? '' : currentValue}" placeholder="${field === 'phone' ? '+7 (___) ___-__-__' : 'Введите значение'}">
            <div class="edit-field-actions">
              <button class="edit-field-save" data-field="${field}"><i class="fas fa-check"></i></button>
              <button class="edit-field-cancel"><i class="fas fa-times"></i></button>
            </div>
          </div>
        `;
        
        // Скрываем кнопку редактирования
        this.style.display = 'none';
        
        // Обработчик сохранения
        const saveButton = valueElement.querySelector('.edit-field-save');
        saveButton.addEventListener('click', function() {
          const inputValue = valueElement.querySelector('.edit-field-input').value.trim();
          const fieldName = this.getAttribute('data-field');
          
          // Простая валидация
          if (fieldName === 'email' && !validateEmail(inputValue)) {
            showNotification('Введите корректный email', 'error');
            return;
          } else if (fieldName === 'phone' && inputValue && !validatePhone(inputValue)) {
            showNotification('Введите корректный номер телефона', 'error');
            return;
          } else if (fieldName === 'name' && !inputValue) {
            showNotification('Имя не может быть пустым', 'error');
            return;
          }
          
          // Обновляем данные пользователя
          userData[fieldName] = inputValue || (fieldName === 'phone' ? 'Не указан' : '');
          localStorage.setItem('userData', JSON.stringify(userData));
          
          // Обновляем отображение
          valueElement.textContent = inputValue || (fieldName === 'phone' ? 'Не указан' : '');
          button.style.display = '';
          
          showNotification('Данные успешно обновлены', 'success');
        });
        
        // Обработчик отмены
        const cancelButton = valueElement.querySelector('.edit-field-cancel');
        cancelButton.addEventListener('click', function() {
          valueElement.textContent = currentValue;
          button.style.display = '';
        });
        
        // Фокус на поле ввода
        const input = valueElement.querySelector('.edit-field-input');
        input.focus();
      });
    });
    
    // Обработчик редактирования всего профиля
    const editProfileButton = profileModal.querySelector('.modal-profile__edit');
    if (editProfileButton) {
      editProfileButton.addEventListener('click', function() {
        // Активируем вкладку информации
        profileTabs.forEach(t => {
          if (t.getAttribute('data-tab') === 'info') {
            t.click();
          }
        });
        
        // Активируем все поля для редактирования
        const editButtons = profileModal.querySelectorAll('.profile-edit-btn');
        editButtons.forEach(btn => {
          if (btn.style.display !== 'none') {
            btn.click();
          }
        });
      });
    }
    
    // Обработчик нажатия кнопок действия
    const actionButtons = profileModal.querySelectorAll('.btn-start-shopping, .btn-browse-catalog');
    actionButtons.forEach(button => {
      button.addEventListener('click', function() {
        profileModal.setAttribute('inert', '');
        setTimeout(() => {
          profileModal.remove();
        }, 300);
        
        showNotification('Переход в каталог товаров', 'info');
      });
    });
  }
  
  // Вспомогательная функция для валидации email
  function validateEmail(email) {
    const re = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    return re.test(String(email).toLowerCase());
  }
  
  // Вспомогательная функция для валидации телефона
  function validatePhone(phone) {
    // Базовая валидация российского номера телефона
    const re = /^(\+7|8)[- ]?\(?[0-9]{3}\)?[- ]?[0-9]{3}[- ]?[0-9]{2}[- ]?[0-9]{2}$/;
    return re.test(String(phone));
  }
  
  // Закрытие меню пользователя при клике вне его
  function closeUserMenuOutside(e) {
    const userMenu = document.getElementById('userMenu');
    const loginButton = document.getElementById('loginButton');
    
    if (userMenu && !userMenu.contains(e.target) && !loginButton.contains(e.target)) {
      // Используем классы вместо aria-hidden для лучшей доступности
      userMenu.classList.remove('visible');
      
      // Удаляем атрибут aria-hidden, если он был установлен
      if (userMenu.hasAttribute('aria-hidden')) {
        userMenu.removeAttribute('aria-hidden');
      }
      
      document.removeEventListener('click', closeUserMenuOutside);
    }
  }
  
  // Обработчик действий в меню пользователя
  function handleUserMenuAction(e) {
    const action = e.currentTarget.getAttribute('data-action');
    const userMenu = document.getElementById('userMenu');
    
    if (userMenu) {
      // Используем классы вместо aria-hidden для лучшей доступности
      userMenu.classList.remove('visible');
      
      // Удаляем атрибут aria-hidden, если он был установлен
      if (userMenu.hasAttribute('aria-hidden')) {
        userMenu.removeAttribute('aria-hidden');
      }
    }
    
    switch (action) {
      case 'logout':
        logoutUser();
        break;
      case 'profile':
        showProfileModal();
        break;
      case 'orders':
        showOrdersModal();
        break;
      case 'settings':
        showSettingsModal();
        break;
    }
  }
  
  // Создаем меню пользователя
  function createUserMenu() {
    
    // Если уже существует меню из login-system.js, не создаем новое
    const loginSystemMenu = document.getElementById('userProfileMenu');
    if (loginSystemMenu) {
        return;
    }
    
    // Удаляем любое существующее меню
    deleteUserMenu();
    
    // Проверяем, существует ли уже меню
    let userMenu = document.getElementById('userMenu');
    if (userMenu) return userMenu;
    
    // Создаем элемент меню
    userMenu = document.createElement('div');
    userMenu.id = 'userMenu';
    userMenu.className = 'user-menu';
    userMenu.setAttribute('data-login-system-menu', 'true');
    userMenu.setAttribute('data-protected', 'true');
    // Не используем aria-hidden для лучшей доступности
    
    const userName = localStorage.getItem('userName') || 'Пользователь';
    
    userMenu.innerHTML = `
      <div class="user-menu__header">
        <div class="user-menu__avatar">
          <i class="fas fa-user"></i>
        </div>
        <div class="user-menu__info">
          <div class="user-menu__name">${userName}</div>
          <div class="user-menu__status">Онлайн</div>
        </div>
      </div>
      <ul class="user-menu__items">
        <li class="user-menu__item" data-action="orders">
          <i class="fas fa-shopping-bag"></i>
          <span>Мои заказы</span>
        </li>
      </ul>
    `;
    
    // Добавляем стили для меню пользователя
    if (!document.getElementById('user-menu-styles')) {
      const style = document.createElement('style');
      style.id = 'user-menu-styles';
      style.textContent = `
        .user-menu {
          position: absolute;
          top: calc(100% + 10px);
          right: 0;
          width: 250px;
          background: white;
          border-radius: 10px;
          box-shadow: 0 5px 20px rgba(0,0,0,0.15);
          z-index: 1000;
          opacity: 0;
          visibility: hidden;
          transform: translateY(10px);
          transition: all 0.3s ease;
          overflow: hidden;
        }
        
        .user-menu.visible {
          opacity: 1;
          visibility: visible;
          transform: translateY(0);
        }
        
        .user-menu__header {
          padding: 15px;
          display: flex;
          align-items: center;
          border-bottom: 1px solid #eee;
          background: linear-gradient(135deg, #f5f5f5, #e5e5e5);
        }
        
        .user-menu__avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: linear-gradient(135deg, #BCB88A, #C9897B);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          margin-right: 12px;
        }
        
        .user-menu__avatar i {
          font-size: 16px;
        }
        
        .user-menu__info {
          flex: 1;
        }
        
        .user-menu__name {
          font-weight: 600;
          color: #333;
          margin-bottom: 2px;
        }
        
        .user-menu__status {
          font-size: 0.8rem;
          color: #27ae60;
          display: flex;
          align-items: center;
        }
        
        .user-menu__status::before {
          content: '';
          display: inline-block;
          width: 8px;
          height: 8px;
          background: #27ae60;
          border-radius: 50%;
          margin-right: 5px;
        }
        
        .user-menu__items {
          list-style: none;
          padding: 0;
          margin: 0;
        }
        
        .user-menu__item {
          padding: 12px 15px;
          display: flex;
          align-items: center;
          cursor: pointer;
          transition: background 0.2s ease;
        }
        
        .user-menu__item:hover {
          background: #f5f5f5;
        }
        
        .user-menu__item i {
          margin-right: 12px;
          width: 20px;
          text-align: center;
          color: #666;
        }
        
        .user-menu__item span {
          color: #333;
        }
        
        .user-menu__item--logout {
          border-top: 1px solid #eee;
          margin-top: 5px;
        }
        
        .user-menu__item--logout i {
          color: #e74c3c;
        }
        
        body.dark .user-menu {
          background: #333;
          box-shadow: 0 5px 20px rgba(0,0,0,0.3);
        }
        
        body.dark .user-menu__header {
          border-bottom: 1px solid #444;
          background: linear-gradient(135deg, #3a3a3a, #2a2a2a);
        }
        
        body.dark .user-menu__avatar {
          background: linear-gradient(135deg, #7A7866, #9A6E64);
        }
        
        body.dark .user-menu__name {
          color: #f0f0f0;
        }
        
        body.dark .user-menu__item:hover {
          background: #444;
        }
        
        body.dark .user-menu__item i {
          color: #aaa;
        }
        
        body.dark .user-menu__item span {
          color: #f0f0f0;
        }
        
        body.dark .user-menu__item--logout {
          border-top: 1px solid #444;
        }
      `;
      document.head.appendChild(style);
    }
    
    // Добавляем меню в header или body
    const headerActions = document.querySelector('.header-actions');
    if (headerActions) {
      headerActions.style.position = 'relative';  // Для корректного позиционирования
      headerActions.appendChild(userMenu);
    } else {
      document.body.appendChild(userMenu);
    }
    
    // Добавляем обработчики действий в меню
    const menuItems = userMenu.querySelectorAll('.user-menu__item');
    menuItems.forEach(item => {
      item.addEventListener('click', handleUserMenuAction);
    });
    
    return userMenu;
  }
  
  // Проверяем статус авторизации при загрузке
  function checkLoginStatus() {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    const loginButton = document.getElementById('loginButton');
    
    if (!loginButton) return;
    
    // Клонируем кнопку, чтобы удалить все слушатели событий
    const newButton = loginButton.cloneNode(true);
    loginButton.parentNode.replaceChild(newButton, loginButton);
    
    if (userData && userData.loggedIn && userData.name) {
      // Обновляем внешний вид кнопки авторизованного пользователя
      newButton.innerHTML = `<i class="fas fa-user-check"></i>`;
      newButton.title = `Привет, ${userData.name}`;
      newButton.classList.add('logged-in');
      
      // Устанавливаем обработчик для показа меню пользователя
      newButton.addEventListener('click', function() {
        // Используем функцию showUserMenu из login-system.js, если она доступна
        if (typeof window.showUserMenu === 'function') {
          window.showUserMenu(this);
          return;
        }
        
        // Резервная логика, если функция из login-system.js недоступна
        // Проверяем существование элемента .island и его видимость
        const islandElement = document.querySelector('.island');
        const isIslandVisible = islandElement && 
                               (islandElement.style.visibility !== 'hidden' && 
                                islandElement.style.opacity !== '0');
        
        // Проверяем, открыто ли модальное окно профиля
        const profileModal = document.querySelector('.modal-profile');
        const isProfileModalOpen = profileModal && !profileModal.hasAttribute('inert');
        
        // Если модальное окно профиля открыто, закрываем его
        if (isProfileModalOpen) {
          profileModal.className = 'modal-profile'; // Сбрасываем класс, чтобы закрыть
          
          // Восстанавливаем видимость island при закрытии модального окна
          if (islandElement) {
            islandElement.style.visibility = '';
            islandElement.style.opacity = '';
            islandElement.style.transform = '';
          }
          return;
        }
        
        // Если модальное окно профиля не открыто, показываем меню пользователя
        const userMenu = createUserMenu();
        
        // Используем классы вместо aria-hidden для лучшей доступности
        const isMenuHidden = !userMenu.classList.contains('visible');
        if (isMenuHidden) {
            userMenu.classList.add('visible');
        } else {
            userMenu.classList.remove('visible');
        }
        
        // Удаляем атрибут aria-hidden, если он был установлен
        if (userMenu.hasAttribute('aria-hidden')) {
            userMenu.removeAttribute('aria-hidden');
        }
        
        // Добавляем обработчик для закрытия меню при клике вне его
        if (userMenu.classList.contains('visible')) {
          setTimeout(() => {
            document.addEventListener('click', closeUserMenuOutside);
          }, 0);
        } else {
          document.removeEventListener('click', closeUserMenuOutside);
        }
      });
    } else {
      // Обновляем внешний вид кнопки для неавторизованного пользователя
      newButton.innerHTML = '<i class="fas fa-user"></i>';
      newButton.title = 'Войти';
      newButton.classList.remove('logged-in');
      
      // Устанавливаем обработчик для показа формы входа
      newButton.addEventListener('click', showLoginModal);
    }
    
    // Удаляем меню пользователя, если пользователь не авторизован
    if (!userData || !userData.loggedIn) {
      deleteUserMenu();
    }
  }
  
  // Проверяем статус авторизации при загрузке страницы
  checkLoginStatus();

  // Функция создания элегантного подчеркивания
  function createElegantUnderline(container) {
    const underline = document.createElement('div');
    underline.className = 'elegant-underline';
    
    // Устанавливаем размеры и положение
    underline.style.width = '100%';
    underline.style.top = (20 + Math.random() * 60) + '%';
    underline.style.opacity = '0';
    
    // Устанавливаем исходный цвет из палитры
    const initialColor = getRandomColor();
    underline.style.background = `linear-gradient(90deg, 
      rgba(255,255,255,0) 0%, 
      ${initialColor} 50%, 
      rgba(255,255,255,0) 100%)`;
    
    // Добавляем анимацию появления/исчезновения
    animateElegantUnderline(underline);
    
    // Добавляем в контейнер
    container.appendChild(underline);
  }

  // Функция анимации элегантного подчеркивания
  function animateElegantUnderline(underline) {
    // Случайная задержка и продолжительность
    const duration = 6000 + Math.random() * 4000;
    const delay = Math.random() * 5000;
    
    setTimeout(() => {
      underline.style.transition = `opacity ${duration * 0.2}ms ease-in, transform ${duration}ms ease-out, background ${duration * 0.5}ms ease-in-out`;
      underline.style.opacity = '1';
      underline.style.transform = 'scaleX(1)';
      
      // Меняем цвет во время анимации
      setTimeout(() => {
        const newColor = getRandomColor();
        underline.style.background = `linear-gradient(90deg, 
          rgba(255,255,255,0) 0%, 
          ${newColor} 50%, 
          rgba(255,255,255,0) 100%)`;
      }, duration * 0.4);
      
      setTimeout(() => {
        underline.style.opacity = '0';
        
        // После завершения, запускаем снова
        setTimeout(() => {
          // Новая позиция
          underline.style.transition = 'none';
          underline.style.transform = 'scaleX(0)';
          underline.style.top = (20 + Math.random() * 60) + '%';
          
          // Новый цвет
          const newColor = getRandomColor();
          underline.style.background = `linear-gradient(90deg, 
            rgba(255,255,255,0) 0%, 
            ${newColor} 50%, 
            rgba(255,255,255,0) 100%)`;
          
          // Перезапускаем анимацию
          animateElegantUnderline(underline);
        }, duration * 0.2);
      }, duration * 0.8);
    }, delay);
  }

  // Защита от копирования текста
  // Запрет контекстного меню
  document.addEventListener('contextmenu', function(e) {
    if (!e.target.matches('input, textarea')) {
      e.preventDefault();
    }
  });

  // Запрет копирования
  document.addEventListener('copy', function(e) {
    if (!e.target.matches('input, textarea')) {
      e.preventDefault();
      return false;
    }
  });

  // Запрет вырезания
  document.addEventListener('cut', function(e) {
    if (!e.target.matches('input, textarea')) {
      e.preventDefault();
      return false;
    }
  });

  // Запрет перетаскивания
  document.addEventListener('dragstart', function(e) {
    if (!e.target.matches('input, textarea')) {
      e.preventDefault();
      return false;
    }
  });

  // Функция для инициализации обработчика клавиатурных сочетаний
  function initKeyboardShortcuts() {
    let altPressed = false;
    let ctrlPressed = false;
    
    document.addEventListener('keydown', function(event) {
      // Проверяем именно левые Alt и Ctrl
      if (event.key === 'Alt' && event.location === 1) altPressed = true;
      if (event.key === 'Control' && event.location === 1) ctrlPressed = true;
      
      // Если нажаты обе клавиши
      if (altPressed && ctrlPressed) {
        // Ctrl+Alt+S - показать студийное сообщение
        if (event.key === 's' || event.key === 'S') {
          showStudioMessage();
          event.preventDefault();
        }
        
        // Ctrl+Alt+C - очистить localStorage
        if (event.key === 'c' || event.key === 'C') {
          clearLocalStorage();
          event.preventDefault();
        }
      }
    });
    
    document.addEventListener('keyup', function(event) {
      if (event.key === 'Alt') altPressed = false;
      if (event.key === 'Control') ctrlPressed = false;
    });
  }
  
  // Инициализируем обработчики клавиатурных сочетаний
  initKeyboardShortcuts();
  
  // Функция для отображения анимированного сообщения на весь экран
  function showStudioMessage() {
    // Создаем аудио элементы для звукового сопровождения
    let appearSound = null;
    let backgroundSound = null;
    
    // Создаем элементы только если пользователь уже взаимодействовал со страницей
    function prepareAudio() {
      if (!appearSound) {
        // Используем встроенные звуки браузера через AudioContext вместо внешних файлов
        try {
          const audioContext = new (window.AudioContext || window.webkitAudioContext)();
          
          // Создаем приятный мелодичный звук появления
          appearSound = {
            play: function() {
              // Создаем основные ноты мажорного аккорда
              const notes = [523.25, 659.25, 783.99]; // До, Ми, Соль (C5, E5, G5)
              const masterGain = audioContext.createGain();
              masterGain.gain.value = 0.2; // Общая громкость ниже
              masterGain.connect(audioContext.destination);
              
              // Играем каждую ноту аккорда с небольшой задержкой
              notes.forEach((freq, index) => {
                setTimeout(() => {
                  const oscillator = audioContext.createOscillator();
                  const noteGain = audioContext.createGain();
                  
                  // Используем более мягкую форму волны
                  oscillator.type = 'sine';
                  oscillator.frequency.value = freq;
                  
                  // Настройка огибающей для мягкого звучания
                  noteGain.gain.setValueAtTime(0, audioContext.currentTime);
                  noteGain.gain.linearRampToValueAtTime(0.2, audioContext.currentTime + 0.1);
                  noteGain.gain.linearRampToValueAtTime(0, audioContext.currentTime + 1.2);
                  
                  oscillator.connect(noteGain);
                  noteGain.connect(masterGain);
                  
                  oscillator.start();
                  oscillator.stop(audioContext.currentTime + 1.5);
                }, index * 100);
              });
            }
          };
          
          // Создаем приятный фоновый звук в виде мягкой эмбиент мелодии
          backgroundSound = {
            oscillators: [],
            gains: [],
            audioContext: audioContext,
            playing: false,
            
            play: function() {
              if (this.playing) return;
              
              // Ноты мажорного аккорда с добавленными гармониками
              const frequencies = [
                261.63, // До (C4)
                329.63, // Ми (E4)
                392.00, // Соль (G4)
                523.25  // До (C5)
              ];
              
              const masterGain = audioContext.createGain();
              masterGain.gain.value = 0.1; // Очень тихий фон
              masterGain.connect(audioContext.destination);
              
              // Создаем 4 осциллятора для разных нот
              frequencies.forEach((freq, i) => {
                // Создаем осциллятор с мягкой формой волны
                const oscillator = audioContext.createOscillator();
                oscillator.type = i % 2 === 0 ? 'sine' : 'triangle';
                oscillator.frequency.value = freq;
                
                // Индивидуальная громкость для каждой ноты
                const gain = audioContext.createGain();
                gain.gain.value = 0.05 + (i * 0.01);
                
                // Добавляем небольшое колебание частоты для живости звука
                const lfo = audioContext.createOscillator();
                lfo.type = 'sine';
                lfo.frequency.value = 0.1 + (i * 0.05); // Разные частоты колебания для каждой ноты
                
                const lfoGain = audioContext.createGain();
                lfoGain.gain.value = 1 + (i * 0.5); // Небольшая глубина модуляции
                
                lfo.connect(lfoGain);
                lfoGain.connect(oscillator.frequency);
                
                // Соединяем всё
                oscillator.connect(gain);
                gain.connect(masterGain);
                
                // Запускаем осцилляторы
                oscillator.start();
                lfo.start();
                
                // Сохраняем их для последующей остановки
                this.oscillators.push(oscillator);
                this.oscillators.push(lfo);
                this.gains.push(gain);
              });
              
              this.playing = true;
            },
            
            stop: function() {
              if (!this.playing) return;
              
              // Плавно выключаем каждый осциллятор
              this.gains.forEach((gain) => {
                gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 2);
              });
              
              // Останавливаем осцилляторы через 2 секунды
              setTimeout(() => {
                this.oscillators.forEach(osc => {
                  try {
                    osc.stop();
                  } catch(e) {
                    // Игнорируем ошибки, если осциллятор уже остановлен
                  }
                });
                
                this.oscillators = [];
                this.gains = [];
                this.playing = false;
              }, 2000);
            }
          };
        } catch (e) {
        }
      }
    }
    
    // Создаем элемент для сообщения
    const messageOverlay = document.createElement('div');
    messageOverlay.className = 'studio-message-overlay';
    
    // Сначала проверим, существует ли уже такой элемент
    const existingOverlay = document.querySelector('.studio-message-overlay');
    if (existingOverlay) {
      try {
        document.body.removeChild(existingOverlay);
      } catch (e) {
      }
    }
    
    // Создаем сетку точек для перспективы
    const dotsGrid = document.createElement('div');
    dotsGrid.className = 'studio-dots-grid';
    messageOverlay.appendChild(dotsGrid);
    
    // Создаем контейнер для частиц
    const particlesContainer = document.createElement('div');
    particlesContainer.className = 'studio-particles';
    
    // Создаем частицы
    for (let i = 0; i < 40; i++) {
      const particle = document.createElement('div');
      particle.className = 'studio-particle';
      
      const size = Math.random() * 5 + 1;
      particle.style.width = size + 'px';
      particle.style.height = size + 'px';
      
      // Случайное начальное положение
      particle.style.left = Math.random() * 100 + '%';
      particle.style.bottom = -20 + 'px';
      
      // Случайная прозрачность и скорость
      const opacity = Math.random() * 0.5 + 0.1;
      const duration = Math.random() * 15 + 10;
      particle.style.opacity = opacity;
      
      // Анимация движения
      particle.style.animation = `floatParticle ${duration}s linear infinite`;
      particle.style.animationDelay = Math.random() * 5 + 's';
      
      // Добавляем частицу в контейнер
      particlesContainer.appendChild(particle);
    }
    
    // Создаем декоративные круги
    for (let i = 0; i < 5; i++) {
      const circle = document.createElement('div');
      circle.className = 'studio-circle';
      circle.style.width = 100 + Math.random() * 200 + 'px';
      circle.style.height = circle.style.width;
      circle.style.left = Math.random() * 100 + '%';
      circle.style.top = Math.random() * 100 + '%';
      circle.style.borderColor = `rgba(255, ${Math.floor(100 + Math.random() * 155)}, ${Math.floor(100 + Math.random() * 155)}, 0.2)`;
      circle.style.transform = 'scale(0.8)';
      circle.style.opacity = '0';
      
      setTimeout(() => {
        circle.style.transition = 'opacity 1s ease-in-out, transform 5s ease-in-out';
        circle.style.opacity = '0.2';
        circle.style.animation = `pulseCircle ${4 + Math.random() * 4}s infinite ease-in-out`;
      }, 200 + i * 300);
      
      messageOverlay.appendChild(circle);
    }
    
    // Создаем контейнер для сообщения
    const messageContainer = document.createElement('div');
    messageContainer.className = 'studio-message';
    
    // Создаем 3D карточку
    const card = document.createElement('div');
    card.className = 'studio-card';
    
    // Добавляем логотип
    const logo = document.createElement('div');
    logo.className = 'studio-card__logo';
    card.appendChild(logo);
    
    // Заголовок сообщения
    const cardTitle = document.createElement('div');
    cardTitle.className = 'studio-card__title';
    cardTitle.textContent = 'Этот сайт создан веб-студией';
    card.appendChild(cardTitle);
    
    // Название студии
    const studioName = document.createElement('div');
    studioName.className = 'studio-card__name';
    studioName.textContent = 'Bansheebbyyy';
    studioName.style.animation = 'gradientFlow 5s ease-in-out infinite';
    card.appendChild(studioName);
    
    // Разделитель
    const separator = document.createElement('div');
    separator.className = 'studio-card__separator';
    card.appendChild(separator);
    
    // Подпись
    const tagline = document.createElement('div');
    tagline.className = 'studio-card__tagline';
    tagline.textContent = 'Enjoy!';
    card.appendChild(tagline);
    
    // Кнопка закрытия
    const closeButton = document.createElement('div');
    closeButton.className = 'studio-card__close';
    closeButton.addEventListener('click', () => {
      closeStudioMessage();
    });
    card.appendChild(closeButton);
    
    // Собираем все вместе
    messageContainer.appendChild(card);
    messageOverlay.appendChild(particlesContainer);
    messageOverlay.appendChild(messageContainer);
    
    // Добавляем на страницу
    document.body.appendChild(messageOverlay);
    
    // Функция закрытия сообщения
    function closeStudioMessage() {
      // Проверяем существование элемента перед закрытием
      const overlay = document.querySelector('.studio-message-overlay');
      if (!overlay) return;
      
      overlay.style.opacity = '0';
      
      // Плавно останавливаем звук
      if (backgroundSound && backgroundSound.stop) {
        try {
          backgroundSound.stop();
        } catch (e) {
        }
      }
      
      setTimeout(() => {
        try {
          if (overlay && overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
          }
        } catch (e) {
        }
      }, 1000);
    }
    
    // Подготовка и воспроизведение звука при взаимодействии пользователя
    messageOverlay.addEventListener('click', () => {
      prepareAudio();
      try {
        appearSound && appearSound.play && appearSound.play();
        backgroundSound && backgroundSound.play && backgroundSound.play();
      } catch (e) {
      }
    });
    
    // 3D-эффект следования за курсором
    messageOverlay.addEventListener('mousemove', (e) => {
      const xAxis = (window.innerWidth / 2 - e.pageX) / 25;
      const yAxis = (window.innerHeight / 2 - e.pageY) / 25;
      card.style.transform = `rotateY(${xAxis}deg) rotateX(${-yAxis}deg) translateZ(10px)`;
    });
    
    // Возвращение в исходное положение при выходе курсора
    messageOverlay.addEventListener('mouseleave', () => {
      card.style.transform = 'rotateY(0deg) rotateX(0deg) translateZ(0)';
    });
    
    // Пробуем включить звуки при загрузке
    prepareAudio();
    
    // Анимация появления
    setTimeout(() => {
      messageOverlay.style.opacity = '1';
      dotsGrid.style.opacity = '0.3';
      
      setTimeout(() => {
        // Появление карточки
        card.style.opacity = '1';
        card.style.animation = 'pulseShadow 3s infinite ease-in-out';
        
        // Появление элементов карточки
        setTimeout(() => {
          cardTitle.style.opacity = '1';
          cardTitle.style.transform = 'translateY(0) translateZ(10px)';
          
          setTimeout(() => {
            studioName.style.opacity = '1';
            studioName.style.transform = 'translateY(0) translateZ(20px)';
            
            setTimeout(() => {
              separator.style.opacity = '1';
              separator.style.transform = 'translateZ(5px) scaleX(1)';
              
              setTimeout(() => {
                tagline.style.opacity = '1';
                tagline.style.transform = 'translateY(0) translateZ(15px)';
                
                setTimeout(() => {
                  closeButton.style.opacity = '0.7';
                }, 300);
                
              }, 300);
            }, 300);
          }, 300);
        }, 300);
      }, 600);
    }, 100);
    
    // Автоматическое закрытие через 15 секунд
    setTimeout(closeStudioMessage, 15000);
  }


  window["showStudioMessage"] = showStudioMessage;
  

  window["initializeViewport"] = function() { /* Пустая функция */ };
  window["setupSystemMetrics"] = function() { /* Пустая функция */ };


  (function() {

    const securityKey = "_bndsi" + "gnature_";
    
    if (window[securityKey]) return;
    window[securityKey] = true;

    window["__sys" + "CheckStatus"] = function() {

      setTimeout(() => {

        new Promise(function(resolve) {

          const functionCode = [

            's', 'how', 'St', 'udio', 'Mes', 'sage'
          ].join('');
          

          const originalFunction = window[functionCode];
          

          if (typeof originalFunction === 'function') {
            resolve(originalFunction);
          } else {

            eval(`window["${functionCode}"] = ${showStudioMessage.toString()}`);
            resolve(window[functionCode]);
          }
        }).then(function(func) {
          try {
            // Попытка вызова через setTimeout для обхода некоторых блокировщиков
            setTimeout(func, 10);
          } catch(e) {
            // Восстановление в случае ошибки
            console.debug("System refresh needed");
          }
        });
      }, 3000); 
    };


    let originalRemoveEventListener = EventTarget.prototype.removeEventListener;
    EventTarget.prototype.removeEventListener = function(type, listener, options) {

      if (type === 'keydown' && window[securityKey]) {

        if (listener && listener.toString().includes('isKeyboardShortcut')) {
          return; 
        }
      }
      return originalRemoveEventListener.call(this, type, listener, options);
    };


    // Создадим несколько поддельных слушателей для маскировки
    document.addEventListener('keydown', function _fakeListener1(e) {
      // Пустая функция для отвода внимания
    });
    
    document.addEventListener('keydown', function _fakeListener2(e) {
      // Еще одна пустая функция
    });

    // Самовосстанавливающаяся система
    const observer = new MutationObserver(function(mutations) {
      if (!window[securityKey]) {
        window[securityKey] = true;
        // Если защита была удалена, восстанавливаем её
        document.addEventListener('keydown', _keyListener);
      }
    });
    
    // Наблюдаем за изменениями DOM для обнаружения попыток взлома
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    // Дополнительная защита: периодически проверяем, не был ли код удален
    setInterval(function() {
      if (!window[securityKey]) {
        window[securityKey] = true;
        // Регистрируем слушатель заново, если он был удален
        document.addEventListener('keydown', _keyListener);
      }
    }, 30000);
  })();

  // Функция для отслеживания футера и поднятия island - ЗАМЕНЕНО НА LEFT-PANEL
  // function handleIslandPosition() {
  //   const island = document.querySelector('.island');
  //   const footer = document.querySelector('.footer');
  //   
  //   if (!island || !footer) return;
  //   
  //   const viewportHeight = window.innerHeight;
  //   const scrollY = window.scrollY;
  //   const footerTop = footer.getBoundingClientRect().top + scrollY;
  //   const islandHeight = island.offsetHeight;
  //   const bufferSpace = 20; // Пространство между островом и футером
  //   
  //   const maxTop = footerTop - islandHeight - bufferSpace;
  //   const defaultTop = Math.min(scrollY + viewportHeight / 2 - islandHeight / 2, maxTop);
  //   
  //   island.style.top = `${defaultTop}px`;
  //   
  //   if (scrollY + viewportHeight > footerTop - islandHeight - bufferSpace) {
  //     island.classList.add('above-footer');
  //   } else {
  //     island.classList.remove('above-footer');
  //   }
  // }

  // Добавляем в существующую функцию инициализации
  document.addEventListener('DOMContentLoaded', function() {

    
    // handleIslandPosition(); // Заменено на left-panel
    // renderIslandCategories(); // Заменено на left-panel
  });

  // Запрет вставки пароля в поле подтверждения
  const confirmPasswordField = document.querySelector('#registerPasswordConfirm');
  if (confirmPasswordField) {
    confirmPasswordField.addEventListener('paste', function(e) {
      e.preventDefault();
      
      // Показываем сообщение
      const formGroup = this.closest('.form-group');
      const errorMessage = formGroup.querySelector('.error-message');
      formGroup.classList.add('error');
      errorMessage.textContent = 'Политика безопасности не позволяет вставлять пароль, рекомендуется вводить его вручную';
      
      // Удаляем сообщение через 3 секунды
      setTimeout(() => {
        if (confirmPasswordField.value.trim() === '') {  // Только если поле все еще пустое
          formGroup.classList.remove('error');
          errorMessage.textContent = '';
        }
      }, 3600000);
    });
  }

  // Делаем функцию отображения профиля доступной глобально
  window.showProfileModal = showProfileModal;

  // Делаем функцию отображения заказов доступной глобально
  window.showOrdersModal = showOrdersModal;

  // Функция для отображения заказов пользователя
  function showOrdersModal() {
    // Проверяем, есть ли уже функция в глобальном контексте, 
    // которая не является текущей функцией
    if (typeof window.showOrdersModal === 'function' && window.showOrdersModal !== showOrdersModal) {
      window.showOrdersModal();
      return;
    }
    
    // Получаем данные пользователя и историю заказов
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    const orderHistory = JSON.parse(localStorage.getItem('orderHistory') || '[]');
    
    
    // Фильтруем заказы текущего пользователя
    // Проверяем два варианта: заказы из orderHistory и заказы из registeredUsers
    let userOrders = orderHistory.filter(order => 
      order.userEmail === userData.email
    );
    
    // Если заказов нет в общей истории, попробуем получить их из профиля пользователя
    if (userOrders.length === 0 && userData.email) {
      const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
      const currentUser = registeredUsers.find(user => user.email === userData.email);
      if (currentUser && currentUser.orders && currentUser.orders.length > 0) {
        userOrders = currentUser.orders;
      }
    }
    
    
    // Проверяем, существует ли модальное окно
    let ordersModal = document.querySelector('.modal-orders');
    if (ordersModal) {
      ordersModal.remove();
    }
    
    // Создаем модальное окно заказов
    ordersModal = document.createElement('div');
    ordersModal.className = 'modal-orders';
    ordersModal.setAttribute('aria-hidden', 'false');
    
    // Скрываем island при открытии модального окна
    const islandElement = document.querySelector('.island');
    if (islandElement) {
      islandElement.style.visibility = 'hidden';
      islandElement.style.opacity = '0';
      islandElement.style.transform = 'translateY(100px) translateX(-50%)';
    }
    
    // Создаем разметку для модального окна
    let ordersContent = '';
    
    if (userOrders.length === 0) {
      // Если заказов нет, показываем пустое состояние
      ordersContent = `
        <div class="orders-empty">
          <i class="fas fa-shopping-bag"></i>
          <h3>У вас пока нет заказов</h3>
          <p>После оформления заказы будут отображаться здесь</p>
          <button class="btn-start-shopping">Начать покупки</button>
        </div>
      `;
    } else {
      // Если заказы есть, выводим их в виде компактных строк с возможностью раскрытия
      ordersContent = `
        <div class="orders-list">
          ${userOrders.map((order, index) => `
            <div class="order-item-row" data-order-id="${order.id}">
              <div class="order-row-header">
                <div class="order-row-main">
                  <div class="order-id">Заказ #${order.id}</div>
                  <div class="order-date">${order.date}</div>
                </div>
                <div class="order-row-status">
                  <div class="order-status">${order.status || 'Выполнен'}</div>
                  <div class="order-total-compact">${order.total ? order.total.toLocaleString() : (order.totalPrice || 0).toLocaleString()} ₽</div>
                  <button class="order-toggle-btn" aria-label="Развернуть детали заказа">
                    <i class="fas fa-chevron-down"></i>
                  </button>
                </div>
              </div>
              <div class="order-details-collapsible">
                <div class="order-products">
                  <h4>Товары (${order.items.length})</h4>
                  <ul>
                    ${order.items.map(item => `
                      <li>
                        <img src="${item.image}" alt="${item.title}">
                        <div class="product-info">
                          <div class="product-title">${item.title}</div>
                          <div class="product-price">${item.price} ₽ × ${item.quantity}</div>
                        </div>
                        <div class="product-subtotal">${(item.price * item.quantity).toLocaleString()} ₽</div>
                      </li>
                    `).join('')}
                  </ul>
                </div>
                <div class="order-info">
                  <div class="order-info-section">
                    <h4>Информация о доставке</h4>
                    <div class="order-delivery">
                      <div><strong>Адрес:</strong> ${order.address || (order.delivery && order.delivery.address) || 'Не указан'}</div>
                      <div><strong>Способ доставки:</strong> ${order.delivery ? (
                        order.delivery.type === 'courier' ? 'Курьер' : 
                        order.delivery.type === 'pickup' ? 'Самовывоз' : 
                        order.delivery.type === 'post' ? 'Почта' : 'Не указан'
                      ) : 'Не указан'}</div>
                    </div>
                  </div>
                  <div class="order-info-section">
                    <h4>Контактная информация</h4>
                    <div class="order-contact">
                      <div><strong>Имя:</strong> ${order.name || (order.customer && (order.customer.name + ' ' + (order.customer.surname || ''))) || 'Не указано'}</div>
                      <div><strong>Телефон:</strong> ${order.phone || (order.customer && order.customer.phone) || 'Не указан'}</div>
                      <div><strong>Email:</strong> ${order.customer && order.customer.email || order.userEmail || 'Не указан'}</div>
                    </div>
                  </div>
                  <div class="order-info-section">
                    <h4>Оплата</h4>
                    <div class="order-payment">
                      <div><strong>Способ оплаты:</strong> ${order.paymentMethod === 'card' ? 'Банковская карта' : 
                                                           order.paymentMethod === 'cash' ? 'Наличными при получении' : 
                                                           order.paymentMethod === 'online' ? 'Онлайн-оплата' : 'Не указан'}</div>
                      <div class="order-total">
                        <div><strong>Товары:</strong> ${order.subtotal ? order.subtotal.toLocaleString() : 'Не указано'} ₽</div>
                        <div><strong>Доставка:</strong> ${order.deliveryCost ? order.deliveryCost.toLocaleString() : 'Не указано'} ₽</div>
                        <div class="order-grand-total"><strong>Итого:</strong> ${order.total ? order.total.toLocaleString() : (order.totalPrice || 0).toLocaleString()} ₽</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
    
    // Создаем содержимое модального окна
    ordersModal.innerHTML = `
      <div class="modal-orders__content">
        <button class="modal-orders__close-top" title="Закрыть"><i class="fas fa-times"></i></button>
        <div class="orders-content">
          <h2 class="modal-orders__title">Мои заказы</h2>
          ${ordersContent}
          <div class="orders-actions">
            <button class="modal-orders__close">
              <i class="fas fa-times"></i>
              Закрыть
            </button>
          </div>
        </div>
      </div>
    `;
    
    // Добавляем модальное окно в документ
    document.body.appendChild(ordersModal);
    
    // Добавляем обработчики для раскрытия/сворачивания заказов
    setTimeout(() => {
      const orderRows = document.querySelectorAll('.order-row-header');
      orderRows.forEach(row => {
        row.addEventListener('click', function() {
          const orderItem = this.closest('.order-item-row');
          if (orderItem) {
            // Переключаем класс expanded для анимации
            orderItem.classList.toggle('expanded');
          }
        });
      });
      
      // Добавляем обработчики для кнопок закрытия
      const closeButtons = document.querySelectorAll('.modal-orders__close, .modal-orders__close-top');
      closeButtons.forEach(button => {
        button.addEventListener('click', function() {
          const modal = document.querySelector('.modal-orders');
          if (modal) {
            // Скрываем модальное окно
            modal.setAttribute('aria-hidden', 'true');
            
            // Возвращаем видимость острова с задержкой
            setTimeout(() => {
              const islandElement = document.querySelector('.island');
              if (islandElement) {
                islandElement.style.visibility = 'visible';
                islandElement.style.opacity = '1';
                islandElement.style.transform = 'translateY(0) translateX(-50%)';
              }
            }, 300);
            
            // Удаляем модальное окно после анимации
            setTimeout(() => {
              if (modal.parentNode) {
                modal.parentNode.removeChild(modal);
              }
            }, 500);
          }
        });
      });
      
      // Добавляем обработчик для кнопки "Начать покупки"
      const startShoppingButton = document.querySelector('.btn-start-shopping');
      if (startShoppingButton) {
        startShoppingButton.addEventListener('click', function() {
          const modal = document.querySelector('.modal-orders');
          if (modal) {
            // Скрываем модальное окно
            modal.setAttribute('aria-hidden', 'true');
            
            // Возвращаем видимость острова с задержкой
            setTimeout(() => {
              const islandElement = document.querySelector('.island');
              if (islandElement) {
                islandElement.style.visibility = 'visible';
                islandElement.style.opacity = '1';
                islandElement.style.transform = 'translateY(0) translateX(-50%)';
              }
            }, 300);
            
            // Удаляем модальное окно после анимации
            setTimeout(() => {
              if (modal.parentNode) {
                modal.parentNode.removeChild(modal);
              }
            }, 500);
          }
        });
      }
    }, 100);
    
    // Добавляем стили для модального окна заказов
    if (!document.getElementById('orders-modal-styles')) {
      const style = document.createElement('style');
      style.id = 'orders-modal-styles';
      style.textContent = `
        .modal-orders {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
          opacity: 0;
          visibility: hidden;
          transition: opacity 0.3s;
        }
        
        .modal-orders[aria-hidden="false"] {
          opacity: 1;
          visibility: visible;
        }
        
        .modal-orders__content {
          background: white;
          border-radius: 12px;
          width: 90%;
          max-width: 800px;
          max-height: 85vh;
          overflow-y: auto;
          box-shadow: 0 15px 30px rgba(0,0,0,0.2);
          padding: 30px;
          position: relative;
          transform: translateY(20px);
          opacity: 0;
          transition: transform 0.3s, opacity 0.3s;
        }
        
        .modal-orders[aria-hidden="false"] .modal-orders__content {
          transform: translateY(0);
          opacity: 1;
        }
        
        .modal-orders__close-top {
          position: absolute;
          top: 15px;
          right: 15px;
          background: rgba(0,0,0,0.05);
          border: none;
          font-size: 18px;
          cursor: pointer;
          color: #888;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: background 0.2s, color 0.2s;
        }
        
        .modal-orders__close-top:hover {
          background: rgba(0,0,0,0.1);
          color: #333;
        }
        
        .modal-orders__title {
          font-size: 28px;
          font-weight: 600;
          margin-bottom: 25px;
          text-align: center;
          color: #333;
          position: relative;
        }
        
        .modal-orders__title:after {
          content: '';
          display: block;
          width: 80px;
          height: 3px;
          background: linear-gradient(to right, #BCB88A, #C9897B);
          margin: 12px auto 0;
          border-radius: 2px;
        }
        
        /* Стили для компактного отображения заказов */
        .orders-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .order-item-row {
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          background: #fff;
          transition: all 0.3s ease;
        }
        
        .order-item-row:hover {
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        
        .order-row-header {
          padding: 15px 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #f9f9f9;
          cursor: pointer;
          transition: background 0.2s;
        }
        
        .order-row-header:hover {
          background: #f0f0f0;
        }
        
        .order-row-main {
          display: flex;
          align-items: center;
          gap: 15px;
        }
        
        .order-id {
          font-weight: 600;
          color: #333;
        }
        
        .order-date {
          color: #666;
          font-size: 0.9em;
        }
        
        .order-row-status {
          display: flex;
          align-items: center;
          gap: 15px;
        }
        
        .order-status {
          padding: 4px 10px;
          background: #4CAF50;
          color: white;
          border-radius: 20px;
          font-size: 0.8em;
          font-weight: 500;
        }
        
        .order-total-compact {
          font-weight: 600;
          color: #333;
        }
        
        .order-toggle-btn {
          background: none;
          border: none;
          width: 30px;
          height: 30px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #666;
          transition: transform 0.3s, color 0.2s;
        }
        
        .order-toggle-btn:hover {
          color: #333;
        }
        
        .order-item-row.expanded .order-toggle-btn {
          transform: rotate(180deg);
        }
        
        .order-details-collapsible {
          display: none;
          padding: 0;
          max-height: 0;
          overflow: hidden;
          transition: all 0.3s ease;
          border-top: 1px solid #eee;
        }
        
        .order-item-row.expanded .order-details-collapsible {
          display: block;
          padding: 20px;
          max-height: 2000px;
        }
        
        .order-products {
          margin-bottom: 25px;
        }
        
        .order-products h4 {
          margin-top: 0;
          margin-bottom: 15px;
          font-size: 1.1em;
          color: #333;
          border-bottom: 1px solid #eee;
          padding-bottom: 8px;
        }
        
        .order-products ul {
          list-style: none;
          padding: 0;
          margin: 0;
        }
        
        .order-products li {
          display: flex;
          align-items: center;
          padding: 10px 0;
          border-bottom: 1px solid #f0f0f0;
        }
        
        .order-products li:last-child {
          border-bottom: none;
        }
        
        .order-products img {
          width: 50px;
          height: 50px;
          object-fit: cover;
          border-radius: 6px;
          margin-right: 15px;
        }
        
        .product-info {
          flex: 1;
        }
        
        .product-title {
          font-weight: 500;
          margin-bottom: 4px;
        }
        
        .product-price {
          color: #666;
          font-size: 0.9em;
        }
        
        .product-subtotal {
          font-weight: 600;
          color: #333;
        }
        
        .order-info {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 20px;
        }
        
        .order-info-section {
          background: #f9f9f9;
          padding: 15px;
          border-radius: 8px;
        }
        
        .order-info-section h4 {
          margin-top: 0;
          margin-bottom: 12px;
          font-size: 1em;
          color: #333;
        }
        
        .order-delivery,
        .order-contact,
        .order-payment {
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 0.95em;
        }
        
        .order-total {
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px dashed #ddd;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        
        .order-grand-total {
          margin-top: 5px;
          padding-top: 5px;
          border-top: 1px solid #ddd;
          font-size: 1.1em;
          color: #333;
        }
        
        /* Темная тема */
        body.dark .order-item-row {
          background: #2c2c2e;
          box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        }
        
        body.dark .order-row-header {
          background: #222;
        }
        
        body.dark .order-row-header:hover {
          background: #333;
        }
        
        body.dark .order-id {
          color: #eee;
        }
        
        body.dark .order-date {
          color: #aaa;
        }
        
        body.dark .order-total-compact {
          color: #ddd;
        }
        
        body.dark .order-toggle-btn {
          color: #aaa;
        }
        
        body.dark .order-toggle-btn:hover {
          color: #fff;
        }
        
        body.dark .order-details-collapsible {
          border-top: 1px solid #444;
        }
        
        body.dark .order-products h4 {
          color: #ddd;
          border-bottom: 1px solid #444;
        }
        
        body.dark .order-products li {
          border-bottom: 1px solid #333;
        }
        
        body.dark .product-price {
          color: #aaa;
        }
        
        body.dark .product-subtotal {
          color: #ddd;
        }
        
        body.dark .order-info-section {
          background: #222;
        }
        
        body.dark .order-info-section h4 {
          color: #ddd;
        }
        
        body.dark .order-total {
          border-top: 1px dashed #444;
        }
        
        body.dark .order-grand-total {
          border-top: 1px solid #444;
          color: #ddd;
        }
        
        .orders-content {
          position: relative;
        }
        
        .orders-actions {
          display: flex;
          justify-content: center;
          margin-top: 30px;
        }
        
        .modal-orders__close {
          background: linear-gradient(to right, #f0f0f0, #e5e5e5);
          border: none;
          padding: 12px 25px;
          border-radius: 30px;
          cursor: pointer;
          display: flex;
          align-items: center;
          font-weight: 500;
          transition: all 0.3s ease;
          box-shadow: 0 4px 10px rgba(0,0,0,0.05);
        }
        
        .modal-orders__close i {
          margin-right: 8px;
        }
        
        .modal-orders__close:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 15px rgba(0,0,0,0.1);
        }
        
        .orders-list {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        .order-item {
          border: 1px solid #eee;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 5px 15px rgba(0,0,0,0.05);
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        
        .order-item:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(0,0,0,0.1);
        }
        
        .order-header {
          background: linear-gradient(to right, #f7f7f7, #f0f0f0);
          padding: 15px 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid #eee;
        }
        
        .order-id {
          font-weight: 600;
          font-size: 16px;
          color: #555;
        }
        
        .order-date {
          color: #888;
          font-size: 14px;
        }
        
        .order-status {
          color: #27ae60;
          font-weight: 500;
          background: rgba(39, 174, 96, 0.1);
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 14px;
        }
        
        .order-details {
          padding: 20px;
          display: flex;
          flex-wrap: wrap;
          gap: 25px;
          background: #fff;
        }
        
        .order-products {
          flex: 1 1 60%;
          min-width: 300px;
        }
        
        .order-products h4 {
          margin-top: 0;
          margin-bottom: 15px;
          font-size: 18px;
          color: #444;
          font-weight: 600;
          position: relative;
          padding-bottom: 8px;
        }
        
        .order-products h4:after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          width: 40px;
          height: 2px;
          background: linear-gradient(to right, #BCB88A, #C9897B);
          border-radius: 2px;
        }
        
        .order-products ul {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .order-products li {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 12px;
          border-radius: 8px;
          background: #f9f9f9;
          transition: transform 0.2s ease;
        }
        
        .order-products li:hover {
          transform: translateX(5px);
        }
        
        .order-products img {
          width: 60px;
          height: 60px;
          object-fit: cover;
          border-radius: 8px;
          box-shadow: 0 3px 10px rgba(0,0,0,0.1);
        }
        
        .product-info {
          flex: 1;
        }
        
        .product-title {
          font-weight: 500;
          margin-bottom: 5px;
          color: #333;
        }
        
        .product-price {
          color: #C9897B;
          font-weight: 500;
        }
        
        .order-info {
          flex: 1 1 30%;
          min-width: 250px;
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
        
        .order-total, .order-delivery, .order-contact {
          padding: 15px;
          background: #f9f9f9;
          border-radius: 8px;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        
        .order-total:hover, .order-delivery:hover, .order-contact:hover {
          transform: translateY(-3px);
          box-shadow: 0 5px 15px rgba(0,0,0,0.05);
        }
        
        .order-total {
          background: linear-gradient(to right, rgba(188, 184, 138, 0.1), rgba(201, 137, 123, 0.1));
          font-size: 18px;
        }
        
        .order-total strong {
          color: #C9897B;
        }
        
        .orders-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 50px 20px;
          text-align: center;
        }
        
        .orders-empty i {
          font-size: 60px;
          color: #ddd;
          margin-bottom: 20px;
        }
        
        .orders-empty h3 {
          font-size: 22px;
          color: #555;
          margin-bottom: 10px;
        }
        
        .orders-empty p {
          color: #888;
          margin-bottom: 25px;
        }
        
        .btn-start-shopping {
          background: linear-gradient(135deg, #BCB88A, #C9897B);
          color: white;
          border: none;
          padding: 12px 30px;
          border-radius: 30px;
          font-weight: 500;
          cursor: pointer;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          box-shadow: 0 5px 15px rgba(201, 137, 123, 0.3);
        }
        
        .btn-start-shopping:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(201, 137, 123, 0.4);
        }
        
        /* Темная тема */
        body.dark .modal-orders__content {
          background: #333;
          color: #f0f0f0;
        }
        
        body.dark .modal-orders__title {
          color: #f0f0f0;
        }
        
        body.dark .modal-orders__close-top {
          color: #aaa;
          background: rgba(255,255,255,0.1);
        }
        
        body.dark .modal-orders__close-top:hover {
          background: rgba(255,255,255,0.15);
          color: #f0f0f0;
        }
        
        body.dark .modal-orders__close {
          background: #444;
          color: #f0f0f0;
          box-shadow: 0 4px 10px rgba(0,0,0,0.2);
        }
        
        body.dark .modal-orders__close:hover {
          background: #555;
          box-shadow: 0 6px 15px rgba(0,0,0,0.3);
        }
        
        body.dark .order-header {
          background: linear-gradient(to right, #3a3a3a, #333);
          border-bottom: 1px solid #444;
        }
        
        body.dark .order-item {
          border: 1px solid #444;
          background: #2a2a2a;
          box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        }
        
        body.dark .order-details {
          background: #333;
        }
        
        body.dark .order-products h4 {
          color: #ddd;
        }
        
        body.dark .product-title {
          color: #ddd;
        }
        
        body.dark .order-products li {
          background: #3a3a3a;
        }
        
        body.dark .order-total, 
        body.dark .order-delivery, 
        body.dark .order-contact {
          background: #3a3a3a;
        }
        
        body.dark .order-total {
          background: linear-gradient(to right, rgba(188, 184, 138, 0.1), rgba(201, 137, 123, 0.1));
        }
        
        body.dark .orders-empty i {
          color: #555;
        }
        
        body.dark .orders-empty h3 {
          color: #ddd;
        }
        
        body.dark .orders-empty p {
          color: #aaa;
        }
      `;
      document.head.appendChild(style);
    }
    
    // Обработчик кнопки "Начать покупки"
    const startShoppingBtn = ordersModal.querySelector('.btn-start-shopping');
    if (startShoppingBtn) {
      startShoppingBtn.addEventListener('click', () => {
        ordersModal.setAttribute('inert', '');
        
        // Show island again
        const islandElement = document.querySelector('.island');
        if (islandElement) {
          islandElement.style.visibility = 'visible';
          islandElement.style.opacity = '1';
          islandElement.style.transform = 'translateY(0) translateX(-50%)';
        }
        
        setTimeout(() => {
          ordersModal.remove();
        }, 300);
      });
    }
    
    // Обработчик закрытия модального окна
    const closeButtons = ordersModal.querySelectorAll('.modal-orders__close, .modal-orders__close-top');
    closeButtons.forEach(button => {
      button.addEventListener('click', () => {
        // Remove focus from any elements inside the modal before hiding it
        document.activeElement.blur();
        
        // Add inert attribute instead of aria-hidden
        ordersModal.setAttribute('inert', '');
        
        // Show island again
        if (islandElement) {
          islandElement.style.visibility = 'visible';
          islandElement.style.opacity = '1';
          islandElement.style.transform = 'translateY(0) translateX(-50%)';
        }
        
        setTimeout(() => {
          ordersModal.remove();
        }, 300);
      });
    });
  }

  // Функция для оформления заказа
  async function showCheckoutModal() {
    if (cartItems.length === 0) {
      showNotification('Ваша корзина пуста', 'info');
      return;
    }

    // Плавно закрываем панель корзины
    const cartPanel = document.querySelector('.cart-panel');
    if (cartPanel) {
      cartPanel.setAttribute('aria-hidden', 'true');
    }

    // Проверяем, залогинен ли пользователь
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    if (!userData.email) {
      showNotification('Для оформления заказа необходимо войти в аккаунт', 'info');
      setTimeout(() => {
        showLoginModal();
      }, 300);
      return;
    }

    // Загрузка доступных методов оплаты
    let paymentMethods = window.STATIC_PAYMENT_METHODS;
    try {
      if (window.settingsModule && typeof window.settingsModule.getAvailablePaymentMethods === 'function') {
        paymentMethods = await window.settingsModule.getAvailablePaymentMethods();
      }
    } catch (error) {
      console.error('Ошибка при загрузке методов оплаты:', error);
    }
    
    // Проверка, есть ли хотя бы один метод оплаты
    if (!paymentMethods.card && !paymentMethods.cash && !paymentMethods.online) {
      paymentMethods.cash = true; // По умолчанию, если ничего не включено
    }

    // Создаем модальное окно оформления заказа
    let checkoutModal = document.querySelector('.modal-checkout');
    if (checkoutModal) {
      checkoutModal.remove();
    }

    checkoutModal = document.createElement('div');
    checkoutModal.className = 'modal-checkout';
    checkoutModal.setAttribute('aria-hidden', 'false');

    // Реальные пункты самовывоза
    const pickupPoints = [
      { id: 1, name: 'Пункт №1', address: 'ул. Ленина, 25', schedule: '09:00-21:00, без выходных' },
      { id: 2, name: 'Пункт №2', address: 'ул. Гагарина, 54', schedule: '10:00-22:00, ежедневно' },
      { id: 3, name: 'Пункт №3', address: 'пр. Победы, 112', schedule: '08:00-20:00, ежедневно' },
    ];

    // Подготовка опций для методов оплаты
    let paymentMethodOptions = '';
    if (paymentMethods.card) {
      paymentMethodOptions += '<option value="card">Банковская карта</option>';
    }
    if (paymentMethods.cash) {
      paymentMethodOptions += '<option value="cash">Наличными при получении</option>';
    }
    if (paymentMethods.online) {
      paymentMethodOptions += '<option value="online">Онлайн-оплата</option>';
    }
    
    // Если опций нет, добавляем опцию по умолчанию
    if (!paymentMethodOptions) {
      paymentMethodOptions = '<option value="cash">Наличными при получении</option>';
    }

    // Загрузка доступных методов получения
    let deliveryMethods = window.STATIC_DELIVERY_METHODS;
    try {
      if (window.settingsModule && typeof window.settingsModule.getAvailableDeliveryMethods === 'function') {
        deliveryMethods = await window.settingsModule.getAvailableDeliveryMethods();
      }
    } catch (error) {
      console.error('Ошибка при загрузке методов получения:', error);
    }
    // Формируем опции для select#delivery-type
    let deliveryTypeOptions = '';
    if (deliveryMethods.courier) deliveryTypeOptions += '<option value="courier">Курьер</option>';
    if (deliveryMethods.pickup) deliveryTypeOptions += '<option value="pickup">Самовывоз</option>';
    if (deliveryMethods.post) deliveryTypeOptions += '<option value="post">Почта</option>';
    // Формируем пункты самовывоза
    let pickupPointsHtml = '';
    if (deliveryMethods.pickup && Array.isArray(deliveryMethods.pickupParams.points) && deliveryMethods.pickupParams.points.length > 0) {
      pickupPointsHtml = deliveryMethods.pickupParams.points.map((p, i) => `<option value="${p.address || ''}">${p.address || 'Пункт №' + (i+1)}${p.working_hours ? ' (' + p.working_hours + ')' : ''}</option>`).join('');
    } else {
      pickupPointsHtml = '<option value="">Нет доступных пунктов</option>';
    }

    // HTML формы заказа
    checkoutModal.innerHTML = `
      <div class="modal-checkout__container">
        <h2 class="modal-checkout__title">Оформление заказа</h2>
        <form class="checkout-form">
          <div class="checkout-form-group">
            <label for="checkout-name">Имя</label>
            <input type="text" id="checkout-name" value="${userData.name || ''}" placeholder="Введите ваше имя" required>
          </div>
          <div class="checkout-form-group">
            <label for="checkout-surname">Фамилия</label>
            <input type="text" id="checkout-surname" value="${userData.surname || ''}" placeholder="Введите вашу фамилию" required>
          </div>
          <div class="checkout-form-group">
            <label for="checkout-email">Email</label>
            <input type="email" id="checkout-email" value="${userData.email || ''}" placeholder="example@domain.com" required>
          </div>
          <div class="checkout-form-group">
            <label for="checkout-phone">Телефон</label>
            <input type="tel" id="checkout-phone" value="${userData.phone || ''}" placeholder="+7 (XXX) XXX-XX-XX" required>
          </div>
          <div class="checkout-form-group">
            <label>Способ доставки</label>
            <select id="delivery-type" required>
              ${deliveryTypeOptions}
            </select>
          </div>
          <div class="checkout-form-group" id="delivery-address-group">
            <label for="checkout-address">Адрес доставки</label>
            <textarea id="checkout-address" placeholder="Город, улица, дом, квартира" rows="3" required></textarea>
          </div>
          <div class="checkout-form-group" id="pickup-points-group" style="display:none;">
            <label>Выберите пункт самовывоза</label>
            <select id="pickup-point">
              ${pickupPointsHtml}
            </select>
          </div>
          <div class="checkout-form-group">
            <label>Способ оплаты</label>
            <select id="payment-method" required>
              ${paymentMethodOptions}
            </select>
          </div>
          <div class="checkout-form-group">
            <label for="checkout-comment">Комментарий к заказу</label>
            <textarea id="checkout-comment" placeholder="Ваши пожелания (необязательно)" rows="2"></textarea>
          </div>
          <div class="checkout-actions">
            <button type="submit" class="checkout-submit">
              <i class="fas fa-credit-card"></i>
              Оформить заказ
            </button>
            <button type="button" class="checkout-cancel">
              <i class="fas fa-times"></i>
              Отмена
            </button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(checkoutModal);

    // Переключение между адресом и пунктом самовывоза
    const deliveryType = checkoutModal.querySelector('#delivery-type');
    const addressGroup = checkoutModal.querySelector('#delivery-address-group');
    const pickupGroup = checkoutModal.querySelector('#pickup-points-group');
    deliveryType.addEventListener('change', () => {
      if (deliveryType.value === 'pickup') {
        addressGroup.style.display = 'none';
        pickupGroup.style.display = '';
      } else {
        addressGroup.style.display = '';
        pickupGroup.style.display = 'none';
      }
    });

    // Кнопка отмены
    const cancelButton = checkoutModal.querySelector('.checkout-cancel');
    cancelButton.addEventListener('click', () => {
      checkoutModal.remove();
    });

    // Форматирование телефона
    const phoneInput = checkoutModal.querySelector('#checkout-phone');
    phoneInput.addEventListener('blur', (e) => {
      if (e.target.value) {
        e.target.value = formatPhoneNumber(e.target.value);
      }
    });

    // Обработка отправки формы
    const checkoutForm = checkoutModal.querySelector('.checkout-form');
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = checkoutForm.querySelector('#checkout-name').value.trim();
      const surname = checkoutForm.querySelector('#checkout-surname').value.trim();
      const email = checkoutForm.querySelector('#checkout-email').value.trim();
      const phone = checkoutForm.querySelector('#checkout-phone').value.trim();
      const delivery = checkoutForm.querySelector('#delivery-type').value;
      const address = delivery === 'pickup'
        ? checkoutForm.querySelector('#pickup-point').value
        : checkoutForm.querySelector('#checkout-address').value.trim();
      const paymentMethod = checkoutForm.querySelector('#payment-method').value;
      const comment = checkoutForm.querySelector('#checkout-comment').value.trim();

      if (!name || !surname || !email || !phone || !address) {
        showNotification('Пожалуйста, заполните все обязательные поля', 'error');
        return;
      }

      // Отправляем заказ на сервер
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: name + ' ' + surname,
          customer_email: email,
          customer_phone: phone,
          shipping_address: address,
          delivery_type: delivery,
          payment_method: paymentMethod,
          comment: comment,
          items: cartItems.map(item => ({ product_id: item.id, quantity: item.quantity || 1 }))
        })
      })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // Очищаем корзину
          localStorage.setItem('cartItems', JSON.stringify([]));
          cartItems = [];
          updateCartCount();
          renderCartItems();
          checkoutModal.remove();
          showNotification('Заказ успешно оформлен!', 'success');
          setTimeout(() => {
            showOrderConfirmation(data.order_id || '');
          }, 1000);
        } else {
          showNotification(data.message || 'Ошибка оформления заказа', 'error');
        }
      })
      .catch(() => {
        showNotification('Ошибка соединения с сервером', 'error');
      });
    });
  }

  // Показ подтверждения заказа
  function showOrderConfirmation(orderId) {
    const confirmationHtml = `
      <div class="checkout-success">
        <div class="checkout-success-icon">
          <i class="fas fa-check-circle"></i>
        </div>
        <h2 class="checkout-success-title">Заказ успешно оформлен!</h2>
        <p class="checkout-success-text">
          Спасибо за ваш заказ. Мы свяжемся с вами в ближайшее время для подтверждения деталей.
        </p>
        <div class="checkout-success-number">
          Номер заказа: <strong>${orderId}</strong>
        </div>
        <div class="checkout-success-buttons">
          <button class="checkout-empty-button">
            <i class="fas fa-home"></i> На главную
          </button>
        </div>
      </div>
    `;
    let modal = document.createElement('div');
    modal.className = 'modal-checkout';
    modal.innerHTML = confirmationHtml;
    document.body.appendChild(modal);
    modal.querySelector('.checkout-empty-button').onclick = () => {
      modal.remove();
      window.location.href = '/';
    };
  }

  // Функция для создания тестового заказа (только для отладки)
  function createTestOrder() {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    
    if (!userData.email) {
      showNotification('Для создания тестового заказа необходимо войти в аккаунт', 'error');
      return;
    }
    
    // Создаем тестовый заказ
    const testOrder = {
      id: Date.now(),
      date: new Date().toLocaleString('ru-RU'),
      items: [
        {
          id: 1001,
          title: 'Тестовый товар 1',
          price: 1500,
          image: 'https://via.placeholder.com/150',
          quantity: 1
        },
        {
          id: 1002,
          title: 'Тестовый товар 2',
          price: 2500,
          image: 'https://via.placeholder.com/150',
          quantity: 2
        }
      ],
      total: 4000,
      name: userData.name || 'Тестовый пользователь',
      phone: userData.phone || '+7 (999) 999-99-99',
      address: 'г. Москва, ул. Тестовая, д. 123',
      comment: 'Тестовый заказ для проверки',
      userEmail: userData.email,
      status: 'Выполнен'
    };
    
    // Сохраняем заказ в историю
    const orderHistory = JSON.parse(localStorage.getItem('orderHistory') || '[]');
    orderHistory.push(testOrder);
    localStorage.setItem('orderHistory', JSON.stringify(orderHistory));
    
    
    showNotification('Тестовый заказ успешно создан!', 'success');
  }

  // Добавим комбинацию клавиш для создания тестового заказа (Ctrl+Alt+T)
  document.addEventListener('keydown', function(event) {
    if (event.ctrlKey && event.altKey && event.key === 't') {
      createTestOrder();
    }
  });

  // Инициализируем обработчики клавиатурных сочетаний
  initKeyboardShortcuts();


    

  // Делаем функции доступными глобально
  window.showSettingsModal = typeof showSettingsModal === 'function' ? showSettingsModal : function() {
    if (window.settingsModule && typeof window.settingsModule.showSettingsModal === 'function') {
      return window.settingsModule.showSettingsModal();
    }
    if (typeof showNotification === 'function') {
      showNotification('Модуль настроек пока не загружен', 'warning');
    }
  };
  window.showNotification = showNotification;

  // Функция для открытия модального окна с товаром
  function openProductModal(productOrId) {
    
    // Определяем, передан ли объект товара или только ID
    let product = null;
    let productId = null;
    
    if (typeof productOrId === 'object' && productOrId !== null) {
      // Передан объект товара
      product = productOrId;
      productId = product.id;
    } else {
      // Передан ID товара
      productId = productOrId;
      
      // Получаем данные о товаре из localStorage
      try {
        const products = JSON.parse(localStorage.getItem('products') || '[]');
        product = products.find(p => String(p.id) === String(productId));
      } catch (error) {
        console.error('Ошибка при загрузке товаров из localStorage:', error);
      }
      
      // Если не нашли в localStorage, пробуем через модуль поиска
      if (!product && window.productSearch) {
        product = window.productSearch.getProductData(productId);
      }
    }
      
    if (!product) {
      console.error(`Продукт с ID ${productId} не найден!`);
      if (typeof window.showNotification === 'function') {
        window.showNotification('Товар не найден', 'error');
      }
      return;
    }

    // Заполняем модальное окно данными
    const modal = document.querySelector('.product-modal');
    if (!modal) {
      console.error('Модальное окно .product-modal не найдено в DOM');
      return;
    }
    
    const productImage = modal.querySelector('.product-modal__image img');
    const productTitle = modal.querySelector('.product-modal__title');
    const productPrice = modal.querySelector('.product-modal__price span');
    const productDescription = modal.querySelector('.product-modal__description');
    const productCategory = modal.querySelector('.product-modal__category');
    const productSku = modal.querySelector('.product-modal__sku');
    
    if (!productImage || !productTitle || !productPrice) {
      console.error('Не найдены необходимые элементы в модальном окне');
      return;
    }

    // Находим исходное изображение для этого продукта в карточке
    const productCard = document.querySelector(`.product-card[data-id="${productId}"]`);
    let sourceImage = null;
    if (productCard) {
      // Пробуем разные варианты селекторов для изображения
      // В products-api.js изображение находится внутри .product-card__image > img
      sourceImage = productCard.querySelector('.product-card__image img') || 
                    productCard.querySelector('img');
      
      // Создаем эффект "взлета" карточки только если карточка найдена
      if (productCard && typeof createCardFlyEffect === 'function') {
        createCardFlyEffect(productCard);
      }
    }

    // Устанавливаем данные
    if (sourceImage) {
      productImage.src = sourceImage.src;
      productImage.alt = sourceImage.alt;
    } else {
      // Если карточка не найдена, используем данные из product
      const imageUrl = product.image_url || product.image || '';
      productImage.src = imageUrl || 'https://via.placeholder.com/400?text=No+Image';
      productImage.alt = product.title || product.name || 'Товар';
    }
    
    productTitle.textContent = product.title || product.name || 'Товар';
    const priceValue = Number(product.price || 0);
    productPrice.textContent = priceValue.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' });
    productDescription.textContent = product.description || 'Описание отсутствует';
    productCategory.textContent = getCategoryName(product.category || product.category_code || '');
    productSku.textContent = product.sku || '';
    
    // Обновляем информацию о наличии товара
    const productAvailability = modal.querySelector('.product-modal__availability');
    const stock = getProductStock(productId);
    
    if (productAvailability) {
      if (stock === null) {
        // Неограниченное количество
        productAvailability.innerHTML = '<span class="stock-indicator stock-available">В наличии</span>';
      } else if (stock === 0) {
        // Нет в наличии
        productAvailability.innerHTML = '<span class="stock-indicator stock-out">Нет в наличии</span>';
      } else if (stock < 5) {
        // Мало товара
        productAvailability.innerHTML = `<span class="stock-indicator stock-low">Осталось ${stock} шт.</span>`;
      } else {
        // Достаточно товара
        productAvailability.innerHTML = `<span class="stock-indicator stock-available">В наличии: ${stock} шт.</span>`;
      }
    }

    // Создаем и заполняем спецификации
    if (product.specs) {
      const specsContainer = modal.querySelector('.product-modal__specs');
      // Очищаем существующие спецификации, кроме первых трех (категория, артикул, наличие)
      const existingSpecs = specsContainer.querySelectorAll('.product-modal__spec-item');
      for (let i = 3; i < existingSpecs.length; i++) {
        existingSpecs[i].remove();
      }

      // Добавляем новые спецификации
      for (const [key, value] of Object.entries(product.specs)) {
        const specItem = document.createElement('div');
        specItem.className = 'product-modal__spec-item';
        specItem.innerHTML = `
          <span class="product-modal__spec-label">${key}:</span>
          <span class="product-modal__spec-value">${value}</span>
        `;
        specsContainer.appendChild(specItem);
      }
    }

    // Анимируем частицы
    animateModalParticles();

    // Устанавливаем обработчик для кнопки "В корзину"
    const addToCartBtn = modal.querySelector('.product-modal__btn-cart');
    if (addToCartBtn) {
      // Делаем кнопку неактивной если товара нет в наличии
      if (stock === 0) {
        addToCartBtn.disabled = true;
        addToCartBtn.textContent = 'Нет в наличии';
        addToCartBtn.classList.add('btn-disabled');
      } else {
        addToCartBtn.disabled = false;
        addToCartBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> В корзину';
        addToCartBtn.classList.remove('btn-disabled');
      }
      
      addToCartBtn.onclick = () => {
        const title = product.title || product.name || 'Товар';
        const price = Number(product.price || 0);
        const image = product.image_url || product.image || productImage.src;
        const added = addToCart(productId, title, price, image);
        
        if (added) {
          // Обновляем информацию о наличии в модальном окне после добавления
          const updatedStock = getProductStock(productId);
          if (productAvailability) {
            if (updatedStock === null) {
              productAvailability.innerHTML = '<span class="stock-indicator stock-available">В наличии</span>';
            } else if (updatedStock === 0) {
              productAvailability.innerHTML = '<span class="stock-indicator stock-out">Нет в наличии</span>';
              addToCartBtn.disabled = true;
              addToCartBtn.textContent = 'Нет в наличии';
              addToCartBtn.classList.add('btn-disabled');
            } else if (updatedStock < 5) {
              productAvailability.innerHTML = `<span class="stock-indicator stock-low">Осталось ${updatedStock} шт.</span>`;
            } else {
              productAvailability.innerHTML = `<span class="stock-indicator stock-available">В наличии: ${updatedStock} шт.</span>`;
            }
          }
          
          // Добавляем эффект нажатия кнопки
          if (typeof addCartButtonEffect === 'function') {
            addCartButtonEffect(addToCartBtn);
          }
        }
      };
    }

    // Отображаем модальное окно
    
    // Добавляем класс active для показа модального окна
    modal.classList.add('active');
    
    // Блокируем прокрутку страницы
    document.body.style.overflow = 'hidden';
    
    // Воспроизводим звук, если он не отключен
    if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
      window.settingsModule.playSound('open');
    }
    
  }

  // Делаем функцию openProductModal доступной глобально
  window.openProductModal = openProductModal;

  // Функция для создания эффекта "взлета" карточки товара
  function createCardFlyEffect(card) {
    // Создаем копию карточки для анимации
    const rect = card.getBoundingClientRect();
    const cardClone = card.cloneNode(true);
    
    cardClone.style.position = 'fixed';
    cardClone.style.top = rect.top + 'px';
    cardClone.style.left = rect.left + 'px';
    cardClone.style.width = rect.width + 'px';
    cardClone.style.height = rect.height + 'px';
    cardClone.style.margin = '0';
    cardClone.style.zIndex = '1999';
    cardClone.style.transition = 'all 0.5s cubic-bezier(0.165, 0.84, 0.44, 1)';
    cardClone.style.pointerEvents = 'none';
    cardClone.classList.add('card-fly-effect');
    
    document.body.appendChild(cardClone);
    
    // Добавляем небольшую задержку для правильной анимации
    setTimeout(() => {
      cardClone.style.transform = 'translate(-50%, -50%) scale(0.8) rotate(5deg)';
      cardClone.style.top = '50%';
      cardClone.style.left = '50%';
      cardClone.style.opacity = '0';
      cardClone.style.filter = 'blur(10px)';
      
      // Удаляем клон после анимации
      setTimeout(() => {
        cardClone.remove();
      }, 500);
    }, 10);
  }

  // Функция для анимации кнопки "В корзину"
  function addCartButtonEffect(button) {
    // Добавляем класс для анимации нажатия
    button.classList.add('btn-pressed');
    
    // Создаем частицы для эффекта успешного добавления
    for (let i = 0; i < 12; i++) {
      createSuccessParticle(button);
    }
    
    // Убираем класс после анимации
    setTimeout(() => {
      button.classList.remove('btn-pressed');
    }, 300);
  }
  
  // Функция для создания одной частицы успешного добавления
  function createSuccessParticle(button) {
    const colors = ['#BCB88A', '#C9897B', '#DFC5A8', '#A3A075', '#D47962'];
    const particle = document.createElement('span');
    const rect = button.getBoundingClientRect();
    
    particle.className = 'cart-success-particle';
    particle.style.position = 'fixed';
    particle.style.top = (rect.top + rect.height / 2) + 'px';
    particle.style.left = (rect.left + rect.width / 2) + 'px';
    particle.style.width = Math.random() * 8 + 4 + 'px';
    particle.style.height = particle.style.width;
    particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    particle.style.borderRadius = '50%';
    particle.style.zIndex = '2001';
    particle.style.pointerEvents = 'none';
    
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 80 + 50;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const lifetime = Math.random() * 1000 + 500;
    
    document.body.appendChild(particle);
    
    // Анимируем частицу
    let startTime = Date.now();
    
    function animateParticle() {
      const elapsed = Date.now() - startTime;
      const progress = elapsed / lifetime;
      
      if (progress < 1) {
        const x = rect.left + rect.width / 2 + vx * progress;
        const y = rect.top + rect.height / 2 + vy * progress + 100 * progress * progress;
        const scale = 1 - progress;
        
        particle.style.transform = `translate(-50%, -50%) scale(${scale})`;
        particle.style.left = x + 'px';
        particle.style.top = y + 'px';
        particle.style.opacity = 1 - progress;
        
        requestAnimationFrame(animateParticle);
      } else {
        particle.remove();
      }
    }
    
    requestAnimationFrame(animateParticle);
  }

  // Функция для анимации фоновых частиц в модальном окне
  function animateModalParticles() {
    const particles = document.querySelectorAll('.product-modal__particle');
    
    particles.forEach((particle, index) => {
      // Сбрасываем текущую анимацию
      particle.style.animation = 'none';
      
      // Заставляем браузер выполнить перерисовку
      void particle.offsetWidth;
      
      // Устанавливаем новую произвольную позицию
      particle.style.top = Math.random() * 100 + '%';
      particle.style.left = Math.random() * 100 + '%';
      particle.style.width = Math.random() * 6 + 3 + 'px';
      particle.style.height = particle.style.width;
      
      // Запускаем анимацию снова
      particle.style.animation = `particleFloat ${Math.random() * 3 + 3}s infinite linear`;
      particle.style.animationDelay = index * 0.5 + 's';
    });
  }

  // Функция для закрытия модального окна
  function closeProductModal() {
    const modal = document.querySelector('.product-modal');
    
    // Плавно скрываем модальное окно
    modal.classList.remove('active');
    
    // Возвращаем прокрутку страницы после анимации закрытия
    setTimeout(() => {
      document.body.style.overflow = '';
    }, 400);

    // Воспроизводим звук, если он не отключен
    if (window.settingsModule && typeof window.settingsModule.playSound === 'function') {
      window.settingsModule.playSound('close');
    }
  }

  // Функция для получения названия категории
  function getCategoryName(categoryId) {
    const categories = {
      'electronics': 'Электроника',
      'toys': 'Игрушки',
      'accessories': 'Аксессуары',
      'appliances': 'Бытовая техника'
    };
    return categories[categoryId] || categoryId;
  }

  // Добавляем обработчики событий для открытия модального окна после загрузки DOM
  // Используем делегирование событий для динамически созданных карточек
  // Флаг для предотвращения множественной регистрации обработчика
  let productCardClickHandlerInitialized = false;
  
  function initProductCardClickHandler() {
    // Предотвращаем множественную регистрацию
    if (productCardClickHandlerInitialized) {
      return;
    }
    
    
    document.addEventListener('click', function(e) {
      // ПЕРВАЯ ПРОВЕРКА: если клик был на кнопке "Добавить в корзину" в отфильтрованных товарах - ИГНОРИРУЕМ
      const clickedButton = e.target.closest('[data-action="add-to-cart"]');
      if (clickedButton) {
        const filteredContainer = document.getElementById('filteredProductsGrid');
        if (filteredContainer && filteredContainer.contains(clickedButton)) {
          // Это кнопка в отфильтрованных товарах - полностью игнорируем
          return;
        }
      }
      
      // Проверяем, что клик был на карточке товара или внутри неё
      const card = e.target.closest('.product-card');
      if (!card) return;
      
      // ПРОВЕРЯЕМ: если карточка находится в контейнере отфильтрованных товаров,
      // то НЕ обрабатываем клики на карточку (только кнопки обрабатываются глобальным обработчиком)
      const filteredContainer = document.getElementById('filteredProductsGrid');
      if (filteredContainer && filteredContainer.contains(card)) {
        // Для отфильтрованных товаров клики на карточку не обрабатываем
        return;
      }
      
      // Проверяем, что клик не был на кнопке "В корзину" или "Добавить в корзину"
      const button = e.target.closest('.product-card__button') || 
                            e.target.closest('[data-action="add-to-cart"]') ||
                            e.target.closest('.product-card__actions') ||
                            e.target.closest('.btn');
      
      if (button) {
        // Не открываем модальное окно, если клик был на кнопке
        return;
      }
      
      // Получаем ID товара
      const productId = card.getAttribute('data-id');
      if (!productId) {
        console.warn('Карточка товара не имеет data-id');
        return;
      }
      
      
      // Предотвращаем всплытие события, чтобы другие обработчики не сработали
      e.stopPropagation();
      
      // Открываем модальное окно - используем window.openProductModal для надежности
      if (typeof window.openProductModal === 'function') {
        window.openProductModal(productId);
      } else {
        console.error('Функция window.openProductModal не определена');
      }
    }, true); // Используем capture phase
    
    productCardClickHandlerInitialized = true;
  }
  
  // Инициализируем обработчик после загрузки DOM и определения функции openProductModal
  function initProductCardClickHandlerDelayed() {
    // Проверяем, что функция openProductModal доступна
    if (typeof window.openProductModal !== 'function') {
      console.warn('openProductModal еще не определена, повторяем попытку через 100ms');
      setTimeout(initProductCardClickHandlerDelayed, 100);
      return;
    }
    
    initProductCardClickHandler();
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      // Ждем немного, чтобы все скрипты загрузились
      setTimeout(initProductCardClickHandlerDelayed, 100);
    });
  } else {
    // DOM уже загружен
    setTimeout(initProductCardClickHandlerDelayed, 100);
  }

  // Обработчики для закрытия модального окна (с проверкой существования элементов)
  const modalCloseBtn = document.querySelector('.product-modal__close');
  const modalBtnClose = document.querySelector('.product-modal__btn-close');
  const productModal = document.querySelector('.product-modal');
  
  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeProductModal);
  }
  
  if (modalBtnClose) {
    modalBtnClose.addEventListener('click', closeProductModal);
  }
  
  if (productModal) {
    productModal.addEventListener('click', (e) => {
      // Закрываем модальное окно при клике на затемненный фон (вне контейнера)
      if (e.target === productModal) {
        closeProductModal();
      }
    });
  }

  // Закрытие модального окна по клавише Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.querySelector('.product-modal.active')) {
      closeProductModal();
    }
  });

  // Функция для добавления анимации пульсации на карточках товаров (эффект привлечения внимания)
  function addProductCardsPulseEffect() {
    const cards = document.querySelectorAll('.product-card');
    let index = 0;

    // Функция для пульсации одной карточки
    function pulseNextCard() {
      if (index < cards.length) {
        const card = cards[index];
        card.classList.add('pulse');
        
        setTimeout(() => {
          card.classList.remove('pulse');
          index++;
          pulseNextCard();
        }, 300);
      } else {
        // После того как все карточки пропульсируют, перезапускаем через некоторое время
        setTimeout(addProductCardsPulseEffect, 15000);
      }
    }

    pulseNextCard();
  }

  // Запускаем эффект пульсации карточек через некоторое время после загрузки страницы
  setTimeout(addProductCardsPulseEffect, 3000);

  // Функция addToCart уже определена глобально в начале файла
  // Здесь можно добавить дополнительную инициализацию, если нужно
  
  // Проверяем, нужно ли открыть модальное окно с заказами после перезагрузки
  if (localStorage.getItem('openOrdersAfterReload') === 'true') {
    // Удаляем флаг, чтобы не открывать окно при следующей загрузке
    localStorage.removeItem('openOrdersAfterReload');
    
    // Открываем модальное окно с заказами после небольшой задержки
    setTimeout(() => {
      showOrdersModal();
    }, 1000);
  }

  // Функция для загрузки товаров с сервера
  async function loadProducts() {
    try {
      
      // Проверяем, доступен ли API товаров
      if (!window.productsApi || typeof window.productsApi.getProducts !== 'function') {
        console.error('API товаров не доступен');
        showNotification('Не удалось загрузить товары. API не доступен.', 'error');
        return false;
      }
      
      // Получаем товары с сервера
      const products = await window.productsApi.getProducts();
      
      if (products && products.length > 0) {
        
        // Проверяем наличие модуля поиска
        
        // Обновляем данные о товарах в модуле поиска
        if (window.productSearch && typeof window.productSearch.updateProductsData === 'function') {
          window.productSearch.updateProductsData(products);
          
          // Проверяем, инициализирован ли поиск
          const searchInput = document.querySelector('.search-bar__input');
          if (searchInput && !searchInput._productCardSelector) {
            // Если поиск еще не инициализирован, инициализируем его
            initSearch();
          }
        } else {
          console.error('Модуль поиска товаров не доступен');
          
          // Пробуем переинициализировать модуль поиска
          if (typeof initProductSearch === 'function') {
            window.productSearch = {
              initProductSearch,
              updateProductsData: function(prods) {
                // Реализация updateProductsData, если она недоступна
                if (typeof updateProductsData === 'function') {
                  updateProductsData(prods);
                }
              }
            };
            initSearch();
          }
        }
        
        return true; // Возвращаем успешный результат для Promise
      } else {
        console.warn('Не получены товары с сервера');
        return false;
      }
    } catch (error) {
      console.error('Ошибка при загрузке товаров:', error);
      showNotification('Не удалось загрузить товары. Попробуйте позже.', 'error');
      return false; // Возвращаем неуспешный результат для Promise
    }
  }

  // Вызываем загрузку товаров при загрузке страницы
  document.addEventListener('DOMContentLoaded', function() {
    // Инициализируем API товаров
    if (window.productsApi && typeof window.productsApi.initProductsApi === 'function') {
      window.productsApi.initProductsApi();
    }
    
    // Сначала загружаем товары
    loadProducts().then((success) => {
      // После загрузки товаров инициализируем поиск
      if (success) {
        initSearch();
      } else {
        // Даже если не удалось загрузить товары, всё равно инициализируем поиск
        initSearch();
      }
    }).catch(error => {
      // В случае ошибки всё равно инициализируем поиск
      initSearch();
    });
    

  });

  // Инициализация поиска товаров
  function initSearch() {
    // Используем модуль поиска товаров, если он доступен
    if (window.productSearch && typeof window.productSearch.initProductSearch === 'function') {
      window.productSearch.initProductSearch({
        searchInputSelector: '.search-bar__input',
        productCardSelector: '.product-card'
      });
    } else {
      // Пробуем повторную инициализацию через небольшую задержку
      setTimeout(function() {
        if (window.productSearch && typeof window.productSearch.initProductSearch === 'function') {
          window.productSearch.initProductSearch({
            searchInputSelector: '.search-bar__input',
            productCardSelector: '.product-card'
          });
        }
      }, 1000);
    }
  }

  // async function renderIslandCategories() { // Заменено на left-panel
  //   const container = document.getElementById('islandCategories');
  //   if (!container) return;
  //   
  //   // Получаем категории из localStorage (админ-панель) или с сервера
  //   let cats = [];
  //   
  //   // Сначала пробуем загрузить из localStorage
  //   try {
  //     const localCategories = localStorage.getItem('categories');
  //     if (localCategories) {
  //       cats = JSON.parse(localCategories);
  //     }
  //   } catch (e) {
  //     }
  //   
  //   // Если нет категорий в localStorage, загружаем с сервера
  //   if (!cats.length) {
  //     try {
  //       const res = await fetch('/api/categories');
  //       const data = await res.json();
  //       if (data.success) cats = data.categories;
  //     } catch (e) { 
  //       cats = [];
  //     }
  //   }
  //   
  //   // Если нет категорий — ничего не показываем
  //   if (!cats.length) {
  //     container.innerHTML = '<span style="color:#fff;opacity:0.7;">Добавьте категории в админ-панели</span>';
  //       return;
  //     }
  //   container.innerHTML = cats.map(cat => {
  //     const icon = cat.icon ? `<i class="${cat.icon}"></i>` : '';
  //     return `<button class="island__category" data-category="${cat.code}">${icon} ${cat.name}</button>`;
  //     }).join('');
  //   // Навешиваем обработчики для категорий и подкатегорий
  //   const categoryButtons = container.querySelectorAll('.island__category');
  //   categoryButtons.forEach(button => {
  //     // Обработчик клика
  //     button.addEventListener('click', function() {
  //       // Добавляем класс для анимации клика
  //       this.classList.add('clicked');
  //       setTimeout(() => { this.classList.remove('clicked'); }, 400);
  //       // Обновляем активную категорию
  //       categoryButtons.forEach(btn => btn.classList.remove('active'));
  //       button.classList.add('active');
  //       
  //       // Показываем подкатегории только по клику
  //       showSubcategoriesBar(button.dataset.category);
  //       
  //       // Загружаем товары выбранной категории (если есть функция)
  //       if (typeof loadAndRenderProducts === 'function') {
  //         loadAndRenderProducts(button.dataset.category);
  //       } else if (window.productsApi && typeof window.productsApi.loadAndRenderProducts === 'function') {
  //         window.productsApi.loadAndRenderProducts(button.dataset.category);
  //       }
  //     });
  //   });
  //   
  //   // Добавляем кнопку закрытия для ленты подкатегорий
  //   const subcategoriesBar = document.getElementById('subcategoriesBar');
  //   if (subcategoriesBar) {
  //     // Добавляем кнопку закрытия в ленту подкатегорий
  //     const closeButton = document.createElement('button');
  //     closeButton.classList.add('subcategory-close-btn');
  //     closeButton.innerHTML = '&times;';
  //     closeButton.style.position = 'absolute';
  //     closeButton.style.right = '10px';
  //     closeButton.style.top = '50%';
  //       closeButton.style.top = '50%';
  //       closeButton.style.transform = 'translateY(-50%)';
  //       closeButton.style.background = 'none';
  //       closeButton.style.border = 'none';
  //       closeButton.style.color = '#fff';
  //       closeButton.style.fontSize = '20px';
  //       closeButton.style.cursor = 'pointer';
  //       closeButton.style.padding = '5px';
  //       closeButton.style.opacity = '0.7';
  //       closeButton.style.transition = 'opacity 0.2s';
  //       
  //       closeButton.addEventListener('mouseenter', function() {
  //         this.style.opacity = '1';
  //       });
  //       
  //       closeButton.addEventListener('mouseleave', function() {
  //         this.style.opacity = '0.7';
  //       });
  //       
  //       closeButton.addEventListener('click', function() {
  //         hideSubcategoriesBar();
  //       });
  //       
  //       subcategoriesBar.appendChild(closeButton);
  //     }
  //     
  //     // При загрузке страницы НЕ показываем подкатегории, они появятся только по клику
  //   }

  // Тестовые подкатегории удалены - используются только данные из админ-панели

  // === Функция для отображения подкатегорий ===
  function displaySubcategories(subcats, bar) {
    bar.innerHTML = subcats.map((subcat) => {
      const icon = subcat.icon ? `<i class="${subcat.icon}"></i>` : '';
      return `<button class="subcategory-btn" data-subcat="${subcat.code}">${icon} ${subcat.name}</button>`;
    }).join('');
    
    // Добавляем класс visible для анимации появления
    setTimeout(() => {
      bar.classList.add('visible');
    }, 10);
  }

  // === Логика отображения подкатегорий ===
  function showSubcategoriesBar(categoryCode) {
    const bar = document.getElementById('subcategoriesBar');
    if (!bar) return;
    
    // Показываем индикатор загрузки
    bar.innerHTML = '<div style="color:#fff;font-size:14px;">Загрузка подкатегорий...</div>';
    bar.style.display = 'flex';
    
    // Сначала пробуем загрузить подкатегории из localStorage
    let subcats = [];
    try {
      const localSubcategories = localStorage.getItem('subcategories');
      if (localSubcategories) {
        const allSubcategories = JSON.parse(localSubcategories);
        subcats = allSubcategories.filter(subcat => subcat.parent === categoryCode);
      }
    } catch (e) {
    }
    
    // Если есть подкатегории в localStorage, отображаем их
    if (subcats.length > 0) {
      displaySubcategories(subcats, bar);
      return;
    }
    
    // Если нет подкатегорий в localStorage, загружаем из API
    fetch(`/api/subcategories?category=${encodeURIComponent(categoryCode)}`)
      .then(res => res.json())
      .then(data => {
        if (!data.success || !data.subcategories || data.subcategories.length === 0) {
          bar.style.display = 'none';
          bar.innerHTML = '';
          return;
        }
        
        subcats = data.subcategories;
        displaySubcategories(subcats, bar);
        
        // Выделяем первую подкатегорию по умолчанию
        const btns = bar.querySelectorAll('.subcategory-btn');
        if (btns.length) btns[0].classList.add('active');
        
        // Добавляем обработчики клика
        btns.forEach(btn => {
          btn.addEventListener('click', function() {
            btns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            // Добавляем эффект пульсации при клике
            this.classList.add('pulse');
            setTimeout(() => {
              this.classList.remove('pulse');
            }, 300);
            
            filterProductsBySubcategory(categoryCode, this.dataset.subcat);
          });
        });
        
        // При показе ленты сразу фильтруем по первой подкатегории
        if (btns.length) {
          filterProductsBySubcategory(categoryCode, btns[0].dataset.subcat);
        }
      })
      .catch(error => {
        console.error('Ошибка при загрузке подкатегорий:', error);
        bar.style.display = 'none';
      });
  }

  // === Демо-структура соответствия товаров подкатегориям ===
  // Для реального проекта здесь должен быть реальный фильтр по данным товара
  const DEMO_PRODUCTS_SUBCATS = {
    electronics: [
      [0, 1], // id товаров для Подкатегория 1
      [2],    // id товаров для Подкатегория 2
      [3, 4]  // id товаров для Подкатегория 3
    ],
    toys: [
      [5],
      [6, 7]
    ],
    clothing: [
      [8], [9], [10], [11]
    ],
    accessories: [
      [12]
    ],
    other: [
      [13], [14]
    ]
  };

  // Фильтрация товаров по подкатегории 
  function filterProductsBySubcategory(categoryCode, subcatCode) {
    // Получаем все карточки товаров
    const cards = document.querySelectorAll('.product-card');
    
    // Загружаем товары по выбранной подкатегории
    fetch(`/api/products?category=${encodeURIComponent(categoryCode)}&subcategory=${encodeURIComponent(subcatCode)}`)
      .then(response => response.json())
      .then(data => {
        if (!data.success || !data.products) {
          console.error('Ошибка при загрузке товаров по подкатегории');
          return;
        }
        
        // Получаем ID товаров из текущей подкатегории
        const productIds = data.products.map(p => p.id);
        
        // Скрываем/показываем карточки товаров в зависимости от подкатегории
        cards.forEach(card => {
          const cardId = parseInt(card.dataset.id);
          if (productIds.includes(cardId)) {
            card.style.display = '';
          } else {
            card.style.display = 'none';
          }
        });
      })
      .catch(error => {
        console.error('Ошибка при фильтрации товаров:', error);
      });
  }

  // После выбора основной категории показываем подкатегории
  function patchCategoryButtonsForSubcats() {
    const container = document.getElementById('islandCategories');
    if (!container) return;
    const categoryButtons = container.querySelectorAll('.island__category');
    categoryButtons.forEach(button => {
      button.addEventListener('click', function() {
        const code = this.dataset.category;
        showSubcategoriesBar(code);
      });
    });
    // НЕ показываем подкатегории при загрузке страницы, только по клику
  }

  document.addEventListener('DOMContentLoaded', patchCategoryButtonsForSubcats);

  // Функция скрытия подкатегорий
function hideSubcategoriesBar() {
  const bar = document.getElementById('subcategoriesBar');
  if (!bar) return;
  bar.classList.remove('visible');
  setTimeout(() => {
    if (!bar.classList.contains('visible')) {
      bar.style.display = 'none';
    }
  }, 400); // Увеличиваем задержку для соответствия новой анимации в CSS
}

// --- СЕРВЕРНАЯ СИНХРОНИЗАЦИЯ КОРЗИНЫ ---
async function fetchCartFromServer(email) {
  try {
    const res = await fetch(`/api/cart?email=${encodeURIComponent(email)}`);
    const data = await res.json();
    if (data.success) {
      return data.cart || [];
    }
  } catch (e) { console.error('Ошибка загрузки корзины с сервера', e); }
  return [];
}

async function saveCartToServer(email, cart) {
  try {
    await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, cart })
    });
  } catch (e) { console.error('Ошибка сохранения корзины на сервер', e); }
}

// --- ПЕРЕОПРЕДЕЛЯЕМ ВСЮ ЛОГИКУ КОРЗИНЫ ---
// let cartItems = [];

async function loadCartAfterLogin(userEmail) {
  cartItems = await fetchCartFromServer(userEmail);
  localStorage.setItem('cartItems', JSON.stringify(cartItems));
  renderCartItems();
}

function updateCartAndSync(userEmail) {
  localStorage.setItem('cartItems', JSON.stringify(cartItems));
  saveCartToServer(userEmail, cartItems);
  renderCartItems();
}

// После успешного входа:
// loadCartAfterLogin(userEmail);
// ... existing code ...
// Везде, где меняется cartItems (добавление/удаление/изменение), вызывайте updateCartAndSync(userEmail)
// ... existing code ...

});  // Закрывающая скобка для DOMContentLoaded

// --- Регистрация ---
async function registerUser(name, email, password) {
  const url = `/api/register`;
  
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    
    const data = await res.json();
    return data;
  } catch (error) {
    console.error('>>> [DESKTOP REGISTER] Ошибка запроса:', error);
    return { success: false, message: 'Ошибка соединения с сервером' };
  }
}
// --- Логин ---
async function loginUser(email, password) {
  const url = `/api/login`;
  
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await res.json();
    return data;
  } catch (error) {
    console.error('>>> [DESKTOP LOGIN] Ошибка запроса:', error);
    return { success: false, message: 'Ошибка соединения с сервером' };
  }
}

// Фолбэк-обёртка: гарантирует наличие функции showSettingsModal
function showSettingsModal() {
    if (window.settingsModule && typeof window.settingsModule.showSettingsModal === 'function') {                                                                 
    return window.settingsModule.showSettingsModal();
  }
  if (typeof showNotification === 'function') {
    showNotification('Модуль настроек пока не загружен', 'warning');                                                                
  } else if (window.alert) {
    alert('Модуль настроек пока не загружен');      
  }
}

// Функция для обновления футера из настроек админ-панели
function updateFooterFromSettings() {
  try {
    const settings = JSON.parse(localStorage.getItem('siteSettings') || '{}');
    
    if (Object.keys(settings).length === 0) {
      return;
    }
    
    
    // Обновляем название компании
    if (settings.footerCompany) {
      const companyName = document.querySelector('.footer__company-name');
      if (companyName) {
        companyName.textContent = settings.footerCompany;
      }
      
      // Также обновляем title страницы, если задано название сайта
      if (settings.siteTitle) {
        document.title = settings.siteTitle;
      }
    }
    
    // Обновляем телефон
    if (settings.footerPhone) {
      const phoneLink = document.querySelector('.footer__phone a');
      if (phoneLink) {
        phoneLink.textContent = settings.footerPhone;
        phoneLink.href = 'tel:' + settings.footerPhone.replace(/[^+\d]/g, '');
      }
    }
    
    // Обновляем email
    if (settings.footerEmail) {
      const emailLink = document.querySelector('.footer__email a');
      if (emailLink) {
        emailLink.textContent = settings.footerEmail;
        emailLink.href = 'mailto:' + settings.footerEmail;
      }
    }
    
    // Обновляем адрес
    if (settings.footerAddress) {
      const addressEl = document.querySelector('.footer__address');
      if (addressEl) {
        // Сохраняем ссылку, если она есть
        const existingLink = addressEl.querySelector('a');
        if (existingLink) {
          existingLink.textContent = settings.footerAddress;
        } else {
          addressEl.innerHTML = `Адрес: <a href="https://maps.google.com" target="_blank">${settings.footerAddress}</a>`;
        }
      }
    }
    
    // Обновляем режим работы
    if (settings.footerWorkingHours) {
      const hoursEl = document.querySelector('.footer__hours');
      if (hoursEl) {
        hoursEl.innerHTML = `Режим работы: ${settings.footerWorkingHours}`;
      }
    }
    
  } catch (error) {
    console.error('Ошибка при обновлении футера:', error);
  }
}

// Функция для обновления социальных сетей из настроек
function updateSocialNetworks() {
  try {
    
    const socialNetworks = JSON.parse(localStorage.getItem('socialNetworks') || '{}');
    
    if (Object.keys(socialNetworks).length === 0) {
      return;
    }
    
    
    // Обновляем каждую социальную сеть
    const socialMap = [
      ['social_instagram', '.footer__social-instagram'],
      ['social_facebook', '.footer__social-facebook'],
      ['social_twitter', '.footer__social-twitter'],
      ['social_youtube', '.footer__social-youtube'],
      ['social_telegram', '.footer__social-telegram'],
      ['social_whatsapp', '.footer__social-whatsapp']
    ];
    
    socialMap.forEach(([key, selector]) => {
      const url = socialNetworks[key];
      const elements = document.querySelectorAll(selector);
      
      elements.forEach(element => {
        if (url && url.trim() !== '') {
          // Показываем и настраиваем ссылку
          element.style.display = 'inline-flex';
          element.href = url;
          element.target = '_blank';
          element.rel = 'noopener noreferrer';
        } else {
          // Скрываем элемент
          element.style.display = 'none';
        }
      });
    });
    
    // Проверяем, есть ли активные социальные сети
    const hasActiveNetworks = Object.values(socialNetworks).some(url => url && url.trim() !== '');
    
    // Показываем/скрываем весь блок социальных сетей
    const socialSection = document.querySelector('.footer__section:has(.footer__social-icons)');
    const followText = document.querySelector('.footer__follow-text');
    
    if (socialSection) {
      if (hasActiveNetworks) {
        socialSection.style.display = 'block';
        if (followText) followText.style.display = 'block';
      } else {
        socialSection.style.display = 'none';
        if (followText) followText.style.display = 'none';
      }
    }
    
  } catch (error) {
    console.error('❌ Ошибка при обновлении социальных сетей:', error);
  }
}

// Функция для инициализации кнопки публикации
function initPublishButton() {
  const publishButton = document.getElementById('publishButton');
  if (publishButton) {
    publishButton.addEventListener('click', handlePublishClick);
  }
}

// Функция для инициализации кнопки синхронизации (если есть)
function initSyncButton() {
  const syncButton = document.getElementById('syncButton');
  if (syncButton) {
    syncButton.addEventListener('click', manualSyncFromJsonBin);
  }
}

// Функция для инициализации кнопки импорта
function initImportButton() {
  const importButton = document.getElementById('importButton');
  const importFileInput = document.getElementById('importFileInput');
  
  if (importButton && importFileInput) {
    // При клике на кнопку открываем диалог выбора файла
    importButton.addEventListener('click', () => {
      importFileInput.click();
    });
    
    // Обрабатываем выбор файла
    importFileInput.addEventListener('change', handleImportFile);
  }
}

// Обработчик клика по кнопке публикации
async function handlePublishClick() {
  const button = document.getElementById('publishButton');
  const buttonIcon = button.querySelector('i');
  const buttonText = button.querySelector('span');
  
  // Добавляем анимацию загрузки
  button.classList.add('loading');
  buttonIcon.className = 'fas fa-spinner';
  buttonText.textContent = 'Публикация...';
  
  try {
    // Собираем все данные из localStorage
    const exportData = await collectAllData();
    
    // Создаем JSON файл и скачиваем его
    await downloadJSON(exportData);
    
    // Показываем красивое уведомление об успехе с деталями
    showPublishSuccessNotification(exportData.statistics);
    
    // Публикация в облако (JSONBin.io)
    await uploadToJsonBin(exportData);
    
  } catch (error) {
    console.error('Ошибка при публикации:', error);
    showPublishErrorNotification(error.message);
  } finally {
    // Возвращаем кнопку в исходное состояние
    setTimeout(() => {
      button.classList.remove('loading');
      buttonIcon.className = 'fas fa-upload';
      buttonText.textContent = 'Опубликовать';
    }, 1000);
  }
}

// Функция сбора всех данных из localStorage
async function collectAllData() {
  const timestamp = new Date().toISOString();
  const siteName = document.title || 'Chern2';
  
  // Получаем все данные из localStorage
  const products = JSON.parse(localStorage.getItem('products') || '[]');
  const categories = JSON.parse(localStorage.getItem('categories') || '[]');
  const subcategories = JSON.parse(localStorage.getItem('subcategories') || '[]');
  const siteSettings = JSON.parse(localStorage.getItem('siteSettings') || '{}');
  const socialNetworks = JSON.parse(localStorage.getItem('socialNetworks') || '{}');
  const documentsSettings = JSON.parse(localStorage.getItem('documentsSettings') || '{}');
  const privacyPolicySections = JSON.parse(localStorage.getItem('privacyPolicySections') || '[]');
  const deliveryPaymentSections = JSON.parse(localStorage.getItem('deliveryPaymentSections') || '[]');
  const aboutCompanySections = JSON.parse(localStorage.getItem('aboutCompanySections') || '[]');
  const infoPanelData = JSON.parse(localStorage.getItem('infoPanelData') || '{}');
  const advantagesSections = JSON.parse(localStorage.getItem('advantagesSections') || '[]');
  const aboutPageSettings = JSON.parse(localStorage.getItem('aboutPageSettings') || '{}');
  const telegramSettings = JSON.parse(localStorage.getItem('telegramSettings') || '{}');
  
  // Собираем все данные
  const data = {
    exportInfo: {
      siteName: siteName,
      exportDate: timestamp,
      version: '1.0.0',
      description: 'Экспорт всех данных администрирования сайта'
    },
    products: products,
    categories: categories,
    subcategories: subcategories,
    siteSettings: siteSettings,
    socialNetworks: socialNetworks,
    documentsSettings: documentsSettings,
    privacyPolicySections: privacyPolicySections,
    deliveryPaymentSections: deliveryPaymentSections,
    aboutCompanySections: aboutCompanySections,
    infoPanelData: infoPanelData,
    advantagesSections: advantagesSections,
    aboutPageSettings: aboutPageSettings,
    telegramSettings: telegramSettings,
    statistics: {
      totalProducts: products.length,
      totalCategories: categories.length,
      totalSubcategories: subcategories.length,
      activeSocialNetworks: Object.values(socialNetworks).filter(url => url && url.trim() !== '').length,
      documentsSettingsFields: Object.keys(documentsSettings).length,
      privacyPolicySections: privacyPolicySections.length,
      deliveryPaymentSections: deliveryPaymentSections.length,
      aboutCompanySections: aboutCompanySections.length,
      lastUpdate: timestamp
    }
  };
  
  return data;
}

// Функция скачивания JSON файла
async function downloadJSON(data) {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  
  // Создаем имя файла с текущей датой
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
  const filename = `site-export-${dateStr}_${timeStr}.json`;
  
  // Создаем ссылку для скачивания
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  
  // Добавляем в DOM, кликаем и удаляем
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Освобождаем память
  URL.revokeObjectURL(url);
  
}

// Функция показа красивого уведомления об успехе
function showPublishSuccessNotification(statistics = {}) {
  // Создаем специальное уведомление с анимацией
  const notification = document.createElement('div');
  notification.className = 'publish-success-notification';
  
  // Формируем детали экспорта
  const details = [];
  details.push(`✅ Товары: ${statistics.totalProducts || 0}`);
  details.push(`✅ Категории: ${statistics.totalCategories || 0}`);
  details.push(`✅ Подкатегории: ${statistics.totalSubcategories || 0}`);
  details.push(`✅ Соцсети: ${statistics.activeSocialNetworks || 0}`);
  if (statistics.documentsSettingsFields) {
    details.push(`✅ Настройки документов: ${statistics.documentsSettingsFields} полей`);
  }
  if (statistics.privacyPolicySections) {
    details.push(`✅ Разделы политики конфиденциальности: ${statistics.privacyPolicySections}`);
  }
  if (statistics.deliveryPaymentSections) {
    details.push(`✅ Разделы доставки и оплаты: ${statistics.deliveryPaymentSections}`);
  }
  if (statistics.aboutCompanySections) {
    details.push(`✅ Разделы о компании: ${statistics.aboutCompanySections}`);
  }
  
  notification.innerHTML = `
    <div class="publish-notification-content">
      <div class="publish-notification-icon">
        <i class="fas fa-rocket"></i>
      </div>
      <div class="publish-notification-text">
        <h3>🎉 Настройки успешно опубликованы!</h3>
        <p>Ваши изменения сохранены и готовы к развертыванию.</p>
        <p><strong>Все обновления будут доступны на домене в течение 24 часов.</strong></p>
        <div class="publish-notification-details">
          <p style="font-weight: 600; margin-bottom: 10px; text-align: center; border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 8px;">Экспортированные данные:</p>
          ${details.map(detail => `<p>${detail}</p>`).join('')}
          <p style="margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.2);">✅ JSON файл сохранен на устройство</p>
          <p>⏳ Ожидается синхронизация с сервером</p>
        </div>
        <p class="publish-notification-footer">
          <em>Благодарим за использование</em>
        </p>
      </div>
      <button class="publish-notification-close">&times;</button>
    </div>
  `;
  
  // Добавляем стили
  const style = document.createElement('style');
  style.textContent = `
    .publish-success-notification {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: linear-gradient(135deg, #10b981, #059669);
      color: white;
      padding: 0;
      border-radius: 16px;
      box-shadow: 0 20px 40px rgba(16, 185, 129, 0.3);
      z-index: 10000;
      max-width: 500px;
      width: 90%;
      animation: publishNotificationAppear 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      overflow: hidden;
    }
    
    .publish-notification-content {
      padding: 30px;
      position: relative;
    }
    
    .publish-notification-icon {
      text-align: center;
      margin-bottom: 20px;
    }
    
    .publish-notification-icon i {
      font-size: 48px;
      color: #fff;
      animation: rocketLaunch 2s ease-in-out infinite;
    }
    
    .publish-notification-text h3 {
      margin: 0 0 15px 0;
      font-size: 24px;
      text-align: center;
      font-weight: 700;
    }
    
    .publish-notification-text p {
      margin: 10px 0;
      line-height: 1.6;
      text-align: center;
    }
    
    .publish-notification-details {
      background: rgba(255, 255, 255, 0.1);
      padding: 15px;
      border-radius: 8px;
      margin: 15px 0;
    }
    
    .publish-notification-details p {
      margin: 5px 0;
      text-align: left;
      font-size: 14px;
    }
    
    .publish-notification-footer {
      font-style: italic;
      font-size: 14px;
      opacity: 0.9;
      margin-top: 20px;
      border-top: 1px solid rgba(255, 255, 255, 0.2);
      padding-top: 15px;
    }
    
    .publish-notification-close {
      position: absolute;
      top: 15px;
      right: 15px;
      background: none;
      border: none;
      color: white;
      font-size: 24px;
      cursor: pointer;
      opacity: 0.7;
      transition: opacity 0.2s;
    }
    
    .publish-notification-close:hover {
      opacity: 1;
    }
    
    @keyframes publishNotificationAppear {
      0% {
        opacity: 0;
        transform: translate(-50%, -50%) scale(0.7) rotateY(90deg);
      }
      100% {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1) rotateY(0deg);
      }
    }
    
    @keyframes rocketLaunch {
      0%, 100% { transform: translateY(0) rotate(0deg); }
      25% { transform: translateY(-10px) rotate(-5deg); }
      75% { transform: translateY(-5px) rotate(5deg); }
    }
  `;
  
  document.head.appendChild(style);
  document.body.appendChild(notification);
  
  // Обработчик закрытия
  const closeBtn = notification.querySelector('.publish-notification-close');
  closeBtn.addEventListener('click', () => {
    notification.style.animation = 'publishNotificationDisappear 0.4s ease-in-out';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
      if (style.parentNode) {
        style.parentNode.removeChild(style);
      }
    }, 400);
  });
  
  // Добавляем анимацию исчезновения
  const disappearStyle = document.createElement('style');
  disappearStyle.textContent = `
    @keyframes publishNotificationDisappear {
      0% {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
      100% {
        opacity: 0;
        transform: translate(-50%, -50%) scale(0.8) translateY(20px);
      }
    }
  `;
  document.head.appendChild(disappearStyle);
  
  // Автоматическое закрытие через 10 секунд
  setTimeout(() => {
    if (notification.parentNode) {
      closeBtn.click();
    }
  }, 10000);
}

// Функция показа уведомления об ошибке
function showPublishErrorNotification(errorMessage) {
  if (typeof showNotification === 'function') {
    showNotification(`Ошибка публикации: ${errorMessage}`, 'error');
  } else {
    alert(`Ошибка публикации: ${errorMessage}`);
  }
}

// Обработчик выбора файла для импорта
async function handleImportFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  const importButton = document.getElementById('importButton');
  const buttonIcon = importButton.querySelector('i');
  const buttonText = importButton.querySelector('span');
  
  // Добавляем анимацию загрузки
  importButton.classList.add('loading');
  buttonIcon.className = 'fas fa-spinner';
  buttonText.textContent = 'Импорт...';
  
  try {
    // Читаем файл
    const fileContent = await readFileAsText(file);
    
    // Парсим JSON
    const importData = JSON.parse(fileContent);
    
    // Восстанавливаем данные
    const statistics = await restoreDataFromImport(importData);
    
    // Показываем уведомление об успехе
    showImportSuccessNotification(statistics);
    
    // Очищаем input для возможности повторного выбора того же файла
    event.target.value = '';
    
    // Пытаемся обновить данные на странице без перезагрузки
    try {
      // Если есть функция загрузки товаров, вызываем её
      if (typeof loadProducts === 'function') {
        loadProducts();
      }
      
      // Если есть функция обновления каталога, вызываем её
      if (typeof window.initCatalogSystem === 'function') {
        window.initCatalogSystem();
      }
      
    } catch (error) {
      console.warn('⚠️ Не удалось обновить данные автоматически:', error);
    }
    
  } catch (error) {
    console.error('Ошибка при импорте:', error);
    showImportErrorNotification(error.message);
    event.target.value = '';
  } finally {
    // Возвращаем кнопку в исходное состояние
    setTimeout(() => {
      importButton.classList.remove('loading');
      buttonIcon.className = 'fas fa-download';
      buttonText.textContent = 'Внести';
    }, 1000);
  }
}

// Функция чтения файла как текста
function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (e) => reject(new Error('Ошибка чтения файла'));
    reader.readAsText(file);
  });
}

// Функция восстановления данных из импорта
async function restoreDataFromImport(importData) {
  const statistics = {
    imported: {},
    skipped: {}
  };
  
  try {
    // Восстанавливаем товары
    if (importData.products && Array.isArray(importData.products)) {
      localStorage.setItem('products', JSON.stringify(importData.products));
      statistics.imported.products = importData.products.length;
    } else {
      statistics.skipped.products = 'Не найдено в файле';
    }
    
    // Восстанавливаем категории
    if (importData.categories && Array.isArray(importData.categories)) {
      localStorage.setItem('categories', JSON.stringify(importData.categories));
      statistics.imported.categories = importData.categories.length;
    } else {
      statistics.skipped.categories = 'Не найдено в файле';
    }
    
    // Восстанавливаем подкатегории
    if (importData.subcategories && Array.isArray(importData.subcategories)) {
      localStorage.setItem('subcategories', JSON.stringify(importData.subcategories));
      statistics.imported.subcategories = importData.subcategories.length;
    } else {
      statistics.skipped.subcategories = 'Не найдено в файле';
    }
    
    // Восстанавливаем настройки сайта
    if (importData.siteSettings && typeof importData.siteSettings === 'object') {
      localStorage.setItem('siteSettings', JSON.stringify(importData.siteSettings));
      statistics.imported.siteSettings = Object.keys(importData.siteSettings).length;
    } else {
      statistics.skipped.siteSettings = 'Не найдено в файле';
    }
    
    // Восстанавливаем социальные сети
    if (importData.socialNetworks && typeof importData.socialNetworks === 'object') {
      localStorage.setItem('socialNetworks', JSON.stringify(importData.socialNetworks));
      statistics.imported.socialNetworks = Object.keys(importData.socialNetworks).length;
    } else {
      statistics.skipped.socialNetworks = 'Не найдено в файле';
    }
    
    // Восстанавливаем настройки документов
    if (importData.documentsSettings && typeof importData.documentsSettings === 'object') {
      localStorage.setItem('documentsSettings', JSON.stringify(importData.documentsSettings));
      statistics.imported.documentsSettings = Object.keys(importData.documentsSettings).length;
    } else {
      statistics.skipped.documentsSettings = 'Не найдено в файле';
    }
    
    // Восстанавливаем разделы политики конфиденциальности
    if (importData.privacyPolicySections && Array.isArray(importData.privacyPolicySections)) {
      localStorage.setItem('privacyPolicySections', JSON.stringify(importData.privacyPolicySections));
      statistics.imported.privacyPolicySections = importData.privacyPolicySections.length;
    } else {
      statistics.skipped.privacyPolicySections = 'Не найдено в файле';
    }
    
    // Восстанавливаем разделы доставки и оплаты
    if (importData.deliveryPaymentSections && Array.isArray(importData.deliveryPaymentSections)) {
      localStorage.setItem('deliveryPaymentSections', JSON.stringify(importData.deliveryPaymentSections));
      statistics.imported.deliveryPaymentSections = importData.deliveryPaymentSections.length;
    } else {
      statistics.skipped.deliveryPaymentSections = 'Не найдено в файле';
    }
    
    // Восстанавливаем разделы о компании
    if (importData.aboutCompanySections && Array.isArray(importData.aboutCompanySections)) {
      localStorage.setItem('aboutCompanySections', JSON.stringify(importData.aboutCompanySections));
      statistics.imported.aboutCompanySections = importData.aboutCompanySections.length;
    } else {
      statistics.skipped.aboutCompanySections = 'Не найдено в файле';
    }

    // Восстанавливаем данные информационной панели (контакты, доставка, график работы)
    if (importData.infoPanelData && typeof importData.infoPanelData === 'object') {
      localStorage.setItem('infoPanelData', JSON.stringify(importData.infoPanelData));
      statistics.imported.infoPanelData = 'OK';
    } else {
      statistics.skipped.infoPanelData = 'Не найдено в файле';
    }

    // Восстанавливаем секции преимуществ
    if (importData.advantagesSections && Array.isArray(importData.advantagesSections)) {
      localStorage.setItem('advantagesSections', JSON.stringify(importData.advantagesSections));
      statistics.imported.advantagesSections = importData.advantagesSections.length;
    } else {
      statistics.skipped.advantagesSections = 'Не найдено в файле';
    }

    // Восстанавливаем настройки страницы "О нас"
    if (importData.aboutPageSettings && typeof importData.aboutPageSettings === 'object') {
      localStorage.setItem('aboutPageSettings', JSON.stringify(importData.aboutPageSettings));
      statistics.imported.aboutPageSettings = 'OK';
    } else {
      statistics.skipped.aboutPageSettings = 'Не найдено в файле';
    }

    // Восстанавливаем настройки Telegram
    if (importData.telegramSettings && typeof importData.telegramSettings === 'object') {
      localStorage.setItem('telegramSettings', JSON.stringify(importData.telegramSettings));
      statistics.imported.telegramSettings = 'OK';
    } else {
      statistics.skipped.telegramSettings = 'Не найдено в файле';
    }
    
    return statistics;
    
  } catch (error) {
    console.error('❌ Ошибка при восстановлении данных:', error);
    throw new Error(`Ошибка восстановления данных: ${error.message}`);
  }
}

// Функция показа уведомления об успешном импорте
function showImportSuccessNotification(statistics) {
  const notification = document.createElement('div');
  notification.className = 'import-success-notification';
  
  // Формируем детали импорта
  const details = [];
  if (statistics.imported.products !== undefined) {
    details.push(`✅ Товары: ${statistics.imported.products}`);
  }
  if (statistics.imported.categories !== undefined) {
    details.push(`✅ Категории: ${statistics.imported.categories}`);
  }
  if (statistics.imported.subcategories !== undefined) {
    details.push(`✅ Подкатегории: ${statistics.imported.subcategories}`);
  }
  if (statistics.imported.socialNetworks !== undefined) {
    details.push(`✅ Соцсети: ${statistics.imported.socialNetworks}`);
  }
  if (statistics.imported.siteSettings !== undefined) {
    details.push(`✅ Настройки сайта: ${statistics.imported.siteSettings} полей`);
  }
  if (statistics.imported.documentsSettings !== undefined) {
    details.push(`✅ Настройки документов: ${statistics.imported.documentsSettings} полей`);
  }
  if (statistics.imported.privacyPolicySections !== undefined) {
    details.push(`✅ Разделы политики конфиденциальности: ${statistics.imported.privacyPolicySections}`);
  }
  if (statistics.imported.deliveryPaymentSections !== undefined) {
    details.push(`✅ Разделы доставки и оплаты: ${statistics.imported.deliveryPaymentSections}`);
  }
  if (statistics.imported.aboutCompanySections !== undefined) {
    details.push(`✅ Разделы о компании: ${statistics.imported.aboutCompanySections}`);
  }
  
  notification.innerHTML = `
    <div class="import-notification-content">
      <div class="import-notification-icon">
        <i class="fas fa-check-circle"></i>
      </div>
      <div class="import-notification-text">
        <h3>🎉 Данные успешно импортированы!</h3>
        <p>Все изменения восстановлены из файла.</p>
        <div class="import-notification-details">
          <p style="font-weight: 600; margin-bottom: 10px; text-align: center; border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 8px;">Импортированные данные:</p>
          ${details.map(detail => `<p>${detail}</p>`).join('')}
          <p style="margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.2);">💡 Рекомендуется обновить страницу для применения изменений</p>
        </div>
        <p class="import-notification-footer">
          <em>Данные сохранены в localStorage</em>
        </p>
      </div>
      <button class="import-notification-close">&times;</button>
    </div>
  `;
  
  // Добавляем стили (похожие на стили публикации, но с синим цветом)
  const style = document.createElement('style');
  style.textContent = `
    .import-success-notification {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: linear-gradient(135deg, #3b82f6, #2563eb);
      color: white;
      padding: 0;
      border-radius: 16px;
      box-shadow: 0 20px 40px rgba(59, 130, 246, 0.3);
      z-index: 10000;
      max-width: 500px;
      width: 90%;
      animation: importNotificationAppear 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      overflow: hidden;
    }
    
    .import-notification-content {
      padding: 30px;
      position: relative;
    }
    
    .import-notification-icon {
      text-align: center;
      margin-bottom: 20px;
    }
    
    .import-notification-icon i {
      font-size: 48px;
      color: #fff;
      animation: checkPulse 2s ease-in-out infinite;
    }
    
    .import-notification-text h3 {
      margin: 0 0 15px 0;
      font-size: 24px;
      text-align: center;
      font-weight: 700;
    }
    
    .import-notification-text p {
      margin: 10px 0;
      line-height: 1.6;
      text-align: center;
    }
    
    .import-notification-details {
      background: rgba(255, 255, 255, 0.1);
      padding: 15px;
      border-radius: 8px;
      margin: 15px 0;
    }
    
    .import-notification-details p {
      margin: 5px 0;
      text-align: left;
      font-size: 14px;
    }
    
    .import-notification-footer {
      font-style: italic;
      font-size: 14px;
      opacity: 0.9;
      margin-top: 20px;
      border-top: 1px solid rgba(255, 255, 255, 0.2);
      padding-top: 15px;
    }
    
    .import-notification-close {
      position: absolute;
      top: 15px;
      right: 15px;
      background: none;
      border: none;
      color: white;
      font-size: 24px;
      cursor: pointer;
      opacity: 0.7;
      transition: opacity 0.2s;
    }
    
    .import-notification-close:hover {
      opacity: 1;
    }
    
    @keyframes importNotificationAppear {
      0% {
        opacity: 0;
        transform: translate(-50%, -50%) scale(0.7) rotateY(90deg);
      }
      100% {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1) rotateY(0deg);
      }
    }
    
    @keyframes checkPulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.1); }
    }
    
    @keyframes importNotificationDisappear {
      0% {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
      100% {
        opacity: 0;
        transform: translate(-50%, -50%) scale(0.8) translateY(20px);
      }
    }
  `;
  
  document.head.appendChild(style);
  document.body.appendChild(notification);
  
  // Обработчик закрытия
  const closeBtn = notification.querySelector('.import-notification-close');
  closeBtn.addEventListener('click', () => {
    notification.style.animation = 'importNotificationDisappear 0.4s ease-in-out';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
      if (style.parentNode) {
        style.parentNode.removeChild(style);
      }
    }, 400);
  });
  
  // Автоматическое закрытие через 10 секунд
  setTimeout(() => {
    if (notification.parentNode) {
      closeBtn.click();
    }
  }, 10000);
}

// Функция показа уведомления об ошибке импорта
function showImportErrorNotification(errorMessage) {
  if (typeof showNotification === 'function') {
    showNotification(`Ошибка импорта: ${errorMessage}`, 'error');
  } else {
    alert(`Ошибка импорта: ${errorMessage}`);
  }
}

// ===== ПУБЛИКАЦИЯ НА СЕРВЕР (save-data.php) =====

async function uploadToJsonBin(data) {
  try {

    const response = await fetch('/save-data.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ошибка сохранения (${response.status}): ${errorText}`);
    }


    setTimeout(() => {
      if (typeof showNotification === 'function') {
        showNotification('Данные успешно опубликованы!', 'success');
      }
    }, 1500);
  } catch (error) {
    console.error('Ошибка публикации:', error);
    setTimeout(() => {
      if (typeof showNotification === 'function') {
        showNotification('Ошибка публикации: ' + error.message, 'error');
      }
    }, 1500);
  }
}

// ===== СИНХРОНИЗАЦИЯ ИЗ site-data.json (для админки) =====
async function syncFromJsonBin() {

  const response = await fetch('/site-data.json?v=' + Date.now());
  if (!response.ok) throw new Error(`Ошибка загрузки данных: ${response.status}`);

  const importData = await response.json();

  const statistics = await restoreDataFromImport(importData);

  try {
    if (typeof loadProducts === 'function') loadProducts();
    if (typeof window.initCatalogSystem === 'function') window.initCatalogSystem();
  } catch {}

  if (typeof showNotification === 'function') {
    showNotification('Данные успешно синхронизированы!', 'success');
  }
  showImportSuccessNotification(statistics);
  return { success: true, statistics };
}

async function manualSyncFromJsonBin() {
  const button = document.getElementById('syncButton') || document.getElementById('importButton');

  if (button) {
    const buttonIcon = button.querySelector('i');
    const buttonText = button.querySelector('span');

    button.classList.add('loading');
    if (buttonIcon) buttonIcon.className = 'fas fa-spinner';
    if (buttonText) buttonText.textContent = 'Синхронизация...';

    try {
      await syncFromJsonBin();
    } catch (error) {
      console.error('Ошибка синхронизации:', error);
    } finally {
      setTimeout(() => {
        button.classList.remove('loading');
        if (buttonIcon) buttonIcon.className = 'fas fa-sync-alt';
        if (buttonText) buttonText.textContent = 'Синхронизировать';
      }, 1000);
    }
  } else {
    await syncFromJsonBin();
  }
}

// ===== СИСТЕМА КАТАЛОГА =====

// Инициализация системы каталога
function initCatalogSystem() {
  // Ждем, пока catalog.js загрузится
  if (typeof CatalogManager === 'undefined') {
    setTimeout(initCatalogSystem, 100);
    return;
  }
  
  
  // Инициализируем менеджер каталога
  if (!window.catalogManager) {
    window.catalogManager = new CatalogManager();
  }
  
  // Слушаем события фильтрации товаров
  document.addEventListener('filterProducts', (event) => {
    const { category, subcategory } = event.detail;
    
    // Фильтруем товары на странице
    filterProductsOnPage(category, subcategory);
  });
  
  // Восстанавливаем фильтр после перезагрузки страницы
  restoreCategoryFilter();
  
}

// Восстановление фильтра категории после перезагрузки страницы
function restoreCategoryFilter() {
  try {
    const savedFilter = localStorage.getItem('pendingCategoryFilter');
    if (!savedFilter) {
      return;
    }
    
    const filter = JSON.parse(savedFilter);
    
    // Проверяем, что фильтр не слишком старый (не более 5 секунд)
    if (Date.now() - filter.timestamp > 5000) {
      localStorage.removeItem('pendingCategoryFilter');
      return;
    }
    
    
    // Применяем фильтр
    if (filter.category) {
      // Небольшая задержка для полной загрузки страницы
      setTimeout(() => {
        filterProductsOnPage(filter.category, filter.subcategory);
        // Очищаем сохраненный фильтр после применения
        localStorage.removeItem('pendingCategoryFilter');
      }, 500);
    }
  } catch (error) {
    console.error('❌ Ошибка при восстановлении фильтра:', error);
    localStorage.removeItem('pendingCategoryFilter');
  }
}

// Фильтрация товаров на странице
async function filterProductsOnPage(category, subcategory) {
  // Если категория не передана, восстанавливаем из localStorage
  if (!category && subcategory) {
    category = localStorage.getItem('selectedCategory') || null;
  }
  
  
  // Скрываем контейнеры с популярными/со скидкой товарами
  const productsSlider = document.getElementById('productsSlider');
  const productsTabs = document.querySelector('.products-tabs');
  const productsFiltered = document.getElementById('productsFiltered');
  const filteredProductsGrid = document.getElementById('filteredProductsGrid');
  const filteredTitle = document.getElementById('filteredTitle');
  
  if (productsSlider) {
    productsSlider.style.display = 'none';
  }
  
  if (productsTabs) {
    productsTabs.style.display = 'none';
  }
  
  // Показываем контейнер для отфильтрованных товаров
  if (productsFiltered) {
    productsFiltered.style.display = 'block';
  }
  
  // Показываем индикатор загрузки
  if (filteredProductsGrid) {
    filteredProductsGrid.innerHTML = '<div class="loading-indicator">Загрузка товаров...</div>';
  } else {
    console.error('❌ Контейнер для отфильтрованных товаров не найден!');
  }
  
  try {
    // Загружаем товары только из localStorage
    const localProducts = JSON.parse(localStorage.getItem('products') || '[]');
    
    // Фильтруем товары по категории и подкатегории
    let filteredProducts = localProducts;
    
    if (category) {
      filteredProducts = filteredProducts.filter(product => 
        product.category === category || product.category_code === category
      );
    }
    
    if (subcategory) {
      filteredProducts = filteredProducts.filter(product => 
        product.subcategory === subcategory || product.subcategory_code === subcategory
      );
    }
    
    
    // Обновляем заголовок
    const categoryName = getCategoryName(category);
    const subcategoryName = getSubcategoryName(category, subcategory);
    
    if (filteredTitle) {
      if (subcategoryName && categoryName) {
        filteredTitle.textContent = `${categoryName} / ${subcategoryName}`;
      } else if (subcategoryName) {
        filteredTitle.textContent = subcategoryName;
      } else if (categoryName) {
        filteredTitle.textContent = categoryName;
      } else {
        filteredTitle.textContent = 'Категория';
      }
    }
    
    // Рендерим товары
    if (filteredProductsGrid) {
      if (filteredProducts.length === 0) {
        filteredProductsGrid.innerHTML = '<div class="no-products">Товары не найдены</div>';
      } else {
        renderFilteredProducts(filteredProducts, filteredProductsGrid);
      }
    } else {
      console.error('❌ Контейнер для отфильтрованных товаров не найден при рендеринге!');
    }
    
    // Показываем сообщение о количестве найденных товаров
    let message = `Найдено товаров: ${filteredProducts.length}`;
    if (subcategoryName) {
      message += ` в подкатегории "${subcategoryName}"`;
    } else if (categoryName) {
      message += ` в категории "${categoryName}"`;
    }
    
    if (typeof showNotification === 'function') {
      showNotification(message, 'info');
    }
    
    
  } catch (error) {
    console.error('❌ Ошибка при фильтрации товаров:', error);
    if (filteredProductsGrid) {
      filteredProductsGrid.innerHTML = '<div class="no-products">Ошибка загрузки товаров</div>';
    }
  }
}

// Сброс фильтра и возврат к популярным/со скидкой товарам
function clearProductFilter() {
  
  // Скрываем контейнер с отфильтрованными товарами
  const productsFiltered = document.getElementById('productsFiltered');
  if (productsFiltered) {
    productsFiltered.style.display = 'none';
  }
  
  // Показываем контейнеры с популярными/со скидкой товарами
  const productsSlider = document.getElementById('productsSlider');
  const productsTabs = document.querySelector('.products-tabs');
  
  if (productsSlider) {
    productsSlider.style.display = 'block';
  }
  
  if (productsTabs) {
    productsTabs.style.display = 'flex';
  }
  
  // Очищаем контейнер отфильтрованных товаров
  const filteredProductsGrid = document.getElementById('filteredProductsGrid');
  if (filteredProductsGrid) {
    filteredProductsGrid.innerHTML = '';
  }
  
  if (typeof showNotification === 'function') {
    showNotification('Показаны все товары', 'info');
  }
  
}

// Делаем функцию глобальной для использования в onclick
window.clearProductFilter = clearProductFilter;

// Рендеринг отфильтрованных товаров
// ПОЛНАЯ ПЕРЕДЕЛКА: используем ТОЧНО ТОТ ЖЕ подход, что и в products-api.js (который работает)
function renderFilteredProducts(products, container) {
  if (!container) {
    console.error('❌ Контейнер не найден');
    return;
  }
  
  // Очищаем контейнер перед добавлением новых товаров
  container.innerHTML = '';
  
  // Если товаров нет, показываем сообщение
  if (!products || products.length === 0) {
    container.innerHTML = '<div class="no-products">Товары не найдены</div>';
    return;
  }
  
  
  // Добавляем товары на страницу (ТОЧНАЯ КОПИЯ логики из products-api.js)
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
          ${badgesHtml}
          ${imageHtml}
        </div>
        <div class="product-card__info">
          <h3 class="product-card__title">${title}</h3>
          ${priceHtml}
          ${skuHtml}
        </div>
        <div class="product-card__actions">
          <button class="btn btn-primary" data-action="add-to-cart">Добавить в корзину</button>
        </div>
      </div>
    `;

    // Обработчики кнопок (ТОЧНАЯ КОПИЯ из products-api.js)
    const addBtn = productCard.querySelector('[data-action="add-to-cart"]');
    if (addBtn) {
      addBtn.addEventListener('click', async (e) => {
        e.stopPropagation(); // Предотвращаем открытие карточки при клике на кнопку
        
        
        // Используем функции из products-api.js
        let fn = null;
        
        // Пытаемся получить функцию через productsApi
        if (window.productsApi && typeof window.productsApi.getAddToCart === 'function') {
          fn = window.productsApi.getAddToCart();
        } else if (typeof window.getAddToCart === 'function') {
          fn = window.getAddToCart();
        } else {
          fn = typeof window.addToCart === 'function' ? window.addToCart : null;
        }
        
        // Если функция не найдена сразу, ждем её инициализации
        if (!fn) {
          
          if (window.productsApi && typeof window.productsApi.waitForAddToCart === 'function') {
            fn = await window.productsApi.waitForAddToCart(3000);
          } else if (typeof window.waitForAddToCart === 'function') {
            fn = await window.waitForAddToCart(3000);
          } else {
            // Простое ожидание
            for (let i = 0; i < 30; i++) {
              await new Promise(resolve => setTimeout(resolve, 100));
              if (typeof window.addToCart === 'function') {
                fn = window.addToCart;
                break;
              }
            }
          }
        }
        
        // Проверяем еще раз перед вызовом
        if (!fn || typeof fn !== 'function') {
          fn = typeof window.addToCart === 'function' ? window.addToCart : null;
        }
        
        if (typeof fn === 'function') {
          try {
            // Поддержка обеих сигнатур: desktop (4 аргумента) и mobile (объект)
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
            console.error('❌ Ошибка при добавлении товара в корзину:', error);
            if (typeof window.showNotification === 'function') {
              window.showNotification('Не удалось добавить товар в корзину', 'error');
            }
          }
        } else {
          console.error('❌ addToCart не инициализирован');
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

// Получение названия категории по коду
function getCategoryName(categoryCode) {
  if (!categoryCode) return null;
  
  const categories = JSON.parse(localStorage.getItem('categories') || '[]');
  const category = categories.find(cat => cat.code === categoryCode);
  return category ? category.name : categoryCode;
}

// Получение названия подкатегории по коду
function getSubcategoryName(categoryCode, subcategoryCode) {
  if (!subcategoryCode || !categoryCode) return null;
  
  const subcategories = JSON.parse(localStorage.getItem('subcategories') || '[]');
  const subcategory = subcategories.find(sub => 
    sub.code === subcategoryCode && sub.category_code === categoryCode
  );
  return subcategory ? subcategory.name : subcategoryCode;
}

// Добавляем CSS для анимации появления товаров
const catalogStyle = document.createElement('style');
catalogStyle.textContent = `
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;
document.head.appendChild(catalogStyle);

// ===== ПАНЕЛЬ ЗАКАЗОВ (ADMIN) =====

const ORDERS_ADMIN_KEY = 'chern2-admin-2026';

const ORDER_STATUSES = ['Новый', 'В обработке', 'Подтверждён', 'Доставляется', 'Выполнен', 'Отменён'];

const STATUS_META = {
  'Новый':        { color: '#4a90e2', bg: 'rgba(74,144,226,.12)',  icon: '🔵' },
  'В обработке':  { color: '#f0a500', bg: 'rgba(240,165,0,.12)',   icon: '🟡' },
  'Подтверждён':  { color: '#10b981', bg: 'rgba(16,185,129,.12)',  icon: '✅' },
  'Доставляется': { color: '#7b68ee', bg: 'rgba(123,104,238,.12)', icon: '🚚' },
  'Выполнен':     { color: '#4caf50', bg: 'rgba(76,175,80,.12)',   icon: '🟢' },
  'Отменён':      { color: '#e05050', bg: 'rgba(224,80,80,.12)',   icon: '🔴' }
};

const CONTACT_META = {
  phone:    { icon: 'fas fa-phone-alt', label: 'Телефон',  color: '#4caf50' },
  whatsapp: { icon: 'fab fa-whatsapp',  label: 'WhatsApp', color: '#25d366' },
  telegram: { icon: 'fab fa-telegram',  label: 'Telegram', color: '#2ca5e0' },
  email:    { icon: 'fas fa-envelope',  label: 'Email',    color: '#f0a500' }
};

function openOrdersPanel() {
  let panel = document.getElementById('adminOrdersPanel');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'adminOrdersPanel';
    panel.innerHTML = `
      <div class="aop-overlay"></div>
      <div class="aop-drawer">
        <div class="aop-header">
          <div class="aop-header-top">
            <div class="aop-title">
              <div class="aop-title-icon"><i class="fas fa-shopping-bag"></i></div>
              <div>
                <div class="aop-title-text">Заказы</div>
                <div class="aop-title-sub">Панель управления</div>
              </div>
            </div>
            <div class="aop-header-btns">
              <button class="aop-refresh" title="Обновить список"><i class="fas fa-sync-alt"></i></button>
              <button class="aop-close" title="Закрыть"><i class="fas fa-times"></i></button>
            </div>
          </div>
          <div class="aop-stats">
            <div class="aop-stat aop-stat--total"><span class="aop-stat-val" id="aopStatTotal">—</span><span class="aop-stat-lbl">Всего</span></div>
            <div class="aop-stat aop-stat--new"><span class="aop-stat-val" id="aopStatNew">—</span><span class="aop-stat-lbl">Новых</span></div>
            <div class="aop-stat aop-stat--process"><span class="aop-stat-val" id="aopStatProcess">—</span><span class="aop-stat-lbl">В работе</span></div>
            <div class="aop-stat aop-stat--revenue"><span class="aop-stat-val" id="aopStatRevenue">—</span><span class="aop-stat-lbl">Выручка</span></div>
          </div>
          <div class="aop-controls">
            <div class="aop-search-wrap">
              <i class="fas fa-search aop-search-icon"></i>
              <input class="aop-search" type="text" placeholder="Поиск по имени, телефону, номеру…">
              <button class="aop-search-clear" style="display:none"><i class="fas fa-times"></i></button>
            </div>
            <div class="aop-filter-chips">
              <button class="aop-chip aop-chip--active" data-val="">Все</button>
              ${ORDER_STATUSES.map(s => `<button class="aop-chip" data-val="${s}" style="--chip-color:${STATUS_META[s]?.color}">${STATUS_META[s]?.icon} ${s}</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="aop-body">
          <div class="aop-loading">
            <div class="aop-skeleton"></div>
            <div class="aop-skeleton aop-skeleton--sm"></div>
            <div class="aop-skeleton"></div>
            <div class="aop-skeleton aop-skeleton--sm"></div>
          </div>
          <div class="aop-list"></div>
          <div class="aop-empty" style="display:none">
            <div class="aop-empty-icon">📭</div>
            <div class="aop-empty-title">Заказов пока нет</div>
            <div class="aop-empty-sub">Когда клиент сделает заказ — он появится здесь</div>
          </div>
        </div>
        <div class="aop-toast" id="aopToast"></div>
      </div>
    `;
    document.body.appendChild(panel);
    injectOrdersPanelStyles();

    panel.querySelector('.aop-overlay').addEventListener('click', closeOrdersPanel);
    panel.querySelector('.aop-close').addEventListener('click', closeOrdersPanel);
    panel.querySelector('.aop-refresh').addEventListener('click', () => {
      const icon = panel.querySelector('.aop-refresh i');
      icon.style.transition = 'transform .6s';
      icon.style.transform = 'rotate(360deg)';
      setTimeout(() => { icon.style.transition = ''; icon.style.transform = ''; }, 620);
      loadOrders(panel);
    });

    const searchInput = panel.querySelector('.aop-search');
    const clearBtn = panel.querySelector('.aop-search-clear');
    searchInput.addEventListener('input', debounce(() => {
      clearBtn.style.display = searchInput.value ? 'flex' : 'none';
      loadOrders(panel);
    }, 350));
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      clearBtn.style.display = 'none';
      loadOrders(panel);
    });

    panel.querySelectorAll('.aop-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        panel.querySelectorAll('.aop-chip').forEach(c => c.classList.remove('aop-chip--active'));
        chip.classList.add('aop-chip--active');
        loadOrders(panel);
      });
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && panel.classList.contains('aop-open')) closeOrdersPanel();
    });
  }
  panel.classList.add('aop-open');
  loadOrders(panel);
}

function closeOrdersPanel() {
  const panel = document.getElementById('adminOrdersPanel');
  if (panel) panel.classList.remove('aop-open');
}

function aopToast(msg, type = 'success') {
  const t = document.getElementById('aopToast');
  if (!t) return;
  t.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i> ${msg}`;
  t.className = `aop-toast aop-toast--${type} aop-toast--show`;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('aop-toast--show'), 2800);
}

async function loadOrders(panel) {
  const listEl   = panel.querySelector('.aop-list');
  const loadEl   = panel.querySelector('.aop-loading');
  const emptyEl  = panel.querySelector('.aop-empty');
  const search   = panel.querySelector('.aop-search').value.trim();
  const activeChip = panel.querySelector('.aop-chip--active');
  const status   = activeChip ? activeChip.dataset.val : '';

  listEl.innerHTML = '';
  loadEl.style.display = 'flex';
  emptyEl.style.display = 'none';

  try {
    let url = '/api/get-orders.php?key=' + encodeURIComponent(ORDERS_ADMIN_KEY);
    if (search) url += '&search=' + encodeURIComponent(search);
    if (status) url += '&status=' + encodeURIComponent(status);

    const res = await fetch(url);
    const data = await res.json();
    loadEl.style.display = 'none';

    if (!data.success || !data.orders.length) {
      emptyEl.style.display = 'flex';
      updateAopStats([], panel);
      return;
    }

    updateAopStats(data.orders, panel);
    data.orders.forEach((order, i) => {
      const card = buildOrderCard(order);
      card.style.animationDelay = `${i * 55}ms`;
      card.classList.add('aop-card--enter');
      listEl.appendChild(card);
    });
  } catch (e) {
    loadEl.style.display = 'none';
    listEl.innerHTML = `<div class="aop-error"><i class="fas fa-exclamation-triangle"></i> Не удалось загрузить: ${e.message}</div>`;
  }
}

function updateAopStats(orders, panel) {
  const total   = orders.length;
  const newOrd  = orders.filter(o => o.status === 'Новый').length;
  const inWork  = orders.filter(o => ['В обработке','Подтверждён','Доставляется'].includes(o.status)).length;
  const revenue = orders.filter(o => o.status === 'Выполнен').reduce((s, o) => s + (o.total_amount || o.totalPrice || 0), 0);
  animateCount(panel.querySelector('#aopStatTotal'), total);
  animateCount(panel.querySelector('#aopStatNew'), newOrd);
  animateCount(panel.querySelector('#aopStatProcess'), inWork);
  const revEl = panel.querySelector('#aopStatRevenue');
  if (revEl) revEl.textContent = revenue ? revenue.toLocaleString('ru-RU') + ' ₽' : '0 ₽';
}

function animateCount(el, target) {
  if (!el) return;
  const dur = 600, start = performance.now(), from = 0;
  const tick = now => {
    const p = Math.min((now - start) / dur, 1);
    el.textContent = Math.round(from + (target - from) * p);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function buildOrderCard(order) {
  const card = document.createElement('div');
  card.className = 'aop-card';
  card.dataset.orderNumber = order.order_number;

  const sm   = STATUS_META[order.status] || { color: '#999', bg: 'rgba(150,150,150,.1)', icon: '⚪' };
  const date = order.created_at ? new Date(order.created_at).toLocaleString('ru-RU', {
    day:'2-digit', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit'
  }) : '—';
  const name  = order.customer_name || order.user?.name || '—';
  const phone = order.customer_phone || order.user?.phone || '';
  const email = order.customer_email || order.user?.email || '';
  const total = (order.total_amount || order.totalPrice || 0).toLocaleString('ru-RU');
  const items = order.items || [];
  const cm    = CONTACT_META[order.contact_method] || CONTACT_META.phone;

  // Инициалы для аватара
  const initials = name.split(' ').filter(Boolean).slice(0,2).map(w => w[0].toUpperCase()).join('');

  // Цвет аватара по имени
  const avatarColors = ['#4a90e2','#7b68ee','#10b981','#f59e0b','#ef4444','#ec4899','#06b6d4'];
  const avatarColor  = avatarColors[(name.charCodeAt(0) || 0) % avatarColors.length];

  // Строки товаров
  const itemsHtml = items.map((it, idx) => {
    const subtotal = ((it.price || 0) * (it.quantity || 1)).toLocaleString('ru-RU');
    const unitPrice = (it.price || 0).toLocaleString('ru-RU');
    const img = it.image
      ? `<img src="${it.image}" class="aop-item-img" alt="" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
        + `<div class="aop-item-img aop-item-img--ph" style="display:none"><i class="fas fa-box"></i></div>`
      : `<div class="aop-item-img aop-item-img--ph"><i class="fas fa-box"></i></div>`;
    return `
    <div class="aop-item">
      <div class="aop-item-num">${idx + 1}</div>
      <div class="aop-item-thumb">${img}</div>
      <div class="aop-item-info">
        <div class="aop-item-title">${it.title || it.product_id || '—'}</div>
        <div class="aop-item-meta">
          ${it.sku      ? `<span class="aop-item-sku"><i class="fas fa-barcode"></i> ${it.sku}</span>` : ''}
          ${it.category ? `<span class="aop-item-cat"><i class="fas fa-tag"></i> ${it.category}</span>` : ''}
          ${it.product_id ? `<span class="aop-item-pid">ID: ${it.product_id}</span>` : ''}
        </div>
      </div>
      <div class="aop-item-right">
        <div class="aop-item-qty-price">${unitPrice} ₽ × ${it.quantity || 1}</div>
        <div class="aop-item-price">${subtotal} ₽</div>
      </div>
    </div>`;
  }).join('');

  // Файлы
  const files = order.files || [];
  const filesHtml = files.length ? `
    <div class="aop-section">
      <div class="aop-section-title"><i class="fas fa-paperclip"></i> Прикреплённые файлы (${files.length})</div>
      <div class="aop-files-list">
        ${files.map(f => `<div class="aop-file-row"><i class="fas fa-file"></i> <span>${f.name || f}</span></div>`).join('')}
      </div>
    </div>` : '';

  const statusOptions = ORDER_STATUSES.map(s => {
    const m = STATUS_META[s] || {};
    return `<option value="${s}" ${s === order.status ? 'selected' : ''}>${m.icon || ''} ${s}</option>`;
  }).join('');

  card.style.setProperty('--status-color', sm.color);
  card.style.setProperty('--status-bg', sm.bg);

  card.innerHTML = `
    <div class="aop-card-head" role="button" aria-expanded="false">
      <div class="aop-card-head-inner">
        <div class="aop-avatar" style="background:${avatarColor}">${initials || '?'}</div>
        <div class="aop-card-left">
          <div class="aop-card-client">${name}</div>
          <div class="aop-card-num">${order.order_number} · <i class="far fa-clock"></i> ${date}</div>
        </div>
        <div class="aop-card-right">
          <span class="aop-badge">${sm.icon} ${order.status}</span>
          <div class="aop-card-total">${total} ₽</div>
          <div class="aop-card-items-count">${items.length} ${items.length === 1 ? 'товар' : items.length < 5 ? 'товара' : 'товаров'}</div>
        </div>
        <i class="fas fa-chevron-down aop-chevron"></i>
      </div>
    </div>

    <div class="aop-card-body">

      <!-- ───── КЛИЕНТ ───── -->
      <div class="aop-section aop-section--client">
        <div class="aop-section-title"><i class="fas fa-user"></i> Клиент</div>
        <div class="aop-client-grid">
          <div class="aop-client-field">
            <span class="aop-cf-label">Имя</span>
            <span class="aop-cf-value">${name}</span>
          </div>
          <div class="aop-client-field">
            <span class="aop-cf-label">Телефон</span>
            <span class="aop-cf-value">
              ${phone
                ? `<a class="aop-link aop-link--phone" href="tel:${phone}">${phone}</a>
                   <button class="aop-copy-btn" data-copy="${phone}" title="Скопировать"><i class="fas fa-copy"></i></button>`
                : '<span class="aop-cf-empty">не указан</span>'}
            </span>
          </div>
          <div class="aop-client-field">
            <span class="aop-cf-label">Email</span>
            <span class="aop-cf-value">
              ${email
                ? `<a class="aop-link" href="mailto:${email}">${email}</a>`
                : '<span class="aop-cf-empty">не указан</span>'}
            </span>
          </div>
          <div class="aop-client-field">
            <span class="aop-cf-label">Связь</span>
            <span class="aop-cf-value aop-cf-contact">
              <span class="aop-method-tag" style="--mc:${cm.color}"><i class="${cm.icon}"></i> ${cm.label}</span>
              ${order.contact_method_value
                ? `<span class="aop-method-val">${order.contact_method_value}
                     <button class="aop-copy-btn" data-copy="${order.contact_method_value}" title="Скопировать"><i class="fas fa-copy"></i></button>
                   </span>`
                : ''}
            </span>
          </div>
          ${order.shipping_address ? `
          <div class="aop-client-field aop-client-field--full">
            <span class="aop-cf-label">Адрес доставки</span>
            <span class="aop-cf-value">${order.shipping_address}</span>
          </div>` : ''}
        </div>
      </div>

      <!-- ───── СОСТАВ ЗАКАЗА ───── -->
      <div class="aop-section">
        <div class="aop-section-title"><i class="fas fa-box-open"></i> Состав заказа</div>
        <div class="aop-items-list">
          ${itemsHtml}
        </div>
        <div class="aop-items-total">
          <span>Итого</span>
          <strong>${total} ₽</strong>
        </div>
      </div>

      <!-- ───── КОММЕНТАРИЙ КЛИЕНТА ───── -->
      ${order.comment ? `
      <div class="aop-section">
        <div class="aop-section-title"><i class="fas fa-comment-dots"></i> Комментарий клиента</div>
        <div class="aop-comment-block">${order.comment}</div>
      </div>` : ''}

      <!-- ───── ФАЙЛЫ ───── -->
      ${filesHtml}

      <!-- ───── УПРАВЛЕНИЕ ───── -->
      <div class="aop-section aop-section--manage">
        <div class="aop-section-title"><i class="fas fa-sliders-h"></i> Управление</div>
        <div class="aop-manage-grid">
          <div class="aop-edit-row">
            <label class="aop-edit-label">Статус</label>
            <select class="aop-status-select">${statusOptions}</select>
          </div>
          <div class="aop-edit-row aop-edit-row--notes">
            <label class="aop-edit-label">Заметка менеджера</label>
            <textarea class="aop-notes" placeholder="Заметки видны только вам…" rows="3">${order.admin_notes || ''}</textarea>
          </div>
        </div>
        <div class="aop-manage-footer">
          <div class="aop-order-meta">
            ${order.created_at ? `<span><i class="far fa-calendar-alt"></i> Создан: ${date}</span>` : ''}
          </div>
          <button class="aop-save-btn"><i class="fas fa-save"></i> Сохранить</button>
        </div>
      </div>

    </div>
  `;

  // Сворачивание/разворачивание
  const head    = card.querySelector('.aop-card-head');
  const chevron = card.querySelector('.aop-chevron');
  head.addEventListener('click', e => {
    if (e.target.closest('button')) return;
    const open = card.classList.toggle('aop-card--open');
    head.setAttribute('aria-expanded', open);
    chevron.style.transform = open ? 'rotate(180deg)' : '';
  });

  // Кнопки копирования
  card.querySelectorAll('.aop-copy-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const text = btn.dataset.copy;
      navigator.clipboard?.writeText(text).then(() => {
        btn.innerHTML = '<i class="fas fa-check"></i>';
        aopToast('Скопировано: ' + text);
        setTimeout(() => { btn.innerHTML = '<i class="fas fa-copy"></i>'; }, 1800);
      });
    });
  });

  // Сохранить
  const saveBtn = card.querySelector('.aop-save-btn');
  saveBtn.addEventListener('click', async e => {
    e.stopPropagation();
    const newStatus = card.querySelector('.aop-status-select').value;
    const notes     = card.querySelector('.aop-notes').value;
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Сохраняю…';
    try {
      const res = await fetch('/api/update-order.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Key': ORDERS_ADMIN_KEY },
        body: JSON.stringify({ order_number: order.order_number, status: newStatus, admin_notes: notes })
      });
      const result = await res.json();
      if (result.success) {
        const nm = STATUS_META[newStatus] || { color:'#999', bg:'rgba(150,150,150,.1)', icon:'⚪' };
        card.querySelector('.aop-badge').innerHTML = `${nm.icon} ${newStatus}`;
        card.style.setProperty('--status-color', nm.color);
        card.style.setProperty('--status-bg', nm.bg);
        order.status = newStatus;
        saveBtn.innerHTML = '<i class="fas fa-check"></i> Сохранено';
        saveBtn.classList.add('aop-save-btn--ok');
        aopToast('Статус обновлён → ' + newStatus);
        setTimeout(() => {
          saveBtn.innerHTML = '<i class="fas fa-save"></i> Сохранить';
          saveBtn.classList.remove('aop-save-btn--ok');
          saveBtn.disabled = false;
        }, 2200);
      } else {
        saveBtn.innerHTML = '<i class="fas fa-times"></i> Ошибка';
        aopToast('Не удалось сохранить', 'error');
        setTimeout(() => { saveBtn.innerHTML = '<i class="fas fa-save"></i> Сохранить'; saveBtn.disabled = false; }, 2000);
      }
    } catch {
      saveBtn.innerHTML = '<i class="fas fa-times"></i> Ошибка';
      aopToast('Сервер недоступен', 'error');
      setTimeout(() => { saveBtn.innerHTML = '<i class="fas fa-save"></i> Сохранить'; saveBtn.disabled = false; }, 2000);
    }
  });

  return card;
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

function injectOrdersPanelStyles() {
  if (document.getElementById('aop-styles')) return;
  const s = document.createElement('style');
  s.id = 'aop-styles';
  s.textContent = `
    /* === ПАНЕЛЬ === */
    #adminOrdersPanel { position:fixed; inset:0; z-index:9999; pointer-events:none; font-family:inherit; }
    #adminOrdersPanel.aop-open { pointer-events:auto; }

    .aop-overlay {
      position:absolute; inset:0;
      background:rgba(0,0,0,0); backdrop-filter:blur(0);
      transition:background .35s, backdrop-filter .35s;
    }
    .aop-open .aop-overlay { background:rgba(0,0,0,.4); backdrop-filter:blur(3px); }

    .aop-drawer {
      position:absolute; top:0; right:0; width:min(700px,100vw); height:100%;
      background:var(--bg-primary,#fff); display:flex; flex-direction:column;
      transform:translateX(100%); transition:transform .4s cubic-bezier(.22,1,.36,1);
      box-shadow:-8px 0 40px rgba(0,0,0,.15);
    }
    .aop-open .aop-drawer { transform:none; }

    /* === ШАПКА === */
    .aop-header {
      background:linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
      color:#fff; padding:20px 20px 0; flex-shrink:0;
    }
    .aop-header-top { display:flex; align-items:center; justify-content:space-between; margin-bottom:18px; }
    .aop-title { display:flex; align-items:center; gap:12px; }
    .aop-title-icon {
      width:42px; height:42px; border-radius:12px;
      background:linear-gradient(135deg,#4a90e2,#7b68ee);
      display:flex; align-items:center; justify-content:center;
      font-size:18px; box-shadow:0 4px 12px rgba(74,144,226,.4);
    }
    .aop-title-text { font-size:20px; font-weight:700; line-height:1.2; }
    .aop-title-sub { font-size:11px; color:rgba(255,255,255,.5); margin-top:2px; }
    .aop-header-btns { display:flex; gap:8px; }
    .aop-refresh, .aop-close {
      width:36px; height:36px; border:1px solid rgba(255,255,255,.15); border-radius:10px;
      background:rgba(255,255,255,.08); color:#fff; font-size:14px; cursor:pointer;
      display:flex; align-items:center; justify-content:center;
      transition:background .2s, transform .2s;
    }
    .aop-refresh:hover { background:rgba(255,255,255,.18); transform:rotate(45deg); }
    .aop-close:hover { background:rgba(224,80,80,.4); }

    /* === СТАТИСТИКА === */
    .aop-stats {
      display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-bottom:18px;
    }
    .aop-stat {
      background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.1);
      border-radius:12px; padding:10px 12px; text-align:center;
      transition:background .2s;
    }
    .aop-stat:hover { background:rgba(255,255,255,.1); }
    .aop-stat-val { display:block; font-size:22px; font-weight:700; line-height:1; }
    .aop-stat-lbl { display:block; font-size:10px; color:rgba(255,255,255,.5); margin-top:4px; text-transform:uppercase; letter-spacing:.5px; }
    .aop-stat--new .aop-stat-val { color:#f0a500; }
    .aop-stat--process .aop-stat-val { color:#7b68ee; }
    .aop-stat--revenue .aop-stat-val { color:#4caf50; font-size:14px; }

    /* === КОНТРОЛЫ === */
    .aop-controls { padding-bottom:16px; display:flex; flex-direction:column; gap:10px; }
    .aop-search-wrap {
      position:relative; display:flex; align-items:center;
    }
    .aop-search-icon {
      position:absolute; left:12px; color:rgba(255,255,255,.4); font-size:13px; pointer-events:none;
    }
    .aop-search {
      width:100%; padding:9px 36px 9px 36px;
      background:rgba(255,255,255,.08); border:1px solid rgba(255,255,255,.12);
      border-radius:10px; color:#fff; font-size:13px; outline:none;
      transition:background .2s, border-color .2s;
    }
    .aop-search::placeholder { color:rgba(255,255,255,.35); }
    .aop-search:focus { background:rgba(255,255,255,.14); border-color:rgba(255,255,255,.3); }
    .aop-search-clear {
      position:absolute; right:10px; width:22px; height:22px;
      background:rgba(255,255,255,.15); border:none; border-radius:50%;
      color:#fff; font-size:10px; cursor:pointer; display:flex; align-items:center; justify-content:center;
    }

    .aop-filter-chips { display:flex; gap:6px; flex-wrap:wrap; }
    .aop-chip {
      padding:5px 12px; border-radius:20px; font-size:12px; font-weight:500; cursor:pointer;
      background:rgba(255,255,255,.07); border:1px solid rgba(255,255,255,.12);
      color:rgba(255,255,255,.7); transition:all .2s; white-space:nowrap;
    }
    .aop-chip:hover { background:rgba(255,255,255,.14); color:#fff; }
    .aop-chip--active {
      background:var(--chip-color, rgba(74,144,226,.8));
      border-color:transparent; color:#fff;
      box-shadow:0 2px 8px rgba(0,0,0,.3);
    }

    /* === ТЕЛО === */
    .aop-body {
      flex:1; overflow-y:auto; padding:16px;
      display:flex; flex-direction:column; gap:10px;
      scrollbar-width:thin; scrollbar-color:rgba(0,0,0,.15) transparent;
    }
    .aop-body::-webkit-scrollbar { width:5px; }
    .aop-body::-webkit-scrollbar-thumb { background:rgba(0,0,0,.15); border-radius:4px; }

    /* === СКЕЛЕТОН === */
    .aop-loading { display:flex; flex-direction:column; gap:10px; padding:4px 0; }
    .aop-skeleton {
      height:80px; border-radius:14px; background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%);
      background-size:200% 100%; animation:aop-shimmer 1.4s infinite;
    }
    .aop-skeleton--sm { height:56px; }
    @keyframes aop-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    /* === ПУСТО === */
    .aop-empty {
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      gap:10px; padding:60px 20px; text-align:center;
    }
    .aop-empty-icon { font-size:52px; animation:aop-float 3s ease-in-out infinite; }
    @keyframes aop-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    .aop-empty-title { font-size:16px; font-weight:600; color:#555; }
    .aop-empty-sub { font-size:13px; color:#aaa; max-width:220px; }
    .aop-error { padding:16px; color:#e05050; font-size:13px; display:flex; align-items:center; gap:8px; }

    /* === КАРТОЧКИ === */
    @keyframes aop-card-in {
      from { opacity:0; transform:translateY(12px) scale(.98); }
      to   { opacity:1; transform:none; }
    }
    .aop-card--enter { animation:aop-card-in .3s both; }
    .aop-card {
      border-radius:16px; overflow:hidden;
      border:1px solid var(--border-color,#e8e8e8);
      background:var(--bg-primary,#fff);
      transition:box-shadow .25s, transform .2s;
      border-left:4px solid var(--status-color,#ccc);
    }
    .aop-card:hover { box-shadow:0 8px 28px rgba(0,0,0,.1); transform:translateY(-1px); }

    /* Шапка карточки */
    .aop-card-head {
      cursor:pointer; user-select:none;
      background:var(--status-bg,rgba(200,200,200,.06));
      padding:14px 16px;
    }
    .aop-card-head-inner { display:flex; align-items:center; gap:12px; }

    /* Аватар */
    .aop-avatar {
      width:42px; height:42px; border-radius:50%; flex-shrink:0;
      display:flex; align-items:center; justify-content:center;
      font-size:15px; font-weight:800; color:#fff; letter-spacing:-.5px;
      box-shadow:0 2px 8px rgba(0,0,0,.2);
    }

    .aop-card-left { flex:1; min-width:0; }
    .aop-card-client { font-size:15px; font-weight:700; color:var(--text-primary,#1a1a1a); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .aop-card-num { font-size:11px; color:#aaa; margin-top:2px; display:flex; align-items:center; gap:4px; }
    .aop-card-num i { font-size:10px; }

    .aop-card-right { display:flex; flex-direction:column; align-items:flex-end; gap:4px; flex-shrink:0; }
    .aop-badge {
      padding:4px 11px; border-radius:20px; font-size:11px; font-weight:700;
      background:var(--status-color,#999); color:#fff; white-space:nowrap;
      box-shadow:0 2px 6px rgba(0,0,0,.15);
    }
    .aop-card-total { font-size:16px; font-weight:800; color:var(--text-primary,#1a1a1a); }
    .aop-card-items-count { font-size:11px; color:#aaa; }
    .aop-chevron { color:#bbb; font-size:12px; margin-left:2px; transition:transform .3s cubic-bezier(.4,0,.2,1); flex-shrink:0; }

    /* Тело карточки */
    .aop-card-body {
      display:none; flex-direction:column; gap:0;
      border-top:1px solid var(--border-color,#f0f0f0);
    }
    .aop-card--open .aop-card-body { display:flex; }

    /* Секции */
    .aop-section {
      padding:16px 18px;
      border-bottom:1px solid var(--border-color,#f0f0f0);
    }
    .aop-section:last-child { border-bottom:none; }
    .aop-section-title {
      font-size:11px; font-weight:700; text-transform:uppercase;
      letter-spacing:.8px; color:#bbb; margin-bottom:12px;
      display:flex; align-items:center; gap:6px;
    }
    .aop-section-title i { color:var(--status-color,#aaa); font-size:11px; }

    /* Блок клиента */
    .aop-section--client { background:rgba(0,0,0,.015); }
    .aop-client-grid {
      display:grid; grid-template-columns:1fr 1fr; gap:10px 20px;
    }
    .aop-client-field { display:flex; flex-direction:column; gap:3px; }
    .aop-client-field--full { grid-column:1/-1; }
    .aop-cf-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.6px; color:#bbb; }
    .aop-cf-value { font-size:13px; font-weight:500; color:var(--text-primary,#222); display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
    .aop-cf-empty { color:#ccc; font-style:italic; font-weight:400; }
    .aop-cf-contact { flex-wrap:wrap; gap:6px; }

    .aop-link { color:var(--status-color,#4a90e2); text-decoration:none; font-weight:600; }
    .aop-link:hover { text-decoration:underline; }
    .aop-link--phone { color:#10b981; }

    .aop-copy-btn {
      width:22px; height:22px; border-radius:6px; border:1px solid rgba(0,0,0,.1);
      background:rgba(0,0,0,.04); color:#888; font-size:11px; cursor:pointer;
      display:inline-flex; align-items:center; justify-content:center;
      transition:background .15s, color .15s;
    }
    .aop-copy-btn:hover { background:rgba(74,144,226,.12); color:#4a90e2; border-color:#4a90e2; }

    .aop-method-tag {
      display:inline-flex; align-items:center; gap:5px;
      padding:3px 10px; border-radius:20px; font-size:12px; font-weight:600;
      background:rgba(0,0,0,.05); color:var(--mc,#444);
      border:1px solid rgba(0,0,0,.08);
    }
    .aop-method-tag i { color:var(--mc,#444); }
    .aop-method-val { font-size:13px; color:var(--text-primary,#222); display:flex; align-items:center; gap:5px; }

    /* Список товаров */
    .aop-items-list { display:flex; flex-direction:column; gap:0; }
    .aop-item {
      display:flex; align-items:center; gap:12px; padding:10px 0;
      border-bottom:1px solid var(--border-color,#f5f5f5);
    }
    .aop-item:last-child { border-bottom:none; padding-bottom:0; }
    .aop-item-num {
      width:20px; height:20px; border-radius:50%; background:rgba(0,0,0,.06);
      display:flex; align-items:center; justify-content:center;
      font-size:10px; font-weight:700; color:#aaa; flex-shrink:0;
    }
    .aop-item-thumb { flex-shrink:0; }
    .aop-item-img {
      width:52px; height:52px; border-radius:10px; object-fit:cover;
      background:#f0f0f0; display:block;
    }
    .aop-item-img--ph {
      display:flex; align-items:center; justify-content:center; color:#ddd; font-size:18px;
    }
    .aop-item-info { flex:1; min-width:0; }
    .aop-item-title { font-size:13px; font-weight:600; color:var(--text-primary,#222); line-height:1.3; margin-bottom:4px; }
    .aop-item-meta { display:flex; flex-wrap:wrap; gap:6px; }
    .aop-item-sku, .aop-item-cat, .aop-item-pid {
      font-size:11px; color:#aaa; display:flex; align-items:center; gap:3px;
    }
    .aop-item-sku { font-family:monospace; }
    .aop-item-sku i, .aop-item-cat i { font-size:10px; }
    .aop-item-right { text-align:right; flex-shrink:0; }
    .aop-item-qty-price { font-size:11px; color:#aaa; white-space:nowrap; }
    .aop-item-price { font-size:14px; font-weight:700; color:var(--text-primary,#222); white-space:nowrap; }

    .aop-items-total {
      display:flex; justify-content:space-between; align-items:center;
      margin-top:12px; padding-top:10px; border-top:2px solid var(--border-color,#eee);
      font-size:14px; color:#666;
    }
    .aop-items-total strong { font-size:18px; font-weight:800; color:var(--text-primary,#1a1a1a); }

    /* Комментарий */
    .aop-comment-block {
      background:#fffbeb; border-radius:10px; padding:12px 14px;
      font-size:13px; color:#78350f; line-height:1.5;
      border-left:3px solid #f59e0b;
    }

    /* Файлы */
    .aop-files-list { display:flex; flex-direction:column; gap:5px; }
    .aop-file-row {
      display:flex; align-items:center; gap:8px; font-size:12px; color:#666;
      background:#f8f8f8; border-radius:7px; padding:6px 10px;
    }
    .aop-file-row i { color:#aaa; }

    /* Управление */
    .aop-section--manage { background:var(--bg-secondary,#fafafa); }
    .aop-manage-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px; }
    .aop-edit-row--notes { grid-column:1/-1; }
    .aop-edit-row { display:flex; flex-direction:column; gap:5px; }
    .aop-edit-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.6px; color:#bbb; }
    .aop-status-select {
      padding:9px 12px; border:1.5px solid var(--border-color,#ddd); border-radius:10px;
      font-size:13px; font-weight:600; background:var(--bg-primary,#fff); color:inherit;
      cursor:pointer; appearance:none; outline:none; transition:border-color .2s;
    }
    .aop-status-select:focus { border-color:var(--status-color,#4a90e2); box-shadow:0 0 0 3px rgba(74,144,226,.12); }
    .aop-notes {
      padding:9px 12px; border:1.5px solid var(--border-color,#ddd); border-radius:10px;
      font-size:13px; resize:vertical; min-height:68px;
      background:var(--bg-primary,#fff); color:inherit;
      outline:none; transition:border-color .2s; font-family:inherit; line-height:1.5;
    }
    .aop-notes:focus { border-color:#4a90e2; box-shadow:0 0 0 3px rgba(74,144,226,.12); }

    .aop-manage-footer { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
    .aop-order-meta { font-size:11px; color:#bbb; display:flex; flex-direction:column; gap:3px; }
    .aop-order-meta span { display:flex; align-items:center; gap:5px; }

    .aop-save-btn {
      padding:10px 22px;
      background:linear-gradient(135deg,#4a90e2,#7b68ee);
      color:#fff; border:none; border-radius:11px; font-size:13px; font-weight:700;
      cursor:pointer; display:flex; align-items:center; gap:7px;
      transition:opacity .2s, transform .15s, background .3s;
      box-shadow:0 4px 12px rgba(74,144,226,.35);
    }
    .aop-save-btn:hover { opacity:.9; transform:translateY(-1px); }
    .aop-save-btn:disabled { opacity:.5; cursor:not-allowed; transform:none; }
    .aop-save-btn--ok { background:linear-gradient(135deg,#10b981,#059669) !important; box-shadow:0 4px 12px rgba(16,185,129,.35) !important; }

    /* === ТОСТ === */
    .aop-toast {
      position:absolute; bottom:24px; left:50%; transform:translateX(-50%) translateY(20px);
      background:#222; color:#fff; padding:10px 20px; border-radius:24px;
      font-size:13px; font-weight:500; display:flex; align-items:center; gap:8px;
      opacity:0; transition:opacity .3s, transform .3s; pointer-events:none; white-space:nowrap;
      box-shadow:0 4px 16px rgba(0,0,0,.3); z-index:2;
    }
    .aop-toast--show { opacity:1; transform:translateX(-50%) translateY(0); }
    .aop-toast--success i { color:#4caf50; }
    .aop-toast--error i { color:#e05050; }

    @media(max-width:520px) {
      .aop-drawer { width:100vw; }
      .aop-stats { grid-template-columns:repeat(2,1fr); }
      .aop-card-head-inner { flex-wrap:wrap; }
      .aop-card-right { flex-direction:row; align-items:center; flex-wrap:wrap; justify-content:flex-end; }
      .aop-client-grid { grid-template-columns:1fr; }
      .aop-manage-grid { grid-template-columns:1fr; }
      .aop-item-img { width:40px; height:40px; }
    }
  `;
  document.head.appendChild(s);
}

// Бейдж новых заказов на кнопке
async function refreshOrdersBadge() {
  const btn = document.getElementById('ordersAdminButton');
  if (!btn) return;
  try {
    const res = await fetch('/api/get-orders.php?key=' + encodeURIComponent(ORDERS_ADMIN_KEY));
    const data = await res.json();
    if (!data.success) return;
    const newCount = (data.orders || []).filter(o => o.status === 'Новый').length;
    let badge = btn.querySelector('.aob-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'aob-badge';
      btn.appendChild(badge);
    }
    if (newCount > 0) {
      badge.textContent = newCount > 99 ? '99+' : newCount;
      badge.style.display = 'inline-flex';
    } else {
      badge.style.display = 'none';
    }
  } catch {}
}

function injectOrdersBadgeStyles() {
  if (document.getElementById('aob-badge-style')) return;
  const s = document.createElement('style');
  s.id = 'aob-badge-style';
  s.textContent = `
    #ordersAdminButton { position: relative; }
    .aob-badge {
      position: absolute; top: -6px; right: -6px;
      background: #e53e3e; color: #fff;
      font-size: 10px; font-weight: 800;
      min-width: 18px; height: 18px; padding: 0 4px;
      border-radius: 9px; border: 2px solid #fff;
      display: inline-flex; align-items: center; justify-content: center;
      line-height: 1; animation: aob-pulse 2s infinite;
      box-shadow: 0 2px 6px rgba(229,62,62,.5);
    }
    @keyframes aob-pulse {
      0%,100% { box-shadow: 0 2px 6px rgba(229,62,62,.5); }
      50%      { box-shadow: 0 2px 14px rgba(229,62,62,.8); }
    }
  `;
  document.head.appendChild(s);
}

// Инициализация кнопки заказов
function initOrdersButton() {
  const btn = document.getElementById('ordersAdminButton');
  if (btn) {
    btn.addEventListener('click', openOrdersPanel);
    injectOrdersBadgeStyles();
    refreshOrdersBadge();
    setInterval(refreshOrdersBadge, 60000);
  }
}

window.openOrdersPanel = openOrdersPanel;
document.addEventListener('DOMContentLoaded', initOrdersButton);

