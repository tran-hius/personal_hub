import type { Root } from 'mdast';
import { replaceChildren } from './mdast-nodes.ts';

/** `![mô tả](link "chú thích")` đứng riêng một đoạn thì thành ảnh có dòng chú thích bên dưới. */
export const remarkCaptions = () => (tree: Root) => {
  replaceChildren(tree, (child) => {
    if (child.type !== 'paragraph') return [child];
    const [image, ...others] = child.children;
    if (image?.type === 'image' && image.title && others.length === 0)
      child.data = {
        ...child.data,
        hName: 'figure',
        hProperties: { dataCaption: image.title },
      };
    return [child];
  });
};
