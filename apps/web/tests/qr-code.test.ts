import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { qrMatrix } from '../src/features/account/qr-code.ts';

const URI = `otpauth://totp/HieuTran.in?secret=${'GEZDGNBVGY3TQOJQ'.repeat(2)}&issuer=HieuTran.in`;
const SIZE = 37;

test('mã QR phiên bản 5, có đủ ba ô định vị ở ba góc', () => {
  const matrix = qrMatrix(URI);
  expect(matrix).toHaveLength(SIZE);
  for (const row of matrix) expect(row).toHaveLength(SIZE);
  const finder = ['1111111', '1000001', '1011101', '1011101', '1011101', '1000001', '1111111'];
  const cornerAt = (top: number, left: number) =>
    matrix.slice(top, top + 7).map((row) =>
      row
        .slice(left, left + 7)
        .map(Number)
        .join(''),
    );
  expect(cornerAt(0, 0)).toEqual(finder);
  expect(cornerAt(0, SIZE - 7)).toEqual(finder);
  expect(cornerAt(SIZE - 7, 0)).toEqual(finder);
});

/** Đã giải mã bằng OpenCV ngày 29/12/2026 và ra đúng `URI`. Đổi cách vẽ thì phải giải mã lại rồi mới sửa số này. */
test('từng ô giống hệt mã đã được một bộ đọc độc lập giải đúng', () => {
  const cells = qrMatrix(URI)
    .map((row) => row.map(Number).join(''))
    .join('');
  expect(createHash('sha256').update(cells).digest('hex')).toBe(
    'dd9057ae41230124d562b597767e4fbb020ce26a686e467089caa73479308f14',
  );
});

test('chữ dài quá sức chứa thì báo lỗi, không vẽ ra mã hỏng', () => {
  expect(() => qrMatrix('x'.repeat(107))).toThrow();
  expect(() => qrMatrix('x'.repeat(106))).not.toThrow();
});
