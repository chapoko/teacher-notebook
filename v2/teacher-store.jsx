/* global React */
// ===========================================================
// 교무수첩 (오늘의 교실) — 데이터 레이어
// localStorage 한 키에 전체 상태 JSON 저장
// ===========================================================

const STORAGE_KEY = "teacher-notebook.v1";
const PERIODS = 7;
const WEEKDAYS = [
  { key: "mon", label: "월", dow: 1 },
  { key: "tue", label: "화", dow: 2 },
  { key: "wed", label: "수", dow: 3 },
  { key: "thu", label: "목", dow: 4 },
  { key: "fri", label: "금", dow: 5 },
];

const uid = () => Math.random().toString(36).slice(2, 10);
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const fmtKDate = (iso) => {
  if (window.i18n && window.i18n.fmtDate) return window.i18n.fmtDate(iso);
  const [y, m, d] = iso.split("-").map(Number);
  const dow = ["일", "월", "화", "수", "목", "금", "토"][new Date(y, m - 1, d).getDay()];
  return `${m}월 ${d}일 (${dow})`;
};
const emptyWeekSchedule = () =>
  Object.fromEntries(WEEKDAYS.map((w) => [w.key, Array(PERIODS).fill("")]));

function parseTime(t) {
  if (!t || typeof t !== "string") return null;
  const m = t.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Math.min(23, Math.max(0, parseInt(m[1], 10)));
  const min = Math.min(59, Math.max(0, parseInt(m[2], 10)));
  return h * 60 + min;
}

function fmtTime(mins) {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function normalizeTimeStr(t) {
  const mins = parseTime(t);
  return mins == null ? null : fmtTime(mins);
}

/** 기본: 9시 시작, 45분 수업 + 10분 쉬는시간 × 7교시 */
function defaultBellSchedule() {
  const items = [];
  let m = 9 * 60;
  for (let i = 0; i < PERIODS; i++) {
    const ps = m;
    m += 45;
    items.push({ id: `p${i}`, type: "period", periodIndex: i, start: fmtTime(ps), end: fmtTime(m) });
    if (i < PERIODS - 1) {
      const bs = m;
      m += 10;
      items.push({ id: `b${i}`, type: "break", label: "쉬는시간", start: fmtTime(bs), end: fmtTime(m) });
    }
  }
  return items;
}

function normalizeBellSchedule(list) {
  if (!Array.isArray(list) || !list.length) return defaultBellSchedule();
  return list.map((b, i) => {
    const type = b.type === "lunch" || b.type === "break" ? b.type : "period";
    const start = normalizeTimeStr(b.start) || "09:00";
    const end = normalizeTimeStr(b.end) || start;
    const out = { id: b.id || `blk-${i}`, type, start, end };
    if (type === "period") {
      out.periodIndex = Math.max(0, Math.min(PERIODS - 1, Number(b.periodIndex) || 0));
    } else {
      out.label = String(b.label || (type === "lunch" ? "점심시간" : "쉬는시간")).trim() || (type === "lunch" ? "점심시간" : "쉬는시간");
    }
    return out;
  });
}

function getBellSchedule(state) {
  const raw = state?.bellSchedule;
  if (Array.isArray(raw) && raw.length) return normalizeBellSchedule(raw);
  return defaultBellSchedule();
}

function seed() {
  return {
    schemaVersion: 1,
    todos: [],
    baseSchedule: emptyWeekSchedule(),
    bellSchedule: defaultBellSchedule(),
    todayOverrides: {},
    students: [],
    counseling: [],
    guidance: [],
    classEvents: [],
    quickMemo: "",
    playlist: [],
    workSessions: [],
    photocard: {
      shape: "wide",
      texture: "chalk",
      category: "칠판",
      caption: "",
      studentId: "",
      frame: { x: 4, y: 5, w: 92, h: 48 },
    },
    captures: [],
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const data = JSON.parse(raw);
    if (!data || data.schemaVersion !== 1) return seed();
    data.todos ??= [];
    data.baseSchedule ??= emptyWeekSchedule();
    data.bellSchedule = normalizeBellSchedule(data.bellSchedule ?? defaultBellSchedule());
    data.todayOverrides ??= {};
    data.students ??= [];
    data.counseling ??= [];
    linkCounselingToStudents(data);
    data.guidance ??= [];
    data.classEvents ??= [];
    data.quickMemo ??= "";
    data.playlist ??= [];
    data.workSessions ??= [];
    data.photocard ??= {
      shape: "wide",
      texture: "chalk",
      category: "칠판",
      caption: "",
      studentId: "",
      frame: { x: 4, y: 5, w: 92, h: 48 },
    };
    if (!data.photocard.frame || typeof data.photocard.frame.w !== "number") {
      data.photocard.frame = { x: 4, y: 5, w: 92, h: 48 };
    }
    data.captures ??= [];
    if (!data.workSessions.length) {
      try {
        const old = JSON.parse(localStorage.getItem("vibe-diary.v1") || "null");
        if (old?.workSessions?.length) data.workSessions = old.workSessions;
      } catch (_) {}
    }
    if (!data.playlist.length) {
      try {
        const old = JSON.parse(localStorage.getItem("vibe-diary.v1") || "null");
        if (old?.playlist?.length) data.playlist = old.playlist;
      } catch (_) {}
    }
    for (const w of WEEKDAYS) {
      if (!Array.isArray(data.baseSchedule[w.key])) data.baseSchedule[w.key] = Array(PERIODS).fill("");
      while (data.baseSchedule[w.key].length < PERIODS) data.baseSchedule[w.key].push("");
      data.baseSchedule[w.key] = data.baseSchedule[w.key].slice(0, PERIODS);
    }
    return data;
  } catch (e) {
    console.warn("teacher-store: load failed", e);
    return seed();
  }
}

function save(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn("teacher-store: save failed", e);
  }
}

