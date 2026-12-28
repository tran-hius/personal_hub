import { plainLines } from './plain-text.ts';

const TITLE_LENGTH = 80;
const EXCERPT_LENGTH = 300;
/** Câu đầu tiên. Dấu chấm phải đứng trước khoảng trắng, để `3.5` không bị cắt đôi. */
const FIRST_SENTENCE = new RegExp(`^.{1,${TITLE_LENGTH - 1}}?[.!?…](?=\\s|$)`, 'u');

/** Cắt ở chỗ hết một chữ. Không có khoảng trắng nào thì cắt giữa chữ, nhưng không cắt đôi biểu tượng. */
function cutAt(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const start = text.slice(0, limit);
  const space = start.lastIndexOf(' ');
  return space > 0 ? start.slice(0, space) : start.toWellFormed().replace(/\uFFFD$/, '');
}

function shorten(text: string, limit: number): string {
  const kept = cutAt(text, limit - 1);
  return kept === text ? text : `${kept}…`;
}

/** Tên và mô tả của một ghi chú, lấy từ chính nội dung, để người viết không phải điền. */
export function noteSummary(content: string): { title: string; excerpt: string } {
  const [first, ...rest] = plainLines(content);
  if (first === undefined) return { title: 'Note', excerpt: '' };
  const headline = FIRST_SENTENCE.exec(first)?.[0] ?? cutAt(first, TITLE_LENGTH - 1);
  const isCut = headline.length < first.length && !/[.!?…]$/.test(headline);
  const others = [first.slice(headline.length), ...rest].join(' ').trim();
  return {
    title: isCut ? `${headline}…` : headline.replace(/(?<=[^.])\.$/, ''),
    excerpt: shorten(others, EXCERPT_LENGTH),
  };
}
