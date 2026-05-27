/* global React, teacher, DelBtn */
// ===========================================================
// 수업 캡처 틀 (교무수첩용)
// 투명 프레임으로 칠판·자료·학생 작품 등을 구도 잡아 캡처 → 보관함 저장
// ===========================================================

const { useState, useEffect, useRef } = React;

const PC_SHAPES = [
  { id: "rect", label: "기본" },
  { id: "polaroid", label: "폴라로이드" },
  { id: "circle", label: "원형" },
  { id: "wide", label: "와이드" },
];

const PC_TEXTURES = [
  { id: "white", label: "화이트", color: "#ffffff" },
  { id: "chalk", label: "칠판", color: "#3d5c4a" },
  { id: "notebook", label: "공책", color: "#fffef8" },
  { id: "pastel", label: "파스텔", color: "#ffd6e0" },
  { id: "mint", label: "민트", color: "#c6ecd7" },
  { id: "film", label: "필름", color: "#1c1c1c" },
];

const PC_PRESETS = [
  { id: "board", label: "칠판", shape: "wide", texture: "chalk", category: "칠판" },
  { id: "slide", label: "수업자료", shape: "wide", texture: "white", category: "자료" },
  { id: "work", label: "학생작품", shape: "polaroid", texture: "pastel", category: "학생작품" },
  { id: "record", label: "기록용", shape: "rect", texture: "notebook", category: "기록" },
];

const PC_CATEGORIES = ["칠판", "자료", "학생작품", "기록", "행사", "기타"];

const DEFAULT_PC_FRAME = { x: 4, y: 5, w: 92, h: 48 };
const FRAME_MIN_W = 22;
const FRAME_MIN_H = 16;

function clampFrame(f, shape) {
  let { x, y, w, h } = { ...DEFAULT_PC_FRAME, ...f };
  w = Math.max(FRAME_MIN_W, Math.min(100 - x, w));
  h = Math.max(FRAME_MIN_H, Math.min(100 - y, h));
  if (shape === "circle") {
    const s = Math.min(w, h);
    w = s;
    h = s;
  }
  x = Math.max(0, Math.min(100 - w, x));
  y = Math.max(0, Math.min(100 - h, y));
  return { x, y, w, h };
}

