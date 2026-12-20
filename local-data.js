// ===== АВТОЗАГРУЗКА ДАННЫХ С СЕРВЕРА (site-data.json) =====

window.USE_LOCAL_DATA = false;

const CLOUD_UI_ID = 'cloud-load-ui';
const CLOUD_USER_NOTIFICATIONS_ENABLED = false;
const SITE_DATA_CACHE_TTL_MS = 60 * 1000;
const SITE_DATA_MEMORY_CACHE = {
  ts: 0,
  data: null
};
if (!window.__CATALOG_RUNTIME_DATA) {
  window.__CATALOG_RUNTIME_DATA = {
    products: [],
    categories: [],
    subcategories: []
  };
}
const IS_MOBILE_DEVICE = /android|iphone|ipad|ipod|opera mini|iemobile|mobile/i.test(
  navigator.userAgent || ''
);

function safeParseArray(value) {
  try {
    const arr = JSON.parse(value || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function isQuotaExceededError(err) {
  if (!err) return false;
  const name = String(err.name || '');
  const msg = String(err.message || '');
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    msg.toLowerCase().includes('quota')
  );
}

function cleanupStorageForCatalog() {
  // Сначала удаляем вторичные ключи, чтобы освободить место для каталога.
  const lowPriorityKeys = [
    'orderHistory',
    'adminOrders',
    'orders',
    'cartItems',
    'favorites',
    'searchHistory',
    'recentlyViewed',
    'privacyPolicySections',
    'deliveryPaymentSections',
    'aboutCompanySections',
    'advantagesSections',
    'aboutPageSettings',
    'documentsSettings',
    'socialNetworks',
    'infoPanelData'
  ];

  for (const key of lowPriorityKeys) {
    try { localStorage.removeItem(key); } catch (e) {}
  }
}

function setItemWithQuotaHandling(key, value, isCritical = false) {
  try {
    localStorage.setItem(key, value);
    return { ok: true, quota: false };
  } catch (err) {
    if (!isQuotaExceededError(err)) {
      return { ok: false, quota: false, error: err };
    }

    cleanupStorageForCatalog();

    try {
      localStorage.setItem(key, value);
      return { ok: true, quota: true };
    } catch (retryErr) {
      if (isCritical) {
        // Последний fallback: сохраняем в sessionStorage, чтобы текущая сессия не умерла.
        try {
          sessionStorage.setItem(key, value);
          return { ok: true, quota: true, sessionFallback: true };
        } catch (e) {}
      }
      return { ok: false, quota: true, error: retryErr };
    }
  }
}

function getCatalogStorageArray(key) {
  // Приоритет 0: runtime cache (если storage недоступен/переполнен)
  try {
    const runtime = window.__CATALOG_RUNTIME_DATA && window.__CATALOG_RUNTIME_DATA[key];
    if (Array.isArray(runtime) && runtime.length > 0) return runtime;
  } catch (e) {}

  // Приоритет: sessionStorage (мобильный fallback) -> localStorage.
  try {
    const ss = sessionStorage.getItem(key);
    if (ss) {
      const parsed = JSON.parse(ss);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}

  try {
    const ls = localStorage.getItem(key);
    if (ls) {
      const parsed = JSON.parse(ls);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}

  return [];
}

window.getCatalogStorageArray = getCatalogStorageArray;

function saveCriticalCatalogKey(key, jsonValue) {
  // На мобильных сначала пытаемся sessionStorage, затем localStorage.
  // На десктопе наоборот — localStorage, затем sessionStorage.
  const order = IS_MOBILE_DEVICE ? ['session', 'local'] : ['local', 'session'];
  for (const mode of order) {
    try {
      if (mode === 'session') {
        sessionStorage.setItem(key, jsonValue);
      } else {
        localStorage.setItem(key, jsonValue);
      }
      return { ok: true, mode };
    } catch (e) {}
  }
  return { ok: false, mode: null };
}

function ensureCloudUi() {
  if (!CLOUD_USER_NOTIFICATIONS_ENABLED) return null;
  let ui = document.getElementById(CLOUD_UI_ID);
  if (ui) return ui;

  ui = document.createElement('div');
  ui.id = CLOUD_UI_ID;
  ui.style.position = 'fixed';
  ui.style.left = '12px';
  ui.style.bottom = '12px';
  ui.style.zIndex = '99999';
  ui.style.maxWidth = '460px';
  ui.style.background = 'rgba(0,0,0,0.88)';
  ui.style.color = '#fff';
  ui.style.border = '1px solid rgba(255,255,255,0.14)';
  ui.style.borderRadius = '12px';
  ui.style.padding = '12px 12px';
  ui.style.display = 'none';
  ui.style.boxShadow = '0 10px 30px rgba(0,0,0,0.35)';
  ui.innerHTML = `
    <div style="display:flex; align-items:flex-start; gap:10px;">
      <div style="font-size:18px; line-height:1.2; margin-top:1px;">⚠️</div>
      <div style="flex:1;">
        <div style="font-weight:800; font-size:13px; margin-bottom:6px;">Проблема загрузки данных</div>
        <div id="cloudErrorText" style="font-size:12px; opacity:0.95; white-space:pre-wrap;"></div>
        <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
          <button id="cloudForceBtn" style="cursor:pointer; border:none; border-radius:10px; padding:8px 10px; font-weight:800; font-size:12px; background:linear-gradient(135deg,#4a90e2,#7b68ee); color:#fff;">
            Обновить данные
          </button>
          <button id="cloudCloseBtn" style="cursor:pointer; border:1px solid rgba(255,255,255,0.18); border-radius:10px; padding:8px 10px; font-weight:800; font-size:12px; background:transparent; color:#fff;">
            Скрыть
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(ui);

  const forceBtn = ui.querySelector('#cloudForceBtn');
  const closeBtn = ui.querySelector('#cloudCloseBtn');

  if (forceBtn) {
    forceBtn.addEventListener('click', () => window.loadSiteDataFromCloud({ force: true }));
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      ui.style.display = 'none';
    });
  }

  return ui;
}

function showCloudError(message) {
  if (!CLOUD_USER_NOTIFICATIONS_ENABLED) return;
  const ui = ensureCloudUi();
  if (!ui) return;
  const text = ui.querySelector('#cloudErrorText');
  if (text) text.textContent = message;
  ui.style.display = 'block';
}

async function fetchSiteDataFromServer(opts = {}) {
  const force = !!opts.force;
  const now = Date.now();
  if (!force && SITE_DATA_MEMORY_CACHE.data && (now - SITE_DATA_MEMORY_CACHE.ts) < SITE_DATA_CACHE_TTL_MS) {
    return SITE_DATA_MEMORY_CACHE.data;
  }

  const response = await fetch('/site-data.json?v=' + now);
  if (!response.ok) {
    throw new Error('Сервер вернул ' + response.status + ' ' + response.statusText);
  }

  const data = await response.json();
  if (!data) throw new Error('Пустой ответ сервера');

  SITE_DATA_MEMORY_CACHE.ts = now;
  SITE_DATA_MEMORY_CACHE.data = data;
  return data;
}

window.getSiteDataFromServer = fetchSiteDataFromServer;
window.getSiteDataSection = async function(sectionKey, opts = {}) {
  const data = await fetchSiteDataFromServer(opts);
  return data ? data[sectionKey] : undefined;
};

/**
 * Принудительно подтянуть каталог с сервера в runtime + storage (без reload страницы).
 * Нужен мобильному «шлюзу», чтобы не зависеть от гонки с loadSiteDataFromCloud.
 */
window.hydrateCatalogFromServer = async function(opts = {}) {
  const force = !!opts.force;
  try {
    const data = await fetchSiteDataFromServer({ force });
    const products = Array.isArray(data.products) ? data.products : [];
    const categories = Array.isArray(data.categories) ? data.categories : [];
    const subcategories = Array.isArray(data.subcategories) ? data.subcategories : [];

    window.__CATALOG_RUNTIME_DATA.products = products;
    window.__CATALOG_RUNTIME_DATA.categories = categories;
    window.__CATALOG_RUNTIME_DATA.subcategories = subcategories;

    const productsJson = JSON.stringify(products);
    const categoriesJson = JSON.stringify(categories);
    const subcategoriesJson = JSON.stringify(subcategories);

    const saveProducts = saveCriticalCatalogKey('products', productsJson);
    const saveCategories = saveCriticalCatalogKey('categories', categoriesJson);
    const saveSubcategories = saveCriticalCatalogKey('subcategories', subcategoriesJson);

    const cloudDate = data.exportInfo && data.exportInfo.exportDate;
    if (cloudDate) {
      setItemWithQuotaHandling('lastCloudSync', cloudDate, false);
    }

    window.LOCAL_PRODUCTS = products;
    window.LOCAL_CATEGORIES = categories;
    window.LOCAL_SUBCATEGORIES = subcategories;

    const storedOk = saveProducts.ok && saveCategories.ok && saveSubcategories.ok;

    return {
      ok: true,
      productsCount: products.length,
      categoriesCount: categories.length,
      subcategoriesCount: subcategories.length,
      storedOk,
      quotaIssue: !storedOk
    };
  } catch (e) {
    return {
      ok: false,
      error: e && e.message ? e.message : String(e),
      productsCount: 0,
      categoriesCount: 0,
      subcategoriesCount: 0,
      storedOk: false,
      quotaIssue: false
    };
  }
};

// Загрузка данных с сервера и сохранение в localStorage
window.loadSiteDataFromCloud = async function(opts = {}) {
  const force = !!opts.force;

  try {
    const data = await fetchSiteDataFromServer({ force });

    const cloudDate = data.exportInfo && data.exportInfo.exportDate;
    const localDate = localStorage.getItem('lastCloudSync');

    const localProductsLen = safeParseArray(localStorage.getItem('products')).length;
    const localCategoriesLen = safeParseArray(localStorage.getItem('categories')).length;
    const localIsEmpty = localProductsLen === 0 || localCategoriesLen === 0;

    // Раньше делали early-return, если даты совпали.
    // Теперь: если localStorage пустой (каталог не загрузился), мы всё равно перезальём.
    if (!force && localDate && cloudDate && localDate === cloudDate && !localIsEmpty) {
      return;
    }

    // Приоритет: обязательно сохранить каталог (products/categories/subcategories).
    const productsJson = JSON.stringify(Array.isArray(data.products) ? data.products : []);
    const categoriesJson = JSON.stringify(Array.isArray(data.categories) ? data.categories : []);
    const subcategoriesJson = JSON.stringify(Array.isArray(data.subcategories) ? data.subcategories : []);

    // Runtime fallback (живёт в памяти текущей вкладки)
    window.__CATALOG_RUNTIME_DATA.products = Array.isArray(data.products) ? data.products : [];
    window.__CATALOG_RUNTIME_DATA.categories = Array.isArray(data.categories) ? data.categories : [];
    window.__CATALOG_RUNTIME_DATA.subcategories = Array.isArray(data.subcategories) ? data.subcategories : [];

    // Критичный каталог сохраняем адаптивно (без дублирования в оба storage)
    const saveProducts = saveCriticalCatalogKey('products', productsJson);
    const saveCategories = saveCriticalCatalogKey('categories', categoriesJson);
    const saveSubcategories = saveCriticalCatalogKey('subcategories', subcategoriesJson);

    // Вторичные данные пишем только для десктопа.
    // На телефонах они грузятся лениво через window.getSiteDataFromServer().
    if (!IS_MOBILE_DEVICE) {
      if (data.siteSettings) setItemWithQuotaHandling('siteSettings', JSON.stringify(data.siteSettings), false);
      if (data.socialNetworks) setItemWithQuotaHandling('socialNetworks', JSON.stringify(data.socialNetworks), false);
      if (data.documentsSettings) setItemWithQuotaHandling('documentsSettings', JSON.stringify(data.documentsSettings), false);
      if (Array.isArray(data.privacyPolicySections)) setItemWithQuotaHandling('privacyPolicySections', JSON.stringify(data.privacyPolicySections), false);
      if (Array.isArray(data.deliveryPaymentSections)) setItemWithQuotaHandling('deliveryPaymentSections', JSON.stringify(data.deliveryPaymentSections), false);
      if (Array.isArray(data.aboutCompanySections)) setItemWithQuotaHandling('aboutCompanySections', JSON.stringify(data.aboutCompanySections), false);
      if (data.infoPanelData && typeof data.infoPanelData === 'object') setItemWithQuotaHandling('infoPanelData', JSON.stringify(data.infoPanelData), false);
      if (Array.isArray(data.advantagesSections)) setItemWithQuotaHandling('advantagesSections', JSON.stringify(data.advantagesSections), false);
      if (data.aboutPageSettings && typeof data.aboutPageSettings === 'object') setItemWithQuotaHandling('aboutPageSettings', JSON.stringify(data.aboutPageSettings), false);
    }

    if (cloudDate) setItemWithQuotaHandling('lastCloudSync', cloudDate, false);

    window.LOCAL_PRODUCTS = Array.isArray(data.products) ? data.products : [];
    window.LOCAL_CATEGORIES = Array.isArray(data.categories) ? data.categories : [];
    window.LOCAL_SUBCATEGORIES = Array.isArray(data.subcategories) ? data.subcategories : [];

    const hasPersistentCatalog = saveProducts.ok && saveCategories.ok && saveSubcategories.ok;
    if (hasPersistentCatalog) {
      window.location.reload();
      return;
    }

    // Даже если storage переполнен, не валимся: работаем в runtime-режиме текущей вкладки.
    try {
      document.dispatchEvent(new CustomEvent('mobileProductsUpdated', { detail: { products: window.__CATALOG_RUNTIME_DATA.products } }));
      document.dispatchEvent(new CustomEvent('mobileCategoriesUpdated', { detail: { categories: window.__CATALOG_RUNTIME_DATA.categories } }));
      document.dispatchEvent(new CustomEvent('mobileSubcategoriesUpdated', { detail: { subcategories: window.__CATALOG_RUNTIME_DATA.subcategories } }));
    } catch (e) {}

    try {
      if (typeof window.getProducts === 'function' && typeof window.renderProducts === 'function') {
        window.getProducts().then((list) => window.renderProducts(list));
      }
    } catch (e) {}

    showCloudError(
      'Ограничение памяти браузера: постоянное сохранение каталога недоступно.\n' +
      'Каталог загружен для текущей сессии. Не закрывайте вкладку.\n\n' +
      'Для постоянного сохранения очистите данные сайта и нажмите «Обновить данные».'
    );
  } catch (e) {
    console.warn('Не удалось загрузить данные с сервера:', e && e.message ? e.message : e);
    showCloudError(
      'Не удалось автоматически загрузить `site-data.json`.\n' +
      (e && e.message ? e.message : String(e)) +
      '\n\nЕсли страница пустая — нажмите кнопку «Обновить данные».'
    );
  }
};

// Автозагрузка при открытии страницы
document.addEventListener('DOMContentLoaded', function() {
  window.loadSiteDataFromCloud();

  // Быстрый "страхующий" чек: иногда у клиента остаётся пустой каталог
  // (из-за кеша/раннего рендера/частичного localStorage). Тогда делаем один принудительный повтор.
  setTimeout(() => {
    try {
      const retryKey = 'cloudAutoRetryDone_v1';
      if (sessionStorage.getItem(retryKey) === '1') return;

      const productsLen = safeParseArray(localStorage.getItem('products')).length;
      const categoriesLen = safeParseArray(localStorage.getItem('categories')).length;

      if (productsLen === 0 || categoriesLen === 0) {
        sessionStorage.setItem(retryKey, '1');
        showCloudError('Каталог пуст после авто-загрузки. Делаю принудительное обновление…');
        window.loadSiteDataFromCloud({ force: true });
      }
    } catch (e) {}
  }, 2500);
});

// Локальные данные (из localStorage, обновляются при загрузке из облака)
try {
  window.LOCAL_CATEGORIES = getCatalogStorageArray('categories');
  window.LOCAL_SUBCATEGORIES = getCatalogStorageArray('subcategories');
  window.LOCAL_PRODUCTS = getCatalogStorageArray('products');
} catch (e) {
  // Если localStorage запрещён/недоступен — не падаем, работаем с пустыми массивами.
  window.LOCAL_CATEGORIES = [];
  window.LOCAL_SUBCATEGORIES = [];
  window.LOCAL_PRODUCTS = [];
}

// Хелперы импорта/экспорта JSON для каталога
window.exportCatalogJson = function() {
  try {
    const data = {
      products: JSON.parse(localStorage.getItem('products') || '[]'),
      categories: JSON.parse(localStorage.getItem('categories') || '[]')
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'catalog.json';
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    a.remove();
  } catch (e) {
    console.error('Экспорт JSON не удался', e);
  }
};

window.importCatalogJson = function(file, onDone) {
  const reader = new FileReader();
  reader.onload = function() {
    try {
      const data = JSON.parse(reader.result || '{}');
      if (Array.isArray(data.products)) {
        localStorage.setItem('products', JSON.stringify(data.products));
      }
      if (Array.isArray(data.categories)) {
        localStorage.setItem('categories', JSON.stringify(data.categories));
      }
      if (typeof onDone === 'function') onDone();
    } catch (e) {
      console.error('Импорт JSON не удался', e);
    }
  };
  reader.readAsText(file);
};
