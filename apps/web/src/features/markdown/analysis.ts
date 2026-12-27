import { analyzeMarkdown, type MarkdownAnalysis } from '@personal-hub/shared/markdown';

const NOTHING: MarkdownAnalysis = { citations: [], images: [], videos: [] };

/**
 * Nội dung lồng nhau hàng nghìn tầng làm bộ đọc Markdown ném lỗi. Trang soạn vẫn phải mở được,
 * nếu không thì không còn cách nào để sửa bài đó.
 */
export function tryAnalyze(content: string): MarkdownAnalysis | null {
  try {
    return analyzeMarkdown(content);
  } catch {
    return null;
  }
}

export const analyzeSafely = (content: string): MarkdownAnalysis => tryAnalyze(content) ?? NOTHING;
