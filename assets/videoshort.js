(function () {
  'use strict';

  var WATCHLIST_KEY = 'chamcong_video_watchlist_v1';
  var HABIT_PROFILE_KEY = 'chamcong_video_profile_v1';
  var SHORTS_LIKES_KEY = 'chamcong_shorts_likes_v1';
  var YT_API_KEY_STORAGE = 'chamcong_yt_api_key_v1';
  var YT_CACHE_KEY = 'chamcong_yt_api_cache_v1';
  var YT_CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes
  var MAX_CACHE_ENTRIES = 35;

  var STOP_WORDS = {
    va: 1, và: 1, cua: 1, của: 1, cho: 1, voi: 1, với: 1, trong: 1, khi: 1,
    la: 1, là: 1, cac: 1, các: 1, mot: 1, một: 1, nhung: 1, những: 1,
    the: 1, and: 1, for: 1, with: 1, from: 1, that: 1, this: 1, how: 1,
    to: 1, in: 1, on: 1, of: 1, a: 1, an: 1, is: 1, are: 1, be: 1,
    video: 1, youtube: 1, shorts: 1, short: 1
  };

  // 12 verified embeddable YouTube IDs (used strictly as offline / no-API fallback)
  var CURATED_SHORTS = [
    {
      id: 'lTRiuFIWV54',
      platform: 'youtube',
      title: '1 A.M Study Session - Beat thư giãn cho ca tối',
      channel: 'Lofi Girl',
      category: 'Nhạc Chill Ngắn',
      trending: true,
      url: 'https://www.youtube.com/watch?v=lTRiuFIWV54'
    },
    {
      id: '4xDzrJKXOOY',
      platform: 'youtube',
      title: 'Synthwave Radio - Nhịp điệu năng lượng tích cực',
      channel: 'Lofi Girl',
      category: 'Nhạc Chill Ngắn',
      trending: false,
      url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY'
    },
    {
      id: '5qap5aO4i9A',
      platform: 'youtube',
      title: 'Nhạc Lo-fi không lời tập trung học bài & làm việc',
      channel: 'Chillhop Music',
      category: 'Nhạc Chill Ngắn',
      trending: true,
      url: 'https://www.youtube.com/watch?v=5qap5aO4i9A'
    },
    {
      id: 'NuIAYHVeFYs',
      platform: 'youtube',
      title: 'Nhạc Jazz & Bossa Nova không gian quán cà phê F&B',
      channel: 'Cafe Music BGM',
      category: 'Mẹo F&B',
      trending: false,
      url: 'https://www.youtube.com/watch?v=NuIAYHVeFYs'
    },
    {
      id: 'H14bBuluwB8',
      platform: 'youtube',
      title: 'Grit: Sức mạnh của đam mê và sự kiên trì (Tiếng Anh)',
      channel: 'TED',
      category: 'Tiếng Anh 1 Phút',
      trending: true,
      url: 'https://www.youtube.com/watch?v=H14bBuluwB8'
    },
    {
      id: 'arj7oStGLkU',
      platform: 'youtube',
      title: 'Bên trong tâm trí người hay trì hoãn - Luyện nghe TED',
      channel: 'TED',
      category: 'Tiếng Anh 1 Phút',
      trending: true,
      url: 'https://www.youtube.com/watch?v=arj7oStGLkU'
    },
    {
      id: 'iCvmsMzlF7o',
      platform: 'youtube',
      title: 'The power of vulnerability - Luyện nghe tiếng Anh',
      channel: 'TED',
      category: 'Tiếng Anh 1 Phút',
      trending: false,
      url: 'https://www.youtube.com/watch?v=iCvmsMzlF7o'
    },
    {
      id: 'IlU-zDU6aQ0',
      platform: 'youtube',
      title: 'Study Less Study Smart: Phương pháp học tập hiệu quả',
      channel: 'College Info Geek',
      category: 'Mẹo Học Tập',
      trending: true,
      url: 'https://www.youtube.com/watch?v=IlU-zDU6aQ0'
    },
    {
      id: 'iONDebHX9qk',
      platform: 'youtube',
      title: 'Quản lý thời gian vừa đi học vừa đi làm thêm hiệu quả',
      channel: 'Ali Abdaal',
      category: 'Mẹo Học Tập',
      trending: true,
      url: 'https://www.youtube.com/watch?v=iONDebHX9qk'
    },
    {
      id: 'mPZkdNFkNps',
      platform: 'youtube',
      title: 'Âm thanh mưa rơi nhẹ nhàng giúp dịu mắt và thư giãn',
      channel: 'Rain Sounds',
      category: 'Giải Trí Ngắn',
      trending: false,
      url: 'https://www.youtube.com/watch?v=mPZkdNFkNps'
    },
    {
      id: '1ZYbU82GVz4',
      platform: 'youtube',
      title: 'Nhạc thiền nhẹ nhàng giải tỏa căng thẳng sau ca làm',
      channel: 'Soothing Relaxation',
      category: 'Mẹo F&B',
      trending: false,
      url: 'https://www.youtube.com/watch?v=1ZYbU82GVz4'
    },
    {
      id: '9bZkp7q19f0',
      platform: 'youtube',
      title: 'Nhịp điệu sôi động nạp lại năng lượng giờ giải lao',
      channel: 'Music Hits',
      category: 'Giải Trí Ngắn',
      trending: true,
      url: 'https://www.youtube.com/watch?v=9bZkp7q19f0'
    }
  ];

  // 12 diverse Vietnamese Trending Shorts discovery seeds
  var TRENDING_DISCOVERY_SEEDS = [
    'hài hước giải trí #shorts',
    'nhạc hot tiktok việt nam #shorts',
    'ẩm thực đường phố ngon #shorts',
    'review công nghệ hay #shorts',
    'mẹo vặt cuộc sống hữu ích #shorts',
    'highlight game việt nam #shorts',
    'thể thao bóng đá #shorts',
    'du lịch khám phá việt nam #shorts',
    'anime manga review #shorts',
    'vlog sinh viên đi làm #shorts',
    'sự thật thú vị khoa học #shorts',
    'xu hướng việt nam hôm nay #shorts'
  ];

  var TOPIC_API_QUERIES = {
    'Mẹo F&B': ['mẹo pha chế cà phê #shorts', 'kỹ năng phục vụ f&b #shorts', 'barista latte art #shorts'],
    'Mẹo Học Tập': ['mẹo học tập hiệu quả #shorts', 'quản lý thời gian sinh viên #shorts', 'ghi chú bài giảng nhanh #shorts'],
    'Tiếng Anh 1 Phút': ['học tiếng anh 1 phút #shorts', 'tiếng anh giao tiếp hàng ngày #shorts', 'từ vựng tiếng anh hay #shorts'],
    'Nhạc Chill Ngắn': ['nhạc lofi chill ngắn #shorts', 'nhạc thư giãn học bài #shorts', 'nhạc acoustic nhẹ nhàng #shorts'],
    'Giải Trí Ngắn': ['video giải trí hài hước #shorts', 'khoảnh khắc thú vị #shorts', 'thú cưng đáng yêu #shorts']
  };

  // State
  var queue = CURATED_SHORTS.slice();
  var currentIndex = 0;
  var currentCategory = 'for-you';
  var currentQuery = '';
  var toastTimer = null;
  var engagementTimer = null;
  var userHasInteracted = false;
  var consecutiveErrorCount = 0;
  var currentNextPageToken = '';
  var isRefreshingQueue = false;
  var seenVideoIds = {};
  var lastTrendingSeeds = [];
  var habitQueryCursor = 0;

  // YouTube IFrame API state
  var ytPlayer = null;
  var ytApiScriptRequested = false;
  var ytApiReady = false;
  var pendingYtVideoId = null;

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

  var decodeTextarea = null;
  function decodeHtmlEntities(str) {
    if (!str) return '';
    if (!decodeTextarea) decodeTextarea = document.createElement('textarea');
    decodeTextarea.innerHTML = String(str);
    return decodeTextarea.value;
  }

  function showToast(msg) {
    var toast = el('shortsToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.add('hidden');
    }, 2600);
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

  function getThumbnailUrl(item) {
    if (item.thumbnail) return item.thumbnail;
    if (item.platform === 'youtube' && item.id) {
      return 'https://i.ytimg.com/vi/' + encodeURIComponent(item.id) + '/hqdefault.jpg';
    }
    return '';
  }

  function getPlatformLabel(platform) {
    var map = {
      youtube: 'YouTube Shorts',
      tiktok: 'TikTok',
      facebook: 'Facebook Reel',
      vimeo: 'Vimeo',
      dailymotion: 'Dailymotion'
    };
    return map[platform] || 'Short';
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

  // Interleave channels so no single channel dominates or appears back-to-back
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

    // Interleave adjacent identical channels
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
    if (Object.keys(seenVideoIds).length > 160) {
      seenVideoIds = {};
    }
    (items || []).forEach(function (it) {
      if (it && it.id) seenVideoIds[it.id] = true;
    });
  }

  function filterUnseen(items) {
    var fresh = items.filter(function (it) { return it && it.id && !seenVideoIds[it.id]; });
    if (fresh.length >= 6) return fresh;
    // Reset seen pool if we exhausted most candidates
    seenVideoIds = {};
    return items;
  }

  // --- Likes & Watchlist ---
  function getLikedShorts() {
    try {
      var raw = localStorage.getItem(SHORTS_LIKES_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveLikedShorts(list) {
    try {
      localStorage.setItem(SHORTS_LIKES_KEY, JSON.stringify(list.slice(0, 60)));
    } catch (_) {}
  }

  function isShortLiked(item) {
    if (!item) return false;
    return getLikedShorts().some(function (x) {
      return x.url === item.url || (x.id && item.id && x.id === item.id && x.platform === item.platform);
    });
  }

  function toggleShortLike(item) {
    if (!item) return;
    userHasInteracted = true;
    var list = getLikedShorts();
    var idx = list.findIndex(function (x) {
      return x.url === item.url || (x.id && item.id && x.id === item.id && x.platform === item.platform);
    });
    if (idx >= 0) {
      list.splice(idx, 1);
      saveLikedShorts(list);
      showToast('Đã bỏ thích Short');
    } else {
      list.unshift({
        id: item.id || '',
        platform: item.platform || 'youtube',
        title: item.title || 'Video ngắn',
        channel: item.channel || getPlatformLabel(item.platform),
        category: item.category || 'Đã thích',
        thumbnail: item.thumbnail || getThumbnailUrl(item),
        url: item.url
      });
      saveLikedShorts(list);
      recordHabit(item, 3.0);
      showToast('Đã thích Short');
    }
    updateLikeButton();
    if (currentCategory === 'liked') {
      applyCategoryFilter('liked');
    }
  }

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

  function isInWatchlist(item) {
    if (!item) return false;
    return getWatchlist().some(function (x) {
      return x.url === item.url || (x.id && item.id && x.id === item.id && x.platform === item.platform);
    });
  }

  function toggleWatchlist(item) {
    if (!item) return;
    userHasInteracted = true;
    var list = getWatchlist();
    var idx = list.findIndex(function (x) {
      return x.url === item.url || (x.id && item.id && x.id === item.id && x.platform === item.platform);
    });
    if (idx >= 0) {
      list.splice(idx, 1);
      saveWatchlist(list);
      showToast('Đã bỏ khỏi Xem sau');
    } else {
      list.unshift({
        id: item.id || '',
        platform: item.platform || 'youtube',
        title: item.title || 'Video ngắn',
        channel: item.channel || getPlatformLabel(item.platform),
        category: item.category || 'Xem sau',
        aspect: '9:16',
        thumbnail: item.thumbnail || getThumbnailUrl(item),
        url: item.url
      });
      saveWatchlist(list);
      recordHabit(item, 2.5);
      showToast('Đã lưu vào Xem sau');
    }
    updateSaveButton();
  }

  // --- Shared Habit Engine ---
  function getHabitProfile() {
    try {
      var raw = localStorage.getItem(HABIT_PROFILE_KEY);
      if (!raw) {
        return { categoryScores: {}, channelScores: {}, keywordScores: {}, searchTerms: [], totalPlays: 0, updatedAt: 0 };
      }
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
      return { categoryScores: {}, channelScores: {}, keywordScores: {}, searchTerms: [], totalPlays: 0, updatedAt: 0 };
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
    var tokens = String(text)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(function (t) {
        return t && t.length >= 2 && !STOP_WORDS[t] && !/^\d+$/.test(t);
      });
    var unique = [];
    tokens.forEach(function (t) {
      if (unique.indexOf(t) === -1) unique.push(t);
    });
    return unique.slice(0, 8);
  }

  function recordHabit(item, weight) {
    if (!item) return;
    var w = Number(weight) || 1;
    var profile = getHabitProfile();
    if (item.category && item.category !== 'Liên kết ngoài' && item.category !== 'YouTube Shorts') {
      profile.categoryScores[item.category] = (profile.categoryScores[item.category] || 0) + w;
    }
    if (item.channel && item.channel !== 'YouTube' && item.channel !== 'TikTok' && item.channel !== 'Facebook Reel') {
      profile.channelScores[item.channel] = (profile.channelScores[item.channel] || 0) + w;
    }
    extractKeywords(item.title).forEach(function (kw) {
      profile.keywordScores[kw] = (profile.keywordScores[kw] || 0) + w * 0.6;
    });
    if (w >= 1) profile.totalPlays += 1;
    saveHabitProfile(profile);
    updateHabitText();
  }

  function recordSearchHabit(query) {
    var q = (query || '').trim();
    if (!q) return;
    var profile = getHabitProfile();
    profile.searchTerms = [q].concat(
      profile.searchTerms.filter(function (s) { return s.toLowerCase() !== q.toLowerCase(); })
    ).slice(0, 8);
    extractKeywords(q).forEach(function (kw) {
      profile.keywordScores[kw] = (profile.keywordScores[kw] || 0) + 2.0;
    });
    saveHabitProfile(profile);
    updateHabitText();
  }

  function getTopKeys(map, limit) {
    return Object.keys(map || {})
      .sort(function (a, b) { return (map[b] || 0) - (map[a] || 0); })
      .slice(0, limit);
  }

  function getTimeSlotShortsCategories() {
    var hour = new Date().getHours();
    if (hour >= 6 && hour <= 11) return ['Mẹo Học Tập', 'Mẹo F&B'];
    if (hour >= 12 && hour <= 20) return ['Tiếng Anh 1 Phút', 'Mẹo F&B'];
    return ['Nhạc Chill Ngắn', 'Giải Trí Ngắn'];
  }

  function updateHabitText() {
    var textEl = el('shortsHabitText');
    if (!textEl) return;

    if (currentQuery) {
      textEl.textContent = 'Đang phát kết quả tìm kiếm "' + currentQuery + '" • Bấm ↻ Làm mới để xem thêm.';
      return;
    }
    if (currentCategory === 'trending') {
      textEl.textContent = '🔥 Shorts Thịnh hành đa chủ đề tại Việt Nam • Bấm ↻ Làm mới để đổi luồng video mới.';
      return;
    }
    if (currentCategory === 'liked') {
      textEl.textContent = '♥ Danh sách Shorts bạn đã thích • Lưu cục bộ trên thiết bị của bạn.';
      return;
    }
    if (currentCategory !== 'for-you') {
      textEl.textContent = 'Chủ đề "' + currentCategory + '" • Bấm ↻ Làm mới để khám phá thêm Shorts cùng chủ đề.';
      return;
    }

    var profile = getHabitProfile();
    var topCat = getTopKeys(profile.categoryScores, 1)[0];
    var topCh = getTopKeys(profile.channelScores, 1)[0];
    var topSearch = (profile.searchTerms || [])[0];

    if (!topCat && !topCh && !topSearch) {
      textEl.textContent = 'Đề xuất tự nhiên theo khung giờ hiện tại • Bấm ↻ Làm mới để đổi gợi ý mới.';
      return;
    }
    var parts = [];
    if (topCat) parts.push('gu ' + topCat);
    if (topCh) parts.push('kênh ' + topCh);
    if (topSearch) parts.push('từ khóa "' + topSearch + '"');
    textEl.textContent = 'Đề xuất tự nhiên theo gu của bạn (kèm khám phá mới): ' + parts.join(' • ');
  }

  function scoreShortItem(item, profile, likedSet) {
    var score = Math.random() * 2.4; // gentle natural randomness
    if (item.category && profile.categoryScores[item.category]) {
      score += Math.min(profile.categoryScores[item.category], 6) * 1.4;
    }
    if (item.channel && profile.channelScores[item.channel]) {
      score += Math.min(profile.channelScores[item.channel], 6) * 1.6;
    }
    extractKeywords(item.title).forEach(function (kw) {
      if (profile.keywordScores[kw]) score += Math.min(profile.keywordScores[kw], 5) * 1.1;
    });
    if (likedSet[item.url]) score += 1.2;
    if (item.category && getTimeSlotShortsCategories().indexOf(item.category) !== -1) {
      score += 1.4;
    }
    if (item.trending) score += 0.6;
    return score;
  }

  function dedupeShorts(list) {
    var seen = {};
    var out = [];
    list.forEach(function (it) {
      if (!it || !it.url) return;
      var key = it.id && it.platform ? it.platform + ':' + it.id : it.url;
      if (!seen[key]) {
        seen[key] = true;
        out.push(it);
      }
    });
    return out;
  }

  // Only used when API key is missing or API request fails
  function rankFallbackShorts() {
    var profile = getHabitProfile();
    var liked = getLikedShorts();
    var likedSet = {};
    liked.forEach(function (x) { likedSet[x.url] = true; });
    var pool = dedupeShorts([].concat(CURATED_SHORTS, liked));
    var scored = pool
      .map(function (it) {
        return Object.assign({}, it, { _score: scoreShortItem(it, profile, likedSet) });
      })
      .sort(function (a, b) { return b._score - a._score; });
    return diversifyByChannel(scored, 2);
  }

  // Rotate across all stored user habit signals instead of locking on 1 query
  function buildHabitQueriesList(profile) {
    var candidates = [];
    (profile.searchTerms || []).forEach(function (term) {
      if (term) candidates.push(term + ' #shorts');
    });
    getTopKeys(profile.channelScores, 2).forEach(function (ch) {
      candidates.push(ch + ' #shorts');
    });
    getTopKeys(profile.categoryScores, 2).forEach(function (cat) {
      candidates.push(cat + ' #shorts');
    });
    var topKws = getTopKeys(profile.keywordScores, 4);
    if (topKws.length >= 2) {
      candidates.push(topKws.slice(0, 2).join(' ') + ' #shorts');
    }
    // Deduplicate
    var unique = [];
    candidates.forEach(function (c) {
      if (unique.indexOf(c) === -1) unique.push(c);
    });
    return unique;
  }

  function pickTwoTrendingSeeds() {
    var available = TRENDING_DISCOVERY_SEEDS.filter(function (s) {
      return lastTrendingSeeds.indexOf(s) === -1;
    });
    if (available.length < 2) available = TRENDING_DISCOVERY_SEEDS.slice();
    var shuffled = shuffleArray(available);
    var picked = shuffled.slice(0, 2);
    lastTrendingSeeds = picked;
    return picked;
  }

  function pickRandomSeed() {
    var idx = Math.floor(Math.random() * TRENDING_DISCOVERY_SEEDS.length);
    return TRENDING_DISCOVERY_SEEDS[idx];
  }

  // --- YouTube Data API v3 Shorts ---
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
        keys.sort(function (a, b) { return (cache[a].ts || 0) - (cache[b].ts || 0); });
        delete cache[keys[0]];
      }
      cache[cacheKey] = { ts: Date.now(), data: data };
      localStorage.setItem(YT_CACHE_KEY, JSON.stringify(cache));
    } catch (_) {}
  }

  function getRecentPublishedAfterIso(days) {
    var ms = (Number(days) || 30) * 24 * 60 * 60 * 1000;
    return new Date(Date.now() - ms).toISOString();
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

  function setQueueLoading(isLoading, message) {
    isRefreshingQueue = Boolean(isLoading);
    var btn = el('btnRefreshShortsQueue');
    if (btn) {
      btn.disabled = isRefreshingQueue;
      btn.textContent = isRefreshingQueue ? 'Đang tải...' : '↻ Làm mới';
      if (isRefreshingQueue) {
        btn.classList.add('opacity-60', 'cursor-not-allowed');
      } else {
        btn.classList.remove('opacity-60', 'cursor-not-allowed');
      }
    }
    if (isRefreshingQueue && message) {
      var listEl = el('shortsQueueList');
      if (listEl) {
        listEl.innerHTML = '<p class="text-xs text-indigo-600 font-medium py-6 text-center animate-pulse">' + escapeHtml(message) + '</p>';
      }
    }
  }

  function fetchYouTubeShorts(query, order, opts) {
    var apiKey = getConfiguredApiKey();
    if (!apiKey) return Promise.reject(new Error('NO_API_KEY'));

    var options = opts || {};
    var sortOrder = order || 'relevance';
    var finalQuery = (query || '#shorts').trim();
    if (finalQuery.toLowerCase().indexOf('short') === -1) {
      finalQuery += ' #shorts';
    }

    var pageToken = options.pageToken || '';
    var publishedAfter = options.publishedAfter || '';
    var cacheKey = 'shorts3:' + getRegionCode() + ':' + sortOrder + ':' + pageToken + ':' + finalQuery.toLowerCase();

    if (!options.forceRefresh) {
      var cached = readApiCache(cacheKey);
      if (cached) {
        if (Array.isArray(cached)) {
          return Promise.resolve({ items: cached, nextPageToken: '' });
        }
        return Promise.resolve(cached);
      }
    }

    var endpoint =
      'https://www.googleapis.com/youtube/v3/search' +
      '?part=snippet' +
      '&type=video' +
      '&videoDuration=short' +
      '&videoEmbeddable=true' +
      '&safeSearch=moderate' +
      '&order=' + encodeURIComponent(sortOrder) +
      '&regionCode=' + encodeURIComponent(getRegionCode()) +
      '&maxResults=12' +
      '&q=' + encodeURIComponent(finalQuery) +
      (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '') +
      (publishedAfter ? '&publishedAfter=' + encodeURIComponent(publishedAfter) : '') +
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
        var items = Array.isArray(json.items) ? json.items : [];
        var mapped = items
          .filter(function (it) { return it && it.id && it.id.videoId; })
          .map(function (it) {
            var vid = it.id.videoId;
            var snippet = it.snippet || {};
            var thumbs = snippet.thumbnails || {};
            var thumbUrl = (thumbs.high && thumbs.high.url) || (thumbs.medium && thumbs.medium.url) || (thumbs.default && thumbs.default.url) || '';
            return {
              id: vid,
              platform: 'youtube',
              title: decodeHtmlEntities(snippet.title || 'YouTube Shorts'),
              channel: decodeHtmlEntities(snippet.channelTitle || 'YouTube'),
              category: 'YouTube Shorts',
              thumbnail: thumbUrl,
              url: 'https://www.youtube.com/shorts/' + encodeURIComponent(vid)
            };
          });
        var payload = { items: mapped, nextPageToken: json.nextPageToken || '' };
        writeApiCache(cacheKey, payload);
        return payload;
      });
  }

  // --- URL Parser ---
  function parseShortUrl(rawUrl) {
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

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
      var videoId = '';
      if (host === 'youtu.be') {
        videoId = pathname.split('/').filter(Boolean)[0] || '';
      } else if (pathname.indexOf('/shorts/') === 0 || pathname.indexOf('/embed/') === 0) {
        videoId = pathname.split('/')[2] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
      if (videoId) {
        return {
          id: videoId,
          platform: 'youtube',
          title: 'YouTube Shorts (' + videoId + ')',
          channel: 'YouTube Shorts',
          category: 'Liên kết ngoài',
          url: 'https://www.youtube.com/shorts/' + encodeURIComponent(videoId)
        };
      }
    }

    if (host.indexOf('tiktok.com') !== -1) {
      var ttMatch = pathname.match(/\/video\/(\d+)/);
      if (ttMatch && ttMatch[1]) {
        return {
          id: ttMatch[1],
          platform: 'tiktok',
          title: 'Video TikTok (' + ttMatch[1] + ')',
          channel: 'TikTok',
          category: 'Liên kết ngoài',
          url: input,
          embedUrl: 'https://www.tiktok.com/embed/v2/' + encodeURIComponent(ttMatch[1])
        };
      }
      return {
        id: '',
        platform: 'tiktok',
        title: 'Link rút gọn TikTok (cần mở tab mới)',
        channel: 'TikTok',
        category: 'Liên kết ngoài',
        url: input,
        embedBlocked: true
      };
    }

    if (host === 'facebook.com' || host === 'm.facebook.com' || host === 'fb.watch' || host === 'web.facebook.com') {
      return {
        id: '',
        platform: 'facebook',
        title: 'Facebook Reel / Video',
        channel: 'Facebook',
        category: 'Liên kết ngoài',
        url: input,
        embedUrl: 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(input) + '&show_text=false&autoplay=true'
      };
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      var vimeoMatch = pathname.match(/\/(\d+)/);
      if (vimeoMatch && vimeoMatch[1]) {
        return {
          id: vimeoMatch[1],
          platform: 'vimeo',
          title: 'Vimeo (' + vimeoMatch[1] + ')',
          channel: 'Vimeo',
          category: 'Liên kết ngoài',
          url: input,
          embedUrl: 'https://player.vimeo.com/video/' + encodeURIComponent(vimeoMatch[1]) + '?autoplay=1'
        };
      }
    }

    if (host === 'dailymotion.com' || host === 'dai.ly') {
      var dmMatch = pathname.match(/\/(?:video\/)?([a-zA-Z0-9]+)/);
      if (dmMatch && dmMatch[1]) {
        return {
          id: dmMatch[1],
          platform: 'dailymotion',
          title: 'Dailymotion (' + dmMatch[1] + ')',
          channel: 'Dailymotion',
          category: 'Liên kết ngoài',
          url: input,
          embedUrl: 'https://www.dailymotion.com/embed/video/' + encodeURIComponent(dmMatch[1]) + '?autoplay=1'
        };
      }
    }

    return null;
  }

  // --- YouTube IFrame Player API ---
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
    var ytMount = el('shortsYtMount');
    if (ytMount) ytMount.classList.add('hidden');
  }

  function mountOrLoadYtPlayer(videoId) {
    var ytMount = el('shortsYtMount');
    var iframe = el('shortsEmbedIframe');
    var placeholder = el('shortsPlaceholder');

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

    ytPlayer = new window.YT.Player('shortsYtMount', {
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
          // 1 === YT.PlayerState.PLAYING
          if (event && event.data === 1) {
            consecutiveErrorCount = 0;
          }
          // 0 === YT.PlayerState.ENDED
          if (event && event.data === 0) {
            var active = queue[currentIndex];
            if (active) recordHabit(active, 2.0);
            var toggle = el('toggleShortsAutoNext');
            if (toggle && toggle.checked && queue.length > 1) {
              nextShort();
            } else if (ytPlayer && typeof ytPlayer.playVideo === 'function') {
              ytPlayer.playVideo();
            }
          }
        },
        onError: function () {
          consecutiveErrorCount += 1;
          if (consecutiveErrorCount <= 3 && queue.length > 1) {
            showToast('Bỏ qua video bị chặn nhúng...');
            nextShort();
          } else {
            showToast('Short này không cho phép phát nhúng. Nhấn "↗ Gốc" để xem trên YouTube.');
          }
        }
      }
    });
  }

  // --- UI Updates & Playback ---
  function updateLikeButton() {
    var item = queue[currentIndex];
    var liked = isShortLiked(item);
    var labelText = liked ? 'Đã thích' : 'Thích';

    var btnDesktop = el('btnShortLike');
    var labelDesktop = el('shortsLikeLabel');
    if (labelDesktop) labelDesktop.textContent = labelText;
    if (btnDesktop) {
      if (liked) {
        btnDesktop.classList.add('bg-rose-50', 'text-rose-600', 'border-rose-200');
        btnDesktop.classList.remove('bg-white', 'text-slate-700', 'border-slate-200');
      } else {
        btnDesktop.classList.remove('bg-rose-50', 'text-rose-600', 'border-rose-200');
        btnDesktop.classList.add('bg-white', 'text-slate-700', 'border-slate-200');
      }
    }

    var btnMobile = el('btnShortLikeMobile');
    var labelMobile = el('shortsLikeLabelMobile');
    if (labelMobile) labelMobile.textContent = labelText;
    if (btnMobile) {
      if (liked) {
        btnMobile.classList.add('bg-rose-50', 'text-rose-600', 'border-rose-200');
        btnMobile.classList.remove('bg-white', 'text-slate-700', 'border-slate-200');
      } else {
        btnMobile.classList.remove('bg-rose-50', 'text-rose-600', 'border-rose-200');
        btnMobile.classList.add('bg-white', 'text-slate-700', 'border-slate-200');
      }
    }
  }

  function updateSaveButton() {
    var item = queue[currentIndex];
    var saved = isInWatchlist(item);
    var text = saved ? '✓ Đã lưu' : '★ Lưu';

    [el('btnShortSave'), el('btnShortSaveMobile')].forEach(function (btn) {
      if (!btn) return;
      btn.textContent = text;
      if (saved) {
        btn.classList.add('bg-indigo-50', 'text-indigo-700', 'border-indigo-200');
        btn.classList.remove('bg-white', 'text-slate-700', 'border-slate-200');
      } else {
        btn.classList.remove('bg-indigo-50', 'text-indigo-700', 'border-indigo-200');
        btn.classList.add('bg-white', 'text-slate-700', 'border-slate-200');
      }
    });
  }

  function renderQueueList() {
    var listEl = el('shortsQueueList');
    if (!listEl) return;

    if (!queue.length) {
      listEl.innerHTML = '<p class="text-xs text-slate-500 py-6 text-center">Chưa có Short nào trong danh sách này.</p>';
      return;
    }

    listEl.innerHTML = queue
      .map(function (item, idx) {
        var thumb = getThumbnailUrl(item);
        var isActive = idx === currentIndex;
        var activeCls = isActive ? 'bg-indigo-50/80 border-indigo-300 ring-1 ring-indigo-300' : 'bg-white border-slate-100 hover:bg-slate-50';
        var thumbHtml = thumb
          ? '<img src="' + escapeHtml(thumb) + '" alt="" loading="lazy" class="w-full h-full object-cover" />'
          : '<div class="w-full h-full flex items-center justify-center bg-slate-200 text-slate-500 text-[10px] font-semibold">Short</div>';

        return (
          '<button type="button" data-short-index="' + idx + '" class="w-full flex items-center gap-2.5 p-2 rounded-xl border text-left transition ' + activeCls + '">' +
            '<div class="w-12 h-16 rounded-lg overflow-hidden bg-slate-100 shrink-0 relative">' +
              thumbHtml +
              (isActive ? '<span class="absolute inset-0 bg-indigo-600/20"></span>' : '') +
            '</div>' +
            '<div class="min-w-0 flex-1">' +
              '<p class="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug">' + escapeHtml(item.title) + '</p>' +
              '<p class="text-[11px] text-slate-500 mt-1 truncate">' + escapeHtml(item.channel || getPlatformLabel(item.platform)) + '</p>' +
            '</div>' +
          '</button>'
        );
      })
      .join('');
  }

  function playShortAt(index, options) {
    if (!queue.length) return;
    if (index < 0) index = queue.length - 1;
    if (index >= queue.length) index = 0;
    currentIndex = index;

    var item = queue[currentIndex];
    var posBadge = el('shortsPositionBadge');
    var titleEl = el('shortsCurrentTitle');
    var channelEl = el('shortsChannelName');
    var catEl = el('shortsCategoryBadge');
    var platEl = el('shortsPlatformBadge');
    var extBtn = el('btnShortExternal');
    var extBtnMobile = el('btnShortExternalMobile');

    if (posBadge) posBadge.textContent = (currentIndex + 1) + ' / ' + queue.length;
    if (titleEl) titleEl.textContent = item.title || 'Video ngắn';
    if (channelEl) channelEl.textContent = item.channel || 'Kênh Shorts';
    if (catEl) catEl.textContent = item.category || 'Shorts';
    if (platEl) platEl.textContent = getPlatformLabel(item.platform);
    var extHref = item.url || 'https://www.youtube.com/shorts';
    if (extBtn) extBtn.href = extHref;
    if (extBtnMobile) extBtnMobile.href = extHref;

    updateLikeButton();
    updateSaveButton();
    renderQueueList();

    if (!options || !options.skipHabit) {
      recordHabit(item, 1.0);
      clearTimeout(engagementTimer);
      engagementTimer = setTimeout(function () {
        if (queue[currentIndex] && queue[currentIndex].url === item.url) {
          recordHabit(item, 1.5);
        }
      }, 15000);
    }

    var iframe = el('shortsEmbedIframe');
    var placeholder = el('shortsPlaceholder');

    if (item.embedBlocked) {
      stopYtPlayerIfRunning();
      if (iframe) {
        iframe.src = 'about:blank';
        iframe.classList.add('hidden');
      }
      if (placeholder) placeholder.classList.remove('hidden');
      showToast('Link rút gọn TikTok cần mở tab mới.');
    } else if (item.platform === 'youtube' && item.id) {
      mountOrLoadYtPlayer(item.id);
    } else if (item.embedUrl) {
      stopYtPlayerIfRunning();
      if (placeholder) placeholder.classList.add('hidden');
      if (iframe) {
        iframe.src = item.embedUrl;
        iframe.classList.remove('hidden');
      }
    }
  }

  function prevShort() {
    userHasInteracted = true;
    playShortAt(currentIndex - 1);
  }

  function nextShort() {
    userHasInteracted = true;
    playShortAt(currentIndex + 1);
  }

  function setActiveChip(cat) {
    currentCategory = cat;
    document.querySelectorAll('[data-short-cat]').forEach(function (chip) {
      var val = chip.getAttribute('data-short-cat');
      if (val === cat) {
        chip.classList.add('bg-slate-900', 'text-white', 'border-slate-900');
        chip.classList.remove('bg-white', 'text-slate-700', 'border-slate-200', 'hover:bg-slate-100');
      } else {
        chip.classList.remove('bg-slate-900', 'text-white', 'border-slate-900');
        chip.classList.add('bg-white', 'text-slate-700', 'border-slate-200', 'hover:bg-slate-100');
      }
    });
    updateHabitText();
  }

  function fetchDiverseTrendingShorts(forceRefresh, options) {
    var seeds = pickTwoTrendingSeeds();
    var orders = ['relevance', 'viewCount', 'date'];
    var orderA = orders[Math.floor(Math.random() * orders.length)];
    var orderB = orders[Math.floor(Math.random() * orders.length)];
    var daysA = 14 + Math.floor(Math.random() * 25);
    var daysB = 20 + Math.floor(Math.random() * 25);

    setQueueLoading(true, 'Đang tải Shorts Thịnh hành đa chủ đề...');
    Promise.all([
      fetchYouTubeShorts(seeds[0], orderA, { forceRefresh: forceRefresh, publishedAfter: getRecentPublishedAfterIso(daysA) }).catch(function () { return null; }),
      fetchYouTubeShorts(seeds[1], orderB, { forceRefresh: forceRefresh, publishedAfter: getRecentPublishedAfterIso(daysB) }).catch(function () { return null; })
    ]).then(function (results) {
      setQueueLoading(false);
      var combined = [];
      results.forEach(function (r) {
        if (r && Array.isArray(r.items)) combined = combined.concat(r.items);
      });
      combined = dedupeShorts(combined);
      if (combined.length) {
        var unseen = filterUnseen(combined);
        var natural = diversifyByChannel(shuffleArray(unseen), 2);
        markSeen(natural);
        queue = natural;
        playShortAt(0, options);
        if (forceRefresh) showToast('Đã nạp luồng Shorts Thịnh hành mới!');
      } else {
        queue = shuffleArray(CURATED_SHORTS.filter(function (v) { return v.trending; }));
        playShortAt(0, options);
        showToast('Đang dùng danh sách dự phòng.');
      }
    });
  }

  function fetchNaturalForYouShorts(forceRefresh, options) {
    var profile = getHabitProfile();
    var habitQueries = buildHabitQueriesList(profile);
    var discoverySeed = pickRandomSeed();

    var requests = [];
    if (habitQueries.length) {
      var qHabit = habitQueries[habitQueryCursor % habitQueries.length];
      habitQueryCursor += 1;
      requests.push(
        fetchYouTubeShorts(qHabit, forceRefresh ? 'date' : 'relevance', { forceRefresh: forceRefresh }).catch(function () { return null; })
      );
      // 30% fresh discovery alongside user habit
      requests.push(
        fetchYouTubeShorts(discoverySeed, 'relevance', { forceRefresh: forceRefresh, publishedAfter: getRecentPublishedAfterIso(30) }).catch(function () { return null; })
      );
    } else {
      var seeds = pickTwoTrendingSeeds();
      requests.push(
        fetchYouTubeShorts(seeds[0], 'relevance', { forceRefresh: forceRefresh, publishedAfter: getRecentPublishedAfterIso(30) }).catch(function () { return null; })
      );
      requests.push(
        fetchYouTubeShorts(seeds[1], 'viewCount', { forceRefresh: forceRefresh, publishedAfter: getRecentPublishedAfterIso(30) }).catch(function () { return null; })
      );
    }

    if (forceRefresh) {
      setQueueLoading(true, 'Đang làm mới Shorts dành cho bạn...');
    }

    Promise.all(requests).then(function (results) {
      setQueueLoading(false);
      if (currentCategory !== 'for-you' || currentQuery) return;

      var habitItems = (results[0] && results[0].items) ? results[0].items : [];
      var discoveryItems = (results[1] && results[1].items) ? results[1].items : [];

      // Interleave 70% habit + 30% fresh discovery, NEVER mixing static fallback when live results exist
      var merged = [];
      var hIdx = 0;
      var dIdx = 0;
      var hList = shuffleArray(habitItems);
      var dList = shuffleArray(discoveryItems);
      while (hIdx < hList.length || dIdx < dList.length) {
        if (hIdx < hList.length) merged.push(hList[hIdx++]);
        if (hIdx < hList.length) merged.push(hList[hIdx++]);
        if (dIdx < dList.length) merged.push(dList[dIdx++]);
      }

      merged = dedupeShorts(merged);
      if (!merged.length) {
        if (forceRefresh) showToast('Không có kết quả mới, đang dùng danh sách hiện tại.');
        return;
      }

      var unseen = filterUnseen(merged);
      var natural = diversifyByChannel(unseen, 2);
      markSeen(natural);

      if (!userHasInteracted || forceRefresh) {
        queue = natural;
        playShortAt(0, options || { skipHabit: true });
        if (forceRefresh) showToast('Đã làm mới đề xuất tự nhiên!');
      } else {
        var currentItem = queue[currentIndex];
        queue = dedupeShorts((currentItem ? [currentItem] : []).concat(natural));
        currentIndex = 0;
        renderQueueList();
        var posBadge = el('shortsPositionBadge');
        if (posBadge) posBadge.textContent = '1 / ' + queue.length;
      }
    });
  }

  function applyCategoryFilter(cat, options) {
    setActiveChip(cat);
    currentQuery = '';
    currentNextPageToken = '';
    var clearBtn = el('btnClearShortsSearch');
    if (clearBtn) clearBtn.classList.add('hidden');

    var apiKey = getConfiguredApiKey();

    if (cat === 'for-you') {
      if (apiKey) {
        queue = rankFallbackShorts();
        playShortAt(0, options);
        fetchNaturalForYouShorts(false, options);
      } else {
        queue = rankFallbackShorts();
        playShortAt(0, options);
      }
      return;
    }

    if (cat === 'liked') {
      queue = getLikedShorts();
      if (queue.length) {
        playShortAt(0, options);
      } else {
        renderQueueList();
        showToast('Bạn chưa thích Short nào. Hãy nhấn ♥ Thích để lưu lại!');
      }
      return;
    }

    if (cat === 'trending') {
      if (apiKey) {
        fetchDiverseTrendingShorts(false, options);
      } else {
        queue = shuffleArray(CURATED_SHORTS.filter(function (v) { return v.trending; }));
        playShortAt(0, options);
      }
      return;
    }

    // Topic category
    if (apiKey && TOPIC_API_QUERIES[cat]) {
      var variants = TOPIC_API_QUERIES[cat];
      var qTopic = variants[Math.floor(Math.random() * variants.length)];
      setQueueLoading(true, 'Đang tải Shorts "' + cat + '"...');
      fetchYouTubeShorts(qTopic, 'relevance')
        .then(function (result) {
          setQueueLoading(false);
          var items = (result && result.items) || [];
          currentNextPageToken = (result && result.nextPageToken) || '';
          if (items.length) {
            var natural = diversifyByChannel(shuffleArray(filterUnseen(items)), 2);
            markSeen(natural);
            queue = natural;
          } else {
            queue = shuffleArray(CURATED_SHORTS.filter(function (v) { return v.category === cat; }));
          }
          playShortAt(0, options);
        })
        .catch(function () {
          setQueueLoading(false);
          queue = shuffleArray(CURATED_SHORTS.filter(function (v) { return v.category === cat; }));
          if (!queue.length) queue = CURATED_SHORTS.slice();
          playShortAt(0, options);
        });
      return;
    }

    queue = shuffleArray(CURATED_SHORTS.filter(function (v) { return v.category === cat; }));
    if (!queue.length) queue = CURATED_SHORTS.slice();
    playShortAt(0, options);
  }

  function refreshCurrentQueue() {
    if (isRefreshingQueue) return;
    userHasInteracted = true;
    var apiKey = getConfiguredApiKey();

    if (currentCategory === 'liked') {
      queue = shuffleArray(getLikedShorts());
      if (queue.length) {
        playShortAt(0);
        showToast('Đã xáo trộn danh sách đã thích');
      } else {
        renderQueueList();
        showToast('Bạn chưa thích Short nào.');
      }
      return;
    }

    if (currentCategory === 'trending') {
      if (!apiKey) {
        queue = shuffleArray(CURATED_SHORTS.filter(function (v) { return v.trending; }));
        playShortAt(0);
        showToast('Đã làm mới hàng chờ Thịnh hành');
        return;
      }
      fetchDiverseTrendingShorts(true, { skipHabit: false });
      return;
    }

    if (currentQuery) {
      if (!apiKey) {
        queue = shuffleArray(queue.length ? queue : CURATED_SHORTS);
        playShortAt(0);
        showToast('Đã làm mới kết quả');
        return;
      }
      setQueueLoading(true, 'Đang tải thêm kết quả cho "' + currentQuery + '"...');
      fetchYouTubeShorts(currentQuery, 'relevance', {
        forceRefresh: true,
        pageToken: currentNextPageToken
      })
        .then(function (result) {
          setQueueLoading(false);
          var items = (result && result.items) || [];
          currentNextPageToken = (result && result.nextPageToken) || '';
          if (items.length) {
            var natural = diversifyByChannel(shuffleArray(filterUnseen(items)), 2);
            markSeen(natural);
            queue = natural;
            playShortAt(0);
            showToast('Đã cập nhật hàng chờ tìm kiếm!');
          } else {
            runLocalShortsSearch(currentQuery);
          }
        })
        .catch(function (err) {
          setQueueLoading(false);
          queue = shuffleArray(queue.length ? queue : CURATED_SHORTS);
          playShortAt(0);
          showToast('Không thể làm mới (' + err.message + ')');
        });
      return;
    }

    if (currentCategory === 'for-you') {
      if (!apiKey) {
        queue = rankFallbackShorts();
        playShortAt(0);
        showToast('Đã làm mới đề xuất cho bạn');
        return;
      }
      fetchNaturalForYouShorts(true, { skipHabit: false });
      return;
    }

    // Topic category refresh
    if (apiKey && TOPIC_API_QUERIES[currentCategory]) {
      var variants = TOPIC_API_QUERIES[currentCategory];
      var qTopic = variants[Math.floor(Math.random() * variants.length)];
      setQueueLoading(true, 'Đang làm mới "' + currentCategory + '"...');
      fetchYouTubeShorts(qTopic, 'relevance', {
        forceRefresh: true,
        pageToken: currentNextPageToken
      })
        .then(function (result) {
          setQueueLoading(false);
          var items = (result && result.items) || [];
          currentNextPageToken = (result && result.nextPageToken) || '';
          if (items.length) {
            var natural = diversifyByChannel(shuffleArray(filterUnseen(items)), 2);
            markSeen(natural);
            queue = natural;
            playShortAt(0);
            showToast('Đã làm mới chủ đề ' + currentCategory);
          } else {
            queue = shuffleArray(CURATED_SHORTS.filter(function (v) { return v.category === currentCategory; }));
            playShortAt(0);
          }
        })
        .catch(function () {
          setQueueLoading(false);
          var matched = CURATED_SHORTS.filter(function (v) { return v.category === currentCategory; });
          queue = shuffleArray(matched.length ? matched : CURATED_SHORTS);
          playShortAt(0);
          showToast('Đã xáo trộn lại danh sách ' + currentCategory);
        });
    } else {
      var localMatched = CURATED_SHORTS.filter(function (v) { return v.category === currentCategory; });
      queue = shuffleArray(localMatched.length ? localMatched : CURATED_SHORTS);
      playShortAt(0);
      showToast('Đã làm mới danh sách ' + currentCategory);
    }
  }

  function handleSearchSubmit(rawVal) {
    var val = (rawVal || '').trim();
    userHasInteracted = true;
    if (!val) {
      applyCategoryFilter('for-you');
      return;
    }

    var parsed = parseShortUrl(val);
    if (parsed) {
      currentQuery = '';
      currentNextPageToken = '';
      queue = dedupeShorts([parsed].concat(queue));
      playShortAt(0);
      showToast('Đã nạp ' + getPlatformLabel(parsed.platform));
      return;
    }

    currentQuery = val;
    currentNextPageToken = '';
    setActiveChip('');
    recordSearchHabit(val);
    var clearBtn = el('btnClearShortsSearch');
    if (clearBtn) clearBtn.classList.remove('hidden');

    var apiKey = getConfiguredApiKey();
    if (apiKey) {
      setQueueLoading(true, 'Đang tìm "' + val + '"...');
      fetchYouTubeShorts(val, 'relevance')
        .then(function (result) {
          setQueueLoading(false);
          var items = (result && result.items) || [];
          currentNextPageToken = (result && result.nextPageToken) || '';
          if (items.length) {
            var natural = diversifyByChannel(items, 3);
            markSeen(natural);
            queue = natural;
            playShortAt(0);
          } else {
            runLocalShortsSearch(val);
          }
        })
        .catch(function (err) {
          setQueueLoading(false);
          runLocalShortsSearch(val);
          showToast('Lỗi YouTube API: ' + err.message);
        });
    } else {
      runLocalShortsSearch(val);
    }
  }

  function runLocalShortsSearch(query) {
    var q = query.toLowerCase();
    var matched = CURATED_SHORTS.filter(function (v) {
      return (
        v.title.toLowerCase().indexOf(q) !== -1 ||
        v.channel.toLowerCase().indexOf(q) !== -1 ||
        v.category.toLowerCase().indexOf(q) !== -1
      );
    });
    if (matched.length) {
      queue = matched;
      playShortAt(0);
    } else {
      showToast('Không thấy Short khớp từ khóa trong thư viện.');
    }
  }

  function toggleFullscreen() {
    var stage = el('shortsPlayerStage');
    if (!stage) return;
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      try {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch (_) {}
      return;
    }
    var req = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (typeof req === 'function') {
      try {
        var p = req.call(stage);
        if (p && typeof p.catch === 'function') {
          p.catch(function () {
            showToast('Xoay ngang điện thoại hoặc nhấn toàn màn hình trong trình phát.');
          });
        }
      } catch (_) {}
    }
  }

  function updateApiStatusBadge() {
    var badge = el('shortsApiStatusBadge');
    if (!badge) return;
    if (getConfiguredApiKey()) {
      badge.textContent = 'API: Đã bật';
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition whitespace-nowrap';
    } else {
      badge.textContent = 'API YouTube';
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition whitespace-nowrap';
    }
  }

  function openApiModal() {
    var modal = el('modalShortsApiConfig');
    var input = el('inputShortsApiKey');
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
    var modal = el('modalShortsApiConfig');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function bindEvents() {
    var formSearch = el('formShortsSearch');
    var inputSearch = el('inputShortsSearch');
    var clearBtn = el('btnClearShortsSearch');

    if (formSearch && inputSearch) {
      formSearch.addEventListener('submit', function (e) {
        e.preventDefault();
        handleSearchSubmit(inputSearch.value);
      });
    }

    if (clearBtn && inputSearch) {
      clearBtn.addEventListener('click', function () {
        inputSearch.value = '';
        applyCategoryFilter('for-you');
        inputSearch.focus();
      });
    }

    document.querySelectorAll('[data-short-cat]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        userHasInteracted = true;
        var cat = chip.getAttribute('data-short-cat') || 'for-you';
        applyCategoryFilter(cat);
      });
    });

    [el('btnShortPrev'), el('btnShortPrevMobile')].forEach(function (btn) {
      if (btn) btn.addEventListener('click', prevShort);
    });

    [el('btnShortNext'), el('btnShortNextMobile')].forEach(function (btn) {
      if (btn) btn.addEventListener('click', nextShort);
    });

    [el('btnShortLike'), el('btnShortLikeMobile')].forEach(function (btn) {
      if (btn) btn.addEventListener('click', function () { toggleShortLike(queue[currentIndex]); });
    });

    [el('btnShortSave'), el('btnShortSaveMobile')].forEach(function (btn) {
      if (btn) btn.addEventListener('click', function () { toggleWatchlist(queue[currentIndex]); });
    });

    var btnFs = el('btnShortFullscreen');
    if (btnFs) btnFs.addEventListener('click', toggleFullscreen);

    var btnRefresh = el('btnRefreshShortsQueue');
    if (btnRefresh) {
      btnRefresh.addEventListener('click', refreshCurrentQueue);
    }

    var btnShuffle = el('btnShortsShuffle');
    if (btnShuffle) {
      btnShuffle.addEventListener('click', refreshCurrentQueue);
    }

    var queueEl = el('shortsQueueList');
    if (queueEl) {
      queueEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-short-index]');
        if (!btn) return;
        userHasInteracted = true;
        var idx = Number(btn.getAttribute('data-short-index'));
        playShortAt(idx);
      });
    }

    // Keyboard Up/Down/J/K navigation (desktop)
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowDown' || e.code === 'KeyJ') {
        e.preventDefault();
        nextShort();
      } else if (e.key === 'ArrowUp' || e.code === 'KeyK') {
        e.preventDefault();
        prevShort();
      }
    });

    // API Modal
    var btnOpenApi = el('btnOpenShortsApiModal');
    if (btnOpenApi) btnOpenApi.addEventListener('click', openApiModal);

    var btnCloseApi = el('btnCloseShortsApiModal');
    if (btnCloseApi) btnCloseApi.addEventListener('click', closeApiModal);

    var modal = el('modalShortsApiConfig');
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeApiModal();
      });
    }

    var formApi = el('formShortsApiKey');
    if (formApi) {
      formApi.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = el('inputShortsApiKey');
        var val = input ? input.value.trim() : '';
        try {
          if (val) {
            localStorage.setItem(YT_API_KEY_STORAGE, val);
            showToast('Đã lưu YouTube API Key!');
          } else {
            localStorage.removeItem(YT_API_KEY_STORAGE);
            showToast('Đã xóa YouTube API Key cá nhân.');
          }
        } catch (_) {}
        updateApiStatusBadge();
        closeApiModal();
      });
    }

    var btnClearApi = el('btnClearShortsApiKey');
    if (btnClearApi) {
      btnClearApi.addEventListener('click', function () {
        var input = el('inputShortsApiKey');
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
    updateHabitText();
    bindEvents();
    applyCategoryFilter('for-you', { skipHabit: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
