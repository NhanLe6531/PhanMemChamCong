(function () {
  'use strict';

  var LOCAL_ANALYTICS_KEY = 'chamcong_local_analytics_v1';
  var SESSION_STORAGE_KEY = 'cc_sess_id';
  var HEARTBEAT_MS = 25000;

  function getConfig() {
    if (typeof window.getChamCongAnalyticsConfig === 'function') {
      return window.getChamCongAnalyticsConfig();
    }
    return window.CHAMCONG_ANALYTICS_CONFIG || { ga4MeasurementId: '', firebase: {} };
  }

  function getSessionId() {
    try {
      var existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (existing) return existing;
      var rnd = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      sessionStorage.setItem(SESSION_STORAGE_KEY, rnd);
      return rnd;
    } catch (_) {
      return 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    }
  }

  function getNormalizedPage() {
    var path = (window.location && window.location.pathname) || '/';
    path = path.replace(/^\/PhanMemChamCong\//i, '/');
    if (path === '' || path === '/index.html') return '/';
    return path;
  }

  function getDeviceType() {
    var w = window.innerWidth || 1024;
    var ua = (navigator && navigator.userAgent) || '';
    if (w < 768 || /Android|iPhone|iPad|iPod|Mobile/i.test(ua)) {
      return 'mobile';
    }
    return 'desktop';
  }

  function getTodayKey() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function pruneOldDays(daysObj, keepDays) {
    var keys = Object.keys(daysObj || {}).sort();
    if (keys.length <= keepDays) return daysObj;
    var removeCount = keys.length - keepDays;
    for (var i = 0; i < removeCount; i++) {
      delete daysObj[keys[i]];
    }
    return daysObj;
  }

  function updateLocalAnalytics(sessionId, page, device, state, startedAt, durationSec) {
    try {
      var raw = localStorage.getItem(LOCAL_ANALYTICS_KEY);
      var store = raw ? JSON.parse(raw) : { presence: {}, days: {} };
      if (!store.presence) store.presence = {};
      if (!store.days) store.days = {};

      var now = Date.now();
      store.presence[sessionId] = {
        page: page,
        device: device,
        state: state,
        startedAt: startedAt,
        lastSeen: now,
        durationSec: durationSec
      };

      // Prune stale local presence older than 3 minutes
      Object.keys(store.presence).forEach(function (k) {
        if (now - (store.presence[k].lastSeen || 0) > 180000) {
          delete store.presence[k];
        }
      });

      var today = getTodayKey();
      if (!store.days[today]) store.days[today] = {};
      store.days[today][sessionId] = {
        page: page,
        device: device,
        durationSec: durationSec,
        lastSeen: now
      };
      store.days = pruneOldDays(store.days, 7);
      localStorage.setItem(LOCAL_ANALYTICS_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function removeLocalPresence(sessionId) {
    try {
      var raw = localStorage.getItem(LOCAL_ANALYTICS_KEY);
      if (!raw) return;
      var store = JSON.parse(raw);
      if (store && store.presence && store.presence[sessionId]) {
        delete store.presence[sessionId];
        localStorage.setItem(LOCAL_ANALYTICS_KEY, JSON.stringify(store));
      }
    } catch (_) {}
  }

  function initGA4(measurementId) {
    if (!measurementId || !/^G-[A-Z0-9]+$/i.test(measurementId)) return;
    try {
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', measurementId, { anonymize_ip: true });

      var script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
      document.head.appendChild(script);
    } catch (_) {}
  }

  function sendFirebasePut(url, payload, useKeepalive) {
    try {
      fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: Boolean(useKeepalive)
      }).catch(function () {});
    } catch (_) {}
  }

  function sendFirebaseDelete(url) {
    try {
      fetch(url, {
        method: 'DELETE',
        keepalive: true
      }).catch(function () {});
    } catch (_) {}
  }

  function startTracker() {
    var cfg = getConfig();
    if (cfg.ga4MeasurementId) {
      initGA4(cfg.ga4MeasurementId);
    }

    var sessionId = getSessionId();
    var page = getNormalizedPage();
    var device = getDeviceType();
    var startedAt = Date.now();
    var activeSeconds = 0;
    var dbUrl = (cfg.firebase && cfg.firebase.databaseURL) || '';

    // 1-second visible engagement timer
    setInterval(function () {
      if (document.visibilityState === 'visible') {
        activeSeconds += 1;
      }
    }, 1000);

    function syncHeartbeat(useKeepalive) {
      var now = Date.now();
      var state = document.visibilityState === 'visible' ? 'active' : 'background';
      updateLocalAnalytics(sessionId, page, device, state, startedAt, activeSeconds);

      if (!dbUrl) return;
      var presenceUrl = dbUrl + '/presence/' + encodeURIComponent(sessionId) + '.json';
      var sessionUrl = dbUrl + '/sessions/' + getTodayKey() + '/' + encodeURIComponent(sessionId) + '.json';

      sendFirebasePut(presenceUrl, {
        page: page,
        device: device,
        state: state,
        startedAt: startedAt,
        lastSeen: now,
        durationSec: activeSeconds
      }, useKeepalive);

      sendFirebasePut(sessionUrl, {
        page: page,
        device: device,
        durationSec: activeSeconds,
        lastSeen: now
      }, useKeepalive);
    }

    // Initial ping
    syncHeartbeat(false);

    // Periodic heartbeat even when tab is open in background
    setInterval(function () {
      syncHeartbeat(false);
    }, HEARTBEAT_MS);

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        syncHeartbeat(true);
      } else if (document.visibilityState === 'visible') {
        syncHeartbeat(false);
      }
    });

    window.addEventListener('pagehide', function () {
      syncHeartbeat(true);
      removeLocalPresence(sessionId);
      if (dbUrl) {
        sendFirebaseDelete(dbUrl + '/presence/' + encodeURIComponent(sessionId) + '.json');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startTracker);
  } else {
    startTracker();
  }
})();
