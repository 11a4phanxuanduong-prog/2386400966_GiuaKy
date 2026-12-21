from pathlib import Path

from app.parser import parse_docx

SAMPLE = Path(__file__).parents[2] / "docs" / "TOEIC_Sample_2386400966.docx"


def test_sample_is_valid():
    parsed, errors = parse_docx(SAMPLE.read_bytes())
    assert errors == [] and parsed is not None
    assert [q.number for q in parsed.questions] == [101, 131, 132]
    assert all(q.answer == "A" for q in parsed.questions)
