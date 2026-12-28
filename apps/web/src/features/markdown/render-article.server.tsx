import type { Reference } from '@personal-hub/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { DiagramContext, MarkdownView } from './markdown-view.tsx';
import { DIAGRAM_ATTRIBUTE } from './article-html.tsx';

/** Sơ đồ cần trình duyệt mới vẽ được. Trong HTML tạo sẵn chỉ có mã nguồn của nó. */
const DiagramSource = ({ source }: { source: string }) => (
  <pre {...{ [DIAGRAM_ATTRIBUTE]: '' }} tabIndex={0}>
    {source}
  </pre>
);

/** Bài lồng nhau quá sâu làm bộ hiển thị ném lỗi. Một bài như vậy không được chặn cả website cập nhật. */
const UNREADABLE =
  "<p>Part of this post can't be shown. The author needs to open it and fix it.</p>";

/** HTML của bài, đã lọc. Người đọc chỉ nhận kết quả, không phải tải bộ xử lý Markdown. */
export function renderArticle(content: string, references: Reference[] = []): string {
  try {
    return renderToStaticMarkup(
      <DiagramContext value={DiagramSource}>
        <MarkdownView content={content} references={references} />
      </DiagramContext>,
    );
  } catch (error) {
    console.warn(`Có bài không hiển thị được (${String(error)}): ${content.slice(0, 80)}`);
    return UNREADABLE;
  }
}

/**
 * Nhiều bài trên cùng một trang thì tên neo trùng nhau, bấm vào nguồn của bài này lại nhảy sang bài kia.
 * React luôn đổi dấu ngoặc kép trong chữ thành `&quot;`, nên mẫu này chỉ gặp ở thuộc tính thật.
 */
export const withAnchorPrefix = (html: string, prefix: string): string =>
  html.replace(/ (id="|href="#)/g, ` $1${prefix}-`);
