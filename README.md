[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/aurorabelle788/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9-v1/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/aurorabelle788/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9-v1/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
# Fastest Bulk IBAN Checksum Validator in Node


Entry for the make.fun bounty: https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9

Repository: https://github.com/aurorabelle788/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9-v1

## Approach

`main.ts` (plain JavaScript, Node.js 22 standard library only) reads the single
input file from `$MAKEFUN_INPUT_DIR` (falling back to `/input`) in one
`readFileSync`, then makes a single pass over the raw bytes — no per-line
strings, no regex, no BigInt.

- Spaces are skipped and `a-z` is folded to upper case as bytes stream by.
- The first two cleaned characters decide the country code: both must be
  ASCII letters, otherwise the answer is `XX INVALID` (this also covers empty
  lines, spaces-only lines, and a lone single letter).
- Validity is exactly the brief's rule: 15–34 cleaned characters,
  `^[A-Z]{2}\d{2}[A-Z0-9]+$`, and the rearranged number (first 4 characters
  moved to the end, letters expanded A=10 … Z=35) congruent to 1 mod 97.
  No country list or per-country lengths are checked.
- The rearranged number is the body (characters 4…) followed by the first
  4 characters, which always expand to exactly 6 decimal digits. Since
  10^6 mod 97 = 27, the body can stream left-to-right and the final remainder
  is `(bodyRem * 27 + head) % 97`, where `head` is the first 4 characters'
  numeric value mod 97.
- The running remainder is reduced mod 97 only when it grows past 9·10^13
  (still exact in float64), so divisions are rare. Two 256-entry lookup
  tables give each byte's numeric value and decimal multiplier; a line is
  abandoned at its first defect, since its end is already known.
- Answers are written as bytes into a preallocated buffer and flushed with a
  single `writeFileSync` to `$MAKEFUN_OUTPUT_DIR` (falling back to `/output`).
  `package.json` pins `"type": "module"` so Node does not reparse `main.ts`.

## Verification

All three public examples (`ex1-brief`, `ex2-edges`, `p1-practice`, ~95k
lines) match the reference outputs byte-for-byte, plus hand-checked edge
cases: invalid lengths, lower/mixed case, embedded spaces, bad checksums,
empty and spaces-only lines, non-ASCII letters, and punctuation.
