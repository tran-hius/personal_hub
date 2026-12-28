import type { Nodes } from 'mdast';
import { childrenOf, parseMarkdown } from './parse.ts';

/** Các phần có chữ mà người đọc nhìn thấy. HTML thô, công thức và mã nguồn của sơ đồ thì không. */
const VALUE_NODES = new Set(['text', 'inlineCode', 'code']);
/** Con của các phần này nằm liền nhau trong một dòng, nên không được chèn khoảng trắng vào giữa. */
const INLINE_PARENTS = new Set([
  'paragraph',
  'heading',
  'tableCell',
  'emphasis',
  'strong',
  'delete',
  'link',
  'linkReference',
]);

function textOf(node: Nodes): string {
  if (node.type === 'code' && node.lang === 'mermaid') return '';
  if (VALUE_NODES.has(node.type) && 'value' in node) return node.value;
  if (node.type === 'break') return ' ';
  return childrenOf(node)
    .map(textOf)
    .join(INLINE_PARENTS.has(node.type) ? '' : ' ');
}

const CITATION = /\[@[^\]\s]{1,100}\]/g;
/** Dấu mở đầu một hộp ghi chú hoặc nhóm thẻ, đứng đầu khối trích dẫn. */
export const CALLOUT_MARK = /^\[!(NOTE|TIP|WARNING|CARDS)\][ \t]*/i;
const EVERY_CALLOUT_MARK = new RegExp(CALLOUT_MARK.source.slice(1), 'gi');

const tidy = (text: string): string =>
  text.replace(CITATION, '').replace(EVERY_CALLOUT_MARK, '').replace(/\s+/g, ' ').trim();

/** Chữ trong bài, không còn ký hiệu Markdown. Dùng cho tìm kiếm. */
export const toPlainText = (content: string): string => tidy(textOf(parseMarkdown(content)));

/** Chữ của từng dòng trong bài, bỏ những dòng trống. */
export const plainLines = (content: string): string[] =>
  parseMarkdown(content)
    .children.flatMap((block) => textOf(block).split('\n'))
    .map(tidy)
    .filter((line) => line !== '');
