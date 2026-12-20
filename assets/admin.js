const LOCAL_ANALYTICS_KEY = 'chamcong_local_analytics_v1';
const OVERRIDE_KEY = 'chamcong_analytics_override_v1';
const ONLINE_WINDOW_MS = 150000;

let isLocalMode = false;
let fbAuth = null;
let fbDb = null;
let fbMod = null;
let unsubPresence = null;
let unsubSessions = null;
let livePresenceMap = {};
let sessionsByDayMap = {};
let toastTimer = null;

function el(id) {
  return document.getElementById(id);
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg) {
  const toast = el('adminToast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 2600);
}

function getConfig() {
  if (typeof window.getChamCongAnalyticsConfig === 'function') {
    return window.getChamCongAnalyticsConfig();
  }
  return window.CHAMCONG_ANALYTICS_CONFIG || { ga4MeasurementId: '', firebase: {} };
}

function hasFirebaseConfig(cfg) {
  const fb = (cfg && cfg.firebase) || {};
  return Boolean(fb.apiKey && fb.authDomain && fb.databaseURL && fb.projectId);
}

function getDayKey(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (s < 60) return `${s} giây`;
  const m = Math.floor(s / 60);
  const remS = s % 60;
  if (m < 60) return remS ? `${m}p ${remS}s` : `${m} phút`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return `${h}g ${String(remM).padStart(2, '0')}p`;
}

function formatRelativeSeconds(ts) {
  const diff = Math.max(0, Math.round((Date.now() - (Number(ts) || 0)) / 1000));
  if (diff < 5) return 'vừa xong';
  if (diff < 60) return `${diff} giây trước`;
  return `${Math.floor(diff / 60)} phút trước`;
}

function showLoginError(msg) {
  const box = el('adminLoginError');
  if (!box) return;
  if (!msg) {
    box.classList.add('hidden');
    box.textContent = '';
    return;
  }
  box.textContent = msg;
  box.classList.remove('hidden');
}

function showDashboardView(mode, userEmail) {
  const loginScreen = el('adminLoginScreen');
  const dashScreen = el('adminDashboardScreen');
  const badge = el('adminModeBadge');
  const emailEl = el('adminUserEmail');

  if (loginScreen) loginScreen.classList.add('hidden');
  if (dashScreen) dashScreen.classList.remove('hidden');

  if (badge) {
    if (mode === 'firebase') {
      badge.textContent = '🟢 Firebase Realtime';
      badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200';
    } else {
      badge.textContent = '🟡 Chế độ cục bộ';
      badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200';
    }
  }
  if (emailEl) {
    emailEl.textContent = mode === 'firebase'
      ? `Admin: ${userEmail || ''}`
      : 'Dữ liệu thử nghiệm trên trình duyệt này';
  }
}

function showLoginView() {
  const loginScreen = el('adminLoginScreen');
  const dashScreen = el('adminDashboardScreen');
  if (dashScreen) dashScreen.classList.add('hidden');
  if (loginScreen) loginScreen.classList.remove('hidden');
}

function renderDashboard() {
  const now = Date.now();
  const todayKey = getDayKey(0);

  // 1. Online now (active within 65s)
  const activeUsers = Object.keys(livePresenceMap || {})
    .map((id) => ({ id, ...(livePresenceMap[id] || {}) }))
    .filter((u) => now - (Number(u.lastSeen) || 0) <= ONLINE_WINDOW_MS)
    .sort((a, b) => (Number(b.lastSeen) || 0) - (Number(a.lastSeen) || 0));

  const onlineEl = el('kpiOnlineNow');
  if (onlineEl) onlineEl.textContent = String(activeUsers.length);

  // 2. Today KPIs
  const todaySessionsObj = (sessionsByDayMap && sessionsByDayMap[todayKey]) || {};
  const todaySessions = Object.values(todaySessionsObj);
  const todayCount = todaySessions.length;
  const totalSecToday = todaySessions.reduce((sum, s) => sum + (Number(s && s.durationSec) || 0), 0);
  const avgSecToday = todayCount ? Math.round(totalSecToday / todayCount) : 0;

  let mobileCount = 0;
  let desktopCount = 0;
  todaySessions.forEach((s) => {
    if (s && s.device === 'mobile') mobileCount += 1;
    else desktopCount += 1;
  });
  const mobilePct = todayCount ? Math.round((mobileCount / todayCount) * 100) : 0;
  const desktopPct = todayCount ? 100 - mobilePct : 0;

  if (el('kpiTodaySessions')) el('kpiTodaySessions').textContent = String(todayCount);
  if (el('kpiAvgDuration')) el('kpiAvgDuration').textContent = formatDuration(avgSecToday);
  if (el('kpiDeviceSplit')) el('kpiDeviceSplit').textContent = `${mobilePct}% / ${desktopPct}%`;

  // 3. Live Users List
  const liveListEl = el('liveUsersList');
  if (liveListEl) {
    if (!activeUsers.length) {
      liveListEl.innerHTML = '<p class="text-xs text-slate-500 py-6 text-center">Hiện chưa có ai đang mở app.</p>';
    } else {
      liveListEl.innerHTML = activeUsers
        .map((u) => {
          const devBadge = u.device === 'mobile'
            ? '<span class="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-semibold">📱 Di động</span>'
            : '<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">💻 Máy tính</span>';
          const stateBadge = u.state === 'background'
            ? '<span class="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-semibold">🟡 Treo tab</span>'
            : '<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">🟢 Đang xem</span>';
          const shortId = escapeHtml((u.id || '').slice(0, 10));
          return `
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-100 bg-slate-50/70">
              <div class="min-w-0">
                <p class="text-xs font-bold text-slate-800 truncate">${escapeHtml(u.page || '/')}</p>
                <p class="text-[11px] text-slate-500 mt-0.5">ID: ${shortId} • ${formatRelativeSeconds(u.lastSeen)}</p>
              </div>
              <div class="flex flex-col items-end gap-1 shrink-0">
                <div class="flex items-center gap-1">${stateBadge}${devBadge}</div>
                <span class="text-[11px] font-bold text-emerald-600 tabular-nums">${formatDuration(u.durationSec)}</span>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  // 4. Top Pages
  const rangeSelect = el('selectRangeDays');
  const rangeDays = Number(rangeSelect ? rangeSelect.value : 7) || 7;
  const pageStats = {};

  for (let i = 0; i < rangeDays; i++) {
    const dk = getDayKey(-i);
    const dayObj = (sessionsByDayMap && sessionsByDayMap[dk]) || {};
    Object.values(dayObj).forEach((s) => {
      if (!s) return;
      const p = s.page || '/';
      if (!pageStats[p]) pageStats[p] = { page: p, count: 0, totalSec: 0 };
      pageStats[p].count += 1;
      pageStats[p].totalSec += Number(s.durationSec) || 0;
    });
  }

  const sortedPages = Object.values(pageStats).sort((a, b) => b.count - a.count);
  const maxPageCount = sortedPages.length ? sortedPages[0].count : 1;
  const topPagesEl = el('topPagesList');

  if (topPagesEl) {
    if (!sortedPages.length) {
      topPagesEl.innerHTML = '<p class="text-xs text-slate-500 py-6 text-center">Chưa có dữ liệu trang trong khoảng thời gian này.</p>';
    } else {
      topPagesEl.innerHTML = sortedPages
        .slice(0, 10)
        .map((item) => {
          const pct = Math.max(6, Math.round((item.count / maxPageCount) * 100));
          const avg = item.count ? Math.round(item.totalSec / item.count) : 0;
          return `
            <div class="space-y-1">
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="font-semibold text-slate-800 truncate">${escapeHtml(item.page)}</span>
                <span class="text-slate-500 shrink-0 tabular-nums"><strong>${item.count}</strong> lượt • TB <strong>${formatDuration(avg)}</strong></span>
              </div>
              <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full rounded-full bg-blue-600" style="width: ${pct}%"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  // 5. 7-Day Trend
  const trendEl = el('dailyTrendChart');
  if (trendEl) {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const dk = getDayKey(-i);
      const dayObj = (sessionsByDayMap && sessionsByDayMap[dk]) || {};
      const list = Object.values(dayObj);
      const total = list.reduce((sum, s) => sum + (Number(s && s.durationSec) || 0), 0);
      days.push({
        key: dk.slice(5),
        count: list.length,
        avgSec: list.length ? Math.round(total / list.length) : 0
      });
    }
    const maxDay = Math.max(1, ...days.map((d) => d.count));

    trendEl.innerHTML = days
      .map((d) => {
        const barH = d.count ? Math.max(14, Math.round((d.count / maxDay) * 100)) : 4;
        return `
          <div class="flex flex-col items-center gap-1.5 text-center">
            <span class="text-[10px] font-bold text-slate-700 tabular-nums">${d.count}</span>
            <div class="w-full max-w-[36px] h-24 bg-slate-100 rounded-lg flex items-end justify-center overflow-hidden p-0.5">
              <div class="w-full rounded-md bg-indigo-600 transition-all" style="height: ${barH}%"></div>
            </div>
            <span class="text-[10px] font-semibold text-slate-500">${escapeHtml(d.key)}</span>
            <span class="text-[9px] text-slate-400">${d.count ? formatDuration(d.avgSec) : '—'}</span>
          </div>
        `;
      })
      .join('');
  }
}

function loadLocalAnalytics() {
  try {
    const raw = localStorage.getItem(LOCAL_ANALYTICS_KEY);
    const store = raw ? JSON.parse(raw) : { presence: {}, days: {} };
    livePresenceMap = store.presence || {};
    sessionsByDayMap = store.days || {};
  } catch (_) {
    livePresenceMap = {};
    sessionsByDayMap = {};
  }
  renderDashboard();
}

function detachFirebaseListeners() {
  if (typeof unsubPresence === 'function') {
    unsubPresence();
    unsubPresence = null;
  }
  if (typeof unsubSessions === 'function') {
    unsubSessions();
    unsubSessions = null;
  }
}

function attachFirebaseListeners() {
  if (!fbDb || !fbMod) return;
  detachFirebaseListeners();

  const presRef = fbMod.ref(fbDb, 'presence');
  unsubPresence = fbMod.onValue(presRef, (snap) => {
    livePresenceMap = snap.val() || {};
    renderDashboard();
  }, (err) => {
    showToast(`Lỗi đọc presence: ${err.message}`);
  });

  const sessRef = fbMod.ref(fbDb, 'sessions');
  unsubSessions = fbMod.onValue(sessRef, (snap) => {
    sessionsByDayMap = snap.val() || {};
    renderDashboard();
  }, (err) => {
    showToast(`Lỗi đọc sessions: ${err.message}`);
  });
}

async function initFirebaseSdk(cfg) {
  if (fbAuth && fbDb && fbMod) return true;
  if (!hasFirebaseConfig(cfg)) return false;

  const [appMod, authMod, dbMod] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js')
  ]);

  const apps = appMod.getApps();
  const app = apps.length ? apps[0] : appMod.initializeApp(cfg.firebase);
  fbAuth = authMod.getAuth(app);
  fbDb = dbMod.getDatabase(app);
  fbMod = { ...authMod, ...dbMod };

  fbMod.onAuthStateChanged(fbAuth, (user) => {
    if (user) {
      isLocalMode = false;
      showLoginError('');
      showDashboardView('firebase', user.email);
      attachFirebaseListeners();
    } else if (!isLocalMode) {
      detachFirebaseListeners();
      showLoginView();
    }
  });

  return true;
}

function openConfigModal() {
  const cfg = getConfig();
  const fb = cfg.firebase || {};
  if (el('cfgGa4Id')) el('cfgGa4Id').value = cfg.ga4MeasurementId || '';
  if (el('cfgFbApiKey')) el('cfgFbApiKey').value = fb.apiKey || '';
  if (el('cfgFbAuthDomain')) el('cfgFbAuthDomain').value = fb.authDomain || '';
  if (el('cfgFbDbUrl')) el('cfgFbDbUrl').value = fb.databaseURL || '';
  if (el('cfgFbProjectId')) el('cfgFbProjectId').value = fb.projectId || '';
  if (el('cfgFbAppId')) el('cfgFbAppId').value = fb.appId || '';

  const modal = el('modalAnalyticsConfig');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeConfigModal() {
  const modal = el('modalAnalyticsConfig');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function bindEvents() {
  const formLogin = el('formAdminLogin');
  if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      showLoginError('');
      const cfg = getConfig();
      if (!hasFirebaseConfig(cfg)) {
        showLoginError('Chưa cấu hình Firebase. Hãy bấm "Cấu hình Firebase & GA4" hoặc dùng "Xem trước chế độ cục bộ".');
        return;
      }
      const email = (el('inputAdminEmail')?.value || '').trim();
      const pass = el('inputAdminPassword')?.value || '';
      try {
        await initFirebaseSdk(cfg);
        await fbMod.signInWithEmailAndPassword(fbAuth, email, pass);
        showToast('Đăng nhập thành công!');
      } catch (err) {
        showLoginError(`Đăng nhập thất bại: ${err.message || err.code || 'Kiểm tra lại email/mật khẩu'}`);
      }
    });
  }

  const btnLocal = el('btnEnterLocalMode');
  if (btnLocal) {
    btnLocal.addEventListener('click', () => {
      isLocalMode = true;
      detachFirebaseListeners();
      showDashboardView('local', '');
      loadLocalAnalytics();
      showToast('Đang xem dữ liệu cục bộ trên trình duyệt này');
    });
  }

  const btnLogout = el('btnAdminLogout');
  if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
      isLocalMode = false;
      detachFirebaseListeners();
      if (fbAuth && fbMod) {
        try {
          await fbMod.signOut(fbAuth);
        } catch (_) {}
      }
      showLoginView();
      showToast('Đã đăng xuất');
    });
  }

  const btnRefresh = el('btnAdminRefresh');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', () => {
      if (isLocalMode) {
        loadLocalAnalytics();
      } else {
        renderDashboard();
      }
      showToast('Đã làm mới số liệu');
    });
  }

  const rangeSelect = el('selectRangeDays');
  if (rangeSelect) {
    rangeSelect.addEventListener('change', renderDashboard);
  }

  [el('btnOpenConfigModal'), el('btnOpenConfigFromLogin')].forEach((btn) => {
    if (btn) btn.addEventListener('click', openConfigModal);
  });

  const btnCloseCfg = el('btnCloseConfigModal');
  if (btnCloseCfg) btnCloseCfg.addEventListener('click', closeConfigModal);

  const modalCfg = el('modalAnalyticsConfig');
  if (modalCfg) {
    modalCfg.addEventListener('click', (e) => {
      if (e.target === modalCfg) closeConfigModal();
    });
  }

  const formCfg = el('formAnalyticsConfig');
  if (formCfg) {
    formCfg.addEventListener('submit', (e) => {
      e.preventDefault();
      const payload = {
        ga4MeasurementId: (el('cfgGa4Id')?.value || '').trim(),
        firebase: {
          apiKey: (el('cfgFbApiKey')?.value || '').trim(),
          authDomain: (el('cfgFbAuthDomain')?.value || '').trim(),
          databaseURL: (el('cfgFbDbUrl')?.value || '').trim(),
          projectId: (el('cfgFbProjectId')?.value || '').trim(),
          appId: (el('cfgFbAppId')?.value || '').trim()
        }
      };
      try {
        localStorage.setItem(OVERRIDE_KEY, JSON.stringify(payload));
        showToast('Đã lưu cấu hình thử nghiệm! Đang tải lại...');
        setTimeout(() => window.location.reload(), 600);
      } catch (_) {}
    });
  }

  const btnClearCfg = el('btnClearConfigOverride');
  if (btnClearCfg) {
    btnClearCfg.addEventListener('click', () => {
      try {
        localStorage.removeItem(OVERRIDE_KEY);
        showToast('Đã xóa cấu hình thử nghiệm');
        setTimeout(() => window.location.reload(), 500);
      } catch (_) {}
    });
  }

  const btnCopyRules = el('btnCopyFbRules');
  if (btnCopyRules) {
    btnCopyRules.addEventListener('click', () => {
      const rules = JSON.stringify({
        rules: {
          presence: { '.read': 'auth != null', '$sessionId': { '.write': true } },
          sessions: { '.read': 'auth != null', '$day': { '$sessionId': { '.write': true } } }
        }
      }, null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(rules).then(() => showToast('Đã sao chép Firebase Rules!')).catch(() => {});
      }
    });
  }

  // Refresh relative timestamps every 15 seconds while visible
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    const dash = el('adminDashboardScreen');
    if (dash && !dash.classList.contains('hidden')) {
      if (isLocalMode) loadLocalAnalytics();
      else renderDashboard();
    }
  }, 15000);
}

async function init() {
  bindEvents();
  const cfg = getConfig();
  if (hasFirebaseConfig(cfg)) {
    try {
      await initFirebaseSdk(cfg);
    } catch (err) {
      showLoginError(`Không thể kết nối Firebase: ${err.message}`);
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