function useFrameDrag(containerRef, frame, setFrame, shape) {
  const dragRef = useRef(null);

  useEffect(() => {
    const onMove = (e) => {
      const d = dragRef.current;
      if (!d || !containerRef.current) return;
      const cr = containerRef.current.getBoundingClientRect();
      const dx = ((e.clientX - d.sx) / cr.width) * 100;
      const dy = ((e.clientY - d.sy) / cr.height) * 100;
      let next = { ...d.start };

      if (d.mode === "move") {
        next.x = d.start.x + dx;
        next.y = d.start.y + dy;
      } else {
        const hdl = d.handle;
        if (hdl.includes("e")) next.w = d.start.w + dx;
        if (hdl.includes("w")) {
          next.w = d.start.w - dx;
          next.x = d.start.x + dx;
        }
        if (hdl.includes("s")) next.h = d.start.h + dy;
        if (hdl.includes("n")) {
          next.h = d.start.h - dy;
          next.y = d.start.y + dy;
        }
      }
      setFrame(clampFrame(next, shape));
    };
    const onUp = () => {
      dragRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, [frame, shape, setFrame]);

  const startDrag = (e, mode, handle) => {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = { mode, handle, sx: e.clientX, sy: e.clientY, start: { ...frame } };
    document.body.style.userSelect = "none";
    document.body.style.cursor =
      mode === "move" ? "move" : handle === "se" || handle === "nw" ? "nwse-resize" : handle === "ne" || handle === "sw" ? "nesw-resize" : handle === "e" || handle === "w" ? "ew-resize" : "ns-resize";
  };

  return { startDrag };
}

function pcFrameBorder(shape) {
  if (shape === "polaroid") return "18px 18px 56px 18px";
  if (shape === "wide") return "44px 18px";
  if (shape === "circle") return "26px";
  return "22px";
}
function pcRadius(shape) {
  if (shape === "circle") return "50%";
  return 18;
}

function pcSetAlwaysOnTop(v) {
  try {
    const w = window.__TAURI__ && window.__TAURI__.window;
    if (w && w.getCurrentWindow) w.getCurrentWindow().setAlwaysOnTop(!!v);
  } catch (_) {}
}

async function pcCaptureRegion(innerEl, setMsg) {
  if (!innerEl) return null;
  if (!navigator.mediaDevices?.getDisplayMedia) {
    setMsg("캡처 미지원 — Win+Shift+S 사용");
    return null;
  }
  let stream;
  try {
    const rect = innerEl.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    let originX = (window.screenX || 0) * dpr;
    let originY = (window.screenY || 0) * dpr;
    try {
      const T = window.__TAURI__;
      if (T?.window?.getCurrentWindow) {
        const pos = await T.window.getCurrentWindow().outerPosition();
        if (pos && typeof pos.x === "number") {
          originX = pos.x;
          originY = pos.y;
        }
      }
    } catch (_) {}

    const sx = Math.round(originX + rect.left * dpr);
    const sy = Math.round(originY + rect.top * dpr);
    const sw = Math.max(1, Math.round(rect.width * dpr));
    const sh = Math.max(1, Math.round(rect.height * dpr));

    setMsg("화면 공유에서 ‘전체 화면’을 선택해 주세요…");
    stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 2 }, audio: false });
    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    await video.play();
    await new Promise((r) => setTimeout(r, 350));

    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh);

    return await new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          setMsg("캡처 실패");
          resolve(null);
          return;
        }
        resolve(blob);
      }, "image/png");
    });
  } catch (e) {
    setMsg("캡처 취소/실패: " + (e?.message || e));
    return null;
  } finally {
    if (stream) stream.getTracks().forEach((t) => t.stop());
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

// ---- 메인 뷰: 캡처 틀 / 보관함 ----
function TeacherPhotocardView() {
  useI18n();
  const [mode, setMode] = useState("capture");
  const { state } = teacher.useTeacher();

  useEffect(() => {
    if (mode === "capture") pcSetAlwaysOnTop(true);
    else pcSetAlwaysOnTop(false);
    return () => pcSetAlwaysOnTop(false);
  }, [mode]);

  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column" }}>
      <div
        style={{
          flexShrink: 0,
          display: "flex",
          gap: 4,
          padding: "8px 10px",
          background: "var(--paper)",
          borderBottom: "1.1px solid var(--ink)",
          zIndex: 20,
        }}
      >
        {[["capture", L("t.photo.tabCapture")], ["gallery", L("t.photo.tabGallery", { n: state.captures.length })]].map(([id, lbl]) => (
          <button
            key={id}
            onClick={() => setMode(id)}
            style={{
              all: "unset",
              cursor: "pointer",
              flex: 1,
              textAlign: "center",
              padding: "5px 0",
              borderRadius: 99,
              border: "1.1px solid var(--ink)",
              background: mode === id ? "var(--hi)" : "var(--paper-2)",
              fontFamily: "var(--hand)",
              fontSize: 13,
              fontWeight: mode === id ? 700 : 400,
            }}
          >
            {lbl}
          </button>
        ))}
      </div>
      <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
        {mode === "capture" ? <CaptureFrameView /> : <CaptureGalleryView />}
      </div>
    </div>
  );
}

