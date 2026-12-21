export type ExamRow = {
  id: number; code: string; title: string; total_questions: number;
  duration_minutes: number; status: number; created_at: string;
};
export type Option = { label: string; content: string };
export type Question = {
  id: number; number: number; part: number; content: string | null; passage_id: number | null;
  options: Option[]; correct_label: string; hint: string | null;
  allow_shuffle_question: boolean; allow_shuffle_options: boolean;
};
export type Passage = { id: number; part: number; content: string | null; image_url: string | null };
export type ExamDetail = {
  id: number; title: string; code: string; duration_minutes: number; total_questions: number;
  status: number; passages: Passage[]; questions: Question[];
};
export type ImportError = { check: string; message: string; line: number | null; question: number | null; part: number | null };
export type Check = { id: string; label: string; errors: number };
export type Missed = {
  question_id: number; number: number; part: number; content: string | null; correct_label: string;
  attempts: number; wrong_rate: number; common_wrong: { label: string; percent: number } | null;
};
export type Overview = {
  total_exams: number; published_exams: number; total_students: number; total_attempts: number; avg_score: number;
  per_exam: { id: number; code: string; title: string; status: number; attempts: number; avg_score: number }[];
  top_missed: Missed[];
};
export type ExamStats = {
  exam: { id: number; code: string; title: string }; attempts: number; avg_score: number;
  max_score: number; min_score: number; max_possible: number;
  part_accuracy: Record<string, number>; top_missed: Missed[];
};

export class ApiError extends Error {
  constructor(public status: number, public detail: unknown) {
    super(typeof detail === "string" ? detail : "Lỗi yêu cầu");
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`/api/v1${path}`, init);
  if (!r.ok) {
    const body = await r.json().catch(() => ({}));
    throw new ApiError(r.status, body.detail ?? "Lỗi máy chủ");
  }
  return r.status === 204 ? (undefined as T) : r.json();
}

const json = (method: string, body: unknown): RequestInit => ({
  method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

export const api = {
  exams: (q = "", status = "") => call<ExamRow[]>(`/exams?q=${encodeURIComponent(q)}${status ? `&status=${status}` : ""}`),
  exam: (id: number) => call<ExamDetail>(`/exams/${id}`),
  importDocx: (file: File) => {
    const f = new FormData();
    f.append("file", file);
    return call<{ id: number; title: string; total_questions: number; checks: Check[] }>("/exams/import", { method: "POST", body: f });
  },
  publish: (id: number) => call(`/exams/${id}/publish`, { method: "POST" }),
  close: (id: number) => call(`/exams/${id}/close`, { method: "POST" }),
  remove: (id: number) => call<void>(`/exams/${id}`, { method: "DELETE" }),
  editQuestion: (id: number, body: Partial<Question>) => call(`/exams/questions/${id}`, json("PATCH", body)),
  editPassage: (id: number, content: string) => call(`/exams/passages/${id}`, json("PATCH", { content })),
  overview: () => call<Overview>("/stats/overview"),
  examStats: (id: number) => call<ExamStats>(`/stats/exams/${id}`),
};
