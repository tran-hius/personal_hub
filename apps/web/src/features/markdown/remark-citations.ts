import type { Citation } from '@personal-hub/shared/markdown';
import type { PhrasingContent, Root, Text } from 'mdast';
import { citationNode, replaceChildren } from './mdast-nodes.ts';

const BRACKETED = /\[@([^\]\s]{1,100})\]/g;

/**
 * Trong một đoạn chữ, những chỗ có dạng `[@ten]` nào là trích dẫn thật. Chỗ viết `\[@ten]` cũng hiện ra
 * giống hệt sau khi đọc Markdown, nên phải đối chiếu với vị trí trong bài gốc.
 */
function citationFlags(node: Text, source: string, offsets: ReadonlySet<number>): boolean[] | null {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start === undefined || end === undefined) return null;
  const matches = source.slice(start, end).matchAll(BRACKETED);
  return [...matches].map(({ index }) => offsets.has(start + index));
}

function splitText(node: Text, flags: boolean[] | null): PhrasingContent[] {
  const parts: PhrasingContent[] = [];
  let cursor = 0;
  let position = 0;
  for (const { index, 0: match, 1: key = '' } of node.value.matchAll(BRACKETED)) {
    const isCitation = flags?.[position++] ?? true;
    if (!isCitation) continue;
    if (index > cursor) parts.push({ type: 'text', value: node.value.slice(cursor, index) });
    parts.push(citationNode(key));
    cursor = index + match.length;
  }
  if (cursor < node.value.length) parts.push({ type: 'text', value: node.value.slice(cursor) });
  return parts;
}

/** Đổi `[@ten]` thành phần tử trích dẫn, đúng tại những chỗ mà máy chủ cũng coi là trích dẫn. */
export function remarkCitations({ citations }: { citations: Citation[] }) {
  const offsets = new Set(citations.map(({ offset }) => offset));
  return (tree: Root, file: { value: unknown }) => {
    if (offsets.size === 0) return;
    const source = String(file.value);
    replaceChildren(tree, (child) =>
      child.type === 'text' ? splitText(child, citationFlags(child, source, offsets)) : [child],
    );
  };
}
