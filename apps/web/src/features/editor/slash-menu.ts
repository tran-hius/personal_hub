import { typedMenu, type SlashItem } from './typed-menu.ts';

/** Tên có nhiều từ nên cho phép khoảng trắng, nhưng `/` rồi khoảng trắng ngay thì không phải tìm gì. */
const SLASH = /(?:^|\s)\/((?:[\p{L}\p{M}\d]+ )*[\p{L}\p{M}\d]*)$/u;
/** Tên bài có thể có dấu câu, nên nhận mọi chữ trừ dấu ngoặc vuông. */
const DOUBLE_BRACKET = /\[\[([^[\]]*)$/;

/** Gõ `/` thì hiện những thứ chèn được. */
export const slashMenu = (items: () => SlashItem[]) =>
  typedMenu({ id: 'slash-menu', label: 'Insert', mark: '/', pattern: SLASH, items });

/** Gõ `[[` thì hiện các bài đã đăng để nối tới. */
export const postLinkMenu = (items: () => SlashItem[]) =>
  typedMenu({
    id: 'post-link-menu',
    label: 'Link to a post',
    mark: '[[',
    pattern: DOUBLE_BRACKET,
    items,
  });
