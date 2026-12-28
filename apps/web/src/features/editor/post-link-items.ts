import type { ArticleListItem } from '@personal-hub/shared';
import { titleOf } from '../articles/title-of.ts';
import { sitePaths } from '../site/site-paths.ts';
import type { SlashItem } from './typed-menu.ts';

/** Ký hiệu của Markdown trong tên bài phải hiện ra đúng như chữ, và không làm hỏng link. */
const toLink = (title: string, slug: string) =>
  `[${title.replace(/[\\`*_[\]<>$&~]/g, '\\$&')}](${sitePaths.article(slug)})`;

/** Mở danh sách bài mà không phải gõ `[[`, vì vài bộ gõ tiếng Việt đổi `[` thành `ơ`. */
export const LINK_TO_POST: SlashItem = {
  label: 'Link to a post',
  keywords: 'nối bài liên kết',
  isInline: true,
  run: (view) => {
    view.dispatch({ ...view.state.replaceSelection('[['), userEvent: 'input.type' });
    return true;
  },
};

/** Mỗi bài đã đăng, trừ bài đang mở, thành một mục của menu `[[` (BR-50). */
export const postLinkItems = (articles: ArticleListItem[], openId: string): SlashItem[] =>
  articles
    .filter(({ id }) => id !== openId)
    .map((article) => ({
      label: titleOf(article),
      isInline: true,
      run: (view) => {
        view.dispatch(view.state.replaceSelection(toLink(titleOf(article), article.slug)));
        return true;
      },
    }));
