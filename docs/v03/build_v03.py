"""Tao Reading_v03_2386400966.docx (co the) tu du lieu da nhap. Dap an tam thoi: A."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from docx import Document

from part5 import P5
from part6 import P6
from part7a import P7A
from part7b import P7B
from part7c import P7C
from part7d import P7D

T = "[2386400966_"
d = Document()


def tag(name, val=""):
    d.add_paragraph(f"{T}{name}] {val}".rstrip())


def question(num, text, opts, shuffle_opt):
    tag("Q", f"{num}. {text}".rstrip() if text else f"{num}.")
    for c, o in zip("ABCD", opts):
        tag(f"OPT_{c}", o)
    tag("ANS", "A")
    tag("HINT", "")
    tag("SHUFFLE_OPT", shuffle_opt)


tag("EXAM", "TOEIC Reading Test 03 (Reading v03)")
tag("PART", "5")
for n in range(101, 131):
    text, opts = P5[n]
    question(n, text, opts, "true")
    tag("SHUFFLE_Q", "true")

tag("PART", "6")
for first, last, passage, qs in P6:
    tag("GROUP", f"{first}-{last}")
    tag("PASSAGE", passage)
    tag("SHUFFLE_Q", "false")
    for n in range(first, last + 1):
        question(n, "", qs[n], "false")
    tag("ENDGROUP")

tag("PART", "7")
for first, last, passage, qs in P7A + P7B + P7C + P7D:
    tag("GROUP", f"{first}-{last}")
    tag("PASSAGE", passage)
    tag("SHUFFLE_Q", "false")
    for n, text, opts in qs:
        question(n, text, opts, "false")
    tag("ENDGROUP")

out = Path(__file__).parents[1] / "Reading_v03_2386400966.docx"
d.save(out)
print(out)
