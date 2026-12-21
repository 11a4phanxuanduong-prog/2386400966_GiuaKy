"""Luu de thi da parse vao DB (1 transaction) va dung JSON chi tiet de thi."""
from sqlmodel import Session, select

from app.models import Exam, Option, Passage, Question
from app.parser import LABELS, ParsedExam


def save_parsed(session: Session, ex: ParsedExam) -> Exam:
    """Tat ca hoac khong: loi giua chung -> rollback, khong luu gi."""
    try:
        exam = Exam(title=ex.title, total_questions=len(ex.questions))
        session.add(exam)
        session.flush()
        passage_ids: dict[int, int] = {}
        for order, g in enumerate(ex.groups, start=1):
            p = Passage(exam_id=exam.id, part=g.part, sort_order=order, content=g.passage or None,
                        image_url=g.image, allow_shuffle_questions=g.shuffle)
            session.add(p)
            session.flush()
            passage_ids[id(g)] = p.id
        for pq in ex.questions:
            q = Question(
                exam_id=exam.id, part=pq.part, number=pq.number, content=pq.content or None,
                passage_id=passage_ids[id(pq.group)] if pq.group else None,
                correct_label=pq.answer, hint=pq.hint,
                allow_shuffle_question=pq.shuffle_q, allow_shuffle_options=pq.shuffle_opt,
            )
            session.add(q)
            session.flush()
            for c in LABELS:
                session.add(Option(question_id=q.id, label=c, content=pq.options[c]))
        session.commit()
        session.refresh(exam)
        return exam
    except Exception:
        session.rollback()
        raise


def exam_detail(session: Session, exam: Exam, with_answers: bool) -> dict:
    """Chi tiet de thi theo thu tu cau; with_answers=False: an dap an/goi y (cho sinh vien)."""
    questions = session.exec(select(Question).where(Question.exam_id == exam.id).order_by(Question.number)).all()
    passages = session.exec(select(Passage).where(Passage.exam_id == exam.id).order_by(Passage.sort_order)).all()
    opts: dict[int, list[Option]] = {}
    for o in session.exec(select(Option).join(Question, Option.question_id == Question.id)
                          .where(Question.exam_id == exam.id).order_by(Option.label)).all():
        opts.setdefault(o.question_id, []).append(o)

    def q_json(q: Question) -> dict:
        d = {
            "id": q.id, "number": q.number, "part": q.part, "content": q.content,
            "passage_id": q.passage_id, "allow_shuffle_question": q.allow_shuffle_question,
            "allow_shuffle_options": q.allow_shuffle_options,
            "options": [{"label": o.label, "content": o.content} for o in opts.get(q.id, [])],
        }
        if with_answers:
            d.update(correct_label=q.correct_label, hint=q.hint)
        return d

    return {
        "id": exam.id, "title": exam.title, "code": exam_code(exam),
        "duration_minutes": exam.duration_minutes, "total_questions": exam.total_questions,
        "status": exam.status,
        "passages": [{"id": p.id, "part": p.part, "sort_order": p.sort_order, "content": p.content,
                      "image_url": p.image_url, "allow_shuffle_questions": p.allow_shuffle_questions}
                     for p in passages],
        "questions": [q_json(q) for q in questions],
    }


def exam_code(exam: Exam) -> str:
    return f"TOEIC-RD-{exam.id:04d}"
