// Система каталога с левыми панелями
class CatalogManager {
  constructor() {
    // Элементы панелей
    this.catalogButton = document.getElementById('catalogButton');
    this.catalogOverlay = document.getElementById('catalogOverlay');
    this.catalogPanel = document.getElementById('catalogPanel');
    this.catalogCategories = document.getElementById('catalogCategories');
    
    this.subcategoriesPanel = document.getElementById('subcategoriesPanel');
    this.subcategoriesBack = document.getElementById('subcategoriesBack');
    this.subcategoriesTitle = document.getElementById('subcategoriesPanelTitle');
    this.subcategoriesList = document.getElementById('subcategoriesPanelList');
    
    // Состояние
    this.isCatalogOpen = false;
    this.isSubcategoriesOpen = false;
    this.categories = [];
    this.subcategories = {};
    this.selectedCategory = null;
    // Храним таймер закрытия, чтобы можно было отменить отложенное закрытие
    this.closeTimeout = null;
    // Флаг для предотвращения закрытия сразу после открытия
    this.isOpening = false;
    this.openTimestamp = 0;
    
    // Флаги загрузки
    this.isLoadingCategories = false;
    this.categoriesLoaded = false;
    this.loadingPromise = null;
    
    // Иконки для категорий
    this.categoryIcons = {
      'electronics': 'fas fa-microchip',
      'toys': 'fas fa-puzzle-piece',
      'clothing': 'fas fa-tshirt',
      'accessories': 'fas fa-gem',
      'appliances': 'fas fa-home',
      'books': 'fas fa-book',
      'sports': 'fas fa-dumbbell',
      'default': 'fas fa-folder'
    };
    
    this.init();
  }
  
  init() {
    this.bindEvents();
    // Загружаем данные асинхронно при инициализации
    this.preloadCategories();
  }
  
  // Предварительная загрузка категорий (мгновенная)
  preloadCategories() {
    // Загружаем категории мгновенно из localStorage
    this.loadCategories();
    this.categoriesLoaded = true;
  }
  
