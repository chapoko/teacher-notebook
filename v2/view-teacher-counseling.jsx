/* global React, teacher, DelBtn, ToggleBadge, ProfileAvatar */
const { useState } = React;

function TeacherCounselingView() {
  useI18n();
  const { state, actions } = teacher.useTeacher();
  const students = teacher.select.studentsSorted(state);
  const [selectedId, setSelectedId] = useState(null);

  const selected = selectedId ? teacher.getStudent(state, selectedId) : null;
  const list = selected ? teacher.select.counselingForStudent(state, selectedId) : [];

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div style={{ flexShrink: 0, padding: "12px 14px 8px" }}>
        <ViewHeader ttl={L("t.counsel.title")} sub={L("t.counsel.sub")} />
      </div>

      <div
        style={{
          flexShrink: 0,
          maxHeight: "38%",
          minHeight: 72,
          overflowY: "auto",
          padding: "0 14px 8px",
          borderBottom: "1.6px solid var(--ink)",
        }}
      >
        {students.length === 0 ? (
          <div className="sk-cap">{L("t.counsel.needStudents")}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {students.map((st) => (
              <CounselStudentRow
                key={st.id}
                student={st}
                selected={selectedId === st.id}
                count={teacher.select.counselingCountForStudent(state, st.id)}
                openCount={teacher.select.counselingOpenForStudent(state, st.id)}
                onSelect={() => setSelectedId(st.id)}
              />
            ))}
          </div>
        )}
      </div>

      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "10px 14px 14px" }}>
        {!selected ? (
          <div className="sk-cap" style={{ paddingTop: 8 }}>
            {students.length > 0 ? L("t.counsel.pickStudent") : ""}
          </div>
        ) : (
          <CounselStudentDetail student={selected} list={list} actions={actions} />
        )}
      </div>
    </div>
  );
}

function CounselStudentRow({ student, selected, count, openCount, onSelect }) {
  useI18n();
  return (
    <button
      type="button"
      onClick={onSelect}
      style={{
        all: "unset",
        cursor: "pointer",
        boxSizing: "border-box",
        width: "100%",
        padding: "6px 10px",
        borderRadius: 10,
        border: selected ? "1.4px solid var(--ink)" : "1.1px solid var(--ink-soft)",
        background: selected ? "var(--hi)" : "var(--paper)",
        boxShadow: selected ? "1.5px 1.5px 0 var(--paper-3)" : "none",
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}
    >
      <ProfileAvatar photo={student.photo} name={student.name} size={40} />
      <div style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
        <div style={{ fontFamily: "var(--hand)", fontWeight: 700, fontSize: 15, color: "var(--ink)" }}>
          {student.name}
        </div>
        <div className="sk-cap" style={{ fontSize: 11 }}>
          {[student.number && `No.${student.number}`, student.className].filter(Boolean).join(" · ") || "—"}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2, flexShrink: 0 }}>
        <span className="sk-badge" style={{ fontSize: 10, background: "var(--lavender-soft)" }}>
          {L("common.countRecords", { n: count })}
        </span>
        {openCount > 0 && (
          <span className="sk-cap" style={{ fontSize: 10, color: "var(--ink)", fontWeight: 700 }}>
            {L("common.openCount", { n: openCount })}
          </span>
        )}
      </div>
    </button>
  );
}

