import type { ComponentProps } from 'react';
import { ArticleLink } from '../markdown/article-elements.tsx';

const MAX_QUERY_LENGTH = 80;
/** Đủ cho địa chỉ bài báo dài. */
const MAX_PATH_LENGTH = 200;

/**
 * Link trong câu trả lời của trợ lý. Một trang độc có thể xúi model viết link mang theo nội dung bản nháp,
 * chỉ cần bấm là lộ. Vì vậy luôn hiện nơi link đi tới, và link kèm nhiều dữ liệu thì không bấm được.
 */
export function AnswerLink({ href, children }: ComponentProps<'a'>) {
  if (!href || !URL.canParse(href)) return <ArticleLink href={href}>{children}</ArticleLink>;
  const { hostname, pathname, search, hash } = new URL(href);
  if (search.length + hash.length > MAX_QUERY_LENGTH || pathname.length > MAX_PATH_LENGTH)
    return (
      <span>
        {children} <code className="break-all">{href}</code>
      </span>
    );
  return (
    <>
      <ArticleLink href={href}>{children}</ArticleLink>{' '}
      <span className="text-xs text-muted-foreground">({hostname})</span>
    </>
  );
}
