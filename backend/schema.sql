BEGIN TRANSACTION;

CREATE TABLE alembic_version (
    version_num VARCHAR(32) NOT NULL, 
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

GO

-- Running upgrade  -> 0001

CREATE TABLE exams (
    id INTEGER NOT NULL IDENTITY, 
    title NVARCHAR(200) NOT NULL, 
    duration_minutes INTEGER NOT NULL, 
    total_questions INTEGER NOT NULL, 
    status INTEGER NOT NULL, 
    published_at DATETIME NULL, 
    created_at DATETIME NOT NULL, 
    PRIMARY KEY (id)
);

GO

CREATE TABLE [user] (
    email VARCHAR(255) NOT NULL, 
    is_active BIT NOT NULL, 
    is_superuser BIT NOT NULL, 
    full_name NVARCHAR(255) NULL, 
    id UNIQUEIDENTIFIER NOT NULL, 
    hashed_password VARCHAR(max) NOT NULL, 
    created_at DATETIMEOFFSET NULL, 
    PRIMARY KEY (id)
);

GO

CREATE UNIQUE INDEX ix_user_email ON [user] (email);

GO

CREATE TABLE attempts (
    id INTEGER NOT NULL IDENTITY, 
    exam_id INTEGER NOT NULL, 
    student_code NVARCHAR(50) NOT NULL, 
    started_at DATETIME NOT NULL, 
    submitted_at DATETIME NULL, 
    auto_submitted BIT NOT NULL, 
    correct_count INTEGER NULL, 
    wrong_count INTEGER NULL, 
    skipped_count INTEGER NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(exam_id) REFERENCES exams (id)
);

GO

CREATE TABLE passages (
    id INTEGER NOT NULL IDENTITY, 
    exam_id INTEGER NOT NULL, 
    part INTEGER NOT NULL, 
    sort_order INTEGER NOT NULL, 
    content NTEXT NULL, 
    image_url NVARCHAR(500) NULL, 
    allow_shuffle_questions BIT NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(exam_id) REFERENCES exams (id) ON DELETE CASCADE
);

GO

CREATE TABLE questions (
    id INTEGER NOT NULL IDENTITY, 
    exam_id INTEGER NOT NULL, 
    passage_id INTEGER NULL, 
    part INTEGER NOT NULL, 
    number INTEGER NOT NULL, 
    content NTEXT NULL, 
    correct_label VARCHAR(1) NOT NULL, 
    hint NTEXT NULL, 
    allow_shuffle_question BIT NOT NULL, 
    allow_shuffle_options BIT NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(exam_id) REFERENCES exams (id) ON DELETE CASCADE, 
    FOREIGN KEY(passage_id) REFERENCES passages (id), 
    CONSTRAINT [UQ_questions_exam_number] UNIQUE (exam_id, number)
);

GO

CREATE TABLE answers (
    id INTEGER NOT NULL IDENTITY, 
    attempt_id INTEGER NOT NULL, 
    question_id INTEGER NOT NULL, 
    selected_label VARCHAR(1) NULL, 
    is_correct BIT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(attempt_id) REFERENCES attempts (id) ON DELETE CASCADE, 
    FOREIGN KEY(question_id) REFERENCES questions (id), 
    CONSTRAINT [UQ_answers_attempt_question] UNIQUE (attempt_id, question_id)
);

GO

CREATE TABLE options (
    id INTEGER NOT NULL IDENTITY, 
    question_id INTEGER NOT NULL, 
    label VARCHAR(1) NOT NULL, 
    content NVARCHAR(1000) NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(question_id) REFERENCES questions (id) ON DELETE CASCADE, 
    CONSTRAINT [UQ_options_question_label] UNIQUE (question_id, label)
);

GO

INSERT INTO alembic_version (version_num) OUTPUT inserted.version_num VALUES ('0001');

GO

COMMIT;

GO

