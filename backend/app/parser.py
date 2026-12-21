"""Doc file .docx theo bo tag [2386400966_*], kiem tra loi, tra ve cau truc de thi.

Quy tac: bat ky loi nao -> khong luu gi (viec nay do tang service/route dam bao).
"""
import re
from dataclasses import dataclass, field
from io import BytesIO

from docx import Document

from app.core.config import TAG_PREFIX

TAG_RE = re.compile(rf"^\s*\[{TAG_PREFIX}_([A-Za-z_]+)\]\s*(.*)$")
NUM_RE = re.compile(r"^(\d+)\s*[.)]?\s*(.*)$", re.S)
PART_RANGE = {5: (101, 130), 6: (131, 146), 7: (147, 200)}
LABELS = "ABCD"
KNOWN = {"EXAM", "PART", "GROUP", "PASSAGE", "IMAGE", "ENDGROUP", "Q", "ANS",
         "HINT", "SHUFFLE_Q", "SHUFFLE_OPT", *(f"OPT_{c}" for c in LABELS)}

# Cac nhom kiem tra hien thi tren giao dien (id, nhan)
CHECKS = [
    ("tags", "Thẻ bắt buộc ([EXAM], [PART], [Q]...)"),
    ("numbering", "Đánh số thứ tự câu hỏi (101–200)"),
    ("options", "Đủ 4 phương án trả lời (A, B, C, D)"),
    ("answer", "Đáp án đúng ([ANS])"),
    ("shuffle", "Thẻ xáo trộn ([SHUFFLE_Q], [SHUFFLE_OPT])"),
    ("passage", "Cấu trúc đoạn văn Part 6 & Part 7"),
]


@dataclass
class PError:
    check: str
    message: str
    line: int | None = None
    question: int | None = None
    part: int | None = None

    def dict(self) -> dict:
        return self.__dict__.copy()


@dataclass
class PGroup:
    label: str = ""
    part: int = 6
    passage: str = ""
    image: str | None = None
    shuffle: bool = False
    line: int = 0
    closed: bool = False
    questions: list["PQuestion"] = field(default_factory=list)


@dataclass
class PQuestion:
    number: int
    part: int | None
    content: str
    line: int
    group: PGroup | None = None
    options: dict[str, str] = field(default_factory=dict)
    answer: str | None = None
    hint: str | None = None
    shuffle_q: bool = False
    shuffle_opt: bool = False


@dataclass
class ParsedExam:
    title: str = ""
    questions: list[PQuestion] = field(default_factory=list)
    groups: list[PGroup] = field(default_factory=list)


def _to_bool(v: str) -> bool | None:
    s = v.strip().lower()
    if s in ("true", "1", "yes", "y"):
        return True
    if s in ("false", "0", "no", "n", ""):
        return False
    return None


def read_items(data: bytes) -> list[tuple[int, str | None, str]]:
    """docx -> [(so dong, tag, noi dung)]; dong khong co the duoc noi vao the truoc."""
    doc = Document(BytesIO(data))
    items: list[list] = []
    n = 0
    for para in doc.paragraphs:
        for raw in para.text.split("\n"):
            n += 1
            text = raw.strip()
            if not text:
                continue
            m = TAG_RE.match(text)
            if m:
                items.append([n, m.group(1).upper(), m.group(2).strip()])
            elif items:
                items[-1][2] = (items[-1][2] + "\n" + text).strip()
    return [tuple(i) for i in items]  # type: ignore[misc]


def parse_docx(data: bytes) -> tuple[ParsedExam | None, list[PError]]:
    try:
        items = read_items(data)
    except Exception:
        return None, [PError("tags", "Không đọc được file: không phải .docx hợp lệ.")]
    return parse_items(items)


