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

    /* ---------- «Небо дня»: место времени на дуге, 0 — подъём в 7:00, 1 — сон в 23:00 ---------- */
    var WAKE = 7 * 60, BED = 23 * 60;
    function draw(vault, minutes) {
      var part = (minutes - WAKE) / (BED - WAKE);
      var sun = vault.querySelector('.sun');
      var night = part < 0 || part > 1;
      sun.classList.toggle('moon', night);
      var p = night ? 0.5 : part;
      var a = Math.PI * (1 - p);
      sun.style.left = (50 + 50 * Math.cos(a)) + '%';
      sun.style.top = (night ? 40 : 100 - 100 * Math.sin(a)) + '%';
      var d = '';
      if (!night) {
        for (var i = 0; i <= 60; i++) {
          var b = Math.PI * (1 - p * i / 60);
          d += (i ? 'L' : 'M') + (50 + 50 * Math.cos(b)).toFixed(2) + ' ' + (100 - 100 * Math.sin(b)).toFixed(2);
        }
      }
      vault.querySelector('.passed').setAttribute('d', d);
    }
    function clock(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + Math.round(m % 60)).slice(-2); }

    // Первый экран: солнце стоит там, где оно у посетителя сейчас.
    var hero = document.querySelector('.hero .vault');
    if (hero) {
      var tick = function () { var t = new Date(); draw(hero, t.getHours() * 60 + t.getMinutes()); };
      tick();
      window.setInterval(tick, 60000);
    }

    // «Один день»: солнце идёт по дуге вместе с прокруткой.
    var sky = document.querySelector('.day-sky');
    if (sky) {
      var moments = Array.prototype.slice.call(document.querySelectorAll('.moments li'));
      var at = moments.map(function (li) { var v = li.getAttribute('data-time').split(':'); return v[0] * 60 + +v[1]; });
      var hours = sky.querySelector('.time');
      var smooth = !(motionQuery && motionQuery.matches);
      var waiting = false;
      var follow = function () {
        waiting = false;
        var line = window.innerHeight * (window.innerWidth < 900 ? 0.45 : 0.5);
        var mid = moments.map(function (li) { var r = li.getBoundingClientRect(); return r.top + r.height / 2; });
        var i = 0;
        while (i < mid.length - 1 && mid[i + 1] <= line) i++;
        var minutes = at[i];
        if (smooth && i < mid.length - 1 && line > mid[i]) minutes += (at[i + 1] - at[i]) * (line - mid[i]) / (mid[i + 1] - mid[i]);
        draw(sky.querySelector('.vault'), minutes);
        hours.textContent = clock(Math.round(minutes / 5) * 5);
        var near = 0;
        for (var k = 1; k < mid.length; k++) if (Math.abs(mid[k] - line) < Math.abs(mid[near] - line)) near = k;
        for (var n = 0; n < moments.length; n++) moments[n].classList.toggle('now', n === near);
      };
      var ask = function () { if (!waiting) { waiting = true; window.requestAnimationFrame(follow); } };
      window.addEventListener('scroll', ask, { passive: true });
      window.addEventListener('resize', ask);
      follow();
    }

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
      var cta = document.querySelector('[data-cta]');
      var label = mine.getAttribute('data-cta-label');
      if (cta && label) cta.querySelector('.cta-text').textContent = label;
    }
    select(mine || tabs[0], false);
    var box = tablist.closest ? tablist.closest('.get') : null;
    if (box) box.classList.add('ready');
  });
})();
