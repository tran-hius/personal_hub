import { errorCorrection } from './reed-solomon.ts';

/**
 * Vẽ mã QR cho đúng một việc: địa chỉ `otpauth://` khoảng 80 ký tự. Vì vậy chỉ có một cỡ cố định là phiên bản 5,
 * mức sửa lỗi L, kiểu mặt nạ 0. Khóa bí mật nhờ thế không phải đưa cho dịch vụ vẽ mã QR nào.
 */
const SIZE = 37;
const DATA_BYTES = 108;
const CHECK_BYTES = 26;
/** 12 bit đầu dùng để ghi kiểu dữ liệu và độ dài. */
const MAX_TEXT_BYTES = 106;
/** Tâm của ô căn chỉnh duy nhất ở phiên bản 5. */
const ALIGNMENT_CENTER = 30;
/** Mức L và mặt nạ 0, đã kèm bit kiểm tra, theo bảng C.1 của ISO/IEC 18004. */
const FORMAT_BITS = '111011111000100';

/** `null` là ô còn trống, dành cho dữ liệu. */
type Grid = (boolean | null)[][];

const bitsOf = (value: number, length: number) => value.toString(2).padStart(length, '0');

function dataBytes(text: string): number[] {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > MAX_TEXT_BYTES) throw new Error('Nội dung quá dài cho mã QR này');
  const body = bytes.map((byte) => bitsOf(byte, 8)).join('');
  const bits = `0100${bitsOf(bytes.length, 8)}${body}0000`;
  const used = (bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2));
  const padding = Array.from({ length: DATA_BYTES - used.length }, (_, index) =>
    index % 2 === 0 ? 0xec : 0x11,
  );
  return [...used, ...padding];
}

/** Hình vuông lồng nhau quanh một tâm: `isDark` nhận khoảng cách tới tâm. Phần ra ngoài lề thì bỏ qua. */
function drawSquare(
  grid: Grid,
  { center: [row, column], radius }: { center: [number, number]; radius: number },
  isDark: (distance: number) => boolean,
): void {
  for (let y = -radius; y <= radius; y++)
    for (let x = -radius; x <= radius; x++) {
      const line = grid[row + y];
      if (line?.[column + x] !== undefined)
        line[column + x] = isDark(Math.max(Math.abs(x), Math.abs(y)));
    }
}

function drawPatterns(grid: Grid): void {
  const set = (row: number, column: number, isDark: boolean) => {
    const line = grid[row];
    if (line) line[column] = isDark;
  };
  for (let index = 0; index < SIZE; index++) {
    set(6, index, index % 2 === 0);
    set(index, 6, index % 2 === 0);
  }
  const far = SIZE - 4;
  for (const center of [
    [3, 3],
    [3, far],
    [far, 3],
  ] as [number, number][])
    drawSquare(grid, { center, radius: 4 }, (distance) => distance < 2 || distance === 3);
  drawSquare(
    grid,
    { center: [ALIGNMENT_CENTER, ALIGNMENT_CENTER], radius: 2 },
    (distance) => distance !== 1,
  );

  [...FORMAT_BITS].forEach((bit, index) => {
    const isDark = bit === '1';
    if (index < 6) set(8, index, isDark);
    else if (index < 8) set(8, index + 1, isDark);
    else if (index === 8) set(7, 8, isDark);
    else set(14 - index, 8, isDark);
    if (index < 7) set(SIZE - 1 - index, 8, isDark);
    else set(8, SIZE - 15 + index, isDark);
  });
  set(SIZE - 8, 8, true);
}

/** Thứ tự đặt dữ liệu: từng cặp cột từ phải sang trái, lên rồi xuống, bỏ qua cột 6. */
function* dataPath(): Generator<[number, number]> {
  let isUpward = true;
  for (let right = SIZE - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let index = 0; index < SIZE; index++) {
      const row = isUpward ? SIZE - 1 - index : index;
      yield [row, right];
      yield [row, right - 1];
    }
    isUpward = !isUpward;
  }
}

/** Mỗi hàng là một mảng ô, `true` là ô đậm. Chưa có viền trắng xung quanh. */
export function qrMatrix(text: string): boolean[][] {
  const grid: Grid = Array.from({ length: SIZE }, () => Array<boolean | null>(SIZE).fill(null));
  drawPatterns(grid);
  const data = dataBytes(text);
  const bits = [...data, ...errorCorrection(data, CHECK_BYTES)]
    .map((byte) => bitsOf(byte, 8))
    .join('');
  let next = 0;
  for (const [row, column] of dataPath()) {
    const line = grid[row];
    if (line?.[column] !== null) continue;
    const isMasked = (row + column) % 2 === 0;
    line[column] = (bits[next++] === '1') !== isMasked;
  }
  return grid.map((line) => line.map(Boolean));
}