  bindEvents() {
    // Кнопка каталога
    if (this.catalogButton) {
      this.catalogButton.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleCatalog();
      });
    }
    
    // ОТКЛЮЧЕНО: Закрытие по клику вне панели (мешает работе кнопок "Добавить в корзину")
    // Каталог теперь закрывается только по кнопке закрытия или Escape
    // Это гарантирует, что кнопки "Добавить в корзину" будут работать
    // Да, кастыль
    /*
    document.addEventListener('click', (e) => {
      if (this.isCatalogOpen && 
          !this.catalogPanel.contains(e.target) && 
          !this.catalogButton.contains(e.target) &&
          !this.subcategoriesPanel.contains(e.target)) {
        this.closeCatalog();
      }
      
      // Закрытие подкатегорий по клику вне панели
      if (this.isSubcategoriesOpen && 
          !this.subcategoriesPanel.contains(e.target) && 
          !this.catalogPanel.contains(e.target)) {
        this.closeSubcategories();
      }
    });
    */
    
    // Кнопка "Назад" в подкатегориях
    if (this.subcategoriesBack) {
      this.subcategoriesBack.addEventListener('click', () => this.closeSubcategories());
    }
    
    // Закрытие по Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.isSubcategoriesOpen) {
          this.closeSubcategories();
        } else if (this.isCatalogOpen) {
          this.closeCatalog();
        }
      }
    });
    
    // Привязываем обработчик кнопки закрытия с задержкой для обеспечения правильной инициализации
    setTimeout(() => {
      this.bindCloseButton();
    }, 100);
  }
  
  bindCloseButton() {
    // Кнопка закрытия каталога
    const catalogClose = document.getElementById('catalogClose');
    if (catalogClose) {
      // Удаляем существующие обработчики, если они есть
      catalogClose.removeEventListener('click', this.handleCloseClick);
      catalogClose.removeEventListener('touchstart', this.handleCloseTouch);
      
      // Создаем новые обработчики
      this.handleCloseClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.closeCatalog();
      };
      
      this.handleCloseTouch = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.closeCatalog();
      };
      
      // Привязываем обработчики
      catalogClose.addEventListener('click', this.handleCloseClick);
      catalogClose.addEventListener('touchstart', this.handleCloseTouch);
      
    } else {
      // catalogClose is optional (not present on desktop)
    }
  }
  
  // Управление основной панелью каталога
  toggleCatalog() {
    if (this.isCatalogOpen) {
      this.closeCatalog();
    } else {
      this.openCatalog();
    }
  }
  
  async openCatalog() {
    // Если висит отложенное закрытие — отменяем его, иначе панель закроется сразу после открытия
    if (this.closeTimeout) {
      clearTimeout(this.closeTimeout);
      this.closeTimeout = null;
    }
    
    // Устанавливаем флаг открытия для защиты от преждевременного закрытия
    this.isOpening = true;
    this.openTimestamp = Date.now();
    
    this.isCatalogOpen = true;
    document.body.classList.add('catalog-open');
    
    // Блокируем скролл фона
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    
    // Принудительно скрываем футер за границы экрана (переопределяем AOS)
    const footer = document.querySelector('.footer');
    if (footer) {
      footer.style.transform = 'translateY(100vh)';
      footer.style.transition = 'transform 0.4s ease';
    }
    
    // Скрываем contact-island в десктопной версии
    this.hideContactIsland();
    
    // Овальный элемент "Предложения" удален по запросу
    // this.createAndShowOval();
    
    // Показываем панель с анимацией
    this.catalogPanel.classList.add('active');
    
    // Убеждаемся, что данные загружены перед рендерингом
    if (!this.categoriesLoaded || !this.categories || this.categories.length === 0) {
      this.loadCategories();
      this.categoriesLoaded = true;
    }
    
    // Рендерим категории (мгновенно)
    this.renderCategories();
    
    // Живая анимация появления с bounce-эффектом
    setTimeout(() => {
      this.catalogPanel.style.transform = 'translateX(0)';
      this.catalogPanel.style.animation = 'catalogSlideIn 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55)';
    }, 10);
    
    // Снимаем флаг открытия после завершения анимации
    setTimeout(() => {
      this.isOpening = false;
    }, 700); // Чуть больше времени анимации (600ms + запас)
  }
  
  closeCatalog() {
    // Защита от закрытия сразу после открытия (если каталог только что открылся)
    if (this.isOpening || (Date.now() - this.openTimestamp < 500)) {
      return;
    }
    
    this.isCatalogOpen = false;
    
    // Закрываем подкатегории
    this.closeSubcategories();
    
    // Разблокируем скролл фона
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
    
    // Овальный элемент "Предложения" удален по запросу
    // this.hideOval();
    
    // Восстанавливаем футер
    const footer = document.querySelector('.footer');
    if (footer) {
      footer.style.transform = '';
      footer.style.transition = 'transform 0.4s ease';
    }
    
    // Применяем анимацию закрытия
    if (this.catalogPanel) {
      this.catalogPanel.style.animation = 'catalogSlideOut 0.4s cubic-bezier(0.55, 0.085, 0.68, 0.53) forwards';
    }
    
    // Сохраняем таймер, чтобы можно было отменить его при повторном открытии
    this.closeTimeout = setTimeout(() => {
      // Убираем классы
      document.body.classList.remove('catalog-open', 'subcategories-open');
      
      // Скрываем панели и сбрасываем transform
      if (this.catalogPanel) {
        this.catalogPanel.classList.remove('active');
        this.catalogPanel.style.animation = '';
        this.catalogPanel.style.transform = 'translateX(-100%)';
      }
      
      if (this.subcategoriesPanel) {
        this.subcategoriesPanel.classList.remove('active');
      }
      
      // Показываем contact-island в десктопной версии
      this.showContactIsland();
      
      // Сбрасываем состояние
      this.selectedCategory = null;
      this.isOpening = false;
      this.openTimestamp = 0;
      
      // Сбрасываем ссылку на таймер
      this.closeTimeout = null;
    }, 400);
  }
  
  // Управление панелью подкатегорий
  openSubcategories(categoryCode, categoryName) {
    
    // Проверяем, есть ли подкатегории
    const subcategories = this.subcategories[categoryCode];
    if (!subcategories || subcategories.length === 0) {
      return;
    }
    
    // Закрываем подкатегории других категорий, если они открыты
    this.closeSubcategories();
    
    this.selectedCategory = categoryCode;
    this.isSubcategoriesOpen = true;
    
    // Находим элемент категории в DOM
    const categoryElement = this.catalogCategories.querySelector(`[data-category="${categoryCode}"]`);
    if (!categoryElement) {
      console.error('❌ Элемент категории не найден!');
      return;
    }
    
    // Проверяем, не открыты ли уже подкатегории для этой категории
    const existingSubcategories = categoryElement.nextElementSibling;
    if (existingSubcategories && existingSubcategories.classList.contains('subcategories-wrapper')) {
      // Подкатегории уже открыты, просто закрываем их
      this.closeSubcategories();
      return;
    }
    
    // Создаем контейнер для подкатегорий
    const subcategoriesWrapper = document.createElement('div');
    subcategoriesWrapper.className = 'subcategories-wrapper';
    subcategoriesWrapper.setAttribute('data-category', categoryCode);
    
    // Создаем список подкатегорий
    const subcategoriesList = document.createElement('div');
    subcategoriesList.className = 'subcategories-list-inline';
    
    // Рендерим подкатегории
    subcategories.forEach((subcategory) => {
      const subcategoryItem = document.createElement('div');
      subcategoryItem.className = 'subcategory-item-inline';
      subcategoryItem.setAttribute('data-subcategory', subcategory.code);
      subcategoryItem.innerHTML = `
        <div class="subcategory-item__name">${subcategory.name}</div>
      `;
      
      // Обработчик клика на подкатегорию
      subcategoryItem.addEventListener('click', () => {
        this.handleSubcategoryClick(subcategory.code);
      });
      
      subcategoriesList.appendChild(subcategoryItem);
    });
    
    subcategoriesWrapper.appendChild(subcategoriesList);
    
    // Вставляем подкатегории сразу после категории
    categoryElement.parentNode.insertBefore(subcategoriesWrapper, categoryElement.nextSibling);
    
    // Добавляем класс активной категории
    categoryElement.classList.add('active');
    
    // Анимация появления
    setTimeout(() => {
      subcategoriesWrapper.style.opacity = '0';
      subcategoriesWrapper.style.maxHeight = '0';
      subcategoriesWrapper.style.overflow = 'hidden';
      subcategoriesWrapper.style.transition = 'opacity 0.3s ease, max-height 0.3s ease';
      
      requestAnimationFrame(() => {
        subcategoriesWrapper.style.opacity = '1';
        subcategoriesWrapper.style.maxHeight = '500px';
      });
    }, 10);
    
  }
  
  closeSubcategories() {
    
    // Убираем класс активной категории
    if (this.catalogCategories) {
      const activeCategory = this.catalogCategories.querySelector('.catalog-category.active');
      if (activeCategory) {
        activeCategory.classList.remove('active');
      }
    }
    
    // Находим и удаляем все контейнеры подкатегорий
    const subcategoriesWrappers = this.catalogCategories.querySelectorAll('.subcategories-wrapper');
    subcategoriesWrappers.forEach(wrapper => {
      wrapper.style.opacity = '0';
      wrapper.style.maxHeight = '0';
      
      setTimeout(() => {
        wrapper.remove();
      }, 300);
    });
    
    this.isSubcategoriesOpen = false;
    this.selectedCategory = null;
    
  }
  
  // Обеспечиваем загрузку категорий (мгновенная для localStorage)
  ensureCategoriesLoaded() {
    if (this.categoriesLoaded && this.categories && this.categories.length > 0) {
      // Категории уже загружены
      return;
    }
    
    // Загружаем мгновенно из localStorage
    this.loadCategories();
    this.categoriesLoaded = true;
  }
  
  // Загрузка данных (только localStorage, без API)
  loadCategories() {
    
    // Сразу загружаем из localStorage - быстро и надежно
    this.loadCategoriesFromStorage();
    
    // Загружаем подкатегории
    this.loadSubcategories();
    
    // Возвращаем Promise для совместимости
    return Promise.resolve();
  }
  
  // Загрузка категорий из localStorage (мгновенная)
  loadCategoriesFromStorage() {
    const savedCategories = (typeof window.getCatalogStorageArray === 'function')
      ? window.getCatalogStorageArray('categories')
      : (function() {
          try {
            const raw = localStorage.getItem('categories');
            return raw ? JSON.parse(raw) : [];
          } catch (e) { return []; }
        })();

    if (Array.isArray(savedCategories) && savedCategories.length > 0) {
      try {
        this.categories = savedCategories;
      } catch (parseError) {
        console.error('❌ Ошибка парсинга категорий из localStorage:', parseError);
        this.categories = this.getDefaultCategories();
        // Сохраняем дефолтные категории
        localStorage.setItem('categories', JSON.stringify(this.categories));
      }
    } else {
      // Используем дефолтные категории
      this.categories = this.getDefaultCategories();
      
      // Сохраняем дефолтные категории в localStorage
      localStorage.setItem('categories', JSON.stringify(this.categories));
    }
  }
  
  // Загрузка подкатегорий (только localStorage, без API)
  loadSubcategories() {
    
    // Сразу загружаем из localStorage - быстро и надежно
    this.loadSubcategoriesFromStorage();
    
    // Дополнительная проверка и отладка
    Object.keys(this.subcategories).forEach(categoryCode => {
    });
  }
  
  // Загрузка подкатегорий из localStorage (мгновенная)
  loadSubcategoriesFromStorage() {
    const savedSubcategories = (typeof window.getCatalogStorageArray === 'function')
      ? window.getCatalogStorageArray('subcategories')
      : (function() {
          try {
            const raw = localStorage.getItem('subcategories');
            return raw ? JSON.parse(raw) : [];
          } catch (e) { return []; }
        })();

    if (Array.isArray(savedSubcategories) && savedSubcategories.length > 0) {
      try {
        this.subcategories = this.groupSubcategoriesByCategory(savedSubcategories);
      } catch (parseError) {
        console.error('❌ Ошибка парсинга подкатегорий из localStorage:', parseError);
        this.subcategories = this.groupSubcategoriesByCategory(this.getDefaultSubcategories());
        // Сохраняем дефолтные подкатегории
        localStorage.setItem('subcategories', JSON.stringify(this.getDefaultSubcategories()));
      }
    } else {
      // Используем дефолтные подкатегории
      this.subcategories = this.groupSubcategoriesByCategory(this.getDefaultSubcategories());
      
      // Сохраняем дефолтные подкатегории в localStorage
      localStorage.setItem('subcategories', JSON.stringify(this.getDefaultSubcategories()));
    }
  }
  
  groupSubcategoriesByCategory(subcategories) {
    const grouped = {};
    
    subcategories.forEach((sub, index) => {
      // Используем поле parent (код категории) если category_code отсутствует
      const categoryCode = sub.category_code || sub.parent;
      
      if (categoryCode) {
        if (!grouped[categoryCode]) {
          grouped[categoryCode] = [];
        }
        grouped[categoryCode].push(sub);
      } else {
      }
    });
    
    return grouped;
  }
  
  getDefaultCategories() {
    return [
      { id: 1, name: 'Электроника', code: 'electronics', image_url: '/images/electronics.png' },
      { id: 2, name: 'Игрушки', code: 'toys', image_url: '/images/toys.png' },
      { id: 3, name: 'Одежда', code: 'clothing', image_url: '/images/clothes.png' },
      { id: 4, name: 'Аксессуары', code: 'accessories', image_url: '/images/accessories.png' },
      { id: 5, name: 'Бытовая техника', code: 'appliances', image_url: '/images/appliances.png' }
    ];
  }
  
  getDefaultSubcategories() {
    return [
      { id: 1, name: 'Телефоны', code: 'phones', category_code: 'electronics' },
      { id: 2, name: 'Ноутбуки', code: 'laptops', category_code: 'electronics' },
      { id: 3, name: 'Планшеты', code: 'tablets', category_code: 'electronics' },
      { id: 4, name: 'Плюшевые игрушки', code: 'plush', category_code: 'toys' },
      { id: 5, name: 'Конструкторы', code: 'lego', category_code: 'toys' },
      { id: 6, name: 'Футболки', code: 'tshirts', category_code: 'clothing' },
      { id: 7, name: 'Джинсы', code: 'jeans', category_code: 'clothing' },
      { id: 8, name: 'Часы', code: 'watches', category_code: 'accessories' },
      { id: 9, name: 'Сумки', code: 'bags', category_code: 'accessories' }
    ];
  }
  
  // Повторная попытка загрузки (мгновенная)
  retryLoadCategories() {
    this.categoriesLoaded = false;
    this.loadCategories();
    this.categoriesLoaded = true;
    this.renderCategories();
  }
  
  // Рендеринг категорий
  renderCategories() {
    
    if (!this.catalogCategories) {
      console.error('❌ Элемент catalogCategories не найден!');
      return;
    }
    
    if (!this.categories || this.categories.length === 0) {
      this.catalogCategories.innerHTML = `
        <div class="catalog-empty">
          <i class="fas fa-folder-open"></i>
          <p>Категории не найдены</p>
        </div>
      `;
      return;
    }
    
    this.catalogCategories.innerHTML = this.categories.map((category, index) => {
      return `
        <div class="catalog-category" data-category="${category.code}">
          <div class="catalog-category__info">
            <div class="catalog-category__name">${category.name}</div>
          </div>
          <div class="catalog-category__arrow">
            <i class="fas fa-chevron-right"></i>
          </div>
        </div>
      `;
    }).join('');
    
    // Анимация категорий отключена
    
    this.bindCategoryEvents();
  }
  
  renderSubcategories(categoryCode) {
    
    const subcategories = this.subcategories[categoryCode] || [];
    
    if (!this.subcategoriesList) {
      console.error('❌ Элемент subcategoriesList не найден!');
      return;
    }
    
    if (!subcategories.length) {
      this.subcategoriesList.innerHTML = `
        <div class="subcategories-empty">
          <i class="fas fa-tags"></i>
          <p>Подкатегории не найдены</p>
        </div>
      `;
      return;
    }
    
    
    this.subcategoriesList.innerHTML = subcategories.map((subcategory, index) => {
      return `
        <div class="subcategory-item" data-subcategory="${subcategory.code}">
          <div class="subcategory-item__name">${subcategory.name}</div>
        </div>
      `;
    }).join('');
    
    
    // Анимация подкатегорий отключена
    
    this.bindSubcategoryEvents();
  }
  
  // Функция getCategoryIcon удалена, так как иконки больше не используются
  
  // Обработчики событий
  bindCategoryEvents() {
    const categoryItems = this.catalogCategories.querySelectorAll('.catalog-category');
    categoryItems.forEach(item => {
      item.addEventListener('click', () => {
        const categoryCode = item.dataset.category;
        const category = this.categories.find(cat => cat.code === categoryCode);
        if (category) {
          this.handleCategoryClick(categoryCode, category.name);
        }
      });
    });
  }
  
  bindSubcategoryEvents() {
    const subcategoryItems = this.subcategoriesList.querySelectorAll('.subcategory-item');
    subcategoryItems.forEach(item => {
      item.addEventListener('click', () => {
        const subcategoryCode = item.dataset.subcategory;
        this.handleSubcategoryClick(subcategoryCode);
      });
    });
  }
  
  handleCategoryClick(categoryCode, categoryName) {
    
    // Проверяем, есть ли подкатегории
    const subcategories = this.subcategories[categoryCode];
    
    // Дополнительная проверка - ищем по всем возможным полям
    if (!subcategories || subcategories.length === 0) {
      const allSubcategories = Object.values(this.subcategories).flat();
      
      const foundSubcategories = allSubcategories.filter(sub => {
        const matches = sub.category_code === categoryCode || 
                       sub.parent === categoryCode ||
                       sub.parent === categoryName;
        if (matches) {
        }
        return matches;
      });
      
      
      if (foundSubcategories.length > 0) {
        // Временно добавляем найденные подкатегории
        this.subcategories[categoryCode] = foundSubcategories;
        this.openSubcategories(categoryCode, categoryName);
        return;
      }
    }
    
    if (subcategories && subcategories.length > 0) {
      // Показываем подкатегории
      this.openSubcategories(categoryCode, categoryName);
    } else {
      // Сохраняем выбранную категорию и перезагружаем страницу
      localStorage.setItem('selectedCategory', categoryCode);
      localStorage.setItem('selectedSubcategory', ''); // Очищаем подкатегорию
      localStorage.setItem('shouldRestoreSelection', 'true');
      window.location.reload();
    }
  }
  
  handleSubcategoryClick(subcategoryCode) {
    
    // Сохраняем выбранную категорию и подкатегорию, затем перезагружаем страницу
    localStorage.setItem('selectedCategory', this.selectedCategory);
    localStorage.setItem('selectedSubcategory', subcategoryCode);
    localStorage.setItem('shouldRestoreSelection', 'true');
    window.location.reload();
  }
  
  // Фильтрация товаров
  filterProductsByCategory(categoryCode) {
    const event = new CustomEvent('filterProducts', {
      detail: { category: categoryCode, subcategory: null }
    });
    document.dispatchEvent(event);
  }
  
  filterProductsBySubcategory(subcategoryCode) {
    const event = new CustomEvent('filterProducts', {
      detail: { category: this.selectedCategory, subcategory: subcategoryCode }
    });
    document.dispatchEvent(event);
  }
  
  // Управление contact-island в десктопной версии
  hideContactIsland() {
    const contactIsland = document.getElementById('contact-island');
    if (contactIsland) {
      // Добавляем класс для скрытия с анимацией
      contactIsland.classList.add('catalog-hidden');
    }
  }
  
  showContactIsland() {
    const contactIsland = document.getElementById('contact-island');
    if (contactIsland) {
      // Убираем класс скрытия
      contactIsland.classList.remove('catalog-hidden');
    }
  }

  // Управление овальным элементом
  createAndShowOval() {
    // Удаляем существующий овал если есть
    this.hideOval();
    
    // Создаем овальный элемент
    const oval = document.createElement('div');
    oval.className = 'footer-oval';
    oval.id = 'footerOval';
    
    // Добавляем текст
    const text = document.createElement('div');
    text.className = 'footer-oval__text';
    text.textContent = 'Предложения';
    oval.appendChild(text);
    
    // Добавляем интерактивность
    oval.style.cursor = 'pointer';
    oval.addEventListener('click', () => {
      this.showSpecialOffers();
    });
    
    // Добавляем на страницу
    document.body.appendChild(oval);
    
    // Показываем с задержкой после исчезновения футера
    setTimeout(() => {
      oval.classList.add('visible');
      // Добавляем анимацию появления через небольшую задержку
      setTimeout(() => {
        oval.classList.add('appearing');
      }, 50);
    }, 500); // Задержка 500ms после исчезновения футера
  }
  
  hideOval() {
    const oval = document.getElementById('footerOval');
    if (oval) {
      // Сначала убираем анимацию появления
      oval.classList.remove('appearing');
      // Затем плавно скрываем
      setTimeout(() => {
        oval.classList.remove('visible');
        // Удаляем элемент после анимации
        setTimeout(() => {
          if (oval.parentNode) {
            oval.parentNode.removeChild(oval);
          }
        }, 400);
      }, 100);
    }
  }

  // Показ специальных предложений
  showSpecialOffers() {
    // Создаем модальное окно с предложениями
    this.createOffersModal();
  }
  
  // Создание модального окна с предложениями
  createOffersModal() {
    // Удаляем существующее модальное окно если есть
    this.removeOffersModal();
    
    // Создаем overlay
    const overlay = document.createElement('div');
    overlay.className = 'offers-overlay';
    overlay.id = 'offersOverlay';
    
    // Создаем модальное окно
    const modal = document.createElement('div');
    modal.className = 'offers-modal';
    modal.id = 'offersModal';
    
    // Получаем популярные товары из localStorage
    const products = (typeof window.getCatalogStorageArray === 'function')
      ? window.getCatalogStorageArray('products')
      : JSON.parse(localStorage.getItem('products') || '[]');
    const popularProducts = this.getPopularProducts(products);
    
    modal.innerHTML = `
      <div class="offers-modal__header">
        <h2 class="offers-modal__title">
          <i class="fas fa-star"></i>
          Специальные предложения
        </h2>
        <button class="offers-modal__close" id="offersModalClose">
          <i class="fas fa-times"></i>
        </button>
      </div>
      
      <div class="offers-modal__content">
        <div class="offers-grid">
          ${popularProducts.map(product => `
            <div class="offer-card" data-product-id="${product.id}">
              <div class="offer-card__image">
                <img src="${product.image_url || '/images/no-image.png'}" alt="${product.name}" loading="lazy">
                <div class="offer-card__badge">
                  <i class="fas fa-fire"></i>
                  Популярное
                </div>
              </div>
              <div class="offer-card__content">
                <h3 class="offer-card__title">${product.name}</h3>
                <p class="offer-card__description">${product.description || 'Отличное предложение!'}</p>
                <div class="offer-card__price">
                  <span class="offer-card__price-current">${product.price} ₽</span>
                  ${product.original_price && product.original_price > product.price ? 
                    `<span class="offer-card__price-original">${product.original_price} ₽</span>` : ''}
                </div>
                <button class="offer-card__button" onclick="window.catalogManager.addToCartFromOffer(${product.id})">
                  <i class="fas fa-cart-plus"></i>
                  В корзину
                </button>
              </div>
            </div>
          `).join('')}
        </div>
        
        ${popularProducts.length === 0 ? `
          <div class="offers-empty">
            <i class="fas fa-gift"></i>
            <h3>Скоро здесь будут отличные предложения!</h3>
            <p>Мы готовим для вас специальные скидки и акции</p>
          </div>
        ` : ''}
      </div>
      
      <div class="offers-modal__footer">
        <button class="offers-modal__browse" onclick="window.catalogManager.browseAllProducts()">
          <i class="fas fa-th-large"></i>
          Смотреть все товары
        </button>
      </div>
    `;
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    // Анимация появления
    setTimeout(() => {
      overlay.classList.add('active');
      modal.classList.add('active');
    }, 10);
    
    // Обработчики событий
    this.bindOffersModalEvents();
  }
  
  // Удаление модального окна предложений
  removeOffersModal() {
    const overlay = document.getElementById('offersOverlay');
    if (overlay) {
      overlay.remove();
    }
  }
  
  // Получение популярных товаров
  getPopularProducts(products) {
    // Возвращаем первые 6 товаров как "популярные"
    // В реальном приложении здесь была бы логика определения популярности
    return products.slice(0, 6).map(product => ({
      ...product,
      original_price: product.price * 1.2 // Имитируем скидку
    }));
  }
  
  // Привязка обработчиков событий для модального окна
  bindOffersModalEvents() {
    const overlay = document.getElementById('offersOverlay');
    const closeBtn = document.getElementById('offersModalClose');
    
    // Закрытие по кнопке
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeOffersModal());
    }
    
    // Закрытие по клику на overlay
    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          this.closeOffersModal();
        }
      });
    }
    
    // Закрытие по Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.getElementById('offersOverlay')) {
        this.closeOffersModal();
      }
    });
  }
  
  // Закрытие модального окна предложений
  closeOffersModal() {
    const overlay = document.getElementById('offersOverlay');
    const modal = document.getElementById('offersModal');
    
    if (overlay && modal) {
      overlay.classList.remove('active');
      modal.classList.remove('active');
      
      setTimeout(() => {
        this.removeOffersModal();
      }, 300);
    }
  }
  
  // Добавление товара в корзину из предложений
  addToCartFromOffer(productId) {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const product = products.find(p => p.id === productId);
    
    if (product) {
      // Добавляем в корзину
      let cart = JSON.parse(localStorage.getItem('cart') || '[]');
      const existingItem = cart.find(item => item.id === productId);
      
      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cart.push({
          id: product.id,
          name: product.name,
          price: product.price,
          image_url: product.image_url,
          quantity: 1
        });
      }
      
      localStorage.setItem('cart', JSON.stringify(cart));
      
      // Обновляем счетчик корзины
      this.updateCartCounter();
      
      // Показываем уведомление
      this.showNotification(`"${product.name}" добавлен в корзину!`, 'success');
      
      // Скрываем товар из модального окна предложений после добавления в корзину
      const offerCard = document.querySelector(`.offer-card[data-product-id="${productId}"]`);
      if (offerCard) {
        // Добавляем плавную анимацию исчезновения
        offerCard.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        offerCard.style.opacity = '0';
        offerCard.style.transform = 'scale(0.9)';
        
        // Удаляем элемент после анимации
        setTimeout(() => {
          offerCard.remove();
          
          // Проверяем, не пуст ли список предложений
          const offersGrid = document.querySelector('.offers-grid');
          if (offersGrid && offersGrid.children.length === 0) {
            // Если список пуст, показываем сообщение или закрываем модальное окно
            setTimeout(() => {
              this.closeOffersModal();
            }, 300);
          }
        }, 300);
      }
      
      // Закрываем модальное окно (если товар не был скрыт выше)
      // this.closeOffersModal();
    }
  }
  
  // Просмотр всех товаров
  browseAllProducts() {
    this.closeOffersModal();
    // Закрываем каталог чтобы показать все товары
    this.closeCatalog();
    
    // Показываем уведомление
    this.showNotification('Просматривайте все товары на главной странице', 'info');
  }
  
  // Обновление счетчика корзины
  updateCartCounter() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    const cartCounter = document.querySelector('.cart-count');
    if (cartCounter) {
      cartCounter.textContent = totalItems;
    }
  }

  // Уведомления
  showNotification(message, type = 'info') {
    if (typeof showNotification === 'function') {
      showNotification(message, type);
    } else {
    }
  }
  
  // Принудительное обновление подкатегорий из localStorage
  forceReloadSubcategories() {
    const savedSubcategories = localStorage.getItem('subcategories');
    if (savedSubcategories) {
      const rawSubcategories = JSON.parse(savedSubcategories);
      this.subcategories = this.groupSubcategoriesByCategory(rawSubcategories);
      return true;
    } else {
      return false;
    }
  }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
  window.catalogManager = new CatalogManager();
  
  // Восстанавливаем выбранную категорию и подкатегорию после перезагрузки
  const shouldRestore = localStorage.getItem('shouldRestoreSelection') === 'true';
  if (shouldRestore) {
    const selectedCategory = localStorage.getItem('selectedCategory');
    const selectedSubcategory = localStorage.getItem('selectedSubcategory');
    
    if (selectedCategory) {
      // Ждем немного, чтобы каталог успел загрузиться
      setTimeout(() => {
        // Восстанавливаем selectedCategory в CatalogManager перед фильтрацией
        if (window.catalogManager) {
          window.catalogManager.selectedCategory = selectedCategory;
        }
        
        if (selectedSubcategory) {
          // Если есть подкатегория, фильтруем по ней напрямую
          window.catalogManager.filterProductsBySubcategory(selectedSubcategory);
        } else {
          // Если подкатегории нет, фильтруем по категории
          window.catalogManager.filterProductsByCategory(selectedCategory);
        }
        // Очищаем флаг восстановления
        localStorage.removeItem('shouldRestoreSelection');
      }, 500);
    }
  }
  
  // Добавляем глобальные функции для отладки
  window.debugSubcategories = function() {
  };
  
  window.reloadSubcategories = function() {
    if (window.catalogManager) {
      return window.catalogManager.forceReloadSubcategories();
    }
    return false;
  };
});

