const MARKDOWN_FENCE = /^```(?:markdown|md)[^\S\n]*\n([\s\S]*)\n```$/;

/** Model đôi khi chép lại cả thẻ bao quanh đoạn chữ đã gửi, hoặc bọc cả câu trả lời trong một khối code. */
export const cleanReply = (reply: string): string =>
  reply
    .trim()
    .replace(/^<text>/, '')
    .replace(/<\/text>$/, '')
    .trim()
    .replace(MARKDOWN_FENCE, '$1')
    .trim();

const MAX_TITLE_LENGTH = 200;
const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/;
const WRAPPING = /^[*_"“'`]+|[*_"”'`]+$/g;

/** Mỗi dòng một tiêu đề, bỏ số thứ tự và dấu bao quanh mà model hay thêm vào. */
export const titlesIn = (reply: string): string[] =>
  cleanReply(reply)
    .split('\n')
    .map((line) => line.replace(BULLET, '').trim().replace(WRAPPING, '').trim())
    .filter((title) => title !== '' && title.length <= MAX_TITLE_LENGTH);

/** Lần lượt: nguồn và chú thích, đích của link hay ảnh, link kiểu `[chữ][tên]`, link viết trần. */
const MARKS =
  /(?<cite>\[[@^][^\]\s]+\])|\]\(\s*<?(?<target>[^\s<>)]+)|\](?<ref>\[[^\]]+\])|(?<url>https?:\/\/[^\s<>)\]]+)/g;
/** Dấu câu dính sau một link là của câu văn. */
const marksIn = (text: string) =>
  [...text.matchAll(MARKS)].map(({ groups = {} }) =>
    (groups.cite ?? groups.target ?? groups.ref ?? groups.url ?? '').replace(/[.,;:!?]+$/, ''),
  );

/** Nguồn, link và ảnh có trong bản cũ mà bản mới làm mất. */
export function lostMarks(before: string, after: string): string[] {
  const kept = new Set(marksIn(after));
  return [...new Set(marksIn(before))].filter((mark) => !kept.has(mark));
}
