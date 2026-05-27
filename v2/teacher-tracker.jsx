/* global React, teacher */
// 교사 업무 시간 트래커 — 교실 모드 / 외부 업무 모드
const { useState, useEffect, useRef } = React;

const IDLE_MS = 5 * 60 * 1000;
const TICK_MS = 10 * 1000;
const TICK_SEC = TICK_MS / 1000;

(function () {
  let externalMode = false;
  let startedAt = null;
  const subs = new Set();
  window.workTracker = {
    isExternal() {
      return externalMode;
    },
    startedAt() {
      return startedAt;
    },
    setExternal(on) {
      const next = !!on;
      if (next === externalMode) return;
      externalMode = next;
      startedAt = next ? Date.now() : null;
      for (const fn of subs) fn(externalMode);
    },
    toggle() {
      this.setExternal(!externalMode);
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
})();

function ActivityTracker() {
  const { actions } = teacher.useTeacher();
  const lastActivityRef = useRef(Date.now());
  const pendingSecRef = useRef(0);

  useEffect(() => {
    const bump = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener("mousemove", bump);
    window.addEventListener("keydown", bump);
    window.addEventListener("mousedown", bump);
    window.addEventListener("focus", bump);
    return () => {
      window.removeEventListener("mousemove", bump);
      window.removeEventListener("keydown", bump);
      window.removeEventListener("mousedown", bump);
      window.removeEventListener("focus", bump);
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const external = window.workTracker && window.workTracker.isExternal();
      let active;
      if (external) {
        active = true;
      } else {
        const now = Date.now();
        const idle = now - lastActivityRef.current > IDLE_MS;
        const visible = document.visibilityState === "visible";
        const focused = document.hasFocus();
        active = visible && focused && !idle;
      }
      if (!active) return;

      pendingSecRef.current += TICK_SEC;
      if (pendingSecRef.current >= 60) {
        const m = Math.floor(pendingSecRef.current / 60);
        pendingSecRef.current = pendingSecRef.current % 60;
        actions.addWorkMinutes(m);
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  return null;
}

function TeacherWorkTime() {
  const { state } = teacher.useTeacher();
  const min = teacher.select.workMinutesToday(state);
  const h = Math.floor(min / 60);
  const m = min % 60;
  const pad = (n) => String(n).padStart(2, "0");
  const [blink, setBlink] = useState(true);
  const [external, setExternal] = useState(() => !!(window.workTracker && window.workTracker.isExternal()));

  useEffect(() => {
    const id = setInterval(() => setBlink((b) => !b), 1100);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!window.workTracker) return;
    return window.workTracker.subscribe(setExternal);
  }, []);

  const toggleExternal = () => {
    if (window.workTracker) window.workTracker.toggle();
  };

  const dotColor = external ? "#52c759" : "#ff5e5e";
  const label = external
    ? "업무 모드 ON — 행정·문서 작업 등 (다른 창에서도 시간 기록). 클릭하면 끔"
    : "교무수첩 모드 — 교무수첩을 쓰는 동안 업무 시간이 쌓여요. 클릭하면 업무 모드 전환";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        fontFamily: "var(--mono)",
        fontWeight: 700,
        fontSize: 15,
        color: "var(--ink)",
      }}
    >
      <button
        onClick={toggleExternal}
        title={label}
        style={{
          all: "unset",
          cursor: "pointer",
          flexShrink: 0,
          width: 11,
          height: 11,
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          background: dotColor,
          opacity: external ? 1 : blink ? 0.95 : 0.6,
          border: external ? "1px solid rgba(0,0,0,0.2)" : "none",
          transition: "opacity .5s ease, background .15s",
        }}
      />
      <span
        style={{
          fontSize: 9.5,
          letterSpacing: 0.5,
          color: external ? "#2f7d44" : "var(--ink-2)",
        }}
      >
        {external ? "업무모드" : "교무수첩"}
      </span>
      <span>{pad(h)}</span>
      <span style={{ fontSize: 10, opacity: 0.6 }}>시간</span>
      <span>{pad(m)}</span>
      <span style={{ fontSize: 10, opacity: 0.6 }}>분</span>
    </span>
  );
}

window.ActivityTracker = ActivityTracker;
window.TeacherWorkTime = TeacherWorkTime;
