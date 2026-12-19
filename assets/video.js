(function () {
  const WATCHLIST_KEY = 'chamcong_video_watchlist_v1';

  const CURATED_PICKS = [
    {
      id: 'pick1',
      category: 'Lo-fi Học Bài',
      platform: 'YouTube',
      title: 'Lofi Hip Hop Radio — Nhạc chill học bài & nghỉ giữa ca',
      url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
      vertical: false
    },
    {
      id: 'pick2',
      category: 'Thư Giãn',
      platform: 'YouTube',
      title: 'Synthwave Radio — Nhạc tập trung làm việc ban đêm',
      url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
      vertical: false
    },
    {
      id: 'pick3',
      category: 'Kỹ Năng F&B',
      platform: 'YouTube',
      title: 'Hướng dẫn kỹ năng pha chế & phục vụ chuyên nghiệp',
      url: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
      vertical: false
    },
    {
      id: 'pick4',
      category: 'Tiếng Anh',
      platform: 'YouTube',
      title: 'Luyện nghe Tiếng Anh giao tiếp hàng ngày hiệu quả',
      url: 'https://www.youtube.com/watch?v=1ZYbU82GVz4',
      vertical: false
    }
  ];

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
    clearTimeout(window.__vToast);
    window.__vToast = setTimeout(function () {
      box.classList.add('opacity-0', 'pointer-events-none', 'translate-y-2');
      box.classList.remove('opacity-100', 'translate-y-0');
    }, 2600);
  }

  function parseVideoUrl(rawUrl) {
    const clean = String(rawUrl || '').trim();
    if (!clean) return null;

    let urlObj;
    try {
      urlObj = new URL(/^https?:\/\//i.test(clean) ? clean : ('https://' + clean));
    } catch (e) {
      return null;
    }

    const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();
    const path = urlObj.pathname;

    // 1. YouTube (watch, youtu.be, shorts, embed, live, playlist)
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtu.be') {
      const listId = urlObj.searchParams.get('list');
      let videoId = '';

      if (host === 'youtu.be') {
        videoId = path.split('/').filter(Boolean)[0] || '';
      } else if (path.startsWith('/shorts/')) {
        videoId = path.split('/')[2] || '';
        if (videoId) {
          return {
            platform: 'YouTube Shorts',
            embedUrl: 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(videoId) + '?rel=0',
            originalUrl: urlObj.href,
            vertical: true
          };
        }
      } else if (path.startsWith('/embed/') || path.startsWith('/live/')) {
        videoId = path.split('/')[2] || '';
      } else if (path === '/playlist' && listId) {
        return {
          platform: 'YouTube Playlist',
          embedUrl: 'https://www.youtube-nocookie.com/embed/videoseries?list=' + encodeURIComponent(listId),
          originalUrl: urlObj.href,
          vertical: false
        };
      } else {
        videoId = urlObj.searchParams.get('v') || '';
      }

      if (videoId) {
        return {
          platform: 'YouTube',
          embedUrl: 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(videoId) + '?rel=0',
          originalUrl: urlObj.href,
          vertical: false
        };
      }
    }

    // 2. TikTok
    if (host.endsWith('tiktok.com')) {
      const m = path.match(/\/video\/(\d+)/);
      if (m && m[1]) {
        return {
          platform: 'TikTok',
          embedUrl: 'https://www.tiktok.com/embed/v2/' + m[1],
          originalUrl: urlObj.href,
          vertical: true
        };
      }
    }

    // 3. Facebook Video / Reel
    if (host.endsWith('facebook.com') || host === 'fb.watch') {
      return {
        platform: 'Facebook Video',
        embedUrl: 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(urlObj.href) + '&show_text=false',
        originalUrl: urlObj.href,
        vertical: path.indexOf('/reel/') !== -1
      };
    }

    // 4. Vimeo
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const m = path.match(/\/(\d+)/);
      if (m && m[1]) {
        return {
          platform: 'Vimeo',
          embedUrl: 'https://player.vimeo.com/video/' + m[1],
          originalUrl: urlObj.href,
          vertical: false
        };
      }
    }

    // 5. Dailymotion
    if (host === 'dailymotion.com' || host === 'dai.ly') {
      const parts = path.split('/').filter(Boolean);
      const vid = host === 'dai.ly' ? parts[0] : (parts[0] === 'video' ? parts[1] : '');
      if (vid) {
        return {
          platform: 'Dailymotion',
          embedUrl: 'https://geo.dailymotion.com/player.html?video=' + encodeURIComponent(vid),
          originalUrl: urlObj.href,
          vertical: false
        };
      }
    }

    return null;
  }

  function loadWatchlist() {
    try {
      const raw = localStorage.getItem(WATCHLIST_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  }

  function saveWatchlist(list) {
    try { localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list)); } catch (e) {}
  }

  let watchlist = loadWatchlist();
  let currentVideo = null;
  let isVerticalMode = false;
  let isTheaterMode = false;
  let activeCategory = 'Tất cả';

  function updatePlayerFrameClass() {
    const stage = document.getElementById('videoPlayerStage');
    const toggleAspect = document.getElementById('btnToggleAspect');
    if (stage) {
      stage.className = isVerticalMode ? 'video-frame-9x16' : 'video-frame-16x9';
    }
    if (toggleAspect) {
      toggleAspect.textContent = isVerticalMode ? 'Khung dọc 9:16' : 'Khung ngang 16:9';
    }
  }

  function playParsedVideo(parsed, customTitle) {
    const errEl = document.getElementById('videoParseError');
    if (!parsed) {
      if (errEl) {
        errEl.textContent = 'Liên kết chưa được hỗ trợ hoặc thiếu ID video. Hãy dán link YouTube, YouTube Shorts, TikTok (/video/...), Facebook Video/Reel, Vimeo hoặc Dailymotion.';
        errEl.classList.remove('hidden');
      }
      return;
    }
    if (errEl) errEl.classList.add('hidden');

    currentVideo = Object.assign({}, parsed, { title: customTitle || (parsed.platform + ' Video') });
    isVerticalMode = Boolean(parsed.vertical);
    updatePlayerFrameClass();

    const iframe = document.getElementById('videoEmbedIframe');
    const placeholder = document.getElementById('videoPlaceholder');
    const platformBadge = document.getElementById('videoPlatformBadge');
    const extLink = document.getElementById('btnOpenExternalVideo');

    if (iframe) {
      iframe.src = parsed.embedUrl;
      iframe.classList.remove('hidden');
    }
    if (placeholder) placeholder.classList.add('hidden');
    if (platformBadge) platformBadge.textContent = parsed.platform;
    if (extLink) {
      extLink.href = parsed.originalUrl;
      extLink.classList.remove('hidden');
    }
  }

  function renderWatchlist() {
    const listEl = document.getElementById('videoWatchlist');
    if (!listEl) return;
    if (watchlist.length === 0) {
      listEl.innerHTML = '<p class="text-xs text-slate-400 py-2">Chưa có video nào được lưu. Dán link ở trên rồi bấm <strong>"Lưu vào danh sách"</strong> để xem lại nhanh.</p>';
      return;
    }
    listEl.innerHTML = watchlist.map(function (item) {
      return (
        '<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs">' +
          '<button type="button" data-play-saved="' + escapeHtml(item.id) + '" class="text-left flex-1 min-w-0">' +
            '<span class="text-[10px] font-bold text-blue-600 uppercase">' + escapeHtml(item.platform) + '</span>' +
            '<p class="font-bold text-slate-800 truncate">' + escapeHtml(item.title) + '</p>' +
          '</button>' +
          '<button type="button" data-del-saved="' + escapeHtml(item.id) + '" class="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 font-semibold shrink-0">Xóa</button>' +
        '</div>'
      );
    }).join('');
  }

  function renderCuratedPicks() {
    const gridEl = document.getElementById('curatedVideoGrid');
    if (!gridEl) return;
    const filtered = CURATED_PICKS.filter(function (p) {
      return activeCategory === 'Tất cả' || p.category === activeCategory;
    });
    gridEl.innerHTML = filtered.map(function (p) {
      return (
        '<button type="button" data-pick-id="' + escapeHtml(p.id) + '" class="fn-card text-left p-3 rounded-xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200/80 space-y-1 transition">' +
          '<span class="text-[10px] font-extrabold text-blue-600 uppercase">' + escapeHtml(p.category) + ' • ' + escapeHtml(p.platform) + '</span>' +
          '<p class="text-xs font-bold text-slate-900 leading-snug">' + escapeHtml(p.title) + '</p>' +
        '</button>'
      );
    }).join('');
  }

  function init() {
    const form = document.getElementById('formVideoUrl');
    const urlInput = document.getElementById('inputVideoUrl');

    if (form && urlInput) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const parsed = parseVideoUrl(urlInput.value);
        playParsedVideo(parsed);
      });
    }

    const btnAspect = document.getElementById('btnToggleAspect');
    if (btnAspect) {
      btnAspect.addEventListener('click', function () {
        isVerticalMode = !isVerticalMode;
        updatePlayerFrameClass();
      });
    }

    const btnTheater = document.getElementById('btnToggleTheater');
    const mainWrap = document.getElementById('videoMainContainer');
    if (btnTheater && mainWrap) {
      btnTheater.addEventListener('click', function () {
        isTheaterMode = !isTheaterMode;
        mainWrap.className = isTheaterMode ? 'max-w-5xl mx-auto px-3 sm:px-4 pt-3.5 space-y-3.5' : 'max-w-3xl mx-auto px-3 sm:px-4 pt-3.5 space-y-3.5';
        btnTheater.textContent = isTheaterMode ? 'Thu gọn' : 'Chế độ Rạp';
      });
    }

    const btnSave = document.getElementById('btnSaveToWatchlist');
    if (btnSave) {
      btnSave.addEventListener('click', function () {
        if (!currentVideo) {
          showToast('Hãy phát một video trước khi lưu!');
          return;
        }
        const customTitle = window.prompt('Đặt tên gợi nhớ cho video này:', currentVideo.title || 'Video yêu thích');
        if (customTitle === null) return;
        watchlist.unshift({
          id: 'VID' + Date.now(),
          platform: currentVideo.platform,
          title: customTitle.trim() || currentVideo.platform + ' Video',
          url: currentVideo.originalUrl
        });
        saveWatchlist(watchlist);
        renderWatchlist();
        showToast('Đã lưu video vào danh sách!');
      });
    }

    const watchEl = document.getElementById('videoWatchlist');
    if (watchEl) {
      watchEl.addEventListener('click', function (e) {
        const playBtn = e.target.closest('button[data-play-saved]');
        if (playBtn) {
          const item = watchlist.find(function (w) { return w.id === playBtn.getAttribute('data-play-saved'); });
          if (item) {
            if (urlInput) urlInput.value = item.url;
            playParsedVideo(parseVideoUrl(item.url), item.title);
          }
          return;
        }
        const delBtn = e.target.closest('button[data-del-saved]');
        if (delBtn) {
          const id = delBtn.getAttribute('data-del-saved');
          watchlist = watchlist.filter(function (w) { return w.id !== id; });
          saveWatchlist(watchlist);
          renderWatchlist();
          showToast('Đã xóa video khỏi danh sách');
        }
      });
    }

    document.querySelectorAll('button[data-video-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeCategory = btn.getAttribute('data-video-cat') || 'Tất cả';
        document.querySelectorAll('button[data-video-cat]').forEach(function (b) {
          b.className = b === btn
            ? 'px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold transition'
            : 'px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold hover:bg-slate-200 transition';
        });
        renderCuratedPicks();
      });
    });

    const curatedEl = document.getElementById('curatedVideoGrid');
    if (curatedEl) {
      curatedEl.addEventListener('click', function (e) {
        const card = e.target.closest('button[data-pick-id]');
        if (!card) return;
        const pick = CURATED_PICKS.find(function (p) { return p.id === card.getAttribute('data-pick-id'); });
        if (pick) {
          if (urlInput) urlInput.value = pick.url;
          playParsedVideo(parseVideoUrl(pick.url), pick.title);
        }
      });
    }

    // Load default featured video cleanly
    renderWatchlist();
    renderCuratedPicks();
    playParsedVideo(parseVideoUrl(CURATED_PICKS[0].url), CURATED_PICKS[0].title);
  }

  init();
})();
