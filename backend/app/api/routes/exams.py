"""API giang vien: import .docx, danh sach, xem truoc, chinh sua, xuat ban, xoa."""
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel
from sqlmodel import Session, col, func, select

from app.core.config import settings
from app.core.db import get_session
from app.models import CLOSED, PUBLISHED, Attempt, Exam, Option, Passage, Question, utcnow
from app.parser import parse_docx, summarize
from app.service import exam_code, exam_detail, save_parsed

router = APIRouter(prefix="/exams", tags=["exams"])


@router.post("/import", status_code=201)
async def import_exam(file: UploadFile = File(...), session: Session = Depends(get_session)):
    if not (file.filename or "").lower().endswith(".docx"):
        raise HTTPException(422, {"errors": [{"check": "tags", "message": "Chỉ chấp nhận định dạng .docx."}],
                                  "checks": summarize([])})
    data = await file.read()
    if len(data) > settings.MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(413, {"errors": [{"check": "tags", "message": f"File vượt quá {settings.MAX_UPLOAD_MB} MB."}],
                                  "checks": summarize([])})
    parsed, errors = parse_docx(data)
    if errors or parsed is None:
        raise HTTPException(422, {"errors": [e.dict() for e in errors], "checks": summarize(errors)})
    exam = save_parsed(session, parsed)
    return {"id": exam.id, "title": exam.title, "total_questions": exam.total_questions,
            "checks": summarize([])}


@router.get("")
def list_exams(q: str = "", status: int | None = None, session: Session = Depends(get_session)):
    stmt = select(Exam).order_by(col(Exam.created_at).desc())
    if q:
        stmt = stmt.where(col(Exam.title).contains(q))
    if status is not None:
        stmt = stmt.where(Exam.status == status)
    return [{"id": e.id, "code": exam_code(e), "title": e.title, "total_questions": e.total_questions,
             "duration_minutes": e.duration_minutes, "status": e.status, "created_at": e.created_at}
            for e in session.exec(stmt).all()]


def _get(session: Session, exam_id: int) -> Exam:
    exam = session.get(Exam, exam_id)
    if not exam:
        raise HTTPException(404, "Không tìm thấy đề thi.")
    return exam


class OptionIn(BaseModel):
    label: str
    content: str


class QuestionEdit(BaseModel):
    content: str | None = None
    hint: str | None = None
    correct_label: str | None = None
    options: list[OptionIn] | None = None
    allow_shuffle_question: bool | None = None
    allow_shuffle_options: bool | None = None


# Dat truoc /{exam_id} de khong bi nuot route
@router.patch("/questions/{question_id}")
def edit_question(question_id: int, body: QuestionEdit, session: Session = Depends(get_session)):
    q = session.get(Question, question_id)
    if not q:
        raise HTTPException(404, "Không tìm thấy câu hỏi.")
    if body.correct_label is not None:
        if body.correct_label not in tuple("ABCD"):
            raise HTTPException(422, "Đáp án đúng phải là A, B, C hoặc D.")
        q.correct_label = body.correct_label
    if body.content is not None:
        if q.part != 6 and not body.content.strip():
            raise HTTPException(422, "Nội dung câu hỏi không được trống.")
        q.content = body.content.strip() or None
    if body.hint is not None:
        q.hint = body.hint.strip() or None
    if body.allow_shuffle_question is not None:
        q.allow_shuffle_question = body.allow_shuffle_question
    if body.allow_shuffle_options is not None:
        q.allow_shuffle_options = body.allow_shuffle_options
    for o_in in body.options or []:
        opt = session.exec(select(Option).where(Option.question_id == q.id, Option.label == o_in.label)).first()
        if not opt:
            raise HTTPException(422, f"Phương án {o_in.label} không tồn tại.")
        if not o_in.content.strip():
            raise HTTPException(422, f"Phương án {o_in.label} không được trống.")
        opt.content = o_in.content.strip()
        session.add(opt)
    session.add(q)
    session.commit()
    return {"ok": True}


class PassageEdit(BaseModel):
    content: str


@router.patch("/passages/{passage_id}")
def edit_passage(passage_id: int, body: PassageEdit, session: Session = Depends(get_session)):
    p = session.get(Passage, passage_id)
    if not p:
        raise HTTPException(404, "Không tìm thấy đoạn văn.")
    p.content = body.content.strip() or None
    session.add(p)
    session.commit()
    return {"ok": True}


@router.get("/{exam_id}")
def preview_exam(exam_id: int, session: Session = Depends(get_session)):
    return exam_detail(session, _get(session, exam_id), with_answers=True)


@router.post("/{exam_id}/publish")
def publish(exam_id: int, session: Session = Depends(get_session)):
    exam = _get(session, exam_id)
    exam.status = PUBLISHED
    exam.published_at = utcnow()
    session.add(exam)
    session.commit()
    return {"id": exam.id, "status": exam.status}


@router.post("/{exam_id}/close")
def close(exam_id: int, session: Session = Depends(get_session)):
    exam = _get(session, exam_id)
    exam.status = CLOSED
    session.add(exam)
    session.commit()
    return {"id": exam.id, "status": exam.status}


@router.delete("/{exam_id}", status_code=204)
def delete_exam(exam_id: int, session: Session = Depends(get_session)):
    exam = _get(session, exam_id)
    n = session.exec(select(func.count()).select_from(Attempt).where(Attempt.exam_id == exam_id)).one()
    if n:
        raise HTTPException(409, "Đề đã có lượt thi, không thể xóa (hãy đóng đề).")
    for q in session.exec(select(Question).where(Question.exam_id == exam_id)).all():
        for o in session.exec(select(Option).where(Option.question_id == q.id)).all():
            session.delete(o)
        session.delete(q)
    session.flush()
    for p in session.exec(select(Passage).where(Passage.exam_id == exam_id)).all():
        session.delete(p)
    session.delete(exam)
    session.commit()
