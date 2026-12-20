(function () {
  'use strict';

  var OVERRIDE_KEY = 'chamcong_analytics_override_v1';

  window.CHAMCONG_ANALYTICS_CONFIG = {
    ga4MeasurementId: 'G-W0YR8EESMS',
    firebase: {
      apiKey: 'AIzaSyDVvwYVTY8SXhAd7bC81vRgV3DAe8bfpSM',
      authDomain: 'webchamcong-stats.firebaseapp.com',
      databaseURL: 'https://webchamcong-stats-default-rtdb.asia-southeast1.firebasedatabase.app',
      projectId: 'webchamcong-stats',
      appId: '1:907335659914:web:ea7d69b70f2314cca15873'
    }
  };

  window.getChamCongAnalyticsConfig = function () {
    var base = window.CHAMCONG_ANALYTICS_CONFIG || {};
    var baseFb = base.firebase || {};
    var override = null;
    try {
      var raw = localStorage.getItem(OVERRIDE_KEY);
      if (raw) override = JSON.parse(raw);
    } catch (_) {
      override = null;
    }

    var ovFb = (override && override.firebase) || {};
    return {
      ga4MeasurementId: ((override && override.ga4MeasurementId) || base.ga4MeasurementId || '').trim(),
      firebase: {
        apiKey: (ovFb.apiKey || baseFb.apiKey || '').trim(),
        authDomain: (ovFb.authDomain || baseFb.authDomain || '').trim(),
        databaseURL: (ovFb.databaseURL || baseFb.databaseURL || '').trim().replace(/\/+$/, ''),
        projectId: (ovFb.projectId || baseFb.projectId || '').trim(),
        appId: (ovFb.appId || baseFb.appId || '').trim()
      }
    };
  };
})();
