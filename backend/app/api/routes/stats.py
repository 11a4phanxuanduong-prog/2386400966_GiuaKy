"""Thong ke: luot thi moi de, diem trung binh, top 10 cau sai nhieu nhat."""
from collections import Counter, defaultdict

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from app.core.config import settings
from app.api.deps import SessionDep, get_current_user
from app.models import PUBLISHED, Answer, Attempt, Exam, Question
from app.service import exam_code

router = APIRouter(prefix="/stats", tags=["stats"], dependencies=[Depends(get_current_user)])


def score(correct: int) -> int:
    return min(settings.MAX_SCORE, correct * settings.SCORE_PER_CORRECT)



def _submitted(session: Session, exam_id: int | None = None) -> list[Attempt]:
    stmt = select(Attempt).where(Attempt.submitted_at != None)  # noqa: E711
    if exam_id is not None:
        stmt = stmt.where(Attempt.exam_id == exam_id)
    return list(session.exec(stmt).all())


def _avg(values: list[int]) -> float:
    return round(sum(values) / len(values), 1) if values else 0.0


def _top_missed(session: Session, attempt_ids: list[int], limit: int = 10) -> list[dict]:
    """Ty le sai = (so luot - so luot dung) / so luot; cau bo trong tinh la sai."""
    if not attempt_ids:
        return []
    rows = session.exec(select(Answer.question_id, Answer.selected_label, Answer.is_correct)
                        .where(Answer.attempt_id.in_(attempt_ids))).all()
    total: Counter = Counter()
    right: Counter = Counter()
    wrong_opts: dict[int, Counter] = defaultdict(Counter)
    for qid, sel, ok in rows:
        total[qid] += 1
        if ok:
            right[qid] += 1
        elif sel:
            wrong_opts[qid][sel] += 1
    ranked = sorted(total, key=lambda k: ((total[k] - right[k]) / total[k], total[k]), reverse=True)[:limit]
    out = []
    for qid in ranked:
        q = session.get(Question, qid)
        common = wrong_opts[qid].most_common(1)
        out.append({
            "question_id": qid, "number": q.number, "part": q.part, "content": q.content,
            "correct_label": q.correct_label, "attempts": total[qid],
            "wrong_rate": round((total[qid] - right[qid]) * 100 / total[qid], 1),
            "common_wrong": {"label": common[0][0], "percent": round(common[0][1] * 100 / total[qid], 1)}
            if common else None,
        })
    return out


@router.get("/overview")
def overview(session: SessionDep):
    exams = session.exec(select(Exam).order_by(Exam.id)).all()
    attempts = _submitted(session)
    per_exam = []
    for e in exams:
        mine = [score(a.correct_count) for a in attempts if a.exam_id == e.id]
        per_exam.append({"id": e.id, "code": exam_code(e), "title": e.title, "status": e.status,
                         "attempts": len(mine), "avg_score": _avg(mine)})
    return {
        "total_exams": len(exams),
        "published_exams": sum(e.status == PUBLISHED for e in exams),
        "total_students": len({a.student_code for a in attempts}),
        "total_attempts": len(attempts),
        "avg_score": _avg([score(a.correct_count) for a in attempts]),
        "per_exam": per_exam,
        "top_missed": _top_missed(session, [a.id for a in attempts]),
    }


@router.get("/exams/{exam_id}")
def exam_stats(exam_id: int, session: SessionDep):
    exam = session.get(Exam, exam_id)
    if not exam:
        raise HTTPException(404, "Không tìm thấy đề thi.")
    attempts = _submitted(session, exam_id)
    scores = [score(a.correct_count) for a in attempts]
    ids = [a.id for a in attempts]
    part_acc = {}
    if ids:
        rows = session.exec(select(Question.part, Answer.is_correct)
                            .join(Answer, Answer.question_id == Question.id)
                            .where(Answer.attempt_id.in_(ids))).all()
        tot, ok = Counter(), Counter()
        for part, c in rows:
            tot[part] += 1
            ok[part] += bool(c)
        part_acc = {p: round(ok[p] * 100 / tot[p], 1) for p in sorted(tot)}
    return {
        "exam": {"id": exam.id, "code": exam_code(exam), "title": exam.title},
        "attempts": len(attempts), "avg_score": _avg(scores),
        "max_score": max(scores, default=0), "min_score": min(scores, default=0),
        "max_possible": settings.MAX_SCORE,
        "part_accuracy": part_acc,
        "top_missed": _top_missed(session, ids),
    }
