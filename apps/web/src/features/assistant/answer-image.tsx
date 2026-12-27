import type { ComponentProps } from 'react';

/**
 * Ảnh trong câu trả lời của trợ lý chỉ hiện phần chữ. Trình duyệt tự tải ảnh mà không cần bấm,
 * nên một trang độc xúi model viết ảnh có địa chỉ chứa nội dung bản nháp là nội dung đó bị lộ.
 */
export const AnswerImage = ({ alt }: ComponentProps<'img'>) => (
  <em>{alt ? `[Image: ${alt}]` : '[Image]'}</em>
);
