export const HIDDEN = '[đã che]';

/**
 * Mọi phép lặp đều có giới hạn độ dài. Log ghi cả đường dẫn do người lạ gửi tới,
 * nên một biểu thức chạy chậm với chuỗi dài sẽ làm nghẽn cả máy chủ.
 */
const SECRET_PATTERNS = [
  /(:\/\/[^\s:/@]{0,256}:)[^\s@]{1,256}@/g, // mật khẩu trong địa chỉ, ví dụ mongodb://ten:matkhau@may
  /(\bBearer )\S{1,4096}/gi,
  /([?&][^\s=&]{0,64}(?:token|secret|signature|password|key)=)[^\s&]{1,4096}/gi,
];

/** Che bí mật nằm lẫn trong một câu hoặc một địa chỉ. */
export function redactText(text: string): string {
  return SECRET_PATTERNS.reduce(
    (result, pattern) =>
      result.replace(
        pattern,
        (match, prefix: string) => prefix + HIDDEN + (match.endsWith('@') ? '@' : ''),
      ),
    text,
  );
}
