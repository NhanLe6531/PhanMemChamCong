(function () {
  'use strict';

  var WATCHLIST_KEY = 'chamcong_video_watchlist_v1';
  var WATCH_HISTORY_KEY = 'chamcong_video_history_v1';
  var HABIT_PROFILE_KEY = 'chamcong_video_profile_v1';
  var YT_API_KEY_STORAGE = 'chamcong_yt_api_key_v1';
  var YT_CACHE_KEY = 'chamcong_yt_api_cache_v1';
  var YT_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
  var MAX_CACHE_ENTRIES = 25;

  var STOP_WORDS = {
    va: 1, và: 1, cua: 1, của: 1, cho: 1, voi: 1, với: 1, trong: 1, khi: 1,
    la: 1, là: 1, cac: 1, các: 1, mot: 1, một: 1, nhung: 1, những: 1,
    the: 1, and: 1, for: 1, with: 1, from: 1, that: 1, this: 1, how: 1,
    to: 1, in: 1, on: 1, of: 1, a: 1, an: 1, is: 1, are: 1, be: 1,
    video: 1, youtube: 1, shorts: 1, live: 1
  };

  // 12 verified embeddable YouTube student videos (offline / no-API fallback)
  var CURATED_VIDEOS = [
    {
      id: 'lTRiuFIWV54',
      platform: 'youtube',
      title: '1 A.M Study Session 📚 [lofi hip hop/chill beats]',
      channel: 'Lofi Girl',
      category: 'Lo-fi Học Bài',
      duration: '1:01:14',
      aspect: '16:9',
      trending: true,
      url: 'https://www.youtube.com/watch?v=lTRiuFIWV54'
    },
    {
      id: '4xDzrJKXOOY',
      platform: 'youtube',
      title: 'synthwave radio 🌌 - beats to chill/game to',
      channel: 'Lofi Girl',
      category: 'Lo-fi Học Bài',
      duration: 'LIVE',
      aspect: '16:9',
      trending: false,
      url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY'
    },
    {
      id: '5qap5aO4i9A',
      platform: 'youtube',
      title: 'Nhạc Lo-fi không lời tập trung học bài & làm việc',
      channel: 'Chillhop Music',
      category: 'Lo-fi Học Bài',
      duration: '1:02:15',
      aspect: '16:9',
      trending: true,
      url: 'https://www.youtube.com/watch?v=5qap5aO4i9A'
    },
    {
      id: 'NuIAYHVeFYs',
      platform: 'youtube',
      title: 'Jazz & Bossa Nova quán cà phê thư giãn nhẹ nhàng',
      channel: 'Cafe Music BGM',
      category: 'Kỹ Năng F&B',
      duration: '3:00:00',
      aspect: '16:9',
      trending: false,
      url: 'https://www.youtube.com/watch?v=NuIAYHVeFYs'
    },
    {
      id: 'H14bBuluwB8',
      platform: 'youtube',
      title: 'Grit: The power of passion and perseverance | Angela Lee Duckworth',
      channel: 'TED',
      category: 'Tiếng Anh',
      duration: '06:13',
      aspect: '16:9',
      trending: true,
      url: 'https://www.youtube.com/watch?v=H14bBuluwB8'
    },
    {
      id: 'arj7oStGLkU',
      platform: 'youtube',
      title: 'Inside the mind of a master procrastinator | Tim Urban',
      channel: 'TED',
      category: 'Tiếng Anh',
      duration: '14:04',
      aspect: '16:9',
      trending: true,
      url: 'https://www.youtube.com/watch?v=arj7oStGLkU'
    },
    {
      id: 'iCvmsMzlF7o',
      platform: 'youtube',
      title: 'The power of vulnerability | Brené Brown (Luyện nghe tiếng Anh)',
      channel: 'TED',
      category: 'Tiếng Anh',
      duration: '20:20',
      aspect: '16:9',
      trending: false,
      url: 'https://www.youtube.com/watch?v=iCvmsMzlF7o'
    },
    {
      id: 'IlU-zDU6aQ0',
      platform: 'youtube',
      title: 'Study Less Study Smart: Phương pháp học tập hiệu quả cho sinh viên',
      channel: 'College Info Geek',
      category: 'Động Lực & Học Tập',
      duration: '13:50',
      aspect: '16:9',
      trending: true,
      url: 'https://www.youtube.com/watch?v=IlU-zDU6aQ0'
    },
    {
      id: 'iONDebHX9qk',
      platform: 'youtube',
      title: 'Quản lý thời gian vừa đi học vừa đi làm thêm hiệu quả',
      channel: 'Ali Abdaal',
      category: 'Động Lực & Học Tập',
      duration: '14:22',
      aspect: '16:9',
      trending: true,
      url: 'https://www.youtube.com/watch?v=iONDebHX9qk'
    },
    {
      id: 'mPZkdNFkNps',
      platform: 'youtube',
      title: 'Tiếng mưa rơi & sấm nhẹ giúp ngủ ngon và thư giãn sau ca làm',
      channel: 'Rain Sounds',
      category: 'Thư Giãn',
      duration: '3:00:00',
      aspect: '16:9',
      trending: false,
      url: 'https://www.youtube.com/watch?v=mPZkdNFkNps'
    },
    {
      id: '1ZYbU82GVz4',
      platform: 'youtube',
      title: 'Nhạc thiền nhẹ nhàng giải tỏa căng thẳng cuối ngày',
      channel: 'Soothing Relaxation',
      category: 'Thư Giãn',
      duration: '1:45:00',
      aspect: '16:9',
      trending: false,
      url: 'https://www.youtube.com/watch?v=1ZYbU82GVz4'
    },
    {
      id: '9bZkp7q19f0',
      platform: 'youtube',
      title: 'Nhịp điệu sôi động giải tỏa căng thẳng giờ nghỉ ca',
      channel: 'Music Hits',
      category: 'Kỹ Năng F&B',
      duration: '04:12',
      aspect: '16:9',
      trending: true,
      url: 'https://www.youtube.com/watch?v=9bZkp7q19f0'
    }
  ];

  // State
  var currentVideo = null;
  var currentCategory = 'for-you';
  var currentQuery = '';
  var discoveryItems = CURATED_VIDEOS.slice();
  var upNextItems = CURATED_VIDEOS.slice(1, 9);
  var liveVideoPool = [];
  var seenVideoIds = {};
  var habitQueryCursor = 0;
  var isAspect916 = false;
  var isTheaterMode = false;
  var toastTimer = null;
  var engagementTimer = null;
  var forYouShuffleSeed = 0;
  var trendingPageToken = '';
  var searchPageToken = '';

  // YouTube IFrame API state
  var ytPlayer = null;
  var ytApiScriptRequested = false;
  var ytApiReady = false;
  var pendingYtVideoId = null;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function el(id) {
    return document.getElementById(id);
  }

  function showToast(msg) {
    var toast = el('videoToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.add('hidden');
    }, 2800);
  }

  function getConfiguredApiKey() {
    var localKey = '';
    try {
      localKey = (localStorage.getItem(YT_API_KEY_STORAGE) || '').trim();
    } catch (_) {}
    if (localKey) return localKey;
    var cfg = window.CHAMCONG_YOUTUBE_CONFIG;
    if (cfg && typeof cfg.apiKey === 'string' && cfg.apiKey.trim()) {
      return cfg.apiKey.trim();
    }
    return '';
  }

  function getRegionCode() {
    var cfg = window.CHAMCONG_YOUTUBE_CONFIG;
    return (cfg && cfg.regionCode) || 'VN';
  }

  function getMaxResults() {
    var cfg = window.CHAMCONG_YOUTUBE_CONFIG;
    return (cfg && Number(cfg.maxResults)) || 12;
  }

  // --- Watchlist & History ---
  function getWatchlist() {
    try {
      var raw = localStorage.getItem(WATCHLIST_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveWatchlist(list) {
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list.slice(0, 40)));
    } catch (_) {}
  }

  function getWatchHistory() {
    try {
      var raw = localStorage.getItem(WATCH_HISTORY_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveWatchHistory(list) {
    try {
      localStorage.setItem(WATCH_HISTORY_KEY, JSON.stringify(list.slice(0, 40)));
    } catch (_) {}
  }

  function recordWatchHistory(video) {
    if (!video || !video.url) return;
    var history = getWatchHistory();
    var existingIdx = history.findIndex(function (item) {
      return item.url === video.url || (item.id && video.id && item.id === video.id && item.platform === video.platform);
    });
    var watchCount = 1;
    if (existingIdx >= 0) {
      watchCount = (Number(history[existingIdx].watchCount) || 1) + 1;
      history.splice(existingIdx, 1);
    }
    history.unshift({
      id: video.id || '',
      platform: video.platform || 'youtube',
      title: video.title || 'Video',
      channel: video.channel || getPlatformLabel(video.platform),
      category: video.category || 'Đề xuất',
      duration: video.duration || '',
      aspect: video.aspect || '16:9',
      thumbnail: video.thumbnail || getThumbnailUrl(video),
      url: video.url,
      watchedAt: Date.now(),
      watchCount: watchCount
    });
    saveWatchHistory(history);
  }

  function isInWatchlist(video) {
    if (!video) return false;
    var list = getWatchlist();
    return list.some(function (item) {
      return item.url === video.url || (item.id && video.id && item.id === video.id && item.platform === video.platform);
    });
  }

  function toggleWatchlist(video) {
    if (!video) return;
    var list = getWatchlist();
    var idx = list.findIndex(function (item) {
      return item.url === video.url || (item.id && video.id && item.id === video.id && item.platform === video.platform);
    });
    if (idx >= 0) {
      list.splice(idx, 1);
      saveWatchlist(list);
      showToast('Đã bỏ khỏi danh sách Xem sau');
    } else {
      list.unshift({
        id: video.id || '',
        platform: video.platform || 'youtube',
        title: video.title || 'Video đã lưu',
        channel: video.channel || 'Video ngoài',
        category: video.category || 'Xem sau',
        duration: video.duration || '',
        aspect: video.aspect || '16:9',
        thumbnail: video.thumbnail || getThumbnailUrl(video),
        url: video.url
      });
      saveWatchlist(list);
      recordWatchHabit(video, 2.5);
      showToast('Đã lưu vào danh sách Xem sau');
    }
    updateWatchlistButton();
    if (currentCategory === 'watchlist') {
      applyCategoryFilter('watchlist');
    }
  }

  // --- Habit-Based Personalization Engine ---
  function createEmptyProfile() {
    return {
      categoryScores: {},
      channelScores: {},
      keywordScores: {},
      searchTerms: [],
      totalPlays: 0,
      updatedAt: 0
    };
  }

  function getHabitProfile() {
    try {
      var raw = localStorage.getItem(HABIT_PROFILE_KEY);
      if (!raw) return createEmptyProfile();
      var parsed = JSON.parse(raw);
      return {
        categoryScores: parsed.categoryScores || {},
        channelScores: parsed.channelScores || {},
        keywordScores: parsed.keywordScores || {},
        searchTerms: Array.isArray(parsed.searchTerms) ? parsed.searchTerms : [],
        totalPlays: Number(parsed.totalPlays) || 0,
        updatedAt: Number(parsed.updatedAt) || 0
      };
    } catch (_) {
      return createEmptyProfile();
    }
  }

  function saveHabitProfile(profile) {
    try {
      profile.updatedAt = Date.now();
      localStorage.setItem(HABIT_PROFILE_KEY, JSON.stringify(profile));
    } catch (_) {}
  }

  function extractKeywords(text) {
    if (!text) return [];
    var cleaned = String(text)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(function (tok) {
        return tok && tok.length >= 2 && !STOP_WORDS[tok] && !/^\d+$/.test(tok);
      });
    var unique = [];
    cleaned.forEach(function (t) {
      if (unique.indexOf(t) === -1) unique.push(t);
    });
    return unique.slice(0, 10);
  }

  function trimScoreMap(map, maxKeys) {
    var keys = Object.keys(map);
    if (keys.length <= maxKeys) return map;
    keys.sort(function (a, b) { return (map[b] || 0) - (map[a] || 0); });
    var trimmed = {};
    keys.slice(0, maxKeys).forEach(function (k) { trimmed[k] = map[k]; });
    return trimmed;
  }

  function recordWatchHabit(video, weight) {
    if (!video) return;
    var w = Number(weight) || 1;
    var profile = getHabitProfile();

    if (video.category && video.category !== 'Liên kết ngoài' && video.category !== 'YouTube API') {
      profile.categoryScores[video.category] = (profile.categoryScores[video.category] || 0) + w;
    }
    if (video.channel && video.channel !== 'YouTube' && video.channel !== 'TikTok' && video.channel !== 'Facebook') {
      profile.channelScores[video.channel] = (profile.channelScores[video.channel] || 0) + w;
    }
    extractKeywords(video.title).forEach(function (kw) {
      profile.keywordScores[kw] = (profile.keywordScores[kw] || 0) + w * 0.6;
    });

    if (w >= 1) {
      profile.totalPlays += 1;
    }
    profile.categoryScores = trimScoreMap(profile.categoryScores, 15);
    profile.channelScores = trimScoreMap(profile.channelScores, 25);
    profile.keywordScores = trimScoreMap(profile.keywordScores, 45);
    saveHabitProfile(profile);
    updateHabitBanner();
  }

  function recordSearchHabit(query) {
    var q = (query || '').trim();
    if (!q) return;
    var profile = getHabitProfile();
    profile.searchTerms = [q].concat(
      profile.searchTerms.filter(function (s) { return s.toLowerCase() !== q.toLowerCase(); })
    ).slice(0, 8);
    extractKeywords(q).forEach(function (kw) {
      profile.keywordScores[kw] = (profile.keywordScores[kw] || 0) + 2.2;
    });
    profile.keywordScores = trimScoreMap(profile.keywordScores, 45);
    saveHabitProfile(profile);
    updateHabitBanner();
  }

  function scheduleEngagementBoost(video) {
    clearTimeout(engagementTimer);
    if (!video) return;
    engagementTimer = setTimeout(function () {
      if (currentVideo && currentVideo.url === video.url) {
        recordWatchHabit(video, 1.5);
      }
    }, 30000);
  }

  function resetHabits() {
    clearTimeout(engagementTimer);
    try {
      localStorage.removeItem(HABIT_PROFILE_KEY);
      localStorage.removeItem(WATCH_HISTORY_KEY);
    } catch (_) {}
    updateHabitBanner();
    showToast('Đã đặt lại lịch sử & thói quen đề xuất');
    if (currentCategory === 'for-you' || currentCategory === 'history') {
      applyCategoryFilter(currentCategory);
    }
  }

  function getTopKeys(map, limit) {
    return Object.keys(map || {})
      .sort(function (a, b) { return (map[b] || 0) - (map[a] || 0); })
      .slice(0, limit);
  }

  function getTimeSlotCategories() {
    var hour = new Date().getHours();
    if (hour >= 6 && hour <= 11) {
      return { cats: ['Động Lực & Học Tập', 'Kỹ Năng F&B'], label: 'buổi sáng' };
    }
    if (hour >= 12 && hour <= 21) {
      return { cats: ['Lo-fi Học Bài', 'Tiếng Anh'], label: 'giờ học & làm' };
    }
    return { cats: ['Thư Giãn', 'Lo-fi Học Bài'], label: 'buổi tối thư giãn' };
  }

  function getTopHabitSummary(profile) {
    var topCats = getTopKeys(profile.categoryScores, 2);
    var topChannels = getTopKeys(profile.channelScores, 1);
    var topSearches = (profile.searchTerms || []).slice(0, 2);

    if (!profile.totalPlays && !topCats.length && !topSearches.length) {
      var slot = getTimeSlotCategories();
      return 'Đang đề xuất theo khung giờ ' + slot.label + '. Hãy xem hoặc tìm vài video để hệ thống học gu của bạn!';
    }

    var parts = [];
    if (topCats.length) parts.push('chủ đề ' + topCats.join(', '));
    if (topChannels.length) parts.push('kênh ' + topChannels[0]);
    if (topSearches.length) parts.push('tìm kiếm "' + topSearches[0] + '"');
    return 'Đang ưu tiên theo thói quen của bạn: ' + parts.join(' • ');
  }

  function updateHabitBanner() {
    var banner = el('habitBanner');
    var textEl = el('habitSummaryText');
    if (!banner || !textEl) return;

    if (currentCategory === 'for-you' && !currentQuery) {
      banner.classList.remove('hidden');
      textEl.textContent = getTopHabitSummary(getHabitProfile());
    } else {
      banner.classList.add('hidden');
    }
  }

  function scoreVideoForUser(video, profile, historyMap, activeVideo, watchlistSet) {
    var score = 0;
    var reason = 'Đề xuất cho bạn';
    var bestReasonWeight = 0;

    if (video.category && profile.categoryScores[video.category]) {
      var catW = profile.categoryScores[video.category] * 2.5;
      score += catW;
      if (catW > bestReasonWeight) {
        bestReasonWeight = catW;
        reason = 'Hợp gu ' + video.category;
      }
    }

    if (video.channel && profile.channelScores[video.channel]) {
      var chW = profile.channelScores[video.channel] * 3.0;
      score += chW;
      if (chW > bestReasonWeight) {
        bestReasonWeight = chW;
        reason = 'Cùng kênh yêu thích';
      }
    }

    var kws = extractKeywords(video.title);
    var kwScore = 0;
    kws.forEach(function (kw) {
      if (profile.keywordScores[kw]) {
        kwScore += profile.keywordScores[kw] * 1.8;
      }
    });
    if (kwScore > 0) {
      score += kwScore;
      if (kwScore > bestReasonWeight) {
        bestReasonWeight = kwScore;
        reason = 'Theo từ khóa bạn hay xem';
      }
    }

    if (activeVideo) {
      if (video.category && activeVideo.category && video.category === activeVideo.category) {
        score += 3.5;
      }
      if (video.channel && activeVideo.channel && video.channel === activeVideo.channel) {
        score += 4.0;
      }
    }

    var slot = getTimeSlotCategories();
    if (video.category && slot.cats.indexOf(video.category) !== -1) {
      score += 2.2;
      if (bestReasonWeight === 0) {
        reason = 'Phù hợp ' + slot.label;
      }
    }

    if (video.trending) {
      score += 0.8;
    }

    if (watchlistSet && watchlistSet[video.url]) {
      score += 1.5;
    }

    // Novelty penalty for recently watched videos so fresh items surface
    var hist = historyMap && historyMap[video.url];
    if (hist) {
      var ageMinutes = (Date.now() - (hist.watchedAt || 0)) / 60000;
      if (ageMinutes < 15) score -= 5.0;
      else if (ageMinutes < 120) score -= 2.5;
      else score -= 1.0;
    }

    // Slight tie-breaker for manual refresh rotation
    if (forYouShuffleSeed > 0) {
      var hash = ((video.id || video.title || '').length * 17 + forYouShuffleSeed * 13) % 7;
      score += hash * 0.25;
    }

    return { score: score, reason: reason };
  }

  var decodeTextarea = null;
  function decodeHtmlEntities(str) {
    if (!str) return '';
    if (!decodeTextarea) decodeTextarea = document.createElement('textarea');
    decodeTextarea.innerHTML = String(str);
    return decodeTextarea.value;
  }

  function shuffleArray(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function diversifyByChannel(items, maxPerChannel) {
    var cap = maxPerChannel || 2;
    var counts = {};
    var kept = [];
    items.forEach(function (it) {
      var ch = (it.channel || 'unknown').toLowerCase();
      counts[ch] = counts[ch] || 0;
      if (counts[ch] < cap) {
        counts[ch] += 1;
        kept.push(it);
      }
    });
    var result = [];
    var pool = kept.slice();
    while (pool.length) {
      var prevCh = result.length ? (result[result.length - 1].channel || '').toLowerCase() : '';
      var pickIdx = pool.findIndex(function (it) {
        return (it.channel || '').toLowerCase() !== prevCh;
      });
      if (pickIdx === -1) pickIdx = 0;
      result.push(pool.splice(pickIdx, 1)[0]);
    }
    return result;
  }

  function markSeen(items) {
    if (Object.keys(seenVideoIds).length > 160) seenVideoIds = {};
    (items || []).forEach(function (it) {
      if (it && it.id) seenVideoIds[it.id] = true;
    });
  }

  function filterUnseen(items) {
    var fresh = items.filter(function (it) { return it && it.id && !seenVideoIds[it.id]; });
    if (fresh.length >= 6) return fresh;
    seenVideoIds = {};
    return items;
  }

  function buildHabitQueriesList(profile) {
    var candidates = [];
    (profile.searchTerms || []).forEach(function (t) {
      if (t) candidates.push(t);
    });
    getTopKeys(profile.channelScores, 2).forEach(function (ch) {
      candidates.push(ch);
    });
    getTopKeys(profile.categoryScores, 2).forEach(function (cat) {
      candidates.push(cat);
    });
    var topKws = getTopKeys(profile.keywordScores, 4);
    if (topKws.length >= 2) candidates.push(topKws.slice(0, 2).join(' '));
    var unique = [];
    candidates.forEach(function (c) {
      if (unique.indexOf(c) === -1) unique.push(c);
    });
    return unique;
  }

  function buildPersonalizedApiQuery(profile) {
    var list = buildHabitQueriesList(profile);
    if (!list.length) return '';
    var q = list[habitQueryCursor % list.length];
    habitQueryCursor += 1;
    return q;
  }

  function dedupeVideos(list) {
    var seen = {};
    var out = [];
    list.forEach(function (v) {
      if (!v || !v.url) return;
      var key = v.id && v.platform ? v.platform + ':' + v.id : v.url;
      if (!seen[key]) {
        seen[key] = true;
        out.push(v);
      }
    });
    return out;
  }

  function addToLivePool(items) {
    if (!Array.isArray(items) || !items.length) return;
    liveVideoPool = dedupeVideos([].concat(items, liveVideoPool)).slice(0, 80);
  }

  function rankVideosForForYou(extraVideos) {
    var profile = getHabitProfile();
    var history = getWatchHistory();
    var watchlist = getWatchlist();

    var historyMap = {};
    history.forEach(function (h) { historyMap[h.url] = h; });
    var watchlistSet = {};
    watchlist.forEach(function (w) { watchlistSet[w.url] = true; });

    var base = (extraVideos && extraVideos.length)
      ? [].concat(extraVideos, liveVideoPool, watchlist)
      : [].concat(liveVideoPool, CURATED_VIDEOS, watchlist, history);

    var pool = dedupeVideos(base);
    var scored = pool
      .map(function (v) {
        var res = scoreVideoForUser(v, profile, historyMap, currentVideo, watchlistSet);
        var jitter = Math.random() * 1.8;
        return Object.assign({}, v, { _recScore: res.score + jitter, _recReason: res.reason });
      })
      .sort(function (a, b) { return b._recScore - a._recScore; });

    return diversifyByChannel(scored, 2);
  }

  function getThumbnailUrl(video) {
    if (video.thumbnail) return video.thumbnail;
    if (video.platform === 'youtube' && video.id && !video.isPlaylist) {
      return 'https://i.ytimg.com/vi/' + encodeURIComponent(video.id) + '/mqdefault.jpg';
    }
    return '';
  }

  function getPlatformLabel(platform) {
    var map = {
      youtube: 'YouTube',
      tiktok: 'TikTok',
      facebook: 'Facebook',
      vimeo: 'Vimeo',
      dailymotion: 'Dailymotion'
    };
    return map[platform] || 'Video';
  }

  // Parse supported video URLs into playable item
  function parseVideoUrl(rawUrl) {
    var input = (rawUrl || '').trim();
    if (!input) return null;
    if (!/^https?:\/\//i.test(input)) {
      if (/^(www\.)?(youtube\.com|youtu\.be|tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com|facebook\.com|fb\.watch|vimeo\.com|dailymotion\.com|dai\.ly)\//i.test(input)) {
        input = 'https://' + input;
      } else {
        return null;
      }
    }

    var parsed;
    try {
      parsed = new URL(input);
    } catch (_) {
      return null;
    }

    var host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    var pathname = parsed.pathname || '';

    // YouTube
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
      var listId = parsed.searchParams.get('list');
      var videoId = '';

      if (host === 'youtu.be') {
        videoId = pathname.split('/').filter(Boolean)[0] || '';
      } else if (pathname.indexOf('/shorts/') === 0) {
        videoId = pathname.split('/')[2] || '';
        return {
          id: videoId,
          platform: 'youtube',
          title: 'YouTube Shorts (' + videoId + ')',
          channel: 'YouTube Shorts',
          category: 'Liên kết ngoài',
          aspect: '9:16',
          url: input,
          isPlaylist: false
        };
      } else if (pathname.indexOf('/embed/') === 0 || pathname.indexOf('/live/') === 0) {
        videoId = pathname.split('/')[2] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }

      if (listId && !videoId) {
        return {
          id: listId,
          platform: 'youtube',
          title: 'Danh sách phát YouTube',
          channel: 'YouTube Playlist',
          category: 'Liên kết ngoài',
          aspect: '16:9',
          url: input,
          isPlaylist: true,
          embedUrl: 'https://www.youtube-nocookie.com/embed/videoseries?list=' + encodeURIComponent(listId) + '&autoplay=1'
        };
      }

      if (videoId) {
        return {
          id: videoId,
          platform: 'youtube',
          title: 'Video YouTube (' + videoId + ')',
          channel: 'YouTube',
          category: 'Liên kết ngoài',
          aspect: '16:9',
          url: 'https://www.youtube.com/watch?v=' + encodeURIComponent(videoId),
          isPlaylist: false
        };
      }
    }

    // TikTok
    if (host.indexOf('tiktok.com') !== -1) {
      var ttMatch = pathname.match(/\/video\/(\d+)/);
      if (ttMatch && ttMatch[1]) {
        return {
          id: ttMatch[1],
          platform: 'tiktok',
          title: 'Video TikTok (' + ttMatch[1] + ')',
          channel: 'TikTok',
          category: 'Liên kết ngoài',
          aspect: '9:16',
          url: input,
          embedUrl: 'https://www.tiktok.com/embed/v2/' + encodeURIComponent(ttMatch[1])
        };
      }
      return {
        id: '',
        platform: 'tiktok',
        title: 'Liên kết rút gọn TikTok (cần mở tab mới)',
        channel: 'TikTok',
        category: 'Liên kết ngoài',
        aspect: '9:16',
        url: input,
        embedBlocked: true
      };
    }

    // Facebook / fb.watch
    if (host === 'facebook.com' || host === 'm.facebook.com' || host === 'fb.watch' || host === 'web.facebook.com') {
      var isReel = pathname.indexOf('/reel/') !== -1 || pathname.indexOf('/share/r/') !== -1;
      return {
        id: '',
        platform: 'facebook',
        title: isReel ? 'Facebook Reel' : 'Video Facebook',
        channel: 'Facebook',
        category: 'Liên kết ngoài',
        aspect: isReel ? '9:16' : '16:9',
        url: input,
        embedUrl: 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(input) + '&show_text=false&autoplay=true'
      };
    }

    // Vimeo
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      var vimeoMatch = pathname.match(/\/(\d+)/);
      if (vimeoMatch && vimeoMatch[1]) {
        return {
          id: vimeoMatch[1],
          platform: 'vimeo',
          title: 'Video Vimeo (' + vimeoMatch[1] + ')',
          channel: 'Vimeo',
          category: 'Liên kết ngoài',
          aspect: '16:9',
          url: input,
          embedUrl: 'https://player.vimeo.com/video/' + encodeURIComponent(vimeoMatch[1]) + '?autoplay=1'
        };
      }
    }

    // Dailymotion
    if (host === 'dailymotion.com' || host === 'dai.ly') {
      var dmMatch = pathname.match(/\/(?:video\/)?([a-zA-Z0-9]+)/);
      if (dmMatch && dmMatch[1]) {
        return {
          id: dmMatch[1],
          platform: 'dailymotion',
          title: 'Video Dailymotion (' + dmMatch[1] + ')',
          channel: 'Dailymotion',
          category: 'Liên kết ngoài',
          aspect: '16:9',
          url: input,
          embedUrl: 'https://www.dailymotion.com/embed/video/' + encodeURIComponent(dmMatch[1]) + '?autoplay=1'
        };
      }
    }

    return null;
  }

  // Caching helpers for YouTube Data API v3
  function readApiCache(cacheKey) {
    try {
      var raw = localStorage.getItem(YT_CACHE_KEY);
      if (!raw) return null;
      var cache = JSON.parse(raw);
      var entry = cache[cacheKey];
      if (!entry) return null;
      if (Date.now() - entry.ts > YT_CACHE_TTL_MS) {
        delete cache[cacheKey];
        localStorage.setItem(YT_CACHE_KEY, JSON.stringify(cache));
        return null;
      }
      return entry.data;
    } catch (_) {
      return null;
    }
  }

  function writeApiCache(cacheKey, data) {
    try {
      var raw = localStorage.getItem(YT_CACHE_KEY);
      var cache = raw ? JSON.parse(raw) : {};
      var keys = Object.keys(cache);
      if (keys.length >= MAX_CACHE_ENTRIES) {
        keys.sort(function (a, b) {
          return (cache[a].ts || 0) - (cache[b].ts || 0);
        });
        delete cache[keys[0]];
      }
      cache[cacheKey] = { ts: Date.now(), data: data };
      localStorage.setItem(YT_CACHE_KEY, JSON.stringify(cache));
    } catch (_) {}
  }

  function mapYouTubeSearchItems(items) {
    if (!Array.isArray(items)) return [];
    return items
      .filter(function (it) {
        return it && it.id && (it.id.videoId || typeof it.id === 'string');
      })
      .map(function (it) {
        var vid = typeof it.id === 'string' ? it.id : it.id.videoId;
        var snippet = it.snippet || {};
        var thumbs = snippet.thumbnails || {};
        var thumbUrl = (thumbs.medium && thumbs.medium.url) || (thumbs.high && thumbs.high.url) || (thumbs.default && thumbs.default.url) || '';
        return {
          id: vid,
          platform: 'youtube',
          title: decodeHtmlEntities(snippet.title || 'Video YouTube'),
          channel: decodeHtmlEntities(snippet.channelTitle || 'YouTube'),
          category: 'YouTube API',
          duration: '',
          aspect: '16:9',
          thumbnail: thumbUrl,
          url: 'https://www.youtube.com/watch?v=' + encodeURIComponent(vid)
        };
      });
  }

  function fetchWithTimeout(url, timeoutMs) {
    var ms = timeoutMs || 10000;
    return Promise.race([
      fetch(url),
      new Promise(function (_, reject) {
        setTimeout(function () {
          reject(new Error('Hết thời gian kết nối (timeout)'));
        }, ms);
      })
    ]);
  }

  function normalizeCachedPayload(cached) {
    if (!cached) return null;
    if (Array.isArray(cached)) return { items: cached, nextPageToken: '' };
    return cached;
  }

  function fetchYouTubeSearch(query, opts) {
    var apiKey = getConfiguredApiKey();
    if (!apiKey) return Promise.reject(new Error('NO_API_KEY'));

    var options = opts || {};
    var pageToken = options.pageToken || '';
    var cacheKey = 'search2:' + getRegionCode() + ':' + pageToken + ':' + query.toLowerCase();
    if (!options.forceRefresh) {
      var cached = normalizeCachedPayload(readApiCache(cacheKey));
      if (cached) return Promise.resolve(cached);
    }

    var endpoint =
      'https://www.googleapis.com/youtube/v3/search' +
      '?part=snippet' +
      '&type=video' +
      '&videoEmbeddable=true' +
      '&safeSearch=moderate' +
      '&regionCode=' + encodeURIComponent(getRegionCode()) +
      '&maxResults=' + encodeURIComponent(getMaxResults()) +
      '&q=' + encodeURIComponent(query) +
      (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '') +
      '&key=' + encodeURIComponent(apiKey);

    return fetchWithTimeout(endpoint, 10000)
      .then(function (res) {
        if (!res.ok) {
          return res.json().catch(function () { return {}; }).then(function (errBody) {
            var msg = (errBody && errBody.error && errBody.error.message) || ('HTTP ' + res.status);
            throw new Error(msg);
          });
        }
        return res.json();
      })
      .then(function (json) {
        var mapped = mapYouTubeSearchItems(json.items || []);
        var payload = { items: mapped, nextPageToken: json.nextPageToken || '' };
        writeApiCache(cacheKey, payload);
        return payload;
      });
  }

  function fetchYouTubeTrending(opts) {
    var apiKey = getConfiguredApiKey();
    if (!apiKey) return Promise.reject(new Error('NO_API_KEY'));

    var options = opts || {};
    var pageToken = options.pageToken || '';
    var cacheKey = 'trending2:' + getRegionCode() + ':' + pageToken;
    if (!options.forceRefresh) {
      var cached = normalizeCachedPayload(readApiCache(cacheKey));
      if (cached) return Promise.resolve(cached);
    }

    var endpoint =
      'https://www.googleapis.com/youtube/v3/videos' +
      '?part=snippet' +
      '&chart=mostPopular' +
      '&regionCode=' + encodeURIComponent(getRegionCode()) +
      '&maxResults=' + encodeURIComponent(getMaxResults()) +
      (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '') +
      '&key=' + encodeURIComponent(apiKey);

    return fetchWithTimeout(endpoint, 10000)
      .then(function (res) {
        if (!res.ok) {
          return res.json().catch(function () { return {}; }).then(function (errBody) {
            var msg = (errBody && errBody.error && errBody.error.message) || ('HTTP ' + res.status);
            throw new Error(msg);
          });
        }
        return res.json();
      })
      .then(function (json) {
        var mapped = mapYouTubeSearchItems(json.items || []);
        var payload = { items: mapped, nextPageToken: json.nextPageToken || '' };
        writeApiCache(cacheKey, payload);
        return payload;
      });
  }

  // Lazy load YouTube IFrame Player API
  function ensureYouTubeIframeApi(onReadyCallback) {
    if (ytApiReady && window.YT && window.YT.Player) {
      onReadyCallback();
      return;
    }
    window.onYouTubeIframeAPIReady = function () {
      ytApiReady = true;
      if (pendingYtVideoId) {
        var vid = pendingYtVideoId;
        pendingYtVideoId = null;
        mountOrLoadYtPlayer(vid);
      }
    };
    if (!ytApiScriptRequested) {
      ytApiScriptRequested = true;
      var tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      var firstScript = document.getElementsByTagName('script')[0];
      if (firstScript && firstScript.parentNode) {
        firstScript.parentNode.insertBefore(tag, firstScript);
      } else {
        document.head.appendChild(tag);
      }
    }
  }

  function stopYtPlayerIfRunning() {
    if (ytPlayer) {
      try {
        if (typeof ytPlayer.stopVideo === 'function') ytPlayer.stopVideo();
      } catch (_) {}
    }
    var ytMount = el('ytApiPlayerMount');
    if (ytMount) ytMount.classList.add('hidden');
  }

  function mountOrLoadYtPlayer(videoId) {
    var ytMount = el('ytApiPlayerMount');
    var iframe = el('videoEmbedIframe');
    var placeholder = el('videoPlaceholder');

    if (placeholder) placeholder.classList.add('hidden');
    if (iframe) {
      iframe.src = 'about:blank';
      iframe.classList.add('hidden');
    }
    if (ytMount) ytMount.classList.remove('hidden');

    if (!ytApiReady || !window.YT || !window.YT.Player) {
      pendingYtVideoId = videoId;
      ensureYouTubeIframeApi(function () {
        mountOrLoadYtPlayer(videoId);
      });
      return;
    }

    if (ytPlayer && typeof ytPlayer.loadVideoById === 'function') {
      ytPlayer.loadVideoById(videoId);
      return;
    }

    ytPlayer = new window.YT.Player('ytApiPlayerMount', {
      videoId: videoId,
      host: 'https://www.youtube-nocookie.com',
      playerVars: {
        autoplay: 1,
        rel: 0,
        modestbranding: 1,
        playsinline: 1
      },
      events: {
        onStateChange: function (event) {
          // 0 === YT.PlayerState.ENDED
          if (event && event.data === 0) {
            if (currentVideo) recordWatchHabit(currentVideo, 2.0);
            var toggle = el('toggleAutoplayNext');
            if (toggle && toggle.checked) {
              playNextVideo();
            }
          }
        },
        onError: function () {
          showToast('Video này không cho phép phát nhúng. Bạn có thể mở trực tiếp trên YouTube.');
        }
      }
    });
  }

  function applyAspectClass(use916) {
    isAspect916 = Boolean(use916);
    var stage = el('videoPlayerStage');
    var btn = el('btnToggleAspect');
    if (stage) {
      stage.classList.remove('video-frame-16x9', 'video-frame-9x16');
      stage.classList.add(isAspect916 ? 'video-frame-9x16' : 'video-frame-16x9');
    }
    if (btn) {
      btn.textContent = isAspect916 ? 'Tỷ lệ 9:16' : 'Tỷ lệ 16:9';
    }
  }

  function updateWatchlistButton() {
    var btn = el('btnSaveToWatchlist');
    if (!btn || !currentVideo) return;
    var saved = isInWatchlist(currentVideo);
    btn.textContent = saved ? '✓ Đã lưu' : '+ Xem sau';
    if (saved) {
      btn.classList.add('bg-indigo-50', 'text-indigo-700', 'border-indigo-200');
      btn.classList.remove('bg-white', 'text-slate-700', 'border-slate-200');
    } else {
      btn.classList.remove('bg-indigo-50', 'text-indigo-700', 'border-indigo-200');
      btn.classList.add('bg-white', 'text-slate-700', 'border-slate-200');
    }
  }

  function updatePlayerMeta(video) {
    var titleEl = el('videoCurrentTitle');
    var channelEl = el('videoChannelName');
    var badgeEl = el('videoPlatformBadge');
    var extBtn = el('btnOpenExternalVideo');

    if (titleEl) titleEl.textContent = video.title || 'Video';
    if (channelEl) channelEl.textContent = video.channel || 'Kênh đề xuất';
    if (badgeEl) badgeEl.textContent = getPlatformLabel(video.platform);
    if (extBtn) extBtn.href = video.url || 'https://www.youtube.com';
    updateWatchlistButton();
  }

  function buildUpNextFor(video, opts) {
    var options = opts || {};
    var profile = getHabitProfile();
    var history = getWatchHistory();
    var watchlist = getWatchlist();
    var historyMap = {};
    history.forEach(function (h) { historyMap[h.url] = h; });
    var watchlistSet = {};
    watchlist.forEach(function (w) { watchlistSet[w.url] = true; });

    var hasLive = liveVideoPool.length > 0 || discoveryItems.some(function (d) { return d.category === 'YouTube API'; });
    var basePool = hasLive
      ? [].concat(discoveryItems, liveVideoPool, watchlist, history)
      : [].concat(discoveryItems, CURATED_VIDEOS, watchlist, history);

    var currentUpUrls = {};
    if (options.randomize) {
      upNextItems.forEach(function (u) { if (u && u.url) currentUpUrls[u.url] = true; });
    }

    var pool = dedupeVideos(basePool).filter(function (item) {
      if (video && item.url === video.url && item.title === video.title) return false;
      return true;
    });

    if (options.randomize) {
      var freshOnly = pool.filter(function (item) { return !currentUpUrls[item.url]; });
      var source = freshOnly.length >= 6 ? freshOnly : pool;
      upNextItems = diversifyByChannel(shuffleArray(source), 2).slice(0, 8);
      renderUpNextList();
      return;
    }

    var scored = pool
      .map(function (item) {
        var res = scoreVideoForUser(item, profile, historyMap, video, watchlistSet);
        return Object.assign({}, item, { _upScore: res.score + Math.random() * 1.6, _recReason: res.reason });
      })
      .sort(function (a, b) { return b._upScore - a._upScore; });

    upNextItems = diversifyByChannel(scored, 2).slice(0, 8);
    renderUpNextList();
  }

  function refreshUpNextList() {
    var apiKey = getConfiguredApiKey();
    var currentUpUrls = {};
    upNextItems.forEach(function (u) { if (u && u.url) currentUpUrls[u.url] = true; });

    var pool = dedupeVideos([].concat(liveVideoPool, discoveryItems)).filter(function (item) {
      if (currentVideo && item.url === currentVideo.url) return false;
      return !currentUpUrls[item.url];
    });

    if (pool.length >= 6 || !apiKey) {
      buildUpNextFor(currentVideo, { randomize: true });
      showToast('Đã làm mới hàng chờ Tiếp theo');
      return;
    }

    // Fetch fresh videos from YouTube API when local pool is low
    var q = currentQuery || buildPersonalizedApiQuery(getHabitProfile());
    var req = q
      ? fetchYouTubeSearch(q, { forceRefresh: true, pageToken: searchPageToken })
      : fetchYouTubeTrending({ forceRefresh: true, pageToken: trendingPageToken });

    req
      .then(function (result) {
        var items = (result && result.items) || [];
        addToLivePool(items);
        buildUpNextFor(currentVideo, { randomize: true });
        showToast('Đã nạp thêm video mới vào Tiếp theo!');
      })
      .catch(function () {
        buildUpNextFor(currentVideo, { randomize: true });
        showToast('Đã làm mới hàng chờ Tiếp theo');
      });
  }

  function playVideo(video, options) {
    if (!video) return;
    currentVideo = video;
    applyAspectClass(video.aspect === '9:16');
    updatePlayerMeta(video);

    if (!options || !options.skipHabitRecord) {
      recordWatchHistory(video);
      recordWatchHabit(video, 1.0);
      scheduleEngagementBoost(video);
    }

    buildUpNextFor(video);

    var iframe = el('videoEmbedIframe');
    var placeholder = el('videoPlaceholder');

    if (video.embedBlocked) {
      stopYtPlayerIfRunning();
      if (iframe) {
        iframe.src = 'about:blank';
        iframe.classList.add('hidden');
      }
      if (placeholder) placeholder.classList.remove('hidden');
      showToast('Liên kết rút gọn TikTok không hỗ trợ nhúng trực tiếp. Nhấn "Mở gốc ↗" để xem.');
    } else if (video.platform === 'youtube' && video.id && !video.isPlaylist) {
      mountOrLoadYtPlayer(video.id);
    } else if (video.embedUrl) {
      stopYtPlayerIfRunning();
      if (placeholder) placeholder.classList.add('hidden');
      if (iframe) {
        iframe.src = video.embedUrl;
        iframe.classList.remove('hidden');
      }
    }

    if (options && options.scrollToPlayer) {
      var stage = el('videoPlayerStage');
      if (stage && typeof stage.scrollIntoView === 'function') {
        stage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  function playNextVideo() {
    if (!upNextItems.length) return;
    playVideo(upNextItems[0], { scrollToPlayer: false });
  }

  function renderUpNextList() {
    var container = el('upNextList');
    if (!container) return;

    if (!upNextItems.length) {
      container.innerHTML = '<p class="text-xs text-slate-500 py-4 text-center">Chưa có video tiếp theo.</p>';
      return;
    }

    container.innerHTML = upNextItems
      .map(function (item, index) {
        var thumb = getThumbnailUrl(item);
        var thumbHtml = thumb
          ? '<img src="' + escapeHtml(thumb) + '" alt="" loading="lazy" class="w-full h-full object-cover" />'
          : '<div class="w-full h-full flex items-center justify-center bg-slate-200 text-slate-500 text-xs font-semibold">' + escapeHtml(getPlatformLabel(item.platform)) + '</div>';

        var durationBadge = item.duration
          ? '<span class="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-medium leading-none">' + escapeHtml(item.duration) + '</span>'
          : '';

        return (
          '<button type="button" data-upnext-index="' + index + '" class="w-full flex items-start gap-2.5 p-1.5 rounded-xl hover:bg-slate-100 text-left transition group">' +
            '<div class="relative w-32 aspect-video rounded-lg overflow-hidden bg-slate-100 shrink-0">' +
              thumbHtml +
              durationBadge +
            '</div>' +
            '<div class="min-w-0 flex-1">' +
              '<p class="text-xs font-semibold text-slate-900 line-clamp-2 group-hover:text-indigo-700 leading-snug">' + escapeHtml(item.title) + '</p>' +
              '<p class="text-[11px] text-slate-500 mt-1 truncate">' + escapeHtml(item.channel || getPlatformLabel(item.platform)) + '</p>' +
            '</div>' +
          '</button>'
        );
      })
      .join('');
  }

  function renderDiscoveryGrid(items, headingText) {
    var grid = el('videoDiscoveryGrid');
    var heading = el('videoGridHeading');
    var extSearchBtn = el('btnSearchOnYoutubeExt');

    if (heading && headingText) heading.textContent = headingText;
    if (extSearchBtn) {
      if (currentQuery) {
        extSearchBtn.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(currentQuery);
        extSearchBtn.classList.remove('hidden');
      } else {
        extSearchBtn.classList.add('hidden');
      }
    }

    if (!grid) return;
    if (!items.length) {
      grid.innerHTML =
        '<div class="col-span-full bg-white border border-slate-200 rounded-2xl p-6 text-center">' +
          '<p class="text-sm font-medium text-slate-700">Không tìm thấy video phù hợp trong danh sách hiện tại.</p>' +
          '<p class="text-xs text-slate-500 mt-1">Bạn có thể chọn chủ đề khác hoặc tìm kiếm từ khóa mới trên YouTube.</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = items
      .map(function (item, index) {
        var thumb = getThumbnailUrl(item);
        var thumbHtml = thumb
          ? '<img src="' + escapeHtml(thumb) + '" alt="' + escapeHtml(item.title) + '" loading="lazy" class="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200" />'
          : '<div class="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500 text-xs font-semibold">' + escapeHtml(getPlatformLabel(item.platform)) + '</div>';

        var durationBadge = item.duration
          ? '<span class="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-slate-900/85 text-white text-[11px] font-medium">' + escapeHtml(item.duration) + '</span>'
          : '';

        var isPlaying = currentVideo && currentVideo.url === item.url;
        var activeRing = isPlaying ? ' ring-2 ring-indigo-500 border-indigo-300' : ' border-slate-200';
        var tagText = (currentCategory === 'for-you' && item._recReason)
          ? item._recReason
          : (item.category || getPlatformLabel(item.platform));

        return (
          '<article class="bg-white border rounded-2xl overflow-hidden hover:shadow-md transition group cursor-pointer' + activeRing + '" data-discovery-index="' + index + '">' +
            '<div class="relative aspect-video bg-slate-100 overflow-hidden">' +
              thumbHtml +
              durationBadge +
            '</div>' +
            '<div class="p-3">' +
              '<h3 class="text-sm font-semibold text-slate-900 line-clamp-2 group-hover:text-indigo-700 leading-snug">' + escapeHtml(item.title) + '</h3>' +
              '<div class="flex items-center justify-between gap-2 mt-2 text-xs text-slate-500">' +
                '<span class="truncate">' + escapeHtml(item.channel || getPlatformLabel(item.platform)) + '</span>' +
                '<span class="shrink-0 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium">' + escapeHtml(tagText) + '</span>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  function setActiveCategoryChip(cat) {
    currentCategory = cat;
    var chips = document.querySelectorAll('[data-video-cat]');
    chips.forEach(function (chip) {
      var val = chip.getAttribute('data-video-cat');
      if (val === cat) {
        chip.classList.add('bg-slate-900', 'text-white', 'border-slate-900');
        chip.classList.remove('bg-white', 'text-slate-700', 'border-slate-200', 'hover:bg-slate-100');
      } else {
        chip.classList.remove('bg-slate-900', 'text-white', 'border-slate-900');
        chip.classList.add('bg-white', 'text-slate-700', 'border-slate-200', 'hover:bg-slate-100');
      }
    });
    updateHabitBanner();
  }

  function applyCategoryFilter(cat) {
    setActiveCategoryChip(cat);
    currentQuery = '';
    trendingPageToken = '';
    searchPageToken = '';
    var clearBtn = el('btnClearSearch');
    if (clearBtn) clearBtn.classList.add('hidden');

    if (cat === 'for-you') {
      discoveryItems = rankVideosForForYou();
      renderDiscoveryGrid(discoveryItems, '✨ Đề xuất dành riêng cho bạn');

      var profile = getHabitProfile();
      var apiKey = getConfiguredApiKey();
      var personalizedQuery = buildPersonalizedApiQuery(profile);
      if (apiKey) {
        var reqHabit = personalizedQuery
          ? fetchYouTubeSearch(personalizedQuery).catch(function () { return null; })
          : Promise.resolve(null);
        var reqTrend = fetchYouTubeTrending().catch(function () { return null; });

        Promise.all([reqHabit, reqTrend]).then(function (results) {
          var habitItems = (results[0] && results[0].items) || [];
          var trendItems = (results[1] && results[1].items) || [];
          addToLivePool(habitItems.concat(trendItems));

          // Interleave habit + discovery naturally (70/30) without static fallback pollution
          var combined = [];
          var hList = shuffleArray(habitItems);
          var tList = shuffleArray(trendItems);
          var hi = 0;
          var ti = 0;
          while (hi < hList.length || ti < tList.length) {
            if (hi < hList.length) combined.push(hList[hi++]);
            if (hi < hList.length) combined.push(hList[hi++]);
            if (ti < tList.length) combined.push(tList[ti++]);
          }
          combined = diversifyByChannel(dedupeVideos(combined), 2);
          if (currentCategory === 'for-you' && !currentQuery && combined.length) {
            markSeen(combined);
            discoveryItems = combined;
            renderDiscoveryGrid(discoveryItems, '✨ Đề xuất dành riêng cho bạn');
            if (currentVideo) buildUpNextFor(currentVideo);
          }
        });
      }
      return;
    }

    if (cat === 'all') {
      discoveryItems = CURATED_VIDEOS.slice();
      renderDiscoveryGrid(discoveryItems, 'Tất cả video cho sinh viên');
      return;
    }

    if (cat === 'history') {
      discoveryItems = getWatchHistory();
      renderDiscoveryGrid(discoveryItems, 'Lịch sử đã xem (' + discoveryItems.length + ')');
      return;
    }

    if (cat === 'watchlist') {
      discoveryItems = getWatchlist();
      renderDiscoveryGrid(discoveryItems, 'Danh sách Xem sau (' + discoveryItems.length + ')');
      return;
    }

    if (cat === 'trending') {
      var apiKeyTrend = getConfiguredApiKey();
      if (apiKeyTrend) {
        renderDiscoveryGrid([], 'Đang tải video Thịnh hành Việt Nam...');
        fetchYouTubeTrending()
          .then(function (result) {
            var items = (result && result.items) || [];
            trendingPageToken = (result && result.nextPageToken) || '';
            addToLivePool(items);
            var natural = items.length ? diversifyByChannel(shuffleArray(filterUnseen(items)), 2) : CURATED_VIDEOS.filter(function (v) { return v.trending; });
            markSeen(natural);
            discoveryItems = natural;
            renderDiscoveryGrid(discoveryItems, 'Thịnh hành YouTube Việt Nam');
            if (currentVideo) buildUpNextFor(currentVideo);
          })
          .catch(function (err) {
            discoveryItems = shuffleArray(CURATED_VIDEOS.filter(function (v) { return v.trending; }));
            renderDiscoveryGrid(discoveryItems, 'Thịnh hành đề xuất (dự phòng)');
            showToast('Không gọi được YouTube API (' + err.message + '), đang dùng danh sách đề xuất.');
          });
      } else {
        discoveryItems = shuffleArray(CURATED_VIDEOS.filter(function (v) { return v.trending; }));
        renderDiscoveryGrid(discoveryItems, 'Nổi bật cho sinh viên (gắn YouTube API để xem Thịnh hành VN)');
      }
      return;
    }

    discoveryItems = CURATED_VIDEOS.filter(function (v) {
      return v.category === cat;
    });
    renderDiscoveryGrid(discoveryItems, 'Chủ đề: ' + cat);
  }

  function refreshDiscoveryList() {
    var apiKey = getConfiguredApiKey();

    if (currentQuery) {
      if (apiKey) {
        renderDiscoveryGrid([], 'Đang làm mới kết quả "' + currentQuery + '"...');
        fetchYouTubeSearch(currentQuery, { forceRefresh: true, pageToken: searchPageToken })
          .then(function (result) {
            var items = (result && result.items) || [];
            searchPageToken = (result && result.nextPageToken) || '';
            addToLivePool(items);
            discoveryItems = items.length ? diversifyByChannel(shuffleArray(items), 2) : discoveryItems;
            renderDiscoveryGrid(discoveryItems, 'Kết quả YouTube cho "' + currentQuery + '"');
            if (currentVideo) buildUpNextFor(currentVideo, { randomize: true });
            showToast('Đã làm mới danh sách tìm kiếm');
          })
          .catch(function (err) {
            runLocalKeywordSearch(currentQuery);
            showToast('Lỗi làm mới (' + err.message + ')');
          });
      } else {
        runLocalKeywordSearch(currentQuery);
        showToast('Đã làm mới kết quả');
      }
      return;
    }

    if (currentCategory === 'trending') {
      if (apiKey) {
        renderDiscoveryGrid([], 'Đang làm mới Thịnh hành Việt Nam...');
        fetchYouTubeTrending({ forceRefresh: true, pageToken: trendingPageToken })
          .then(function (result) {
            var items = (result && result.items) || [];
            trendingPageToken = (result && result.nextPageToken) || '';
            addToLivePool(items);
            var natural = items.length ? diversifyByChannel(shuffleArray(filterUnseen(items)), 2) : shuffleArray(CURATED_VIDEOS.filter(function (v) { return v.trending; }));
            markSeen(natural);
            discoveryItems = natural;
            renderDiscoveryGrid(discoveryItems, 'Thịnh hành YouTube Việt Nam');
            if (currentVideo) buildUpNextFor(currentVideo, { randomize: true });
            showToast('Đã làm mới danh sách Thịnh hành!');
          })
          .catch(function (err) {
            discoveryItems = shuffleArray(CURATED_VIDEOS.filter(function (v) { return v.trending; }));
            renderDiscoveryGrid(discoveryItems, 'Thịnh hành đề xuất (dự phòng)');
            showToast('Không thể làm mới (' + err.message + ')');
          });
      } else {
        discoveryItems = shuffleArray(CURATED_VIDEOS.filter(function (v) { return v.trending; }));
        renderDiscoveryGrid(discoveryItems, 'Nổi bật cho sinh viên (gắn YouTube API để xem Thịnh hành VN)');
        showToast('Đã làm mới danh sách nổi bật');
      }
      return;
    }

    if (currentCategory === 'for-you' && apiKey) {
      var qHabit = buildPersonalizedApiQuery(getHabitProfile());
      renderDiscoveryGrid([], 'Đang làm mới đề xuất dành cho bạn...');
      Promise.all([
        qHabit ? fetchYouTubeSearch(qHabit, { forceRefresh: true, pageToken: searchPageToken }).catch(function () { return null; }) : Promise.resolve(null),
        fetchYouTubeTrending({ forceRefresh: true, pageToken: trendingPageToken }).catch(function () { return null; })
      ]).then(function (results) {
        var hItems = (results[0] && results[0].items) || [];
        var tItems = (results[1] && results[1].items) || [];
        if (results[0] && results[0].nextPageToken) searchPageToken = results[0].nextPageToken;
        if (results[1] && results[1].nextPageToken) trendingPageToken = results[1].nextPageToken;
        addToLivePool(hItems.concat(tItems));
        var merged = diversifyByChannel(shuffleArray(filterUnseen(dedupeVideos(hItems.concat(tItems)))), 2);
        if (merged.length) {
          markSeen(merged);
          discoveryItems = merged;
          renderDiscoveryGrid(discoveryItems, '✨ Đề xuất dành riêng cho bạn');
          if (currentVideo) buildUpNextFor(currentVideo, { randomize: true });
          showToast('Đã làm mới đề xuất tự nhiên!');
        } else {
          discoveryItems = rankVideosForForYou();
          renderDiscoveryGrid(discoveryItems, '✨ Đề xuất dành riêng cho bạn');
        }
      });
      return;
    }

    forYouShuffleSeed += 1;
    applyCategoryFilter(currentCategory || 'for-you');
    showToast('Đã làm mới danh sách đề xuất');
  }

  function handleSearchOrUrlSubmit(rawInput) {
    var val = (rawInput || '').trim();
    if (!val) {
      applyCategoryFilter('for-you');
      return;
    }

    // 1. Check if it's a video URL
    var parsed = parseVideoUrl(val);
    if (parsed) {
      currentQuery = '';
      playVideo(parsed, { scrollToPlayer: true });
      showToast('Đã nạp ' + getPlatformLabel(parsed.platform));
      return;
    }

    // 2. Otherwise treat as keyword search & record search habit
    currentQuery = val;
    searchPageToken = '';
    setActiveCategoryChip('');
    recordSearchHabit(val);
    var clearBtn = el('btnClearSearch');
    if (clearBtn) clearBtn.classList.remove('hidden');

    var apiKey = getConfiguredApiKey();
    if (apiKey) {
      renderDiscoveryGrid([], 'Đang tìm "' + val + '" trên YouTube...');
      fetchYouTubeSearch(val)
        .then(function (result) {
          var items = (result && result.items) || [];
          searchPageToken = (result && result.nextPageToken) || '';
          discoveryItems = items;
          renderDiscoveryGrid(discoveryItems, 'Kết quả YouTube cho "' + val + '"');
          if (items.length) {
            buildUpNextFor(currentVideo || items[0]);
          }
        })
        .catch(function (err) {
          runLocalKeywordSearch(val);
          showToast('Lỗi YouTube API: ' + err.message + '. Đã lọc danh sách có sẵn.');
        });
    } else {
      runLocalKeywordSearch(val);
    }
  }

  function runLocalKeywordSearch(query) {
    var q = query.toLowerCase();
    discoveryItems = CURATED_VIDEOS.filter(function (v) {
      return (
        v.title.toLowerCase().indexOf(q) !== -1 ||
        v.channel.toLowerCase().indexOf(q) !== -1 ||
        v.category.toLowerCase().indexOf(q) !== -1
      );
    });
    renderDiscoveryGrid(discoveryItems, 'Kết quả trong thư viện cho "' + query + '"');
  }

  function toggleTheaterMode() {
    isTheaterMode = !isTheaterMode;
    var grid = el('videoWatchGrid');
    var primary = el('videoPrimaryCol');
    var sidebar = el('videoSidebarCol');
    var btn = el('btnToggleTheater');

    if (grid && primary && sidebar) {
      if (isTheaterMode) {
        grid.classList.remove('lg:grid-cols-12');
        primary.classList.remove('lg:col-span-8');
        sidebar.classList.remove('lg:col-span-4');
        if (btn) btn.textContent = 'Thu gọn';
      } else {
        grid.classList.add('lg:grid-cols-12');
        primary.classList.add('lg:col-span-8');
        sidebar.classList.add('lg:col-span-4');
        if (btn) btn.textContent = 'Rạp hát';
      }
    }
  }

  function toggleLandscapeFullscreen() {
    var stage = el('videoPlayerStage');
    if (!stage) return;

    var fsElement = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsElement) {
      try {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch (_) {}
      try {
        if (screen.orientation && typeof screen.orientation.unlock === 'function') {
          screen.orientation.unlock();
        }
      } catch (_) {}
      return;
    }

    var req = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (typeof req === 'function') {
      try {
        var promise = req.call(stage);
        if (promise && typeof promise.then === 'function') {
          promise
            .then(function () {
              try {
                if (screen.orientation && typeof screen.orientation.lock === 'function') {
                  screen.orientation.lock('landscape').catch(function () {});
                }
              } catch (_) {}
            })
            .catch(function () {
              showToast('Hãy xoay ngang điện thoại để xem toàn màn hình.');
            });
        }
      } catch (_) {
        showToast('Hãy xoay ngang điện thoại để xem toàn màn hình.');
      }
    } else {
      showToast('Hãy xoay ngang điện thoại để xem toàn màn hình.');
    }
  }

  function updateApiStatusBadge() {
    var badge = el('ytApiStatusBadge');
    if (!badge) return;
    var hasKey = Boolean(getConfiguredApiKey());
    if (hasKey) {
      badge.textContent = 'API: Đã bật';
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition whitespace-nowrap';
    } else {
      badge.textContent = 'API YouTube';
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition whitespace-nowrap';
    }
  }

  function openApiModal() {
    var modal = el('modalYtApiConfig');
    var input = el('inputYtApiKey');
    if (input) {
      try {
        input.value = localStorage.getItem(YT_API_KEY_STORAGE) || '';
      } catch (_) {}
    }
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  }

  function closeApiModal() {
    var modal = el('modalYtApiConfig');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function bindEvents() {
    var formSearch = el('formVideoSearch');
    var inputSearch = el('inputVideoSearch');
    var clearBtn = el('btnClearSearch');

    if (formSearch && inputSearch) {
      formSearch.addEventListener('submit', function (e) {
        e.preventDefault();
        handleSearchOrUrlSubmit(inputSearch.value);
      });
    }

    if (clearBtn && inputSearch) {
      clearBtn.addEventListener('click', function () {
        inputSearch.value = '';
        applyCategoryFilter('for-you');
        inputSearch.focus();
      });
    }

    // Topic chips
    document.querySelectorAll('[data-video-cat]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var cat = chip.getAttribute('data-video-cat') || 'for-you';
        applyCategoryFilter(cat);
      });
    });

    // Habit Banner & Refresh actions
    var btnRefreshUpNext = el('btnRefreshUpNext');
    if (btnRefreshUpNext) {
      btnRefreshUpNext.addEventListener('click', refreshUpNextList);
    }

    var btnRefreshDiscovery = el('btnRefreshDiscovery');
    if (btnRefreshDiscovery) {
      btnRefreshDiscovery.addEventListener('click', refreshDiscoveryList);
    }

    var btnReset = el('btnResetHabits');
    if (btnReset) {
      btnReset.addEventListener('click', resetHabits);
    }

    // Up Next click
    var upNextEl = el('upNextList');
    if (upNextEl) {
      upNextEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-upnext-index]');
        if (!btn) return;
        var idx = Number(btn.getAttribute('data-upnext-index'));
        if (upNextItems[idx]) {
          playVideo(upNextItems[idx], { scrollToPlayer: true });
        }
      });
    }

    // Discovery grid click
    var gridEl = el('videoDiscoveryGrid');
    if (gridEl) {
      gridEl.addEventListener('click', function (e) {
        var card = e.target.closest('[data-discovery-index]');
        if (!card) return;
        var idx = Number(card.getAttribute('data-discovery-index'));
        if (discoveryItems[idx]) {
          playVideo(discoveryItems[idx], { scrollToPlayer: true });
          renderDiscoveryGrid(discoveryItems, el('videoGridHeading') ? el('videoGridHeading').textContent : '');
        }
      });
    }

    // Player controls
    var btnNext = el('btnPlayNextVideo');
    if (btnNext) btnNext.addEventListener('click', playNextVideo);

    var btnAspect = el('btnToggleAspect');
    if (btnAspect) {
      btnAspect.addEventListener('click', function () {
        applyAspectClass(!isAspect916);
      });
    }

    var btnFullscreen = el('btnLandscapeFullscreen');
    if (btnFullscreen) {
      btnFullscreen.addEventListener('click', toggleLandscapeFullscreen);
    }

    var btnTheater = el('btnToggleTheater');
    if (btnTheater) btnTheater.addEventListener('click', toggleTheaterMode);

    var btnSave = el('btnSaveToWatchlist');
    if (btnSave) {
      btnSave.addEventListener('click', function () {
        toggleWatchlist(currentVideo);
      });
    }

    // API Modal
    var btnOpenApi = el('btnOpenYtApiModal');
    if (btnOpenApi) btnOpenApi.addEventListener('click', openApiModal);

    var btnCloseApi = el('btnCloseYtApiModal');
    if (btnCloseApi) btnCloseApi.addEventListener('click', closeApiModal);

    var modal = el('modalYtApiConfig');
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeApiModal();
      });
    }

    var formApi = el('formYtApiKey');
    if (formApi) {
      formApi.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = el('inputYtApiKey');
        var val = input ? input.value.trim() : '';
        try {
          if (val) {
            localStorage.setItem(YT_API_KEY_STORAGE, val);
            showToast('Đã lưu YouTube API Key. Bạn có thể tìm kiếm & xem Thịnh hành!');
          } else {
            localStorage.removeItem(YT_API_KEY_STORAGE);
            showToast('Đã xóa YouTube API Key cá nhân.');
          }
        } catch (_) {}
        updateApiStatusBadge();
        closeApiModal();
      });
    }

    var btnClearApi = el('btnClearYtApiKey');
    if (btnClearApi) {
      btnClearApi.addEventListener('click', function () {
        var input = el('inputYtApiKey');
        if (input) input.value = '';
        try {
          localStorage.removeItem(YT_API_KEY_STORAGE);
        } catch (_) {}
        updateApiStatusBadge();
        closeApiModal();
        showToast('Đã xóa YouTube API Key');
      });
    }
  }

  function init() {
    updateApiStatusBadge();
    bindEvents();
    applyCategoryFilter('for-you');
    var initialVideo = discoveryItems[0] || CURATED_VIDEOS[0];
    playVideo(initialVideo, { scrollToPlayer: false, skipHabitRecord: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
