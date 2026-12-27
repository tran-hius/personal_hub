import { toSlug } from '@personal-hub/shared';
import { parseMarkdown } from '@personal-hub/shared/markdown';
import type { Heading, Nodes, Root } from 'mdast';

export type TocItem = { id: string; text: string; isSub: boolean };

const textOf = (node: Nodes): string => {
  if ('value' in node) return node.value;
  return 'children' in node ? node.children.map(textOf).join('') : '';
};

/** Tiêu đề ở tầng ngoài cùng của bài, kèm `id` không trùng nhau. */
function identify(tree: Root): { heading: Heading; id: string; text: string }[] {
  const seen = new Map<string, number>();
  return tree.children.flatMap((node) => {
    if (node.type !== 'heading') return [];
    const text = textOf(node).trim();
    const base = `section-${toSlug(text, 80) || 'untitled'}`;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return { heading: node, id: count === 1 ? base : `${base}-${count}`, text };
  });
}

/** Gắn `id` cho tiêu đề, để mục lục và link chia sẻ trỏ tới được. */
export const remarkHeadingIds = () => (tree: Root) => {
  for (const { heading, id } of identify(tree))
    heading.data = { ...heading.data, hProperties: { id } };
};

/** Mục lục của bài, gồm tiêu đề cấp 2 và cấp 3. Bài hỏng tới mức không đọc được thì không có mục lục. */
export function tableOfContents(content: string): TocItem[] {
  try {
    return identify(parseMarkdown(content)).flatMap(({ heading: { depth }, id, text }) =>
      text !== '' && (depth === 2 || depth === 3) ? { id, text, isSub: depth === 3 } : [],
    );
  } catch {
    return [];
  }
}
