(function () {
  try {
    localStorage.removeItem('smarthr_mobile_state_v1');
    localStorage.removeItem('atwork_vinkatech_state_v2');
    localStorage.removeItem('atwork_student_clean_v3');
  } catch (e) {}

  const STORAGE_KEY = 'atwork_student_clean_v4';
  const PAGE_NAME = document.body ? (document.body.getAttribute('data-page') || 'checkin') : 'checkin';
  const PAGE_URLS = {
    checkin: './index.html',
    employees: './nhan-vien.html',
    timesheet: './bang-cong.html',
    payroll: './tinh-luong.html'
  };

  function getRealTodayParts() {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate()
    };
  }

  function getCurrentYearMonth() {
    const t = getRealTodayParts();
    return t.year + '-' + String(t.month).padStart(2, '0');
  }

  function getTodayString() {
    const t = getRealTodayParts();
    return t.year + '-' + String(t.month).padStart(2, '0') + '-' + String(t.day).padStart(2, '0');
  }

  function getNowTimeString() {
    const now = new Date();
    return String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const defaultState = {
    role: 'employee',
    activeTab: 'checkin',
    activeMonth: getCurrentYearMonth(),
    defaultShiftHours: 6,
    activeWorkplaceId: 'WP01',
    activeEmployeeId: '',
    selectedShift: 'Ca A (6 tiếng)',
    gpsModeIndex: 0,
    workplaces: [],
    employees: [],
    logs: [],
    leaves: [],
    shiftTasks: [],
    cashbook: [],
    savedMonths: []
  };

  let state = loadState();
  let attendanceChartInstance = null;
  let currentPayslipText = '';
  let adRotationIndex = 0;
  let modalSelectedShifts = [];
  let isShiftConfigOpen = false;
  let isSetupDrawerOpen = false;
  const mountedAdZones = {};

  const sampleAds = Array.isArray(window.CHAMCONG_SAMPLE_ADS) ? window.CHAMCONG_SAMPLE_ADS : [];

  function clampShiftRate(val) {
    const n = Number(val);
    if (isNaN(n) || n < 0) return 0;
    if (n > 100000) return 100000;
    return Math.round(n);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.employees)) {
          if (!parsed.activeMonth) parsed.activeMonth = getCurrentYearMonth();
          if (!parsed.savedMonths) parsed.savedMonths = [];
          if (!parsed.defaultShiftHours) parsed.defaultShiftHours = 6;
          return parsed;
        }
      }
    } catch (err) {}
    return JSON.parse(JSON.stringify(defaultState));
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {}
  }

  function ensureAdConfig() {
    if (!state.adConfig) {
      state.adConfig = {
        adsensePubId: 'ca-pub-8127108819992526',
        adsenseSlotId: '',
        slots: {
          midCalendar: '',
          preEditorial: '',
          bottomPage: '',
          employeesMid: '',
          timesheetMid: '',
          payrollMid: ''
        },
        affiliateUrl: '',
        affiliateSponsor: '',
        affiliateTitle: '',
        impressions: 0,
        clicks: 0
      };
    }
    if (!state.adConfig.adsensePubId) {
      state.adConfig.adsensePubId = 'ca-pub-8127108819992526';
    }
    if (!state.adConfig.slots) {
      state.adConfig.slots = {
        midCalendar: state.adConfig.adsenseSlotId || '',
        preEditorial: '',
        bottomPage: '',
        employeesMid: '',
        timesheetMid: '',
        payrollMid: ''
      };
    }
    if (state.adConfig.affiliateUrl === 'https://affiliate.shopee.vn/') {
      state.adConfig.affiliateUrl = '';
    }
    return state.adConfig;
  }

  function mountAllAdsenseZones(cfg) {
    const globalCfg = window.CHAMCONG_ADSENSE_CONFIG || { client: 'ca-pub-8127108819992526', slots: {} };
    const pubId = ((cfg && cfg.adsensePubId) || globalCfg.client || '').trim();
    const isValidPub = /^ca-pub-\d{10,}$/.test(pubId);
    let isPreview = false;
    try {
      isPreview = localStorage.getItem('chamcong_ad_preview') === '1';
    } catch (e) {}

    const zoneLabels = {
      midCalendar: 'Khung QC #1 — Dưới Lịch Chấm Công',
      preEditorial: 'Khung QC #2 — Trên Cẩm Nang & FAQ',
      bottomPage: 'Khung QC #3 — Cuối Trang (Trên Footer)',
      employeesMid: 'Khung QC Trang Nhân Viên',
      timesheetMid: 'Khung QC Trang Bảng Công',
      payrollMid: 'Khung QC Trang Tính Lương'
    };

    const zones = document.querySelectorAll('.ad-slot-zone[data-ad-zone]');
    zones.forEach(function (container) {
      const zoneName = container.getAttribute('data-ad-zone');
      const rawSlot = (cfg.slots && cfg.slots[zoneName]) ||
        (zoneName === 'midCalendar' ? cfg.adsenseSlotId : '') ||
        (globalCfg.slots && globalCfg.slots[zoneName]) || '';
      const slotId = String(rawSlot).trim();
      const isValidSlot = /^\d{6,}$/.test(slotId);

      if (isValidPub && isValidSlot) {
        const unitKey = pubId + ':' + slotId;
        container.classList.remove('hidden', 'ad-zone-preview');
        container.classList.add('ad-zone-container');
        if (mountedAdZones[zoneName] === unitKey) return;
        mountedAdZones[zoneName] = unitKey;

        if (!document.getElementById('adsenseScriptTag')) {
          const sc = document.createElement('script');
          sc.id = 'adsenseScriptTag';
          sc.async = true;
          sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(pubId);
          sc.crossOrigin = 'anonymous';
          document.head.appendChild(sc);
        }

        container.innerHTML =
          '<p class="ad-zone-label">Quảng cáo</p>' +
          '<ins class="adsbygoogle" style="display:block" ' +
          'data-ad-client="' + escapeHtml(pubId) + '" ' +
          'data-ad-slot="' + escapeHtml(slotId) + '" ' +
          'data-ad-format="auto" data-full-width-responsive="true"></ins>';
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (e) {}
      } else if (isPreview) {
        delete mountedAdZones[zoneName];
        container.classList.remove('hidden');
        container.classList.add('ad-zone-container', 'ad-zone-preview');
        container.innerHTML =
          '<p class="ad-zone-preview-title">' + escapeHtml(zoneLabels[zoneName] || ('Khung QC: ' + zoneName)) + '</p>' +
          '<p class="ad-zone-preview-sub">Sẵn sàng cho Google Auto Ads hoặc hiển thị đơn vị QC khi bạn điền Slot ID trong Cài đặt QC.</p>';
      } else {
        delete mountedAdZones[zoneName];
        container.classList.add('hidden');
        container.classList.remove('ad-zone-preview');
        container.innerHTML = '';
      }
    });
  }

  function renderAdCardByIndex(idx) {
    if (!sampleAds.length) return;
    const cfg = ensureAdConfig();
    const normalizedIdx = ((idx % sampleAds.length) + sampleAds.length) % sampleAds.length;
    const ad = sampleAds[normalizedIdx];
    const sponsorText = cfg.affiliateSponsor ? cfg.affiliateSponsor : ad.sponsor;
    const headlineText = cfg.affiliateTitle ? cfg.affiliateTitle : ad.headline;
    const targetUrl = (cfg.affiliateUrl && cfg.affiliateUrl !== 'https://affiliate.shopee.vn/') ? cfg.affiliateUrl : ad.url;

    const elSponsor = document.getElementById('adSponsorName');
    const elTag = document.getElementById('adBadgeTag');
    const elIcon = document.getElementById('adIconBox');
    const elBg = document.getElementById('adBannerBg');
    const elHeadline = document.getElementById('adHeadline');
    const elDesc = document.getElementById('adDescription');
    const imgEl = document.getElementById('adProductImage');
    const salePriceEl = document.getElementById('adSalePrice');
    const oldPriceEl = document.getElementById('adOldPrice');
    const discountEl = document.getElementById('adDiscountBadge');
    const voucherEl = document.getElementById('adVoucherPill');
    const soldEl = document.getElementById('adSoldBadge');
    const dealIndexEl = document.getElementById('adDealIndexLabel');
    const linkEl = document.getElementById('btnClickAdCta');
    const thumbsContainer = document.getElementById('adProductThumbs');

    if (elSponsor) elSponsor.textContent = sponsorText;
    if (elTag) elTag.textContent = ad.tag;
    if (elIcon) elIcon.textContent = ad.icon;
    if (elBg) elBg.className = ad.bg;
    if (elHeadline) elHeadline.textContent = headlineText;
    if (elDesc) elDesc.textContent = ad.desc;
    if (imgEl && ad.image) imgEl.src = ad.image;
    if (salePriceEl) salePriceEl.textContent = ad.salePrice || '129.000₫';
    if (oldPriceEl) oldPriceEl.textContent = ad.oldPrice || '250.000₫';
    if (discountEl) discountEl.textContent = ad.discount || '-48%';
    if (voucherEl) voucherEl.textContent = ad.voucher || 'Freeship 0Đ';
    if (soldEl) soldEl.textContent = ad.sold || '⭐ 4.9 • Đã bán 10k+';
    if (dealIndexEl) dealIndexEl.textContent = 'Deal #' + (normalizedIdx + 1) + '/' + sampleAds.length;
    if (linkEl) linkEl.setAttribute('data-target-url', targetUrl);

    if (thumbsContainer) {
      thumbsContainer.innerHTML = sampleAds.map(function (item, i) {
        const activeRing = (i === normalizedIdx)
          ? 'ring-2 ring-[#ee4d2d] scale-105 opacity-100'
          : 'opacity-65 hover:opacity-100';
        return (
          '<button type="button" data-ad-thumb="' + i + '" class="rounded-lg overflow-hidden border border-slate-200 h-9 bg-white transition ' + activeRing + '">' +
            '<img src="' + escapeHtml(item.image) + '" loading="lazy" alt="Deal ' + (i + 1) + '" class="w-full h-full object-cover" />' +
          '</button>'
        );
      }).join('');
    }
  }

  function showInterstitialAd(forceShow) {
    if (!sampleAds.length) return;
    const modal = document.getElementById('modalInterstitialAd');
    if (!modal) return;

    const COOL_DOWN_TIME = 5 * 60 * 1000;
    const lastAdTime = Number(localStorage.getItem('last_ad_shown_time') || 0);
    const now = Date.now();
    if (!forceShow && (now - lastAdTime < COOL_DOWN_TIME)) return;

    localStorage.setItem('last_ad_shown_time', String(now));
    const cfg = ensureAdConfig();
    cfg.impressions = Number(cfg.impressions || 0) + 1;
    saveState();

    const currentIdx = adRotationIndex % sampleAds.length;
    adRotationIndex += 1;
    renderAdCardByIndex(currentIdx);

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeInterstitialAd() {
    const modal = document.getElementById('modalInterstitialAd');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function formatMonthTitle(ym) {
    if (!ym || !ym.includes('-')) return formatMonthTitle(getCurrentYearMonth());
    const parts = ym.split('-');
    return 'Tháng ' + parts[1] + '/' + parts[0];
  }

  function getDaysInMonth(ym) {
    const parts = (ym || getCurrentYearMonth()).split('-').map(Number);
    const year = parts[0] || getRealTodayParts().year;
    const month = parts[1] || getRealTodayParts().month;
    return new Date(year, month, 0).getDate();
  }

  function getFirstDayOffsetMonday(ym) {
    const parts = (ym || getCurrentYearMonth()).split('-').map(Number);
    const year = parts[0] || getRealTodayParts().year;
    const month = parts[1] || getRealTodayParts().month;
    const dow = new Date(year, month - 1, 1).getDay();
    return dow === 0 ? 6 : dow - 1;
  }

  function getEmpCalendarForMonth(emp, ym) {
    if (!emp) return {};
    if (!emp.monthlyData) emp.monthlyData = {};
    const key = ym || state.activeMonth || getCurrentYearMonth();
    if (!emp.monthlyData[key]) {
      emp.monthlyData[key] = {};
    }
    return emp.monthlyData[key];
  }

  function isFutureDay(ym, dayNum) {
    const today = getRealTodayParts();
    const parts = (ym || getCurrentYearMonth()).split('-').map(Number);
    const y = parts[0] || today.year;
    const m = parts[1] || today.month;
    if (y > today.year) return true;
    if (y < today.year) return false;
    if (m > today.month) return true;
    if (m < today.month) return false;
    return Number(dayNum) > today.day;
  }

  function getEditableDefaultDayForMonth(ym) {
    const targetYm = ym || state.activeMonth || getCurrentYearMonth();
    if (targetYm === getCurrentYearMonth()) return getRealTodayParts().day;
    const days = getDaysInMonth(targetYm);
    for (let d = days; d >= 1; d--) {
      if (!isFutureDay(targetYm, d)) return d;
    }
    return 1;
  }

  function showToast(message, isWarning) {
    const toastBox = document.getElementById('toastBox');
    const toastMessage = document.getElementById('toastMessage');
    const toastIcon = document.getElementById('toastIcon');
    if (!toastBox || !toastMessage || !toastIcon) return;
    toastMessage.textContent = message;
    toastIcon.className = isWarning
      ? 'w-2 h-2 rounded-full bg-amber-400 shrink-0'
      : 'w-2 h-2 rounded-full bg-emerald-400 shrink-0';
    toastBox.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-2');
    toastBox.classList.add('opacity-100', 'translate-y-0');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(function () {
      toastBox.classList.add('opacity-0', 'pointer-events-none', 'translate-y-2');
      toastBox.classList.remove('opacity-100', 'translate-y-0');
    }, 2600);
  }

  function formatCurrency(val) {
    return Number(val || 0).toLocaleString('vi-VN') + ' ₫';
  }

  function getInitials(fullName) {
    if (!fullName) return 'SV';
    const clean = fullName.split('(')[0].trim();
    const parts = clean.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getEmployeeById(empId) {
    if (!state.employees || state.employees.length === 0) return null;
    return state.employees.find(function (e) { return e.id === empId; }) || state.employees[0];
  }

  function calculateHoursBetween(inTime, outTime) {
    if (!inTime || !outTime) return 0;
    const p1 = inTime.split(':').map(Number);
    const p2 = outTime.split(':').map(Number);
    let mins = (p2[0] * 60 + p2[1]) - (p1[0] * 60 + p1[1]);
    if (mins <= 0) mins += 24 * 60;
    const hrs = Math.round((mins / 60) * 10) / 10;
    return hrs > 0.5 ? hrs : 0.5;
  }

  function updateLiveClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const clockEl = document.getElementById('liveClockText');
    if (clockEl) clockEl.textContent = hh + ':' + mm + ':' + ss;
    const dateEl = document.getElementById('liveDateText');
    if (dateEl) {
      dateEl.textContent = String(now.getDate()).padStart(2, '0') + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + now.getFullYear();
    }

    const activeEmp = getEmployeeById(state.activeEmployeeId);
    const todayLog = activeEmp
      ? state.logs.find(function (l) { return l.empId === activeEmp.id && l.date === getTodayString(); })
      : null;
    const todayHrsEl = document.getElementById('todayWorkHours');
    if (todayLog && !todayLog.outTime && todayHrsEl && todayLog.inTime) {
      const p = todayLog.inTime.split(':').map(Number);
      const startMins = p[0] * 60 + p[1];
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const diffMins = Math.max(0, nowMins - startMins);
      const h = Math.floor(diffMins / 60);
      const m = diffMins % 60;
      todayHrsEl.textContent = h + 'h ' + String(m).padStart(2, '0') + 'm';
    }
  }

  function ensureShiftTemplates() {
    if (!state.shiftTemplates || !Array.isArray(state.shiftTemplates) || state.shiftTemplates.length === 0) {
      state.shiftTemplates = [
        { id: 'CA_A', code: 'Ca A', label: 'Ca A (Sáng)', hours: 6, timeRange: '06:00 - 12:00', color: 'emerald' },
        { id: 'CA_B', code: 'Ca B', label: 'Ca B (Chiều)', hours: 6, timeRange: '12:00 - 18:00', color: 'blue' },
        { id: 'CA_C', code: 'Ca C', label: 'Ca C (Tối)', hours: 5, timeRange: '17:00 - 22:00', color: 'violet' },
        { id: 'CA_D', code: 'Ca Gãy', label: 'Ca D / Ca Gãy', hours: 4, timeRange: 'Tùy chọn', color: 'amber' }
      ];
    }
    return state.shiftTemplates;
  }

  function computeDayEarned(item, defaultRate) {
    if (!item || item.status === 'off') return { shifts: 0, hours: 0, pay: 0 };

    let shiftCount = 1;
    let totalDayHours = 0;

    if (Array.isArray(item.selectedShifts) && item.selectedShifts.length > 0) {
      shiftCount = item.selectedShifts.length;
      if (item.status === 'half') shiftCount = 0.5;
      totalDayHours = Number(item.totalHours !== undefined ? item.totalHours : item.shiftHours);
      if (!totalDayHours || isNaN(totalDayHours)) {
        totalDayHours = item.selectedShifts.reduce(function (acc, s) { return acc + Number(s.hours || 0); }, 0);
      }
    } else if (item.totalHours !== undefined) {
      shiftCount = Number(item.shiftCount || (item.status === 'ot' ? 2 : (item.status === 'half' ? 0.5 : 1)));
      totalDayHours = Number(item.totalHours || 0);
    } else {
      if (item.status === 'full') shiftCount = 1;
      else if (item.status === 'ot') shiftCount = 2;
      else if (item.status === 'half') shiftCount = 0.5;
      const hoursPerShift = Number(item.shiftHours || state.defaultShiftHours || 6);
      totalDayHours = item.isDirectTotal ? hoursPerShift : (shiftCount * hoursPerShift);
    }

    const rate = (item.shiftRate !== undefined) ? clampShiftRate(item.shiftRate) : clampShiftRate(defaultRate);
    const calcType = item.calcType || 'per_hour';
    let pay = 0;
    if (calcType === 'per_hour') {
      pay = Math.round(totalDayHours * rate);
    } else if (calcType === 'per_hour_scale') {
      pay = Math.round((totalDayHours / 4) * rate);
    } else {
      pay = Math.round(shiftCount * rate);
    }
    return {
      shifts: shiftCount,
      hours: Math.round(totalDayHours * 100) / 100,
      pay: pay
    };
  }

  function syncEmployeeStatsFromCalendar(emp, ym) {
    if (!emp) return;
    const cal = getEmpCalendarForMonth(emp, ym || state.activeMonth);
    let totalShifts = 0;
    let totalWorkHours = 0;
    let totalOtHours = 0;
    let totalAllowance = 0;
    let totalAdvance = 0;
    let totalShiftSalary = 0;

    Object.keys(cal).forEach(function (k) {
      const item = cal[k];
      if (!item) return;
      const dCalc = computeDayEarned(item, emp.dailyRate);
      totalShifts += dCalc.shifts;
      totalWorkHours += dCalc.hours;
      totalShiftSalary += dCalc.pay;
      totalOtHours += Number(item.ot || 0);
      totalAllowance += Number(item.allowance || 0);
      totalAdvance += Number(item.advance || 0);
    });

    emp.baseDays = Math.round(totalShifts * 10) / 10;
    emp.totalWorkHours = Math.round(totalWorkHours * 100) / 100;
    emp.otHours = Math.round(totalOtHours * 10) / 10;
    emp.allowance = totalAllowance;
    emp.advance = totalAdvance;
    emp.calculatedShiftSalary = totalShiftSalary;
  }

  function computeEmployeePayroll(emp, ym) {
    if (!emp) return { baseSalary: 0, otPay: 0, latePenalty: 0, advanceAmt: 0, netPay: 0, totalHours: 0 };
    syncEmployeeStatsFromCalendar(emp, ym || state.activeMonth);
    const baseSalary = emp.calculatedShiftSalary || 0;
    const otPay = Math.round((emp.otHours || 0) * 20000);
    const advanceAmt = Number(emp.advance || 0);
    const allowanceAmt = Number(emp.allowance || 0);
    const netPay = baseSalary + otPay + allowanceAmt - advanceAmt;
    return {
      baseSalary: baseSalary,
      otPay: otPay,
      latePenalty: 0,
      advanceAmt: advanceAmt,
      netPay: netPay,
      totalHours: Math.round(((emp.totalWorkHours || 0) + (emp.otHours || 0)) * 100) / 100
    };
  }

  function renderEmployeeSelectors() {
    const banner = document.getElementById('emptyStudentBanner');
    if (banner) {
      if (state.employees.length === 0) {
        banner.classList.remove('hidden');
        banner.classList.add('flex');
      } else {
        banner.classList.add('hidden');
        banner.classList.remove('flex');
      }
    }

    const selects = ['selectActiveEmployee', 'leaveEmpSelect', 'manualEmpSelect'];
    selects.forEach(function (selId) {
      const el = document.getElementById(selId);
      if (!el) return;
      if (state.employees.length === 0) {
        el.innerHTML = '<option value="">-- Chưa có sinh viên (Bấm + Thêm SV) --</option>';
        return;
      }
      if (!state.activeEmployeeId || !state.employees.some(function (e) { return e.id === state.activeEmployeeId; })) {
        state.activeEmployeeId = state.employees[0].id;
      }
      el.innerHTML = state.employees.map(function (emp) {
        return '<option value="' + escapeHtml(emp.id) + '">' + escapeHtml(emp.name) + ' (' + escapeHtml(formatCurrency(emp.dailyRate)) + '/giờ)</option>';
      }).join('');
      el.value = state.activeEmployeeId;
    });

    const defHrsEl = document.getElementById('selectDefaultShiftHours');
    if (defHrsEl) defHrsEl.value = String(state.defaultShiftHours || 6);

    const activeEmp = getEmployeeById(state.activeEmployeeId);
    const setupSummaryEl = document.getElementById('setupSummaryLabel');
    if (setupSummaryEl) {
      const rateTxt = activeEmp ? formatCurrency(clampShiftRate(activeEmp.dailyRate)) + '/h' : '0 ₫/h';
      setupSummaryEl.textContent = rateTxt + ' · Ca ' + (state.defaultShiftHours || 6) + 'h';
    }
  }

  function highlightActiveRatePreset(rate) {
    const normalized = clampShiftRate(rate);
    document.querySelectorAll('button[data-rate-preset]').forEach(function (btn) {
      const preset = clampShiftRate(btn.getAttribute('data-rate-preset'));
      if (preset === normalized) {
        btn.className = 'px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold shadow-xs transition';
      } else {
        btn.className = 'px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 font-semibold transition';
      }
    });
  }

  function renderSavedMonthsArchive() {
    const container = document.getElementById('savedMonthsList');
    if (!container) return;
    if (!state.savedMonths || state.savedMonths.length === 0) {
      container.innerHTML = '<p class="text-xs text-slate-400 py-2">Chưa có bảng công tháng nào được lưu chốt. Bấm <strong>"Lưu tháng"</strong> ở trên để lưu lại trước khi qua tháng mới.</p>';
      return;
    }
    container.innerHTML = state.savedMonths.map(function (arc) {
      return (
        '<div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">' +
          '<div>' +
            '<span class="font-bold text-slate-800">' + escapeHtml(arc.monthTitle) + '</span>' +
            '<span class="text-slate-500 ml-2">• ' + Number(arc.studentCount || 0) + ' SV • Tổng ca: <strong>' + Number(arc.totalShifts || 0) + ' ca (' + Number(arc.totalHours || 0) + 'h)</strong></span>' +
            '<p class="text-[11px] text-emerald-700 font-bold mt-0.5">Tổng thực lĩnh: ' + escapeHtml(formatCurrency(arc.totalPay)) + ' <span class="text-slate-400 font-normal">(Lưu lúc: ' + escapeHtml(arc.savedAt) + ')</span></p>' +
          '</div>' +
          '<div class="flex items-center gap-1.5 shrink-0">' +
            '<button type="button" data-archive-open="' + escapeHtml(arc.monthKey) + '" class="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 font-semibold hover:bg-blue-100 transition">Mở lại tháng này</button>' +
            '<button type="button" data-archive-delete="' + escapeHtml(arc.id) + '" class="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 font-semibold hover:bg-rose-100 transition">Xóa</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderSalaryProportionBar(baseSalary, extraPay, advanceAmt) {
    const barBase = document.getElementById('salaryBarBase');
    const barAllow = document.getElementById('salaryBarAllowance');
    const barAdv = document.getElementById('salaryBarAdvance');
    if (!barBase || !barAllow || !barAdv) return;
    const total = Math.max(1, baseSalary + extraPay + advanceAmt);
    if (baseSalary + extraPay + advanceAmt === 0) {
      barBase.style.width = '0%';
      barAllow.style.width = '0%';
      barAdv.style.width = '0%';
      return;
    }
    barBase.style.width = Math.round((baseSalary / total) * 100) + '%';
    barAllow.style.width = Math.round((extraPay / total) * 100) + '%';
    barAdv.style.width = Math.round((advanceAmt / total) * 100) + '%';
  }

  function syncMonthInputs() {
    const monthLabel = formatMonthTitle(state.activeMonth);
    const sumLabelEl = document.getElementById('summaryMonthLabel');
    if (sumLabelEl) sumLabelEl.textContent = monthLabel;
    const payrollTitle = document.getElementById('payrollMonthTitle');
    if (payrollTitle) payrollTitle.textContent = monthLabel;
    const monthInput = document.getElementById('inputActiveMonth');
    if (monthInput && monthInput.value !== state.activeMonth) {
      monthInput.value = state.activeMonth;
    }
  }

  function renderAtWorkCalendar() {
    syncMonthInputs();
    const grid = document.getElementById('atworkCalendarGrid');
    if (!grid) return;

    const activeEmp = getEmployeeById(state.activeEmployeeId);
    const cal = activeEmp ? getEmpCalendarForMonth(activeEmp, state.activeMonth) : {};
    const quickInput = document.getElementById('quickShiftRateInput');
    const activeRate = activeEmp ? clampShiftRate(activeEmp.dailyRate) : 0;
    if (quickInput && document.activeElement !== quickInput) {
      quickInput.value = activeRate;
    }
    highlightActiveRatePreset(activeRate);

    const calc = activeEmp
      ? computeEmployeePayroll(activeEmp, state.activeMonth)
      : { baseSalary: 0, otPay: 0, advanceAmt: 0, netPay: 0, totalHours: 0 };

    const extraPay = (activeEmp ? activeEmp.allowance : 0) + calc.otPay;
    const elSalary = document.getElementById('atworkCurrentEmpSalary');
    if (elSalary) elSalary.textContent = formatCurrency(calc.netPay);
    const elDays = document.getElementById('atworkBreakdownDays');
    if (elDays) elDays.textContent = activeEmp ? activeEmp.baseDays : 0;
    const elHours = document.getElementById('atworkBreakdownTotalHours');
    if (elHours) elHours.textContent = activeEmp ? (activeEmp.totalWorkHours || 0) : 0;
    const elBase = document.getElementById('atworkBreakdownBase');
    if (elBase) elBase.textContent = formatCurrency(calc.baseSalary);
    const elOt = document.getElementById('atworkBreakdownOt');
    if (elOt) elOt.textContent = activeEmp ? activeEmp.otHours : 0;
    const elOtPay = document.getElementById('atworkBreakdownOtPay');
    if (elOtPay) elOtPay.textContent = '+' + formatCurrency(calc.otPay);
    const elAllow = document.getElementById('atworkBreakdownAllowance');
    if (elAllow) elAllow.textContent = '+' + formatCurrency(extraPay);
    const elAdv = document.getElementById('atworkBreakdownAdvance');
    if (elAdv) elAdv.textContent = '-' + formatCurrency(calc.advanceAmt);
    renderSalaryProportionBar(calc.baseSalary, extraPay, calc.advanceAmt);

    const padCount = getFirstDayOffsetMonday(state.activeMonth);
    const daysInMonth = getDaysInMonth(state.activeMonth);
    const cells = [];
    for (let pad = 0; pad < padCount; pad++) {
      cells.push('<div class="h-12 sm:h-14 rounded-xl bg-slate-50/40"></div>');
    }

    const realToday = getRealTodayParts();
    const curYm = getCurrentYearMonth();
    const ymParts = (state.activeMonth || curYm).split('-').map(Number);

    for (let day = 1; day <= daysInMonth; day++) {
      const isFuture = isFutureDay(state.activeMonth, day);
      const info = !isFuture ? cal[day] : null;
      const isToday = (state.activeMonth === curYm && day === realToday.day);
      const dow = new Date(ymParts[0], ymParts[1] - 1, day).getDay();
      const isWeekend = (dow === 0 || dow === 6);

      let bgClass = isWeekend
        ? 'bg-rose-50/35 text-slate-700 border-slate-200 hover:border-blue-400'
        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400';
      let badgeText = 'Chấm';
      let subMoney = '';

      if (isFuture) {
        bgClass = 'bg-slate-100/60 text-slate-300 border-slate-200/50 opacity-45 cursor-not-allowed';
        badgeText = '🔒';
      } else if (info && info.status !== 'off') {
        const dCalc = computeDayEarned(info, activeEmp ? activeEmp.dailyRate : 0);
        const shortName = (info.shiftName || 'Ca')
          .replace(/Ca /g, '')
          .replace(/\s*\+\s*/g, '+');
        if (info.status === 'ot' || dCalc.shifts >= 2) {
          bgClass = 'bg-amber-50 text-amber-900 border-amber-300 shadow-2xs';
          badgeText = shortName + ' (' + dCalc.hours + 'h)';
        } else if (info.status === 'half') {
          bgClass = 'bg-sky-50 text-sky-800 border-sky-200 shadow-2xs';
          badgeText = '1/2 (' + dCalc.hours + 'h)';
        } else {
          bgClass = 'bg-emerald-50 text-emerald-800 border-emerald-200 shadow-2xs';
          badgeText = shortName + ' (' + dCalc.hours + 'h)';
        }
        if (dCalc.pay > 0) {
          subMoney = Math.round(dCalc.pay / 1000) + 'k';
        }
      } else if (info && info.status === 'off') {
        bgClass = 'bg-rose-50 text-rose-600 border-rose-200';
        badgeText = 'Nghỉ';
      }

      const todayRing = isToday ? 'ring-2 ring-blue-600 ring-offset-1' : '';
      cells.push(
        '<button type="button" data-cal-day="' + day + '" data-cal-future="' + (isFuture ? '1' : '0') + '" class="cal-cell h-12 sm:h-14 rounded-xl border p-1 flex flex-col items-center justify-between ' + bgClass + ' ' + todayRing + '">' +
          '<div class="w-full flex items-center justify-between px-0.5 leading-none">' +
            '<span class="text-xs font-extrabold tabular-nums">' + day + '</span>' +
            '<span class="text-[9px] font-semibold opacity-90 tabular-nums">' + escapeHtml(subMoney) + '</span>' +
          '</div>' +
          '<span class="text-[9px] font-semibold truncate max-w-full">' + escapeHtml(badgeText) + '</span>' +
        '</button>'
      );
    }
    grid.innerHTML = cells.join('');
    renderSavedMonthsArchive();
  }

  function renderCheckinTab() {
    const activeEmp = getEmployeeById(state.activeEmployeeId);
    const avatarEl = document.getElementById('activeEmpAvatar');
    if (avatarEl) avatarEl.textContent = activeEmp ? getInitials(activeEmp.name) : 'SV';

    renderAtWorkCalendar();

    const btnPunch = document.getElementById('btnMainPunch');
    if (!btnPunch) return;

    const todayLog = activeEmp
      ? state.logs.find(function (l) { return l.empId === activeEmp.id && l.date === getTodayString(); })
      : null;

    const punchTitle = document.getElementById('punchTitle');
    const punchSubtitle = document.getElementById('punchSubtitle');
    const todayInEl = document.getElementById('todayInTime');
    const todayOutEl = document.getElementById('todayOutTime');
    const todayHrsEl = document.getElementById('todayWorkHours');

    if (!todayLog) {
      btnPunch.className = 'w-14 h-14 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex flex-col items-center justify-center shrink-0 active:scale-95 transition';
      if (punchTitle) punchTitle.textContent = 'VÀO CA';
      if (punchSubtitle) punchSubtitle.textContent = 'Check-in';
      if (todayInEl) todayInEl.textContent = '--:--';
      if (todayOutEl) todayOutEl.textContent = '--:--';
      if (todayHrsEl) todayHrsEl.textContent = '0h';
    } else if (todayLog && !todayLog.outTime) {
      btnPunch.className = 'w-14 h-14 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white shadow-xs flex flex-col items-center justify-center shrink-0 active:scale-95 transition pulse-ring';
      if (punchTitle) punchTitle.textContent = 'RA CA';
      if (punchSubtitle) punchSubtitle.textContent = 'Check-out';
      if (todayInEl) todayInEl.textContent = todayLog.inTime;
      if (todayOutEl) todayOutEl.textContent = 'Đang làm';
      updateLiveClock();
    } else {
      btnPunch.className = 'w-14 h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex flex-col items-center justify-center shrink-0 active:scale-95 transition';
      if (punchTitle) punchTitle.textContent = 'XONG CA';
      if (punchSubtitle) punchSubtitle.textContent = 'Chấm lại';
      if (todayInEl) todayInEl.textContent = todayLog.inTime;
      if (todayOutEl) todayOutEl.textContent = todayLog.outTime;
      if (todayHrsEl) todayHrsEl.textContent = todayLog.hours + 'h';
    }
  }

  function handlePunchAction() {
    const activeEmp = getEmployeeById(state.activeEmployeeId);
    if (!activeEmp) {
      openAddStudentModal();
      showToast('Vui lòng thêm tên sinh viên trước khi chấm công!', true);
      return;
    }
    const nowTime = getNowTimeString();
    const curYm = getCurrentYearMonth();
    const todayDay = getRealTodayParts().day;
    const existingLog = state.logs.find(function (l) {
      return l.empId === activeEmp.id && l.date === getTodayString();
    });

    const shiftText = state.selectedShift || 'Ca A (6 tiếng)';
    const hourMatch = shiftText.match(/(\d+(?:\.\d+)?)\s*tiếng/);
    const chosenHours = hourMatch ? Number(hourMatch[1]) : Number(state.defaultShiftHours || 6);
    const shiftName = shiftText.split(' (')[0];

    if (!existingLog) {
      state.activeMonth = curYm;
      state.logs.unshift({
        id: 'LOG' + Date.now(),
        empId: activeEmp.id,
        date: getTodayString(),
        inTime: nowTime,
        outTime: '',
        hours: chosenHours,
        status: 'Đang làm việc',
        shift: shiftText,
        location: 'Ca làm thêm'
      });
      const cal = getEmpCalendarForMonth(activeEmp, curYm);
      cal[todayDay] = {
        status: 'full',
        shiftName: shiftName,
        shiftHours: chosenHours,
        totalHours: chosenHours,
        isDirectTotal: true,
        calcType: 'per_hour',
        shiftRate: clampShiftRate(activeEmp.dailyRate),
        ot: 0,
        advance: 0,
        allowance: 0,
        note: shiftText
      };
      syncEmployeeStatsFromCalendar(activeEmp, curYm);
      saveState();
      renderAll();
      showToast('Đã vào ' + shiftText + ' lúc ' + nowTime);
    } else if (!existingLog.outTime) {
      existingLog.outTime = nowTime;
      existingLog.hours = chosenHours;
      existingLog.status = 'Đúng giờ';
      saveState();
      renderAll();
      showToast('Đã hoàn thành ' + shiftText + ' lúc ' + nowTime);
    } else {
      existingLog.outTime = '';
      existingLog.status = 'Đang làm việc';
      saveState();
      renderAll();
      showToast('Đã mở lại ca làm hôm nay');
    }
  }

  function renderEmployeesTab() {
    const container = document.getElementById('employeeGrid');
    if (!container) return;

    const queryEl = document.getElementById('inputSearchEmployee');
    const deptEl = document.getElementById('selectFilterDept');
    const query = queryEl ? (queryEl.value || '').trim().toLowerCase() : '';
    const deptFilter = deptEl ? deptEl.value : 'ALL';

    if (state.employees.length === 0) {
      container.innerHTML = '<div class="col-span-2 bg-white rounded-2xl p-8 text-center text-xs text-slate-400 border border-slate-200/80">Danh sách đang trống. Hãy bấm <strong>"+ Thêm nhân viên"</strong> để thêm sinh viên làm thêm!</div>';
      return;
    }

    const filtered = state.employees.filter(function (emp) {
      const matchDept = deptFilter === 'ALL' || emp.dept === deptFilter;
      const matchQuery =
        !query ||
        emp.name.toLowerCase().includes(query) ||
        (emp.phone || '').toLowerCase().includes(query);
      return matchDept && matchQuery;
    });

    if (filtered.length === 0) {
      container.innerHTML = '<div class="col-span-2 bg-white rounded-2xl p-6 text-center text-xs text-slate-400 border border-slate-200/80">Không tìm thấy sinh viên phù hợp.</div>';
      return;
    }

    container.innerHTML = filtered.map(function (emp) {
      const calc = computeEmployeePayroll(emp, state.activeMonth);
      const isCurrent = (emp.id === state.activeEmployeeId);
      return (
        '<div class="bg-white rounded-2xl p-4 shadow-xs border ' + (isCurrent ? 'border-blue-400 ring-2 ring-blue-500/15' : 'border-slate-200/80') + ' flex flex-col justify-between gap-3 transition hover:shadow-sm">' +
          '<div class="flex items-start justify-between gap-2">' +
            '<div class="flex items-center gap-2.5 min-w-0">' +
              '<div class="w-10 h-10 rounded-xl bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0">' +
                escapeHtml(getInitials(emp.name)) +
              '</div>' +
              '<div class="min-w-0">' +
                '<div class="flex items-center gap-1.5">' +
                  '<h3 class="text-sm font-extrabold text-slate-800 truncate">' + escapeHtml(emp.name) + '</h3>' +
                  (isCurrent ? '<span class="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[9px] font-bold shrink-0">Đang chọn</span>' : '') +
                '</div>' +
                '<p class="text-[11px] text-slate-500 truncate">' + escapeHtml(emp.dept) + ' • ' + escapeHtml(emp.role || 'Ca 6h') + (emp.phone ? ' • ' + escapeHtml(emp.phone) : '') + '</p>' +
              '</div>' +
            '</div>' +
            '<span class="text-[11px] font-extrabold px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0 tabular-nums">' + escapeHtml(formatCurrency(emp.dailyRate)) + '/h</span>' +
          '</div>' +
          '<div class="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">' +
            '<div class="bg-slate-50 rounded-xl p-2 border border-slate-100">' +
              '<p class="text-[10px] text-slate-400 font-medium">Số ca (Giờ)</p>' +
              '<p class="text-xs font-extrabold text-slate-800 mt-0.5 tabular-nums">' + emp.baseDays + ' ca (' + (emp.totalWorkHours || 0) + 'h)</p>' +
            '</div>' +
            '<div class="bg-slate-50 rounded-xl p-2 border border-slate-100">' +
              '<p class="text-[10px] text-slate-400 font-medium">Phụ cấp</p>' +
              '<p class="text-xs font-extrabold text-blue-700 mt-0.5 tabular-nums">+' + escapeHtml(formatCurrency(emp.allowance)) + '</p>' +
            '</div>' +
            '<div class="bg-emerald-50/70 rounded-xl p-2 border border-emerald-200/60">' +
              '<p class="text-[10px] text-emerald-700 font-medium">Thực nhận</p>' +
              '<p class="text-xs font-extrabold text-emerald-700 mt-0.5 tabular-nums">' + escapeHtml(formatCurrency(calc.netPay)) + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center justify-between gap-1.5 pt-1">' +
            '<div class="flex items-center gap-1.5">' +
              '<button type="button" data-action="quick-punch-emp" data-id="' + escapeHtml(emp.id) + '" class="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition">Chấm hôm nay</button>' +
              '<button type="button" data-action="switch-checkin" data-id="' + escapeHtml(emp.id) + '" class="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold transition">Mở lịch</button>' +
            '</div>' +
            '<div class="flex items-center gap-1">' +
              '<button type="button" data-action="view-payslip-emp" data-id="' + escapeHtml(emp.id) + '" class="px-2 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold">Phiếu</button>' +
              '<button type="button" data-action="edit-emp" data-id="' + escapeHtml(emp.id) + '" class="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold">Sửa</button>' +
              '<button type="button" data-action="delete-emp" data-id="' + escapeHtml(emp.id) + '" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-semibold">Xóa</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderTimesheetTab() {
    const tbody = document.getElementById('timesheetTableBody');
    if (tbody) {
      const filterEl = document.getElementById('filterLogStatus');
      const statusFilter = filterEl ? filterEl.value : 'ALL';
      const filteredLogs = state.logs.filter(function (l) {
        return statusFilter === 'ALL' || l.status === statusFilter;
      });

      if (filteredLogs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-6 text-slate-400">Chưa có lịch sử chấm công nào.</td></tr>';
      } else {
        tbody.innerHTML = filteredLogs.map(function (log) {
          const emp = getEmployeeById(log.empId);
          const empName = emp ? emp.name : log.empId;
          return (
            '<tr class="hover:bg-slate-50">' +
              '<td class="py-2 px-2 font-semibold text-slate-800">' + escapeHtml(empName) + ' <span class="block text-[10px] text-slate-400">' + escapeHtml(log.shift || '') + '</span></td>' +
              '<td class="py-2 px-2 text-slate-600 tabular-nums">' + escapeHtml(log.date) + '</td>' +
              '<td class="py-2 px-2 text-slate-700 font-medium tabular-nums">' + escapeHtml(log.inTime) + ' - ' + escapeHtml(log.outTime || '--:--') + '</td>' +
              '<td class="py-2 px-2 font-semibold text-blue-600 tabular-nums">' + (log.hours ? escapeHtml(log.hours) + 'h' : '--') + '</td>' +
              '<td class="py-2 px-2"><span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">' + escapeHtml(log.status) + '</span></td>' +
              '<td class="py-2 px-2 text-right">' +
                '<button type="button" data-action="delete-log" data-id="' + escapeHtml(log.id) + '" class="text-rose-500 hover:text-rose-700 font-medium">Xóa</button>' +
              '</td>' +
            '</tr>'
          );
        }).join('');
      }
    }

    const leaveContainer = document.getElementById('leaveRequestsContainer');
    if (leaveContainer) {
      if (state.leaves.length === 0) {
        leaveContainer.innerHTML = '<div class="bg-white rounded-2xl p-6 text-center text-xs text-slate-400 border border-slate-200/80">Chưa có đơn xin nghỉ ca hay đổi ca nào.</div>';
      } else {
        leaveContainer.innerHTML = state.leaves.map(function (req) {
          const emp = getEmployeeById(req.empId);
          const empName = emp ? emp.name : req.empId;
          const actionButtons =
            req.status === 'Chờ duyệt'
              ? '<div class="flex items-center gap-2 mt-2 sm:mt-0">' +
                  '<button type="button" data-action="approve-leave" data-id="' + escapeHtml(req.id) + '" class="px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-semibold">Duyệt đơn</button>' +
                  '<button type="button" data-action="reject-leave" data-id="' + escapeHtml(req.id) + '" class="px-3 py-1 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold">Từ chối</button>' +
                '</div>'
              : '';
          return (
            '<div class="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">' +
              '<div>' +
                '<p class="text-xs font-bold text-slate-800">' + escapeHtml(empName) + ' • <span class="text-blue-600">' + escapeHtml(req.type) + '</span> (' + escapeHtml(req.status) + ')</p>' +
                '<p class="text-xs text-slate-600 mt-0.5">' + escapeHtml(req.reason) + ' (Ngày: ' + escapeHtml(req.date) + ')</p>' +
              '</div>' +
              actionButtons +
            '</div>'
          );
        }).join('');
      }
    }

    const taskContainer = document.getElementById('shiftTasksList');
    if (taskContainer) {
      if (!state.shiftTasks || state.shiftTasks.length === 0) {
        taskContainer.innerHTML = '<p class="text-xs text-slate-400 text-center py-4">Chưa có ghi chú công việc ca nào.</p>';
      } else {
        taskContainer.innerHTML = state.shiftTasks.map(function (t) {
          return (
            '<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">' +
              '<label class="flex items-center gap-2 text-xs cursor-pointer">' +
                '<input type="checkbox" data-task-id="' + escapeHtml(t.id) + '" ' + (t.done ? 'checked' : '') + ' class="w-4 h-4 accent-blue-600 rounded" />' +
                '<span class="' + (t.done ? 'line-through text-slate-400' : 'font-semibold text-slate-800') + '">' + escapeHtml(t.title) + '</span>' +
              '</label>' +
              '<span class="text-[10px] text-slate-500">' + escapeHtml(t.shift) + '</span>' +
            '</div>'
          );
        }).join('');
      }
    }
  }

  function renderPayrollTab() {
    syncMonthInputs();
    const tbody = document.getElementById('payrollTableBody');
    if (!tbody) return;

    let totalPayroll = 0;
    let totalHoursAll = 0;
    if (state.employees.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-6 text-slate-400">Chưa có sinh viên nào. Hãy thêm sinh viên và chấm công trên lịch!</td></tr>';
    } else {
      tbody.innerHTML = state.employees.map(function (emp) {
        const calc = computeEmployeePayroll(emp, state.activeMonth);
        totalPayroll += calc.netPay;
        totalHoursAll += Number(calc.totalHours || 0);
        return (
          '<tr class="hover:bg-slate-50">' +
            '<td class="py-2.5 px-2 font-bold text-slate-800">' + escapeHtml(emp.name) + '</td>' +
            '<td class="py-2.5 px-2 text-slate-600 tabular-nums">' + escapeHtml(formatCurrency(emp.dailyRate)) + '</td>' +
            '<td class="py-2.5 px-2 font-semibold text-blue-600 tabular-nums">' + emp.baseDays + ' ca (' + (emp.totalWorkHours || 0) + 'h)</td>' +
            '<td class="py-2.5 px-2 text-emerald-600 tabular-nums">+' + escapeHtml(formatCurrency(emp.allowance)) + '</td>' +
            '<td class="py-2.5 px-2 text-rose-600 tabular-nums">-' + escapeHtml(formatCurrency(calc.advanceAmt)) + '</td>' +
            '<td class="py-2.5 px-2 font-extrabold text-emerald-700 tabular-nums">' + escapeHtml(formatCurrency(calc.netPay)) + '</td>' +
            '<td class="py-2.5 px-2 text-right space-x-1">' +
              '<button type="button" data-action="bonus-emp" data-id="' + escapeHtml(emp.id) + '" class="px-2 py-1 rounded-lg bg-blue-50 text-blue-600 font-semibold">+Thưởng</button>' +
              '<button type="button" data-action="view-payslip" data-id="' + escapeHtml(emp.id) + '" class="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">Xem</button>' +
            '</td>' +
          '</tr>'
        );
      }).join('');
    }
    const elTotalPay = document.getElementById('summaryTotalPayroll');
    if (elTotalPay) elTotalPay.textContent = formatCurrency(totalPayroll);
    const elTotalOt = document.getElementById('summaryTotalOtHours');
    if (elTotalOt) elTotalOt.textContent = (Math.round(totalHoursAll * 100) / 100) + ' giờ';
    renderAttendanceChart();
  }

  function renderAttendanceChart() {
    const canvas = document.getElementById('attendanceChart');
    if (!canvas || typeof Chart === 'undefined') return;
    const activeEmp = getEmployeeById(state.activeEmployeeId);
    const cal = activeEmp ? getEmpCalendarForMonth(activeEmp, state.activeMonth) : {};
    const daysInMonth = getDaysInMonth(state.activeMonth);
    const curYm = getCurrentYearMonth();
    const endDay = (state.activeMonth === curYm) ? getRealTodayParts().day : daysInMonth;
    const startDay = Math.max(1, endDay - 6);

    const labels = [];
    const hoursData = [];
    for (let d = startDay; d <= endDay; d++) {
      labels.push('Ngày ' + d);
      const item = cal[d];
      if (!item || item.status === 'off') {
        hoursData.push(0);
      } else {
        const dCalc = computeDayEarned(item, activeEmp ? activeEmp.dailyRate : 0);
        hoursData.push(dCalc.hours);
      }
    }

    if (attendanceChartInstance) {
      attendanceChartInstance.data.labels = labels;
      attendanceChartInstance.data.datasets[0].data = hoursData;
      attendanceChartInstance.update();
      return;
    }

    attendanceChartInstance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Số giờ làm trong ngày',
            data: hoursData,
            backgroundColor: '#10b981',
            hoverBackgroundColor: '#059669',
            borderRadius: 8,
            borderSkipped: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) { return ctx.parsed.y + ' giờ'; }
            }
          }
        },
        scales: {
          y: { beginAtZero: true, max: 16, ticks: { stepSize: 2, font: { size: 11 } }, grid: { color: '#f1f5f9' } },
          x: { ticks: { font: { size: 11 } }, grid: { display: false } }
        }
      }
    });
  }

  function switchMainTab(tabName) {
    state.activeTab = tabName;
    saveState();
    const targetUrl = PAGE_URLS[tabName];
    if (PAGE_NAME !== tabName && targetUrl) {
      window.location.href = targetUrl;
      return;
    }
    renderAll();
  }

  function renderMainShiftTemplateBar() {
    const templates = ensureShiftTemplates();
    const bar = document.getElementById('mainShiftTemplateBar');
    const pills = document.getElementById('shiftConfigSummaryPills');

    if (pills) {
      pills.innerHTML = templates.map(function (tpl) {
        return '<span class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-[10px] font-bold">' +
          escapeHtml(tpl.code) + ' ' + Number(tpl.hours || 0) + 'h</span>';
      }).join('');
    }

    if (bar) {
      bar.innerHTML = templates.map(function (tpl, idx) {
        return (
          '<div class="bg-white rounded-xl p-2 border border-slate-200 flex items-center justify-between gap-1.5">' +
            '<div class="min-w-0">' +
              '<input type="text" data-tpl-name="' + idx + '" value="' + escapeHtml(tpl.code) + '" class="w-full text-xs font-extrabold text-slate-800 bg-transparent focus:outline-none focus:underline truncate" title="Đổi tên ca" />' +
              '<span class="text-[10px] text-slate-400 block">Giờ chuẩn/ca</span>' +
            '</div>' +
            '<div class="flex items-center gap-1 shrink-0">' +
              '<input type="number" data-tpl-hours="' + idx + '" min="0.5" max="24" step="0.5" value="' + Number(tpl.hours || 0) + '" class="w-12 px-1.5 py-1 text-xs font-extrabold text-blue-700 bg-blue-50/70 border border-blue-200 rounded-lg text-center focus:outline-none" />' +
              '<span class="text-[10px] font-bold text-slate-500">h</span>' +
              (templates.length > 2 ? '<button type="button" data-tpl-del="' + idx + '" class="text-slate-300 hover:text-rose-500 text-xs font-bold px-0.5" title="Xóa ca">✕</button>' : '') +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    const selShift = document.getElementById('selectShift');
    if (selShift) {
      const curVal = selShift.value;
      const opts = templates.map(function (t) {
        const v = t.code + ' (' + t.hours + ' tiếng)';
        return '<option value="' + escapeHtml(v) + '">' + escapeHtml(v) + '</option>';
      });
      if (templates.length >= 3) {
        const cAC = templates[0].code + ' + ' + templates[2].code + ' (' + (Number(templates[0].hours) + Number(templates[2].hours)) + ' tiếng)';
        const cBC = templates[1].code + ' + ' + templates[2].code + ' (' + (Number(templates[1].hours) + Number(templates[2].hours)) + ' tiếng)';
        opts.push('<option value="' + escapeHtml(cAC) + '">' + escapeHtml(cAC) + '</option>');
        opts.push('<option value="' + escapeHtml(cBC) + '">' + escapeHtml(cBC) + '</option>');
      }
      selShift.innerHTML = opts.join('');
      if (curVal && Array.from(selShift.options).some(function (o) { return o.value === curVal; })) {
        selShift.value = curVal;
      } else if (selShift.options.length > 0) {
        state.selectedShift = selShift.options[0].value;
      }
    }
  }

  function syncModalInputsFromSelectedShifts() {
    const nameSelect = document.getElementById('dayEditorShiftNameSelect');
    const hrsInput = document.getElementById('dayEditorShiftHoursInput');
    const radios = document.querySelectorAll('input[name="dayStatusRadio"]');
    if (!hrsInput) return;

    if (modalSelectedShifts.length === 0) {
      radios.forEach(function (r) { r.checked = (r.value === 'off'); });
      hrsInput.value = 0;
    } else {
      const totalH = modalSelectedShifts.reduce(function (acc, s) { return acc + Number(s.hours || 0); }, 0);
      const combinedName = modalSelectedShifts.map(function (s) { return s.code; }).join(' + ');
      hrsInput.value = Math.round(totalH * 100) / 100;

      if (nameSelect) {
        const exists = Array.from(nameSelect.options).some(function (o) { return o.value === combinedName; });
        if (!exists) {
          const opt = document.createElement('option');
          opt.value = combinedName;
          opt.textContent = combinedName + ' (' + hrsInput.value + 'h)';
          nameSelect.appendChild(opt);
        }
        nameSelect.value = combinedName;
      }

      const targetStatus = modalSelectedShifts.length >= 2 ? 'ot' : 'full';
      radios.forEach(function (r) { r.checked = (r.value === targetStatus); });
    }
    updateDayEditorLivePreview();
  }

  function renderModalMultiShiftCards() {
    const templates = ensureShiftTemplates();
    const container = document.getElementById('modalMultiShiftCards');
    if (!container) return;

    container.innerHTML = templates.map(function (tpl) {
      const chosen = modalSelectedShifts.find(function (s) { return s.id === tpl.id; });
      const isSelected = Boolean(chosen);
      const currentHours = chosen ? chosen.hours : tpl.hours;

      const cardStyle = isSelected
        ? 'bg-blue-600 text-white border-blue-700 shadow-sm ring-2 ring-blue-500/25'
        : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200';
      const badgeStyle = isSelected
        ? 'bg-white text-blue-700'
        : 'bg-slate-100 text-slate-600';

      return (
        '<div class="rounded-2xl border p-2.5 transition flex items-center justify-between gap-2 ' + cardStyle + '">' +
          '<button type="button" data-toggle-shift="' + escapeHtml(tpl.id) + '" class="flex items-center gap-2 text-left flex-1 min-w-0">' +
            '<span class="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ' + badgeStyle + '">' +
              (isSelected ? '✓' : '+') +
            '</span>' +
            '<div class="min-w-0">' +
              '<span class="text-xs font-extrabold block truncate">' + escapeHtml(tpl.code) + '</span>' +
              '<span class="text-[10px] ' + (isSelected ? 'text-blue-100' : 'text-slate-400') + ' block truncate">' +
                (isSelected ? 'Đã chọn làm ca này' : 'Mặc định: ' + Number(tpl.hours || 0) + ' tiếng') +
              '</span>' +
            '</div>' +
          '</button>' +
          '<div class="flex items-center gap-1 shrink-0">' +
            '<input type="number" data-shift-card-hours="' + escapeHtml(tpl.id) + '" min="0.5" max="24" step="0.5" value="' + Number(currentHours || 0) + '" class="w-12 px-1.5 py-1 rounded-lg text-xs font-extrabold text-center border ' + (isSelected ? 'bg-white text-blue-900 border-white' : 'bg-slate-50 text-slate-700 border-slate-200') + ' focus:outline-none" title="Số tiếng của ' + escapeHtml(tpl.code) + '" />' +
            '<span class="text-[11px] font-bold ' + (isSelected ? 'text-white' : 'text-slate-500') + '">h</span>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function updateDayEditorLivePreview() {
    const shiftNameEl = document.getElementById('dayEditorShiftNameSelect');
    const hrsEl = document.getElementById('dayEditorShiftHoursInput');
    if (!shiftNameEl || !hrsEl) return;

    const selectedRadio = document.querySelector('input[name="dayStatusRadio"]:checked');
    const status = selectedRadio ? selectedRadio.value : 'full';
    const shiftName = shiftNameEl.value || 'Ca A';
    const totalHours = Number(hrsEl.value || 0);
    const calcType = document.getElementById('dayEditorCalcType').value || 'per_hour';
    const rate = clampShiftRate(document.getElementById('dayEditorShiftRateInput').value || 0);
    const allowance = Number(document.getElementById('dayEditorAllowanceInput').value || 0);
    const advance = Number(document.getElementById('dayEditorAdvanceInput').value || 0);
    const otHours = Number(document.getElementById('dayEditorOtInput').value || 0);

    const shiftCount = modalSelectedShifts.length > 0
      ? (status === 'half' ? 0.5 : modalSelectedShifts.length)
      : (status === 'off' ? 0 : (status === 'ot' ? 2 : (status === 'half' ? 0.5 : 1)));

    const dCalc = computeDayEarned({
      status: status,
      selectedShifts: modalSelectedShifts,
      shiftCount: shiftCount,
      totalHours: totalHours,
      shiftHours: totalHours,
      isDirectTotal: true,
      calcType: calcType,
      shiftRate: rate
    }, rate);

    const otPay = Math.round(otHours * 20000);
    const netDay = dCalc.pay + allowance + otPay - advance;

    const elShifts = document.getElementById('dayLiveSummaryShifts');
    const elFormula = document.getElementById('dayLiveSummaryFormula');
    const elMoney = document.getElementById('dayLiveSummaryMoney');

    if (status === 'off' || totalHours <= 0) {
      if (elShifts) elShifts.textContent = 'Nghỉ / Không tính ca (0 giờ)';
      if (elFormula) elFormula.textContent = 'Phụ cấp: +' + formatCurrency(allowance) + ' • Ứng: -' + formatCurrency(advance);
      if (elMoney) elMoney.textContent = formatCurrency(allowance - advance);
    } else {
      const breakdownStr = modalSelectedShifts.length > 1
        ? modalSelectedShifts.map(function (s) { return s.code + ' (' + s.hours + 'h)'; }).join(' + ')
        : shiftName;
      if (elShifts) elShifts.textContent = shiftCount + ' ca • ' + breakdownStr + ' = ' + dCalc.hours + ' tiếng';
      if (elFormula) {
        elFormula.textContent = dCalc.hours + 'h × ' + formatCurrency(rate) + '/h' +
          (allowance > 0 ? ' + PC ' + formatCurrency(allowance) : '') +
          (advance > 0 ? ' - Ứng ' + formatCurrency(advance) : '');
      }
      if (elMoney) elMoney.textContent = formatCurrency(netDay);
    }
  }

  function openDayEditorModal(dayNum) {
    const modal = document.getElementById('modalDayEditor');
    if (!modal) return;
    if (isFutureDay(state.activeMonth, dayNum)) {
      showToast('Ngày ' + dayNum + ' ở trong tương lai (đã khóa), chưa thể chấm công!', true);
      return;
    }
    const activeEmp = getEmployeeById(state.activeEmployeeId);
    if (!activeEmp) {
      openAddStudentModal();
      showToast('Hãy thêm sinh viên trước khi chấm công trên lịch!', true);
      return;
    }
    const templates = ensureShiftTemplates();
    const cal = getEmpCalendarForMonth(activeEmp, state.activeMonth);
    const existing = cal[dayNum];

    const info = existing || {
      status: 'full',
      shiftName: templates[0].code,
      shiftHours: Number(templates[0].hours || state.defaultShiftHours || 6),
      totalHours: Number(templates[0].hours || state.defaultShiftHours || 6),
      selectedShifts: [{ id: templates[0].id, code: templates[0].code, hours: Number(templates[0].hours || 6) }],
      calcType: 'per_hour',
      shiftRate: clampShiftRate(activeEmp.dailyRate),
      ot: 0,
      advance: 0,
      allowance: 0,
      note: ''
    };

    if (info.status === 'off') {
      modalSelectedShifts = [];
    } else if (Array.isArray(info.selectedShifts) && info.selectedShifts.length > 0) {
      modalSelectedShifts = JSON.parse(JSON.stringify(info.selectedShifts));
    } else {
      const matchedTpl = templates.find(function (t) { return t.code === info.shiftName; }) || templates[0];
      const dCalc = computeDayEarned(info, activeEmp.dailyRate);
      modalSelectedShifts = [{
        id: matchedTpl.id,
        code: info.shiftName || matchedTpl.code,
        hours: dCalc.hours || Number(info.shiftHours || matchedTpl.hours)
      }];
    }

    const mParts = (state.activeMonth || getCurrentYearMonth()).split('-');
    document.getElementById('dayEditorDayNum').value = dayNum;
    document.getElementById('modalDayEditorTitle').textContent = 'Chấm công ngày ' + dayNum + '/' + mParts[1] + '/' + mParts[0];
    document.getElementById('modalDayEditorSub').textContent = 'Sinh viên: ' + activeEmp.name + ' • Tích chọn 1 hoặc gộp nhiều ca (Ca A, B, C...)';

    document.querySelectorAll('input[name="dayStatusRadio"]').forEach(function (r) {
      r.checked = r.value === (info.status || 'full');
    });

    const dCalcNow = computeDayEarned(info, activeEmp.dailyRate);
    const nameSelect = document.getElementById('dayEditorShiftNameSelect');
    if (nameSelect && info.shiftName) {
      const exists = Array.from(nameSelect.options).some(function (o) { return o.value === info.shiftName; });
      if (!exists) {
        const opt = document.createElement('option');
        opt.value = info.shiftName;
        opt.textContent = info.shiftName;
        nameSelect.appendChild(opt);
      }
      nameSelect.value = info.shiftName;
    }

    document.getElementById('dayEditorShiftHoursInput').value =
      info.status === 'off' ? 0 : (dCalcNow.hours || info.shiftHours || templates[0].hours || 6);
    document.getElementById('dayEditorCalcType').value = info.calcType || 'per_hour';
    document.getElementById('dayEditorShiftRateInput').value =
      info.shiftRate !== undefined ? clampShiftRate(info.shiftRate) : clampShiftRate(activeEmp.dailyRate);
    document.getElementById('dayEditorOtInput').value = info.ot || 0;
    document.getElementById('dayEditorAdvanceInput').value = info.advance || 0;
    document.getElementById('dayEditorAllowanceInput').value = info.allowance || 0;
    document.getElementById('dayEditorNoteInput').value = info.note || '';

    renderModalMultiShiftCards();
    updateDayEditorLivePreview();

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function openPayslipModal(empId) {
    const modal = document.getElementById('modalPayslip');
    const content = document.getElementById('payslipContent');
    if (!modal || !content) return;

    const emp = getEmployeeById(empId);
    if (!emp) {
      showToast('Chưa có dữ liệu sinh viên!', true);
      return;
    }
    const calc = computeEmployeePayroll(emp, state.activeMonth);
    const mTitle = formatMonthTitle(state.activeMonth);
    currentPayslipText =
      'PHIẾU LƯƠNG LÀM THÊM (' + mTitle + ') - ' + emp.name + '\n' +
      'Vị trí: ' + emp.dept + ' | Mức lương/giờ: ' + formatCurrency(emp.dailyRate) + '\n' +
      'Tổng số ca đã làm: ' + emp.baseDays + ' ca (' + (emp.totalWorkHours || 0) + ' tiếng)\n' +
      'Tiền lương ca: ' + formatCurrency(calc.baseSalary) + '\n' +
      'Phụ cấp & Thưởng: +' + formatCurrency(emp.allowance + calc.otPay) + '\n' +
      'Đã ứng trước: -' + formatCurrency(calc.advanceAmt) + '\n' +
      'THỰC LĨNH: ' + formatCurrency(calc.netPay);

    content.innerHTML =
      '<div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">' +
        '<p class="font-bold text-slate-800 text-sm">' + escapeHtml(emp.name) + ' (' + escapeHtml(mTitle) + ')</p>' +
        '<p class="text-slate-500">Vị trí: ' + escapeHtml(emp.dept) + ' • Mức lương: ' + escapeHtml(formatCurrency(emp.dailyRate)) + '/giờ</p>' +
      '</div>' +
      '<div class="space-y-2 pt-2">' +
        '<div class="flex justify-between"><span>Tổng số ca & giờ đã chấm:</span><span class="font-semibold tabular-nums">' + emp.baseDays + ' ca (' + (emp.totalWorkHours || 0) + ' tiếng)</span></div>' +
        '<div class="flex justify-between"><span>Thành tiền lương ca:</span><span class="font-semibold tabular-nums">' + escapeHtml(formatCurrency(calc.baseSalary)) + '</span></div>' +
        '<div class="flex justify-between"><span>Phụ cấp & Giờ làm thêm:</span><span class="font-semibold text-emerald-600 tabular-nums">+' + escapeHtml(formatCurrency(emp.allowance + calc.otPay)) + '</span></div>' +
        '<div class="flex justify-between"><span>Đã ứng trước:</span><span class="font-semibold text-rose-600 tabular-nums">-' + escapeHtml(formatCurrency(calc.advanceAmt)) + '</span></div>' +
        '<div class="flex justify-between pt-2 border-t border-slate-200 text-sm font-extrabold text-slate-900"><span>Thực nhận:</span><span class="text-emerald-700 tabular-nums">' + escapeHtml(formatCurrency(calc.netPay)) + '</span></div>' +
      '</div>';

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function downloadCsv(filename, rows) {
    const csvContent = '\uFEFF' + rows.map(function (r) {
      return r.map(function (cell) {
        return '"' + String(cell == null ? '' : cell).replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Đã tải xuống ' + filename);
  }

  function changeMonthByOffset(offset) {
    const parts = (state.activeMonth || getCurrentYearMonth()).split('-').map(Number);
    let y = parts[0] || getRealTodayParts().year;
    let m = (parts[1] || getRealTodayParts().month) + offset;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    state.activeMonth = y + '-' + String(m).padStart(2, '0');
    saveState();
    renderAll();
    showToast('Đang xem bảng công ' + formatMonthTitle(state.activeMonth));
  }

  function archiveCurrentMonthSnapshot() {
    if (state.employees.length === 0) {
      showToast('Chưa có sinh viên nào để lưu bảng công tháng!', true);
      return;
    }
    let totalShifts = 0;
    let totalHours = 0;
    let totalPay = 0;
    state.employees.forEach(function (emp) {
      const calc = computeEmployeePayroll(emp, state.activeMonth);
      totalShifts += Number(emp.baseDays || 0);
      totalHours += Number(emp.totalWorkHours || 0);
      totalPay += Number(calc.netPay || 0);
    });
    const now = new Date();
    const savedAt = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ' ' +
                    String(now.getDate()).padStart(2, '0') + '/' + String(now.getMonth() + 1).padStart(2, '0');
    if (!state.savedMonths) state.savedMonths = [];
    state.savedMonths = state.savedMonths.filter(function (item) { return item.monthKey !== state.activeMonth; });
    state.savedMonths.unshift({
      id: 'ARC' + Date.now(),
      monthKey: state.activeMonth,
      monthTitle: formatMonthTitle(state.activeMonth),
      studentCount: state.employees.length,
      totalShifts: Math.round(totalShifts * 10) / 10,
      totalHours: Math.round(totalHours * 100) / 100,
      totalPay: totalPay,
      savedAt: savedAt
    });
    saveState();
    renderSavedMonthsArchive();
    showToast('Đã lưu chốt bảng chấm công ' + formatMonthTitle(state.activeMonth) + '!');
  }

  function renderRoleModeUI() {
    const isMgr = (state.role !== 'employee');
    const btnEmp = document.getElementById('btnRoleEmployee');
    const btnMgr = document.getElementById('btnRoleManager');
    const badge = document.getElementById('roleBadge');
    const mgrPanel = document.getElementById('managerControlPanel');

    if (btnEmp && btnMgr) {
      if (isMgr) {
        btnMgr.className = 'px-2.5 py-1 rounded-lg font-bold bg-white text-slate-900 shadow-xs transition flex items-center gap-1';
        btnEmp.className = 'px-2.5 py-1 rounded-lg font-semibold text-slate-500 hover:text-slate-800 transition flex items-center gap-1';
      } else {
        btnEmp.className = 'px-2.5 py-1 rounded-lg font-bold bg-white text-slate-900 shadow-xs transition flex items-center gap-1';
        btnMgr.className = 'px-2.5 py-1 rounded-lg font-semibold text-slate-500 hover:text-slate-800 transition flex items-center gap-1';
      }
    }
    if (badge) badge.textContent = isMgr ? 'Quản lý Ca' : 'Cá nhân SV';
    if (mgrPanel) mgrPanel.classList.toggle('hidden', !isMgr);

    let totalShifts = 0;
    let totalHours = 0;
    let totalPay = 0;
    state.employees.forEach(function (emp) {
      const calc = computeEmployeePayroll(emp, state.activeMonth);
      totalShifts += Number(emp.baseDays || 0);
      totalHours += Number(emp.totalWorkHours || 0);
      totalPay += Number(calc.netPay || 0);
    });

    const pendingLeaves = (state.leaves || []).filter(function (l) { return l.status === 'Chờ duyệt'; }).length;
    const elStaff = document.getElementById('mgrKpiStaffCount');
    if (elStaff) elStaff.textContent = state.employees.length + ' sinh viên';
    const elShifts = document.getElementById('mgrKpiTotalShifts');
    if (elShifts) elShifts.textContent = (Math.round(totalShifts * 10) / 10) + ' ca (' + (Math.round(totalHours * 100) / 100) + 'h)';
    const elPayroll = document.getElementById('mgrKpiTotalPayroll');
    if (elPayroll) elPayroll.textContent = formatCurrency(totalPay);
    const elPending = document.getElementById('mgrKpiPendingLeaves');
    if (elPending) elPending.textContent = pendingLeaves + ' đơn';

    const badgeLeave = document.getElementById('badgeLeaveCount');
    if (badgeLeave) badgeLeave.textContent = pendingLeaves;

    const navBadge = document.getElementById('navBadgeRequests');
    if (navBadge) {
      navBadge.textContent = pendingLeaves;
      if (pendingLeaves > 0) {
        navBadge.classList.remove('hidden');
        navBadge.classList.add('flex');
      } else {
        navBadge.classList.add('hidden');
        navBadge.classList.remove('flex');
      }
    }
  }

  function renderAll() {
    ensureShiftTemplates();
    renderMainShiftTemplateBar();
    renderRoleModeUI();
    renderEmployeeSelectors();
    if (PAGE_NAME === 'checkin') renderCheckinTab();
    if (PAGE_NAME === 'employees') renderEmployeesTab();
    if (PAGE_NAME === 'timesheet') renderTimesheetTab();
    if (PAGE_NAME === 'payroll') renderPayrollTab();
    mountAllAdsenseZones(ensureAdConfig());
  }

  function openAddStudentModal() {
    const modalEmp = document.getElementById('modalEmployee');
    if (!modalEmp) return;
    document.getElementById('modalEmployeeTitle').textContent = 'Thêm sinh viên làm thêm';
    document.getElementById('empEditId').value = '';
    document.getElementById('empNameInput').value = '';
    document.getElementById('empRoleInput').value = 'Ca sáng ' + (state.defaultShiftHours || 6) + ' tiếng';
    document.getElementById('empPhoneInput').value = '';
    const quickRateEl = document.getElementById('quickShiftRateInput');
    document.getElementById('empRateInput').value = quickRateEl ? Number(quickRateEl.value || 0) : 0;
    document.getElementById('empBaseDaysInput').value = 0;
    document.getElementById('empAllowanceInput').value = 0;
    modalEmp.classList.remove('hidden');
    modalEmp.classList.add('flex');
  }

  let pendingDeleteCallback = null;
  let pendingDeleteOpts = null;
  let confirmDeleteStep = 1;

  function renderConfirmDeleteStepUI() {
    const opts = pendingDeleteOpts || {};
    const box = document.getElementById('confirmDeleteBox');
    const stepBadge = document.getElementById('confirmDeleteStepBadge');
    const dot1 = document.getElementById('confirmStepDot1');
    const dot2 = document.getElementById('confirmStepDot2');
    const iconBox = document.getElementById('confirmDeleteIconBox');
    const titleEl = document.getElementById('confirmDeleteTitle');
    const subEl = document.getElementById('confirmDeleteSubtitle');
    const alertBox = document.getElementById('confirmDeleteAlertBox');
    const msgEl = document.getElementById('confirmDeleteMessage');
    const statsEl = document.getElementById('confirmDeleteStats');
    const btnExec = document.getElementById('btnExecuteConfirmDelete');
    const btnIcon = document.getElementById('confirmDeleteBtnIcon');
    const btnLabel = document.getElementById('confirmDeleteBtnLabel');
    if (!box) return;

    if (confirmDeleteStep === 1) {
      box.className = 'bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border-2 border-amber-300 space-y-3.5 my-auto transition-all';
      stepBadge.className = 'px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-extrabold uppercase tracking-wide';
      stepBadge.textContent = 'Bước 1/2 • Xác nhận lần 1';
      dot1.className = 'w-6 h-1.5 rounded-full bg-amber-500 transition-all';
      dot2.className = 'w-6 h-1.5 rounded-full bg-slate-200 transition-all';
      iconBox.className = 'w-11 h-11 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center text-xl shrink-0 shadow-xs';
      iconBox.textContent = '⚠️';
      titleEl.textContent = opts.title || 'Xác nhận xóa dữ liệu?';
      subEl.className = 'text-[11px] font-semibold text-amber-700 mt-0.5';
      subEl.textContent = 'Cảnh báo lần 1: Cần xác nhận 2 lần để xóa';
      alertBox.className = 'p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 space-y-1.5 text-xs text-slate-700 leading-relaxed';
      msgEl.textContent = opts.message || 'Bạn có chắc chắn muốn thực hiện thao tác xóa này không?';
      statsEl.className = 'text-[11px] font-bold text-amber-900 pt-1 border-t border-amber-200/80';
      statsEl.textContent = opts.stats || 'Dữ liệu sau khi xóa sẽ mất vĩnh viễn khỏi thiết bị.';
      btnExec.className = 'py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-extrabold shadow-md shadow-orange-500/25 transition flex items-center justify-center gap-1';
      btnIcon.textContent = '⚠️';
      btnLabel.textContent = 'Xác nhận lần 1 (1/2)';
    } else {
      box.className = 'bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border-2 border-rose-500 space-y-3.5 my-auto transition-all';
      stepBadge.className = 'px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-300 text-[10px] font-extrabold uppercase tracking-wide flash-badge';
      stepBadge.textContent = 'Bước 2/2 • Xác nhận lần cuối';
      dot1.className = 'w-6 h-1.5 rounded-full bg-rose-500 transition-all';
      dot2.className = 'w-6 h-1.5 rounded-full bg-rose-600 transition-all';
      iconBox.className = 'w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center text-xl shrink-0 shadow-xs';
      iconBox.textContent = '🚨';
      titleEl.textContent = 'Xác nhận lần 2: ' + (opts.title || 'Xóa vĩnh viễn?');
      subEl.className = 'text-[11px] font-extrabold text-rose-600 mt-0.5';
      subEl.textContent = 'Lần xác nhận cuối cùng • Không thể khôi phục!';
      alertBox.className = 'p-3.5 rounded-2xl bg-rose-50 border border-rose-300 space-y-1.5 text-xs text-slate-800 leading-relaxed';
      msgEl.textContent = 'Bạn đã xác nhận lần 1. Hãy nhấn "Xóa vĩnh viễn (2/2)" bên dưới nếu bạn thực sự muốn xóa dữ liệu này ngay bây giờ!';
      statsEl.className = 'text-[11px] font-extrabold text-rose-700 pt-1 border-t border-rose-200';
      statsEl.textContent = opts.stats || 'Dữ liệu sẽ bị xóa sạch ngay sau bước này.';
      btnExec.className = 'py-2.5 px-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-700 hover:to-red-800 text-white text-xs font-extrabold shadow-lg shadow-rose-500/30 transition flex items-center justify-center gap-1';
      btnIcon.textContent = '🗑️';
      btnLabel.textContent = (opts.confirmText || 'Xóa vĩnh viễn') + ' (2/2)';
    }
  }

  function openConfirmDeleteModal(opts) {
    const modal = document.getElementById('modalConfirmDelete');
    if (!modal) {
      if (opts && typeof opts.onConfirm === 'function') opts.onConfirm();
      return;
    }
    pendingDeleteOpts = opts || {};
    pendingDeleteCallback = typeof opts.onConfirm === 'function' ? opts.onConfirm : null;
    confirmDeleteStep = 1;
    renderConfirmDeleteStepUI();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeConfirmDeleteModal() {
    const modal = document.getElementById('modalConfirmDelete');
    if (!modal) return;
    pendingDeleteCallback = null;
    pendingDeleteOpts = null;
    confirmDeleteStep = 1;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function loadMiniWeatherWidget() {
    const banner = document.getElementById('miniWeatherBanner');
    if (!banner) return;

    function renderMini(data, cityName) {
      if (!data || !data.current) return;
      const temp = Math.round(data.current.temperature_2m);
      const code = Number(data.current.weather_code || 0);
      const rainProb = (data.daily && data.daily.precipitation_probability_max && data.daily.precipitation_probability_max[0]) || 0;
      let icon = '☀️';
      let tip = 'Thời tiết thuận lợi đi làm';
      if (code >= 95) { icon = '⛈️'; tip = 'Có dông, cẩn thận khi di chuyển'; }
      else if (code >= 51) { icon = '🌧️'; tip = 'Có mưa (' + rainProb + '%), nhớ mang áo mưa'; }
      else if (code >= 45) { icon = '🌫️'; tip = 'Có sương mù nhẹ'; }
      else if (code >= 2) { icon = '⛅'; tip = 'Trời có mây, mát mẻ'; }
      else if (temp >= 34) { icon = '🔥'; tip = 'Trời nắng nóng, mang thêm nước'; }

      const iconEl = document.getElementById('miniWeatherIcon');
      const tempEl = document.getElementById('miniWeatherTemp');
      const tipEl = document.getElementById('miniWeatherTip');
      if (iconEl) iconEl.textContent = icon;
      if (tempEl) tempEl.textContent = (cityName || 'TP.HCM') + ': ' + temp + '°C';
      if (tipEl) tipEl.textContent = tip;
    }

    try {
      const cachedRaw = localStorage.getItem('chamcong_weather_cache_v1');
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && cached.data && cached.ts && (Date.now() - cached.ts < 30 * 60 * 1000)) {
          renderMini(cached.data, cached.cityName);
          return;
        }
      }
    } catch (e) {}

    let lat = 10.8231;
    let lon = 106.6297;
    let cityName = 'TP.HCM';
    try {
      const savedLoc = JSON.parse(localStorage.getItem('chamcong_weather_city_v1') || 'null');
      if (savedLoc && savedLoc.lat && savedLoc.lon) {
        lat = savedLoc.lat;
        lon = savedLoc.lon;
        cityName = savedLoc.name || cityName;
      }
    } catch (e) {}

    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,weather_code&daily=precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&forecast_days=1';
    fetch(url).then(function (r) { return r.json(); }).then(function (data) {
      renderMini(data, cityName);
      try {
        localStorage.setItem('chamcong_weather_cache_v1', JSON.stringify({ ts: Date.now(), cityName: cityName, data: data }));
      } catch (e) {}
    }).catch(function () {});
  }

  function initEvents() {
    // Handle ?emp=<id> query param on index.html
    try {
      const params = new URLSearchParams(window.location.search);
      const qEmp = params.get('emp');
      if (qEmp && state.employees.some(function (e) { return e.id === qEmp; })) {
        state.activeEmployeeId = qEmp;
        saveState();
      }
    } catch (e) {}

    const todayStr = getTodayString();
    const leaveDateEl = document.getElementById('leaveDateInput');
    if (leaveDateEl) leaveDateEl.value = todayStr;
    const manualDateEl = document.getElementById('manualDateInput');
    if (manualDateEl) manualDateEl.value = todayStr;

    // Collapsible Setup & Rate Drawer
    const btnToggleSetup = document.getElementById('btnToggleSetupDrawer');
    const setupDrawer = document.getElementById('setupConfigDrawer');
    const setupChevron = document.getElementById('setupDrawerChevron');
    if (btnToggleSetup && setupDrawer) {
      btnToggleSetup.addEventListener('click', function () {
        isSetupDrawerOpen = !isSetupDrawerOpen;
        setupDrawer.classList.toggle('hidden', !isSetupDrawerOpen);
        if (setupChevron) setupChevron.style.transform = isSetupDrawerOpen ? 'rotate(180deg)' : 'rotate(0deg)';
      });
    }

    // Collapsible Shift Template Config drawer
    const btnToggleShift = document.getElementById('btnToggleShiftConfig');
    const shiftBody = document.getElementById('shiftConfigBody');
    const shiftChevron = document.getElementById('shiftConfigChevron');
    if (btnToggleShift && shiftBody) {
      btnToggleShift.addEventListener('click', function () {
        isShiftConfigOpen = !isShiftConfigOpen;
        shiftBody.classList.toggle('hidden', !isShiftConfigOpen);
        if (shiftChevron) shiftChevron.style.transform = isShiftConfigOpen ? 'rotate(180deg)' : 'rotate(0deg)';
      });
    }

    // Close modals on Escape key or backdrop click
    const modalIds = ['modalDayEditor', 'modalEmployee', 'modalLeave', 'modalManualLog', 'modalPayslip', 'modalAdMonetize', 'modalConfirmDelete', 'modalInterstitialAd'];
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      modalIds.forEach(function (id) {
        const m = document.getElementById(id);
        if (m && !m.classList.contains('hidden')) {
          m.classList.add('hidden');
          m.classList.remove('flex');
        }
      });
    });

    modalIds.forEach(function (id) {
      const m = document.getElementById(id);
      if (!m) return;
      m.addEventListener('click', function (e) {
        if (e.target === m) {
          m.classList.add('hidden');
          m.classList.remove('flex');
        }
      });
    });

    // 2-step delete confirmation
    const btnCloseDel = document.getElementById('btnCloseConfirmDelete');
    if (btnCloseDel) btnCloseDel.addEventListener('click', closeConfirmDeleteModal);
    const btnCancelDel = document.getElementById('btnCancelConfirmDelete');
    if (btnCancelDel) btnCancelDel.addEventListener('click', closeConfirmDeleteModal);
    const btnExecDel = document.getElementById('btnExecuteConfirmDelete');
    if (btnExecDel) {
      btnExecDel.addEventListener('click', function () {
        if (confirmDeleteStep === 1) {
          confirmDeleteStep = 2;
          renderConfirmDeleteStepUI();
          showToast('Đã xác nhận lần 1/2! Vui lòng xác nhận lần 2 để hoàn tất.', true);
        } else {
          const cb = pendingDeleteCallback;
          closeConfirmDeleteModal();
          if (typeof cb === 'function') cb();
        }
      });
    }

    // Role switcher
    const btnRoleEmp = document.getElementById('btnRoleEmployee');
    if (btnRoleEmp) {
      btnRoleEmp.addEventListener('click', function () {
        state.role = 'employee';
        saveState();
        renderRoleModeUI();
        showToast('Đã chuyển sang Chế độ Cá nhân Sinh viên');
      });
    }
    const btnRoleMgr = document.getElementById('btnRoleManager');
    if (btnRoleMgr) {
      btnRoleMgr.addEventListener('click', function () {
        state.role = 'manager';
        saveState();
        renderRoleModeUI();
        showToast('Đã bật Trung tâm Quản lý Ca & Nhân sự');
      });
    }

    // Secret 5-tap trigger on app logo
    let logoTapCount = 0;
    let logoTapTimer = null;
    const logoTrigger = document.getElementById('appLogoSecretTrigger');
    if (logoTrigger) {
      logoTrigger.addEventListener('click', function () {
        logoTapCount += 1;
        clearTimeout(logoTapTimer);
        if (logoTapCount >= 5) {
          logoTapCount = 0;
          const btnAd = document.getElementById('btnOpenAdMonetize');
          if (btnAd) btnAd.click();
        } else {
          logoTapTimer = setTimeout(function () { logoTapCount = 0; }, 1500);
        }
      });
    }

    // Manager quick buttons (cross-page aware)
    const btnMgrGoEmp = document.getElementById('btnMgrGoEmployees');
    if (btnMgrGoEmp) btnMgrGoEmp.addEventListener('click', function () { window.location.href = './nhan-vien.html'; });
    const btnMgrAddEmp = document.getElementById('btnMgrAddEmp');
    if (btnMgrAddEmp) btnMgrAddEmp.addEventListener('click', openAddStudentModal);
    const btnMgrApproveLeave = document.getElementById('btnMgrApproveLeave');
    if (btnMgrApproveLeave) btnMgrApproveLeave.addEventListener('click', function () { window.location.href = './bang-cong.html#leaves'; });
    const btnMgrExportPayroll = document.getElementById('btnMgrExportPayroll');
    if (btnMgrExportPayroll) {
      btnMgrExportPayroll.addEventListener('click', function () {
        const expBtn = document.getElementById('btnExportPayrollCsv');
        if (expBtn) expBtn.click();
        else window.location.href = './tinh-luong.html';
      });
    }
    const btnMgrBatchPunch = document.getElementById('btnMgrBatchPunch');
    if (btnMgrBatchPunch) {
      btnMgrBatchPunch.addEventListener('click', function () {
        if (state.employees.length === 0) {
          openAddStudentModal();
          showToast('Hãy thêm ít nhất 1 sinh viên để chấm công hàng loạt!', true);
          return;
        }
        const curYm = getCurrentYearMonth();
        const todayNum = getRealTodayParts().day;
        const hrs = Number(state.defaultShiftHours || 6);
        state.activeMonth = curYm;
        state.employees.forEach(function (emp) {
          const cal = getEmpCalendarForMonth(emp, curYm);
          cal[todayNum] = {
            status: 'full',
            shiftName: 'Ca A',
            shiftHours: hrs,
            totalHours: hrs,
            isDirectTotal: true,
            calcType: 'per_hour',
            shiftRate: clampShiftRate(emp.dailyRate),
            ot: 0,
            advance: 0,
            allowance: 0,
            note: 'Quản lý chấm công hàng loạt'
          };
          syncEmployeeStatsFromCalendar(emp, curYm);
        });
        saveState();
        renderAll();
        showToast('Đã chấm công hôm nay (' + hrs + 'h) cho toàn bộ ' + state.employees.length + ' sinh viên!');
        showInterstitialAd();
      });
    }

    // Extended utility buttons (cross-page aware)
    const btnExtManual = document.getElementById('btnExtManualLog');
    if (btnExtManual) {
      btnExtManual.addEventListener('click', function () {
        const mBtn = document.getElementById('btnOpenManualLog');
        if (mBtn) mBtn.click();
        else window.location.href = './bang-cong.html';
      });
    }
    const btnExtOt = document.getElementById('btnExtOvertime');
    if (btnExtOt) {
      btnExtOt.addEventListener('click', function () {
        const otBtn = document.getElementById('btnQuickOvertime');
        if (otBtn) otBtn.click();
      });
    }
    const btnExtTasks = document.getElementById('btnExtShiftTasks');
    if (btnExtTasks) btnExtTasks.addEventListener('click', function () { window.location.href = './bang-cong.html#tasks'; });
    const btnExtPayroll = document.getElementById('btnExtPayrollView');
    if (btnExtPayroll) btnExtPayroll.addEventListener('click', function () { window.location.href = './tinh-luong.html'; });

    // Ad thumbnail strip click
    const adThumbsEl = document.getElementById('adProductThumbs');
    if (adThumbsEl) {
      adThumbsEl.addEventListener('click', function (e) {
        const btn = e.target.closest('button[data-ad-thumb]');
        if (!btn) return;
        renderAdCardByIndex(Number(btn.getAttribute('data-ad-thumb') || 0));
      });
    }

    // Reset all data
    const btnReset = document.getElementById('btnResetDemo');
    if (btnReset) {
      btnReset.addEventListener('click', function () {
        const empCount = (state.employees || []).length;
        const arcCount = (state.savedMonths || []).length;
        const logCount = (state.logs || []).length;
        openConfirmDeleteModal({
          title: 'Xóa sạch toàn bộ dữ liệu?',
          subtitle: 'Cảnh báo nguy hiểm • Không thể khôi phục',
          message: 'Bạn có chắc chắn muốn xóa toàn bộ danh sách sinh viên, lịch chấm công các tháng và bảng tính lương hiện tại không?',
          stats: 'Đang lưu trữ: ' + empCount + ' sinh viên • ' + arcCount + ' tháng đã lưu • ' + logCount + ' nhật ký ca.',
          confirmText: 'Xóa toàn bộ',
          onConfirm: function () {
            state = JSON.parse(JSON.stringify(defaultState));
            state.activeMonth = getCurrentYearMonth();
            saveState();
            renderAll();
            showToast('Đã xóa sạch toàn bộ dữ liệu!');
          }
        });
      });
    }

    // Month Navigation, "Hôm nay" Jump & Archive
    const btnPrevM = document.getElementById('btnPrevMonth');
    if (btnPrevM) btnPrevM.addEventListener('click', function () { changeMonthByOffset(-1); });
    const btnNextM = document.getElementById('btnNextMonth');
    if (btnNextM) btnNextM.addEventListener('click', function () { changeMonthByOffset(1); });
    const btnJumpCur = document.getElementById('btnJumpCurrentMonth');
    if (btnJumpCur) {
      btnJumpCur.addEventListener('click', function () {
        state.activeMonth = getCurrentYearMonth();
        saveState();
        renderAll();
        showToast('Đã quay về ' + formatMonthTitle(state.activeMonth));
      });
    }
    const inpActiveMonth = document.getElementById('inputActiveMonth');
    if (inpActiveMonth) {
      inpActiveMonth.addEventListener('change', function (e) {
        if (e.target.value) {
          state.activeMonth = e.target.value;
          saveState();
          renderAll();
          showToast('Đã chuyển sang ' + formatMonthTitle(state.activeMonth));
        }
      });
    }
    const btnArchive = document.getElementById('btnArchiveCurrentMonth');
    if (btnArchive) btnArchive.addEventListener('click', archiveCurrentMonthSnapshot);

    const savedListEl = document.getElementById('savedMonthsList');
    if (savedListEl) {
      savedListEl.addEventListener('click', function (e) {
        const openBtn = e.target.closest('button[data-archive-open]');
        if (openBtn) {
          state.activeMonth = openBtn.getAttribute('data-archive-open');
          saveState();
          renderAll();
          showToast('Đã mở lại bảng công ' + formatMonthTitle(state.activeMonth));
          return;
        }
        const delBtn = e.target.closest('button[data-archive-delete]');
        if (delBtn) {
          const id = delBtn.getAttribute('data-archive-delete');
          const targetArc = (state.savedMonths || []).find(function (a) { return a.id === id; });
          const arcTitle = targetArc ? targetArc.monthTitle : 'tháng này';
          openConfirmDeleteModal({
            title: 'Xóa bản lưu ' + arcTitle + '?',
            subtitle: 'Xác nhận xóa lịch sử lưu chốt tháng',
            message: 'Bạn có chắc chắn muốn xóa bản lưu bảng chấm công ' + arcTitle + ' khỏi danh sách lịch sử không?',
            stats: targetArc ? ('Tổng công: ' + targetArc.totalShifts + ' ca (' + targetArc.totalHours + 'h) • Thực lĩnh: ' + formatCurrency(targetArc.totalPay)) : 'Thao tác này không thể hoàn tác.',
            confirmText: 'Xóa bản lưu',
            onConfirm: function () {
              state.savedMonths = (state.savedMonths || []).filter(function (a) { return a.id !== id; });
              saveState();
              renderSavedMonthsArchive();
              showToast('Đã xóa bản lưu ' + arcTitle);
            }
          });
        }
      });
    }

    // JSON Backup & Restore
    const btnExportJson = document.getElementById('btnExportJsonBackup');
    const btnImportJson = document.getElementById('btnImportJsonBackup');
    const inputImportJson = document.getElementById('inputImportJsonFile');
    if (btnExportJson) {
      btnExportJson.addEventListener('click', function () {
        const payload = JSON.stringify(state, null, 2);
        const blob = new Blob([payload], { type: 'application/json;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'cham-cong-sv-backup-' + getTodayString() + '.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast('Đã xuất file sao lưu JSON!');
      });
    }
    if (btnImportJson && inputImportJson) {
      btnImportJson.addEventListener('click', function () {
        inputImportJson.value = '';
        inputImportJson.click();
      });
      inputImportJson.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (ev) {
          try {
            const parsed = JSON.parse(String(ev.target.result || ''));
            if (!parsed || !Array.isArray(parsed.employees)) {
              showToast('File sao lưu không hợp lệ!', true);
              return;
            }
            if (!parsed.activeMonth) parsed.activeMonth = getCurrentYearMonth();
            if (!parsed.savedMonths) parsed.savedMonths = [];
            if (!parsed.defaultShiftHours) parsed.defaultShiftHours = 6;
            state = parsed;
            saveState();
            renderAll();
            showToast('Đã khôi phục dữ liệu thành công (' + state.employees.length + ' sinh viên)!');
          } catch (err) {
            showToast('Không thể đọc file JSON sao lưu!', true);
          }
        };
        reader.readAsText(file, 'UTF-8');
      });
    }

    // Default Shift Hours Selector
    const selDefHrs = document.getElementById('selectDefaultShiftHours');
    if (selDefHrs) {
      selDefHrs.addEventListener('change', function (e) {
        state.defaultShiftHours = Number(e.target.value || 6);
        saveState();
        renderEmployeeSelectors();
        showToast('Đã đặt mặc định ' + state.defaultShiftHours + ' tiếng/ca');
      });
    }

    // Quick Shift Rate
    const btnSaveRate = document.getElementById('btnSaveQuickRate');
    if (btnSaveRate) {
      btnSaveRate.addEventListener('click', function () {
        const rawVal = Number(document.getElementById('quickShiftRateInput').value || 0);
        if (rawVal < 0 || rawVal > 100000) {
          showToast('Vui lòng nhập mức lương/giờ từ 0 đến 100.000 ₫!', true);
          return;
        }
        const rate = clampShiftRate(rawVal);
        const activeEmp = getEmployeeById(state.activeEmployeeId);
        if (!activeEmp) {
          highlightActiveRatePreset(rate);
          showToast('Đã đặt mức lương ' + formatCurrency(rate) + '/giờ. Hãy bấm + Thêm SV để tạo sinh viên!');
          return;
        }
        activeEmp.dailyRate = rate;
        const cal = getEmpCalendarForMonth(activeEmp, state.activeMonth);
        Object.keys(cal).forEach(function (d) { cal[d].shiftRate = rate; });
        syncEmployeeStatsFromCalendar(activeEmp, state.activeMonth);
        saveState();
        renderAll();
        showToast('Đã áp dụng mức lương ' + formatCurrency(rate) + '/giờ');
      });
    }

    document.querySelectorAll('button[data-rate-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const val = clampShiftRate(btn.getAttribute('data-rate-preset'));
        const quickInp = document.getElementById('quickShiftRateInput');
        if (quickInp) quickInp.value = val;
        const activeEmp = getEmployeeById(state.activeEmployeeId);
        if (activeEmp) {
          activeEmp.dailyRate = val;
          const cal = getEmpCalendarForMonth(activeEmp, state.activeMonth);
          Object.keys(cal).forEach(function (d) { cal[d].shiftRate = val; });
          syncEmployeeStatsFromCalendar(activeEmp, state.activeMonth);
          saveState();
          renderAll();
        } else {
          highlightActiveRatePreset(val);
        }
        showToast('Đã chọn mức lương ' + formatCurrency(val) + '/giờ');
      });
    });

    // Main Shift Template Bar Events
    const tplBar = document.getElementById('mainShiftTemplateBar');
    if (tplBar) {
      tplBar.addEventListener('change', function (e) {
        const templates = ensureShiftTemplates();
        const nameInput = e.target.closest('input[data-tpl-name]');
        if (nameInput) {
          const idx = Number(nameInput.getAttribute('data-tpl-name'));
          const newCode = nameInput.value.trim() || ('Ca ' + (idx + 1));
          if (templates[idx]) {
            templates[idx].code = newCode;
            templates[idx].label = newCode;
            saveState();
            renderMainShiftTemplateBar();
            showToast('Đã đổi tên thành ' + newCode);
          }
          return;
        }
        const hrsInput = e.target.closest('input[data-tpl-hours]');
        if (hrsInput) {
          const idx = Number(hrsInput.getAttribute('data-tpl-hours'));
          const newHrs = Math.max(0.5, Math.min(24, Number(hrsInput.value || 4)));
          if (templates[idx]) {
            templates[idx].hours = newHrs;
            saveState();
            renderMainShiftTemplateBar();
            showToast('Đã lưu ' + templates[idx].code + ' = ' + newHrs + ' tiếng!');
          }
        }
      });

      tplBar.addEventListener('click', function (e) {
        const delBtn = e.target.closest('button[data-tpl-del]');
        if (!delBtn) return;
        const idx = Number(delBtn.getAttribute('data-tpl-del'));
        const templates = ensureShiftTemplates();
        if (templates.length <= 2) return;
        const tplItem = templates[idx];
        const tplName = tplItem ? tplItem.code : 'ca mẫu';
        openConfirmDeleteModal({
          title: 'Xóa khung giờ ' + tplName + '?',
          subtitle: 'Xác nhận xóa ca mẫu',
          message: 'Bạn có chắc chắn muốn xóa "' + tplName + '" (' + (tplItem ? tplItem.hours : 0) + ' tiếng) khỏi danh sách cấu hình ca không?',
          stats: 'Các ngày đã chấm công trước đó trên lịch vẫn được giữ nguyên.',
          confirmText: 'Xóa ca này',
          onConfirm: function () {
            const currentTemplates = ensureShiftTemplates();
            if (currentTemplates.length <= 2) return;
            const removed = currentTemplates.splice(idx, 1);
            saveState();
            renderMainShiftTemplateBar();
            showToast('Đã xóa ' + (removed[0] ? removed[0].code : 'ca mẫu'));
          }
        });
      });
    }

    function addNewShiftTemplate() {
      const templates = ensureShiftTemplates();
      const nextLetter = String.fromCharCode(65 + templates.length);
      const newTpl = {
        id: 'CA_' + Date.now(),
        code: 'Ca ' + nextLetter,
        label: 'Ca ' + nextLetter,
        hours: 5,
        timeRange: 'Tùy chỉnh',
        color: 'indigo'
      };
      templates.push(newTpl);
      saveState();
      renderMainShiftTemplateBar();
      renderModalMultiShiftCards();
      showToast('Đã thêm ' + newTpl.code + ' (5 tiếng) — Bạn có thể sửa tên & số giờ!');
    }

    const btnAddTplMain = document.getElementById('btnAddShiftTemplateMain');
    if (btnAddTplMain) btnAddTplMain.addEventListener('click', addNewShiftTemplate);
    const btnAddTplModal = document.getElementById('btnModalAddCustomShift');
    if (btnAddTplModal) btnAddTplModal.addEventListener('click', addNewShiftTemplate);

    // Multi-Shift Cards inside modalDayEditor
    const multiGrid = document.getElementById('modalMultiShiftCards');
    if (multiGrid) {
      multiGrid.addEventListener('click', function (e) {
        const toggleBtn = e.target.closest('button[data-toggle-shift]');
        if (!toggleBtn) return;
        const tplId = toggleBtn.getAttribute('data-toggle-shift');
        const templates = ensureShiftTemplates();
        const tpl = templates.find(function (t) { return t.id === tplId; });
        if (!tpl) return;

        const hourInputInCard = multiGrid.querySelector('input[data-shift-card-hours="' + tplId + '"]');
        const cardHours = hourInputInCard ? Number(hourInputInCard.value || tpl.hours) : Number(tpl.hours);

        const existIdx = modalSelectedShifts.findIndex(function (s) { return s.id === tplId; });
        if (existIdx >= 0) {
          modalSelectedShifts.splice(existIdx, 1);
        } else {
          modalSelectedShifts.push({ id: tpl.id, code: tpl.code, hours: cardHours });
        }
        renderModalMultiShiftCards();
        syncModalInputsFromSelectedShifts();
      });

      multiGrid.addEventListener('input', function (e) {
        const hrInput = e.target.closest('input[data-shift-card-hours]');
        if (!hrInput) return;
        const tplId = hrInput.getAttribute('data-shift-card-hours');
        const newHrs = Math.max(0.5, Math.min(24, Number(hrInput.value || 0)));
        const templates = ensureShiftTemplates();
        const tpl = templates.find(function (t) { return t.id === tplId; });
        if (tpl) {
          tpl.hours = newHrs;
          saveState();
          renderMainShiftTemplateBar();
        }
        const sel = modalSelectedShifts.find(function (s) { return s.id === tplId; });
        if (sel) {
          sel.hours = newHrs;
        } else if (tpl) {
          modalSelectedShifts.push({ id: tpl.id, code: tpl.code, hours: newHrs });
          renderModalMultiShiftCards();
        }
        syncModalInputsFromSelectedShifts();
      });
    }

    document.querySelectorAll('button[data-combo-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const preset = btn.getAttribute('data-combo-preset');
        const templates = ensureShiftTemplates();
        const tA = templates[0] || { id: 'CA_A', code: 'Ca A', hours: 6 };
        const tB = templates[1] || { id: 'CA_B', code: 'Ca B', hours: 6 };
        const tC = templates[2] || { id: 'CA_C', code: 'Ca C', hours: 5 };
        const radios = document.querySelectorAll('input[name="dayStatusRadio"]');

        if (preset === 'A+C') {
          modalSelectedShifts = [
            { id: tA.id, code: tA.code, hours: Number(tA.hours) },
            { id: tC.id, code: tC.code, hours: Number(tC.hours) }
          ];
          renderModalMultiShiftCards();
          syncModalInputsFromSelectedShifts();
        } else if (preset === 'B+C') {
          modalSelectedShifts = [
            { id: tB.id, code: tB.code, hours: Number(tB.hours) },
            { id: tC.id, code: tC.code, hours: Number(tC.hours) }
          ];
          renderModalMultiShiftCards();
          syncModalInputsFromSelectedShifts();
        } else if (preset === 'A+B') {
          modalSelectedShifts = [
            { id: tA.id, code: tA.code, hours: Number(tA.hours) },
            { id: tB.id, code: tB.code, hours: Number(tB.hours) }
          ];
          renderModalMultiShiftCards();
          syncModalInputsFromSelectedShifts();
        } else if (preset === 'HALF') {
          const baseShift = modalSelectedShifts[0] || { id: tA.id, code: tA.code, hours: Number(tA.hours) };
          const halfHrs = Math.round((Number(baseShift.hours || 6) / 2) * 10) / 10;
          modalSelectedShifts = [{ id: baseShift.id, code: baseShift.code, hours: halfHrs }];
          radios.forEach(function (r) { r.checked = (r.value === 'half'); });
          const hrsInp = document.getElementById('dayEditorShiftHoursInput');
          if (hrsInp) hrsInp.value = halfHrs;
          renderModalMultiShiftCards();
          updateDayEditorLivePreview();
        } else if (preset === 'OFF') {
          modalSelectedShifts = [];
          radios.forEach(function (r) { r.checked = (r.value === 'off'); });
          const hrsInp = document.getElementById('dayEditorShiftHoursInput');
          if (hrsInp) hrsInp.value = 0;
          renderModalMultiShiftCards();
          updateDayEditorLivePreview();
        }
      });
    });

    const btnMinus = document.getElementById('btnStepHoursMinus');
    const btnPlus = document.getElementById('btnStepHoursPlus');
    if (btnMinus) {
      btnMinus.addEventListener('click', function () {
        const inp = document.getElementById('dayEditorShiftHoursInput');
        const v = Math.max(0, Number(inp.value || 0) - 0.5);
        inp.value = v;
        if (modalSelectedShifts.length === 1) modalSelectedShifts[0].hours = v;
        renderModalMultiShiftCards();
        updateDayEditorLivePreview();
      });
    }
    if (btnPlus) {
      btnPlus.addEventListener('click', function () {
        const inp = document.getElementById('dayEditorShiftHoursInput');
        const v = Math.min(24, Number(inp.value || 0) + 0.5);
        inp.value = v;
        if (modalSelectedShifts.length === 0) {
          const t0 = ensureShiftTemplates()[0];
          modalSelectedShifts = [{ id: t0.id, code: t0.code, hours: v }];
          document.querySelectorAll('input[name="dayStatusRadio"]').forEach(function (r) { r.checked = (r.value === 'full'); });
        } else if (modalSelectedShifts.length === 1) {
          modalSelectedShifts[0].hours = v;
        }
        renderModalMultiShiftCards();
        updateDayEditorLivePreview();
      });
    }

    ['dayEditorShiftNameSelect', 'dayEditorShiftHoursInput', 'dayEditorCalcType',
     'dayEditorShiftRateInput', 'dayEditorAllowanceInput', 'dayEditorAdvanceInput', 'dayEditorOtInput'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', function () {
          if (id === 'dayEditorShiftHoursInput') {
            const v = Number(el.value || 0);
            if (v > 0 && modalSelectedShifts.length === 1) modalSelectedShifts[0].hours = v;
          }
          updateDayEditorLivePreview();
        });
        el.addEventListener('change', updateDayEditorLivePreview);
      }
    });

    document.querySelectorAll('button[data-hour-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const hrs = Number(btn.getAttribute('data-hour-preset') || 6);
        const inp = document.getElementById('dayEditorShiftHoursInput');
        if (inp) inp.value = hrs;
        const radios = document.querySelectorAll('input[name="dayStatusRadio"]');
        if (hrs === 11) {
          const templates = ensureShiftTemplates();
          const tA = templates[0] || { id: 'CA_A', code: 'Ca A', hours: 6 };
          const tC = templates[2] || { id: 'CA_C', code: 'Ca C', hours: 5 };
          modalSelectedShifts = [
            { id: tA.id, code: tA.code, hours: 6 },
            { id: tC.id, code: tC.code, hours: 5 }
          ];
          radios.forEach(function (r) { r.checked = (r.value === 'ot'); });
          syncModalInputsFromSelectedShifts();
        } else {
          if (modalSelectedShifts.length === 0) {
            const t0 = ensureShiftTemplates()[0];
            modalSelectedShifts = [{ id: t0.id, code: t0.code, hours: hrs }];
          } else if (modalSelectedShifts.length === 1) {
            modalSelectedShifts[0].hours = hrs;
          }
          radios.forEach(function (r) { r.checked = (r.value === (hrs >= 10 ? 'ot' : 'full')); });
        }
        renderModalMultiShiftCards();
        updateDayEditorLivePreview();
      });
    });

    const btnQuickAdd = document.getElementById('btnQuickAddStudent');
    if (btnQuickAdd) btnQuickAdd.addEventListener('click', openAddStudentModal);
    const btnBannerAdd = document.getElementById('btnBannerAddStudent');
    if (btnBannerAdd) btnBannerAdd.addEventListener('click', openAddStudentModal);

    // Calendar cell click
    const calGrid = document.getElementById('atworkCalendarGrid');
    if (calGrid) {
      calGrid.addEventListener('click', function (e) {
        const cell = e.target.closest('button[data-cal-day]');
        if (!cell) return;
        openDayEditorModal(Number(cell.getAttribute('data-cal-day')));
      });
    }

    // Day Editor Modal
    const modalDay = document.getElementById('modalDayEditor');
    function closeDayModal() {
      if (!modalDay) return;
      modalDay.classList.add('hidden');
      modalDay.classList.remove('flex');
    }
    const btnCloseDay = document.getElementById('btnCloseDayEditor');
    if (btnCloseDay) btnCloseDay.addEventListener('click', closeDayModal);
    const btnCancelDay = document.getElementById('btnCancelDayEditor');
    if (btnCancelDay) btnCancelDay.addEventListener('click', closeDayModal);

    const formDay = document.getElementById('formDayEditor');
    if (formDay) {
      formDay.addEventListener('submit', function (e) {
        e.preventDefault();
        const dayNum = Number(document.getElementById('dayEditorDayNum').value || getEditableDefaultDayForMonth(state.activeMonth));
        const selectedRadio = document.querySelector('input[name="dayStatusRadio"]:checked');
        let status = selectedRadio ? selectedRadio.value : 'full';
        const shiftName = document.getElementById('dayEditorShiftNameSelect').value || 'Ca A';
        const totalHours = Number(document.getElementById('dayEditorShiftHoursInput').value || 0);
        const calcType = document.getElementById('dayEditorCalcType').value || 'per_hour';
        const rawShiftRate = Number(document.getElementById('dayEditorShiftRateInput').value || 0);

        if (rawShiftRate < 0 || rawShiftRate > 100000) {
          showToast('Mức lương/giờ chỉ từ 0 đến 100.000 ₫!', true);
          return;
        }

        const shiftRate = clampShiftRate(rawShiftRate);
        const ot = Number(document.getElementById('dayEditorOtInput').value || 0);
        const advance = Number(document.getElementById('dayEditorAdvanceInput').value || 0);
        const allowance = Number(document.getElementById('dayEditorAllowanceInput').value || 0);
        const note = document.getElementById('dayEditorNoteInput').value.trim();

        if (totalHours <= 0 && status !== 'off') status = 'off';
        else if (modalSelectedShifts.length >= 2 && status !== 'half') status = 'ot';

        const shiftCount = status === 'off'
          ? 0
          : (status === 'half' ? 0.5 : (modalSelectedShifts.length > 0 ? modalSelectedShifts.length : (status === 'ot' ? 2 : 1)));

        const activeEmp = getEmployeeById(state.activeEmployeeId);
        if (activeEmp) {
          const cal = getEmpCalendarForMonth(activeEmp, state.activeMonth);
          if (status === 'off' && advance === 0 && allowance === 0) {
            cal[dayNum] = {
              status: 'off', shiftName: 'Nghỉ', shiftCount: 0, shiftHours: 0, totalHours: 0,
              isDirectTotal: true, selectedShifts: [], calcType: calcType, shiftRate: shiftRate,
              ot: 0, advance: 0, allowance: 0, note: note
            };
          } else {
            activeEmp.dailyRate = shiftRate;
            cal[dayNum] = {
              status: status, shiftName: shiftName, shiftCount: shiftCount, shiftHours: totalHours, totalHours: totalHours,
              isDirectTotal: true, selectedShifts: JSON.parse(JSON.stringify(modalSelectedShifts)),
              calcType: calcType, shiftRate: shiftRate, ot: ot, advance: advance, allowance: allowance, note: note
            };
          }
          syncEmployeeStatsFromCalendar(activeEmp, state.activeMonth);
          saveState();
          renderAll();
          showToast('Đã lưu ' + shiftName + ' (Tổng ' + totalHours + ' tiếng) ngày ' + dayNum + '!');
        }
        closeDayModal();
        showInterstitialAd();
      });
    }

    // Interstitial Shopee Deal Modal
    function triggerAdAffiliateClick() {
      const cfg = ensureAdConfig();
      cfg.clicks = Number(cfg.clicks || 0) + 1;
      saveState();
      const ctaBtn = document.getElementById('btnClickAdCta');
      const url = (ctaBtn && ctaBtn.getAttribute('data-target-url')) || 'https://s.shopee.vn/30p1AjWxaH';
      window.open(url, '_blank', 'noopener,noreferrer');
      closeInterstitialAd();
    }
    const btnSkipAd = document.getElementById('btnSkipAd');
    if (btnSkipAd) btnSkipAd.addEventListener('click', closeInterstitialAd);
    const btnCloseAdBot = document.getElementById('btnCloseAdBottom');
    if (btnCloseAdBot) btnCloseAdBot.addEventListener('click', closeInterstitialAd);
    const btnClickAd = document.getElementById('btnClickAdCta');
    if (btnClickAd) btnClickAd.addEventListener('click', triggerAdAffiliateClick);
    const adImgEl = document.getElementById('adProductImage');
    if (adImgEl) adImgEl.addEventListener('click', triggerAdAffiliateClick);

    // Ad Monetization Settings Modal
    const modalAdMonetize = document.getElementById('modalAdMonetize');
    function openAdMonetizeModal() {
      if (!modalAdMonetize) return;
      closeInterstitialAd();
      const cfg = ensureAdConfig();
      document.getElementById('inputAdsensePubId').value = cfg.adsensePubId || '';
      document.getElementById('inputAdsenseSlotId').value = (cfg.slots && cfg.slots.midCalendar) || cfg.adsenseSlotId || '';
      const slotEdEl = document.getElementById('inputAdsenseSlotEditorial');
      if (slotEdEl) slotEdEl.value = (cfg.slots && cfg.slots.preEditorial) || '';
      const slotBotEl = document.getElementById('inputAdsenseSlotBottom');
      if (slotBotEl) slotBotEl.value = (cfg.slots && cfg.slots.bottomPage) || '';
      const previewEl = document.getElementById('toggleAdPreviewMode');
      if (previewEl) {
        try { previewEl.checked = localStorage.getItem('chamcong_ad_preview') === '1'; } catch (e) { previewEl.checked = false; }
      }
      document.getElementById('inputAffiliateUrl').value = cfg.affiliateUrl || '';
      document.getElementById('inputAffiliateSponsor').value = cfg.affiliateSponsor || '';
      document.getElementById('inputAffiliateTitle').value = cfg.affiliateTitle || '';
      document.getElementById('statAdImpressions').textContent = cfg.impressions || 0;
      document.getElementById('statAdClicks').textContent = cfg.clicks || 0;
      document.getElementById('statAdModeBadge').textContent =
        (cfg.adsensePubId && cfg.adsensePubId.startsWith('ca-pub-')) ? 'AdSense Ready' : 'Affiliate Direct';
      modalAdMonetize.classList.remove('hidden');
      modalAdMonetize.classList.add('flex');
    }
    function closeAdMonetizeModal() {
      if (!modalAdMonetize) return;
      modalAdMonetize.classList.add('hidden');
      modalAdMonetize.classList.remove('flex');
    }
    const btnOpenAd = document.getElementById('btnOpenAdMonetize');
    if (btnOpenAd) btnOpenAd.addEventListener('click', openAdMonetizeModal);
    const btnCfgFromModal = document.getElementById('btnConfigAdFromModal');
    if (btnCfgFromModal) btnCfgFromModal.addEventListener('click', openAdMonetizeModal);
    const btnCloseAdMon = document.getElementById('btnCloseAdMonetize');
    if (btnCloseAdMon) btnCloseAdMon.addEventListener('click', closeAdMonetizeModal);
    const btnCancelAdMon = document.getElementById('btnCancelAdMonetize');
    if (btnCancelAdMon) btnCancelAdMon.addEventListener('click', closeAdMonetizeModal);

    const formAdMon = document.getElementById('formAdMonetize');
    if (formAdMon) {
      formAdMon.addEventListener('submit', function (e) {
        e.preventDefault();
        const cfg = ensureAdConfig();
        cfg.adsensePubId = document.getElementById('inputAdsensePubId').value.trim();
        const s1 = document.getElementById('inputAdsenseSlotId').value.trim();
        const slotEdEl = document.getElementById('inputAdsenseSlotEditorial');
        const slotBotEl = document.getElementById('inputAdsenseSlotBottom');
        cfg.adsenseSlotId = s1;
        cfg.slots = Object.assign({}, cfg.slots || {}, {
          midCalendar: s1,
          preEditorial: slotEdEl ? slotEdEl.value.trim() : '',
          bottomPage: slotBotEl ? slotBotEl.value.trim() : ''
        });
        const previewEl = document.getElementById('toggleAdPreviewMode');
        if (previewEl) {
          try { localStorage.setItem('chamcong_ad_preview', previewEl.checked ? '1' : '0'); } catch (err) {}
        }
        cfg.affiliateUrl = document.getElementById('inputAffiliateUrl').value.trim();
        cfg.affiliateSponsor = document.getElementById('inputAffiliateSponsor').value.trim();
        cfg.affiliateTitle = document.getElementById('inputAffiliateTitle').value.trim();
        saveState();
        Object.keys(mountedAdZones).forEach(function (k) { delete mountedAdZones[k]; });
        mountAllAdsenseZones(cfg);
        closeAdMonetizeModal();
        showToast('Đã lưu cấu hình khung quảng cáo!');
      });
    }

    // Action Grid Buttons
    const btnGridDay = document.getElementById('btnGridDayPunch');
    if (btnGridDay) btnGridDay.addEventListener('click', function () { openDayEditorModal(getEditableDefaultDayForMonth(state.activeMonth)); });
    const btnGridAdv = document.getElementById('btnGridAdvance');
    if (btnGridAdv) {
      btnGridAdv.addEventListener('click', function () {
        openDayEditorModal(getEditableDefaultDayForMonth(state.activeMonth));
        const advInp = document.getElementById('dayEditorAdvanceInput');
        if (advInp) advInp.focus();
      });
    }
    const btnGridAllow = document.getElementById('btnGridAllowance');
    if (btnGridAllow) {
      btnGridAllow.addEventListener('click', function () {
        openDayEditorModal(getEditableDefaultDayForMonth(state.activeMonth));
        const allowInp = document.getElementById('dayEditorAllowanceInput');
        if (allowInp) allowInp.focus();
      });
    }
    const btnViewPayslip = document.getElementById('btnViewCurrentPayslip');
    if (btnViewPayslip) btnViewPayslip.addEventListener('click', function () { openPayslipModal(state.activeEmployeeId); });

    // Bottom Nav
    const navCheckin = document.getElementById('navBtnCheckin');
    if (navCheckin) navCheckin.addEventListener('click', function () { switchMainTab('checkin'); });
    const navEmp = document.getElementById('navBtnEmployees');
    if (navEmp) navEmp.addEventListener('click', function () { switchMainTab('employees'); });
    const navTime = document.getElementById('navBtnTimesheet');
    if (navTime) navTime.addEventListener('click', function () { switchMainTab('timesheet'); });
    const navPay = document.getElementById('navBtnPayroll');
    if (navPay) navPay.addEventListener('click', function () { switchMainTab('payroll'); });

    const selActiveEmp = document.getElementById('selectActiveEmployee');
    if (selActiveEmp) {
      selActiveEmp.addEventListener('change', function (e) {
        state.activeEmployeeId = e.target.value;
        saveState();
        renderAll();
      });
    }
    const selShiftEl = document.getElementById('selectShift');
    if (selShiftEl) {
      selShiftEl.addEventListener('change', function (e) {
        state.selectedShift = e.target.value;
        saveState();
      });
    }
    const btnMainPunch = document.getElementById('btnMainPunch');
    if (btnMainPunch) btnMainPunch.addEventListener('click', handlePunchAction);

    // Leave Modal
    const modalLeave = document.getElementById('modalLeave');
    function openLeaveModalWithType(typeStr) {
      if (!modalLeave) return;
      if (state.employees.length === 0) {
        openAddStudentModal();
        showToast('Hãy thêm sinh viên trước!', true);
        return;
      }
      const lEmpSel = document.getElementById('leaveEmpSelect');
      if (lEmpSel) lEmpSel.value = state.activeEmployeeId;
      const lTypeSel = document.getElementById('leaveTypeSelect');
      if (lTypeSel) lTypeSel.value = typeStr;
      const lDateInp = document.getElementById('leaveDateInput');
      if (lDateInp) lDateInp.value = getTodayString();
      modalLeave.classList.remove('hidden');
      modalLeave.classList.add('flex');
    }
    const btnQL = document.getElementById('btnQuickLeave');
    if (btnQL) btnQL.addEventListener('click', function () { openLeaveModalWithType('Xin nghỉ ca (Bận lịch học/thi)'); });
    const btnQO = document.getElementById('btnQuickOvertime');
    if (btnQO) btnQO.addEventListener('click', function () { openLeaveModalWithType('Đăng ký Tăng ca (OT)'); });
    const btnNewL = document.getElementById('btnNewLeaveRequest');
    if (btnNewL) btnNewL.addEventListener('click', function () { openLeaveModalWithType('Xin nghỉ ca (Bận lịch học/thi)'); });
    const btnCloseL = document.getElementById('btnCloseLeaveModal');
    if (btnCloseL && modalLeave) btnCloseL.addEventListener('click', function () { modalLeave.classList.add('hidden'); modalLeave.classList.remove('flex'); });
    const btnCancelL = document.getElementById('btnCancelLeaveModal');
    if (btnCancelL && modalLeave) btnCancelL.addEventListener('click', function () { modalLeave.classList.add('hidden'); modalLeave.classList.remove('flex'); });

    const formLeave = document.getElementById('formLeave');
    if (formLeave && modalLeave) {
      formLeave.addEventListener('submit', function (e) {
        e.preventDefault();
        const empId = document.getElementById('leaveEmpSelect').value;
        const type = document.getElementById('leaveTypeSelect').value;
        const date = document.getElementById('leaveDateInput').value;
        const otHours = Number(document.getElementById('leaveOtHoursInput').value || 0);
        const reason = document.getElementById('leaveReasonInput').value.trim();
        state.leaves.unshift({ id: 'REQ' + Date.now(), empId: empId, type: type, date: date, otHours: otHours, reason: reason, status: 'Chờ duyệt' });
        saveState();
        document.getElementById('leaveReasonInput').value = '';
        modalLeave.classList.add('hidden');
        modalLeave.classList.remove('flex');
        renderAll();
        showToast('Đã lưu đơn báo nghỉ/đổi ca!');
      });
    }

    // Employee search & filter
    const inpSearchEmp = document.getElementById('inputSearchEmployee');
    if (inpSearchEmp) inpSearchEmp.addEventListener('input', renderEmployeesTab);
    const selFilterDept = document.getElementById('selectFilterDept');
    if (selFilterDept) selFilterDept.addEventListener('change', renderEmployeesTab);

    // Add / Edit Employee Modal
    const modalEmp = document.getElementById('modalEmployee');
    const btnOpenAddEmp = document.getElementById('btnOpenAddEmployee');
    if (btnOpenAddEmp) btnOpenAddEmp.addEventListener('click', openAddStudentModal);
    function closeEmpModal() {
      if (!modalEmp) return;
      modalEmp.classList.add('hidden');
      modalEmp.classList.remove('flex');
    }
    const btnCloseEmp = document.getElementById('btnCloseEmployeeModal');
    if (btnCloseEmp) btnCloseEmp.addEventListener('click', closeEmpModal);
    const btnCancelEmp = document.getElementById('btnCancelEmployeeModal');
    if (btnCancelEmp) btnCancelEmp.addEventListener('click', closeEmpModal);

    const formEmp = document.getElementById('formEmployee');
    if (formEmp) {
      formEmp.addEventListener('submit', function (e) {
        e.preventDefault();
        const editId = document.getElementById('empEditId').value;
        const name = document.getElementById('empNameInput').value.trim();
        const dept = document.getElementById('empDeptInput').value;
        const role = document.getElementById('empRoleInput').value.trim() || 'Ca 6 tiếng';
        const phone = document.getElementById('empPhoneInput').value.trim();
        const rawRate = Number(document.getElementById('empRateInput').value || 0);
        if (rawRate < 0 || rawRate > 100000) {
          showToast('Mức lương/giờ phải từ 0 đến 100.000 ₫!', true);
          return;
        }
        const dailyRate = clampShiftRate(rawRate);
        const baseDays = Number(document.getElementById('empBaseDaysInput').value || 0);
        const allowance = Number(document.getElementById('empAllowanceInput').value || 0);

        if (editId) {
          const target = getEmployeeById(editId);
          if (target) {
            target.name = name; target.dept = dept; target.role = role; target.phone = phone;
            target.dailyRate = dailyRate; target.baseDays = baseDays; target.allowance = allowance;
            showToast('Đã cập nhật: ' + name);
          }
        } else {
          const newId = 'SV' + Date.now();
          state.employees.push({
            id: newId, name: name, dept: dept, role: role, phone: phone,
            dailyRate: dailyRate, baseDays: baseDays, totalWorkHours: 0, otHours: 0,
            lateCount: 0, allowance: allowance, advance: 0, monthlyData: {}
          });
          state.activeEmployeeId = newId;
          showToast('Đã thêm sinh viên: ' + name);
        }
        saveState();
        closeEmpModal();
        renderAll();
      });
    }

    const empGrid = document.getElementById('employeeGrid');
    if (empGrid) {
      empGrid.addEventListener('click', function (e) {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-action');
        const id = btn.getAttribute('data-id');
        const emp = getEmployeeById(id);
        if (!emp) return;

        if (action === 'quick-punch-emp') {
          const curYm = getCurrentYearMonth();
          const todayNum = getRealTodayParts().day;
          const hrs = Number(state.defaultShiftHours || 6);
          state.activeMonth = curYm;
          const cal = getEmpCalendarForMonth(emp, curYm);
          cal[todayNum] = {
            status: 'full', shiftName: 'Ca A', shiftHours: hrs, totalHours: hrs, isDirectTotal: true,
            calcType: 'per_hour', shiftRate: clampShiftRate(emp.dailyRate), ot: 0, advance: 0, allowance: 0, note: 'Chấm công nhanh'
          };
          syncEmployeeStatsFromCalendar(emp, curYm);
          state.activeEmployeeId = emp.id;
          saveState();
          renderAll();
          showToast('Đã chấm công hôm nay (' + hrs + 'h) cho ' + emp.name + '!');
          showInterstitialAd();
        } else if (action === 'view-payslip-emp') {
          openPayslipModal(emp.id);
        } else if (action === 'switch-checkin') {
          state.activeEmployeeId = emp.id;
          saveState();
          window.location.href = './index.html?emp=' + encodeURIComponent(emp.id);
        } else if (action === 'edit-emp' && modalEmp) {
          document.getElementById('modalEmployeeTitle').textContent = 'Sửa thông tin sinh viên';
          document.getElementById('empEditId').value = emp.id;
          document.getElementById('empNameInput').value = emp.name;
          document.getElementById('empDeptInput').value = emp.dept;
          document.getElementById('empRoleInput').value = emp.role;
          document.getElementById('empPhoneInput').value = emp.phone;
          document.getElementById('empRateInput').value = clampShiftRate(emp.dailyRate);
          document.getElementById('empBaseDaysInput').value = emp.baseDays;
          document.getElementById('empAllowanceInput').value = emp.allowance;
          modalEmp.classList.remove('hidden');
          modalEmp.classList.add('flex');
        } else if (action === 'delete-emp') {
          const calc = computeEmployeePayroll(emp, state.activeMonth);
          openConfirmDeleteModal({
            title: 'Xóa sinh viên: ' + emp.name + '?',
            subtitle: 'Cảnh báo mất dữ liệu chấm công cá nhân',
            message: 'Bạn có chắc chắn muốn xóa sinh viên "' + emp.name + '" cùng toàn bộ lịch chấm công và bảng lương của bạn này không?',
            stats: 'Đang có: ' + emp.baseDays + ' ca (' + (emp.totalWorkHours || 0) + 'h) • Lương tháng: ' + formatCurrency(calc.netPay),
            confirmText: 'Xóa sinh viên',
            onConfirm: function () {
              state.employees = state.employees.filter(function (item) { return item.id !== id; });
              state.activeEmployeeId = state.employees.length > 0 ? state.employees[0].id : '';
              saveState();
              renderAll();
              showToast('Đã xóa ' + emp.name);
            }
          });
        }
      });
    }

    // Timesheet Sub-tabs
    const subLogs = document.getElementById('subViewLogs');
    const subLeaves = document.getElementById('subViewLeaves');
    const subTasks = document.getElementById('subViewTasks');
    const btnSubLogs = document.getElementById('btnSubTabLogs');
    const btnSubLeaves = document.getElementById('btnSubTabLeaves');
    const btnSubTasks = document.getElementById('btnSubTabTasks');

    if (btnSubLogs && btnSubLeaves && btnSubTasks && subLogs && subLeaves && subTasks) {
      function activateSubTab(tab) {
        subLogs.classList.toggle('hidden', tab !== 'logs');
        subLeaves.classList.toggle('hidden', tab !== 'leaves');
        subTasks.classList.toggle('hidden', tab !== 'tasks');
        btnSubLogs.className = tab === 'logs' ? 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 text-white transition' : 'px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition';
        btnSubLeaves.className = tab === 'leaves' ? 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 text-white transition flex items-center gap-1' : 'px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition flex items-center gap-1';
        btnSubTasks.className = tab === 'tasks' ? 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 text-white transition' : 'px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition';
      }
      btnSubLogs.addEventListener('click', function () { activateSubTab('logs'); });
      btnSubLeaves.addEventListener('click', function () { activateSubTab('leaves'); });
      btnSubTasks.addEventListener('click', function () { activateSubTab('tasks'); });
      if (window.location.hash === '#leaves') activateSubTab('leaves');
      else if (window.location.hash === '#tasks') activateSubTab('tasks');
    }

    const btnAddTask = document.getElementById('btnAddShiftTask');
    if (btnAddTask) {
      btnAddTask.addEventListener('click', function () {
        const input = document.getElementById('inputNewTaskTitle');
        const title = (input.value || '').trim();
        if (!title) return;
        if (!state.shiftTasks) state.shiftTasks = [];
        state.shiftTasks.unshift({ id: 'TSK' + Date.now(), title: title, shift: state.selectedShift, done: false });
        input.value = '';
        saveState();
        renderTimesheetTab();
        showToast('Đã thêm ghi chú công việc!');
      });
    }

    const shiftTasksEl = document.getElementById('shiftTasksList');
    if (shiftTasksEl) {
      shiftTasksEl.addEventListener('change', function (e) {
        const cb = e.target.closest('input[data-task-id]');
        if (!cb) return;
        const id = cb.getAttribute('data-task-id');
        const task = (state.shiftTasks || []).find(function (t) { return t.id === id; });
        if (task) {
          task.done = cb.checked;
          saveState();
          renderTimesheetTab();
        }
      });
    }

    const filterLogEl = document.getElementById('filterLogStatus');
    if (filterLogEl) filterLogEl.addEventListener('change', renderTimesheetTab);

    // Manual Attendance Modal
    const modalManual = document.getElementById('modalManualLog');
    const btnOpenManual = document.getElementById('btnOpenManualLog');
    if (btnOpenManual && modalManual) {
      btnOpenManual.addEventListener('click', function () {
        if (state.employees.length === 0) {
          openAddStudentModal();
          showToast('Hãy thêm sinh viên trước!', true);
          return;
        }
        document.getElementById('manualDateInput').value = getTodayString();
        modalManual.classList.remove('hidden');
        modalManual.classList.add('flex');
      });
    }
    const btnCloseMan = document.getElementById('btnCloseManualLogModal');
    if (btnCloseMan && modalManual) btnCloseMan.addEventListener('click', function () { modalManual.classList.add('hidden'); modalManual.classList.remove('flex'); });
    const btnCancelMan = document.getElementById('btnCancelManualLogModal');
    if (btnCancelMan && modalManual) btnCancelMan.addEventListener('click', function () { modalManual.classList.add('hidden'); modalManual.classList.remove('flex'); });
    const formMan = document.getElementById('formManualLog');
    if (formMan && modalManual) {
      formMan.addEventListener('submit', function (e) {
        e.preventDefault();
        const empId = document.getElementById('manualEmpSelect').value;
        const date = document.getElementById('manualDateInput').value;
        const inTime = document.getElementById('manualInInput').value;
        const outTime = document.getElementById('manualOutInput').value;
        const status = document.getElementById('manualStatusSelect').value;
        const hours = calculateHoursBetween(inTime, outTime);
        state.logs.unshift({
          id: 'LOG' + Date.now(), empId: empId, date: date, inTime: inTime, outTime: outTime,
          hours: hours, status: status, shift: 'Ca ' + hours + ' tiếng', location: 'Chấm công bù'
        });
        saveState();
        modalManual.classList.add('hidden');
        modalManual.classList.remove('flex');
        renderAll();
        showToast('Đã lưu chấm công bù!');
      });
    }

    const timesheetBody = document.getElementById('timesheetTableBody');
    if (timesheetBody) {
      timesheetBody.addEventListener('click', function (e) {
        const btn = e.target.closest('button[data-action="delete-log"]');
        if (!btn) return;
        const id = btn.getAttribute('data-id');
        const targetLog = (state.logs || []).find(function (l) { return l.id === id; });
        openConfirmDeleteModal({
          title: 'Xóa nhật ký chấm công?',
          subtitle: 'Xác nhận xóa lịch sử vào/ra ca',
          message: 'Bạn có chắc chắn muốn xóa dòng nhật ký chấm công ngày ' + (targetLog ? targetLog.date : '') + ' này không?',
          stats: targetLog ? ('Ca làm: ' + (targetLog.shift || '') + ' • Giờ vào/ra: ' + targetLog.inTime + ' - ' + (targetLog.outTime || '--:--')) : 'Thao tác này không thể hoàn tác.',
          confirmText: 'Xóa bản ghi',
          onConfirm: function () {
            state.logs = state.logs.filter(function (l) { return l.id !== id; });
            saveState();
            renderAll();
            showToast('Đã xóa bản ghi');
          }
        });
      });
    }

    const leaveListEl = document.getElementById('leaveRequestsContainer');
    if (leaveListEl) {
      leaveListEl.addEventListener('click', function (e) {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-action');
        const id = btn.getAttribute('data-id');
        const req = state.leaves.find(function (r) { return r.id === id; });
        if (!req) return;
        if (action === 'approve-leave') {
          req.status = 'Đã duyệt';
          saveState();
          renderAll();
          showToast('Đã duyệt đơn');
        } else if (action === 'reject-leave') {
          req.status = 'Từ chối';
          saveState();
          renderAll();
          showToast('Đã từ chối đơn', true);
        }
      });
    }

    const payrollBody = document.getElementById('payrollTableBody');
    if (payrollBody) {
      payrollBody.addEventListener('click', function (e) {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-action');
        const id = btn.getAttribute('data-id');
        const emp = getEmployeeById(id);
        if (!emp) return;

        if (action === 'bonus-emp') {
          const cal = getEmpCalendarForMonth(emp, state.activeMonth);
          const recordedDays = Object.keys(cal).map(Number).filter(function (n) { return !isNaN(n); }).sort(function (a, b) { return b - a; });
          const targetDay = (state.activeMonth === getCurrentYearMonth())
            ? getRealTodayParts().day
            : (recordedDays.length > 0 ? recordedDays[0] : 1);

          if (!cal[targetDay]) {
            const hrs = Number(state.defaultShiftHours || 6);
            cal[targetDay] = {
              status: 'full', shiftName: 'Ca A', shiftHours: hrs, totalHours: hrs, isDirectTotal: true,
              calcType: 'per_hour', shiftRate: clampShiftRate(emp.dailyRate), ot: 0, advance: 0, allowance: 20000, note: 'Thưởng thêm'
            };
          } else {
            cal[targetDay].allowance = Number(cal[targetDay].allowance || 0) + 20000;
          }
          syncEmployeeStatsFromCalendar(emp, state.activeMonth);
          saveState();
          renderPayrollTab();
          showToast('Đã cộng +20.000₫ thưởng thêm ngày ' + targetDay + ' cho ' + emp.name);
        } else if (action === 'view-payslip') {
          openPayslipModal(emp.id);
        }
      });
    }

    const modalPayslip = document.getElementById('modalPayslip');
    function closePayslip() {
      if (!modalPayslip) return;
      modalPayslip.classList.add('hidden');
      modalPayslip.classList.remove('flex');
    }
    const btnClosePay = document.getElementById('btnClosePayslipModal');
    if (btnClosePay) btnClosePay.addEventListener('click', closePayslip);
    const btnOkPay = document.getElementById('btnOkPayslipModal');
    if (btnOkPay) btnOkPay.addEventListener('click', closePayslip);
    const btnCopyPay = document.getElementById('btnCopyPayslip');
    if (btnCopyPay) {
      btnCopyPay.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(currentPayslipText).then(function () {
            showToast('Đã sao chép phiếu lương!');
          }).catch(function () {
            showToast('Đã sao chép phiếu lương!');
          });
        } else {
          try {
            const temp = document.createElement('textarea');
            temp.value = currentPayslipText;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
          } catch (err) {}
          showToast('Đã sao chép phiếu lương!');
        }
      });
    }

    const btnExpLogs = document.getElementById('btnExportLogsCsv');
    if (btnExpLogs) {
      btnExpLogs.addEventListener('click', function () {
        const rows = [['Mã SV', 'Họ tên', 'Ngày', 'Ca làm', 'Giờ vào', 'Giờ ra', 'Số giờ', 'Trạng thái']];
        state.logs.forEach(function (l) {
          const emp = getEmployeeById(l.empId);
          rows.push([l.empId, emp ? emp.name : l.empId, l.date, l.shift || '', l.inTime, l.outTime || '', l.hours, l.status]);
        });
        downloadCsv('lich-su-ca-lam-' + state.activeMonth + '.csv', rows);
      });
    }

    const btnExpPay = document.getElementById('btnExportPayrollCsv');
    if (btnExpPay) {
      btnExpPay.addEventListener('click', function () {
        const rows = [['Tháng', 'Mã SV', 'Họ tên', 'Vị trí', 'Lương/giờ (0-100k)', 'Số ca', 'Tổng số giờ', 'Phụ cấp', 'Ứng trước', 'Thực lĩnh']];
        state.employees.forEach(function (emp) {
          const calc = computeEmployeePayroll(emp, state.activeMonth);
          rows.push([
            state.activeMonth, emp.id, emp.name, emp.dept, emp.dailyRate,
            emp.baseDays, emp.totalWorkHours || 0, emp.allowance, calc.advanceAmt, calc.netPay
          ]);
        });
        downloadCsv('bang-luong-sinh-vien-' + state.activeMonth + '.csv', rows);
      });
    }
  }

  updateLiveClock();
  setInterval(updateLiveClock, 1000);
  initEvents();
  renderAll();
  if (PAGE_NAME === 'checkin') {
    loadMiniWeatherWidget();
  }
})();
