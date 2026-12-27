import type { Root } from 'mdast';
import { replaceChildren } from './mdast-nodes.ts';

/** Phần chữ sau tên ngôn ngữ, như ```` ```prompt Tóm tắt cuộc họp ````, là tiêu đề của khối. */
export const remarkCodeTitles = () => (tree: Root) => {
  replaceChildren(tree, (child) => {
    if (child.type === 'code' && child.meta)
      child.data = { ...child.data, hProperties: { dataTitle: child.meta } };
    return [child];
  });
};
