"""REST API cho app sinh vien: de da xuat ban, chi tiet de, nop bai, ket qua."""
import random
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from app.core.config import settings
from app.core.db import get_session
from app.models import PUBLISHED, Answer, Attempt, Exam, Question, utcnow
from app.service import exam_code, exam_detail

router = APIRouter(prefix="/student", tags=["student"])
GRACE_SECONDS = 60  # bu tre mang khi nop tu dong luc het gio


def _published(session: Session, exam_id: int) -> Exam:
    exam = session.get(Exam, exam_id)
    if not exam or exam.status != PUBLISHED:
        raise HTTPException(404, "Đề thi chưa được xuất bản.")
    return exam


@router.get("/exams")
def published_exams(session: Session = Depends(get_session)):
    exams = session.exec(select(Exam).where(Exam.status == PUBLISHED).order_by(Exam.id)).all()
    return [{"id": e.id, "code": exam_code(e), "title": e.title,
             "duration_minutes": e.duration_minutes, "total_questions": e.total_questions} for e in exams]


def _shuffle(detail: dict) -> None:
    """Xao tron theo cac the SHUFFLE_*: dap an giu nguyen nhan A-D, chi doi thu tu hien thi."""
    qs = detail["questions"]
    for q in qs:
        if q["allow_shuffle_options"]:
            random.shuffle(q["options"])
    groups = [[i for i, q in enumerate(qs) if q["part"] == 5 and q["allow_shuffle_question"]]]
    groups += [[i for i, q in enumerate(qs) if q["passage_id"] == p["id"]]
               for p in detail["passages"] if p["allow_shuffle_questions"]]
    for idx in groups:
        items = [qs[i] for i in idx]
        random.shuffle(items)
        for i, item in zip(idx, items):
            qs[i] = item


@router.get("/exams/{exam_id}")
def exam_for_student(exam_id: int, session: Session = Depends(get_session)):
    detail = exam_detail(session, _published(session, exam_id), with_answers=False)
    _shuffle(detail)
    return detail


class StartIn(BaseModel):
    student_code: str


@router.post("/exams/{exam_id}/start", status_code=201)
def start_attempt(exam_id: int, body: StartIn, session: Session = Depends(get_session)):
    exam = _published(session, exam_id)
    code = body.student_code.strip()
    if not code:
        raise HTTPException(422, "Cần nhập mã sinh viên.")
    att = Attempt(exam_id=exam.id, student_code=code)
    session.add(att)
    session.commit()
    session.refresh(att)
    return {"attempt_id": att.id, "started_at": att.started_at,
            "deadline": att.started_at + timedelta(minutes=exam.duration_minutes),
            "duration_minutes": exam.duration_minutes}


class AnswerIn(BaseModel):
    question_id: int
    label: str | None = None


class SubmitIn(BaseModel):
    answers: list[AnswerIn]


@router.post("/attempts/{attempt_id}/submit")
def submit(attempt_id: int, body: SubmitIn, session: Session = Depends(get_session)):
    att = session.get(Attempt, attempt_id)
    if not att:
        raise HTTPException(404, "Không tìm thấy lượt thi.")
    if att.submitted_at is None:
        exam = session.get(Exam, att.exam_id)
        now = utcnow()
        deadline = att.started_at + timedelta(minutes=exam.duration_minutes)
        late = now > deadline
        too_late = now > deadline + timedelta(seconds=GRACE_SECONDS)  # qua han: bo cau tra loi
        chosen = {} if too_late else {a.question_id: a.label for a in body.answers
                                      if a.label in tuple("ABCD")}
        correct = wrong = skipped = 0
        for q in session.exec(select(Question).where(Question.exam_id == att.exam_id)).all():
            sel = chosen.get(q.id)
            ok = None if sel is None else sel == q.correct_label
            session.add(Answer(attempt_id=att.id, question_id=q.id, selected_label=sel, is_correct=ok))
            if sel is None:
                skipped += 1
            elif ok:
                correct += 1
            else:
                wrong += 1
        att.submitted_at, att.auto_submitted = now, late
        att.correct_count, att.wrong_count, att.skipped_count = correct, wrong, skipped
        session.add(att)
        session.commit()
    return _result(session, att)


@router.get("/attempts/{attempt_id}/result")
def result(attempt_id: int, session: Session = Depends(get_session)):
    att = session.get(Attempt, attempt_id)
    if not att:
        raise HTTPException(404, "Không tìm thấy lượt thi.")
    if att.submitted_at is None:
        raise HTTPException(409, "Bài thi chưa được nộp.")
    return _result(session, att)


def _result(session: Session, att: Attempt) -> dict:
    exam = session.get(Exam, att.exam_id)
    rows = session.exec(select(Answer, Question).join(Question, Answer.question_id == Question.id)
                        .where(Answer.attempt_id == att.id).order_by(Question.number)).all()
    return {
        "attempt_id": att.id, "exam_id": exam.id, "exam_title": exam.title,
        "student_code": att.student_code, "auto_submitted": att.auto_submitted,
        "correct": att.correct_count, "wrong": att.wrong_count, "skipped": att.skipped_count,
        "total": exam.total_questions,
        "score": min(settings.MAX_SCORE, att.correct_count * settings.SCORE_PER_CORRECT),
        "review": [{"question_id": q.id, "number": q.number, "part": q.part,
                    "selected": a.selected_label, "correct_label": q.correct_label,
                    "is_correct": a.is_correct, "hint": q.hint} for a, q in rows],
    }
