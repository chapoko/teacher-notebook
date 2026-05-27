/* global React, teacher, DelBtn, ToggleBadge */
const { useState } = React;

function TeacherClassScheduleView() {
  useI18n();
  const { state, actions } = teacher.useTeacher();
  const [tab, setTab] = useState("events");
  const events = teacher.select.eventsSorted(state);

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div style={{ padding: "12px 14px 8px", flexShrink: 0 }}>
        <SegTabs
          value={tab}
          onChange={setTab}
          options={[
            ["events", L("t.sched.tabEvents")],
            ["timetable", L("t.sched.tabTimetable")],
            ["times", L("t.sched.tabTimes")],
          ]}
        />
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 14px 16px" }}>
        {tab === "events" ? (
          <ClassEventsPanel events={events} actions={actions} />
        ) : tab === "times" ? (
          <BellSchedulePanel state={state} actions={actions} />
        ) : (
          <BaseTimetablePanel state={state} actions={actions} />
        )}
      </div>
    </div>
  );
}

function ClassEventsPanel({ events, actions }) {
  useI18n();
  const [form, setForm] = useState({
    date: teacher.today(),
    title: "",
    content: "",
    important: false,
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <>
      <ViewHeader ttl={L("t.sched.eventsTitle")} sub={L("t.sched.eventsSub")} />
      <div className="sk-box" style={{ padding: 12, marginBottom: 12, background: "var(--blue-soft)" }}>
        <EvField label={L("common.date")} type="date" value={form.date} onChange={(v) => set("date", v)} />
        <EvField label={L("common.title")} value={form.title} onChange={(v) => set("title", v)} />
        <EvField label={L("common.content")} value={form.content} onChange={(v) => set("content", v)} multiline />
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <ToggleBadge on={form.important} onClick={() => set("important", !form.important)} color="var(--pink)">
            {form.important ? L("common.importantStar") : L("common.important")}
          </ToggleBadge>
          <button
            onClick={() => {
              actions.addClassEvent(form);
              setForm({ date: teacher.today(), title: "", content: "", important: false });
            }}
            style={{
              marginLeft: "auto",
              padding: "6px 14px",
              borderRadius: 99,
              border: "1.1px solid var(--ink)",
              background: "var(--hi)",
              fontFamily: "var(--hand)",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {L("common.register")}
          </button>
        </div>
      </div>
      {events.map((e) => (
        <div
          key={e.id}
          className="sk-box"
          style={{
            padding: 12,
            marginBottom: 10,
            background: e.important ? "var(--pink-soft)" : "var(--paper)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="sk-badge" style={{ background: e.important ? "var(--pink)" : "var(--blue-soft)" }}>
              {e.date}
            </span>
            <span style={{ fontFamily: "var(--hand)", fontWeight: 700, fontSize: 16, flex: 1 }}>{e.title}</span>
            {e.important && <span>★</span>}
            <DelBtn onClick={() => actions.removeClassEvent(e.id)} />
          </div>
          {e.content && (
            <div style={{ marginTop: 8, fontFamily: "var(--hand)", fontSize: 14, whiteSpace: "pre-wrap" }}>{e.content}</div>
          )}
        </div>
      ))}
      {events.length === 0 && <div className="sk-cap">{L("t.sched.eventsEmpty")}</div>}
    </>
  );
}

function BaseTimetablePanel({ state, actions }) {
  useI18n();
  const [day, setDay] = useState(teacher.weekdayKeyForDate() || "mon");
  const dowLabels = window.i18n.weekdays();

  return (
    <>
      <ViewHeader ttl={L("t.sched.timetableTitle")} sub={L("t.sched.timetableSub")} />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {teacher.WEEKDAYS.map((w) => (
          <button
            key={w.key}
            onClick={() => setDay(w.key)}
            style={{
              all: "unset",
              cursor: "pointer",
              padding: "4px 12px",
              borderRadius: 99,
              border: "1.1px solid var(--ink)",
              background: day === w.key ? "var(--hi)" : "var(--paper)",
              fontFamily: "var(--hand)",
              fontSize: 13,
            }}
          >
            {dowLabels[w.dow] || w.label}
          </button>
        ))}
      </div>
      {(state.baseSchedule[day] ?? []).map((sub, i) => (
        <div key={i} className="sk-box" style={{ padding: "8px 10px", marginBottom: 6, background: "var(--paper-2)" }}>
          <span className="sk-badge" style={{ marginRight: 8 }}>
            {L("t.period", { n: i + 1 })}
          </span>
          <input
            value={sub}
            onChange={(e) => actions.setBasePeriod(day, i, e.target.value)}
            placeholder={L("t.subjectPh")}
            style={{
              border: "1px dashed var(--ink-soft)",
              borderRadius: 6,
              padding: "4px 8px",
              fontFamily: "var(--hand)",
              fontSize: 14,
              width: "calc(100% - 70px)",
              outline: "none",
            }}
          />
        </div>
      ))}
    </>
  );
}

function EvField({ label, value, onChange, multiline, type }) {
  const Tag = multiline ? "textarea" : "input";
  return (
    <div style={{ marginBottom: 8 }}>
      <div className="sk-cap">{label}</div>
      <Tag
        type={type || "text"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={multiline ? 2 : undefined}
        style={{
          width: "100%",
          boxSizing: "border-box",
          border: "1px solid var(--ink-soft)",
          borderRadius: 6,
          padding: "6px 8px",
          fontFamily: "var(--hand)",
          fontSize: 14,
        }}
      />
    </div>
  );
}

function BellSchedulePanel({ state, actions }) {
  useI18n();
  const schedule = teacher.getBellSchedule(state);
  const periodCount = schedule.filter((b) => b.type === "period").length;

  return (
    <>
      <ViewHeader
        ttl={L("t.sched.bellTitle")}
        sub={L("t.sched.bellSub")}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
        {schedule.map((block, i) => (
          <BellBlockRow
            key={block.id}
            block={block}
            isFirst={i === 0}
            isLast={i === schedule.length - 1}
            actions={actions}
          />
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
        <BellAddBtn label={L("t.sched.addPeriod")} onClick={() => actions.addBellBlock("period")} disabled={periodCount >= teacher.PERIODS} />
        <BellAddBtn label={L("t.sched.addBreak")} onClick={() => actions.addBellBlock("break")} />
        <BellAddBtn label={L("t.sched.addLunch")} onClick={() => actions.addBellBlock("lunch")} />
      </div>
      <button
        type="button"
        onClick={async () => {
          const msg = L("t.sched.resetBellConfirm");
          const ok = await (window.dialog ? window.dialog.confirm(msg) : Promise.resolve(confirm(msg)));
          if (ok) actions.resetBellSchedule();
        }}
        style={{
          all: "unset",
          cursor: "pointer",
          display: "block",
          width: "100%",
          boxSizing: "border-box",
          textAlign: "center",
          padding: "7px 12px",
          borderRadius: 10,
          border: "1.1px dashed var(--ink-soft)",
          fontFamily: "var(--hand)",
          fontSize: 12,
          color: "var(--ink-2)",
        }}
      >
        {L("t.sched.resetBell")}
      </button>
      <div className="sk-cap" style={{ marginTop: 8, fontSize: 11 }}>
        {L("t.sched.bellHint")}
      </div>
    </>
  );
}

function BellBlockRow({ block, isFirst, isLast, actions }) {
  useI18n();
  const isPeriod = block.type === "period";
  const badgeBg =
    block.type === "lunch" ? "var(--cream-soft)" : block.type === "break" ? "var(--paper-3)" : "var(--blue-soft)";
  const badgeLabel = isPeriod
    ? L("t.period", { n: block.periodIndex + 1 })
    : block.type === "lunch"
      ? L("t.sched.lunchShort")
      : L("t.sched.breakShort");

  return (
    <div className="sk-box" style={{ padding: "10px 12px", background: "var(--paper-2)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
        <span className="sk-badge" style={{ background: badgeBg }}>{badgeLabel}</span>
        {!isPeriod && (
          <input
            value={block.label || ""}
            onChange={(e) => actions.updateBellBlock(block.id, { label: e.target.value })}
            placeholder={L("common.name")}
            style={bellInlineInput}
          />
        )}
        <div style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
          <BellIconBtn title={L("t.sched.moveUp")} disabled={isFirst} onClick={() => actions.moveBellBlock(block.id, "up")}>↑</BellIconBtn>
          <BellIconBtn title={L("t.sched.moveDown")} disabled={isLast} onClick={() => actions.moveBellBlock(block.id, "down")}>↓</BellIconBtn>
          <BellIconBtn title={L("t.sched.remove")} onClick={() => actions.removeBellBlock(block.id)}>×</BellIconBtn>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <BellTimeInput
          label={L("t.sched.start")}
          value={block.start}
          onChange={(v) => actions.updateBellBlock(block.id, { start: v })}
        />
        <span style={{ fontFamily: "var(--hand)", color: "var(--ink-3)" }}>~</span>
        <BellTimeInput
          label={L("t.sched.end")}
          value={block.end}
          onChange={(v) => actions.updateBellBlock(block.id, { end: v })}
        />
        {isPeriod && (
          <select
            value={block.periodIndex}
            onChange={(e) => actions.updateBellBlock(block.id, { periodIndex: Number(e.target.value) })}
            style={{ ...bellInlineInput, width: "auto", flex: "0 0 auto" }}
          >
            {Array.from({ length: teacher.PERIODS }, (_, i) => (
              <option key={i} value={i}>{L("t.period", { n: i + 1 })}</option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}

function BellTimeInput({ label, value, onChange }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: "var(--hand)", fontSize: 12 }}>
      <span className="sk-cap" style={{ fontSize: 11 }}>{label}</span>
      <input
        type="time"
        value={value || "09:00"}
        onChange={(e) => onChange(e.target.value)}
        style={{ ...bellInlineInput, width: 108 }}
      />
    </label>
  );
}

function BellAddBtn({ label, onClick, disabled }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        all: "unset",
        cursor: disabled ? "not-allowed" : "pointer",
        padding: "5px 12px",
        borderRadius: 99,
        border: "1.1px solid var(--ink)",
        background: disabled ? "var(--paper-3)" : "var(--hi)",
        fontFamily: "var(--hand)",
        fontSize: 12,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {label}
    </button>
  );
}

function BellIconBtn({ children, onClick, disabled, title }) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      style={{
        all: "unset",
        cursor: disabled ? "default" : "pointer",
        width: 26,
        height: 26,
        borderRadius: 6,
        border: "1px solid var(--ink-soft)",
        background: "var(--paper)",
        fontFamily: "var(--hand)",
        fontSize: 14,
        textAlign: "center",
        opacity: disabled ? 0.35 : 1,
      }}
    >
      {children}
    </button>
  );
}

const bellInlineInput = {
  border: "1px dashed var(--ink-soft)",
  borderRadius: 6,
  padding: "4px 8px",
  fontFamily: "var(--hand)",
  fontSize: 13,
  outline: "none",
  flex: 1,
  minWidth: 72,
  boxSizing: "border-box",
};

function SegTabs({ value, onChange, options }) {
  return (
    <div
      style={{
        display: "flex",
        gap: 4,
        background: "var(--paper-2)",
        borderRadius: 99,
        padding: 3,
        border: "1.1px solid var(--ink)",
      }}
    >
      {options.map(([v, lbl]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          style={{
            all: "unset",
            cursor: "pointer",
            flex: 1,
            textAlign: "center",
            padding: "5px 0",
            borderRadius: 99,
            background: value === v ? "var(--hi)" : "transparent",
            fontFamily: "var(--hand)",
            fontSize: 13,
            fontWeight: value === v ? 700 : 400,
          }}
        >
          {lbl}
        </button>
      ))}
    </div>
  );
}

window.TeacherClassScheduleView = TeacherClassScheduleView;
