/* global React, teacher, InlineAdd, DelBtn */
const { useState } = React;

const MAX_PHOTO = 800 * 1024;

function TeacherStudentsView() {
  useI18n();
  const { state, actions } = teacher.useTeacher();
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);

  const list = state.students.filter((s) => {
    if (!q.trim()) return true;
    const needle = q.trim().toLowerCase();
    return (
      s.name.toLowerCase().includes(needle) ||
      String(s.number).includes(needle) ||
      (s.className || "").toLowerCase().includes(needle)
    );
  });

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "12px 14px" }}>
      <ViewHeader ttl={L("t.students.title")} sub={L("t.students.sub", { n: state.students.length })} />
      <div className="sk-box" style={{ padding: "6px 10px", marginBottom: 10, display: "flex", gap: 8 }}>
        <span style={{ fontSize: 14 }}>🔍</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={L("t.students.searchPh")}
          style={{
            flex: 1,
            border: 0,
            outline: "none",
            background: "transparent",
            fontFamily: "var(--hand)",
            fontSize: 15,
          }}
        />
      </div>
      <button
        onClick={() => setShowForm((v) => !v)}
        className="sk-box sk-dashed"
        style={{
          width: "100%",
          marginBottom: 12,
          padding: "8px",
          cursor: "pointer",
          textAlign: "center",
          fontFamily: "var(--hand)",
          fontSize: 14,
          background: "var(--mint-soft)",
        }}
      >
        {showForm ? L("t.students.closeForm") : L("t.students.add")}
      </button>
      {showForm && <StudentForm onSave={() => setShowForm(false)} />}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {list.map((s) => (
          <StudentCard key={s.id} student={s} actions={actions} />
        ))}
        {list.length === 0 && (
          <div className="sk-cap">{L("t.students.empty")}</div>
        )}
      </div>
    </div>
  );
}

