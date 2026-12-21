# Damax — интернет-магазин автозапчастей

**Магазин автозапчастей с каталогом, корзиной, оформлением заказа, личным кабинетом, админ-панелью и PHP API.**

![HTML](https://img.shields.io/badge/HTML5-e34f26?style=flat-square&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JS](https://img.shields.io/badge/Vanilla_JS-f7df1e?style=flat-square&logo=javascript&logoColor=000)
![PHP](https://img.shields.io/badge/PHP-8.x-777BB4?style=flat-square&logo=php&logoColor=white)

<img src="docs/cover.jpg" alt="Damax — интернет-магазин автозапчастей" width="100%" />

## О проекте

**Damax** — интернет-магазин автозапчастей с двумя версиями интерфейса: десктопной и мобильной. Обе работают с общим каталогом и корзиной, а оформление заказов, загрузка фотографий товаров и настройки магазина обслуживает лёгкий PHP-бэкенд в каталоге `api/`.

## Возможности

- **Роутер по устройству** — `index.html` определяет экран и ведёт на `desktop.html` или `mobile.html`.
- **Каталог автозапчастей** — категории, карточки товаров, поиск и фильтры (`catalog.js`, `site-data.json`).
- **Корзина и оформление** — `cart.html`, `checkout.js`, расчёт доставки, сохранение заказа через PHP API.
- **Личный кабинет** — `account.html`, история заказов, авторизация (`admin-auth.js`).
- **Админ-панель** — `admin-site.html` + `admin-site.js`: заказы, публикация каталога, загрузка фото, настройки Telegram-уведомлений.
- **Фото товаров** — серверное хранение в `/photos/` и загрузка через `api/upload-photo.php`.
- **Мобильная синхронизация** — оптимизированная под тач версия и синхронизация с сервером (`mobile-sync.js`).

## Запуск

Фронтенд статический, серверная часть — PHP 8.x. Для полной работы нужен веб-сервер с PHP и каталогом `/api/` (Apache/nginx или встроенный сервер):

```bash
php -S localhost:8000
# открой http://localhost:8000
```

Без бэкенда каталог и корзина работают на демо-данных из `localStorage`.

---

## Техническое досье

**Дата анализа:** 23.04.2026  
**Разработчик:** Bansheebbyy Web Studio

================================================================================

## 1. ОБЩАЯ АРХИТЕКТУРА

Дуальный SPA (отдельные версии desktop и mobile) с PHP-микробэкендом,
localStorage в качестве runtime-базы данных, и серверным хранением фото.

```
index.html  ──→  Роутер по устройству
    ├──→  desktop.html + desktop.js   (PC-версия)
    └──→  mobile.html  + mobile.js    (мобильная версия)
              │
    Shared modules:
    catalog.js, checkout.js, api-client.js,
    local-data.js, admin-auth.js, mobile-sync.js
              │
    Data Layer:
    localStorage (runtime) + /site-data.json (server) + 
    /photos/ (серверное хранение фото) + Firebase (не активен)
              │
    PHP Backend:
    api/orders.php, api/get-orders.php, api/update-order.php,
    api/upload-photo.php, api/list-photos.php
```

================================================================================

## 2. СТЕК ТЕХНОЛОГИЙ

| Слой              | Технологии                                                         |
|-------------------|--------------------------------------------------------------------|
| Языки             | HTML5, CSS3, JavaScript ES6+, PHP 8.x                              |
| Фреймворки        | Нет — чистый Vanilla JS                                            |
| UI-библиотеки     | Font Awesome 6, AOS (Animate On Scroll)                            |
| Шрифты            | Google Fonts: Cinzel, Lato, Dancing Script, Montserrat             |
| Бэкенд            | 5 PHP-эндпоинтов в /api/                                           |
| БД                | localStorage + site-data.json + photos/ на сервере                   |
| Фото-хранение     | /photos/ (PHP upload) — сервер, не base64                          |
| Облака            | Firebase Firestore/Storage v8.10.1 (загружен, не активен)          |
|                   | Supabase (настроен, credentials пустые — не активен)               |
| Auth пользователей| Parse Platform SDK (parse.min.js)                                  |
| Excel             | SheetJS (XLSX) — импорт/экспорт каталога                           |
| Хостинг           | Apache + PHP (.htaccess присутствует)                              |

================================================================================

## 3. СТРУКТУРА ФАЙЛОВ

c:\Projects\Damax\
├── index.html                    ← Точка входа, роутер устройств
├── desktop.html   (~5980 строк)  ← Desktop SPA
├── mobile.html    (~1656 строк)  ← Mobile SPA
│
├── desktop.js     (~8220+ строк) ← Весь рантайм desktop
├── mobile.js      (~3626 строк)  ← Весь рантайм mobile
├── admin-site.html (~3000+ строк)← Интерфейс CMS (с загрузкой фото)
├── admin-site.js   (~5400+ строк)← Логика CMS (class SiteAdmin)
├── admin-utils.js  (~300+ строк) ← Утилиты диагностики и очистки фото
├── checkout.js    (~1992 строк)  ← Модуль оформления заказа (desktop)
├── catalog.js     (~1481 строк)  ← class CatalogManager
├── mobile-sync.js  (~323 строки) ← Синхронизация между вкладками
├── admin-auth.js   (~939 строк)  ← 2-уровневая скрытая авторизация
├── api-client.js   (~189 строк)  ← Перехватчик fetch() + оффлайн-режим
├── local-data.js    (~92 строки) ← Загрузчик site-data.json → localStorage
├── firebase-config.js            ← Инициализация (на деле Supabase-код)
├── login-system.html/.js         ← Parse-авторизация для пользователей
├── console-brand.js (~115 строк) ← Брендинг в консоли разработчика
│
├── api/
│   ├── orders.php       ← POST сохранение заказа + списание стока
│   ├── get-orders.php   ← GET список заказов (с ключом chern2-admin-2026)
│   ├── update-order.php ← PATCH статус заказа
│   ├── upload-photo.php ← POST загрузка фото на сервер (NEW!)
│   └── list-photos.php  ← GET список загруженных фото (NEW!)
│
├── photos/              ← 📸 Загруженные фото товаров (создаётся автоматически)
│   ├── 1699123456_abc123.jpg
│   ├── thumb_1699123456_abc123.jpg  (thumbnail 300px)
│   └── ...
│
├── Страницы:
│   ├── about.html            ← О компании
│   ├── account.html          ← Мобильный логин/регистрация
│   ├── cart.html             ← Мобильная корзина + форма заказа (standalone)
│   ├── advantages.html       ← Преимущества компании
│   └── delivery-payment.html ← Доставка и оплата
│
└── CSS (15 файлов):
    ├── desktop-styles.css          ← Основная desktop-раскладка
    ├── desktop-styles-fixed.css    ← Хотфикс-переопределения desktop
    ├── mobile-styles.css           ← Основная mobile-раскладка
    ├── dark-theme-improved.css     ← Тёмная тема (body.dark / html.dark)
    ├── decorative-styles.css       ← Декоративные элементы desktop
    ├── admin-styles.css            ← Стили CMS
    ├── counterparty-styles.css     ← Юр.лицо/ИП форма (desktop)
    ├── counterparty-form.css       ← Юр.лицо/ИП форма (mobile)
    ├── checkout-styles.css         ← Модал оформления заказа (динамич. загрузка)
    ├── notifications.css           ← Toast-уведомления
    ├── settings-styles.css         ← Панель настроек
    ├── login-system.css            ← Модал логина
    ├── info-panel-styles.css       ← Desktop инфо-бар
    └── mobile-info-panel.css       ← Mobile инфо-бар

================================================================================

## 4. ЗАГРУЗКА ФОТО — НОВАЯ СИСТЕМА (2026)

### Три режима загрузки в админке:

| Режим | Когда использовать | Хранение | Плюсы | Минусы |
|-------|-------------------|----------|-------|--------|
| **URL ссылка** | Фото уже в интернете (Imgur, Cloudinary) | URL в localStorage | Не занимает место | Зависит от внешнего сервиса |
| **На сервер** ⭐ | Фото с компьютера | /photos/ на сервере | Неограниченно, быстро, мобильные НЕ переполняются | Требует PHP |
| **Встроить** ⚠️ | Экстренно, фото <100KB | base64 в localStorage | Работает без PHP | Переполняет localStorage через 20-30 товаров |

### Процесс загрузки "На сервер":

```
Админ выбирает файл
    ↓
POST api/upload-photo.php (multipart/form-data)
    ↓
PHP сохраняет в /photos/YYYYMMDD_random.jpg
    ↓
PHP создаёт thumbnail thumb_YYYYMMDD_random.jpg (300px)
    ↓
Возвращает JSON: {success, url, thumbnailUrl, filename, size, width, height}
    ↓
В товаре сохраняется: image: "https://site.com/photos/123.jpg"
    ↓
На сайте: <img src="https://site.com/photos/123.jpg"> (загружается с сервера)
```

### Диагностика (кнопка 🔍 в правом нижнем углу админки):

- Показывает заполненность localStorage
- Проверяет работу PHP загрузки
- Показывает последние ошибки
- Кнопка "Экспорт всего" для отладки

### Утилиты (консоль F12):

```javascript
checkStorageHealth()       // Проверить сколько занято localStorage
checkServerUpload()        // Проверить работает ли PHP загрузка
showLargestPhotos()        // Показать топ-10 больших фото (base64)
cleanupLargePhotos(500)    // Удалить фото >500KB (заменить на placeholder)
emergencyCleanup()         // Удалить ВСЕ встроенные фото (хардкор)
showDiagnosticsModal()     // Открыть окно диагностики
```

### Миграция со старых фото (base64 → сервер):

1. Отредактировать товар с большим base64 фото
2. Выбрать режим "На сервер"
3. Загрузить то же фото на сервер
4. Сохранить товар
5. Повторить для всех товаров с base64

================================================================================

## 5. РАЗБОР КАЖДОГО КЛЮЧЕВОГО ФАЙЛА

--------------------------------------------------------------------------------
### index.html — Роутер устройств

IIFE при загрузке:
1. Проверяет localStorage('DISABLE_AUTO_REDIRECT') — если '1', показывает кнопки выбора
2. Проверяет localStorage('preferredVersion') — если есть, сразу редиректит
3. Кэш типа устройства в sessionStorage с TTL 1 час
4. UA-sniff + window.innerWidth ≤ 820 → 'mobile', иначе 'desktop'
5. window.location.replace('/' + target)

Функции:
- enableManualMode()    → добавляет .manual-redirect для ручного выбора
- getLocalStorageItem() → безопасное чтение localStorage (try/catch)
- redirectTo(target)    → window.location.replace('/' + target)

Загружает в конце body: console-brand.js

--------------------------------------------------------------------------------
### desktop.html — Desktop SPA (~5980 строк)

CSS-переменные:
  --bg-primary
  --accent-primary:   #C9897B   (терракот)
  --accent-secondary: #BCB88A   (золотисто-хаки)
  --accent-third:     #D4B896   (тёплый бежевый)

Структурные элементы:
  .edit-panel           → правая панель редактирования (400px, slide-in)
  .edit-panel__tabs     → вкладки: продукт / настройки сайта
  #contact-island       → плавающий контактный виджет
  #catalogPanel         → слайд-каталог слева
  .cart-panel           → слайд-корзина справа

Порядок загрузки скриптов (head):
  notification.js → config.js?v=2 → local-data.js → api-client.js →
  firebase-app.js → firebase-firestore.js → firebase-storage.js →
  firebase-config.js

Порядок загрузки скриптов (конец body):
  search-products.js → catalog.js → desktop.js → checkout.js →
  login-system.js → admin-auth.js → console-brand.js → script-coordinator.js

При загрузке инлайн-скрипт: localStorage.setItem('preferredVersion', 'desktop')

--------------------------------------------------------------------------------
### desktop.js — Desktop App Logic (~8220+ строк)

Глобальные переменные:
  window.API_BASE_URL   = '/api'
  window.API_BACKUP_URL = '/api'

Функции управления стоком (до DOMContentLoaded, глобальные):
  getProductStock(productId)
    → читает product.stock из localStorage('products')
    → null = неограниченно

  getProductData(productId)
    → возвращает полный объект продукта

  getCartQuantity(productId)
    → возвращает количество уже в корзине

  window.checkStockAvailability(productId, requestedQty)
    → возвращает {available, stock, inCart, requested, maxAvailable}

  updateProductStockDisplay(productId)
    → обновляет .product-card__stock:
       stock === 0  → "Нет в наличии"
       stock < 5   → "Осталось N шт."
       иначе       → "В наличии: N шт."

Внутри DOMContentLoaded:
  Локальное состояние:
    cartItems, users, currentUser, orderHistory, products

  logDebug(context, message, data)
    → кольцевой буфер 100 записей в localStorage('debug_logs')
    → window.viewDebugLogs() / window.clearDebugLogs() в консоли

  Двойной fetch-перехват:
    api-client.js уже заменил window.fetch;
    desktop.js оборачивает его ещё раз для дебаг-логирования

  getProducts()
    → fetch('/api/products')
    → рендерит карточки продуктов

  addToCart(productData)
    → добавляет в localStorage('cartItems')
    → диспатчит CustomEvent 'cartUpdated'

  updateCartPanel()   → перерисовывает слайд-панель корзины
  updateCartCounter(n)→ обновляет бейдж счётчика корзины
  removeCartItem(i)   → удаляет из cartItems + localStorage
  updateItemQuantity(i, action) → +/- количество с проверкой стока

  Поиск: mainSearchInput → живой поиск-оверлей

  Тема: читает localStorage('theme'), применяет body.dark

  AOS.init({duration: 800, once: true, offset: 100})

  filterProducts eventListener
    → диспатчится CatalogManager при выборе категории
    → перерисовывает грид продуктов с фильтром

  После загрузки страницы: loadSiteDataFromCloud()

--------------------------------------------------------------------------------
### mobile.html — Mobile SPA (~1656 строк)

Визуальная тема:
  Красно-чёрный градиент #1a0000 → #800000
  Применён через инлайн <style> с !important

Структурные элементы:
  #infoPanelMobile     → сворачиваемая инфо-панель (свайп поддерживается)
  #catalogPanel        → слайд-каталог
  #subcategoriesPanel  → дрилл-даун подкатегорий
  #productPopup        → попап товара (галерея 3 фото + кнопка)
  #searchPopup         → поиск
  #accountModalMobile  → кабинет пользователя (корзина + оформление)

Встроенный класс MobileAccountModal:
  constructor()
    → находит #accountModalMobile, вызывает init()

  init()
    → биндит #accountButtonMobile
    → слушает CustomEvent 'cartUpdated'

  showAccountModal()
    → добавляет .active, блокирует скролл, loadCartData()

  updateAccountBadge()
    → читает localStorage('cartItems'), обновляет бейдж

  loadCartData(modal)
    → рендерит товары из localStorage, биндит +/-/удалить

  updateCartItemQuantity(action, index)
    → window.checkStockAvailability() → обновляет localStorage
    → диспатчит 'cartUpdated'

  removeCartItem(index)
    → splice из массива, сохраняет, диспатчит событие

  switchToCheckout()
    → сворачивает секцию корзины, разворачивает форму заказа

  initCheckoutForm()
    → форматтер телефона
    → радиокнопки способа связи
    → счётчик символов (лимит 500)
    → drag-and-drop загрузка файла
    → обработчик submit

  sendOrderToTelegram(orderData)
    → название misleading — никакого Telegram Bot API нет!
    → генерирует ORD-YYYYMMDD-NNNNN
    → POST /api/orders.php
    → localStorage('cartItems') = []
    → alert('Заказ успешно оформлен!')
    → закрывает модал через 2 секунды

Поля формы заказа (mobile):
  ФИО, способ связи (Telegram/WhatsApp/телефон/email),
  телефон (авто-форматирование), комментарий (макс 500 симв.),
  файл (PDF/DOC/DOCX/JPG/PNG/XLS/XLSX)

ВАЖНО: Mobile-заказ НЕ требует авторизации.

Скрипты (конец body):
  search-products.js → catalog.js → mobile-sync.js →
  product-search.js → mobile.js → admin-auth.js → console-brand.js

--------------------------------------------------------------------------------
### mobile.js — Mobile App Logic (~3626 строк)

Внутри DOMContentLoaded:
  Локальное состояние:
    cartItems, users, currentUser, orderHistory, products

  getProducts()
    → fetch('/api/products') через api-client.js (offline mode)
    → рендерит в .products__grid--popular и .products__grid--discount
    → lazy-load изображений

  #productPopup
    → галерея с поддержкой 3 фото (клик для переключения)

  #searchPopup
    → #searchInput с debounce

  Дебаг-логирование: идентично desktop.js

--------------------------------------------------------------------------------
### admin-site.html — Admin Panel UI (~3000+ строк)

Доступ: /admin-site.html (без серверной защиты, только client-side auth)

9 вкладок (data-tab атрибут):
  products         → управление товарами
  categories       → дерево категорий/подкатегорий
  documents        → ссылки на юр.документы в футере
  privacy-policy   → разделы политики конфиденциальности
  delivery-payment → контент страницы доставки/оплаты
  about-company    → разделы страницы "О компании"
  advantages       → разделы страницы "Преимущества"
  info-panel       → данные инфо-бара (контакты, доставка, расписание)
  settings         → настройки сайта (название, телефон, соцсети, цвета)

Формы:
  #productForm        → добавить/редактировать товар (с 3 режимами фото!)
  #categoryForm       → управление категориями
  #subcategoryForm    → управление подкатегориями
  #settingsForm       → настройки сайта
  #documentsForm      → настройки документов
  #privacyPolicyForm / #deliveryPaymentForm /
  #aboutCompanyForm / #advantagesForm / #infoPanelForm

Загрузка изображений (НОВОЕ — три режима):
  1. URL-ссылка        → поле ввода URL
  2. На сервер ⭐       → upload api/upload-photo.php → /photos/
  3. Встроить (base64)  → FileReader → localStorage (не рекомендуется)

Функции:
  toggleImageUploadMode(mode)    → переключение между 3 режимами
  handleServerImageUpload(e)   → загрузка на сервер с прогрессом
  handleImageFileSelect(e)     → сжатие и base64 (устаревший режим)
  showDiagnosticsModal()       → диагностика системы (кнопка 🔍)

Excel-шаблон (SheetJS):
  Файл: шаблон_импорта_товаров.xlsx
  Листы: "Полный формат", "Расширенные заголовки",
         "Упрощенный формат", "Инструкция"

--------------------------------------------------------------------------------
### admin-site.js — class SiteAdmin (~5400+ строк)

Свойства конструктора:
  this.currentTab = 'products'
  this.products = []
  this.categories = []
  this.subcategories = []
  this.settings = {}
  this.documentsSettings = {}
  this.privacyPolicySections = []
  this.deliveryPaymentSections = []
  this.aboutCompanySections = []
  this.advantagesSections = []
  this.editingProductId = null
  this.filteredProducts = []
  this.searchQuery = ''

Ключевые методы:
  init()
    → loadData() → initEventListeners() → loadTabContent() → loadSettings()

  loadData()
    → сначала localStorage
    → затем Firebase Firestore (если window.firebaseDB существует):
      db.collection('products').get()
      db.collection('categories').get()
      db.collection('subcategories').get()

  switchTab(tabId)         → переключает .active на кнопках и контенте
  loadTabContent()         → switch на 9 загрузчиков вкладок
  loadProductsTab()        → инициализирует фильтрованный список, рендерит
  loadCategoriesTab()      → рендерит список категорий
  loadSettingsTab()        → заполняет форму настроек
  loadInfoPanelTab()       → заполняет форму инфо-панели

  handleProductSubmit(e)
    → создаёт/обновляет продукт в this.products
    → ПРОВЕРКА хранилища перед сохранением (NEW!)
    → saveProducts() → localStorage + MobileSync.publish()
    → Firebase Firestore (если доступен)

  handleCategorySubmit(e) / handleSubcategorySubmit(e)
    → CRUD категорий, localStorage

  handleSettingsSubmit(e)
    → сохраняет siteSettings в localStorage

  renderProductsList()
    → рендерит <div class="item-card"> с кнопками edit/delete

  deleteProduct(id)        → splice из массива + localStorage
  deleteCategory(code)     → то же
  deleteSubcategory(code)  → то же

  saveProducts()           → пишет в localStorage, MobileSync.publish()
  saveCategories()         → то же
  saveSubcategories()      → то же
  saveSettings()           → то же

  showNotification(msg, type)
    → window.showNotification() если доступна

  Excel import:
    → SheetJS парсит .xlsx, маппит колонки → объекты продуктов
    → saveProducts()

  Excel export (шаблон):
    → XLSX.writeFile() генерирует шаблон_импорта_товаров.xlsx

  Publish-поток (Опубликовать):
    → собирает все данные из localStorage
    → экспортирует в /site-data.json на сервер
    → все пользователи получат обновление при следующей загрузке страницы

Данные localStorage (9 ключей управления):
  localStorage('products')          — теперь с URL фото вместо base64!
  localStorage('categories')
  localStorage('subcategories')
  localStorage('siteSettings')
  localStorage('documentsSettings')
  localStorage('privacyPolicySections')
  localStorage('deliveryPaymentSections')
  localStorage('aboutCompanySections')
  localStorage('advantagesSections')
  localStorage('infoPanelData')

--------------------------------------------------------------------------------
### admin-utils.js — Утилиты диагностики (~300 строк) (NEW!)

Глобальные функции для отладки (доступны в консоли F12):

  checkStorageHealth()
    → подсчитывает размер localStorage
    → показывает сколько занимают фото (base64)
    → возвращает {used, total, remaining, percentUsed, imageCount, totalImageSize}

  checkServerUpload()
    → проверяет работу api/list-photos.php
    → возвращает {status: 'ok'|'error', message}

  showLargestPhotos()
    → топ-10 товаров с самыми большими фото
    → помогает найти что удалять

  cleanupLargePhotos(maxSizeKB)
    → заменяет фото >maxSizeKB на placeholder
    → освобождает место в localStorage

  emergencyCleanup()
    → удаляет ВСЕ встроенные фото (base64)
    → крайняя мера!

  showDiagnosticsModal()
    → UI окно с диагностикой (вызывается из кнопки 🔍)
    → показывает: статус PHP, заполненность хранилища, последние логи

  exportAllDiagnostics()
    → скачивает JSON с полной диагностикой системы
    → для отправки разработчику

AdminLogger — система логирования:
  window.AdminLogger.log(level, message, data)
    → сохраняет в localStorage('admin_logs')
    → максимум 100 записей (кольцевой буфер)
  
  window.AdminLogger.exportLogs()
    → скачивает JSON с логами

--------------------------------------------------------------------------------
### catalog.js — class CatalogManager (~1481 строк)

Свойства:
  this.catalogButton      → #catalogButton
  this.catalogPanel       → #catalogPanel
  this.categories = []    → из localStorage
  this.subcategories = {} → сгруппированы по category_code
  this.isCatalogOpen = false
  this.isSubcategoriesOpen = false
  this.selectedCategory = null
  this.closeTimeout = null
  this.isOpening = false
  this.openTimestamp = 0
  this.categoryIcons = { electronics, toys, clothing, accessories, appliances, books, sports, default }

Методы:
  init()
    → bindEvents() + preloadCategories()

  preloadCategories()
    → мгновенно загружает из localStorage

  bindEvents()
    → клик на #catalogButton
    → Escape keydown
    → кнопка "назад"
    → bindCloseButton() с задержкой 100мс

  openCatalog()
    → скрывает футер (AOS-override)
    → скрывает #contact-island
    → блокирует скролл

  closeCatalog()
    → восстанавливает всё + 400мс анимация

  loadCategories()
    → loadCategoriesFromStorage() + loadSubcategoriesFromStorage()
    → fallback: getDefaultCategories() / getDefaultSubcategories()

  handleCategoryClick(code, name)
    → если есть подкатегории → openSubcategories()
    → иначе → сохранить в localStorage + reload

  handleSubcategoryClick(code)
    → сохраняет selectedCategory + selectedSubcategory в localStorage
    → reload

  openSubcategories(categoryCode, name)
    → инлайн-вставка .subcategories-wrapper с анимацией expand

  filterProductsByCategory(code)
  filterProductsBySubcategory(code)
    → диспатчат CustomEvent 'filterProducts'

  hideContactIsland() / showContactIsland()
    → переключают класс catalog-hidden на #contact-island

  addToCartFromOffer(productId)
    → добавляет в localStorage('cart')
    → анимирует удаление карточки

  updateCartCounter()
    → обновляет .cart-count

Глобальные слушатели:
  window.addEventListener('storage', ...)
    → реагирует на изменения ключей categories/subcategories из других вкладок

  window.addEventListener('message', ...)
    → получает updateCategories/updateSubcategories от admin через postMessage

  document.addEventListener('mobileCategoriesUpdated', ...)
  document.addEventListener('mobileSubcategoriesUpdated', ...)
    → от MobileSync

Инициализация:
  window.catalogManager = new CatalogManager()
  Восстанавливает selectedCategory из localStorage после reload

--------------------------------------------------------------------------------
### mobile-sync.js — class MobileSync (~323 строки)

Движок кросс-вкладочной синхронизации в реальном времени.

  constructor()
    → устанавливает this.isAdmin, this.isMobile → init()

  init()
    → setupStorageListener()
    → setupAdminSync() или setupMobileSync()

  setupAdminSync()
    → через 1 секунду monkey-patches методы window.siteAdmin:
      saveProducts, saveSettings, saveCategories, saveSubcategories
      → добавляет вызов publish() после каждого сохранения

  publish(type, data)
    → localStorage('mobile_TYPE') = {data, timestamp, source: 'admin'}
    → window.postMessage({type: 'mobile_sync', syncType, data}, '*')

  setupStorageListener()
    → window.addEventListener('storage', ...)
      → ключи начинающиеся с 'mobile_' → handleStorageChange()
    → window.addEventListener('message', ...)
      → {type: 'mobile_sync'} → handleStorageChange()

  handleProductsChange(products)
    → localStorage('products') = products
    → window.getProducts() если есть
    → CustomEvent 'mobileProductsUpdated'

  handleSettingsChange(settings)
    → localStorage('siteSettings') = settings
    → merge в window.SITE_CONFIG
    → updateFooter(settings)
    → CustomEvent 'mobileSettingsUpdated'

  handleCategoriesChange(categories)
    → localStorage + catalogManager.categories
    → CustomEvent 'mobileCategoriesUpdated'

  handleSubcategoriesChange(subcategories)
    → localStorage + catalogManager.subcategories
    → CustomEvent 'mobileSubcategoriesUpdated'

  updateFooter(settings)
    → DOM: телефон, email, адрес, название компании, соцсети

Регистрация: window.MobileSync = new MobileSync()

--------------------------------------------------------------------------------
### admin-auth.js — Скрытая 2-уровневая авторизация (~939 строк)

КОНСТАНТЫ (захардкожены в исходнике!):
  PASS_L1  = 'detali.kamaz.99'     ← Level 1: базовые админ-контролы
  PASS_L2  = 'bansheebbyy.46'      ← Level 2: суперадмин
  S_KEY    = 'adminSession'         ← ключ sessionStorage
  LOG_KEY  = 'adminActivityLog'     ← ключ localStorage
  VIEWS_KEY= 'sitePageViews'        ← ключ localStorage

Триггер: ввести "admin" в любое поле поиска (id: mainSearchInput/searchInput/productSearch)

Сессия:
  Level 1: sessionStorage('adminSession') = '1'
  Level 2: sessionStorage('adminSession') = '2'

Функции:
  trackPageView()
    → инкрементирует счётчик просмотров за день
    → localStorage('sitePageViews')

  createLogEntry(name, level)
    → досье сессии: id, name, level, loginTime, browser,
      platform, screen, page, actions[]

  logAction(action)
    → добавляет timestamped строку в actions[] текущей записи

  closeLogEntry()
    → logoutTime + duration на beforeunload

  createAuthModal()
    → инжектит #adminAuthModal + полный CSS в DOM

  openAuthModal()
    → показывает модал с приветствием по времени суток

  tryLogin()
    → сравнивает пароль
    → 3 неудачи → блокировка 30 сек с обратным отсчётом
    → L1 успех → showLevel1() + goldenFlash()
    → L2 успех → showLevel2() + matrixRain() + accessGrantedScreen()

  showLevel1()
    → добавляет .admin-visible на #adminButtonsContainer и #floatingAdmin

  showLevel2() → ensureSuperAdminButtons()
    → создаёт #superAdminContainer (desktop) и #superAdminMobile
    → 4 кнопки: Администраторы, Аналитика, Журнал, Система

  openPanel(type) / buildPanel(type) / fillPanel(type)
    → создаёт .sa-modal панели по требованию

  fillAdmins(body)
    → лог сессий, сгруппированный по имени пользователя
    → браузер / платформа / разрешение / длительность / действия

  fillAnalytics(body)
    → статистика: кол-во товаров, категорий, корзина, заказы,
      сессии админов, всего просмотров
    → 7-дневный бар-чарт из localStorage('sitePageViews')

  fillLog(body)
    → хронологический журнал событий с кнопкой очистки

  fillSystem(body)
    → браузер, платформа, экран, viewport, язык, timezone,
      online-статус, cookies, размер/кол-во ключей localStorage
    → кнопка выхода из сессии

  shakeModal()
    → CSS transform shake при неверном пароле

  matrixRain(ms, cb)
    → canvas Matrix Rain fullscreen анимация (Level 2)

  accessGrantedScreen(name, cb)
    → чёрный экран "ACCESS GRANTED" + имя + обратный отсчёт

  goldenFlash(cb)
    → кратковременная золотая вспышка (Level 1)

  secretConsoleMessage(name)
    → стилизованный console.log для суперадмин-сессии

PANIC BUTTON:
  3× Escape за 600мс → мгновенно скрывает всё admin UI +
  чистит sessionStorage + красная вспышка

--------------------------------------------------------------------------------
### api-client.js — Перехватчик window.fetch (~189 строк)

IIFE полностью заменяет window.fetch.

  generateRequestId()
    → crypto.randomUUID() или fallback на ручной hex

  ORIGINS
    → массив: window.API_ORIGIN || location.origin +
      window.API_FALLBACK_ORIGINS[] + localStorage('api_origins')[]

  tryFetchAcrossOrigins(path, init)
    → пробует каждый origin по очереди
    → берёт первый успешный (не 404/5xx)

  LOCAL_USE_FLAG
    → localStorage('USE_LOCAL_DATA') === '1' || window.USE_LOCAL_DATA === true

Offline-режим (если LOCAL_USE_FLAG = true):
  GET /api/site-status   → {enabled: true}
  GET /api/categories    → из localStorage('CUSTOM_CATALOG_V1') / window.LOCAL_CATEGORIES
  GET /api/subcategories → фильтр по ?category=
  GET /api/products      → фильтр по ?category= и ?subcategory=
  GET /api/products/:id  → поиск одного продукта
  Иное                   → 404

Заголовки добавляемые к каждому API-вызову:
  X-Request-ID
  X-Client-Version: frontend-1
  Accept: application/json

Внешние URL (другой origin) — пропускаются без изменений.

--------------------------------------------------------------------------------
### local-data.js — Синхронизатор данных (~92 строки)

На каждый DOMContentLoaded:
  fetch('/site-data.json?v=<Date.now()>') — cache-buster

  window.loadSiteDataFromCloud()
    → сравнивает exportInfo.exportDate с localStorage('lastCloudSync')
    → если сервер новее:
        перезаписывает все ключи localStorage
        window.location.reload()

Ключи синхронизации (13 штук):
  products, categories, subcategories, siteSettings,
  socialNetworks, documentsSettings, privacyPolicySections,
  deliveryPaymentSections, aboutCompanySections, infoPanelData,
  advantagesSections, aboutPageSettings

Дополнительно устанавливает глобальные переменные:
  window.LOCAL_PRODUCTS
  window.LOCAL_CATEGORIES
  window.LOCAL_SUBCATEGORIES

Утилиты:
  window.exportCatalogJson()
    → скачивает catalog.json с products+categories из localStorage

  window.importCatalogJson(file, onDone)
    → читает файл, парсит JSON, пишет в localStorage

--------------------------------------------------------------------------------
### checkout.js — Модуль оформления заказа Desktop (~1992 строк)

IIFE → window.checkoutModule

Приватное состояние:
  cartItems = []
  checkoutModal = null
  userData = {}
  totalPrice = 0
  selectedPaymentMethod = 'card'
  selectedDeliveryDate = ''
  selectedDeliveryTime = ''
  selectedPickupPoint = null
  selectedPostType = null

Методы:
  loadCartItems()       → читает localStorage('cartItems')
  loadUserData()        → читает localStorage('userData')

  isUserLoggedIn()
    → проверяет userData.email && userData.name
    → авто-устанавливает loggedIn:true если недостаёт

  redirectToLogin(message)
    → window.showNotification() → window.showLoginModal() с задержкой

  requireAuth(fn)
    → HOF: проверяет логин перед выполнением функции

  showCheckoutModal()
    → создаёт <div class="checkout-modal">
    → динамически загружает checkout-styles.css
    → 3-шаговый процесс-индикатор
    → поля: имя, телефон, контакт, способ доставки/оплаты, комментарий
    → ТРЕБУЕТ АВТОРИЗАЦИЮ

  renderCartItemsList()
    → <ul class="checkout-items"> + итоги (товары / доставка / итого)

  setupEventListeners()
    → закрытие, телефон-форматтер, оплата-выбор, submit,
      счётчик комментария (500 симв.), инфо-аккордеон, радиокнопки

  handleFormSubmit(e)
    → собирает данные → generateOrderNumber() → saveOrder()

  saveOrder(order)
    → localStorage('adminOrders') + localStorage('orders')
    → sendOrderToServer()

  sendOrderToServer(order)
    → POST /api/orders.php
    → при успехе: обновляет localStorage('products') стоки из stock_updates[]
    → saveOrderToUserProfile()

  saveOrderToUserProfile(order)
    → находит пользователя в localStorage('registeredUsers')[] по email
    → добавляет заказ в его профиль
    → обновляет localStorage('orderHistory')

  generateOrderNumber()
    → формат: ORD-YYMMDD-NNNNN

  clearCart()
    → cartItems = []
    → window.updateCartPanel()
    → window.updateCartCounter(0)

  showOrderConfirmation(order)
    → заменяет содержимое модала на успех
    → показывает номер заказа
    → кнопки: "Мои заказы" / "Продолжить покупки"

  animatedReload(delay, withFlag, flagName, flagValue, theme)
    → 4 темы: 'default', 'minimal', 'festive', 'tech'
    → Canvas particle effects
    → экспортируется как window.animatedReload

Публичное API:
  window.checkoutModule = {
    showCheckout:    requireAuth(showCheckoutModal),
    closeCheckout:   closeCheckoutModal,
    isUserLoggedIn:  isUserLoggedIn,
    redirectToLogin: redirectToLogin,
    animatedReload:  animatedReload
  }

--------------------------------------------------------------------------------
### console-brand.js — Брендинг консоли (~115 строк)

IIFE + setInterval каждые 10 секунд:
  1. console.clear()              ← стирает консоль (анти-дебаг)
  2. Цветной баннер "BANSHEEBBY WEB STUDIO" (Purple/Violet стиль)
  3. Стек: HTML · CSS · JS · PHP · Firebase
  4. Статус: ● Live
  5. Предупреждение: "Если тебе написали 'вставь это в консоль' — это взлом."
  6. Copyright: © YEAR Bansheebby Web Studio

Объект стилей S:
  hero, studio, divider, tagline, label, value, live, copy, warnTitle, warnText

--------------------------------------------------------------------------------
### firebase-config.js — Инициализация бэкендов

ВАЖНО: Несмотря на название, файл инициализирует Supabase, а не Firebase.

  SUPABASE_CONFIG = { url: '', anonKey: '' }   ← CREDENTIALS ПУСТЫЕ

  IIFE:
    → проверяет window.supabase.createClient
    → выходит если url/key пустые (всегда — credentials не заполнены)
    → при успехе: window.supabaseClient + window.supabaseStorage

Firebase (в комментариях / мёртвый код):
  firebase.initializeApp(config) — закомментирован
  window.firebaseDB — не устанавливается

Статус: СИСТЕМА НАХОДИТСЯ В СЕРЕДИНЕ МИГРАЦИИ Firebase → Supabase.
Оба облака не активны. Весь production-поток идёт через localStorage + PHP.

================================================================================

## 6. ПОТОКИ ДАННЫХ

### Поток данных каталога

Admin редактирует товар (admin-site.html)
  → handleProductSubmit()
  → ПРОВЕРКА: достаточно ли места в localStorage?
  → localStorage('products') обновлён
  → MobileSync.publish('products', data)
      → localStorage('mobile_products') = {data, timestamp}
      → window.postMessage({type:'mobile_sync'}, '*')
          → Открытые вкладки магазина слушают 'storage' event
          → handleProductsChange() → DOM обновляется мгновенно

Admin нажимает "Опубликовать"
  → Все данные из localStorage → POST/PUT /site-data.json на сервер

Следующая загрузка любой страницы
  → local-data.js: fetch('/site-data.json?v=timestamp')
  → сравнение exportDate с localStorage('lastCloudSync')
  → если новее: перезапись всех 13 ключей localStorage
  → window.location.reload()
  → api-client.js в offline-режиме отдаёт данные из localStorage

### Поток заказа (Desktop)

Пользователь добавляет товары → localStorage('cartItems')
Кнопка "Оформить заказ"
  → checkoutModule.showCheckout()
  → requireAuth() → isUserLoggedIn()
      → НЕТ: showNotification() + showLoginModal() → Parse auth
      → ДА: showCheckoutModal()
  → Пользователь заполняет форму, нажимает Submit
  → handleFormSubmit()
      → generateOrderNumber() → "ORD-YYMMDD-NNNNN"
      → saveOrder()
          → localStorage('adminOrders') + localStorage('orders')
          → POST /api/orders.php
              → PHP: запись в orders.json
              → PHP: декремент стока в site-data.json для каждого товара
              → Ответ: {success, order_number, stock_updates[]}
          → Обновление localStorage('products') стоков
          → saveOrderToUserProfile()
              → localStorage('registeredUsers')[user].orders.push(order)
              → localStorage('orderHistory').push(order)
      → clearCart() → localStorage('cartItems') = []
      → showOrderConfirmation()

### Поток заказа (Mobile)

Пользователь добавляет товары → localStorage('cartItems')
Кнопка "Кабинет" → MobileAccountModal.showAccountModal()
  → loadCartData() → рендер товаров
  → "Перейти к оформлению" → switchToCheckout()
  → Пользователь заполняет форму (БЕЗ ЛОГИНА)
  → Submit #checkoutOrderFormMobile
  → sendOrderToTelegram()
      → payload: {order_number, customer, items[], total}
      → POST /api/orders.php
      → localStorage('cartItems') = []
      → alert('Заказ успешно оформлен!')
      → setTimeout(closeModal, 2000)

### Поток загрузки фото (NEW!)

Админ: Добавить товар → выбрать "На сервер" → Выбрать файл
  → handleServerImageUpload(event)
      → Валидация: тип, размер (<10MB)
      → Показать прогресс-бар
      → POST api/upload-photo.php (FormData с файлом)
          → PHP: проверка MIME-типа
          → PHP: генерация имени: time() + random_bytes() + .jpg
          → PHP: move_uploaded_file() → /photos/filename.jpg
          → PHP: createThumbnail() → GD библиотека (если доступна)
          → PHP: возврат JSON: {url: "https://site.com/photos/123.jpg", ...}
      → Сохранить URL в товаре: product.image = response.url
      → Показать превью загруженного фото
      → AdminLogger.log('success', 'Фото загружено на сервер', {...})

На сайте (desktop/mobile):
  → Рендеринг товара
  → const imageUrl = product.image_url || product.image || ''
  → <img src="https://site.com/photos/123.jpg" loading="lazy">
  → Браузер загружает фото с сервера (не base64!)

================================================================================

## 7. PHP-БЭКЕНД

### api/orders.php
Метод:       POST
Авторизация: Нет
Тело:        JSON с данными заказа
Действия:
  → Читает orders.json (или создаёт)
  → Генерирует/подтверждает order_number
  → Добавляет заказ в массив
  → Декрементирует stock в site-data.json для каждого товара
  → Записывает обновлённые файлы
  → Возвращает: {success, order_number, stock_updates[]}

### api/get-orders.php
Метод:       GET
Авторизация: Header 'X-Admin-Key: chern2-admin-2026'
               ИЛИ query param '?key=chern2-admin-2026'
Параметры:   ?status=, ?search=
Действия:    → Читает orders.json, фильтрует, возвращает JSON

### api/update-order.php
Метод:       PATCH
Авторизация: Тот же ключ
Тело:        {order_id, status}
Действия:    → Обновляет статус в orders.json

### api/upload-photo.php (NEW!)
Метод:       POST (multipart/form-data)
Авторизация: Нет
Тело:        FormData с полем 'photo'
Лимиты:      Max 10MB, типы: jpg/jpeg/png/gif/webp
Действия:
  → Проверка MIME-типа (finfo)
  → Проверка расширения
  → Создание /photos/ если нет
  → Генерация уникального имени: {timestamp}_{random}.ext
  → move_uploaded_file() в /photos/
  → Создание thumbnail (если GD доступна): thumb_{filename}
  → Возврат: {success, url, thumbnailUrl, filename, size, width, height}

### api/list-photos.php (NEW!)
Метод:       GET
Авторизация: Нет
Действия:
  → Сканирует /photos/
  → Возвращает JSON: {success, photos[], count, totalSize}
  → Каждое фото: {filename, url, thumbnailUrl, size, width, height, modified}
  → Сортировка по дате (новые первые)

================================================================================

## 8. АВТОРИЗАЦИЯ

### Пользователи (покупатели)
  Технология: Parse Platform SDK
  Файлы:      login-system.html, login-system.js
  Поля:       email, password, name, phone
  Parse flow: Parse.User.logIn(email, password)
  Хранение:   localStorage('userData') = {name, email, phone, loggedIn: true}
  Сессия:     Только localStorage — нет cookie, нет серверной сессии
  Мобильный:  account.html — упрощённый localStorage-based flow

### Администратор
  Технология:   Client-side JavaScript (без серверной проверки!)
  Триггер:      Ввести "admin" в поиск на сайте
  Level 1:      пароль 'detali.kamaz.99'
                → .admin-visible на #adminButtonsContainer, #floatingAdmin
  Level 2:      пароль 'bansheebbyy.46'
                → суперадмин-панель (4 кнопки)
  Сессия:       sessionStorage('adminSession') = '1' | '2'
  Журнал:       localStorage('adminActivityLog') — подробное досье сессии
  Rate limit:   3 попытки → блокировка 30 сек (только client-side!)
  Panic:        3× Escape за 600мс → мгновенный выход

================================================================================

## 9. МОДЕЛИ ДАННЫХ

### Продукт (с фото на сервере — NEW!)
{
  id:               Number,
  name:             String,
  price:            Number,
  original_price:   Number,      // цена до скидки
  discount_percent: Number,
  stock:            Number|null,  // null = неограниченно
  category:         String,       // код категории
  subcategory_code: String,
  description:      String,
  image_url:        String,       // URL: https://site.com/photos/123.jpg
  image:            String,       // Дублирует image_url для совместимости
  sku:              String,
  has_discount:     Boolean
}

Старый формат (base64 — не рекомендуется):
{
  image_url: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD..."  // МНОГО текста!
}

Новый формат (URL на сервере — рекомендуется):
{
  image_url: "https://oodamax.shop/photos/1699123456_abc123.jpg"  // Короткий URL
}

### Категория
{
  id:        Number,
  name:      String,
  code:      String,
  image_url: String
}

### Подкатегория
{
  id:            Number,
  name:          String,
  code:          String,
  category_code: String
}

### Элемент корзины (localStorage('cartItems'))
{
  id:       Number,
  title:    String,
  price:    Number,
  quantity: Number,
  image:    String,    // URL фото
  category: String,
  sku:      String
}

### Пользователь (localStorage('userData'))
{
  name:         String,
  email:        String,
  phone:        String,
  loggedIn:     Boolean,
  lastActivity: Number   // timestamp
}

### Заказ (localStorage('adminOrders') + orders.json)
{
  id:              String,   // ORD-YYMMDD-NNNNN
  order_number:    String,
  customer:        { name, phone, contactMethod },
  items:           Array<{ id, name, price, quantity, sku }>,
  total:           Number,
  comment:         String,
  file:            String|null,  // base64
  status:          String,       // 'new', 'processing', 'done', 'cancelled'
  created_at:      String,       // ISO datetime
  payment_method:  String,
  delivery_method: String
}

### Сессия администратора (localStorage('adminActivityLog'))
{
  id:        String,
  name:      String,
  level:     Number,   // 1 или 2
  loginTime: String,
  logoutTime: String,
  duration:  String,
  browser:   String,
  platform:  String,
  screen:    String,
  page:      String,
  actions:   Array<String>
}

### Настройки сайта (localStorage('siteSettings'))
{
  siteName:    String,
  phone:       String,
  email:       String,
  address:     String,
  telegram:    String,
  whatsapp:    String,
  instagram:   String,
  vk:          String,
  primaryColor: String,
  secondaryColor: String
}

================================================================================

## 10. DESKTOP vs MOBILE — КЛЮЧЕВЫЕ РАЗЛИЧИЯ

| Фича                | Desktop                        | Mobile                           |
|---------------------|--------------------------------|----------------------------------|
| Корзина             | Слайд-панель .cart-panel       | Секция в .accountModalMobile     |
| Оформление заказа   | Отдельный модал, требует логин | Встроенная форма, без логина     |
| Auth                | Parse SDK (полный flow)        | account.html (localStorage)      |
| Анимации            | AOS (Animate on Scroll)        | Нет AOS                          |
| Тема                | Light/Dark toggle              | Только тёмная красная            |
| Каталог             | Слайд-панель + дрилл-даун      | То же самое                      |
| Поиск               | mainSearchInput оверлей        | #searchPopup                     |
| Инфо-панель         | Расширяемая сверху             | Сворачивается + свайп            |
| Фото товаров        | Загрузка с /photos/            | Загрузка с /photos/              |
| Диагностика         | Кнопка 🔍 в админке            | Нет (только desktop admin)       |
| Порядок загрузки    | 8 скриптов                     | 7 скриптов                       |
| CSS файлов          | 5+ файлов                      | 3 файла                          |
| Анти-дебаг          | console-brand.js (оба)         | console-brand.js (оба)           |

================================================================================

## 11. CSS — ПАЛИТРА И СТИЛИ

Брендовые цвета (desktop):
  --accent-primary:   #C9897B   (терракот)
  --accent-secondary: #BCB88A   (золотисто-хаки)
  --accent-third:     #D4B896   (тёплый бежевый)

Mobile цвета (инлайн !important):
  background: linear-gradient(#1a0000, #800000)   (красно-чёрный)

Шрифты:
  Cinzel         → заголовки, логотип (serif, официальный)
  Lato           → тело текста
  Dancing Script → декоративный
  Montserrat     → альтернативный (страница "О компании")

Темы:
  :root          → light тема (CSS custom properties)
  body.dark      → dark тема (переопределения из dark-theme-improved.css)
  toggle:        localStorage('theme') = 'dark' | 'light'

| CSS-файл                    | Назначение                                      |
|-----------------------------|-------------------------------------------------|
| desktop-styles.css          | Основная desktop-раскладка                      |
| desktop-styles-fixed.css    | Хотфикс-переопределения desktop                 |
| mobile-styles.css           | Основная mobile-раскладка                       |
| dark-theme-improved.css     | Тёмная тема                                     |
| decorative-styles.css       | Декоративные элементы desktop                   |
| admin-styles.css            | Стили CMS                                       |
| counterparty-styles.css     | Юр.лицо/ИП форма (desktop)                      |
| counterparty-form.css       | Юр.лицо/ИП форма (mobile)                       |
| checkout-styles.css         | Модал оформления (динамическая загрузка)        |
| notifications.css           | Toast-уведомления                               |
| settings-styles.css         | Панель настроек                                 |
| login-system.css            | Модал логина                                    |
| info-panel-styles.css       | Desktop инфо-бар                                |
| mobile-info-panel.css       | Mobile инфо-бар                                 |

================================================================================

## 12. ВНЕШНИЕ ЗАВИСИМОСТИ / API

| Сервис / Библиотека    | Версия    | Назначение                           | Статус       |
|------------------------|-----------|--------------------------------------|--------------|
| Firebase Firestore     | 8.10.1    | Cloud backup продуктов/категорий     | Загружен, НЕ АКТИВЕН |
| Firebase Storage       | 8.10.1    | Хранение файлов                      | Загружен, НЕ АКТИВЕН |
| Supabase               | latest    | Альтернативный cloud backend         | Настроен, НЕ АКТИВЕН |
| Parse Platform         | latest    | User auth (Register/Login)           | Предположительно активен |
| Google Fonts           | -         | Шрифты                               | Активен      |
| Font Awesome           | 6.x       | Иконки                               | Активен      |
| AOS                    | latest    | Scroll-анимации (только desktop)     | Активен      |
| SheetJS (XLSX)         | 0.18.5    | Excel импорт/экспорт каталога        | Активен      |
| PHP /api/orders.php    | -         | Сохранение заказов                   | Активен      |
| PHP /api/get-orders.php| -         | Получение заказов (admin)            | Активен      |
| PHP /api/update-order  | -         | Обновление статуса заказов           | Активен      |
| PHP /api/upload-photo  | -         | Загрузка фото на сервер (NEW!)       | Активен      |
| PHP /api/list-photos   | -         | Список загруженных фото (NEW!)       | Активен      |

================================================================================

## 13. КРИТИЧЕСКИЕ НАБЛЮДЕНИЯ И УЯЗВИМОСТИ

1. БЕЗОПАСНОСТЬ АДМИНИСТРАТОРА
   Пароли захардкожены в admin-auth.js (читаемы через DevTools):
     Level 1: detali.kamaz.99
     Level 2: bansheebbyy.46
   URL /admin-site.html доступен без серверной защиты.
   Ключ API: chern2-admin-2026 (в GET-параметре URL — логируется серверами!)
   Rate-limiting только client-side — обходится через DevTools.

2. ХРАНЕНИЕ ФОТО (ИСПРАВЛЕНО!)
   Было: Фото в base64 в localStorage → переполнение через 20-30 товаров
   Стало: Фото на сервере в /photos/ → неограниченное количество
   
   ⚠️ Но: Старые товары с base64 всё ещё занимают место!
   Рекомендация: Мигрировать через "редактировать → загрузить на сервер"

3. LOCALSTORAGE ЛИМИТЫ
   Макс ~5-10MB (зависит от браузера)
   С новой системой фото: только данные товаров + URL (не base64)
   Можно хранить сотни товаров без проблем!

4. PHP ЗАГРУЗКА ФОТО
   Требует: PHP 7.4+, GD (для thumbnails), права 755 на /photos/
   Лимит: 10MB на файл
   Безопасность: Проверка MIME-типа (finfo), расширения, размера

5. MOBILE BROWSER ОГРАНИЧЕНИЯ
   Safari iOS: localStorage в приватном режиме — ограничен / не работает
   Chrome Android: Всё работает отлично с новой системой фото!
   
   С base64: Переполнение через 15-20 товаров на мобильных
   С URL: Работает безлимитно! ✅

6. FIREBASE / SUPABASE
   Настроены но НЕ АКТИВНЫ (credentials пустые)
   Весь backup/синхронизация идёт через site-data.json + MobileSync

================================================================================

## 14. ИНСТРУКЦИЯ ПО МИГРАЦИИ (для существующих клиентов)

### Если фото не грузились (переполнение localStorage):

1. Зайти в админку (/admin-site.html)
2. Нажать кнопку 🔍 (Диагностика) в правом нижнем углу
3. Если полоска красная (>80%) → нужна очистка
4. Варианты:
   a) Быстро: F12 → Console → `emergencyCleanup()` → Enter
      (удалит ВСЕ base64 фото, оставит placeholder)
   
   b) Выборочно: F12 → Console → `showLargestPhotos()`
      → найти большие фото → удалить/пересоздать товары
   
   c) Вручную: Отредактировать каждый товар с фото
      → выбрать "На сервер" → загрузить фото → сохранить

