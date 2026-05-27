/* global React, teacher, InlineAdd, DelBtn */
// 유튜브 링크 입력 + 플레이리스트 (교무수첩 상단)
const { useState, useEffect, useRef } = React;

function useMusic() {
  const [, force] = useState(0);
  useEffect(() => window.musicPlayer.subscribe(() => force((x) => x + 1)), []);
  return window.musicPlayer;
}

function extractYouTubeId(url) {
  if (!url) return null;
  const s = url.trim();
  const patterns = [
    /youtube\.com\/watch\?(?:.*&)?v=([\w-]{11})/,
    /youtu\.be\/([\w-]{11})/,
    /youtube\.com\/embed\/([\w-]{11})/,
    /youtube\.com\/shorts\/([\w-]{11})/,
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) return m[1];
  }
  if (/^[\w-]{11}$/.test(s)) return s;
  return null;
}

const pbBtn = {
  all: "unset",
  cursor: "pointer",
  width: 22,
  height: 20,
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  borderRadius: 6,
  border: "1.1px solid var(--ink)",
  background: "var(--paper)",
  color: "var(--ink)",
  fontSize: 11,
};

function PlaylistBar() {
  useI18n();
  const { state, actions } = teacher.useTeacher();
  const tracks = state.playlist ?? [];
  const music = useMusic();
  const [open, setOpen] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [err, setErr] = useState("");
  const playerSlotRef = useRef(null);

  useEffect(() => {
    if (window.musicPlayer) window.musicPlayer.setQueue(tracks);
  }, [tracks]);

  const add = async (raw) => {
    const videoId = extractYouTubeId(raw);
    if (!videoId) {
      setErr(L("music.err"));
      return;
    }
    setErr("");
    let title = "";
    try {
      const r = await fetch(
        `https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${videoId}`
      );
      if (r.ok) title = (await r.json()).title || "";
    } catch (_) {}
    actions.addTrack({ url: raw.trim(), videoId, title });
  };

  const ms = music.getState();
  const label = ms.hasQueue ? ms.title || L("music.loading") : L("music.add");

  const syncNativePlayer = () => {
    if (!ms.nativeMode || !music.setNativeViewport) return;
    const visible = open && playerOpen;
    const el = playerSlotRef.current;
    if (!visible || !el) {
      music.setNativeViewport({ x: 0, y: 0, width: 1, height: 1, visible: false });
      return;
    }
    const r = el.getBoundingClientRect();
    music.setNativeViewport({
      x: Math.round(r.left),
      y: Math.round(r.top),
      width: Math.max(1, Math.round(r.width)),
      height: Math.max(1, Math.round(r.height)),
      visible: true,
    });
  };

  useEffect(() => {
    if (!ms.nativeMode || !music.setNativeViewport) return;
    let raf = requestAnimationFrame(syncNativePlayer);
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(syncNativePlayer);
    };
    window.addEventListener("resize", on);
    window.addEventListener("scroll", on, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", on);
      window.removeEventListener("scroll", on, true);
    };
  }, [ms.nativeMode, ms.videoId, ms.playing, open, playerOpen]);

  const runMusic = (fn) => {
    if (ms.nativeMode && tracks.length && !playerOpen) {
      setOpen(true);
      setPlayerOpen(true);
      setTimeout(fn, 80);
    } else {
      fn();
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <button onClick={() => runMusic(() => music.prev())} title={L("music.prev")} style={pbBtn}>
          ⏮
        </button>
        <button
          onClick={() => runMusic(() => music.toggle())}
          title={ms.playing ? L("music.pause") : L("music.play")}
          style={pbBtn}
        >
          {ms.playing ? "⏸" : "▶"}
        </button>
        <button onClick={() => runMusic(() => music.next())} title={L("music.next")} style={pbBtn}>
          ⏭
        </button>
        <div
          className="marquee"
          style={{
            flex: 1,
            height: 20,
            lineHeight: "20px",
            borderRadius: 6,
            padding: "0 4px",
            background: "rgba(40,51,63,0.92)",
            color: "#9be15d",
            fontFamily: "var(--mono)",
            fontSize: 12,
          }}
        >
          <span className="marquee-inner">
            {label}　♫　{label}
          </span>
        </div>
        <button onClick={() => setOpen((o) => !o)} title={L("music.playlist")} style={pbBtn}>
          {open ? "▾" : "+"}
        </button>
      </div>
      {open && (
        <div
          className="sk-box"
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            marginTop: 6,
            padding: 10,
            background: "var(--paper)",
            boxShadow: "0 4px 0 var(--paper-3)",
            zIndex: 28,
          }}
        >
          <div className="sk-label" style={{ marginBottom: 6 }}>
            {L("music.playlist")}
          </div>
          <InlineAdd placeholder={L("music.paste")} onAdd={add} />
          {ms.nativeMode && (
            <div style={{ marginTop: 8 }}>
              <button
                onClick={() => setPlayerOpen((v) => !v)}
                title="YouTube"
                style={{
                  all: "unset",
                  cursor: "pointer",
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  boxSizing: "border-box",
                  padding: "4px 6px",
                  border: "1.1px solid var(--ink)",
                  borderRadius: 6,
                  background: "var(--paper-2)",
                  color: "var(--ink)",
                  fontFamily: "var(--mono)",
                  fontSize: 11,
                }}
              >
                <span>YouTube</span>
                <span>{playerOpen ? "▾" : "▸"}</span>
              </button>
              {playerOpen && (
                <div
                  ref={playerSlotRef}
                  style={{
                    marginTop: 6,
                    width: "100%",
                    height: 200,
                    overflow: "hidden",
                    border: "1.1px solid var(--ink)",
                    borderRadius: 6,
                    background: "#111",
                  }}
                />
              )}
            </div>
          )}
          {err && (
            <div className="sk-cap" style={{ color: "var(--bad)", marginTop: 4 }}>
              {err}
            </div>
          )}
          {tracks.length > 0 ? (
            <div style={{ marginTop: 6, maxHeight: 160, overflowY: "auto", overflowX: "hidden" }}>
              {tracks.map((t) => {
                const isCur = t.videoId === ms.videoId;
                return (
                  <div
                    key={t.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "3px 5px",
                      borderRadius: 6,
                      background: isCur ? "var(--hi-soft)" : "transparent",
                    }}
                  >
                    <button
                      onClick={() => runMusic(() => music.play(t.videoId))}
                      title={L("music.play")}
                      style={{
                        all: "unset",
                        cursor: "pointer",
                        width: 16,
                        textAlign: "center",
                        color: "var(--ink)",
                        fontSize: 12,
                      }}
                    >
                      {isCur && ms.playing ? "♪" : "▶"}
                    </button>
                    <span
                      style={{
                        flex: 1,
                        fontFamily: "var(--hand)",
                        fontSize: 13,
                        color: "var(--ink)",
                        fontWeight: isCur ? 700 : 400,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {t.title}
                    </span>
                    <DelBtn onClick={() => actions.removeTrack(t.id)} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="sk-cap" style={{ marginTop: 4 }}>
              {L("music.empty")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

window.PlaylistBar = PlaylistBar;
