/* global React, teacher, InlineAdd, DelBtn */
const { useState } = React;

const paneHead = { display: "flex", alignItems: "center", gap: 6, marginBottom: 6 };
const paneHeadTight = { ...paneHead, marginBottom: 5 };
const divider = { borderTop: "1.6px solid var(--ink)", flexShrink: 0 };

function TeacherTodayView() {
  useI18n();
  const { state, actions } = teacher.useTeacher();
  teacher.useBellClock();
  const todayStr = teacher.today();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [scheduleEdit, setScheduleEdit] = useState(false);
  const [eventPopup, setEventPopup] = useState(null);
  const viewDate = selectedDate || todayStr;
  const isToday = viewDate === todayStr;

  React.useEffect(() => {
    if (!isToday) setScheduleEdit(false);
  }, [isToday, viewDate]);

  const open = teacher.select.todosOpen(state);
  const done = teacher.select.todosDone(state);
  const sched = teacher.getScheduleForDate(state, viewDate);
  const curPeriod = isToday ? teacher.currentPeriodIndex(state) : -1;
  const bellSchedule = teacher.getBellSchedule(state);
  const hasOverrides =
    isToday &&
    !!(state.todayOverrides[viewDate] && Object.keys(state.todayOverrides[viewDate]).length);

  const eventDates = new Set((state.classEvents ?? []).map((e) => e.date).filter(Boolean));
  const counselDates = new Set((state.counseling ?? []).map((c) => c.date).filter(Boolean));

  const onPickDate = (ds) => {
    setSelectedDate(ds);
    const evts = teacher.select.classEventsOnDate(state, ds);
    setEventPopup(evts.length ? { date: ds, events: evts } : null);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, position: "relative" }}>
      {/* 위 — 할 일 (컴팩트) */}
      <div style={{ flex: "1 1 0", minHeight: 0, maxHeight: "34%", overflowY: "auto", padding: "10px 14px 8px" }}>
        <div style={paneHead}>
          <div className="sk-label" style={{ flex: 1 }}>
            {L("t.today.header", { tab: L("tab.today"), n: open.length })}
          </div>
          {!isToday && (
            <button
              onClick={() => setSelectedDate(todayStr)}
              style={{
                all: "unset",
                cursor: "pointer",
                padding: "2px 9px",
                borderRadius: 99,
                border: "1.1px solid var(--ink)",
                background: "var(--paper)",
                fontFamily: "var(--hand)",
                fontSize: 11,
                color: "var(--ink)",
              }}
            >
              ↩ {L("todo.backToday")}
            </button>
          )}
        </div>
        <div style={{ marginBottom: 5 }}>
          <InlineAdd placeholder={L("todo.addPh")} onAdd={(t) => actions.addTodo(t)} />
        </div>
        {open.map((t, i) => (
          <TodoItem key={t.id} t={t} i={i} actions={actions} />
        ))}
        {open.length === 0 && (
          <div className="sk-cap" style={{ padding: "4px 2px" }}>
            {L("todo.emptyToday")}
          </div>
        )}
        {done.length > 0 && (
          <>
            <div className="sk-label" style={{ margin: "8px 0 4px", fontSize: 11 }}>
              {L("todo.done")}
            </div>
            {done.map((t, i) => (
              <TodoItem key={t.id} t={t} i={i} actions={actions} done />
            ))}
          </>
        )}
      </div>

      <div style={divider} />

      {/* 가운데 — 시간표 */}
      <div style={{ flex: "1.55 1 0", minHeight: 100, overflowY: "auto", padding: "8px 14px" }}>
        <div style={paneHeadTight}>
          <div className="sk-label" style={{ flex: 1 }}>
            {L("t.schedule.header", { date: teacher.fmtKDate(viewDate) })}
          </div>
          {isToday && !scheduleEdit && (
            <button onClick={() => setScheduleEdit(true)} style={schedEditBtn}>
              {L("t.schedule.edit")}
            </button>
          )}
          {isToday && scheduleEdit && (
            <>
              {hasOverrides && (
                <button
                  onClick={() => actions.clearTodayOverrides(viewDate)}
                  style={{ ...schedEditBtn, background: "var(--cream-soft)" }}
                >
                  {L("t.schedule.revert")}
                </button>
              )}
              <button onClick={() => setScheduleEdit(false)} style={{ ...schedEditBtn, background: "var(--hi)" }}>
                {L("common.done")}
              </button>
            </>
          )}
        </div>
        {sched.isWeekend ? (
          <div className="sk-cap">{L("t.weekend")}</div>
        ) : (
          <TodaySchedulePanel
            periods={sched.periods}
            bellSchedule={bellSchedule}
            curPeriod={curPeriod}
            currentBlock={isToday ? teacher.getCurrentBellBlock(state) : null}
            overrides={isToday ? state.todayOverrides[viewDate] ?? {} : {}}
            onTodayEdit={isToday && scheduleEdit ? (idx, val) => actions.setTodayOverride(idx, val) : null}
            editing={isToday && scheduleEdit}
          />
        )}
      </div>

      <div style={divider} />

      {/* 아래 — 캘린더 */}
      <div style={{ flex: "1.35 1 0", minHeight: 120, overflow: "hidden", padding: "8px 14px 10px", position: "relative" }}>
        <TeacherMonthCalendar
          eventDates={eventDates}
          counselDates={counselDates}
          selectedDate={viewDate}
          onPick={onPickDate}
        />
      </div>

      {eventPopup && (
        <ClassEventPopup
          date={eventPopup.date}
          events={eventPopup.events}
          onClose={() => setEventPopup(null)}
        />
      )}
    </div>
  );
}

