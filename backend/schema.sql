-- SQL Server schema: TOEIC Reading (MSSV 2386400966)
IF DB_ID(N'ToeicReading') IS NULL CREATE DATABASE ToeicReading;
GO
USE ToeicReading;
GO

CREATE TABLE exams (
    id               INT IDENTITY(1,1) PRIMARY KEY,
    title            NVARCHAR(200) NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 75,
    total_questions  INT NOT NULL DEFAULT 0,
    status           TINYINT NOT NULL DEFAULT 0,   -- 0=DRAFT, 1=PUBLISHED, 2=CLOSED
    published_at     DATETIME2 NULL,
    created_at       DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_exams_status CHECK (status IN (0,1,2))
);

-- Part 6/7 reading group (Part 5 questions have passage_id = NULL)
CREATE TABLE passages (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    exam_id             INT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    part                TINYINT NOT NULL CHECK (part IN (6,7)),
    sort_order          INT NOT NULL,
    content             NVARCHAR(MAX) NULL,
    image_url           NVARCHAR(500) NULL,
    allow_shuffle_questions BIT NOT NULL DEFAULT 0
);

CREATE TABLE questions (
    id                      INT IDENTITY(1,1) PRIMARY KEY,
    exam_id                 INT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    passage_id              INT NULL REFERENCES passages(id),
    part                    TINYINT NOT NULL CHECK (part IN (5,6,7)),
    number                  INT NOT NULL,          -- 101..200
    content                 NVARCHAR(MAX) NULL,    -- NULL allowed for Part 6
    correct_label           CHAR(1) NOT NULL CHECK (correct_label IN ('A','B','C','D')),
    hint                    NVARCHAR(MAX) NULL,
    allow_shuffle_question  BIT NOT NULL DEFAULT 0,
    allow_shuffle_options   BIT NOT NULL DEFAULT 0,
    CONSTRAINT UQ_questions_exam_number UNIQUE (exam_id, number)
);

CREATE TABLE options (
    id           INT IDENTITY(1,1) PRIMARY KEY,
    question_id  INT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    label        CHAR(1) NOT NULL CHECK (label IN ('A','B','C','D')),
    content      NVARCHAR(1000) NOT NULL,
    CONSTRAINT UQ_options_question_label UNIQUE (question_id, label)
);

CREATE TABLE attempts (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    exam_id       INT NOT NULL REFERENCES exams(id),
    student_code  NVARCHAR(50) NOT NULL,
    started_at    DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    submitted_at  DATETIME2 NULL,
    auto_submitted BIT NOT NULL DEFAULT 0,        -- 1 = timed out
    correct_count INT NULL,
    wrong_count   INT NULL,
    skipped_count INT NULL
);

CREATE TABLE answers (
    id           INT IDENTITY(1,1) PRIMARY KEY,
    attempt_id   INT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
    question_id  INT NOT NULL REFERENCES questions(id),
    selected_label CHAR(1) NULL CHECK (selected_label IN ('A','B','C','D')),  -- NULL = skipped
    is_correct   BIT NULL,
    CONSTRAINT UQ_answers_attempt_question UNIQUE (attempt_id, question_id)
);

CREATE INDEX IX_questions_exam   ON questions(exam_id, number);
CREATE INDEX IX_passages_exam    ON passages(exam_id, sort_order);
CREATE INDEX IX_attempts_exam    ON attempts(exam_id);
CREATE INDEX IX_answers_question ON answers(question_id, is_correct);
GO
