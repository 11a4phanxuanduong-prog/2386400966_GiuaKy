import { ExamsService, StatsService } from "@/client"

export type ExamRow = {
  id: number
  code: string
  title: string
  total_questions: number
  duration_minutes: number
  status: number
  created_at: string
}
export type Option = { label: string; content: string }
export type Question = {
  id: number
  number: number
  part: number
  content: string | null
  passage_id: number | null
  options: Option[]
  correct_label: string
  hint: string | null
  allow_shuffle_question: boolean
  allow_shuffle_options: boolean
}
export type Passage = { id: number; part: number; content: string | null }
export type ExamDetail = {
  id: number
  title: string
  code: string
  duration_minutes: number
  total_questions: number
  status: number
  passages: Passage[]
  questions: Question[]
}
export type ImportError = {
  check: string
  message: string
  line: number | null
  question: number | null
  part: number | null
}
export type Check = { id: string; label: string; errors: number }
export type Missed = {
  question_id: number
  number: number
  part: number
  content: string | null
  correct_label: string
  attempts: number
  wrong_rate: number
  common_wrong: { label: string; percent: number } | null
}
export type Overview = {
  total_exams: number
  published_exams: number
  total_students: number
  total_attempts: number
  avg_score: number
  per_exam: { id: number; code: string; title: string; status: number; attempts: number; avg_score: number }[]
  top_missed: Missed[]
}
export type ExamStats = {
  exam: { id: number; code: string; title: string }
  attempts: number
  avg_score: number
  max_score: number
  min_score: number
  max_possible: number
  part_accuracy: Record<string, number>
  top_missed: Missed[]
}

export const STATUS = ["Bản nháp", "Đã xuất bản", "Đã kết thúc"]

// Dùng SDK do openapi-ts sinh ra từ backend; backend trả JSON thường nên ép kiểu ở đây
const data = <T>(r: { data?: unknown }) => r.data as T

export const examApi = {
  list: async (q = "", status?: number) =>
    data<ExamRow[]>(await ExamsService.listExams({ query: { q, status } })),
  get: async (id: number) =>
    data<ExamDetail>(await ExamsService.previewExam({ path: { exam_id: id } })),
  importDocx: async (file: File) =>
    data<{ id: number; title: string; total_questions: number }>(
      await ExamsService.importExam({ body: { file } }),
    ),
  publish: (id: number) => ExamsService.publish({ path: { exam_id: id } }),
  close: (id: number) => ExamsService.close({ path: { exam_id: id } }),
  remove: (id: number) => ExamsService.deleteExam({ path: { exam_id: id } }),
  editQuestion: (id: number, body: Record<string, unknown>) =>
    ExamsService.editQuestion({ path: { question_id: id }, body }),
  editPassage: (id: number, content: string) =>
    ExamsService.editPassage({ path: { passage_id: id }, body: { content } }),
  overview: async () => data<Overview>(await StatsService.overview()),
  examStats: async (id: number) =>
    data<ExamStats>(await StatsService.examStats({ path: { exam_id: id } })),
}
