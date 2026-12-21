import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"

import { MissedTable } from "@/components/Common/MissedTable"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import useAuth from "@/hooks/useAuth"
import { examApi } from "@/lib/exams"

export const Route = createFileRoute("/_layout/")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Tổng quan - TOEIC Reading" }] }),
})

function Kpi({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  )
}

function Dashboard() {
  const { user } = useAuth()
  const { data: o, isLoading } = useQuery({ queryKey: ["overview"], queryFn: examApi.overview })
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Xin chào, {user?.full_name || user?.email} 👋
        </h1>
        <p className="text-muted-foreground">Tổng quan hệ thống thi TOEIC Reading</p>
      </div>
      {isLoading || !o ? (
        <p className="text-muted-foreground">Đang tải…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Tổng số đề thi" value={o.total_exams} />
            <Kpi label="Đề đã xuất bản" value={o.published_exams} />
            <Kpi label="Tổng lượt thi" value={o.total_attempts} />
            <Kpi label="Điểm TB (Reading /495)" value={o.avg_score} />
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Lượt thi và điểm trung bình theo đề</CardTitle>
              <CardDescription>Số bài đã nộp của từng đề</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableBody>
                  {o.per_exam.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="font-medium">
                        <Link to="/exams/$examId" params={{ examId: String(e.id) }}>{e.title}</Link>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{e.code}</TableCell>
                      <TableCell>{e.attempts} lượt</TableCell>
                      <TableCell className="text-right font-bold">{e.avg_score} điểm</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Top 10 câu hỏi sai nhiều nhất</CardTitle>
              <CardDescription>Tỷ lệ trả lời sai cao nhất trên toàn hệ thống</CardDescription>
            </CardHeader>
            <CardContent><MissedTable rows={o.top_missed} /></CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
