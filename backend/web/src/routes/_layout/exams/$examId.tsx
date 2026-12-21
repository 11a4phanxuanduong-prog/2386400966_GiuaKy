import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import useCustomToast from "@/hooks/useCustomToast"
import { type Question, examApi, STATUS } from "@/lib/exams"

export const Route = createFileRoute("/_layout/exams/$examId")({
  component: Preview,
  head: () => ({ meta: [{ title: "Xem trước & chỉnh sửa đề thi - TOEIC Reading" }] }),
})

const area = "border-input bg-background w-full rounded-md border px-3 py-2 text-sm"

function Preview() {
  const { examId } = Route.useParams()
  const id = Number(examId)
  const qc = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const { data: exam } = useQuery({ queryKey: ["exam", id], queryFn: () => examApi.get(id) })
  const [part, setPart] = useState(5)
  const [cur, setCur] = useState<number>()
  const [draft, setDraft] = useState<Question>()
  const [draftPassage, setDraftPassage] = useState<string>()

  const save = useMutation({
    mutationFn: async (p: { q: Question; passageId?: number }) => {
      await examApi.editQuestion(p.q.id, {
        content: p.q.content ?? "", hint: p.q.hint ?? "", correct_label: p.q.correct_label, options: p.q.options,
      })
      if (p.passageId && draftPassage !== undefined) await examApi.editPassage(p.passageId, draftPassage)
    },
    onSuccess: () => { showSuccessToast("Đã lưu thay đổi."); setDraft(undefined); qc.invalidateQueries({ queryKey: ["exam", id] }) },
    onError: (e: Error & { response?: { data?: { detail?: string } } }) => showErrorToast(e.response?.data?.detail ?? e.message),
  })
  const publish = useMutation({
    mutationFn: () => examApi.publish(id),
    onSuccess: () => { showSuccessToast("Đã xuất bản đề thi."); qc.invalidateQueries({ queryKey: ["exam", id] }); qc.invalidateQueries({ queryKey: ["exams"] }) },
  })

  if (!exam) return <p className="text-muted-foreground">Đang tải…</p>
  const list = exam.questions.filter((x) => x.part === part)
  const q = exam.questions.find((x) => x.id === (cur ?? exam.questions[0]?.id))
  const passage = q?.passage_id ? exam.passages.find((p) => p.id === q.passage_id) : undefined
  const shown = draft ?? q

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon"><Link to="/exams">←</Link></Button>
          <div>
            <h1 className="text-xl font-bold">{exam.title} <Badge variant="secondary">{STATUS[exam.status]}</Badge></h1>
            <p className="text-muted-foreground text-sm"><span className="font-mono">{exam.code}</span> • {exam.total_questions} câu • {exam.duration_minutes} phút</p>
          </div>
        </div>
        {exam.status === 0 && <Button onClick={() => publish.mutate()}>Xuất bản đề thi</Button>}
      </div>
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card><CardContent className="flex flex-col gap-3">
          <b>Điều hướng câu hỏi</b>
          <div className="flex gap-2">{[5, 6, 7].map((p) => <Button key={p} size="sm" variant={part === p ? "default" : "outline"} onClick={() => setPart(p)}>Part {p}</Button>)}</div>
          <div className="flex flex-wrap gap-1.5">
            {list.map((x) => <Button key={x.id} size="sm" className="font-mono" variant={x.id === q?.id ? "default" : "secondary"} onClick={() => { setCur(x.id); setDraft(undefined) }}>{x.number}</Button>)}
          </div>
          {list.length === 0 && <p className="text-muted-foreground text-sm">Đề không có câu Part {part}.</p>}
        </CardContent></Card>
        {shown && q && (
          <Card><CardContent className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span><Badge>Câu {q.number}</Badge> <span className="text-muted-foreground text-sm">Part {q.part}</span></span>
              {!draft
                ? <Button size="sm" variant="outline" onClick={() => { setDraft(structuredClone(q)); setDraftPassage(passage?.content ?? undefined) }}>Chỉnh sửa câu hỏi</Button>
                : <span className="flex gap-2"><Button size="sm" variant="outline" onClick={() => setDraft(undefined)}>Hủy</Button><Button size="sm" onClick={() => save.mutate({ q: draft, passageId: passage?.id })}>Lưu thay đổi</Button></span>}
            </div>
            {passage && (draft && draftPassage !== undefined
              ? <textarea className={area} rows={6} value={draftPassage} onChange={(e) => setDraftPassage(e.target.value)} />
              : <div className="bg-muted whitespace-pre-wrap rounded-md p-3 text-sm">{passage.content}</div>)}
            {draft
              ? <textarea className={area} rows={2} value={draft.content ?? ""} onChange={(e) => setDraft({ ...draft, content: e.target.value })} />
              : <p className="text-base">{q.content ?? "(Câu điền khuyết trong đoạn văn)"}</p>}
            {shown.options.map((o, i) => (
              <div key={o.label} className={`flex items-center gap-2 rounded-md border p-2 ${shown.correct_label === o.label ? "border-green-500 bg-green-500/10 font-semibold" : ""}`}>
                {draft ? (
                  <>
                    <input type="radio" checked={draft.correct_label === o.label} onChange={() => setDraft({ ...draft, correct_label: o.label })} title="Đáp án đúng" />
                    <b>{o.label}</b>
                    <Input value={o.content} onChange={(e) => setDraft({ ...draft, options: draft.options.map((x, j) => (j === i ? { ...x, content: e.target.value } : x)) })} />
                  </>
                ) : (<><b>{o.label}</b> {o.content} {shown.correct_label === o.label && <span className="ml-auto text-green-600">✓</span>}</>)}
              </div>
            ))}
            <div className="bg-muted rounded-md p-3 text-sm"><b>Giải thích / gợi ý đáp án</b><br />
              {draft ? <Input value={draft.hint ?? ""} onChange={(e) => setDraft({ ...draft, hint: e.target.value })} /> : (q.hint || <span className="text-muted-foreground">Chưa có gợi ý.</span>)}
            </div>
            <p className="text-muted-foreground text-xs">Xáo câu: {q.allow_shuffle_question ? "có" : "không"} • Xáo đáp án: {q.allow_shuffle_options ? "có" : "không"}</p>
          </CardContent></Card>
        )}
      </div>
    </div>
  )
}
