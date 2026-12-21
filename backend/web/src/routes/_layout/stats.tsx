import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"

import { MissedTable } from "@/components/Common/MissedTable"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { examApi } from "@/lib/exams"

export const Route = createFileRoute("/_layout/stats")({
  component: Stats,
  head: () => ({ meta: [{ title: "Thống kê kết quả - TOEIC Reading" }] }),
})

function Stats() {
  const { data: exams = [] } = useQuery({ queryKey: ["exams", "", ""], queryFn: () => examApi.list() })
  const [sel, setSel] = useState<number>()
  const id = sel ?? exams[0]?.id
  const { data: s } = useQuery({ queryKey: ["stats", id], queryFn: () => examApi.examStats(id as number), enabled: id !== undefined })

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Thống kê kết quả</h1>
        <p className="text-muted-foreground">Số lượt thi, điểm trung bình và Top 10 câu sai nhiều nhất của từng đề</p>
      </div>
      <select className="border-input bg-background h-9 max-w-md rounded-md border px-3 text-sm" value={id ?? ""} onChange={(e) => setSel(Number(e.target.value))}>
        {exams.map((e) => <option key={e.id} value={e.id}>{e.title} ({e.code})</option>)}
      </select>
      {s && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardHeader><CardDescription>Tổng lượt thi</CardDescription><CardTitle className="text-3xl">{s.attempts}</CardTitle></CardHeader></Card>
            <Card><CardHeader><CardDescription>Điểm trung bình</CardDescription><CardTitle className="text-3xl">{s.avg_score} <span className="text-muted-foreground text-base">/ {s.max_possible}</span></CardTitle></CardHeader></Card>
            <Card><CardHeader><CardDescription>Điểm cao nhất</CardDescription><CardTitle className="text-3xl text-green-600">{s.max_score}</CardTitle></CardHeader></Card>
            <Card><CardHeader><CardDescription>Điểm thấp nhất</CardDescription><CardTitle className="text-3xl text-destructive">{s.min_score}</CardTitle></CardHeader></Card>
          </div>
          <Card>
            <CardHeader><CardTitle>Tỷ lệ chính xác theo từng Part</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3">
              {Object.entries(s.part_accuracy).map(([p, v]) => (
                <div key={p}>
                  <div className="flex justify-between text-sm"><span>Part {p}</span><b>{v}% đúng</b></div>
                  <div className="bg-muted h-2 rounded-full"><div className="bg-primary h-2 rounded-full" style={{ width: `${v}%` }} /></div>
                </div>
              ))}
              {s.attempts === 0 && <p className="text-muted-foreground text-sm">Chưa có lượt thi.</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Top 10 câu hỏi có tỷ lệ trả lời sai cao nhất</CardTitle></CardHeader>
            <CardContent><MissedTable rows={s.top_missed} /></CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
