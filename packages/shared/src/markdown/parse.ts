import type { Nodes, Root } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

/** Cú pháp của bài viết. Máy chủ và trang hiển thị phải dùng chung danh sách này, để hiểu bài giống nhau. */
export const MARKDOWN_SYNTAX = [remarkGfm, remarkMath];

const parser = unified().use(remarkParse).use(MARKDOWN_SYNTAX);

export const parseMarkdown = (content: string): Root => parser.parse(content);

export const childrenOf = (node: Nodes): Nodes[] => ('children' in node ? node.children : []);

/** Mọi phần tử theo đúng thứ tự xuất hiện trong bài. */
export function* walk(node: Nodes): Generator<Nodes> {
  yield node;
  for (const child of childrenOf(node)) yield* walk(child);
}
