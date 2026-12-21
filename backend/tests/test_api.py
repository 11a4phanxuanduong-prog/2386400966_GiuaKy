from io import BytesIO
from pathlib import Path

import pytest
from docx import Document
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.api.deps import get_current_user, get_db
from app.main import app

SAMPLE = Path(__file__).parents[2] / "docs" / "TOEIC_Sample_2386400966.docx"
T = "[2386400966_"


@pytest.fixture()
def client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    SQLModel.metadata.create_all(engine)

    def override():
        with Session(engine) as s:
            yield s

    app.dependency_overrides[get_db] = override
    app.dependency_overrides[get_current_user] = lambda: object()  # gia lap giang vien da dang nhap
    yield TestClient(app)
    app.dependency_overrides.clear()


def docx_bytes(lines: list[str]) -> bytes:
    d = Document()
    for line in lines:
        d.add_paragraph(line)
    b = BytesIO()
    d.save(b)
    return b.getvalue()


def upload(client, data: bytes):
    return client.post("/api/v1/exams/import", files={"file": ("t.docx", data)})


def test_bad_file_saves_nothing(client):
    bad = docx_bytes([f"{T}EXAM] X", f"{T}PART] 5", f"{T}Q] 101. a ------ b", f"{T}OPT_A] a", f"{T}OPT_B] b",
                      f"{T}OPT_C] c",  # thieu D va ANS
                      f"{T}Q] 103. skipped 102", f"{T}OPT_A] a", f"{T}OPT_B] b", f"{T}OPT_C] c", f"{T}OPT_D] d",
                      f"{T}ANS] A"])
    r = upload(client, bad)
    assert r.status_code == 422
    msgs = " ".join(e["message"] for e in r.json()["detail"]["errors"])
    assert "Thiếu phương án" in msgs and "Thiếu thẻ [ANS]" in msgs and "Sai số thứ tự" in msgs
    assert client.get("/api/v1/exams").json() == []


def test_full_flow(client):
    r = upload(client, SAMPLE.read_bytes())
    assert r.status_code == 201
    eid = r.json()["id"]
    assert client.get("/api/v1/student/exams").json() == []  # chua xuat ban
    detail = client.get(f"/api/v1/exams/{eid}").json()
    q1 = detail["questions"][0]
    client.patch(f"/api/v1/exams/questions/{q1['id']}", json={"content": "Edited ------ text", "correct_label": "B"})
    assert client.get(f"/api/v1/exams/{eid}").json()["questions"][0]["correct_label"] == "B"
    assert client.post(f"/api/v1/exams/{eid}/publish").json()["status"] == 1

    sv = client.get(f"/api/v1/student/exams/{eid}").json()
    assert "correct_label" not in sv["questions"][0]
    att = client.post(f"/api/v1/student/exams/{eid}/start", json={"student_code": "2386400966"}).json()
    ans = [{"question_id": q["id"], "label": "A"} for q in sv["questions"][1:]]  # bo qua cau 1
    res = client.post(f"/api/v1/student/attempts/{att['attempt_id']}/submit", json={"answers": ans}).json()
    assert (res["correct"], res["wrong"], res["skipped"]) == (2, 0, 1) and res["score"] == 10

    ov = client.get("/api/v1/stats/overview").json()
    assert ov["total_attempts"] == 1 and ov["top_missed"][0]["number"] == 101
    st = client.get(f"/api/v1/stats/exams/{eid}").json()
    assert st["attempts"] == 1 and st["avg_score"] == 10
