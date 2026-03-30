/**
 * Универсальный модуль поиска товаров
 * Ищет товары по ВСЕЙ базе данных, не ограничиваясь текущей вкладкой
 */

// Переменная для хранения текущего состояния поиска
let isSearchActive = false;

/**
 * Поиск товаров по запросу (ищет по всей базе данных)
 * @param {string} query - Поисковый запрос
 * @param {string} containerSelector - Селектор контейнера с товарами (опционально)
 */
async function searchProductsOnPage(query, containerSelector = '.products__grid') {
  if (!query || query.trim().length === 0) {
    // Если запрос пустой, возвращаем к обычному режиму просмотра
    await restoreNormalView();
    return;
  }

  const searchQuery = query.trim().toLowerCase();
  
  // Активируем режим поиска
  isSearchActive = true;
  
  // Скрываем вкладки "Популярные" и "Со скидкой"
  hideProductTabs();
  
  // Получаем ВСЕ товары из localStorage
  let allProducts = [];
  try {
    // Пытаемся использовать API для получения товаров
    if (window.productsApi && typeof window.productsApi.getProducts === 'function') {
      allProducts = await window.productsApi.getProducts();
    } else {
      // Fallback: читаем из unified storage helper (sessionStorage -> localStorage)
      if (typeof window.getCatalogStorageArray === 'function') {
        allProducts = window.getCatalogStorageArray('products');
      } else {
        const stored = localStorage.getItem('products');
        allProducts = stored ? JSON.parse(stored) : [];
      }
    }
    
  } catch (error) {
    console.error('Ошибка при загрузке товаров:', error);
    allProducts = [];
  }
  
  // Фильтруем товары по поисковому запросу
  const filteredProducts = allProducts.filter(product => {
    const title = (product.title || product.name || '').toLowerCase();
    const sku = (product.sku || '').toLowerCase();
    const category = (product.category || '').toLowerCase();
    const description = (product.description || '').toLowerCase();
    
    return title.includes(searchQuery) || 
           sku.includes(searchQuery) || 
           category.includes(searchQuery) ||
           description.includes(searchQuery);
  });
  
  
  // Отображаем результаты поиска
  displaySearchResults(filteredProducts, searchQuery);
}

/**
 * Скрывает вкладки "Популярные" и "Со скидкой"
 */
function hideProductTabs() {
  const productsTabs = document.querySelector('.products-tabs');
  const productsSlider = document.getElementById('productsSlider');
  
  if (productsTabs) {
    productsTabs.style.display = 'none';
  }
  
  if (productsSlider) {
    productsSlider.style.display = 'none';
  }
  
}

/**
 * Показывает вкладки "Популярные" и "Со скидкой"
 */
function showProductTabs() {
  const productsTabs = document.querySelector('.products-tabs');
  const productsSlider = document.getElementById('productsSlider');
  
  if (productsTabs) {
    productsTabs.style.display = 'flex';
  }
  
  if (productsSlider) {
    productsSlider.style.display = 'block';
  }
  
}

/**
 * Отображает результаты поиска
 * @param {Array} products - Массив найденных товаров
 * @param {string} query - Поисковый запрос
 */
