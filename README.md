# bytewise-log-scrub

[![make.fun · u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/tukangfitnah/bytewise-log-scrub/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/tukangfitnah/bytewise-log-scrub/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Entry for the make.fun "Fastest Log Secret Redactor: Mask PII & Keys" bounty.

`main.ts` (run as `node main.ts`, Node.js standard library only) reads the
single log file in the input directory and writes the sanitized log to the
output directory, replacing API keys with `[KEY]`, email addresses with
`[EMAIL]`, and 16-digit card sequences with `[CARD]`, in that order, leaving
every other byte untouched.

Approach: the log is processed as a latin1 (byte-per-character) string, since
all three patterns are pure ASCII — non-ASCII bytes can never match and pass
through exactly, with no UTF-8 decode/encode round trip. Keys and cards are
single regex replaces (the card pattern is unrolled digit by digit, which
V8's regex engine runs faster than counted repetitions). The email pass is
hand-rolled and anchored on `@` occurrences instead of using the email
regex, which retries its local part at nearly every word character and
dominates the runtime on large logs; the anchored scan reproduces the
regex's leftmost-match, greedy-domain semantics exactly.
