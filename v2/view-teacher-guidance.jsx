/* global React, teacher, DelBtn, ToggleBadge */
const { useState } = React;

function TeacherGuidanceView() {
  useI18n();
  const { state, actions } = teacher.useTeacher();
  const list = teacher.select.guidanceSorted(state);
  const [form, setForm] = useState({
    date: teacher.today(),
    studentName: "",
    situation: "",
    action: "",
    important: false,
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "12px 14px" }}>
      <ViewHeader ttl={L("t.guide.title")} sub={L("t.guide.sub")} />
      <div
        className="sk-sticky"
        style={{
          padding: 12,
          marginBottom: 14,
          background: "linear-gradient(135deg, #fff9c4 0%, #ffe8b8 100%)",
          transform: "rotate(-0.5deg)",
        }}
      >
        <GuidanceField label={L("common.date")} type="date" value={form.date} onChange={(v) => set("date", v)} />
        <GuidanceField label={L("t.guide.student")} value={form.studentName} onChange={(v) => set("studentName", v)} />
        <GuidanceField label={L("t.guide.situation")} value={form.situation} onChange={(v) => set("situation", v)} multiline />
        <GuidanceField label={L("t.guide.action")} value={form.action} onChange={(v) => set("action", v)} multiline />
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
          <ToggleBadge on={form.important} onClick={() => set("important", !form.important)} color="var(--pink)">
            {form.important ? L("common.importantStar") : L("t.guide.markImportant")}
          </ToggleBadge>
          <button
            onClick={() => {
              actions.addGuidance(form);
              setForm({ date: teacher.today(), studentName: "", situation: "", action: "", important: false });
            }}
            style={{
              marginLeft: "auto",
              padding: "6px 14px",
              borderRadius: 99,
              border: "1.1px solid var(--ink)",
              background: "var(--peach)",
              fontFamily: "var(--hand)",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {L("t.guide.pin")}
          </button>
        </div>
      </div>
      {list.map((g) => (
        <GuidanceCard key={g.id} g={g} actions={actions} />
      ))}
      {list.length === 0 && <div className="sk-cap">{L("t.guide.empty")}</div>}
    </div>
  );
}

function GuidanceCard({ g, actions }) {
  useI18n();
  const bg = g.important
    ? "linear-gradient(135deg, #ffc7d4 0%, #ffe1ec 100%)"
    : "linear-gradient(135deg, #fffbd1 0%, #fff4c0 100%)";
  return (
    <div
      className="sk-sticky"
      style={{
        padding: 12,
        marginBottom: 10,
        background: bg,
        transform: g.important ? "rotate(0.8deg)" : "rotate(-0.3deg)",
      }}
    >
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span className="sk-badge">{g.date}</span>
        <span style={{ fontFamily: "var(--hand)", fontWeight: 700 }}>{g.studentName}</span>
        {g.important && <span>⭐</span>}
        <div style={{ marginLeft: "auto" }}>
          <DelBtn onClick={() => actions.removeGuidance(g.id)} />
        </div>
      </div>
      <div style={{ marginTop: 8, fontFamily: "var(--hand)", fontSize: 14, whiteSpace: "pre-wrap" }}>{g.situation}</div>
      {g.action && (
        <div className="sk-cap" style={{ marginTop: 6, borderTop: "1px dashed var(--ink-soft)", paddingTop: 6 }}>
          {L("t.guide.actionLine", { text: g.action })}
        </div>
      )}
      <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
        <ToggleBadge on={g.important} onClick={() => actions.updateGuidance(g.id, { important: !g.important })} color="var(--pink)">
          {L("common.important")}
        </ToggleBadge>
      </div>
    </div>
  );
}

function GuidanceField({ label, value, onChange, multiline, type }) {
  const Tag = multiline ? "textarea" : "input";
  return (
    <div style={{ marginBottom: 6 }}>
      <div className="sk-cap">{label}</div>
      <Tag
        type={type || "text"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={multiline ? 2 : undefined}
        style={{
          width: "100%",
          border: "none",
          borderBottom: "1px dashed var(--ink-soft)",
          background: "transparent",
          fontFamily: "var(--hand)",
          fontSize: 14,
          outline: "none",
          resize: multiline ? "vertical" : undefined,
        }}
      />
    </div>
  );
}

window.TeacherGuidanceView = TeacherGuidanceView;