function ClassEventPopup({ date, events, onClose }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 30,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        padding: "8px 12px 16px",
        background: "rgba(40,51,63,0.12)",
        pointerEvents: "auto",
      }}
    >
      <div
        className="sk-box"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 340,
          maxHeight: "min(220px, 45vh)",
          overflowY: "auto",
          padding: "12px 14px",
          background: "var(--paper)",
          boxShadow: "0 4px 0 var(--paper-3), 0 8px 20px rgba(40,51,63,0.2)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <span className="sk-badge" style={{ background: "var(--blue-soft)" }}>
            {date}
          </span>
          <span className="sk-label" style={{ flex: 1 }}>
            {L("t.classEvents")}
          </span>
          <button onClick={onClose} style={popupCloseBtn}>
            ✕
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {events.map((e) => (
            <div
              key={e.id}
              style={{
                padding: "8px 10px",
                borderRadius: 8,
                background: e.important ? "var(--pink-soft)" : "var(--paper-2)",
                border: "1px solid var(--ink-soft)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontFamily: "var(--hand)", fontWeight: 700, fontSize: 15, flex: 1 }}>
                  {e.title}
                </span>
                {e.important && <span style={{ fontSize: 12 }}>★</span>}
              </div>
              {e.content && (
                <div
                  style={{
                    marginTop: 4,
                    fontFamily: "var(--hand)",
                    fontSize: 13,
                    color: "var(--ink-2)",
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.4,
                  }}
                >
                  {e.content}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const popupCloseBtn = {
  all: "unset",
  cursor: "pointer",
  width: 22,
  height: 22,
  borderRadius: "50%",
  border: "1.1px solid var(--ink)",
  display: "grid",
  placeItems: "center",
  fontSize: 11,
  background: "var(--paper-2)",
};

function TodoItem({ t, i, actions, done }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(t.title);
  const tape = ["#ffeaf2", "#fffbd1", "#e9f8d8", "#dfeaf9", "#efe8f8"][i % 5];
  return (
    <div
      className="sk-box"
      style={{
        marginBottom: 4,
        padding: "3px 8px",
        display: "flex",
        alignItems: "center",
        gap: 6,
        background: tape,
        opacity: done ? 0.65 : 1,
      }}
    >
      <button
        onClick={() => actions.toggleTodo(t.id)}
        style={{
          all: "unset",
          cursor: "pointer",
          width: 17,
          height: 17,
          borderRadius: 5,
          border: "1.1px solid var(--ink)",
          background: t.done ? "var(--mint)" : "var(--paper)",
          display: "grid",
          placeItems: "center",
          fontSize: 11,
          flexShrink: 0,
        }}
      >
        {t.done ? "✓" : ""}
      </button>
      {editing ? (
        <input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onBlur={() => {
            if (val.trim()) actions.updateTodo(t.id, val);
            setEditing(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (val.trim()) actions.updateTodo(t.id, val);
              setEditing(false);
            }
          }}
          autoFocus
          style={{
            flex: 1,
            border: 0,
            outline: "none",
            background: "transparent",
            fontFamily: "var(--hand)",
            fontSize: 13,
            lineHeight: 1.25,
            textDecoration: done ? "line-through" : "none",
          }}
        />
      ) : (
        <span
          onDoubleClick={() => setEditing(true)}
          style={{
            flex: 1,
            fontFamily: "var(--hand)",
            fontSize: 13,
            lineHeight: 1.25,
            textDecoration: done ? "line-through" : "none",
            cursor: "text",
          }}
        >
          {t.title}
        </span>
      )}
      <DelBtn onClick={() => actions.removeTodo(t.id)} />
    </div>
  );
}

function TodaySchedulePanel({ periods, bellSchedule, curPeriod, currentBlock, overrides, onTodayEdit, editing }) {
  useI18n();
  const renderPeriodRow = (block) => {
    const i = block.periodIndex;
    const sub = periods[i] ?? "";
    const isNow = i === curPeriod;
    const overridden = overrides[String(i + 1)] !== undefined;
    return (
      <div
        key={block.id}
        className="sk-box"
        style={{
          padding: "5px 8px",
          background: isNow ? "var(--hi)" : overridden ? "var(--lavender-soft)" : "var(--paper)",
          border: isNow ? "1.4px solid var(--ink)" : undefined,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: editing ? 3 : 0, flexWrap: "wrap" }}>
          <span className="sk-badge" style={{ background: isNow ? "var(--pink)" : "var(--blue-soft)" }}>
            {L("t.period", { n: i + 1 })}
          </span>
          <span className="sk-cap" style={{ fontSize: 11 }}>{teacher.fmtTimeRange(block.start, block.end)}</span>
          {isNow && <span className="sk-cap" style={{ color: "var(--ink)", fontWeight: 700 }}>{L("t.now")}</span>}
          {overridden && <span className="sk-cap">{L("t.todayOverride")}</span>}
          {!editing && (
            <span style={{ flex: 1, fontFamily: "var(--hand)", fontSize: 13, textAlign: "right", minWidth: 60 }}>
              {sub || "—"}
            </span>
          )}
        </div>
        {editing && (
          <input
            value={sub}
            onChange={(e) => onTodayEdit(i, e.target.value)}
            placeholder={L("t.subjectPh")}
            style={{
              width: "100%",
              boxSizing: "border-box",
              border: "1px dashed var(--ink-soft)",
              borderRadius: 6,
              padding: "4px 8px",
              fontFamily: "var(--hand)",
              fontSize: 14,
              background: "rgba(255,255,255,0.6)",
              outline: "none",
            }}
          />
        )}
      </div>
    );
  };

  const renderBreakRow = (block) => {
    const isNow = currentBlock?.id === block.id;
    const isLunch = block.type === "lunch";
    return (
      <div
        key={block.id}
        className="sk-box"
        style={{
          padding: "4px 8px",
          background: isNow ? (isLunch ? "var(--cream-soft)" : "var(--paper-3)") : "transparent",
          border: isNow ? "1.2px dashed var(--ink-soft)" : "1px dashed var(--ink-soft)",
          opacity: isNow ? 1 : 0.88,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="sk-badge" style={{ background: isLunch ? "var(--cream-soft)" : "var(--paper-3)", fontSize: 11 }}>
            {block.label || (isLunch ? L("t.lunch") : L("t.break"))}
          </span>
          <span className="sk-cap" style={{ fontSize: 11 }}>{teacher.fmtTimeRange(block.start, block.end)}</span>
          {isNow && <span className="sk-cap" style={{ fontWeight: 700 }}>{L("t.now")}</span>}
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {bellSchedule.map((block) =>
        block.type === "period" ? renderPeriodRow(block) : renderBreakRow(block)
      )}
      {editing && (
        <div className="sk-cap" style={{ marginTop: 2, fontSize: 11 }}>
          {L("t.scheduleEditHint")}
        </div>
      )}
    </div>
  );
}

const schedEditBtn = {
  all: "unset",
  cursor: "pointer",
  padding: "2px 8px",
  borderRadius: 99,
  border: "1.1px solid var(--ink)",
  background: "var(--paper)",
  fontFamily: "var(--hand)",
  fontSize: 11,
  color: "var(--ink)",
  flexShrink: 0,
};

function TeacherMonthCalendar({ eventDates, counselDates, selectedDate, onPick }) {
  useI18n();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const todayStr = teacher.today();

  const startDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const rows = cells.length / 7;
  const dows =
    window.i18n && window.i18n.weekdays
      ? window.i18n.weekdays()
      : ["일", "월", "화", "수", "목", "금", "토"];

  const prev = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else setMonth((m) => m - 1);
  };
  const next = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else setMonth((m) => m + 1);
  };
  const goToday = () => {
    setYear(now.getFullYear());
    setMonth(now.getMonth());
    onPick(todayStr);
  };

  const ymLabel = window.i18n.fmtYearMonth(year, month);

  return (
    <div
      style={{
        height: "100%",
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        border: "1.1px solid var(--ink)",
        borderRadius: 10,
        overflow: "hidden",
        background: "white",
      }}
    >
      <div
        style={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: 4,
          padding: "4px 8px",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--chrome,#a9cdf5) 42%, white), color-mix(in srgb, var(--chrome,#a9cdf5) 12%, white))",
          borderBottom: "1.1px solid var(--ink)",
        }}
      >
        <button onClick={prev} style={calNavBtn}>
          ◀
        </button>
        <div
          style={{
            flex: 1,
            textAlign: "center",
            fontFamily: "var(--hand)",
            fontSize: 13,
            fontWeight: 700,
            color: "var(--ink)",
            cursor: "pointer",
          }}
          onClick={goToday}
        >
          {ymLabel}
        </div>
        <button onClick={next} style={calNavBtn}>
          ▶
        </button>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7,1fr)",
          flexShrink: 0,
          background: "#f7f9fc",
        }}
      >
        {dows.map((w, i) => (
          <div
            key={i}
            style={{
              textAlign: "center",
              padding: "2px 0",
              fontFamily: "var(--mono)",
              fontSize: 10,
              color: i === 0 ? "#e06a7a" : i === 6 ? "#5b8fd6" : "var(--ink-3)",
            }}
          >
            {w}
          </div>
        ))}
      </div>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          display: "grid",
          gridTemplateColumns: "repeat(7,1fr)",
          gridTemplateRows: `repeat(${rows}, minmax(30px, 1fr))`,
        }}
      >
        {cells.map((d, i) => {
          if (d == null)
            return (
              <div
                key={i}
                style={{
                  borderTop: "1px solid #eef0f3",
                  borderLeft: i % 7 === 0 ? "none" : "1px solid #eef0f3",
                }}
              />
            );
          const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const isToday = ds === todayStr;
          const isSelected = ds === selectedDate;
          const hasEvent = eventDates.has(ds);
          const hasCounsel = counselDates.has(ds);
          return (
            <button
              key={i}
              onClick={() => onPick(ds)}
              style={{
                all: "unset",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                borderTop: "1px solid #eef0f3",
                borderLeft: i % 7 === 0 ? "none" : "1px solid #eef0f3",
                background: isSelected ? "var(--hi-soft)" : "transparent",
                boxShadow: isSelected ? "inset 0 0 0 1.5px var(--ink)" : "none",
              }}
            >
              <span
                style={{
                  width: 20,
                  height: 20,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: "50%",
                  fontFamily: "var(--mono)",
                  fontSize: 10.5,
                  fontWeight: isToday ? 700 : 400,
                  background: isToday ? "var(--point)" : "transparent",
                  color: "var(--ink)",
                }}
              >
                {d}
              </span>
              <span style={{ display: "inline-flex", gap: 2, height: 4 }}>
                {hasEvent && (
                  <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#5b8fd6" }} />
                )}
                {hasCounsel && (
                  <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#e06a7a" }} />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const calNavBtn = {
  all: "unset",
  cursor: "pointer",
  width: 22,
  height: 20,
  borderRadius: 4,
  display: "grid",
  placeItems: "center",
  fontSize: 10,
  color: "var(--ink-2)",
  background: "rgba(255,255,255,0.6)",
  border: "1px solid var(--ink-soft)",
};

window.TeacherTodayView = TeacherTodayView;
