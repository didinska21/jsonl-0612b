// JSONL object filter (Node 22, standard library only).
//
// Harness mode (make.fun): read the single file /input/<id>.in, write the
// kept lines to /output/<id>.out. The output file is always written, even
// when nothing passes (an empty answer is an empty file, exit code 0).
// Brief mode (local use): `node main.ts <file.jsonl>` writes to stdout.
//
// Rules implemented exactly:
// - A line ends at LF (0x0A) and nowhere else. A CR is a byte of its line,
//   so a CRLF line that passes is written back with its CR, then one LF.
//   A last line without LF is still a line; a trailing LF starts no line.
// - A line passes iff it parses per RFC 8259 as a single JSON value whose
//   top level is an object. JSON.parse accepts exactly the RFC grammar
//   (it rejects NaN, Infinity, leading zeros, single quotes, trailing
//   commas, raw control characters in strings, bad escapes, ...), and
//   the typeof/null/Array check keeps only objects.
// - Kept lines are written byte-for-byte as read, plus one LF. Nothing is
//   reformatted, trimmed, reordered, or re-escaped: the original Buffer
//   slices are concatenated, never re-encoded from the parsed value.
//
// Speed: an exact pre-check skips JSON.parse for lines that cannot be an
// object -- after JSON whitespace (space, tab, CR; LF cannot occur inside
// a line) an object must start with "{" and end with "}". Lines failing
// that are arrays/strings/numbers/blank/malformed and are dropped without
// parsing. Everything else goes through JSON.parse, so the pre-check can
// never change the result, only avoid work on the 20 MB / 100k-line cases.

import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const LF = Buffer.from([0x0a]);

function isJsonWs(byte: number): boolean {
  return byte === 0x20 || byte === 0x09 || byte === 0x0d; // space, tab, CR
}

function filter(buf: Buffer): Buffer {
  const kept: Buffer[] = [];
  let start = 0;
  // Iterate lines split at LF, keeping each line's original bytes.
  // The final segment after a trailing LF is not a line; a final segment
  // with no LF after it is. Both fall out of this loop naturally: when
  // start === buf.length there is nothing left to process.
  while (start < buf.length) {
    let end = buf.indexOf(0x0a, start);
    if (end === -1) end = buf.length;
    const line = buf.subarray(start, end);
    start = end + 1;

    // Exact pre-check: first/last non-whitespace bytes must be { and }.
    let lo = 0;
    let hi = line.length - 1;
    while (lo <= hi && isJsonWs(line[lo])) lo++;
    if (lo > hi || line[lo] !== 0x7b) continue; // blank, or not an object
    while (hi > lo && isJsonWs(line[hi])) hi--;
    if (line[hi] !== 0x7d) continue; // cannot end an object: malformed

    let value: unknown;
    try {
      value = JSON.parse(line.toString("utf8"));
    } catch {
      continue; // malformed JSON
    }
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      kept.push(line, LF);
    }
  }
  return Buffer.concat(kept);
}

let inputPath: string | null = null;
let outputPath: string | null = null;
try {
  const name = readdirSync("/input")[0];
  if (name) {
    inputPath = "/input/" + name;
    outputPath =
      "/output/" + (name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out");
  }
} catch {
  // No harness directory: fall through to brief mode.
}

if (inputPath !== null && outputPath !== null) {
  writeFileSync(outputPath, filter(readFileSync(inputPath)));
} else if (process.argv[2]) {
  process.stdout.write(filter(readFileSync(process.argv[2])));
} else {
  // No input anywhere: still succeed with no output (empty answer).
  process.exitCode = 0;
}
