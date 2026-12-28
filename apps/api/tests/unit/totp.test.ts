import { describe, expect, test } from 'vitest';
import { fromBase32, toBase32 } from '../../src/utils/base32.ts';
import { codeAt, createSecret, matchingStep } from '../../src/utils/totp.ts';

/** Khóa `12345678901234567890` trong phụ lục B của RFC 6238. */
const SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
const STEP_MS = 30_000;

test.each([
  ['', ''],
  ['f', 'MY'],
  ['fo', 'MZXQ'],
  ['foo', 'MZXW6'],
  ['foob', 'MZXW6YQ'],
  ['fooba', 'MZXW6YTB'],
  ['foobar', 'MZXW6YTBOI'],
])('base32 đúng mẫu RFC 4648: "%s"', (text, encoded) => {
  expect(toBase32(Buffer.from(text))).toBe(encoded);
  expect(fromBase32(encoded).toString()).toBe(text);
});

test.each([
  [59, '287082'],
  [1_111_111_109, '081804'],
  [1_111_111_111, '050471'],
  [1_234_567_890, '005924'],
  [2_000_000_000, '279037'],
  [20_000_000_000, '353130'],
])('mã ở giây %i đúng mẫu RFC 6238', (seconds, code) => {
  expect(codeAt(SECRET, Math.floor(seconds / 30))).toBe(code);
});

describe('so mã', () => {
  const now = new Date('2026-12-29T02:00:10.000Z');
  const step = Math.floor(now.getTime() / STEP_MS);

  test.each([-1, 0, 1])('nhận mã lệch %i bước, và nói đúng là bước nào', (offset) => {
    expect(matchingStep(SECRET, codeAt(SECRET, step + offset), now)).toBe(step + offset);
  });

  test.each([-2, 2])('không nhận mã lệch %i bước', (offset) => {
    expect(matchingStep(SECRET, codeAt(SECRET, step + offset), now)).toBeNull();
  });
});

test('mỗi khóa là 160 bit ngẫu nhiên', () => {
  const secrets = Array.from({ length: 50 }, createSecret);
  expect(new Set(secrets).size).toBe(50);
  for (const secret of secrets) {
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(fromBase32(secret)).toHaveLength(20);
  }
});