def parse_items(items) -> tuple[ParsedExam | None, list[PError]]:
    ex = ParsedExam()
    errs: list[PError] = []
    part: int | None = None
    group: PGroup | None = None
    q: PQuestion | None = None
    expected = 101
    seen_exam = False

    def err(check, msg, line=None, qq: PQuestion | None = None):
        errs.append(PError(check, msg, line, qq.number if qq else None, qq.part if qq else part))

    def finish_q() -> None:
        nonlocal q
        if q is None:
            return
        miss = [c for c in LABELS if not q.options.get(c)]
        if miss:
            found = ", ".join(c for c in LABELS if q.options.get(c))
            err("options", f"Thiếu phương án trả lời ({', '.join(miss)}). Chỉ tìm thấy {len(LABELS) - len(miss)} lựa chọn ({found}).", q.line, q)
        if q.answer is None:
            err("answer", "Thiếu thẻ [ANS] (đáp án đúng).", q.line, q)
        if q.part != 6 and not q.content:
            err("tags", "Câu hỏi không có nội dung.", q.line, q)
        q = None

    for line, tag, value in items:
        if tag not in KNOWN:
            err("tags", f"Thẻ không hợp lệ: [{TAG_PREFIX}_{tag}].", line, q)
            continue

        if tag == "EXAM":
            if seen_exam:
                err("tags", "Thẻ [EXAM] xuất hiện nhiều lần.", line)
            seen_exam = True
            ex.title = value
            if not value:
                err("tags", "Thẻ [EXAM] bị bỏ trống tên đề.", line)
        elif tag == "PART":
            finish_q()
            if group and not group.closed:
                err("passage", "Đoạn văn chưa đóng bằng [ENDGROUP] trước khi sang Part mới.", group.line)
                group = None
            part = int(value) if value.strip() in ("5", "6", "7") else None
            if part is None:
                err("tags", "Thẻ [PART] phải là 5, 6 hoặc 7.", line)
            else:
                expected = PART_RANGE[part][0]  # moi Part danh so lai tu dau khoang cua no
        elif tag == "GROUP":
            finish_q()
            if part not in (6, 7):
                err("passage", "Thẻ [GROUP] chỉ dùng trong Part 6 và Part 7.", line)
            if group and not group.closed:
                err("passage", "Đoạn văn trước chưa đóng bằng [ENDGROUP].", group.line)
            group = PGroup(label=value, part=part or 6, line=line)
            ex.groups.append(group)
        elif tag in ("PASSAGE", "IMAGE"):
            if group is None or group.closed:
                err("passage", f"Thẻ [{tag}] nằm ngoài đoạn văn [GROUP]...[ENDGROUP].", line)
            elif tag == "PASSAGE":
                group.passage = value
            else:
                group.image = value
        elif tag == "ENDGROUP":
            finish_q()
            if group is None or group.closed:
                err("passage", "Thẻ [ENDGROUP] không có [GROUP] tương ứng.", line)
            else:
                if not group.passage and not group.image:
                    err("passage", "Đoạn văn không có [PASSAGE] hoặc [IMAGE].", group.line)
                if not group.questions:
                    err("passage", "Đoạn văn không có câu hỏi nào.", group.line)
                group.closed = True
                group = None
        elif tag == "Q":
            finish_q()
            m = NUM_RE.match(value)
            if not m:
                err("numbering", "Thẻ [Q] phải bắt đầu bằng số thứ tự câu (vd: 101.).", line)
                continue
            num = int(m.group(1))
            q = PQuestion(num, part, m.group(2).strip(), line)
            if part is None:
                err("tags", "Câu hỏi xuất hiện trước thẻ [PART].", line, q)
            elif not PART_RANGE[part][0] <= num <= PART_RANGE[part][1]:
                lo, hi = PART_RANGE[part]
                err("numbering", f"Số câu không thuộc Part {part} ({lo}–{hi}).", line, q)
            if num != expected:
                err("numbering", f"Sai số thứ tự: cần câu {expected}, tìm thấy {num}.", line, q)
            expected = num + 1
            if part in (6, 7):
                if group is None or group.closed:
                    err("passage", "Câu hỏi nằm ngoài đoạn văn [GROUP]...[ENDGROUP].", line, q)
                else:
                    q.group = group
                    group.questions.append(q)
            elif part == 5 and group is not None and not group.closed:
                err("passage", "Câu Part 5 không được nằm trong [GROUP].", line, q)
            ex.questions.append(q)
        elif tag.startswith("OPT_"):
            if q is None:
                err("options", f"Thẻ [{tag}] nằm ngoài câu hỏi.", line)
                continue
            label = tag[-1]
            if label in q.options:
                err("options", f"Phương án {label} bị lặp.", line, q)
            elif not value:
                err("options", f"Phương án {label} bị bỏ trống.", line, q)
            q.options[label] = value
        elif tag == "ANS":
            if q is None:
                err("answer", "Thẻ [ANS] nằm ngoài câu hỏi.", line)
            elif q.answer is not None:
                err("answer", "Câu có nhiều hơn một thẻ [ANS].", line, q)
            elif value.strip().upper() not in tuple(LABELS):
                err("answer", "Thẻ [ANS] bị bỏ trống hoặc sai định dạng ký tự (A/B/C/D).", line, q)
                q.answer = ""  # tranh bao them loi 'thieu ANS'
            else:
                q.answer = value.strip().upper()
        elif tag == "HINT":
            if q is None:
                err("tags", "Thẻ [HINT] nằm ngoài câu hỏi.", line)
            else:
                q.hint = value or None
        elif tag in ("SHUFFLE_Q", "SHUFFLE_OPT"):
            flag = _to_bool(value)
            if flag is None:
                err("shuffle", f"Thẻ [{tag}] chỉ nhận true/false.", line, q)
            elif tag == "SHUFFLE_OPT":
                if q is None:
                    err("shuffle", "Thẻ [SHUFFLE_OPT] nằm ngoài câu hỏi.", line)
                else:
                    q.shuffle_opt = flag
            elif q is None and group is not None and not group.closed:
                group.shuffle = flag  # truoc cau dau tien: ap dung cho ca nhom
            elif q is not None:
                q.shuffle_q = flag
            else:
                err("shuffle", "Thẻ [SHUFFLE_Q] nằm ngoài câu hỏi/đoạn văn.", line)

    finish_q()
    if group is not None and not group.closed:
        err("passage", "Đoạn văn chưa đóng bằng [ENDGROUP].", group.line)
    if not seen_exam:
        err("tags", "Thiếu thẻ [EXAM] (tên đề thi).")
    if not ex.questions:
        err("tags", "File không có câu hỏi nào ([Q]).")
    if errs:
        return None, errs
    return ex, []


def summarize(errors: list[PError]) -> list[dict]:
    return [
        {"id": cid, "label": label, "errors": sum(e.check == cid for e in errors)}
        for cid, label in CHECKS
    ]
