import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { AxiosError } from "axios"
import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { type Check, type ImportError, examApi } from "@/lib/exams"

export const Route = createFileRoute("/_layout/import")({
  component: ImportPage,
  head: () => ({ meta: [{ title: "Import đề thi Word - TOEIC Reading" }] }),
})

type Fail = { errors: ImportError[]; checks: Check[] }

function ImportPage() {
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File>()
  const [fail, setFail] = useState<Fail>()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")

  const pick = (f?: File) => { setFile(f); setFail(undefined); setMsg("") }
  const submit = async () => {
    if (!file) return
    setBusy(true); setFail(undefined); setMsg("")
    try {
      const r = await examApi.importDocx(file)
      navigate({ to: "/exams/$examId", params: { examId: String(r.id) } })
    } catch (e) {
      const detail = e instanceof AxiosError ? e.response?.data?.detail : undefined
      if (detail && typeof detail === "object" && "errors" in detail) setFail(detail as Fail)
      else setMsg(typeof detail === "string" ? detail : "Không import được file.")
    } finally { setBusy(false) }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Import đề thi Word</h1>
        <p className="text-muted-foreground">Tải file .docx có bộ thẻ [2386400966_…]; có lỗi thì không lưu gì.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Tải lên tệp đề thi (.docx)</CardTitle><CardDescription>Hỗ trợ Part 5, 6, 7. Tối đa 15 MB.</CardDescription></CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-3 rounded-lg border-2 border-dashed p-8"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}>
              <p className="font-medium">Kéo và thả tệp .docx vào đây</p>
              <Button onClick={() => input.current?.click()}>Chọn tệp .docx</Button>
              <input ref={input} type="file" accept=".docx" hidden onChange={(e) => pick(e.target.files?.[0])} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Thông tin tệp đã tải lên</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-3">
            {file ? <p><b>{file.name}</b><br /><span className="text-muted-foreground text-sm">{(file.size / 1048576).toFixed(2)} MB</span></p> : <p className="text-muted-foreground">Chưa chọn tệp.</p>}
            <Button disabled={!file || busy} onClick={submit}>{busy ? "Đang kiểm tra…" : "Kiểm tra & import đề thi"}</Button>
            {msg && <p className="text-destructive text-sm">{msg}</p>}
          </CardContent>
        </Card>
      </div>

      {fail && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Kiểm tra thất bại — toàn bộ quá trình import đã bị từ chối</CardTitle>
            <CardDescription>Phát hiện {fail.errors.length} lỗi trong tệp Word. Không có dữ liệu đề thi nào được lưu vào hệ thống.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-2">
              <b>Kết quả kiểm tra tiêu chuẩn</b>
              {fail.checks.map((c) => (
                <div key={c.id} className={`flex justify-between rounded-md px-3 py-2 text-sm ${c.errors ? "bg-destructive/10" : "bg-muted"}`}>
                  <span>{c.label}</span>
                  {c.errors ? <span className="text-destructive font-semibold">✗ {c.errors} lỗi</span> : <span className="text-green-600">✓ Đạt</span>}
                </div>
              ))}
            </div>
            <div>
              <b>Chi tiết lỗi</b>
              <Table>
                <TableHeader><TableRow><TableHead>Câu</TableHead><TableHead>Phần</TableHead><TableHead>Dòng</TableHead><TableHead>Mô tả</TableHead></TableRow></TableHeader>
                <TableBody>
                  {fail.errors.map((e, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-destructive font-mono font-semibold">{e.question ? `Câu ${e.question}` : "—"}</TableCell>
                      <TableCell>{e.part ? `Part ${e.part}` : "—"}</TableCell>
                      <TableCell className="font-mono">{e.line ?? "—"}</TableCell>
                      <TableCell className="whitespace-normal">{e.message}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Button className="mt-3" variant="outline" onClick={() => pick(undefined)}>Tải lại tệp khác</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
