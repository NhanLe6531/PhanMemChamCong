(function () {
  const CITIES = [
    { id: 'hcm', name: 'TP. Hồ Chí Minh', lat: 10.8231, lon: 106.6297 },
    { id: 'hn', name: 'Hà Nội', lat: 21.0285, lon: 105.8542 },
    { id: 'dn', name: 'Đà Nẵng', lat: 16.0544, lon: 108.2022 },
    { id: 'ct', name: 'Cần Thơ', lat: 10.0452, lon: 105.7469 },
    { id: 'hp', name: 'Hải Phòng', lat: 20.8449, lon: 106.6881 },
    { id: 'hue', name: 'Huế', lat: 16.4637, lon: 107.5909 },
    { id: 'nt', name: 'Nha Trang', lat: 12.2388, lon: 109.1967 },
    { id: 'dl', name: 'Đà Lạt', lat: 11.9404, lon: 108.4583 },
    { id: 'vt', name: 'Vũng Tàu', lat: 10.3460, lon: 107.0843 },
    { id: 'bh', name: 'Biên Hòa', lat: 10.9574, lon: 106.8427 },
    { id: 'bd', name: 'Thủ Dầu Một', lat: 10.9804, lon: 106.6519 },
    { id: 'qn', name: 'Quy Nhơn', lat: 13.7829, lon: 109.2197 },
    { id: 'vinh', name: 'Vinh', lat: 18.6796, lon: 105.6813 },
    { id: 'bmt', name: 'Buôn Ma Thuột', lat: 12.6667, lon: 108.0500 },
    { id: 'hl', name: 'Hạ Long', lat: 20.9599, lon: 107.0425 }
  ];

  const CITY_KEY = 'chamcong_weather_city_v1';
  const CACHE_KEY = 'chamcong_weather_cache_v1';
  const PRESHIFT_KEY = 'chamcong_preshift_v1';

  const DEFAULT_PRESHIFT = {
    shiftTime: '17:00',
    leadMinutes: 30,
    reminderEnabled: true,
    notifiedDate: '',
    checklist: [
      { id: 'c1', text: 'Chìa khóa xe & Thẻ gửi xe', done: false },
      { id: 'c2', text: 'Đồng phục / Tạp dề / Thẻ nhân viên', done: false },
      { id: 'c3', text: 'Áo mưa hoặc ô gấp gọn', done: false },
      { id: 'c4', text: 'Bình nước cá nhân & Sạc dự phòng', done: false },
      { id: 'c5', text: 'Khẩu trang & Kem chống nắng', done: false }
    ]
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const box = document.getElementById('toastBox');
    const txt = document.getElementById('toastMessage');
    if (!box || !txt) return;
    txt.textContent = msg;
    box.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-2');
    box.classList.add('opacity-100', 'translate-y-0');
    clearTimeout(window.__wToast);
    window.__wToast = setTimeout(function () {
      box.classList.add('opacity-0', 'pointer-events-none', 'translate-y-2');
      box.classList.remove('opacity-100', 'translate-y-0');
    }, 2800);
  }

  function getWeatherMeta(code) {
    const c = Number(code || 0);
    if (c === 0) return { icon: '☀️', label: 'Trời quang đãng' };
    if (c <= 2) return { icon: '⛅', label: 'Ít mây, nắng nhẹ' };
    if (c === 3) return { icon: '☁️', label: 'Trời nhiều mây' };
    if (c === 45 || c === 48) return { icon: '🌫️', label: 'Có sương mù' };
    if (c >= 51 && c <= 57) return { icon: '🌦️', label: 'Mưa phùn nhẹ' };
    if (c >= 61 && c <= 67) return { icon: '🌧️', label: 'Trời có mưa' };
    if (c >= 80 && c <= 82) return { icon: '🌧️', label: 'Mưa rào rải rác' };
    if (c >= 95) return { icon: '⛈️', label: 'Có mưa dông' };
    return { icon: '🌤️', label: 'Thời tiết ổn định' };
  }

  function getSavedCity() {
    try {
      const raw = localStorage.getItem(CITY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.lat && parsed.lon) return parsed;
      }
    } catch (e) {}
    return CITIES[0];
  }

  function saveCity(city) {
    try { localStorage.setItem(CITY_KEY, JSON.stringify(city)); } catch (e) {}
  }

  function loadPreshift() {
    try {
      const raw = localStorage.getItem(PRESHIFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.checklist)) return parsed;
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_PRESHIFT));
  }

  function savePreshift(ps) {
    try { localStorage.setItem(PRESHIFT_KEY, JSON.stringify(ps)); } catch (e) {}
  }

  let preshiftState = loadPreshift();

  function buildAdvice(current, maxRainProb, maxUv) {
    const tips = [];
    const temp = Number(current.temperature_2m || 28);
    const wind = Number(current.wind_speed_10m || 0);
    const code = Number(current.weather_code || 0);

    if (code >= 51 || maxRainProb >= 40) {
      tips.push('Khả năng mưa hôm nay lên tới ' + maxRainProb + '% — nhớ mang áo mưa hoặc ô gấp và bọc chống nước cho balo/điện thoại.');
    }
    if (temp >= 33 || maxUv >= 7) {
      tips.push('Trời nắng gắt (UV ' + Math.round(maxUv) + ') — mặc áo khoác chống nắng, đeo kính râm và mang theo bình nước.');
    }
    if (temp <= 20) {
      tips.push('Thời tiết se lạnh (' + Math.round(temp) + '°C) — mặc thêm áo ấm nếu bạn đi làm ca sáng sớm hoặc ca tối.');
    }
    if (wind >= 22) {
      tips.push('Gió khá mạnh (' + Math.round(wind) + ' km/h) — chạy xe cẩn thận và đi sớm hơn 10 phút.');
    }
    if (tips.length === 0) {
      tips.push('Thời tiết hôm nay khá dễ chịu, thuận lợi cho việc di chuyển đi học và đi làm ca.');
    }
    return tips;
  }

  function renderWeatherUI(data, cityName) {
    if (!data || !data.current) return;
    const cur = data.current;
    const meta = getWeatherMeta(cur.weather_code);

    document.getElementById('weatherCityTitle').textContent = cityName || 'TP. Hồ Chí Minh';
    document.getElementById('weatherCurrentIcon').textContent = meta.icon;
    document.getElementById('weatherCurrentTemp').textContent = Math.round(cur.temperature_2m) + '°C';
    document.getElementById('weatherCurrentDesc').textContent = meta.label;
    document.getElementById('weatherFeelsLike').textContent = Math.round(cur.apparent_temperature) + '°C';
    document.getElementById('weatherHumidity').textContent = Math.round(cur.relative_humidity_2m) + '%';
    document.getElementById('weatherWind').textContent = Math.round(cur.wind_speed_10m) + ' km/h';

    // Shift-by-Shift Breakdown for Today (first 24 hours in hourly array)
    const hourly = data.hourly || {};
    const hTemps = hourly.temperature_2m || [];
    const hRain = hourly.precipitation_probability || [];
    const hCodes = hourly.weather_code || [];
    const hUv = hourly.uv_index || [];

    function summarizeWindow(label, rangeText, startHr, endHr) {
      let sumT = 0;
      let cnt = 0;
      let maxR = 0;
      let repCode = 0;
      for (let h = startHr; h <= endHr; h++) {
        if (hTemps[h] !== undefined) {
          sumT += Number(hTemps[h]);
          cnt += 1;
        }
        if (hRain[h] !== undefined && Number(hRain[h]) > maxR) {
          maxR = Number(hRain[h]);
        }
        if (hCodes[h] !== undefined && Number(hCodes[h]) > repCode) {
          repCode = Number(hCodes[h]);
        }
      }
      const avgT = cnt > 0 ? Math.round(sumT / cnt) : Math.round(cur.temperature_2m);
      const m = getWeatherMeta(repCode);
      return (
        '<div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-center space-y-1">' +
          '<p class="text-xs font-extrabold text-slate-800">' + label + '</p>' +
          '<p class="text-[10px] text-slate-400">' + rangeText + '</p>' +
          '<p class="text-2xl py-0.5">' + m.icon + '</p>' +
          '<p class="text-sm font-extrabold text-slate-900 tabular-nums">' + avgT + '°C</p>' +
          '<p class="text-[11px] font-semibold ' + (maxR >= 40 ? 'text-blue-600' : 'text-slate-500') + '">Mưa: ' + maxR + '%</p>' +
        '</div>'
      );
    }

    const shiftBox = document.getElementById('weatherShiftCards');
    if (shiftBox) {
      shiftBox.innerHTML =
        summarizeWindow('Ca Sáng', '06:00 – 12:00', 6, 12) +
        summarizeWindow('Ca Chiều', '12:00 – 18:00', 12, 18) +
        summarizeWindow('Ca Tối', '18:00 – 23:00', 18, 23);
    }

    // Smart Advice
    let maxRainToday = 0;
    let maxUvToday = 0;
    for (let i = 0; i < 24; i++) {
      if (hRain[i] !== undefined && Number(hRain[i]) > maxRainToday) maxRainToday = Number(hRain[i]);
      if (hUv[i] !== undefined && Number(hUv[i]) > maxUvToday) maxUvToday = Number(hUv[i]);
    }
    const adviceList = buildAdvice(cur, maxRainToday, maxUvToday);
    const adviceEl = document.getElementById('weatherAdviceList');
    if (adviceEl) {
      adviceEl.innerHTML = adviceList.map(function (t) {
        return '<li class="text-xs text-slate-700 leading-relaxed">• ' + escapeHtml(t) + '</li>';
      }).join('');
    }

    // 7-Day Forecast
    const daily = data.daily || {};
    const dDates = daily.time || [];
    const dMax = daily.temperature_2m_max || [];
    const dMin = daily.temperature_2m_min || [];
    const dRain = daily.precipitation_probability_max || [];
    const dCodes = daily.weather_code || [];
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const sevenEl = document.getElementById('weatherSevenDays');
    if (sevenEl && dDates.length > 0) {
      sevenEl.innerHTML = dDates.map(function (dt, idx) {
        const dObj = new Date(dt + 'T00:00:00');
        const label = idx === 0 ? 'Hôm nay' : dayNames[dObj.getDay()] + ' (' + dObj.getDate() + '/' + (dObj.getMonth() + 1) + ')';
        const m = getWeatherMeta(dCodes[idx]);
        return (
          '<div class="flex items-center justify-between py-2 px-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">' +
            '<span class="font-bold text-slate-800 w-24 shrink-0">' + escapeHtml(label) + '</span>' +
            '<span class="flex items-center gap-1.5 text-slate-600"><span>' + m.icon + '</span><span class="hidden sm:inline">' + escapeHtml(m.label) + '</span></span>' +
            '<span class="text-blue-600 font-semibold tabular-nums">💧 ' + Number(dRain[idx] || 0) + '%</span>' +
            '<span class="font-extrabold text-slate-900 tabular-nums">' + Math.round(dMin[idx] || 0) + '° / ' + Math.round(dMax[idx] || 0) + '°</span>' +
          '</div>'
        );
      }).join('');
    }
  }

  function fetchWeatherForCity(city, forceRefresh) {
    if (!forceRefresh) {
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) {
          const cached = JSON.parse(raw);
          if (cached && cached.cityName === city.name && cached.data && (Date.now() - cached.ts < 20 * 60 * 1000)) {
            renderWeatherUI(cached.data, city.name);
            return;
          }
        }
      } catch (e) {}
    }

    const statusEl = document.getElementById('weatherStatusBadge');
    if (statusEl) statusEl.textContent = 'Đang cập nhật...';

    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + city.lat + '&longitude=' + city.lon +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m' +
      '&hourly=temperature_2m,precipitation_probability,weather_code,uv_index' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=Asia%2FHo_Chi_Minh&forecast_days=7';

    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        renderWeatherUI(data, city.name);
        if (statusEl) statusEl.textContent = 'Cập nhật trực tiếp';
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), cityName: city.name, data: data }));
        } catch (e) {}
      })
      .catch(function () {
        if (statusEl) statusEl.textContent = 'Không có mạng';
        showToast('Không thể tải dữ liệu thời tiết lúc này');
      });
  }

  function updateReminderCountdown() {
    const countdownEl = document.getElementById('reminderCountdownText');
    if (!countdownEl) return;
    if (!preshiftState.reminderEnabled || !preshiftState.shiftTime) {
      countdownEl.textContent = 'Đang tắt nhắc nhở';
      return;
    }

    const now = new Date();
    const parts = preshiftState.shiftTime.split(':').map(Number);
    const shiftDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parts[0] || 17, parts[1] || 0, 0);
    const leadMs = Number(preshiftState.leadMinutes || 30) * 60 * 1000;
    const remindAt = new Date(shiftDate.getTime() - leadMs);

    if (now > shiftDate) {
      shiftDate.setDate(shiftDate.getDate() + 1);
      remindAt.setDate(remindAt.getDate() + 1);
    }

    const diffToShiftMs = shiftDate.getTime() - now.getTime();
    const diffToRemindMs = remindAt.getTime() - now.getTime();

    const hrs = Math.floor(diffToShiftMs / 3600000);
    const mins = Math.floor((diffToShiftMs % 3600000) / 60000);
    countdownEl.textContent = 'Còn ' + hrs + ' giờ ' + mins + ' phút đến giờ vào ca (' + preshiftState.shiftTime + ')';

    const todayKey = now.toISOString().slice(0, 10) + '_' + preshiftState.shiftTime;
    if (diffToRemindMs <= 0 && diffToShiftMs > 0 && preshiftState.notifiedDate !== todayKey) {
      preshiftState.notifiedDate = todayKey;
      savePreshift(preshiftState);
      showToast('⏰ Sắp đến giờ đi làm (' + preshiftState.shiftTime + ')! Kiểm tra đồ dùng & áo mưa nhé!');
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('Nhắc nhở đi làm — Chấm Công SV', {
            body: 'Còn khoảng ' + Math.max(1, Math.round(diffToShiftMs / 60000)) + ' phút nữa đến ca ' + preshiftState.shiftTime + '. Kiểm tra đồ dùng trước khi ra khỏi nhà!'
          });
        } catch (e) {}
      }
    }
  }

  function renderChecklist() {
    const listEl = document.getElementById('preshiftChecklist');
    if (!listEl) return;
    listEl.innerHTML = preshiftState.checklist.map(function (item) {
      return (
        '<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">' +
          '<label class="flex items-center gap-2.5 text-xs cursor-pointer flex-1">' +
            '<input type="checkbox" data-check-id="' + escapeHtml(item.id) + '" ' + (item.done ? 'checked' : '') + ' class="w-4 h-4 accent-blue-600 rounded" />' +
            '<span class="' + (item.done ? 'line-through text-slate-400' : 'font-semibold text-slate-800') + '">' + escapeHtml(item.text) + '</span>' +
          '</label>' +
          '<button type="button" data-del-check="' + escapeHtml(item.id) + '" class="text-slate-300 hover:text-rose-500 text-xs font-bold px-1" title="Xóa">✕</button>' +
        '</div>'
      );
    }).join('');
  }

  function init() {
    const citySel = document.getElementById('selectWeatherCity');
    const savedCity = getSavedCity();
    if (citySel) {
      citySel.innerHTML = CITIES.map(function (c) {
        return '<option value="' + c.id + '">' + escapeHtml(c.name) + '</option>';
      }).join('');
      const matched = CITIES.find(function (c) { return c.id === savedCity.id; });
      if (matched) citySel.value = matched.id;

      citySel.addEventListener('change', function () {
        const chosen = CITIES.find(function (c) { return c.id === citySel.value; }) || CITIES[0];
        saveCity(chosen);
        fetchWeatherForCity(chosen, true);
      });
    }

    const btnGps = document.getElementById('btnUseGpsWeather');
    if (btnGps) {
      btnGps.addEventListener('click', function () {
        if (!navigator.geolocation) {
          showToast('Trình duyệt không hỗ trợ định vị GPS');
          return;
        }
        btnGps.textContent = 'Đang định vị...';
        navigator.geolocation.getCurrentPosition(
          function (pos) {
            btnGps.textContent = 'Vị trí hiện tại';
            const gpsCity = {
              id: 'gps',
              name: 'Vị trí của bạn',
              lat: Number(pos.coords.latitude.toFixed(4)),
              lon: Number(pos.coords.longitude.toFixed(4))
            };
            saveCity(gpsCity);
            fetchWeatherForCity(gpsCity, true);
            showToast('Đã cập nhật thời tiết theo vị trí GPS!');
          },
          function () {
            btnGps.textContent = 'Vị trí hiện tại';
            showToast('Không thể lấy quyền vị trí GPS. Hãy chọn thành phố!');
          },
          { timeout: 8000 }
        );
      });
    }

    const btnRefresh = document.getElementById('btnRefreshWeather');
    if (btnRefresh) {
      btnRefresh.addEventListener('click', function () {
        fetchWeatherForCity(getSavedCity(), true);
        showToast('Đang làm mới dự báo thời tiết...');
      });
    }

    // Pre-shift Reminder Controls
    const shiftTimeInp = document.getElementById('inputShiftStartTime');
    const leadSel = document.getElementById('selectReminderLead');
    const toggleRem = document.getElementById('toggleShiftReminder');
    if (shiftTimeInp) {
      shiftTimeInp.value = preshiftState.shiftTime || '17:00';
      shiftTimeInp.addEventListener('change', function () {
        preshiftState.shiftTime = shiftTimeInp.value || '17:00';
        preshiftState.notifiedDate = '';
        savePreshift(preshiftState);
        updateReminderCountdown();
      });
    }
    if (leadSel) {
      leadSel.value = String(preshiftState.leadMinutes || 30);
      leadSel.addEventListener('change', function () {
        preshiftState.leadMinutes = Number(leadSel.value || 30);
        preshiftState.notifiedDate = '';
        savePreshift(preshiftState);
        updateReminderCountdown();
      });
    }
    if (toggleRem) {
      toggleRem.checked = Boolean(preshiftState.reminderEnabled);
      toggleRem.addEventListener('change', function () {
        preshiftState.reminderEnabled = toggleRem.checked;
        savePreshift(preshiftState);
        updateReminderCountdown();
        if (toggleRem.checked && 'Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission().catch(function () {});
        }
        showToast(toggleRem.checked ? 'Đã bật nhắc nhở trước giờ làm!' : 'Đã tắt nhắc nhở');
      });
    }

    // Checklist Controls
    const checklistEl = document.getElementById('preshiftChecklist');
    if (checklistEl) {
      checklistEl.addEventListener('change', function (e) {
        const cb = e.target.closest('input[data-check-id]');
        if (!cb) return;
        const item = preshiftState.checklist.find(function (i) { return i.id === cb.getAttribute('data-check-id'); });
        if (item) {
          item.done = cb.checked;
          savePreshift(preshiftState);
          renderChecklist();
        }
      });
      checklistEl.addEventListener('click', function (e) {
        const del = e.target.closest('button[data-del-check]');
        if (!del) return;
        const id = del.getAttribute('data-del-check');
        preshiftState.checklist = preshiftState.checklist.filter(function (i) { return i.id !== id; });
        savePreshift(preshiftState);
        renderChecklist();
      });
    }

    const btnAddCheck = document.getElementById('btnAddChecklistItem');
    const inpAddCheck = document.getElementById('inputNewChecklistItem');
    if (btnAddCheck && inpAddCheck) {
      btnAddCheck.addEventListener('click', function () {
        const txt = (inpAddCheck.value || '').trim();
        if (!txt) return;
        preshiftState.checklist.push({ id: 'c' + Date.now(), text: txt, done: false });
        inpAddCheck.value = '';
        savePreshift(preshiftState);
        renderChecklist();
      });
    }

    const btnResetCheck = document.getElementById('btnResetChecklist');
    if (btnResetCheck) {
      btnResetCheck.addEventListener('click', function () {
        preshiftState.checklist.forEach(function (i) { i.done = false; });
        savePreshift(preshiftState);
        renderChecklist();
        showToast('Đã đặt lại danh sách chuẩn bị cho ca mới!');
      });
    }

    renderChecklist();
    updateReminderCountdown();
    setInterval(updateReminderCountdown, 15000);
    fetchWeatherForCity(savedCity, false);
  }

  init();
})();