function displaySearchResults(products, query) {
  // Сохраняем products для использования в обработчиках
  const searchProducts = products;
  // Находим или создаем контейнер для результатов поиска
  let searchResultsContainer = document.getElementById('searchResultsContainer');
  
  if (!searchResultsContainer) {
    searchResultsContainer = document.createElement('div');
    searchResultsContainer.id = 'searchResultsContainer';
    searchResultsContainer.className = 'products-filtered';
    
    // Вставляем контейнер после вкладок или в начало секции товаров
    const productsSection = document.querySelector('.products');
    if (productsSection) {
      productsSection.appendChild(searchResultsContainer);
    }
  }
  
  searchResultsContainer.style.display = 'block';
  
  // Если товары не найдены
  if (products.length === 0) {
    searchResultsContainer.innerHTML = `
      <div class="products-filtered__header">
        <h2 class="products-filtered__title">Результаты поиска: "${query}"</h2>
        <button class="products-filtered__back" onclick="clearSearch()">
          <i class="fas fa-arrow-left"></i>
          <span>Показать все</span>
        </button>
      </div>
      <div class="no-search-results">
        <div class="no-results-icon">
          <i class="fas fa-search"></i>
        </div>
        <h3>По запросу «${query}» ничего не найдено</h3>
        <p>Попробуйте изменить запрос или выбрать другую категорию</p>
      </div>
    `;
    return;
  }
  
  // Формируем HTML для результатов
  let resultsHTML = `
    <div class="products-filtered__header">
      <h2 class="products-filtered__title">Найдено товаров: ${products.length}</h2>
      <button class="products-filtered__back" onclick="clearSearch()">
        <i class="fas fa-arrow-left"></i>
        <span>Показать все</span>
      </button>
    </div>
    <div class="products__grid">
  `;
  
  // Добавляем карточки товаров
  products.forEach(product => {
    // Формируем URL изображения
    let imageUrl = product.image_url || product.image;
    if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('/') && !imageUrl.startsWith('data:')) {
      imageUrl = `${window.location.origin}/${imageUrl}`;
    }
    
    const title = product.title || product.name || 'Без названия';
    const imageHtml = imageUrl ? `<img src="${imageUrl}" alt="${title}" loading="lazy">` : '';
    
    // Проверяем наличие товара
    const stock = product.stock || product.quantity_in_stock || 0;
    const inStock = stock > 0;
    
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
    
    const sku = product.sku || '';
    const skuHtml = sku ? `<div class="product-card__sku" style="display:none;">${sku}</div>` : '';
    
    resultsHTML += `
      <article class="product-card visible" data-id="${product.id}" data-category="${product.category || 'other'}" ${sku ? `data-sku="${sku}"` : ''} data-aos="fade-up">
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
            <button class="btn btn-primary ${!inStock ? 'btn-disabled' : ''}" 
                    data-action="add-to-cart" 
                    data-product-id="${product.id}" 
                    data-product-title="${title.replace(/"/g, '&quot;')}" 
                    data-product-price="${priceValue}" 
                    data-product-image="${imageUrl || ''}"
                    ${!inStock ? 'disabled' : ''}>
              ${inStock ? 'Добавить в корзину' : 'Нет в наличии'}
            </button>
          </div>
        </div>
      </article>
    `;
  });
  
  resultsHTML += '</div>';
  searchResultsContainer.innerHTML = resultsHTML;
  
  
  // Даем браузеру время отрисовать DOM, затем добавляем обработчики и анимацию
  setTimeout(() => {
    const addedCards = searchResultsContainer.querySelectorAll('.product-card');
    
    addedCards.forEach((card, index) => {
      // Добавляем обработчик для кнопки "Добавить в корзину"
      const addBtn = card.querySelector('[data-action="add-to-cart"]');
      if (addBtn) {
        addBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          
          const productId = addBtn.dataset.productId;
          const productTitle = addBtn.dataset.productTitle;
          const productPrice = Number(addBtn.dataset.productPrice);
          const productImage = addBtn.dataset.productImage;
          
          // ПРОВЕРКА НАЛИЧИЯ ТОВАРА перед добавлением в корзину
          if (typeof window.checkStockAvailability === 'function') {
            const availability = window.checkStockAvailability(productId, 1);
            
            if (!availability.available) {
              // Товара нет в наличии или недостаточно
              let message = 'Товара нет в наличии';
              if (availability.stock > 0) {
                message = `Недостаточно товара. В наличии: ${availability.maxAvailable} шт., в корзине: ${availability.inCart} шт.`;
              }
              
              if (typeof window.showNotification === 'function') {
                window.showNotification(message, 'warning');
              }
              return; // Прерываем добавление в корзину
            }
          }
          
          // Получаем функцию addToCart
          let addToCartFn = window.addToCart;
          
          if (typeof addToCartFn === 'function') {
            try {
              // Вызываем функцию добавления в корзину
              if (addToCartFn.length >= 2) {
                addToCartFn(productId, productTitle, productPrice, productImage);
              } else {
                addToCartFn({
                  id: productId,
                  title: productTitle,
                  price: productPrice,
                  image: productImage,
                  quantity: 1
                });
              }
              
              // Анимация удаления карточки после добавления в корзину
              card.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
              card.style.opacity = '0';
              card.style.transform = 'scale(0.9)';
              
              setTimeout(() => {
                card.remove();
              }, 300);
            } catch (error) {
              console.error('Ошибка при добавлении товара в корзину:', error);
              if (typeof window.showNotification === 'function') {
                window.showNotification('Не удалось добавить товар в корзину', 'error');
              }
            }
          } else {
            console.error('addToCart не найдена');
            if (typeof window.showNotification === 'function') {
              window.showNotification('Не удалось добавить товар в корзину', 'error');
            }
          }
        });
      }
      
      // Добавляем обработчик клика на карточку для открытия модального окна
      card.addEventListener('click', (e) => {
        // Игнорируем клик на кнопку
        if (e.target.closest('[data-action="add-to-cart"]')) {
          return;
        }
        
        // Открываем модальное окно с информацией о товаре
        const productId = card.dataset.id;
        if (productId && typeof window.openProductModal === 'function') {
          // Находим товар в массиве searchProducts
          const product = searchProducts.find(p => String(p.id) === String(productId));
          if (product) {
            window.openProductModal(product);
          }
        }
      });
      
      // Курсор указателя для карточки
      card.style.cursor = 'pointer';
      
      // Обновляем отображение наличия товара (функция из desktop.js)
      const productId = card.dataset.id;
      if (productId && typeof window.updateProductStockDisplay === 'function') {
        window.updateProductStockDisplay(productId);
      }
      
      // Добавляем класс visible с небольшой задержкой для плавной анимации
      setTimeout(() => {
        card.classList.add('visible');
      }, index * 50);
    });
  }, 10);
}

