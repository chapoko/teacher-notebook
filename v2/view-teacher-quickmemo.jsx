/* global React, teacher */
const { useState, useEffect, useRef } = React;

function TeacherQuickMemoView() {
  useI18n();
  const { state, actions } = teacher.useTeacher();
  const [text, setText] = useState(state.quickMemo);
  const timer = useRef(null);

  useEffect(() => {
    setText(state.quickMemo);
  }, [state.quickMemo]);

  const onChange = (v) => {
    setText(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => actions.setQuickMemo(v), 400);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", padding: "12px 14px" }}>
      <ViewHeader ttl={L("t.quick.title")} sub={L("t.quick.sub")} />
      <div
        className="sk-box sk-dashed"
        style={{
          flex: 1,
          minHeight: 200,
          display: "flex",
          flexDirection: "column",
          padding: 12,
          background: "var(--cream-soft)",
        }}
      >
        <textarea
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder={L("t.quick.placeholder")}
          style={{
            flex: 1,
            width: "100%",
            border: 0,
            outline: "none",
            resize: "none",
            background: "transparent",
            fontFamily: "var(--hand)",
            fontSize: 16,
            lineHeight: 1.5,
            color: "var(--ink)",
          }}
        />
      </div>
      <div className="sk-cap" style={{ marginTop: 8, textAlign: "right" }}>
        {L("t.quick.saved", { n: text.length })}
      </div>
    </div>
  );
}

window.TeacherQuickMemoView = TeacherQuickMemoView;
