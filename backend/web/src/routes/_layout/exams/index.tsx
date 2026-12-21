import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import useCustomToast from "@/hooks/useCustomToast"
import { examApi, STATUS } from "@/lib/exams"

export const Route = createFileRoute("/_layout/exams/")({
  component: Exams,
  head: () => ({ meta: [{ title: "Quản lý đề thi - TOEIC Reading" }] }),
})

const BADGE = ["bg-yellow-200 text-yellow-900", "bg-green-200 text-green-900", "bg-muted text-muted-foreground"]

function Exams() {
  const [q, setQ] = useState("")
  const [status, setStatus] = useState("")
  const qc = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["exams", q, status],
    queryFn: () => examApi.list(q, status === "" ? undefined : Number(status)),
  })
  const act = useMutation({
    mutationFn: ({ fn }: { fn: () => Promise<unknown>; ok: string }) => fn(),
    onSuccess: (_d, v) => { showSuccessToast(v.ok); qc.invalidateQueries({ queryKey: ["exams"] }); qc.invalidateQueries({ queryKey: ["overview"] }) },
    onError: (e: Error & { response?: { data?: { detail?: string } } }) => showErrorToast(e.response?.data?.detail ?? e.message),
  })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quản lý đề thi</h1>
          <p className="text-muted-foreground">Xem trước, chỉnh sửa, xuất bản và xóa đề thi</p>
        </div>
        <Button asChild><Link to="/import">Import từ Word</Link></Button>
      </div>
      <div className="flex gap-3">
        <Input className="max-w-sm" placeholder="Tìm tên đề thi…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="border-input bg-background h-9 rounded-md border px-3 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {STATUS.map((s, i) => <option key={s} value={i}>{s}</option>)}
        </select>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tên đề thi</TableHead><TableHead>Mã đề</TableHead><TableHead>Số câu</TableHead>
            <TableHead>Thời gian</TableHead><TableHead>Trạng thái</TableHead><TableHead>Ngày tạo</TableHead>
            <TableHead className="text-right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((e) => (
            <TableRow key={e.id}>
              <TableCell className="font-medium">{e.title}</TableCell>
              <TableCell className="font-mono text-xs">{e.code}</TableCell>
              <TableCell>{e.total_questions} câu</TableCell>
              <TableCell>{e.duration_minutes} phút</TableCell>
              <TableCell><Badge className={BADGE[e.status]}>{STATUS[e.status]}</Badge></TableCell>
              <TableCell>{new Date(e.created_at).toLocaleDateString("vi-VN")}</TableCell>
              <TableCell className="flex justify-end gap-2">
                <Button asChild size="sm" variant="outline"><Link to="/exams/$examId" params={{ examId: String(e.id) }}>Xem / sửa</Link></Button>
                {e.status === 0 && <Button size="sm" onClick={() => act.mutate({ fn: () => examApi.publish(e.id), ok: "Đã xuất bản đề thi." })}>Xuất bản</Button>}
                {e.status === 1 && <Button size="sm" variant="outline" onClick={() => act.mutate({ fn: () => examApi.close(e.id), ok: "Đã kết thúc đề thi." })}>Kết thúc</Button>}
                <Button size="sm" variant="destructive" onClick={() => confirm(`Xóa "${e.title}"?`) && act.mutate({ fn: () => examApi.remove(e.id), ok: "Đã xóa đề thi." })}>Xóa</Button>
              </TableCell>
            </TableRow>
          ))}
          {!isLoading && rows.length === 0 && (
            <TableRow><TableCell colSpan={7} className="text-muted-foreground">Chưa có đề thi. Hãy import file Word.</TableCell></TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
