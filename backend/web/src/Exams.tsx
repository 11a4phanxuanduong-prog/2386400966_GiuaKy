import { useCallback, useEffect, useState } from "react";
import { api, type ExamRow } from "./api";
import type { Page } from "./App";
import { Badge, errText } from "./ui";

export default function Exams({ go }: { go: (p: Page) => void }) {
  const [rows, setRows] = useState<ExamRow[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(() => { api.exams(q, status).then(setRows).catch((e) => setMsg(errText(e))); }, [q, status]);
  useEffect(load, [load]);

  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); setMsg(ok); load(); } catch (e) { setMsg(errText(e)); }
  };
  return (
    <>
      <div className="row sp" style={{ marginBottom: 14 }}>
        <div className="row" style={{ width: 520 }}>
          <input type="text" placeholder="Tìm tên đề thi…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 190 }}>
            <option value="">Tất cả trạng thái</option><option value="0">Bản nháp</option>
            <option value="1">Đã xuất bản</option><option value="2">Đã kết thúc</option>
          </select>
        </div>
        <button className="btn pri" onClick={() => go({ name: "import" })}>Import từ Word</button>
      </div>
      {msg && <p className="sub">{msg}</p>}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table>
          <thead><tr><th>Tên đề thi</th><th>Mã đề</th><th>Số câu</th><th>Thời gian</th><th>Trạng thái</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td><b>{e.title}</b></td><td className="mono">{e.code}</td><td>{e.total_questions} câu</td>
                <td>{e.duration_minutes} phút</td><td><Badge status={e.status} /></td>
                <td>{new Date(e.created_at).toLocaleDateString("vi-VN")}</td>
                <td className="row">
                  <button className="btn sm" onClick={() => go({ name: "preview", id: e.id })}>Xem / sửa</button>
                  {e.status === 0 && <button className="btn sm pri" onClick={() => act(() => api.publish(e.id), "Đã xuất bản đề thi.")}>Xuất bản</button>}
                  {e.status === 1 && <button className="btn sm" onClick={() => act(() => api.close(e.id), "Đã kết thúc đề thi.")}>Kết thúc</button>}
                  <button className="btn sm" onClick={() => confirm(`Xóa "${e.title}"?`) && act(() => api.remove(e.id), "Đã xóa đề thi.")}>Xóa</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="sub">Chưa có đề thi. Hãy import file Word.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