let _state = load();
const _subs = new Set();
function setState(updater) {
  const next = typeof updater === "function" ? updater(_state) : updater;
  _state = next;
  save(_state);
  _subs.forEach((fn) => fn(_state));
}
function subscribe(fn) {
  _subs.add(fn);
  return () => _subs.delete(fn);
}

/** 기존 상담기록(이름만 있음) → 학생명단 id 연결 */
function linkCounselingToStudents(data) {
  if (!Array.isArray(data.counseling) || !Array.isArray(data.students)) return;
  for (const c of data.counseling) {
    if (c.studentId) continue;
    const name = String(c.studentName || "").trim();
    if (!name) continue;
    const st = data.students.find((s) => s.name === name);
    if (st) c.studentId = st.id;
  }
}

function studentsSorted(state) {
  return [...(state.students ?? [])].sort((a, b) => {
    const na = parseInt(String(a.number || "").replace(/\D/g, ""), 10);
    const nb = parseInt(String(b.number || "").replace(/\D/g, ""), 10);
    if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
    return (a.name || "").localeCompare(b.name || "", "ko");
  });
}

function getStudent(state, studentId) {
  return (state.students ?? []).find((s) => s.id === studentId) ?? null;
}

function weekdayKeyForDate(iso = today()) {
  const dow = new Date(iso + "T12:00:00").getDay();
  return WEEKDAYS.find((w) => w.dow === dow)?.key ?? null;
}

function getScheduleForDate(state, iso = today()) {
  const wk = weekdayKeyForDate(iso);
  if (!wk) return { weekday: null, periods: Array(PERIODS).fill(""), isWeekend: true };
  const base = (state.baseSchedule[wk] ?? []).slice(0, PERIODS);
  const ov = state.todayOverrides[iso] ?? {};
  const periods = base.map((sub, i) => {
    const key = String(i + 1);
    return ov[key] !== undefined && ov[key] !== null ? ov[key] : sub;
  });
  return { weekday: wk, periods, isWeekend: false };
}

function minutesNow() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

/** 지금 해당하는 시간표 블록 (수업·쉬는·점심) */
function getCurrentBellBlock(state) {
  const mins = minutesNow();
  for (const block of getBellSchedule(state)) {
    const s = parseTime(block.start);
    const e = parseTime(block.end);
    if (s == null || e == null) continue;
    if (mins >= s && mins < e) return block;
  }
  return null;
}

