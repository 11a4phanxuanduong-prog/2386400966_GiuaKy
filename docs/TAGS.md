# Tag set (MSSV 2386400966). Each tag on its own line start; content follows the tag on the same line or next lines until the next tag.

| Tag | Meaning |
|---|---|
| [2386400966_EXAM] | Exam title |
| [2386400966_PART] | Part number (5, 6 or 7); starts a section |
| [2386400966_GROUP] | Start Part 6/7 passage group |
| [2386400966_PASSAGE] | Passage text (may span lines); optional [2386400966_IMAGE] path/url |
| [2386400966_SHUFFLE_Q] | true/false: allow shuffling questions (on a GROUP: questions inside it) |
| [2386400966_ENDGROUP] | End of passage group |
| [2386400966_Q] | Question: `[2386400966_Q] 101. text` (Part 6: number only) |
| [2386400966_OPT_A] .. [2386400966_OPT_D] | The 4 options |
| [2386400966_ANS] | Correct answer: A/B/C/D |
| [2386400966_HINT] | Answer hint |
| [2386400966_SHUFFLE_OPT] | true/false: allow shuffling options |

Order per question: Q, OPT_A..D, ANS, HINT, SHUFFLE_Q, SHUFFLE_OPT. Errors (missing tag/answer, wrong numbering) reject whole file.
