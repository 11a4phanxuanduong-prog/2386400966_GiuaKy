import uuid
from datetime import UTC, datetime

from pydantic import EmailStr
from pydantic import NaiveDatetime
from sqlalchemy import DateTime, Unicode, UnicodeText, UniqueConstraint
from sqlmodel import Field, SQLModel


def get_datetime_utc() -> datetime:
    return datetime.now(UTC)


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_superuser: bool = False
    full_name: str | None = Field(default=None, max_length=255, sa_type=Unicode(255))  # type: ignore


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on update, all are optional
class UserUpdate(SQLModel):
    email: EmailStr | None = Field(default=None, max_length=255)
    is_active: bool | None = None
    is_superuser: bool | None = None
    full_name: str | None = Field(default=None, max_length=255)
    password: str | None = Field(default=None, min_length=8, max_length=128)


class UserUpdateMe(SQLModel):
    full_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = Field(default=None, max_length=255)


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str
    created_at: datetime | None = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID
    created_at: datetime | None = None


class UsersPublic(SQLModel):
    data: list[UserPublic]
    count: int


# ---------- De thi TOEIC Reading (khop backend/schema.sql) ----------
DRAFT, PUBLISHED, CLOSED = 0, 1, 2


def utcnow() -> NaiveDatetime:
    return datetime.now(UTC).replace(tzinfo=None)


class Exam(SQLModel, table=True):
    __tablename__ = "exams"
    id: int | None = Field(default=None, primary_key=True)
    title: str = Field(sa_type=Unicode(200))  # type: ignore
    duration_minutes: int = 75
    total_questions: int = 0
    status: int = DRAFT  # 0 nhap, 1 xuat ban, 2 ket thuc
    published_at: NaiveDatetime | None = None
    created_at: NaiveDatetime = Field(default_factory=utcnow)


class Passage(SQLModel, table=True):
    __tablename__ = "passages"
    id: int | None = Field(default=None, primary_key=True)
    exam_id: int = Field(foreign_key="exams.id", ondelete="CASCADE")
    part: int
    sort_order: int
    content: str | None = Field(default=None, sa_type=UnicodeText)  # type: ignore
    image_url: str | None = Field(default=None, sa_type=Unicode(500))  # type: ignore
    allow_shuffle_questions: bool = False


class Question(SQLModel, table=True):
    __tablename__ = "questions"
    __table_args__ = (UniqueConstraint("exam_id", "number", name="UQ_questions_exam_number"),)
    id: int | None = Field(default=None, primary_key=True)
    exam_id: int = Field(foreign_key="exams.id", ondelete="CASCADE")
    passage_id: int | None = Field(default=None, foreign_key="passages.id")
    part: int
    number: int
    content: str | None = Field(default=None, sa_type=UnicodeText)  # type: ignore
    correct_label: str = Field(max_length=1)
    hint: str | None = Field(default=None, sa_type=UnicodeText)  # type: ignore
    allow_shuffle_question: bool = False
    allow_shuffle_options: bool = False


class Option(SQLModel, table=True):
    __tablename__ = "options"
    __table_args__ = (UniqueConstraint("question_id", "label", name="UQ_options_question_label"),)
    id: int | None = Field(default=None, primary_key=True)
    question_id: int = Field(foreign_key="questions.id", ondelete="CASCADE")
    label: str = Field(max_length=1)
    content: str = Field(sa_type=Unicode(1000))  # type: ignore


class Attempt(SQLModel, table=True):
    __tablename__ = "attempts"
    id: int | None = Field(default=None, primary_key=True)
    exam_id: int = Field(foreign_key="exams.id")
    student_code: str = Field(sa_type=Unicode(50))  # type: ignore
    started_at: NaiveDatetime = Field(default_factory=utcnow)
    submitted_at: NaiveDatetime | None = None
    auto_submitted: bool = False
    correct_count: int | None = None
    wrong_count: int | None = None
    skipped_count: int | None = None


class Answer(SQLModel, table=True):
    __tablename__ = "answers"
    __table_args__ = (UniqueConstraint("attempt_id", "question_id", name="UQ_answers_attempt_question"),)
    id: int | None = Field(default=None, primary_key=True)
    attempt_id: int = Field(foreign_key="attempts.id", ondelete="CASCADE")
    question_id: int = Field(foreign_key="questions.id")
    selected_label: str | None = Field(default=None, max_length=1)
    is_correct: bool | None = None


# Generic message
class Message(SQLModel):
    message: str


# JSON payload containing access token
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)
