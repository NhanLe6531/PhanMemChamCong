(function () {
  function initArticleAdZones() {
    var baseCfg = window.CHAMCONG_ADSENSE_CONFIG || { client: 'ca-pub-8127108819992526', slots: {} };
    var client = baseCfg.client || 'ca-pub-8127108819992526';
    var storedSlots = {};

    try {
      var raw = localStorage.getItem('atwork_student_clean_v4');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.adConfig) {
          if (parsed.adConfig.adsensePubId && /^ca-pub-\d{10,}$/.test(parsed.adConfig.adsensePubId)) {
            client = parsed.adConfig.adsensePubId;
          }
          if (parsed.adConfig.slots && typeof parsed.adConfig.slots === 'object') {
            storedSlots = parsed.adConfig.slots;
          }
        }
      }
    } catch (e) {}

    var isPreview = false;
    try {
      isPreview = localStorage.getItem('chamcong_ad_preview') === '1';
    } catch (e) {}

    var zoneLabels = {
      articleTop: 'Khung QC Bài viết #1 — Đầu bài viết',
      articleBottom: 'Khung QC Bài viết #2 — Cuối bài viết',
      weatherMid: 'Khung QC Trang Thời Tiết',
      videoMid: 'Khung QC Trang Video',
      employeesMid: 'Khung QC Trang Nhân Viên',
      timesheetMid: 'Khung QC Trang Bảng Công',
      payrollMid: 'Khung QC Trang Tính Lương'
    };

    var zones = document.querySelectorAll('.ad-slot-zone[data-ad-zone]');
    zones.forEach(function (el) {
      var zoneName = el.getAttribute('data-ad-zone');
      var slotId = String((storedSlots[zoneName] || (baseCfg.slots && baseCfg.slots[zoneName]) || '')).trim();
      var isValidSlot = /^\d{6,}$/.test(slotId);
      var isValidClient = /^ca-pub-\d{10,}$/.test(client);

      if (isValidClient && isValidSlot) {
        el.classList.remove('hidden', 'ad-zone-preview');
        el.classList.add('ad-zone-container');
        el.innerHTML =
          '<p class="ad-zone-label">Quảng cáo</p>' +
          '<ins class="adsbygoogle" style="display:block" data-ad-client="' + client + '" data-ad-slot="' + slotId + '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (err) {}
      } else if (isPreview) {
        el.classList.remove('hidden');
        el.classList.add('ad-zone-container', 'ad-zone-preview');
        el.innerHTML =
          '<p class="ad-zone-preview-title">' + (zoneLabels[zoneName] || ('Khung QC: ' + zoneName)) + '</p>' +
          '<p class="ad-zone-preview-sub">Sẵn sàng cho Google Auto Ads hoặc nhập Ad Slot ID trong cài đặt (chạm 5 lần vào logo app).</p>';
      } else {
        el.classList.add('hidden');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initArticleAdZones);
  } else {
    initArticleAdZones();
  }
})();