function CounselStudentDetail({ student, list, actions }) {
  useI18n();
  const [form, setForm] = useState({
    date: teacher.today(),
    content: "",
    followUp: "",
    checked: false,
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    actions.addCounseling({
      studentId: student.id,
      date: form.date,
      content: form.content,
      followUp: form.followUp,
      checked: form.checked,
    });
    setForm({ date: teacher.today(), content: "", followUp: "", checked: false });
  };

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <ProfileAvatar photo={student.photo} name={student.name} size={48} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "var(--hand)", fontWeight: 700, fontSize: 17 }}>{student.name}</div>
          <div className="sk-cap" style={{ fontSize: 12 }}>
            {L("t.counsel.records", { n: list.length })}
            {student.phone ? ` · ${student.phone}` : ""}
          </div>
        </div>
      </div>

      <div className="sk-box" style={{ padding: 12, marginBottom: 12, background: "var(--lavender-soft)" }}>
        <Field label={L("common.date")} type="date" value={form.date} onChange={(v) => set("date", v)} />
        <Field label={L("t.counsel.content")} value={form.content} onChange={(v) => set("content", v)} multiline />
        <Field label={L("t.counsel.followUp")} value={form.followUp} onChange={(v) => set("followUp", v)} multiline />
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
          <ToggleBadge on={form.checked} onClick={() => set("checked", !form.checked)}>
            {form.checked ? L("t.counsel.doneCheck") : L("t.counsel.incomplete")}
          </ToggleBadge>
          <button
            type="button"
            onClick={submit}
            disabled={!form.content.trim()}
            style={{
              marginLeft: "auto",
              padding: "6px 16px",
              borderRadius: 99,
              border: "1.1px solid var(--ink)",
              background: form.content.trim() ? "var(--hi)" : "var(--paper-3)",
              fontFamily: "var(--hand)",
              fontWeight: 700,
              cursor: form.content.trim() ? "pointer" : "not-allowed",
              opacity: form.content.trim() ? 1 : 0.6,
            }}
          >
            {L("common.add")}
          </button>
        </div>
      </div>

      {list.map((c) => (
        <CounselCard key={c.id} c={c} actions={actions} />
      ))}
      {list.length === 0 && (
        <div className="sk-cap">{L("t.counsel.empty")}</div>
      )}
    </>
  );
}

function CounselCard({ c, actions }) {
  useI18n();
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState({ ...c });

  return (
    <div className="sk-box" style={{ padding: 12, marginBottom: 10, background: c.checked ? "var(--mint-soft)" : "var(--paper)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span className="sk-badge">{c.date}</span>
        <ToggleBadge on={c.checked} onClick={() => actions.updateCounseling(c.id, { checked: !c.checked })} color="var(--mint)">
          {c.checked ? "✓" : "○"}
        </ToggleBadge>
        <div style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
          <button type="button" onClick={() => setOpen((o) => !o)} style={{ all: "unset", cursor: "pointer", fontSize: 12 }}>
            ✎
          </button>
          <DelBtn onClick={() => actions.removeCounseling(c.id)} />
        </div>
      </div>
      {!open ? (
        <>
          <div style={{ marginTop: 8, fontFamily: "var(--hand)", fontSize: 14, whiteSpace: "pre-wrap" }}>{c.content}</div>
          {c.followUp && (
            <div className="sk-cap" style={{ marginTop: 6 }}>
              {L("t.counsel.followUpLine", { text: c.followUp })}
            </div>
          )}
        </>
      ) : (
        <div style={{ marginTop: 10 }}>
          <Field label={L("common.date")} type="date" value={edit.date} onChange={(v) => setEdit((x) => ({ ...x, date: v }))} />
          <Field label={L("common.content")} value={edit.content} onChange={(v) => setEdit((x) => ({ ...x, content: v }))} multiline />
          <Field label={L("common.followUp")} value={edit.followUp} onChange={(v) => setEdit((x) => ({ ...x, followUp: v }))} multiline />
          <button
            type="button"
            onClick={() => {
              actions.updateCounseling(c.id, {
                date: edit.date,
                content: edit.content,
                followUp: edit.followUp,
                checked: edit.checked,
              });
              setOpen(false);
            }}
            style={{
              marginTop: 8,
              padding: "4px 12px",
              borderRadius: 99,
              border: "1.1px solid var(--ink)",
              background: "var(--hi)",
              fontFamily: "var(--hand)",
              cursor: "pointer",
            }}
          >
            {L("common.save")}
          </button>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, multiline, type }) {
  const Tag = multiline ? "textarea" : "input";
  return (
    <div style={{ marginBottom: 8 }}>
      <div className="sk-cap" style={{ marginBottom: 2 }}>
        {label}
      </div>
      <Tag
        type={type || "text"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={multiline ? 3 : undefined}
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

window.TeacherCounselingView = TeacherCounselingView;
