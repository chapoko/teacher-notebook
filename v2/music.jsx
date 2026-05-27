/* global YT */
// Global YouTube music controller.
// Tauri WebViews can differ by platform and WebView version. Some reject the
// YouTube IFrame API origin/postMessage handshake even though a plain embed can
// still play after a user gesture. Start with the plain embed in app/custom
// protocol contexts, and fall back to it if the API path stalls or errors.
(function () {
  const loc = (typeof window !== "undefined" && window.location) || {};
  const origin = loc.origin || "";
  const protocol = loc.protocol || "";
  const isTauriLike = !!(window.__TAURI__ || window.__TAURI_INTERNALS__) ||
    /^(tauri|asset):$/i.test(protocol) ||
    /^https?:\/\/tauri\.localhost(?::\d+)?$/i.test(origin);
  const shouldStartRaw = isTauriLike || protocol === "file:";
  const tauriInvoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke;

  let useNativeMode = isTauriLike && !!tauriInvoke;
  let useRawMode = shouldStartRaw && !useNativeMode;
  let player = null;
  let ready = false;
  let queue = [];
  let index = 0;
  let started = false;
  let wantPlay = false;
  let apiTimer = null;
  let readyTimer = null;
  const state = {
    playing: false,
    title: "",
    videoId: null,
    hasQueue: false,
    debug: "",
    nativeMode: useNativeMode,
  };
  const subs = new Set();

  const emit = () => { for (const fn of subs) fn(); };
  const setDebug = (msg) => { state.debug = msg ? String(msg).slice(0, 90) : ""; emit(); };

  function invokeNative(command, args) {
    if (!tauriInvoke) return Promise.reject(new Error("tauri invoke unavailable"));
    return tauriInvoke(command, args || {});
  }

  /** 현재 곡부터 순환하는 전체 ID 목록 (첫 항목 = 재생할 곡). playlist 파라미터는 첫 곡을 포함해야 URL의 video와 일치함. */
  function playlistFrom(startIdx) {
    const ids = [];
    for (let k = 0; k < queue.length; k++) {
      ids.push(queue[(startIdx + k) % queue.length].videoId);
    }
    return ids;
  }

  function fallbackToRaw(reason) {
    useNativeMode = false;
    useRawMode = true;
    setDebug("raw iframe fallback" + (reason ? " - " + reason : ""));
    if (queue.length && wantPlay) {
      state.playing = true;
      rawCreateIframe(index);
    }
  }

  function nativePlay(startIdx) {
    const cur = queue[startIdx];
    if (!cur) return;
    state.playing = true;
    setDebug("native macOS player");
    emit();
    const ids = playlistFrom(startIdx);
    invokeNative("youtube_player_play", {
      videoId: ids[0] || cur.videoId,
      playlist: ids,
    }).catch(err => {
      fallbackToRaw(err && err.message ? err.message : err);
      state.nativeMode = false;
    });
  }

  function host() {
    let el = document.getElementById("yt-music-host");
    if (!el) {
      const wrap = document.createElement("div");
      wrap.style.cssText =
        "position:fixed;right:0;bottom:0;width:356px;height:200px;opacity:0.08;" +
        "pointer-events:none;z-index:0;overflow:hidden;";
      el = document.createElement("div");
      el.id = "yt-music-host";
      wrap.appendChild(el);
      document.body.appendChild(wrap);
    }
    return el;
  }

  function clearTimers() {
    if (apiTimer) clearTimeout(apiTimer);
    if (readyTimer) clearTimeout(readyTimer);
    apiTimer = null;
    readyTimer = null;
  }

  function rawRemoveIframe() {
    const it = document.getElementById("yt-music-iframe");
    if (it && it.parentNode) it.parentNode.removeChild(it);
  }

  function rawCreateIframe(startIdx) {
    rawRemoveIframe();
    if (!queue.length) return;

    const ids = playlistFrom(startIdx);
    const videoId = ids[0] || queue[startIdx].videoId;
    const embedOrigin = /^https?:\/\//i.test(origin) ? origin : "https://tauri.localhost";

    const params = new URLSearchParams({
      autoplay: "1",
      playsinline: "1",
      controls: "0",
      disablekb: "1",
      rel: "0",
      modestbranding: "1",
      iv_load_policy: "3",
      origin: embedOrigin,
      widget_referrer: embedOrigin,
    });
    if (ids.length) params.set("playlist", ids.join(","));

    const iframe = document.createElement("iframe");
    iframe.id = "yt-music-iframe";
    iframe.src = "https://www.youtube.com/embed/" + videoId + "?" + params.toString();
    iframe.allow = "autoplay; encrypted-media; picture-in-picture";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.setAttribute("frameborder", "0");
    iframe.style.cssText = "width:100%;height:100%;border:0;";
    host().appendChild(iframe);
  }

  function switchToRaw(reason) {
    if (useRawMode) return;
    useNativeMode = false;
    useRawMode = true;
    state.nativeMode = false;
    clearTimers();
    try { if (player && player.destroy) player.destroy(); } catch (_) {}
    player = null;
    ready = false;
    setDebug("raw iframe fallback" + (reason ? " · " + reason : ""));
    if (queue.length && wantPlay) {
      state.playing = true;
      rawCreateIframe(index);
    }
  }

  function ensure() {
    if (useNativeMode || useRawMode || player) return;
    if (window.YT && window.YT.Player) {
      setDebug("creating");
      create();
      return;
    }
    if (document.getElementById("__yt_api")) {
      setDebug("api loading");
      if (!apiTimer) apiTimer = setTimeout(() => switchToRaw("api timeout"), 5000);
      return;
    }

    setDebug("api loading");
    const s = document.createElement("script");
    s.id = "__yt_api";
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => switchToRaw("api load failed");
    document.head.appendChild(s);

    apiTimer = setTimeout(() => switchToRaw("api timeout"), 5000);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (prev) { try { prev(); } catch (_) {} }
      if (useRawMode) return;
      if (apiTimer) clearTimeout(apiTimer);
      apiTimer = null;
      setDebug("creating");
      create();
    };
  }

  function create() {
    if (player || useRawMode) return;
    const playerVars = {
      autoplay: 1,
      mute: 1,
      controls: 0,
      disablekb: 1,
      playsinline: 1,
      enablejsapi: 1,
    };
    if (/^https?:\/\//i.test(origin)) playerVars.origin = origin;

    readyTimer = setTimeout(() => {
      if (!ready) switchToRaw("ready timeout");
    }, 5000);

    player = new YT.Player(host(), {
      height: "200",
      width: "356",
      playerVars,
      events: {
        onReady: function () {
          ready = true;
          if (readyTimer) clearTimeout(readyTimer);
          readyTimer = null;
          setDebug("ready");
          if (queue.length && wantPlay) {
            const ids = playlistFrom(index);
            try {
              if (ids.length > 1) player.loadPlaylist(ids, 0, 0);
              else player.loadVideoById(ids[0]);
            } catch (_) {}
            try { player.unMute(); player.setVolume(100); } catch (_) {}
            try { player.playVideo(); } catch (_) {}
          } else if (queue.length && !started) {
            const ids = playlistFrom(index);
            try {
              if (ids.length > 1) player.cuePlaylist(ids, 0, 0);
              else player.cueVideoById(ids[0]);
            } catch (_) {}
          }
        },
        onStateChange: function (e) {
          if (e.data === YT.PlayerState.ENDED) { play(index + 1); return; }
          state.playing = e.data === YT.PlayerState.PLAYING;
          try {
            const d = player.getVideoData();
            if (d && d.title) state.title = d.title;
          } catch (_) {}
          emit();
        },
        onError: function (e) {
          const code = e && e.data;
          setDebug("yt err " + code + " · " + (state.videoId || "?"));
          if ([100, 101, 150, 153].indexOf(code) >= 0) {
            switchToRaw("yt err " + code);
          } else if (queue.length > 1) {
            setTimeout(() => play(index + 1, true), 600);
          }
        },
      },
    });
  }

  function unmuteSoon() {
    try {
      if (player && player.unMute) {
        player.unMute();
        player.setVolume(100);
      }
    } catch (_) {}
  }

  function play(i, gesture) {
    if (!queue.length) return;
    index = ((i % queue.length) + queue.length) % queue.length;
    const tr = queue[index];
    state.videoId = tr.videoId;
    state.title = tr.title || "Playing";
    state.hasQueue = true;
    started = true;
    wantPlay = true;

    if (useNativeMode) {
      nativePlay(index);
      return;
    }

    if (useRawMode) {
      state.playing = true;
      setDebug("raw iframe" + (queue.length > 1 ? " · autoplay queue" : ""));
      emit();
      rawCreateIframe(index);
      return;
    }

    emit();
    ensure();
    if (ready && player) {
      const ids = playlistFrom(index);
      try {
        if (ids.length > 1) player.loadPlaylist(ids, 0, 0);
        else player.loadVideoById(tr.videoId);
      } catch (_) {}
      if (gesture) {
        try { player.unMute(); player.setVolume(100); } catch (_) {}
        try { player.playVideo(); } catch (_) {}
      }
    }
  }

  window.musicPlayer = {
    setQueue(tracks) {
      queue = (tracks || []).map(t => ({ videoId: t.videoId, title: t.title }));
      state.hasQueue = queue.length > 0;
      if (!queue.length) {
        state.title = "";
        state.videoId = null;
        state.playing = false;
        rawRemoveIframe();
        if (useNativeMode) invokeNative("youtube_player_stop").catch(() => {});
      }
      if (index >= queue.length) index = 0;
      if (useNativeMode && state.playing && queue.length) {
        nativePlay(index);
      } else if (useRawMode && state.playing && queue.length) {
        rawCreateIframe(index);
      }
      emit();
      if (queue.length && !useNativeMode && !useRawMode) ensure();
    },
    play(videoId) {
      const i = queue.findIndex(t => t.videoId === videoId);
      if (i >= 0) play(i, true);
      else if (!useNativeMode && !useRawMode) ensure();
    },
    toggle() {
      if (useNativeMode) {
        if (state.playing) {
          invokeNative("youtube_player_pause").catch(err => fallbackToRaw(err));
          state.playing = false;
          setDebug("paused");
          emit();
        } else if (queue.length) {
          if (state.videoId) {
            play(index, true);
          } else {
            play(index, true);
          }
        }
        return;
      }

      if (useRawMode) {
        if (state.playing) {
          rawRemoveIframe();
          state.playing = false;
          setDebug("paused");
          emit();
        } else if (queue.length) {
          play(index, true);
        }
        return;
      }

      ensure();
      unmuteSoon();
      if (!ready || !player) {
        if (queue.length) play(index, true);
        return;
      }
      const st = player.getPlayerState && player.getPlayerState();
      if (st === 1) player.pauseVideo();
      else if (state.videoId) player.playVideo();
      else if (queue.length) play(index, true);
    },
    next() { if (queue.length) play(index + 1, true); },
    prev() { if (queue.length) play(index - 1, true); },
    setNativeViewport(rect) {
      if (!useNativeMode) return;
      invokeNative("youtube_player_set_bounds", rect).catch(err => fallbackToRaw(err));
    },
    getState() { return state; },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  };

  if (useRawMode) setDebug("raw iframe mode");
})();
