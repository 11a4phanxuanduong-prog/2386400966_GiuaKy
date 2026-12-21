import { useEffect, useState } from "react";
import { api, type Overview } from "./api";
import type { Page } from "./App";
import { MissedTable, errText } from "./ui";

export default function Dashboard({ go }: { go: (p: Page) => void }) {
  const [o, setO] = useState<Overview>();
  const [err, setErr] = useState("");
  useEffect(() => { api.overview().then(setO).catch((e) => setErr(errText(e))); }, []);
  if (err) return <p style={{ color: "var(--bad)" }}>{err}</p>;
  if (!o) return <p>Đang tải…</p>;
  const max = Math.max(1, ...o.per_exam.map((e) => e.attempts));
  return (
    <>
      <div className="kpis">
        <div className="card kpi"><small>Tổng số đề thi</small><b>{o.total_exams}</b></div>
        <div className="card kpi"><small>Đề đã xuất bản</small><b>{o.published_exams}</b></div>
        <div className="card kpi"><small>Tổng lượt thi</small><b>{o.total_attempts}</b></div>
        <div className="card kpi"><small>Điểm TB (Reading /495)</small><b>{o.avg_score}</b></div>
      </div>
      <div className="grid2">
        <div className="card">
          <h3>Lượt thi theo đề</h3><div className="sub">Số bài đã nộp của từng đề</div>
          {o.per_exam.length === 0 ? <p className="sub">Chưa có đề thi.</p> : (
            <div className="bars">
              {o.per_exam.slice(-8).map((e) => (
                <div key={e.id} title={e.title}><i style={{ height: `${(e.attempts / max) * 140 + 4}px` }} />{e.attempts}<br /><span className="mono">{e.code.slice(-4)}</span></div>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          <h3>Điểm trung bình theo đề</h3><div className="sub">Thang 495</div>
          <table><tbody>
            {o.per_exam.map((e) => (
              <tr key={e.id}><td>{e.title}</td><td className="mono">{e.attempts} lượt</td><td><b>{e.avg_score}</b></td></tr>
            ))}
          </tbody></table>
        </div>
      </div>
      <div className="card">
        <div className="row sp"><div><h3>Top 10 câu hỏi sai nhiều nhất</h3><div className="sub">Tỷ lệ trả lời sai cao nhất trên toàn hệ thống</div></div>
          <button className="btn sm" onClick={() => go({ name: "stats" })}>Xem thống kê</button></div>
        <MissedTable rows={o.top_missed} />
      </div>
    </>
  );
}