// Слушаем изменения в localStorage
window.addEventListener('storage', (e) => {
  if (e.key === 'categories' && window.catalogManager) {
    window.catalogManager.loadCategories();
    // Перерендерим категории, если каталог открыт
    if (window.catalogManager.isCatalogOpen) {
      window.catalogManager.renderCategories();
    }
  }
  if (e.key === 'subcategories' && window.catalogManager) {
    window.catalogManager.loadSubcategories();
    // Перерендерим подкатегории, если они открыты
    if (window.catalogManager.isSubcategoriesOpen && window.catalogManager.selectedCategory) {
      // Закрываем старые подкатегории и открываем заново с обновленными данными
      window.catalogManager.closeSubcategories();
      const category = window.catalogManager.categories.find(c => c.code === window.catalogManager.selectedCategory);
      if (category) {
        window.catalogManager.openSubcategories(window.catalogManager.selectedCategory, category.name);
      }
    }
  }
});

// Слушаем сообщения от админ-панели
window.addEventListener('message', function(event) {
  if (event.data.type === 'updateCategories' && window.catalogManager) {
    localStorage.setItem('categories', JSON.stringify(event.data.categories));
    window.catalogManager.loadCategories();
    if (window.catalogManager.isCatalogOpen) {
      window.catalogManager.renderCategories();
    }
  } else if (event.data.type === 'updateSubcategories' && window.catalogManager) {
    localStorage.setItem('subcategories', JSON.stringify(event.data.subcategories));
    window.catalogManager.loadSubcategories();
    if (window.catalogManager.isSubcategoriesOpen && window.catalogManager.selectedCategory) {
      // Закрываем старые подкатегории и открываем заново с обновленными данными
      window.catalogManager.closeSubcategories();
      const category = window.catalogManager.categories.find(c => c.code === window.catalogManager.selectedCategory);
      if (category) {
        window.catalogManager.openSubcategories(window.catalogManager.selectedCategory, category.name);
      }
    }
  }
});

