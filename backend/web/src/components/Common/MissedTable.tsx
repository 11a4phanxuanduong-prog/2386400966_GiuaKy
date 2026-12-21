import type { Missed } from "@/lib/exams"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

/** Bảng Top 10 câu hỏi sai nhiều nhất (dùng ở Tổng quan và Thống kê) */
export function MissedTable({ rows }: { rows: Missed[] }) {
  if (!rows.length)
    return <p className="text-muted-foreground text-sm">Chưa có lượt thi nào.</p>
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Câu</TableHead>
          <TableHead>Phần</TableHead>
          <TableHead>Nội dung</TableHead>
          <TableHead>Đáp án đúng</TableHead>
          <TableHead>Phương án sai phổ biến</TableHead>
          <TableHead className="text-right">Tỷ lệ sai</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((m) => (
          <TableRow key={m.question_id}>
            <TableCell className="font-mono font-semibold">Câu {m.number}</TableCell>
            <TableCell>Part {m.part}</TableCell>
            <TableCell className="max-w-md truncate">
              {(m.content ?? "(điền khuyết đoạn văn)").slice(0, 80)}
            </TableCell>
            <TableCell className="font-bold">{m.correct_label}</TableCell>
            <TableCell className="font-mono text-xs">
              {m.common_wrong ? `${m.common_wrong.label} (${m.common_wrong.percent}%)` : "—"}
            </TableCell>
            <TableCell className="text-right font-bold text-destructive">{m.wrong_rate}%</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
