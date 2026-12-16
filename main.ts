// SPDX-License-Identifier: 0BSD
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

// Bytewise log scrubber.
//
// The whole log is handled as a latin1 string, so each character is one
// input byte. Every pattern in the brief is pure ASCII and none of them
// uses the u flag, so bytes >= 0x80 (the bytes of multi-byte UTF-8
// characters) can never take part in a match and pass through untouched;
// writing the result back as latin1 reproduces every unmatched byte
// exactly, CRLF and a missing final newline included. That avoids a
// UTF-8 decode/encode round trip over the whole file.
//
// Keys and cards are single regex replaces. Emails are done by hand,
// anchored on '@', because the email regex is by far the slowest of the
// three on real logs: it retries its local part at almost every word
// character. The hand-rolled pass below finds exactly the matches of
// /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g:
//   * For a given '@', a match using it must start at the beginning of
//     the run of local-part characters right before the '@' (or at the
//     resume point after the previous match, if that is later): any
//     later start has the same domain, so if the earliest start fails,
//     every start for this '@' fails, and if it succeeds it is the
//     leftmost match.
//   * The domain part is greedy with backtracking, which amounts to
//     taking the maximal run of domain characters after the '@' and
//     choosing the rightmost '.' in it that is followed by at least two
//     letters; the match then ends after the maximal run of letters
//     following that dot.
//   * After a match, searching resumes right after it, so matches never
//     overlap, exactly as with replace and the g flag.

const LOCAL = new Uint8Array(256);
const DOMAIN = new Uint8Array(256);
const LETTER = new Uint8Array(256);
for (let c = 0; c < 256; c++) {
  const alnum =
    (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  LETTER[c] = (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ? 1 : 0;
  LOCAL[c] = alnum || c === 46 || c === 95 || c === 37 || c === 43 || c === 45 ? 1 : 0;
  DOMAIN[c] = alnum || c === 46 || c === 45 ? 1 : 0;
}

function scrubEmails(s) {
  // Intent: only the neighbourhood of each '@' is ever inspected, and the
  // result is built by concatenation (a rope V8 flattens once, at write
  // time) rather than by joining an array of slices.
  const n = s.length;
  let out = '';
  let last = 0;
  let resume = 0;
  for (let at = s.indexOf('@'); at !== -1; at = s.indexOf('@', at + 1)) {
    let start = at;
    while (start > resume && LOCAL[s.charCodeAt(start - 1)]) start--;
    if (start === at) continue;
    let runEnd = at + 1;
    while (runEnd < n && DOMAIN[s.charCodeAt(runEnd)]) runEnd++;
    let end = -1;
    for (let dot = runEnd - 1; dot > at + 1; dot--) {
      if (s.charCodeAt(dot) !== 46) continue;
      let l = dot + 1;
      while (l < runEnd && LETTER[s.charCodeAt(l)]) l++;
      if (l - dot >= 3) {
        end = l;
        break;
      }
    }
    if (end === -1) continue;
    out += s.slice(last, start) + '[EMAIL]';
    last = end;
    resume = end;
    at = end - 1;
  }
  return last === 0 ? s : out + s.slice(last);
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];

let text = readFileSync(inDir + '/' + name, 'latin1');
text = text.replace(/(?:sk|pk|mfk)_[-\w]{12,}/g, '[KEY]');
text = scrubEmails(text);
// [0-9] spelled out digit by digit measured faster than \d{4} groups.
text = text.replace(
  /\b[0-9][0-9][0-9][0-9][- ]?[0-9][0-9][0-9][0-9][- ]?[0-9][0-9][0-9][0-9][- ]?[0-9][0-9][0-9][0-9]\b/g,
  '[CARD]',
);

const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
try {
  writeFileSync(outDir + '/' + outName, text, 'latin1');
} catch {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outDir + '/' + outName, text, 'latin1');
}
