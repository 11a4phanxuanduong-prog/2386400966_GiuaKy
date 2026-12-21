"""SQLModel tables - khop voi backend/schema.sql."""
from datetime import datetime, timezone

from pydantic import NaiveDatetime
from sqlmodel import Field, SQLModel


def utcnow() -> NaiveDatetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


DRAFT, PUBLISHED, CLOSED = 0, 1, 2


class Exam(SQLModel, table=True):
    __tablename__ = "exams"
    id: int | None = Field(default=None, primary_key=True)
    title: str
    duration_minutes: int = 75
    total_questions: int = 0
    status: int = DRAFT
    published_at: NaiveDatetime | None = None
    created_at: NaiveDatetime = Field(default_factory=utcnow)


class Passage(SQLModel, table=True):
    __tablename__ = "passages"
    id: int | None = Field(default=None, primary_key=True)
    exam_id: int = Field(foreign_key="exams.id")
    part: int
    sort_order: int
    content: str | None = None
    image_url: str | None = None
    allow_shuffle_questions: bool = False


class Question(SQLModel, table=True):
    __tablename__ = "questions"
    id: int | None = Field(default=None, primary_key=True)
    exam_id: int = Field(foreign_key="exams.id")
    passage_id: int | None = Field(default=None, foreign_key="passages.id")
    part: int
    number: int
    content: str | None = None
    correct_label: str
    hint: str | None = None
    allow_shuffle_question: bool = False
    allow_shuffle_options: bool = False


class Option(SQLModel, table=True):
    __tablename__ = "options"
    id: int | None = Field(default=None, primary_key=True)
    question_id: int = Field(foreign_key="questions.id")
    label: str
    content: str


class Attempt(SQLModel, table=True):
    __tablename__ = "attempts"
    id: int | None = Field(default=None, primary_key=True)
    exam_id: int = Field(foreign_key="exams.id")
    student_code: str
    started_at: NaiveDatetime = Field(default_factory=utcnow)
    submitted_at: NaiveDatetime | None = None
    auto_submitted: bool = False
    correct_count: int | None = None
    wrong_count: int | None = None
    skipped_count: int | None = None


class Answer(SQLModel, table=True):
    __tablename__ = "answers"
    id: int | None = Field(default=None, primary_key=True)
    attempt_id: int = Field(foreign_key="attempts.id")
    question_id: int = Field(foreign_key="questions.id")
    selected_label: str | None = None
    is_correct: bool | None = None
