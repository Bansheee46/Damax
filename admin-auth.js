/**
 * Двухуровневая система скрытой авторизации администраторов.
 * Активация: набрать "admin" в поле поиска.
 * Уровень 1 (PASS_L1) — базовые кнопки управления сайтом.
 * Уровень 2 (PASS_L2) — суперадмин: досье, аналитика, журнал, система.
 */
(function () {
  'use strict';

  const PASS_L1    = 'detali.kamaz.99';
  const PASS_L2    = 'bansheebbyy.46';
  const S_KEY      = 'adminSession';   // sessionStorage: '1' или '2'
  const LOG_KEY    = 'adminActivityLog';
  const VIEWS_KEY  = 'sitePageViews';

  let currentLogId   = null;
  let failedAttempts = 0;
  let lockedUntil    = 0;
  let lockCountdown  = null;

  /* ════════════════════════════════════════════════════════════════════
     УТИЛИТЫ
  ════════════════════════════════════════════════════════════════════ */
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function now() { return new Date().toISOString(); }
  function tsLabel(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('ru-RU') + ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }
  function relTime(iso) {
    if (!iso) return '';
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1)  return 'только что';
    if (m < 60) return m + ' мин. назад';
    const h = Math.floor(m / 60);
    if (h < 24) return h + ' ч. назад';
    return Math.floor(h / 24) + ' дн. назад';
  }
  function getBrowser() {
    const ua = navigator.userAgent;
    if (ua.includes('Edg/'))     return 'Edge';
    if (ua.includes('OPR/'))     return 'Opera';
    if (ua.includes('Chrome/'))  return 'Chrome';
    if (ua.includes('Firefox/')) return 'Firefox';
    if (ua.includes('Safari/'))  return 'Safari';
    return 'Unknown';
  }
  function getPlatform() {
    const p = navigator.platform || '';
    if (p.includes('Win'))  return 'Windows';
    if (p.includes('Mac'))  return 'macOS';
    if (p.includes('Linux')) return 'Linux';
    if (/iPhone|iPad/.test(navigator.userAgent)) return 'iOS';
    if (/Android/.test(navigator.userAgent))     return 'Android';
    return p || 'Unknown';
  }
  function getLogs() {
    try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch { return []; }
  }
  function saveLogs(arr) {
    try { localStorage.setItem(LOG_KEY, JSON.stringify(arr)); } catch {}
  }
  function trackPageView() {
    try {
      const views = JSON.parse(localStorage.getItem(VIEWS_KEY) || '{}');
      const today = new Date().toISOString().slice(0, 10);
      views[today] = (views[today] || 0) + 1;
      localStorage.setItem(VIEWS_KEY, JSON.stringify(views));
    } catch {}
  }

  /* ════════════════════════════════════════════════════════════════════
     ЛОГИРОВАНИЕ СЕССИЙ
  ════════════════════════════════════════════════════════════════════ */
  function createLogEntry(name, level) {
    const entry = {
      id: uid(),
      name: name || 'anonymous',
      level: level,
      loginTime: now(),
      logoutTime: null,
      browser: getBrowser(),
      platform: getPlatform(),
      screen: window.screen.width + 'x' + window.screen.height,
      page: location.pathname.split('/').pop() || 'index',
      actions: []
    };
    const logs = getLogs();
    logs.push(entry);
    saveLogs(logs);
    return entry.id;
  }
  function logAction(action) {
    if (!currentLogId) return;
    const logs = getLogs();
    const entry = logs.find(function (e) { return e.id === currentLogId; });
    if (entry) {
      entry.actions.push(new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' — ' + action);
      saveLogs(logs);
    }
  }
  function closeLogEntry() {
    if (!currentLogId) return;
    const logs = getLogs();
    const entry = logs.find(function (e) { return e.id === currentLogId; });
    if (entry) {
      entry.logoutTime = now();
      entry.duration = Math.round((Date.now() - new Date(entry.loginTime).getTime()) / 60000);
      saveLogs(logs);
    }
  }
  window.addEventListener('beforeunload', closeLogEntry);

  /* ════════════════════════════════════════════════════════════════════
     CSS
  ════════════════════════════════════════════════════════════════════ */
  const ALL_CSS = `
    /* ── Модалка входа ───────────────────────────────────────────── */
    #adminAuthModal {
      display: none; position: fixed; inset: 0; z-index: 99999;
      background: rgba(0,0,0,.55); backdrop-filter: blur(4px);
      align-items: center; justify-content: center;
    }
    #adminAuthModal.active { display: flex; }
    #adminAuthModal .aam-box {
      background: #fff; border-radius: 14px; padding: 36px 40px 32px;
      width: 340px; max-width: 92vw;
      box-shadow: 0 20px 60px rgba(0,0,0,.25);
      position: relative; animation: aamSlide .25s ease;
    }
    body.dark #adminAuthModal .aam-box { background: #1e1e2e; color: #e0e0e0; }
    @keyframes aamSlide {
      from { transform: translateY(-24px); opacity: 0; }
      to   { transform: translateY(0);     opacity: 1; }
    }
    #adminAuthModal .aam-title {
      font-size: 18px; font-weight: 700; margin: 0 0 6px;
      display: flex; align-items: center; gap: 10px;
    }
    #adminAuthModal .aam-title i { color: #C9897B; }
    #adminAuthModal .aam-subtitle { font-size: 13px; color: #888; margin: 0 0 24px; }
    #adminAuthModal label {
      display: block; font-size: 12px; font-weight: 600;
      letter-spacing: .5px; text-transform: uppercase; color: #999; margin-bottom: 6px;
    }
    #adminAuthModal input[type="text"],
    #adminAuthModal input[type="password"] {
      width: 100%; padding: 10px 14px; border: 1.5px solid #e0e0e0;
      border-radius: 8px; font-size: 14px; outline: none; box-sizing: border-box;
      margin-bottom: 16px; transition: border-color .2s; background: #fafafa; color: #333;
    }
    body.dark #adminAuthModal input { background: #2a2a3e; border-color: #444; color: #e0e0e0; }
    #adminAuthModal input:focus { border-color: #C9897B; }
    #adminAuthModal .aam-error { font-size: 12px; color: #e74c3c; margin: -10px 0 14px; min-height: 16px; }
    #adminAuthModal .aam-btn {
      width: 100%; padding: 11px;
      background: linear-gradient(135deg, #C9897B, #BCB88A);
      color: #fff; border: none; border-radius: 8px;
      font-size: 15px; font-weight: 600; cursor: pointer; transition: opacity .2s;
    }
    #adminAuthModal .aam-btn:hover { opacity: .88; }
    #adminAuthModal .aam-close {
      position: absolute; top: 14px; right: 16px;
      background: none; border: none; font-size: 20px;
      cursor: pointer; color: #aaa; line-height: 1; padding: 4px;
    }
    #adminAuthModal .aam-close:hover { color: #555; }

    /* ── Суперадмин-кнопки ───────────────────────────────────────── */
    #superAdminContainer {
      position: fixed; top: 90px; right: 210px;
      z-index: 1000; display: none; flex-direction: column; gap: 10px;
    }
    #superAdminContainer.super-visible { display: flex; }
    .sa-btn {
      display: flex; align-items: center; gap: 8px;
      padding: 8px 14px; cursor: pointer; white-space: nowrap;
      background: linear-gradient(135deg, #0d0d1a, #1a1a3e);
      color: #ffd700; border: 1px solid rgba(255,215,0,.5);
      border-radius: 8px; font-size: 13px; font-weight: 600;
      transition: all .2s; font-family: inherit;
    }
    .sa-btn:hover {
      border-color: #ffd700;
      box-shadow: 0 0 14px rgba(255,215,0,.35);
      transform: translateX(-2px);
    }
    .sa-btn i { font-size: 14px; }

    /* Мобильные суперадмин-кнопки */
    #superAdminMobile {
      position: fixed; bottom: 140px; left: 15px;
      z-index: 1000; display: none; flex-direction: column; gap: 8px;
    }
    #superAdminMobile.super-visible { display: flex; }
    .sa-btn-mob {
      display: flex; align-items: center; justify-content: center;
      width: 44px; height: 44px; border-radius: 50%; cursor: pointer;
      background: linear-gradient(135deg, #0d0d1a, #1a1a3e);
      color: #ffd700; border: 1px solid rgba(255,215,0,.6);
      font-size: 16px; transition: all .2s; box-shadow: 0 4px 12px rgba(0,0,0,.4);
    }
    .sa-btn-mob:hover { box-shadow: 0 0 14px rgba(255,215,0,.5); transform: scale(1.08); }

    /* ── Общие стили больших модалок ─────────────────────────────── */
    .sa-modal {
      display: none; position: fixed; inset: 0; z-index: 99998;
      background: rgba(0,0,0,.65); backdrop-filter: blur(6px);
      align-items: flex-start; justify-content: center;
      padding: 40px 16px; box-sizing: border-box; overflow-y: auto;
    }
    .sa-modal.active { display: flex; }
    .sa-panel {
      background: #0d0d1a; border: 1px solid rgba(255,215,0,.25);
      border-radius: 16px; width: 100%; max-width: 860px;
      color: #e0e0e0; overflow: hidden;
      box-shadow: 0 30px 80px rgba(0,0,0,.6);
      animation: aamSlide .25s ease;
    }
    .sa-panel-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 20px 28px; border-bottom: 1px solid rgba(255,215,0,.15);
      background: linear-gradient(135deg, #1a1a3e, #0d0d1a);
    }
    .sa-panel-head h2 {
      margin: 0; font-size: 18px; font-weight: 700; color: #ffd700;
      display: flex; align-items: center; gap: 10px;
    }
    .sa-panel-close {
      background: none; border: none; color: #888; font-size: 22px;
      cursor: pointer; padding: 4px 8px; border-radius: 6px; transition: color .2s;
    }
    .sa-panel-close:hover { color: #ffd700; }
    .sa-panel-body { padding: 28px; }

    /* ── Аналитика ───────────────────────────────────────────────── */
    .sa-stats-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 16px; margin-bottom: 28px;
    }
    .sa-stat-card {
      background: rgba(255,255,255,.04); border: 1px solid rgba(255,215,0,.12);
      border-radius: 10px; padding: 18px; text-align: center; transition: border-color .2s;
    }
    .sa-stat-card:hover { border-color: rgba(255,215,0,.4); }
    .sa-stat-num { font-size: 32px; font-weight: 700; color: #ffd700; line-height: 1; }
    .sa-stat-label { font-size: 12px; color: #888; margin-top: 6px; }
    .sa-chart-row {
      display: flex; flex-direction: column; gap: 10px; margin-top: 8px;
    }
    .sa-bar-item { display: flex; align-items: center; gap: 10px; font-size: 13px; }
    .sa-bar-label { width: 90px; color: #aaa; flex-shrink: 0; text-align: right; }
    .sa-bar-wrap { flex: 1; background: rgba(255,255,255,.06); border-radius: 4px; height: 10px; overflow: hidden; }
    .sa-bar-fill { height: 100%; background: linear-gradient(90deg, #C9897B, #ffd700); border-radius: 4px; transition: width .6s ease; }
    .sa-section-title { font-size: 13px; font-weight: 600; color: #888; text-transform: uppercase; letter-spacing: .8px; margin: 24px 0 12px; }

    /* ── Досье администраторов ───────────────────────────────────── */
    .sa-admin-list { display: flex; flex-direction: column; gap: 12px; }
    .sa-admin-card {
      background: rgba(255,255,255,.04); border: 1px solid rgba(255,215,0,.1);
      border-radius: 10px; padding: 16px 20px; cursor: pointer; transition: all .2s;
      display: flex; align-items: center; gap: 16px;
    }
    .sa-admin-card:hover { border-color: rgba(255,215,0,.4); background: rgba(255,215,0,.05); }
    .sa-admin-avatar {
      width: 44px; height: 44px; border-radius: 50%; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #1a1a3e, #0d0d1a);
      border: 2px solid rgba(255,215,0,.3); font-size: 18px; color: #ffd700;
    }
    .sa-admin-info { flex: 1; }
    .sa-admin-name { font-size: 15px; font-weight: 600; color: #f0f0f0; }
    .sa-admin-meta { font-size: 12px; color: #777; margin-top: 3px; }
    .sa-admin-badge {
      font-size: 11px; padding: 3px 10px; border-radius: 20px; font-weight: 600;
    }
    .sa-admin-badge.l2 { background: rgba(255,215,0,.15); color: #ffd700; border: 1px solid rgba(255,215,0,.3); }
    .sa-admin-badge.l1 { background: rgba(201,137,123,.15); color: #C9897B; border: 1px solid rgba(201,137,123,.3); }
    .sa-dossier-detail { display: none; margin-top: 12px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,.06); }
    .sa-dossier-detail.open { display: block; }
    .sa-dossier-row { display: flex; justify-content: space-between; font-size: 13px; padding: 5px 0; border-bottom: 1px solid rgba(255,255,255,.04); }
    .sa-dossier-row span:first-child { color: #777; }
    .sa-dossier-row span:last-child { color: #ccc; }
    .sa-actions-list { margin-top: 10px; max-height: 180px; overflow-y: auto; }
    .sa-action-item { font-size: 12px; color: #888; padding: 3px 0; border-bottom: 1px solid rgba(255,255,255,.03); }
    .sa-action-item::before { content: '›  '; color: #ffd700; }
    .sa-empty { text-align: center; padding: 48px 20px; color: #555; font-size: 14px; }
    .sa-empty i { font-size: 36px; color: #333; display: block; margin-bottom: 12px; }

    /* ── Журнал событий ──────────────────────────────────────────── */
    .sa-log-list { display: flex; flex-direction: column; gap: 0; }
    .sa-log-entry {
      display: flex; gap: 14px; align-items: flex-start;
      padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,.05);
    }
    .sa-log-dot {
      width: 10px; height: 10px; border-radius: 50%; margin-top: 4px; flex-shrink: 0;
    }
    .sa-log-dot.l2 { background: #ffd700; box-shadow: 0 0 6px rgba(255,215,0,.6); }
    .sa-log-dot.l1 { background: #C9897B; }
    .sa-log-dot.action { background: #4ade80; }
    .sa-log-text { flex: 1; font-size: 13px; color: #ccc; line-height: 1.5; }
    .sa-log-time { font-size: 11px; color: #555; white-space: nowrap; padding-top: 2px; }

    /* ── Система ─────────────────────────────────────────────────── */
    .sa-sys-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    @media (max-width: 520px) { .sa-sys-grid { grid-template-columns: 1fr; } }
    .sa-sys-row {
      background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.07);
      border-radius: 8px; padding: 12px 16px;
    }
    .sa-sys-key { font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: .5px; margin-bottom: 4px; }
    .sa-sys-val { font-size: 14px; color: #e0e0e0; word-break: break-all; }
    .sa-sys-val.good { color: #4ade80; }
    .sa-sys-val.warn { color: #fbbf24; }
    .sa-logout-btn {
      margin-top: 24px; padding: 10px 24px;
      background: transparent; border: 1px solid rgba(255,80,80,.4);
      color: #ff6b6b; border-radius: 8px; cursor: pointer; font-size: 13px;
      transition: all .2s;
    }
    .sa-logout-btn:hover { background: rgba(255,80,80,.1); border-color: #ff6b6b; }

    /* ── scrollbar ───────────────────────────────────────────────── */
    .sa-panel-body::-webkit-scrollbar,
    .sa-actions-list::-webkit-scrollbar { width: 4px; }
    .sa-panel-body::-webkit-scrollbar-thumb,
    .sa-actions-list::-webkit-scrollbar-thumb { background: rgba(255,215,0,.2); border-radius: 2px; }
  `;

  /* ════════════════════════════════════════════════════════════════════
     МОДАЛЬНОЕ ОКНО ВХОДА
  ════════════════════════════════════════════════════════════════════ */
  function createAuthModal() {
    if (document.getElementById('adminAuthModal')) return;

    const style = document.createElement('style');
    style.textContent = ALL_CSS;
    document.head.appendChild(style);

    const modal = document.createElement('div');
    modal.id = 'adminAuthModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `
      <div class="aam-box">
        <button class="aam-close" id="aamClose">&times;</button>
        <p class="aam-title"><i class="fas fa-shield-alt"></i> Вход для администратора</p>
        <p class="aam-subtitle">Введите учётные данные для доступа к панели управления</p>
        <label for="aamLogin">Имя / логин</label>
        <input type="text" id="aamLogin" placeholder="Введите имя" autocomplete="off" spellcheck="false">
        <label for="aamPassword">Пароль</label>
        <input type="password" id="aamPassword" placeholder="••••••••••••" autocomplete="current-password">
        <p class="aam-error" id="aamError"></p>
        <button class="aam-btn" id="aamSubmit">Войти</button>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) { if (e.target === modal) closeAuthModal(); });
    document.getElementById('aamClose').addEventListener('click', closeAuthModal);
    document.getElementById('aamSubmit').addEventListener('click', tryLogin);
    document.getElementById('aamPassword').addEventListener('keydown', function (e) { if (e.key === 'Enter') tryLogin(); });
    document.getElementById('aamLogin').addEventListener('keydown', function (e) { if (e.key === 'Enter') document.getElementById('aamPassword').focus(); });
  }

  function openAuthModal() {
    var modal = document.getElementById('adminAuthModal');
    if (!modal) return;
    document.getElementById('aamError').textContent = '';
    document.getElementById('aamLogin').value = '';
    document.getElementById('aamPassword').value = '';
    var sub = modal.querySelector('.aam-subtitle');
    if (sub) sub.textContent = getTimeGreeting() + ' · Введите учётные данные';
    if (lockCountdown) {
      /* если блокировка ещё действует — всё равно показываем, но кнопка заблокирована */
    }
    modal.classList.add('active');
    setTimeout(function () { document.getElementById('aamLogin').focus(); }, 100);
  }
  function closeAuthModal() {
    var modal = document.getElementById('adminAuthModal');
    if (modal) modal.classList.remove('active');
  }

  function tryLogin() {
    if (Date.now() < lockedUntil) return;

    var name     = (document.getElementById('aamLogin').value || '').trim();
    var password = document.getElementById('aamPassword').value;
    var errorEl  = document.getElementById('aamError');

    if (password === PASS_L2) {
      currentLogId = createLogEntry(name, 2);
      sessionStorage.setItem(S_KEY, '2');
      sessionStorage.setItem('adminName', name);
      failedAttempts = 0;
      closeAuthModal();
      secretConsoleMessage(name);
      showLevel1();
      showLevel2();
      return;
    }
    if (password === PASS_L1) {
      currentLogId = createLogEntry(name, 1);
      sessionStorage.setItem(S_KEY, '1');
      sessionStorage.setItem('adminName', name);
      failedAttempts = 0;
      closeAuthModal();
      showLevel1();
      return;
    }

    failedAttempts++;
    shakeModal();
    document.getElementById('aamPassword').value = '';
    document.getElementById('aamPassword').focus();

    if (failedAttempts >= 3) {
      errorEl.textContent = '';
      startLockout(30);
    } else {
      errorEl.textContent = '❌ Неверный пароль. Попытка ' + failedAttempts + ' из 3.';
    }
  }

  /* ════════════════════════════════════════════════════════════════════
     ПОКАЗ ЭЛЕМЕНТОВ ПО УРОВНЯМ
  ════════════════════════════════════════════════════════════════════ */
  function showLevel1() {
    var c = document.getElementById('adminButtonsContainer');
    if (c) c.classList.add('admin-visible');
    var f = document.getElementById('floatingAdmin');
    if (f) { f.classList.add('admin-visible'); f.classList.add('show'); }
  }
  function showLevel2() {
    ensureSuperAdminButtons();
    var d = document.getElementById('superAdminContainer');
    if (d) d.classList.add('super-visible');
    var m = document.getElementById('superAdminMobile');
    if (m) m.classList.add('super-visible');
  }

  /* ════════════════════════════════════════════════════════════════════
     СУПЕРАДМИН КНОПКИ (создаются динамически)
  ════════════════════════════════════════════════════════════════════ */
  function ensureSuperAdminButtons() {
    if (document.getElementById('superAdminContainer')) return;

    /* Desktop */
    var desk = document.createElement('div');
    desk.id = 'superAdminContainer';
    desk.innerHTML = `
      <button class="sa-btn" id="sa-admins"   title="Досье администраторов"><i class="fas fa-users-cog"></i><span>Администраторы</span></button>
      <button class="sa-btn" id="sa-analytics" title="Аналитика сайта"><i class="fas fa-chart-bar"></i><span>Аналитика</span></button>
      <button class="sa-btn" id="sa-log"       title="Журнал событий"><i class="fas fa-scroll"></i><span>Журнал</span></button>
      <button class="sa-btn" id="sa-system"    title="Системная информация"><i class="fas fa-server"></i><span>Система</span></button>
    `;
    document.body.appendChild(desk);

    /* Mobile */
    var mob = document.createElement('div');
    mob.id = 'superAdminMobile';
    mob.innerHTML = `
      <button class="sa-btn-mob" id="sa-admins-m"   title="Администраторы"><i class="fas fa-users-cog"></i></button>
      <button class="sa-btn-mob" id="sa-analytics-m" title="Аналитика"><i class="fas fa-chart-bar"></i></button>
      <button class="sa-btn-mob" id="sa-log-m"       title="Журнал"><i class="fas fa-scroll"></i></button>
      <button class="sa-btn-mob" id="sa-system-m"    title="Система"><i class="fas fa-server"></i></button>
    `;
    document.body.appendChild(mob);

    /* Обработчики — desktop */
    document.getElementById('sa-admins').addEventListener('click',    function () { logAction('Открыт раздел Администраторы'); openPanel('admins'); });
    document.getElementById('sa-analytics').addEventListener('click', function () { logAction('Открыта Аналитика');            openPanel('analytics'); });
    document.getElementById('sa-log').addEventListener('click',       function () { logAction('Открыт Журнал');                openPanel('log'); });
    document.getElementById('sa-system').addEventListener('click',    function () { logAction('Открыта Система');              openPanel('system'); });

    /* Обработчики — mobile */
    document.getElementById('sa-admins-m').addEventListener('click',    function () { logAction('Открыт раздел Администраторы'); openPanel('admins'); });
    document.getElementById('sa-analytics-m').addEventListener('click', function () { logAction('Открыта Аналитика');            openPanel('analytics'); });
    document.getElementById('sa-log-m').addEventListener('click',       function () { logAction('Открыт Журнал');                openPanel('log'); });
    document.getElementById('sa-system-m').addEventListener('click',    function () { logAction('Открыта Система');              openPanel('system'); });
  }

  /* ════════════════════════════════════════════════════════════════════
     ПАНЕЛИ СУПЕРАДМИНА
  ════════════════════════════════════════════════════════════════════ */
  function openPanel(type) {
    closeAllPanels();
    var panelId = 'sa-panel-' + type;
    if (!document.getElementById(panelId)) buildPanel(type);
    document.getElementById(panelId).classList.add('active');
  }
  function closeAllPanels() {
    document.querySelectorAll('.sa-modal').forEach(function (m) { m.classList.remove('active'); });
  }
  function buildPanel(type) {
    var modal = document.createElement('div');
    modal.id = 'sa-panel-' + type;
    modal.className = 'sa-modal';
    modal.addEventListener('click', function (e) { if (e.target === modal) closeAllPanels(); });

    var titles = {
      admins:    '<i class="fas fa-users-cog"></i> Администраторы — досье',
      analytics: '<i class="fas fa-chart-bar"></i> Аналитика сайта',
      log:       '<i class="fas fa-scroll"></i> Журнал событий',
      system:    '<i class="fas fa-server"></i> Системная информация'
    };
    modal.innerHTML = `
      <div class="sa-panel">
        <div class="sa-panel-head">
          <h2>${titles[type]}</h2>
          <button class="sa-panel-close">&times;</button>
        </div>
        <div class="sa-panel-body" id="sa-body-${type}"></div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('.sa-panel-close').addEventListener('click', closeAllPanels);
    fillPanel(type);
  }

  /* ── ДОСЬЕ АДМИНИСТРАТОРОВ ──────────────────────────────────────── */
  function fillPanel(type) {
    var body = document.getElementById('sa-body-' + type);
    if (!body) return;
    if (type === 'admins')    fillAdmins(body);
    if (type === 'analytics') fillAnalytics(body);
    if (type === 'log')       fillLog(body);
    if (type === 'system')    fillSystem(body);
  }

  function fillAdmins(body) {
    var logs = getLogs();
    if (!logs.length) {
      body.innerHTML = '<div class="sa-empty"><i class="fas fa-user-slash"></i>Записей о входах не найдено</div>';
      return;
    }

    /* Группируем по имени */
    var byName = {};
    logs.forEach(function (e) {
      var key = e.name.toLowerCase();
      if (!byName[key]) byName[key] = { name: e.name, sessions: [] };
      byName[key].sessions.push(e);
    });

    var html = '<div class="sa-admin-list">';
    Object.keys(byName).forEach(function (key) {
      var admin    = byName[key];
      var sessions = admin.sessions;
      var maxLevel = Math.max.apply(null, sessions.map(function (s) { return s.level; }));
      var lastSess = sessions[sessions.length - 1];
      var totalAct = sessions.reduce(function (n, s) { return n + (s.actions ? s.actions.length : 0); }, 0);
      var initials = admin.name.slice(0, 2).toUpperCase();
      var badge    = maxLevel === 2 ? '<span class="sa-admin-badge l2">Суперадмин</span>' : '<span class="sa-admin-badge l1">Администратор</span>';
      var cardId   = 'adm-' + key.replace(/[^a-z0-9]/g, '');

      html += `
        <div class="sa-admin-card" onclick="document.getElementById('${cardId}').classList.toggle('open')">
          <div class="sa-admin-avatar">${initials}</div>
          <div class="sa-admin-info">
            <div class="sa-admin-name">${admin.name || 'anonymous'}</div>
            <div class="sa-admin-meta">Сессий: ${sessions.length} &nbsp;·&nbsp; Действий: ${totalAct} &nbsp;·&nbsp; Последний вход: ${relTime(lastSess.loginTime)}</div>
          </div>
          ${badge}
        </div>
        <div class="sa-dossier-detail" id="${cardId}">`;

      sessions.slice().reverse().forEach(function (s, i) {
        var dur = s.logoutTime ? (s.duration || 0) + ' мин.' : 'активна';
        html += `
          <div style="margin-bottom:14px">
            <div class="sa-dossier-row" style="font-size:12px;color:#ffd700;font-weight:600">
              <span>Сессия ${sessions.length - i}</span>
              <span>${tsLabel(s.loginTime)}</span>
            </div>
            <div class="sa-dossier-row"><span>Браузер</span><span>${s.browser}</span></div>
            <div class="sa-dossier-row"><span>Платформа</span><span>${s.platform}</span></div>
            <div class="sa-dossier-row"><span>Разрешение</span><span>${s.screen}</span></div>
            <div class="sa-dossier-row"><span>Страница</span><span>${s.page}</span></div>
            <div class="sa-dossier-row"><span>Длительность</span><span>${dur}</span></div>
            <div class="sa-dossier-row"><span>Уровень доступа</span><span>${s.level === 2 ? 'Суперадмин' : 'Администратор'}</span></div>`;

        if (s.actions && s.actions.length) {
          html += '<div class="sa-actions-list">';
          s.actions.forEach(function (a) { html += '<div class="sa-action-item">' + a + '</div>'; });
          html += '</div>';
        } else {
          html += '<div class="sa-action-item" style="color:#555">Действий не зафиксировано</div>';
        }
        html += '</div>';
      });
      html += '</div>';
    });
    html += '</div>';
    body.innerHTML = html;
  }

  /* ── АНАЛИТИКА ──────────────────────────────────────────────────── */
  function fillAnalytics(body) {
    /* Собираем данные */
    var productCount  = 0;
    var categoryCount = 0;
    try {
      var pd = localStorage.getItem('productsData') || localStorage.getItem('catalogData');
      if (pd) { var parsed = JSON.parse(pd); productCount = Array.isArray(parsed) ? parsed.length : Object.keys(parsed).length; }
      if (window.catalogData)  productCount  = productCount  || (Array.isArray(window.catalogData) ? window.catalogData.length : 0);
      if (window.productsData) productCount  = productCount  || (Array.isArray(window.productsData) ? window.productsData.length : 0);
    } catch {}
    try {
      var cats = localStorage.getItem('categories');
      if (cats) categoryCount = JSON.parse(cats).length;
    } catch {}

    var cartCount = 0;
    try { cartCount = JSON.parse(localStorage.getItem('cartItems') || '[]').length; } catch {}

    var orderCount = 0;
    try { orderCount = JSON.parse(localStorage.getItem('orders') || '[]').length; } catch {}

    var adminSessions = getLogs().length;

    /* Просмотры по дням */
    var viewsObj = {};
    try { viewsObj = JSON.parse(localStorage.getItem(VIEWS_KEY) || '{}'); } catch {}
    var viewDays  = Object.keys(viewsObj).sort().slice(-7);
    var maxViews  = Math.max.apply(null, viewDays.map(function (d) { return viewsObj[d]; }).concat([1]));

    var barsHtml = viewDays.length ? viewDays.map(function (d) {
      var pct = Math.round((viewsObj[d] / maxViews) * 100);
      var label = d.slice(5).replace('-', '/');
      return `<div class="sa-bar-item"><div class="sa-bar-label">${label}</div><div class="sa-bar-wrap"><div class="sa-bar-fill" style="width:${pct}%"></div></div><span style="font-size:12px;color:#aaa;min-width:24px">${viewsObj[d]}</span></div>`;
    }).join('') : '<div style="color:#555;font-size:13px">Данные пока не накоплены</div>';

    body.innerHTML = `
      <div class="sa-stats-grid">
        <div class="sa-stat-card"><div class="sa-stat-num">${productCount || '—'}</div><div class="sa-stat-label">Товаров в каталоге</div></div>
        <div class="sa-stat-card"><div class="sa-stat-num">${categoryCount || '—'}</div><div class="sa-stat-label">Категорий</div></div>
        <div class="sa-stat-card"><div class="sa-stat-num">${cartCount}</div><div class="sa-stat-label">Товаров в корзинах</div></div>
        <div class="sa-stat-card"><div class="sa-stat-num">${orderCount}</div><div class="sa-stat-label">Заказов в архиве</div></div>
        <div class="sa-stat-card"><div class="sa-stat-num">${adminSessions}</div><div class="sa-stat-label">Входов администраторов</div></div>
        <div class="sa-stat-card"><div class="sa-stat-num">${Object.values(viewsObj).reduce(function(a,b){return a+b;}, 0)}</div><div class="sa-stat-label">Просмотров страниц</div></div>
      </div>
      <div class="sa-section-title">Посещения за последние 7 дней</div>
      <div class="sa-chart-row">${barsHtml}</div>
    `;
  }

  /* ── ЖУРНАЛ СОБЫТИЙ ─────────────────────────────────────────────── */
  function fillLog(body) {
    var logs = getLogs();
    if (!logs.length) {
      body.innerHTML = '<div class="sa-empty"><i class="fas fa-scroll"></i>Журнал пуст</div>';
      return;
    }
    var html = '<div class="sa-log-list">';
    logs.slice().reverse().forEach(function (e) {
      var dotCls = e.level === 2 ? 'l2' : 'l1';
      var badge  = e.level === 2 ? '⭐ Суперадмин' : 'Администратор';
      html += `
        <div class="sa-log-entry">
          <div class="sa-log-dot ${dotCls}"></div>
          <div class="sa-log-text">
            <strong style="color:#f0f0f0">${e.name || 'anonymous'}</strong>
            <span style="color:#666"> · ${badge}</span>
            <br><span style="color:#777">${e.browser} · ${e.platform} · стр. ${e.page}</span>
            ${e.actions && e.actions.length ? '<br><span style="color:#555;font-size:11px">' + e.actions.join('; ') + '</span>' : ''}
          </div>
          <div class="sa-log-time">${relTime(e.loginTime)}<br><span style="font-size:10px">${tsLabel(e.loginTime)}</span></div>
        </div>`;
    });
    html += '</div>';
    html += '<div style="margin-top:20px;text-align:right"><button id="sa-clear-log-btn" style="background:none;border:1px solid rgba(255,80,80,.3);color:#ff6b6b;padding:7px 16px;border-radius:6px;cursor:pointer;font-size:12px">Очистить журнал</button></div>';
    body.innerHTML = html;
    document.getElementById('sa-clear-log-btn').addEventListener('click', function () {
      if (confirm('Очистить весь журнал событий?')) {
        localStorage.removeItem(LOG_KEY);
        var panel = document.getElementById('sa-panel-log');
        if (panel) panel.remove();
        openPanel('log');
      }
    });
  }

  /* ── СИСТЕМНАЯ ИНФОРМАЦИЯ ───────────────────────────────────────── */
  function fillSystem(body) {
    var lsSize = 0;
    try { for (var k in localStorage) { if (localStorage.hasOwnProperty(k)) lsSize += (localStorage[k].length + k.length) * 2; } } catch {}
    var lsKb   = (lsSize / 1024).toFixed(1);
    var online  = navigator.onLine ? '<span class="sa-sys-val good">Онлайн ✓</span>' : '<span class="sa-sys-val warn">Офлайн</span>';
    var cookies = navigator.cookieEnabled ? '<span class="sa-sys-val good">Включены</span>' : '<span class="sa-sys-val warn">Отключены</span>';

    body.innerHTML = `
      <div class="sa-sys-grid">
        <div class="sa-sys-row"><div class="sa-sys-key">Браузер</div><div class="sa-sys-val">${getBrowser()}</div></div>
        <div class="sa-sys-row"><div class="sa-sys-key">Платформа / ОС</div><div class="sa-sys-val">${getPlatform()}</div></div>
        <div class="sa-sys-row"><div class="sa-sys-key">Разрешение экрана</div><div class="sa-sys-val">${screen.width}×${screen.height} (${screen.colorDepth}bit)</div></div>
        <div class="sa-sys-row"><div class="sa-sys-key">Viewport</div><div class="sa-sys-val">${window.innerWidth}×${window.innerHeight} px</div></div>
        <div class="sa-sys-row"><div class="sa-sys-key">Язык системы</div><div class="sa-sys-val">${navigator.language}</div></div>
        <div class="sa-sys-row"><div class="sa-sys-key">Временная зона</div><div class="sa-sys-val">${Intl.DateTimeFormat().resolvedOptions().timeZone}</div></div>
        <div class="sa-sys-row"><div class="sa-sys-key">Сеть</div>${online}</div>
        <div class="sa-sys-row"><div class="sa-sys-key">Cookie</div>${cookies}</div>
        <div class="sa-sys-row"><div class="sa-sys-key">localStorage занято</div><div class="sa-sys-val">${lsKb} КБ</div></div>
        <div class="sa-sys-row"><div class="sa-sys-key">Ключей в хранилище</div><div class="sa-sys-val">${localStorage.length}</div></div>
        <div class="sa-sys-row"><div class="sa-sys-key">Текущая страница</div><div class="sa-sys-val">${location.pathname.split('/').pop() || 'index'}</div></div>
        <div class="sa-sys-row"><div class="sa-sys-key">Текущий администратор</div><div class="sa-sys-val" style="color:#ffd700">${sessionStorage.getItem('adminName') || '—'}</div></div>
      </div>
      <button class="sa-logout-btn" id="sa-logout-btn"><i class="fas fa-sign-out-alt"></i> Выйти из панели управления</button>
    `;
    document.getElementById('sa-logout-btn').addEventListener('click', function () {
      sessionStorage.removeItem(S_KEY);
      sessionStorage.removeItem('adminName');
      var c = document.getElementById('adminButtonsContainer');
      if (c) c.classList.remove('admin-visible');
      var f = document.getElementById('floatingAdmin');
      if (f) { f.classList.remove('admin-visible'); f.classList.remove('show'); }
      var sa = document.getElementById('superAdminContainer');
      if (sa) { sa.classList.remove('super-visible'); sa.remove(); }
      var sm = document.getElementById('superAdminMobile');
      if (sm) { sm.classList.remove('super-visible'); sm.remove(); }
      document.querySelectorAll('.sa-modal').forEach(function (m) { m.remove(); });
    });
  }

  /* ════════════════════════════════════════════════════════════════════
     ПРИКОЛЮХИ ✨
  ════════════════════════════════════════════════════════════════════ */

  /* — Время-зависимое приветствие ──────────────────────────────────── */
  function getTimeGreeting() {
    var h = new Date().getHours();
    if (h < 5)  return '🌙 Ночной дозор, да?';
    if (h < 10) return '☀️ Доброе утро';
    if (h < 13) return '🌤 Добрый день';
    if (h < 18) return '🌇 Добрый вечер';
    if (h < 23) return '🌃 Поздновато уже...';
    return '🦉 Совиный режим активирован';
  }

  /* — Тряска модалки при неверном пароле ──────────────────────────── */
  function shakeModal() {
    var box = document.querySelector('.aam-box');
    if (!box) return;
    box.style.animation = 'none';
    box.style.transition = 'transform 0.05s';
    var seq = [10, -10, 8, -8, 5, -5, 2, 0];
    var i = 0;
    var iv = setInterval(function () {
      if (i >= seq.length) { clearInterval(iv); box.style.transform = ''; return; }
      box.style.transform = 'translateX(' + seq[i++] + 'px)';
    }, 55);
    box.style.boxShadow = '0 0 30px rgba(231,76,60,.6)';
    setTimeout(function () { box.style.boxShadow = ''; }, 500);
  }

  /* — Блокировка с обратным отсчётом ──────────────────────────────── */
  function startLockout(seconds) {
    lockedUntil = Date.now() + seconds * 1000;
    var btn = document.getElementById('aamSubmit');
    var err = document.getElementById('aamError');
    if (btn) btn.disabled = true;
    function tick() {
      var left = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (left <= 0) {
        clearInterval(lockCountdown);
        lockCountdown = null;
        failedAttempts = 0;
        if (btn) { btn.disabled = false; btn.textContent = 'Войти'; }
        if (err) err.textContent = '';
        return;
      }
      if (btn) btn.textContent = '⏳ Подождите ' + left + ' с...';
      if (err) err.textContent = '⚠️ Слишком много попыток. Попробуйте через ' + left + ' с.';
    }
    tick();
    lockCountdown = setInterval(tick, 500);
  }

  /* — Matrix rain ─────────────────────────────────────────────────── */
  function matrixRain(ms, cb) {
    var cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;z-index:1000000;pointer-events:none;opacity:0;transition:opacity 0.3s ease';
    cv.width  = innerWidth;
    cv.height = innerHeight;
    document.body.appendChild(cv);
    requestAnimationFrame(function () { cv.style.opacity = '1'; });

    var ctx   = cv.getContext('2d');
    var cols  = Math.floor(cv.width / 18);
    var drops = Array.from({ length: cols }, function () { return (Math.random() * 40) | 0; });
    var chars = 'アイウエオカキクケコサシスセソタナニヌネABCDEF0123456789$#@%&★';
    var raf;

    function draw() {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.font = '15px monospace';
      drops.forEach(function (y, i) {
        ctx.fillStyle = (i % 6 === 0) ? '#fff' : '#00ff41';
        ctx.fillText(chars[(Math.random() * chars.length) | 0], i * 18, y * 18);
        if (y * 18 > cv.height && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      });
      raf = requestAnimationFrame(draw);
    }
    draw();

    setTimeout(function () {
      cancelAnimationFrame(raf);
      cv.style.opacity = '0';
      setTimeout(function () { cv.remove(); if (cb) cb(); }, 320);
    }, ms);
  }

  /* — "ACCESS GRANTED" экран ──────────────────────────────────────── */
  function accessGrantedScreen(name, cb) {
    var el = document.createElement('div');
    el.style.cssText = [
      'position:fixed;inset:0;z-index:1000001',
      'background:#000',
      'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px',
      'opacity:0;transition:opacity 0.4s ease',
      'font-family:monospace'
    ].join(';');
    el.innerHTML = [
      '<div style="color:#00ff41;font-size:clamp(22px,5vw,52px);font-weight:900;letter-spacing:6px;',
        'text-shadow:0 0 20px #00ff41,0 0 50px #00ff41,0 0 80px #00ff41">ACCESS GRANTED</div>',
      '<div style="color:#ffd700;font-size:clamp(13px,2.5vw,20px);letter-spacing:3px;',
        'text-shadow:0 0 12px #ffd700">▶ ДОБРО ПОЖАЛОВАТЬ, ' + ((name || 'СУПЕРАДМИН').toUpperCase()) + '</div>',
      '<div style="color:#1a6e33;font-size:12px;letter-spacing:4px;margin-top:8px">',
        '★★ SUPERADMIN · ПОЛНЫЙ ДОСТУП · УРОВЕНЬ 2 ★★</div>'
    ].join('');
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.style.opacity = '1'; });
    setTimeout(function () {
      el.style.opacity = '0';
      setTimeout(function () { el.remove(); if (cb) cb(); }, 400);
    }, 2100);
  }

  /* — Золотой импульс при входе L1 ────────────────────────────────── */
  function goldenFlash(cb) {
    var fl = document.createElement('div');
    fl.style.cssText = 'position:fixed;inset:0;z-index:999997;pointer-events:none;background:rgba(255,215,0,0.12);transition:opacity 0.6s ease';
    document.body.appendChild(fl);
    requestAnimationFrame(function () {
      fl.style.opacity = '0';
      setTimeout(function () { fl.remove(); if (cb) cb(); }, 620);
    });
  }

  /* — Паника-кнопка: тройной Escape ───────────────────────────────── */
  (function setupPanic() {
    var escCount = 0, escTimer;
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      escCount++;
      clearTimeout(escTimer);
      escTimer = setTimeout(function () { escCount = 0; }, 600);
      if (escCount >= 3) {
        escCount = 0;
        var c = document.getElementById('adminButtonsContainer');
        if (c) c.classList.remove('admin-visible');
        var f = document.getElementById('floatingAdmin');
        if (f) { f.classList.remove('admin-visible'); f.classList.remove('show'); }
        var sa = document.getElementById('superAdminContainer');
        if (sa) sa.classList.remove('super-visible');
        var sm = document.getElementById('superAdminMobile');
        if (sm) sm.classList.remove('super-visible');
        document.querySelectorAll('.sa-modal').forEach(function (m) { m.classList.remove('active'); });
        sessionStorage.removeItem(S_KEY);
        sessionStorage.removeItem('adminName');
        /* мигнуть красным — сигнал паники */
        var panic = document.createElement('div');
        panic.style.cssText = 'position:fixed;inset:0;z-index:999999;pointer-events:none;background:rgba(220,50,50,0.18);transition:opacity 0.5s';
        document.body.appendChild(panic);
        requestAnimationFrame(function () {
          panic.style.opacity = '0';
          setTimeout(function () { panic.remove(); }, 520);
        });
      }
    });
  })();

  /* — Консольное послание суперадмину ─────────────────────────────── */
  function secretConsoleMessage(name) {
    var styles = [
      'background:linear-gradient(135deg,#0d0d1a,#1a1a3e);color:#ffd700;padding:10px 24px;font-size:14px;font-weight:bold;border-left:4px solid #ffd700;letter-spacing:1px',
      'color:#4ade80;font-size:11px',
      'color:#555;font-size:10px'
    ];
    console.log('%c★ SUPERADMIN SESSION STARTED', styles[0]);
    console.log('%c Добро пожаловать, ' + (name || 'Суперадмин') + '! Вся власть над сайтом в ваших руках.', styles[1]);
    console.log('%c Сессия активна до закрытия вкладки. Тройной ESC — экстренный выход.', styles[2]);
  }

  /* ════════════════════════════════════════════════════════════════════
     ПЕРЕХВАТ ПОИСКА
  ════════════════════════════════════════════════════════════════════ */
  function attachSearchInterceptor(input) {
    if (!input || input.__adminWatched) return;
    input.__adminWatched = true;
    input.addEventListener('input', function () {
      if (input.value.trim().toLowerCase() === 'admin') {
        input.value = '';
        openAuthModal();
      }
    });
  }

  /* ════════════════════════════════════════════════════════════════════
     ИНИЦИАЛИЗАЦИЯ
  ════════════════════════════════════════════════════════════════════ */
  function init() {
    trackPageView();
    createAuthModal();

    var level = sessionStorage.getItem(S_KEY);
    if (level === '1' || level === '2') showLevel1();
    if (level === '2') showLevel2();

    var ids = ['mainSearchInput', 'searchInput', 'productSearch'];
    function attach() { ids.forEach(function (id) { attachSearchInterceptor(document.getElementById(id)); }); }
    attach();
    setTimeout(attach, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
