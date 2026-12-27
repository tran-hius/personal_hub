/** Database từ chối vì giá trị phải là duy nhất. Repository ném lỗi này để service không phụ thuộc vào MongoDB. */
export class DuplicateKeyError extends Error {
  override readonly name = 'DuplicateKeyError';
  readonly field: string;

  constructor(field: string) {
    super(`Giá trị của "${field}" đã được dùng`);
    this.field = field;
  }
}
