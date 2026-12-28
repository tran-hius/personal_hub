/** Phép nhân trong trường GF(256) mà mã QR dùng. */
function multiply(a: number, b: number): number {
  let [left, right, product] = [a, b, 0];
  while (right > 0) {
    if (right & 1) product ^= left;
    left <<= 1;
    if (left & 0x100) left ^= 0x11d;
    right >>= 1;
  }
  return product;
}

/** Hệ số của đa thức sinh, bỏ hệ số đầu vì nó luôn là 1. */
function generatorOf(length: number): number[] {
  let factors = [1];
  let root = 1;
  for (let degree = 0; degree < length; degree++) {
    const scaled = [0, ...factors.map((factor) => multiply(factor, root))];
    factors = [...factors, 0].map((factor, index) => factor ^ (scaled[index] ?? 0));
    root = multiply(root, 2);
  }
  return factors.slice(1);
}

/** Các byte thêm vào sau dữ liệu để máy quét vẫn đọc được khi mã bị mờ hay che một phần. */
export function errorCorrection(data: number[], length: number): number[] {
  const generator = generatorOf(length);
  let remainder = Array<number>(length).fill(0);
  for (const byte of data) {
    const lead = byte ^ (remainder[0] ?? 0);
    const shifted = [...remainder.slice(1), 0];
    remainder = shifted.map((value, index) => value ^ multiply(generator[index] ?? 0, lead));
  }
  return remainder;
}