/**
 * Восстанавливает обычный режим просмотра (с вкладками)
 */
async function restoreNormalView() {
  if (!isSearchActive) return;
  
  isSearchActive = false;
  
  // Скрываем контейнер результатов поиска
  const searchResultsContainer = document.getElementById('searchResultsContainer');
  if (searchResultsContainer) {
    searchResultsContainer.style.display = 'none';
    searchResultsContainer.innerHTML = '';
  }
  
  // Показываем вкладки
  showProductTabs();
  
  // Перезагружаем товары на вкладках
  if (window.productsApi && typeof window.productsApi.loadAndRenderProducts === 'function') {
    await window.productsApi.loadAndRenderProducts();
  }
  
}

/**
 * Очищает поиск (вызывается при нажатии кнопки "Показать все")
 */
function clearSearch() {
  // Очищаем поле поиска
  const searchInput = document.querySelector('.search-bar__input');
  if (searchInput) {
    searchInput.value = '';
  }
  
  // Восстанавливаем обычный режим
  restoreNormalView();
}

/**
 * Показать все товары на странице (устаревшая функция для совместимости)
 * @param {string} containerSelector - Селектор контейнера с товарами
 */
function showAllProductsOnPage(containerSelector = '.products__grid') {
  restoreNormalView();
}

/**
 * Показать сообщение об отсутствии результатов
 * @param {string} query - Поисковый запрос
 * @param {string} containerSelector - Селектор контейнера
 */
function showNoResultsMessage(query, containerSelector = '.products__grid') {
  let noResultsEl = document.querySelector('.no-search-results');
  
  if (!noResultsEl) {
    noResultsEl = document.createElement('div');
    noResultsEl.className = 'no-search-results';
    
    const productsContainer = document.querySelector(containerSelector);
    if (productsContainer) {
      productsContainer.appendChild(noResultsEl);
    } else {
      // Если контейнер не найден, добавляем в body
      document.body.appendChild(noResultsEl);
    }
  }

  noResultsEl.innerHTML = `
    <div class="no-results-icon">
      <i class="fas fa-search"></i>
    </div>
    <h3>По запросу «${query}» ничего не найдено</h3>
    <p>Попробуйте изменить запрос или выбрать другую категорию</p>
  `;

  noResultsEl.style.display = 'flex';
}

/**
 * Скрыть сообщение об отсутствии результатов
 * @param {string} containerSelector - Селектор контейнера
 */
function hideNoResultsMessage(containerSelector = '.products__grid') {
  const noResultsEl = document.querySelector('.no-search-results');
  if (noResultsEl) {
    noResultsEl.style.display = 'none';
  }
}

// Экспортируем функции глобально
window.searchProductsOnPage = searchProductsOnPage;
window.showAllProductsOnPage = showAllProductsOnPage;
window.clearSearch = clearSearch;
window.restoreNormalView = restoreNormalView;

