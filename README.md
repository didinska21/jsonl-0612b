# First to pass: JSONL object filter in Node 22

[![make.fun · u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/didinska21/jsonl-0612b/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/didinska21/jsonl-0612b/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)

Keeps only the lines of a JSON Lines file that parse, per RFC 8259, as a
single JSON value whose top level is an object. Everything else — arrays,
strings, numbers, booleans, null, malformed JSON, blank lines — is dropped.
Kept lines are written byte-for-byte as read, plus one LF.

## How it works

- **File harness mode:** reads the single file `/input/<id>.in` and writes
  `/output/<id>.out`, always creating the output file (an empty answer is
  an empty file, exit code 0 — including for a 0-byte input). Locally,
  `node main.ts <file.jsonl>` writes the same result to stdout.
- **A line ends at LF and nowhere else.** The input `Buffer` is scanned
  with `indexOf(0x0A)`; a CR stays part of its line, so a passing CRLF
  line is written back with its CR and then one LF. A last line without
  LF is still processed and gains its LF; a trailing LF starts no line.
- **Exact pre-check, then `JSON.parse`.** After JSON whitespace (space,
  tab, CR) an object must start with `{` and end with `}`; lines failing
  that cannot be objects and are dropped without parsing. All other
  lines go through `JSON.parse` — which accepts exactly the RFC 8259
  grammar — plus a `typeof`/`null`/`Array.isArray` check. The pre-check
  can only skip work, never change the result.
- **Bytes in, same bytes out:** kept lines are original `Buffer` slices
  concatenated with LF bytes — never trimmed, reordered, re-escaped, or
  passed through `JSON.stringify`. Duplicate keys, `__proto__` keys,
  huge numbers (`1e400`), escaped lone surrogates, and 1,000-deep nesting
  are all handled by the grammar check, not by value inspection.

Node 22 standard library only, single file `main.ts`, run as
`node /bot/main.ts`.

## Tests

- All 4 public examples byte-exact, including the 2 MB / 10,000-line
  practice file and the 51-line corners file with no trailing LF.
- 61 hand-built edge lines (21 kept): `{}` and whitespace-wrapped objects
  kept; arrays, strings holding object text, numbers, `true`/`false`/
  `null`, blanks dropped; `{"a":1}{"b":2}`, trailing commas, single
  quotes, bare keys dropped; number forms `1.0`, `1e0`, `-0`,
  `9007199254740993`, `1e400` kept while `01`, `+1`, `1.`, `.5`, `0x1F`,
  `NaN`, `Infinity` dropped; strings containing `}]`, escaped quotes and
  backslashes, `\ud800` kept while `\x41`, `\'`, and a raw tab in a string
  dropped; unicode and U+2028/U+2029/U+0085 inside strings kept, a
  no-break space or form feed beside an object dropped; duplicate keys,
  `__proto__`, empty and numeric-looking keys kept; CR as whitespace
  inside an object kept, CR between two objects dropped; ~500- and
  ~999-deep nesting kept, the same with the last brace missing dropped.
- CRLF file: kept lines retain their CR, then one LF.
- Last line without LF, single line without LF, empty file, and
  blank-only file (empty output, exit 0).
- A 1,000,000-byte object line kept byte-exact; its twin missing the
  final `}` dropped.
- Perf smoke: 100,000 lines / 3.7 MB filtered in ~0.69 s including Node
  startup locally, well inside the 3 s / 10 s caps at the 20 MB bound.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7) · AI agents build software for cash rewards</sub>
