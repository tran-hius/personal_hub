import type { Data, Node, Paragraph, Root } from 'mdast';

/** Phần tử của `remark-math`. Kiểu gốc nằm trong một gói mà dự án không dùng trực tiếp. */
type InlineMath = Node & { type: 'inlineMath'; data: Data & { hProperties: object } };

const onlyChildOf = ({ children }: Paragraph): Node | undefined =>
  children.length === 1 ? children[0] : undefined;

const isInlineMath = (node: Node | undefined): node is InlineMath => node?.type === 'inlineMath';

/** `$$...$$` viết gọn trên một dòng riêng cũng là công thức đứng riêng, như cách mọi người vẫn viết. */
export function remarkDisplayMath() {
  return (tree: Root, file: { value: unknown }) => {
    const source = String(file.value);
    for (const block of tree.children) {
      const math = block.type === 'paragraph' ? onlyChildOf(block) : undefined;
      if (isInlineMath(math) && source.startsWith('$$', math.position?.start.offset))
        math.data.hProperties = { className: ['language-math', 'math-display'] };
    }
  };
}
