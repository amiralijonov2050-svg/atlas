/* ИИ-помощник по делам — маленький скрипт сайта.
   Без трекеров и внешних запросов. Подключается в <head> без defer:
   тема ставится сразу, чтобы страница не мигала. Остальное — после загрузки. */
(function () {
  'use strict';

  var root = document.documentElement;
  var KEY = 'theme';
  root.classList.add('js');

  function readTheme() {
    try {
      var v = window.localStorage.getItem(KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch (e) {
      return null;
    }
  }
  function saveTheme(v) {
    try {
      window.localStorage.setItem(KEY, v);
    } catch (e) { /* хранилище недоступно — тема просто не запомнится */ }
  }

  var stored = readTheme();
  if (stored) root.setAttribute('data-theme', stored);

  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function isDark() {
    var t = root.getAttribute('data-theme');
    if (t) return t === 'dark';
    return !!(darkQuery && darkQuery.matches);
  }

  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  onReady(function () {
    /* ---------- Переключатель темы ---------- */
    var toggles = document.querySelectorAll('.theme-toggle');
    function syncToggles() {
      var dark = isDark();
      var meta = document.querySelector('meta[name="theme-color"]:not([media])');
      if (meta) meta.setAttribute('content', dark ? '#0a0c14' : '#f5f7fc');
      for (var i = 0; i < toggles.length; i++) {
        toggles[i].setAttribute('aria-pressed', dark ? 'true' : 'false');
      }
    }
    for (var i = 0; i < toggles.length; i++) {
      toggles[i].addEventListener('click', function () {
        var next = isDark() ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        saveTheme(next);
        syncToggles();
      });
    }
    if (darkQuery) {
      var onSystem = function () { if (!root.getAttribute('data-theme')) syncToggles(); };
      if (darkQuery.addEventListener) darkQuery.addEventListener('change', onSystem);
      else if (darkQuery.addListener) darkQuery.addListener(onSystem);
    }
    syncToggles();

    /* ---------- Появление блоков при прокрутке ---------- */
    var reveal = document.querySelectorAll('.reveal');
    var reduce = motionQuery && motionQuery.matches;
    if (!reduce && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
      for (var r = 0; r < reveal.length; r++) io.observe(reveal[r]);
    } else {
      for (var s = 0; s < reveal.length; s++) reveal[s].classList.add('in');
    }
    // При печати показываем всё сразу.
    window.addEventListener('beforeprint', function () {
      for (var p = 0; p < reveal.length; p++) reveal[p].classList.add('in');
    });

    /* ---------- Выбор устройства ---------- */
    var tablist = document.querySelector('.devices[role="tablist"]');
    if (!tablist) return;
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    function detectPlatform() {
      var ua = navigator.userAgent || '';
      var hint = (navigator.userAgentData && navigator.userAgentData.platform) || '';
      if (/android/i.test(hint) || /android/i.test(ua)) return 'android';
      if (/iphone|ipad|ipod/i.test(ua)) return 'iphone';
      // iPad с iPadOS 13+ представляется как Mac, но у него есть сенсорный экран.
      if (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return 'iphone';
      if (/mac/i.test(hint) || /macintosh|mac os x/i.test(ua)) return 'mac';
      if (/win/i.test(hint) || /windows/i.test(ua)) return 'windows';
      return null;
    }

    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(idx + 1) % tabs.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(idx - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });

    var platform = detectPlatform();
    var mine = null;
    if (platform) {
      mine = tablist.querySelector('[data-platform="' + platform + '"]');
    }
    if (mine) {
      mine.classList.add('is-mine');
      var badge = mine.querySelector('.mine');
      if (badge) badge.hidden = false;
      var cta = document.querySelector('[data-cta]');
      var label = mine.getAttribute('data-cta-label');
      if (cta && label) cta.querySelector('.cta-text').textContent = label;
    }
    select(mine || tabs[0], false);
    var box = tablist.closest ? tablist.closest('.get') : null;
    if (box) box.classList.add('ready');
  });
})();