// Слушаем события синхронизации от MobileSync
document.addEventListener('mobileCategoriesUpdated', function(event) {
  if (window.catalogManager) {
    window.catalogManager.categories = event.detail.categories;
    window.catalogManager.categoriesLoaded = true;
    // Принудительно перерендерим категории, если каталог открыт
    if (window.catalogManager.isCatalogOpen) {
      window.catalogManager.renderCategories();
    }
  }
});

document.addEventListener('mobileSubcategoriesUpdated', function(event) {
  if (window.catalogManager) {
    window.catalogManager.subcategories = window.catalogManager.groupSubcategoriesByCategory(event.detail.subcategories);
    if (window.catalogManager.isSubcategoriesOpen && window.catalogManager.selectedCategory) {
      // Закрываем старые подкатегории и открываем заново с обновленными данными
      window.catalogManager.closeSubcategories();
      const category = window.catalogManager.categories.find(c => c.code === window.catalogManager.selectedCategory);
      if (category) {
        window.catalogManager.openSubcategories(window.catalogManager.selectedCategory, category.name);
      }
    }
  }
});

// Добавляем CSS для пустых состояний и управления contact-island
const style = document.createElement('style');
style.textContent = `
  .catalog-empty,
  .subcategories-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px 20px;
    text-align: center;
    color: var(--text-secondary);
  }
  
  .catalog-empty i,
  .subcategories-empty i {
    font-size: 48px;
    margin-bottom: 15px;
    opacity: 0.5;
  }
  
  .catalog-empty p,
  .subcategories-empty p {
    font-size: 16px;
    margin: 0;
  }
  
  /* Элегантное скрытие contact-island при открытии каталога */
  .contact-island.catalog-hidden {
    opacity: 0;
    transform: translate(-50%, 20px) scale(0.95);
    pointer-events: none;
    transition: opacity 0.3s ease, transform 0.3s ease;
  }
  
  /* Плавное появление contact-island при закрытии каталога */
  .contact-island:not(.catalog-hidden) {
    opacity: 1;
    transform: translate(-50%, 0) scale(1);
    pointer-events: auto;
    transition: opacity 0.4s ease, transform 0.4s ease;
  }
  
  /* Стили для модального окна предложений */
  .offers-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(4px);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.3s ease;
  }
  
  .offers-overlay.active {
    opacity: 1;
  }
  
  .offers-modal {
    background: var(--bg-primary, #ffffff);
    border-radius: 20px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    max-width: 90vw;
    max-height: 90vh;
    width: 800px;
    overflow: hidden;
    transform: scale(0.9) translateY(20px);
    transition: transform 0.3s ease;
  }
  
  .offers-modal.active {
    transform: scale(1) translateY(0);
  }
  
  .offers-modal__header {
    padding: 24px 30px;
    border-bottom: 1px solid var(--border-color, #e0e0e0);
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: linear-gradient(135deg, #f8f9fa, #e9ecef);
  }
  
  .offers-modal__title {
    margin: 0;
    font-size: 24px;
    font-weight: 700;
    color: var(--text-primary, #333);
    display: flex;
    align-items: center;
    gap: 12px;
  }
  
  .offers-modal__title i {
    color: #ffc107;
    font-size: 28px;
  }
  
  .offers-modal__close {
    background: none;
    border: none;
    font-size: 24px;
    color: var(--text-secondary, #666);
    cursor: pointer;
    padding: 8px;
    border-radius: 50%;
    transition: all 0.2s ease;
  }
  
  .offers-modal__close:hover {
    background: rgba(0, 0, 0, 0.1);
    color: var(--text-primary, #333);
  }
  
  .offers-modal__content {
    padding: 30px;
    max-height: 60vh;
    overflow-y: auto;
  }
  
  .offers-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 20px;
    margin-bottom: 20px;
  }
  
  .offer-card {
    background: var(--bg-primary, #ffffff);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
    transition: transform 0.3s ease, box-shadow 0.3s ease;
    border: 1px solid var(--border-color, #e0e0e0);
  }
  
  .offer-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
  }
  
  .offer-card__image {
    position: relative;
    height: 180px;
    overflow: hidden;
  }
  
  .offer-card__image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s ease;
  }
  
  .offer-card:hover .offer-card__image img {
    transform: scale(1.05);
  }
  
  .offer-card__badge {
    position: absolute;
    top: 12px;
    right: 12px;
    background: linear-gradient(135deg, #ff6b6b, #ff8e53);
    color: white;
    padding: 6px 12px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 4px;
    box-shadow: 0 2px 8px rgba(255, 107, 107, 0.3);
  }
  
  .offer-card__badge i {
    font-size: 14px;
  }
  
  .offer-card__content {
    padding: 20px;
  }
  
  .offer-card__title {
    margin: 0 0 8px 0;
    font-size: 18px;
    font-weight: 600;
    color: var(--text-primary, #333);
    line-height: 1.3;
  }
  
  .offer-card__description {
    margin: 0 0 16px 0;
    font-size: 14px;
    color: var(--text-secondary, #666);
    line-height: 1.4;
  }
  
  .offer-card__price {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
  }
  
  .offer-card__price-current {
    font-size: 20px;
    font-weight: 700;
    color: var(--accent-primary, #007bff);
  }
  
  .offer-card__price-original {
    font-size: 16px;
    color: var(--text-secondary, #666);
    text-decoration: line-through;
  }
  
  .offer-card__button {
    width: 100%;
    background: linear-gradient(135deg, var(--accent-primary, #007bff), var(--accent-secondary, #0056b3));
    color: white;
    border: none;
    padding: 12px 20px;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  
  .offer-card__button:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(0, 123, 255, 0.3);
  }
  
  .offer-card__button:active {
    transform: translateY(0);
  }
  
  .offers-empty {
    text-align: center;
    padding: 60px 20px;
    color: var(--text-secondary, #666);
  }
  
  .offers-empty i {
    font-size: 64px;
    color: var(--accent-primary, #007bff);
    margin-bottom: 20px;
  }
  
  .offers-empty h3 {
    margin: 0 0 12px 0;
    font-size: 24px;
    color: var(--text-primary, #333);
  }
  
  .offers-empty p {
    margin: 0;
    font-size: 16px;
  }
  
  .offers-modal__footer {
    padding: 20px 30px;
    border-top: 1px solid var(--border-color, #e0e0e0);
    background: var(--bg-secondary, #f8f9fa);
    display: flex;
    justify-content: center;
  }
  
  .offers-modal__browse {
    background: linear-gradient(135deg, #28a745, #20c997);
    color: white;
    border: none;
    padding: 14px 28px;
    border-radius: 12px;
    font-size: 16px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  
  .offers-modal__browse:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(40, 167, 69, 0.3);
  }
  
  /* Адаптивность */
  @media (max-width: 768px) {
    .offers-modal {
      width: 95vw;
      margin: 20px;
    }
    
    .offers-modal__header {
      padding: 20px;
    }
    
    .offers-modal__content {
      padding: 20px;
    }
    
    .offers-grid {
      grid-template-columns: 1fr;
      gap: 16px;
    }
    
    .offers-modal__footer {
      padding: 16px 20px;
    }
  }
  
  /* Стили для подкатегорий, отображаемых под категорией */
  .subcategories-wrapper {
    width: 100%;
    background: var(--bg-secondary, #f8f9fa);
    border-left: 4px solid var(--accent-primary, #007bff);
    margin: 0;
    padding: 0;
    overflow: hidden;
    transition: opacity 0.3s ease, max-height 0.3s ease;
  }
  
  .subcategories-list-inline {
    padding: 10px 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  .subcategory-item-inline {
    display: flex;
    align-items: center;
    padding: 12px 25px 12px 60px;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
    position: relative;
    background: transparent;
    border-left: 3px solid transparent;
  }
  
  .subcategory-item-inline:hover {
    background: rgba(0, 123, 255, 0.05);
    border-left-color: var(--accent-primary, #007bff);
    transform: translateX(5px);
  }
  
  /* Иконки подкатегорий удалены по запросу */
  
  .subcategory-item-inline .subcategory-item__name {
    font-size: 14px;
    font-weight: 500;
    color: var(--text-primary, #333);
    transition: color 0.3s ease;
  }
  
  .subcategory-item-inline:hover .subcategory-item__name {
    color: var(--accent-primary, #007bff);
  }
  
  .catalog-category.active {
    background: rgba(0, 123, 255, 0.05);
    border-left: 4px solid var(--accent-primary, #007bff);
  }
  
  .catalog-category.active .catalog-category__name {
    color: var(--accent-primary, #007bff);
    font-weight: 600;
  }
`;
document.head.appendChild(style);
