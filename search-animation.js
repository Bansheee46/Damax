// Скрипт для плавной анимации поля поиска
document.addEventListener('DOMContentLoaded', function() {
  const searchInput = document.querySelector('.search-bar__input');
  const searchBar = document.querySelector('.search-bar');
  const island = document.querySelector('.island');
  const searchOptionItems = document.querySelectorAll('.search-option');
  const searchOptionsContainer = document.querySelector('.search-options-container');
  
  // Функция для проверки видимости элемента в окне просмотра
  function isInViewport(element) {
    const rect = element.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
  }
  
  // Функция для анимации появления кнопок поиска
  function animateSearchOptions() {
    if (!searchOptionsContainer) return;
    
    searchOptionItems.forEach((option, index) => {
      // Добавляем небольшую задержку для каждой кнопки
      setTimeout(() => {
        option.style.opacity = '0';
        option.style.transform = 'translateY(20px)';
        
        // Анимируем появление
        setTimeout(() => {
          option.style.transition = 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
          option.style.opacity = '1';
          option.style.transform = 'translateY(0)';
        }, 50);
      }, index * 100);
    });
  }
  
  // Вызываем анимацию при загрузке страницы
  animateSearchOptions();
  
  if (searchInput && searchBar && island) {
    // Добавляем обработчики событий для фокуса и потери фокуса
    searchInput.addEventListener('focus', function() {
      // Добавляем класс для анимации
      searchBar.classList.add('search-bar--expanded');
      island.classList.add('island--search-expanded');
      
      // Запускаем анимацию через CSS-переменные
      document.documentElement.style.setProperty('--search-animation', 'running');
      searchInput.style.setProperty('--search-width', '250px');
    });
    
    searchInput.addEventListener('blur', function() {
      // Если поле не пустое, не сворачиваем поиск
      if (this.value.trim() !== '') {
        return;
      }
      
      // Удаляем класс для анимации
      searchBar.classList.remove('search-bar--expanded');
      island.classList.remove('island--search-expanded');
      
      // Запускаем анимацию через CSS-переменные
      document.documentElement.style.setProperty('--search-animation', 'running');
      searchInput.style.setProperty('--search-width', '200px');
    });
    
    // Обработчики для кнопок поиска
    if (searchOptionItems && searchOptionItems.length > 0) {
      let activeOption = null;
      
      searchOptionItems.forEach(option => {
        option.addEventListener('click', function(e) {
          e.preventDefault();
          e.stopPropagation();
          
          // Удаляем активный класс у всех кнопок
          searchOptionItems.forEach(opt => opt.classList.remove('option-active'));
          
          // Добавляем активный класс текущей кнопке
          this.classList.add('option-active');
          activeOption = this;
          
          // Получаем тип поиска из атрибута
          const searchType = this.getAttribute('data-search-type');
          const currentValue = searchInput.value.trim().replace(/^(название:|артикул:|категория:)\s*/, '');
          
          // Устанавливаем префикс в зависимости от типа поиска
          switch (searchType) {
            case 'name':
              searchInput.value = `название: ${currentValue}`;
              searchInput.setAttribute('placeholder', 'Поиск по названию...');
              break;
            case 'sku':
              searchInput.value = `артикул: ${currentValue}`;
              searchInput.setAttribute('placeholder', 'Поиск по артикулу...');
              break;
            case 'category':
              searchInput.value = `категория: ${currentValue}`;
              searchInput.setAttribute('placeholder', 'Поиск по категории...');
              break;
          }
          
          // Добавляем эффект пульсации
          this.classList.add('pulse-effect');
          setTimeout(() => {
            this.classList.remove('pulse-effect');
          }, 500);
          
          // Фокусируемся на поле ввода
          searchInput.focus();
          
          // Запускаем поиск
          const event = new Event('input', { bubbles: true });
          searchInput.dispatchEvent(event);
        });
      });
    }
    
    // Добавляем прямой обработчик поиска
    searchInput.addEventListener('input', function() {
      const query = this.value.trim();
      
      // Используем новый модуль поиска, если доступен
      if (window.searchProductsOnPage) {
        // Обрабатываем префиксы для активации кнопок
        let searchType = 'all';
        if (query.toLowerCase().startsWith('название:')) {
          searchType = 'name';
          const nameOption = document.querySelector('.search-option[data-search-type="name"]');
          if (nameOption && !nameOption.classList.contains('option-active')) {
            document.querySelectorAll('.search-option').forEach(opt => opt.classList.remove('option-active'));
            nameOption.classList.add('option-active');
          }
        } else if (query.toLowerCase().startsWith('артикул:')) {
          searchType = 'sku';
          const skuOption = document.querySelector('.search-option[data-search-type="sku"]');
          if (skuOption && !skuOption.classList.contains('option-active')) {
            document.querySelectorAll('.search-option').forEach(opt => opt.classList.remove('option-active'));
            skuOption.classList.add('option-active');
          }
        } else if (query.toLowerCase().startsWith('категория:')) {
          searchType = 'category';
          const categoryOption = document.querySelector('.search-option[data-search-type="category"]');
          if (categoryOption && !categoryOption.classList.contains('option-active')) {
            document.querySelectorAll('.search-option').forEach(opt => opt.classList.remove('option-active'));
            categoryOption.classList.add('option-active');
          }
        }
        
        // Вызываем функцию поиска
        window.searchProductsOnPage(query);
      } else if (typeof window.handleSearchInput === 'function') {
        // Fallback на старую функцию, если новая недоступна
        window.handleSearchInput.call(this);
      } else {
        // Простая реализация поиска как последний резерв
        const queryLower = query.toLowerCase();
        if (query.length === 0) {
          if (window.showAllProductsOnPage) {
            window.showAllProductsOnPage();
          } else {
            document.querySelectorAll('.product-card').forEach(card => {
              card.style.display = '';
            });
          }
          return;
        }
        
        // Простой поиск по всем полям
        document.querySelectorAll('.product-card').forEach(card => {
          const title = (card.querySelector('.product-card__title')?.textContent || '').toLowerCase();
          const sku = (card.getAttribute('data-sku') || card.querySelector('.product-card__sku')?.textContent || '').toLowerCase();
          const category = (card.getAttribute('data-category') || '').toLowerCase();
          const matches = title.includes(queryLower) || sku.includes(queryLower) || category.includes(queryLower);
          
          if (matches) {
            card.style.display = '';
            card.classList.add('search-highlight');
            setTimeout(() => {
              card.classList.remove('search-highlight');
            }, 1500);
          } else {
            card.style.display = 'none';
          }
        });
      }
    });
    
    // Закрываем опции поиска при клике вне поля поиска
    document.addEventListener('click', function(e) {
      if (!searchBar.contains(e.target)) {
        searchInput.blur();
      }
    });
  }
}); 