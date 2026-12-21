import { useEffect, useState } from "react";
import { api, type ExamRow, type ExamStats } from "./api";
import { MissedTable, errText } from "./ui";

export default function Stats() {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [id, setId] = useState<number>();
  const [s, setS] = useState<ExamStats>();
  const [err, setErr] = useState("");

  useEffect(() => { api.exams().then((r) => { setExams(r); if (r[0]) setId(r[0].id); }).catch((e) => setErr(errText(e))); }, []);
  useEffect(() => { if (id) api.examStats(id).then(setS).catch((e) => setErr(errText(e))); }, [id]);

  return (
    <>
      <select value={id ?? ""} onChange={(e) => setId(Number(e.target.value))} style={{ width: 360, marginBottom: 14 }}>
        {exams.map((e) => <option key={e.id} value={e.id}>{e.title} ({e.code})</option>)}
      </select>
      {err && <p style={{ color: "var(--bad)" }}>{err}</p>}
      {s && (
        <>
          <div className="kpis">
            <div className="card kpi"><small>Tổng lượt thi</small><b>{s.attempts}</b></div>
            <div className="card kpi"><small>Điểm trung bình</small><b>{s.avg_score} <small>/ {s.max_possible}</small></b></div>
            <div className="card kpi"><small>Điểm cao nhất</small><b style={{ color: "var(--ok)" }}>{s.max_score}</b></div>
            <div className="card kpi"><small>Điểm thấp nhất</small><b style={{ color: "var(--bad)" }}>{s.min_score}</b></div>
          </div>
          <div className="card" style={{ marginBottom: 16 }}>
            <h3>Tỷ lệ chính xác theo từng Part</h3>
            {Object.entries(s.part_accuracy).map(([p, v]) => (
              <div key={p} style={{ margin: "10px 0" }}>
                <div className="row sp"><span>Part {p}</span><b>{v}% đúng</b></div>
                <div style={{ background: "#eef0f6", borderRadius: 6 }}><div style={{ width: `${v}%`, height: 8, background: "var(--pri)", borderRadius: 6 }} /></div>
              </div>
            ))}
            {s.attempts === 0 && <p className="sub">Chưa có lượt thi.</p>}
          </div>
          <div className="card"><h3>Top 10 câu hỏi có tỷ lệ trả lời sai cao nhất</h3><MissedTable rows={s.top_missed} /></div>
        </>
      )}
    </>
  );
}