### Для новых товаров:

1. Всегда использовать режим "На сервер" (зелёная кнопка)
2. НЕ использовать "Встроить" (оранжевая кнопка) без крайней необходимости
3. "URL ссылка" — для фото из Imgur, Cloudinary и т.д.

### Проверка работы:

1. Загрузить товар с фото "На сервер"
2. Открыть сайт (desktop или mobile)
3. Найти товар — фото должно отображаться
4. Проверить URL фото: должно быть https://site.com/photos/xxx.jpg
   (не data:image/jpeg;base64,...)

================================================================================

## 15. ТЕХНИЧЕСКАЯ ПОДДЕРЖКА

Диагностика:
  → Кнопка 🔍 в правом нижнем углу админки
  → Или F12 → Console → `showDiagnosticsModal()`

Экспорт данных для разработчика:
  → Кнопка "Экспорт всего" в диагностике
  → Или F12 → Console → `exportAllDiagnostics()`

Проверка PHP:
  → F12 → Console → `checkServerUpload()`

Проверка хранилища:
  → F12 → Console → `checkStorageHealth()`

================================================================================

Конец досье. Последнее обновление: 23.04.2026

---

Сделано в [**Bansheebbyy**](https://bansheee46.github.io/Bansheebbyy/) — digital-студия уютных интерфейсов · 2026  
[GitHub](https://github.com/Bansheee46) · [Все проекты](https://github.com/Bansheee46?tab=repositories)