function StudentForm({ onSave }) {
  useI18n();
  const { actions } = teacher.useTeacher();
  const [form, setForm] = useState({
    number: "",
    name: "",
    className: "",
    phone: "",
    notes: "",
    memo: "",
    photo: "",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_PHOTO) {
      window.dialog?.alert(L("t.students.photoLarge"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => set("photo", reader.result);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const submit = () => {
    if (!form.name.trim()) return;
    actions.addStudent(form);
    setForm({ number: "", name: "", className: "", phone: "", notes: "", memo: "", photo: "" });
    onSave?.();
  };

  return (
    <div className="sk-box" style={{ padding: 12, marginBottom: 12, background: "var(--paper-2)" }}>
      <FormRow label={L("t.students.number")} value={form.number} onChange={(v) => set("number", v)} />
      <FormRow label={L("common.name")} value={form.name} onChange={(v) => set("name", v)} required />
      <FormRow label={L("t.students.class")} value={form.className} onChange={(v) => set("className", v)} />
      <FormRow label={L("t.students.phone")} value={form.phone} onChange={(v) => set("phone", v)} />
      <FormRow label={L("t.students.notes")} value={form.notes} onChange={(v) => set("notes", v)} multiline />
      <FormRow label={L("tab.quick")} value={form.memo} onChange={(v) => set("memo", v)} multiline />
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
        <ProfileAvatar photo={form.photo} name={form.name} size={48} />
        <label style={{ cursor: "pointer", fontFamily: "var(--hand)", fontSize: 13 }}>
          {L("t.students.uploadPhoto")}
          <input type="file" accept="image/*" onChange={onPhoto} style={{ display: "none" }} />
        </label>
        {form.photo && (
          <button
            onClick={() => set("photo", "")}
            style={{ all: "unset", cursor: "pointer", fontSize: 12, color: "var(--ink-2)" }}
          >
            {L("t.students.removePhoto")}
          </button>
        )}
      </div>
      <button
        onClick={submit}
        style={{
          marginTop: 10,
          width: "100%",
          padding: "8px",
          borderRadius: 99,
          border: "1.1px solid var(--ink)",
          background: "var(--hi)",
          fontFamily: "var(--hand)",
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        {L("common.save")}
      </button>
    </div>
  );
}

function StudentCard({ student, actions }) {
  useI18n();
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState({ ...student });

  const onPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_PHOTO) {
      window.dialog?.alert(L("t.students.photoLarge"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      actions.updateStudent(student.id, { photo: reader.result });
      setEdit((x) => ({ ...x, photo: reader.result }));
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const save = () => actions.updateStudent(student.id, edit);

  return (
    <div className="sk-box" style={{ padding: 12, background: "var(--cream-soft)" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        <ProfileAvatar photo={student.photo} name={student.name} size={56} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            {student.number && <span className="sk-badge">{L("t.students.numberBadge", { n: student.number })}</span>}
            <span style={{ fontFamily: "var(--hand)", fontSize: 17, fontWeight: 700 }}>{student.name}</span>
            {student.className && <span className="sk-cap">{student.className}</span>}
          </div>
          {student.phone && <div className="sk-cap" style={{ marginTop: 2 }}>📞 {student.phone}</div>}
          {student.notes && (
            <div style={{ marginTop: 6, fontSize: 13, fontFamily: "var(--hand)" }}>{student.notes}</div>
          )}
          {student.memo && (
            <div className="sk-sticky" style={{ marginTop: 8, padding: "6px 10px", fontSize: 13 }}>
              {student.memo}
            </div>
          )}
        </div>
        <DelBtn onClick={() => actions.removeStudent(student.id)} />
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
        <label style={{ cursor: "pointer", fontFamily: "var(--hand)", fontSize: 12 }}>
          {student.photo ? L("t.students.changePhoto") : L("t.students.uploadPhoto")}
          <input type="file" accept="image/*" onChange={onPhoto} style={{ display: "none" }} />
        </label>
        {student.photo && (
          <button
            onClick={() => actions.updateStudent(student.id, { photo: "" })}
            style={{ all: "unset", cursor: "pointer", fontSize: 12, color: "var(--ink-2)" }}
          >
            {L("t.students.removePhoto")}
          </button>
        )}
        <button
          onClick={() => setOpen((o) => !o)}
          style={{ all: "unset", cursor: "pointer", fontFamily: "var(--hand)", fontSize: 12 }}
        >
          {open ? L("common.collapse") : `✎ ${L("common.edit")}`}
        </button>
      </div>
      {open && (
        <div style={{ marginTop: 10, borderTop: "1px dashed var(--ink-soft)", paddingTop: 10 }}>
          <FormRow label={L("t.students.number")} value={edit.number} onChange={(v) => setEdit((x) => ({ ...x, number: v }))} />
          <FormRow label={L("common.name")} value={edit.name} onChange={(v) => setEdit((x) => ({ ...x, name: v }))} />
          <FormRow label={L("t.students.class")} value={edit.className} onChange={(v) => setEdit((x) => ({ ...x, className: v }))} />
          <FormRow label={L("t.students.phone")} value={edit.phone} onChange={(v) => setEdit((x) => ({ ...x, phone: v }))} />
          <FormRow label={L("t.students.notes")} value={edit.notes} onChange={(v) => setEdit((x) => ({ ...x, notes: v }))} multiline />
          <FormRow label={L("tab.quick")} value={edit.memo} onChange={(v) => setEdit((x) => ({ ...x, memo: v }))} multiline />
          <button
            onClick={save}
            style={{
              marginTop: 8,
              padding: "6px 14px",
              borderRadius: 99,
              border: "1.1px solid var(--ink)",
              background: "var(--mint)",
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

function ProfileAvatar({ photo, name, size = 48 }) {
  useI18n();
  const emoji = "🧑‍🎓";
  if (photo) {
    return (
      <img
        src={photo}
        alt={name || L("t.students.alt")}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          objectFit: "cover",
          border: "1.1px solid var(--ink)",
          flexShrink: 0,
        }}
      />
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: "var(--blue-soft)",
        border: "1.1px solid var(--ink)",
        display: "grid",
        placeItems: "center",
        fontSize: size * 0.45,
        flexShrink: 0,
      }}
    >
      {emoji}
    </div>
  );
}

function FormRow({ label, value, onChange, multiline, required }) {
  const Tag = multiline ? "textarea" : "input";
  return (
    <div style={{ marginBottom: 6 }}>
      <div className="sk-cap" style={{ marginBottom: 2 }}>
        {label}
        {required ? " *" : ""}
      </div>
      <Tag
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={multiline ? 2 : undefined}
        style={{
          width: "100%",
          boxSizing: "border-box",
          border: "1px solid var(--ink-soft)",
          borderRadius: 6,
          padding: "4px 8px",
          fontFamily: "var(--hand)",
          fontSize: 14,
          resize: multiline ? "vertical" : undefined,
        }}
      />
    </div>
  );
}

window.TeacherStudentsView = TeacherStudentsView;
window.ProfileAvatar = ProfileAvatar;
