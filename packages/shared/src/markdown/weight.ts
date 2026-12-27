/** Bài thật chỉ có vài chục dấu nhấn mỗi đoạn. Bảng lớn có nhiều hơn, nên chừa rộng. */
const MAX_BLOCK_MARKS = 1000;
const MAX_MARKS = 8000;
const MAX_QUOTE_DEPTH = 20;

/**
 * Bộ đọc Markdown chậm theo bình phương số dấu nhấn trong một đoạn, và số tầng trích dẫn trên một dòng.
 * Vài chục nghìn ký tự cố tình viết hỏng làm nó chạy hàng chục giây và không dừng giữa chừng được,
 * nên chữ do người khác hay do model viết phải qua bước đếm này trước.
 */
export function isHeavyMarkdown(content: string): boolean {
  let total = 0;
  let inBlock = 0;
  for (const line of content.split('\n')) {
    if (line.trim() === '') inBlock = 0;
    const marks = line.match(/[*_~]/g)?.length ?? 0;
    const quotes = /^[>\s]*/.exec(line)?.[0].replace(/\s/g, '').length ?? 0;
    inBlock += marks;
    total += marks;
    if (inBlock > MAX_BLOCK_MARKS || total > MAX_MARKS || quotes > MAX_QUOTE_DEPTH) return true;
  }
  return false;
}