/** 저장된 교시 시간 기준 현재 교시 (0-based), 수업 중이 아니면 -1 */
function currentPeriodIndex(state) {
  const block = getCurrentBellBlock(state);
  return block?.type === "period" ? block.periodIndex : -1;
}

function fmtTimeRange(start, end) {
  return `${start || "—"}–${end || "—"}`;
}

const actions = {
  addTodo(title) {
    if (!title?.trim()) return;
    setState((s) => ({
      ...s,
      todos: [
        ...s.todos,
        { id: uid(), title: title.trim(), done: false, createdAt: today() },
      ],
    }));
  },
  toggleTodo(id) {
    setState((s) => ({
      ...s,
      todos: s.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  },
  updateTodo(id, title) {
    setState((s) => ({
      ...s,
      todos: s.todos.map((t) => (t.id === id ? { ...t, title: title.trim() } : t)),
    }));
  },
  removeTodo(id) {
    setState((s) => ({ ...s, todos: s.todos.filter((t) => t.id !== id) }));
  },

  setBasePeriod(weekday, periodIndex, subject) {
    setState((s) => {
      const row = [...(s.baseSchedule[weekday] ?? Array(PERIODS).fill(""))];
      row[periodIndex] = subject;
      return { ...s, baseSchedule: { ...s.baseSchedule, [weekday]: row } };
    });
  },
  setTodayOverride(periodIndex, subject) {
    const iso = today();
    setState((s) => {
      const day = { ...(s.todayOverrides[iso] ?? {}) };
      const key = String(periodIndex + 1);
      if (!subject?.trim()) delete day[key];
      else day[key] = subject.trim();
      const next = { ...s.todayOverrides };
      if (Object.keys(day).length) next[iso] = day;
      else delete next[iso];
      return { ...s, todayOverrides: next };
    });
  },
  clearTodayOverrides(iso = today()) {
    setState((s) => {
      const next = { ...s.todayOverrides };
      delete next[iso];
      return { ...s, todayOverrides: next };
    });
  },

  updateBellBlock(id, patch) {
    setState((s) => {
      const sched = getBellSchedule(s).map((b) => {
        if (b.id !== id) return b;
        const next = { ...b, ...patch };
        if (patch.start != null) next.start = normalizeTimeStr(patch.start) || b.start;
        if (patch.end != null) next.end = normalizeTimeStr(patch.end) || b.end;
        if (next.type === "period") {
          next.periodIndex = Math.max(0, Math.min(PERIODS - 1, Number(next.periodIndex) || 0));
          delete next.label;
        } else if (next.type === "lunch" || next.type === "break") {
          next.label = String(next.label || (next.type === "lunch" ? "점심시간" : "쉬는시간")).trim();
          delete next.periodIndex;
        }
        return next;
      });
      return { ...s, bellSchedule: normalizeBellSchedule(sched) };
    });
  },
  addBellBlock(kind) {
    setState((s) => {
      const sched = [...getBellSchedule(s)];
      const lastEnd = sched.length ? parseTime(sched[sched.length - 1].end) : 9 * 60;
      const base = lastEnd != null ? lastEnd : 9 * 60;
      let block;
      if (kind === "period") {
        const used = new Set(sched.filter((b) => b.type === "period").map((b) => b.periodIndex));
        let idx = 0;
        while (used.has(idx) && idx < PERIODS) idx++;
        if (idx >= PERIODS) return s;
        block = {
          id: `p${idx}-${uid()}`,
          type: "period",
          periodIndex: idx,
          start: fmtTime(base),
          end: fmtTime(base + 45),
        };
      } else if (kind === "lunch") {
        block = { id: `lunch-${uid()}`, type: "lunch", label: "점심시간", start: fmtTime(base), end: fmtTime(base + 50) };
      } else {
        block = { id: `break-${uid()}`, type: "break", label: "쉬는시간", start: fmtTime(base), end: fmtTime(base + 10) };
      }
      return { ...s, bellSchedule: normalizeBellSchedule([...sched, block]) };
    });
  },
  removeBellBlock(id) {
    setState((s) => ({
      ...s,
      bellSchedule: normalizeBellSchedule(getBellSchedule(s).filter((b) => b.id !== id)),
    }));
  },
  moveBellBlock(id, dir) {
    setState((s) => {
      const sched = [...getBellSchedule(s)];
      const i = sched.findIndex((b) => b.id === id);
      if (i < 0) return s;
      const j = dir === "up" ? i - 1 : i + 1;
      if (j < 0 || j >= sched.length) return s;
      [sched[i], sched[j]] = [sched[j], sched[i]];
      return { ...s, bellSchedule: sched };
    });
  },
  resetBellSchedule() {
    setState((s) => ({ ...s, bellSchedule: defaultBellSchedule() }));
  },

  addStudent(data) {
    const { number, name, className = "", phone = "", notes = "", memo = "", photo = "" } = data;
    if (!name?.trim()) return;
    setState((s) => ({
      ...s,
      students: [
        ...s.students,
        {
          id: uid(),
          number: String(number ?? "").trim(),
          name: name.trim(),
          className: className.trim(),
          phone: phone.trim(),
          notes: notes.trim(),
          memo: memo.trim(),
          photo: photo || "",
          createdAt: today(),
        },
      ],
    }));
  },
  updateStudent(id, patch) {
    setState((s) => ({
      ...s,
      students: s.students.map((st) => (st.id === id ? { ...st, ...patch } : st)),
    }));
  },
  removeStudent(id) {
    setState((s) => ({ ...s, students: s.students.filter((st) => st.id !== id) }));
  },

  addCounseling(data) {
    const { studentId, date, content, followUp = "", checked = false } = data;
    if (!studentId || !content?.trim()) return;
    setState((s) => {
      const st = getStudent(s, studentId);
      if (!st) return s;
      return {
        ...s,
        counseling: [
          {
            id: uid(),
            studentId: st.id,
            studentName: st.name,
            date: date || today(),
            content: content.trim(),
            followUp: followUp.trim(),
            checked: !!checked,
            createdAt: today(),
          },
          ...s.counseling,
        ],
      };
    });
  },
  updateCounseling(id, patch) {
    setState((s) => ({
      ...s,
      counseling: s.counseling.map((c) => {
        if (c.id !== id) return c;
        const next = { ...c, ...patch };
        if (patch.studentId) {
          const st = getStudent(s, patch.studentId);
          if (st) {
            next.studentId = st.id;
            next.studentName = st.name;
          }
        }
        return next;
      }),
    }));
  },
  removeCounseling(id) {
    setState((s) => ({ ...s, counseling: s.counseling.filter((c) => c.id !== id) }));
  },

  addGuidance(data) {
    const { date, studentName, situation, action = "", important = false } = data;
    if (!studentName?.trim() || !situation?.trim()) return;
    setState((s) => ({
      ...s,
      guidance: [
        {
          id: uid(),
          date: date || today(),
          studentName: studentName.trim(),
          situation: situation.trim(),
          action: action.trim(),
          important: !!important,
          createdAt: today(),
        },
        ...s.guidance,
      ],
    }));
  },
  updateGuidance(id, patch) {
    setState((s) => ({
      ...s,
      guidance: s.guidance.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
  },
  removeGuidance(id) {
    setState((s) => ({ ...s, guidance: s.guidance.filter((g) => g.id !== id) }));
  },

  addClassEvent(data) {
    const { date, title, content = "", important = false } = data;
    if (!title?.trim()) return;
    setState((s) => ({
      ...s,
      classEvents: [
        {
          id: uid(),
          date: date || today(),
          title: title.trim(),
          content: content.trim(),
          important: !!important,
          createdAt: today(),
        },
        ...s.classEvents,
      ],
    }));
  },
  updateClassEvent(id, patch) {
    setState((s) => ({
      ...s,
      classEvents: s.classEvents.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  },
  removeClassEvent(id) {
    setState((s) => ({ ...s, classEvents: s.classEvents.filter((e) => e.id !== id) }));
  },

  setQuickMemo(text) {
    setState((s) => ({ ...s, quickMemo: text }));
  },

  addTrack({ url, videoId, title = "" }) {
    if (!videoId) return;
    setState((s) => ({
      ...s,
      playlist: [
        ...s.playlist,
        {
          id: uid(),
          url,
          videoId,
          title: title.trim() || "YouTube 트랙",
          createdAt: today(),
        },
      ],
    }));
  },
  removeTrack(id) {
    setState((s) => ({ ...s, playlist: s.playlist.filter((t) => t.id !== id) }));
  },

  setPhotocard(patch) {
    setState((s) => ({ ...s, photocard: { ...s.photocard, ...patch } }));
  },

  addCapture({ image, title = "", category = "", studentId = "", studentName = "", memo = "" }) {
    if (!image) return;
    setState((s) => ({
      ...s,
      captures: [
        {
          id: uid(),
          image,
          title: title.trim(),
          category: category.trim(),
          studentId: studentId || "",
          studentName: studentName.trim(),
          memo: memo.trim(),
          date: today(),
          createdAt: new Date().toISOString(),
        },
        ...s.captures,
      ],
    }));
  },
  removeCapture(id) {
    setState((s) => ({ ...s, captures: s.captures.filter((c) => c.id !== id) }));
  },
  updateCapture(id, patch) {
    setState((s) => ({
      ...s,
      captures: s.captures.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  },

  addWorkMinutes(min) {
    if (min <= 0) return;
    const t = today();
    setState((s) => {
      const sessions = s.workSessions.slice();
      const idx = sessions.findIndex((w) => w.date === t);
      if (idx >= 0) {
        sessions[idx] = { ...sessions[idx], minutes: sessions[idx].minutes + min };
      } else {
        sessions.push({ date: t, minutes: min });
      }
      return { ...s, workSessions: sessions };
    });
  },

  async hardReset() {
    const msg = "정말 교무수첩의 모든 데이터를 지울까요?";
    const ok = await (window.dialog ? window.dialog.confirm(msg) : Promise.resolve(confirm(msg)));
    if (!ok) return;
    setState(seed());
  },
};

function useTeacher() {
  const [, setTick] = React.useState(0);
  React.useEffect(() => subscribe(() => setTick((x) => x + 1)), []);
  return { state: _state, actions };
}

/** 교시 경계마다 '지금' 표시 갱신 */
function useBellClock() {
  const [, tick] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 60 * 1000);
    return () => clearInterval(id);
  }, []);
  return tick;
}

const select = {
  todosOpen: (s) => s.todos.filter((t) => !t.done),
  todosDone: (s) => s.todos.filter((t) => t.done),
  counselingSorted: (s) =>
    [...s.counseling].sort((a, b) => (b.date || "").localeCompare(a.date || "")),
  counselingForStudent: (s, studentId) =>
    [...s.counseling]
      .filter((c) => c.studentId === studentId)
      .sort((a, b) => (b.date || "").localeCompare(a.date || "")),
  counselingCountForStudent: (s, studentId) =>
    s.counseling.filter((c) => c.studentId === studentId).length,
  counselingOpenForStudent: (s, studentId) =>
    s.counseling.filter((c) => c.studentId === studentId && !c.checked).length,
  studentsSorted,
  guidanceSorted: (s) =>
    [...s.guidance].sort((a, b) => (b.date || "").localeCompare(a.date || "")),
  eventsSorted: (s) =>
    [...s.classEvents].sort((a, b) => (b.date || "").localeCompare(a.date || "")),
  workMinutesToday: (s) => {
    const t = today();
    const sess = (s.workSessions ?? []).find((w) => w.date === t);
    return sess?.minutes ?? 0;
  },
  classEventsOnDate: (s, date) =>
    (s.classEvents ?? []).filter((e) => e.date === date).sort((a, b) => (b.important ? 1 : 0) - (a.important ? 1 : 0)),
};

window.teacher = {
  useTeacher,
  useBellClock,
  actions,
  select,
  today,
  fmtKDate,
  fmtTimeRange,
  getScheduleForDate,
  getStudent,
  studentsSorted,
  getBellSchedule,
  getCurrentBellBlock,
  weekdayKeyForDate,
  currentPeriodIndex,
  defaultBellSchedule,
  WEEKDAYS,
  PERIODS,
  STORAGE_KEY,
};