function CaptureFrameView() {
  const { state, actions } = teacher.useTeacher();
  const pc = state.photocard;
  const frame = clampFrame(pc.frame || DEFAULT_PC_FRAME, pc.shape);
  const tex = PC_TEXTURES.find((t) => t.id === pc.texture) || PC_TEXTURES[0];
  const containerRef = useRef(null);
  const innerRef = useRef(null);
  const [msg, setMsg] = useState("");

  const setFrame = (f) => actions.setPhotocard({ frame: clampFrame(f, pc.shape) });
  const { startDrag } = useFrameDrag(containerRef, frame, setFrame, pc.shape);

  const applyPreset = (p) => {
    const presetFrames = {
      board: { x: 3, y: 4, w: 94, h: 52 },
      slide: { x: 4, y: 8, w: 92, h: 46 },
      work: { x: 12, y: 10, w: 76, h: 58 },
      record: { x: 8, y: 12, w: 84, h: 42 },
    };
    actions.setPhotocard({
      shape: p.shape,
      texture: p.texture,
      category: p.category,
      frame: clampFrame(presetFrames[p.id] || DEFAULT_PC_FRAME, p.shape),
    });
  };

  const onCapture = async () => {
    const blob = await pcCaptureRegion(innerRef.current, setMsg);
    if (!blob) return;
    if (blob.size > 900 * 1024) {
      setMsg("이미지가 너무 커요 (900KB 이하 권장)");
      return;
    }
    const dataUrl = await blobToDataUrl(blob);
    const stu = state.students.find((s) => s.id === pc.studentId);
    const title = pc.caption.trim() || pc.category || "수업 캡처";
    actions.addCapture({
      image: dataUrl,
      title,
      category: pc.category,
      studentId: pc.studentId,
      studentName: stu?.name || "",
      memo: "",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `수업캡처-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setMsg("저장됨 ✓ · 보관함에도 담았어요");
  };

  const sizeLabel = `${Math.round(frame.w)}% × ${Math.round(frame.h)}%`;

  return (
    <div ref={containerRef} style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {/* 캡처 틀 — 위치·크기 드래그 조절 */}
      <div
        style={{
          position: "absolute",
          left: `${frame.x}%`,
          top: `${frame.y}%`,
          width: `${frame.w}%`,
          height: `${frame.h}%`,
          boxSizing: "border-box",
          zIndex: 5,
          display: "flex",
          flexDirection: "column",
          position: "relative",
          ...(pc.shape === "circle" ? { aspectRatio: "1", width: `${frame.w}%`, height: "auto" } : {}),
        }}
      >
        <div
          onMouseDown={(e) => startDrag(e, "move")}
          title="드래그하여 틀 이동"
          style={{
            flexShrink: 0,
            height: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            cursor: "move",
            background: "rgba(255,255,255,0.88)",
            border: "1px solid var(--ink-soft)",
            borderRadius: "8px 8px 0 0",
            fontFamily: "var(--hand)",
            fontSize: 10,
            color: "var(--ink-2)",
            userSelect: "none",
          }}
        >
          <span>⋮⋮</span>
          <span>이동</span>
          <span style={{ marginLeft: "auto", fontFamily: "var(--mono)", fontSize: 9 }}>{sizeLabel}</span>
        </div>
        <div
          style={{
            flex: 1,
            minHeight: 0,
            position: "relative",
            boxSizing: "border-box",
            background: "transparent",
            borderStyle: "solid",
            borderColor: tex.color,
            borderWidth: pcFrameBorder(pc.shape),
            borderRadius: pcRadius(pc.shape),
            boxShadow: "inset 0 0 0 1.4px rgba(0,0,0,.28), 0 10px 28px rgba(0,0,0,.22)",
          }}
        >
          <div ref={innerRef} data-tauri-drag-region style={{ width: "100%", height: "100%", minHeight: 40 }} />
          {pc.caption && (
            <div
              style={{
                position: "absolute",
                left: 10,
                bottom: pc.shape === "polaroid" ? 52 : 10,
                maxWidth: "85%",
                padding: "4px 10px",
                borderRadius: 8,
                background: "rgba(255,255,255,0.9)",
                border: "1px solid var(--ink)",
                fontFamily: "var(--hand)",
                fontSize: 13,
                color: "var(--ink)",
                pointerEvents: "none",
              }}
            >
              {pc.caption}
            </div>
          )}
        </div>
        <FrameResizeHandles startDrag={startDrag} shape={pc.shape} />
      </div>

      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 6,
          transform: "translateX(-50%)",
          maxWidth: "92%",
          textAlign: "center",
          background: "rgba(255,255,255,0.94)",
          border: "1px solid var(--ink-soft)",
          borderRadius: 99,
          padding: "3px 12px",
          fontFamily: "var(--hand)",
          fontSize: 11,
          color: "var(--ink-2)",
          zIndex: 10,
          pointerEvents: "none",
        }}
      >
        {msg || "모서리·가장자리를 드래그해 크기 조절 · 📸 캡처"}
      </div>

      <div
        style={{
          position: "absolute",
          left: 8,
          right: 8,
          bottom: 8,
          zIndex: 15,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div
          className="sk-box"
          style={{
            padding: "8px 10px",
            background: "rgba(255,255,255,0.97)",
            boxShadow: "0 4px 14px rgba(0,0,0,.18)",
          }}
        >
          <div className="sk-cap" style={{ marginBottom: 6 }}>빠른 프리셋</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
            {PC_PRESETS.map((p) => (
              <button key={p.id} onClick={() => applyPreset(p)} style={pcChipBtn}>
                {p.label}
              </button>
            ))}
          </div>
          <input
            value={pc.caption}
            onChange={(e) => actions.setPhotocard({ caption: e.target.value })}
            placeholder="캡션 (예: 3학년 2반 — 분수 단원)"
            style={pcInput}
          />
          <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            <select
              value={pc.category}
              onChange={(e) => actions.setPhotocard({ category: e.target.value })}
              style={{ ...pcInput, flex: 1, minWidth: 80 }}
            >
              {PC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={pc.studentId}
              onChange={(e) => actions.setPhotocard({ studentId: e.target.value })}
              style={{ ...pcInput, flex: 1, minWidth: 100 }}
            >
              <option value="">학생 (선택)</option>
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.number ? `${s.number}번 ` : ""}
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            flexWrap: "wrap",
            justifyContent: "center",
            background: "rgba(255,255,255,0.96)",
            border: "1.1px solid var(--ink)",
            borderRadius: 99,
            padding: "5px 8px",
            boxShadow: "0 4px 14px rgba(0,0,0,.22)",
          }}
        >
          {PC_SHAPES.map((o) => (
            <button
              key={o.id}
              onClick={() => actions.setPhotocard({ shape: o.id })}
              style={{
                ...pcChipBtn,
                background: pc.shape === o.id ? "var(--hi)" : "var(--paper)",
              }}
            >
              {o.label}
            </button>
          ))}
          <span style={{ width: 1, height: 16, background: "var(--ink-soft)" }} />
          {PC_TEXTURES.map((o) => (
            <button
              key={o.id}
              onClick={() => actions.setPhotocard({ texture: o.id })}
              title={o.label}
              style={{
                all: "unset",
                cursor: "pointer",
                width: 18,
                height: 18,
                borderRadius: "50%",
                background: o.color,
                border: pc.texture === o.id ? "2px solid var(--ink)" : "1px solid var(--ink)",
              }}
            />
          ))}
          <span style={{ width: 1, height: 16, background: "var(--ink-soft)" }} />
          <button
            onClick={() => setFrame(DEFAULT_PC_FRAME)}
            style={pcChipBtn}
            title="틀 크기 초기화"
          >
            크기 초기화
          </button>
          <button onClick={onCapture} style={pcCaptureBtn}>
            📸 캡처·저장
          </button>
        </div>
      </div>
    </div>
  );
}

function FrameResizeHandles({ startDrag, shape }) {
  const handles =
    shape === "circle"
      ? [
          { id: "se", style: { right: -5, bottom: -5, cursor: "nwse-resize" } },
          { id: "nw", style: { left: -5, top: 18, cursor: "nwse-resize" } },
        ]
      : [
          { id: "se", style: { right: -5, bottom: -5, cursor: "nwse-resize" } },
          { id: "e", style: { right: -5, top: "50%", marginTop: -7, cursor: "ew-resize" } },
          { id: "s", style: { bottom: -5, left: "50%", marginLeft: -7, cursor: "ns-resize" } },
          { id: "sw", style: { left: -5, bottom: -5, cursor: "nesw-resize" } },
          { id: "ne", style: { right: -5, top: 18, cursor: "nesw-resize" } },
          { id: "nw", style: { left: -5, top: 18, cursor: "nwse-resize" } },
          { id: "n", style: { top: 13, left: "50%", marginLeft: -7, cursor: "ns-resize" } },
          { id: "w", style: { left: -5, top: "50%", marginTop: -7, cursor: "ew-resize" } },
        ];

  return handles.map((h) => (
    <div
      key={h.id}
      onMouseDown={(e) => startDrag(e, "resize", h.id)}
      title="드래그하여 크기 조절"
      style={{
        position: "absolute",
        width: 14,
        height: 14,
        borderRadius: 4,
        background: "var(--hi)",
        border: "1.1px solid var(--ink)",
        boxShadow: "0 1px 0 var(--paper-3)",
        zIndex: 8,
        ...h.style,
      }}
    />
  ));
}

function CaptureGalleryView() {
  const { state, actions } = teacher.useTeacher();
  const [preview, setPreview] = useState(null);
  const list = state.captures ?? [];

  const download = (cap) => {
    const a = document.createElement("a");
    a.href = cap.image;
    a.download = `${cap.title || "수업캡처"}-${cap.date}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  if (preview) {
    const cap = list.find((c) => c.id === preview);
    if (!cap) {
      setPreview(null);
      return null;
    }
    return (
      <div style={{ height: "100%", overflowY: "auto", padding: "12px 14px" }}>
        <button onClick={() => setPreview(null)} style={{ ...pcChipBtn, marginBottom: 10 }}>
          ← 목록
        </button>
        <img
          src={cap.image}
          alt={cap.title}
          style={{ width: "100%", borderRadius: 10, border: "1.1px solid var(--ink)", marginBottom: 10 }}
        />
        <div className="sk-box" style={{ padding: 12 }}>
          <div style={{ fontFamily: "var(--hand)", fontWeight: 700, fontSize: 16 }}>{cap.title}</div>
          <div className="sk-cap" style={{ marginTop: 4 }}>
            {cap.date}
            {cap.category ? ` · ${cap.category}` : ""}
            {cap.studentName ? ` · ${cap.studentName}` : ""}
          </div>
          {cap.memo && (
            <div style={{ marginTop: 8, fontFamily: "var(--hand)", fontSize: 14 }}>{cap.memo}</div>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button onClick={() => download(cap)} style={pcChipBtn}>
              다운로드
            </button>
            <button
              onClick={async () => {
                const ok = await (window.dialog?.confirm("이 캡처를 삭제할까요?") ?? confirm("삭제할까요?"));
                if (ok) {
                  actions.removeCapture(cap.id);
                  setPreview(null);
                }
              }}
              style={{ ...pcChipBtn, background: "var(--bad)", color: "#fff" }}
            >
              삭제
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "12px 14px" }}>
      <ViewHeader ttl={L("t.photo.title")} sub={L("t.photo.sub", { n: list.length })} />
      {list.length === 0 ? (
        <div className="sk-cap">{L("t.photo.empty")}</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 10 }}>
          {list.map((cap) => (
            <button
              key={cap.id}
              onClick={() => setPreview(cap.id)}
              style={{
                all: "unset",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <div className="sk-box" style={{ padding: 6, overflow: "hidden" }}>
                <img
                  src={cap.image}
                  alt=""
                  style={{
                    width: "100%",
                    height: 100,
                    objectFit: "cover",
                    borderRadius: 6,
                    border: "1px solid var(--ink-soft)",
                  }}
                />
                <div
                  style={{
                    marginTop: 6,
                    fontFamily: "var(--hand)",
                    fontSize: 12,
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {cap.title || "(제목 없음)"}
                </div>
                <div className="sk-cap" style={{ fontSize: 10 }}>
                  {cap.category}
                  {cap.studentName ? ` · ${cap.studentName}` : ""}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const pcChipBtn = {
  all: "unset",
  cursor: "pointer",
  padding: "3px 10px",
  borderRadius: 99,
  border: "1.1px solid var(--ink)",
  background: "var(--paper)",
  fontFamily: "var(--hand)",
  fontSize: 12,
  color: "var(--ink)",
};

const pcInput = {
  width: "100%",
  boxSizing: "border-box",
  border: "1px solid var(--ink-soft)",
  borderRadius: 6,
  padding: "5px 8px",
  fontFamily: "var(--hand)",
  fontSize: 13,
  outline: "none",
};

const pcCaptureBtn = {
  all: "unset",
  cursor: "pointer",
  padding: "4px 14px",
  borderRadius: 99,
  border: "1.1px solid var(--ink)",
  background: "linear-gradient(180deg, var(--point-soft), var(--point))",
  fontFamily: "var(--hand)",
  fontWeight: 700,
  fontSize: 12,
  color: "var(--ink)",
};

window.TeacherPhotocardView = TeacherPhotocardView;
window.PhotocardView = TeacherPhotocardView;
