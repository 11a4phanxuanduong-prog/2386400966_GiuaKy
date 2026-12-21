import { useEffect, useState } from "react";
import { api, type ExamDetail, type Question } from "./api";
import type { Page } from "./App";
import { Badge, errText } from "./ui";

export default function Preview({ id, go }: { id: number; go: (p: Page) => void }) {
  const [exam, setExam] = useState<ExamDetail>();
  const [part, setPart] = useState(5);
  const [cur, setCur] = useState<number>();
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState<Question>();
  const [msg, setMsg] = useState("");
  const [draftPassage, setDraftPassage] = useState<string>();

  const load = () => api.exam(id).then((d) => { setExam(d); setCur((c) => c ?? d.questions[0]?.id); }).catch((e) => setMsg(errText(e)));
  useEffect(() => { load(); }, [id]);
  if (!exam) return <p>{msg || "Đang tải…"}</p>;

  const list = exam.questions.filter((q) => q.part === part);
  const q = exam.questions.find((x) => x.id === cur);
  const passage = q?.passage_id ? exam.passages.find((p) => p.id === q.passage_id) : undefined;
  const shown = edit && draft ? draft : q;

  const save = async () => {
    if (!draft) return;
    try {
      await api.editQuestion(draft.id, {
        content: draft.content ?? "", hint: draft.hint ?? "", correct_label: draft.correct_label,
        options: draft.options, allow_shuffle_question: draft.allow_shuffle_question,
        allow_shuffle_options: draft.allow_shuffle_options,
      } as never);
      if (passage && draftPassage !== undefined) await api.editPassage(passage.id, draftPassage);
      setEdit(false); setMsg("Đã lưu thay đổi."); await load();
    } catch (e) { setMsg(errText(e)); }
  };

  return (
    <>
      <div className="card row sp" style={{ marginBottom: 14 }}>
        <div className="row">
          <button className="btn sm" onClick={() => go({ name: "exams" })}>←</button>
          <div><b style={{ fontSize: 16 }}>{exam.title}</b> <span className="mono">{exam.code}</span> <Badge status={exam.status} />
            <div className="sub" style={{ margin: 0 }}>{exam.total_questions} câu • {exam.duration_minutes} phút</div></div>
        </div>
        <div className="row">
          {msg && <span className="sub">{msg}</span>}
          {exam.status === 0 && <button className="btn pri" onClick={async () => { await api.publish(id); setMsg("Đã xuất bản."); load(); }}>Xuất bản đề thi</button>}
        </div>
      </div>
      <div className="pv">
        <div className="card">
          <b>Điều hướng câu hỏi</b>
          <div className="row" style={{ margin: "10px 0" }}>
            {[5, 6, 7].map((p) => <button key={p} className={`btn sm ${part === p ? "pri" : ""}`} onClick={() => setPart(p)}>Part {p}</button>)}
          </div>
          <div className="nums">
            {list.map((x) => <button key={x.id} className={x.id === cur ? "on" : ""} onClick={() => { setCur(x.id); setEdit(false); }}>{x.number}</button>)}
          </div>
          {list.length === 0 && <p className="sub">Đề không có câu Part {part}.</p>}
        </div>
        {shown && q && (
          <div className="card">
            <div className="row sp" style={{ marginBottom: 10 }}>
              <span><span className="pill" style={{ background: "#eee9ff", color: "var(--pri-d)" }}>Câu {q.number}</span> Part {q.part}</span>
              {!edit
                ? <button className="btn sm" onClick={() => { setDraft(structuredClone(q)); setDraftPassage(passage?.content ?? undefined); setEdit(true); }}>Chỉnh sửa câu hỏi</button>
                : <span className="row"><button className="btn sm" onClick={() => setEdit(false)}>Hủy</button><button className="btn sm pri" onClick={save}>Lưu thay đổi</button></span>}
            </div>
            {passage && (edit && draftPassage !== undefined
              ? <textarea rows={6} value={draftPassage} onChange={(e) => setDraftPassage(e.target.value)} style={{ marginBottom: 12 }} />
              : <div className="passage">{passage.content}</div>)}
            {edit && draft
              ? <textarea rows={2} value={draft.content ?? ""} onChange={(e) => setDraft({ ...draft, content: e.target.value })} />
              : <p style={{ fontSize: 16 }}>{q.content ?? "(Câu điền khuyết trong đoạn văn)"}</p>}
            <div style={{ marginTop: 12 }}>
              {shown.options.map((o, i) => (
                <div key={o.label} className={`opt ${shown.correct_label === o.label ? "right" : ""}`}>
                  {edit && draft
                    ? <><input type="radio" checked={draft.correct_label === o.label} onChange={() => setDraft({ ...draft, correct_label: o.label })} title="Đáp án đúng" />
                        <b>{o.label}</b>
                        <input type="text" value={o.content} onChange={(e) => { const opts = draft.options.map((x, j) => j === i ? { ...x, content: e.target.value } : x); setDraft({ ...draft, options: opts }); }} /></>
                    : <><b>{o.label}</b> {o.content} {shown.correct_label === o.label && <span style={{ marginLeft: "auto", color: "var(--ok)" }}>✓</span>}</>}
                </div>
              ))}
            </div>
            <div className="hint"><b>Giải thích / Gợi ý đáp án</b><br />
              {edit && draft
                ? <input type="text" value={draft.hint ?? ""} onChange={(e) => setDraft({ ...draft, hint: e.target.value })} />
                : (q.hint || <span className="sub">Chưa có gợi ý.</span>)}
            </div>
            <p className="sub" style={{ marginTop: 10 }}>Xáo câu: {q.allow_shuffle_question ? "có" : "không"} • Xáo đáp án: {q.allow_shuffle_options ? "có" : "không"}</p>
          </div>
        )}
      </div>
    </>
  );
}
