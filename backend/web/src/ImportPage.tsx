import { useRef, useState } from "react";
import { ApiError, api, type Check, type ImportError } from "./api";
import type { Page } from "./App";
import { errText } from "./ui";

type Fail = { errors: ImportError[]; checks: Check[] };

export default function ImportPage({ go }: { go: (p: Page) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [fail, setFail] = useState<Fail>();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const pick = (f?: File) => { setFile(f); setFail(undefined); setMsg(""); };
  const submit = async () => {
    if (!file) return;
    setBusy(true); setFail(undefined); setMsg("");
    try {
      const r = await api.importDocx(file);
      go({ name: "preview", id: r.id });
    } catch (e) {
      if (e instanceof ApiError && typeof e.detail === "object" && e.detail) setFail(e.detail as Fail);
      else setMsg(errText(e));
    } finally { setBusy(false); }
  };

  return (
    <>
      <div className="grid2">
        <div className="card">
          <h3>Tải lên tệp đề thi (.docx)</h3>
          <div className="sub">Hỗ trợ Part 5, Part 6, Part 7 theo bộ thẻ [2386400966_…]. Tối đa 15 MB.</div>
          <div className="drop" onDragOver={(e) => e.preventDefault()}
               onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
            <p><b>Kéo và thả tệp .docx vào đây</b></p>
            <button className="btn pri" onClick={() => input.current?.click()}>Chọn tệp .docx</button>
            <input ref={input} type="file" accept=".docx" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </div>
        </div>
        <div className="card">
          <h3>Thông tin tệp đã tải lên</h3>
          {file ? <p><b>{file.name}</b><br /><span className="sub">{(file.size / 1048576).toFixed(2)} MB</span></p> : <p className="sub">Chưa chọn tệp.</p>}
          <button className="btn pri" style={{ width: "100%" }} disabled={!file || busy} onClick={submit}>
            {busy ? "Đang kiểm tra…" : "Kiểm tra & import đề thi"}
          </button>
          {msg && <p style={{ color: "var(--bad)" }}>{msg}</p>}
        </div>
      </div>

      {fail && (
        <div className="err">
          <div className="row sp">
            <div><h3>Kiểm tra thất bại — Toàn bộ quá trình import đã bị từ chối</h3>
              <div className="sub">Phát hiện {fail.errors.length} lỗi trong tệp Word. Không có dữ liệu đề thi nào được lưu vào hệ thống.</div></div>
            <button className="btn red" onClick={() => pick(undefined)}>Tải lại tệp khác</button>
          </div>
          <div className="grid2" style={{ marginTop: 12, marginBottom: 0 }}>
            <div>
              <b>Kết quả kiểm tra tiêu chuẩn</b>
              <div style={{ marginTop: 8 }}>
                {fail.checks.map((c) => (
                  <div key={c.id} className={`chk ${c.errors ? "bad" : ""}`}>
                    <span>{c.label}</span>
                    {c.errors ? <span className="no">✗ {c.errors} lỗi</span> : <span className="ok">✓ Đạt</span>}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <b>Chi tiết lỗi</b>
              <div className="card" style={{ padding: 0, marginTop: 8, background: "#fff" }}>
                <table>
                  <thead><tr><th>Câu</th><th>Phần</th><th>Dòng</th><th>Mô tả</th></tr></thead>
                  <tbody>
                    {fail.errors.map((e, i) => (
                      <tr key={i}>
                        <td>{e.question ? <b className="mono" style={{ color: "var(--bad)" }}>Câu {e.question}</b> : "—"}</td>
                        <td>{e.part ? `Part ${e.part}` : "—"}</td><td className="mono">{e.line ?? "—"}</td><td>{e.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
