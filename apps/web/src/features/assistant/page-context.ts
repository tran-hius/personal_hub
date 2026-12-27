import type { AssistantContext, AssistantPage } from '@personal-hub/shared';
import { openArticle } from '../editor/open-article.ts';

const PAGES: [RegExp, AssistantPage][] = [
  [/^\/admin\/?$/, 'dashboard'],
  [/^\/admin\/articles\/[^/]+/, 'editor'],
  [/^\/admin\/articles\/?$/, 'posts'],
  [/^\/admin\/topics/, 'topics'],
  [/^\/admin\/series/, 'series'],
];

export const pageOf = (pathname: string): AssistantPage =>
  PAGES.find(([pattern]) => pattern.test(pathname))?.[1] ?? 'other';

/** Chỉ gửi loại trang, và bản nháp đang mở nếu chủ trang đồng ý. */
export function contextOf(pathname: string, sharesDraft: boolean): AssistantContext {
  return {
    page: pageOf(pathname),
    openDraft: sharesDraft ? (openArticle.get()?.read() ?? null) : null,
  };
}
