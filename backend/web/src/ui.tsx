import type { Missed } from "./api";

export const STATUS = ["Bản nháp", "Đã xuất bản", "Đã kết thúc"];

export const Badge = ({ status }: { status: number }) => <span className={`badge b${status}`}>{STATUS[status]}</span>;

export const errText = (e: unknown) => (e instanceof Error ? e.message : "Lỗi không xác định");

/** Bang Top 10 cau sai nhieu nhat (dung o Tong quan va Thong ke) */
export function MissedTable({ rows }: { rows: Missed[] }) {
  if (!rows.length) return <p className="sub">Chưa có lượt thi nào.</p>;
  return (
    <table>
      <thead><tr><th>Câu</th><th>Phần</th><th>Nội dung</th><th>Đáp án đúng</th><th>Phương án sai phổ biến</th><th>Tỷ lệ sai</th></tr></thead>
      <tbody>
        {rows.map((m) => (
          <tr key={m.question_id}>
            <td><b className="mono">Câu {m.number}</b></td>
            <td>Part {m.part}</td>
            <td>{(m.content ?? "(điền khuyết đoạn văn)").slice(0, 70)}</td>
            <td><b>{m.correct_label}</b></td>
            <td className="mono">{m.common_wrong ? `${m.common_wrong.label} (${m.common_wrong.percent}%)` : "—"}</td>
            <td style={{ color: "var(--bad)", textAlign: "right" }}><b>{m.wrong_rate}%</b></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
