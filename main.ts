// Bulk IBAN checksum validator: raw bytes only, no per-line strings, regex or BigInt.
// The rearranged IBAN is the body (chars 4..) followed by the first 4 chars, which
// always expand to exactly 6 decimal digits; 10^6 mod 97 = 27, so the body can stream
// left-to-right and the final remainder is ((bodyRem % 97) * 27 + head) % 97.
// A line is abandoned at its first defect (the line end is already known), and the
// running remainder is reduced mod 97 only past 9e13 (exact in float64: the next
// step stays below 2^53), so divisions are rare.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// VAL[b]: digit 0-9, letter 10-35 (either case), 200 for anything else.
// MUL[b]: decimal digits the character expands to (10 or 100 as a multiplier).
const VAL = new Uint8Array(256).fill(200);
const MUL = new Uint8Array(256);
for (let i = 0; i < 10; i++) { VAL[48 + i] = i; MUL[48 + i] = 10; }
for (let i = 0; i < 26; i++) {
  VAL[65 + i] = 10 + i; VAL[97 + i] = 10 + i;
  MUL[65 + i] = 100; MUL[97 + i] = 100;
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

let cap = n + 65536;
let out = Buffer.allocUnsafe(cap);
let o = 0;
let i = 0;

while (i < n) {
  let end = buf.indexOf(10, i);
  if (end < 0) end = n;

  // Head: first 4 cleaned chars = 2 letters + 2 check digits.
  // The country code is committed only once both leading letters are seen,
  // so empty / spaces-only / single-letter lines stay XX.
  let pos = 0, c0 = 88, c1 = 88, f0 = 88, head = 0, bad = false, j = i;
  for (; j < end && pos < 4; j++) {
    const b = buf[j];
    if (b === 32) continue;
    const v = VAL[b];
    if (pos < 2) {
      if (v < 10 || v === 200) { bad = true; c0 = 88; c1 = 88; break; }
      if (pos === 0) { f0 = v + 55; head = v; }
      else { c0 = f0; c1 = v + 55; head = head * 100 + v; }
    } else {
      if (v > 9) { bad = true; break; }
      head = head * 10 + v;
    }
    pos++;
  }

  // Body: alphanumeric, total length 15-34 means 11-30 body chars.
  let rem = 0, body = 0;
  if (!bad && pos === 4) {
    for (; j < end; j++) {
      const b = buf[j], v = VAL[b];
      if (v === 200) {
        if (b === 32) continue;
        bad = true; break;
      }
      rem = rem * MUL[b] + v;
      if (rem > 9e13) rem %= 97;
      if (++body > 30) { bad = true; break; }
    }
  } else if (pos < 2) { c0 = 88; c1 = 88; }

  if (o + 11 > cap) {
    const t = Buffer.allocUnsafe(cap * 2);
    out.copy(t, 0, 0, o);
    out = t; cap *= 2;
  }
  out[o++] = c0; out[o++] = c1; out[o++] = 32;
  if (!bad && body >= 11 && body <= 30 && ((rem % 97) * 27 + head) % 97 === 1) {
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68; // VALID
  } else {
    out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
    out[o++] = 76; out[o++] = 73; out[o++] = 68; // INVALID
  }
  out[o++] = 10;
  i = end + 1;
}

writeFileSync(outDir + '/' + (name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out'),
  out.subarray(0, o));
