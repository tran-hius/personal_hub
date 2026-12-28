import * as commands from './markdown-commands.ts';
import type { SlashItem } from './slash-menu.ts';

/** Các khối của nút Insert. Menu `/` cũng dùng danh sách này. */
export const INSERT_BLOCKS: SlashItem[] = [
  { label: 'Callout', keywords: 'hộp ghi chú tip warning', run: commands.CALLOUT },
  { label: 'Comparison cards', keywords: 'thẻ so sánh', run: commands.CARDS },
  { label: 'Copyable prompt', keywords: 'câu lệnh', run: commands.PROMPT_BLOCK },
  { label: 'Code block', keywords: 'mã nguồn', run: commands.CODE_BLOCK },
  { label: 'Formula', keywords: 'công thức toán math', run: commands.FORMULA },
  { label: 'Table', keywords: 'bảng', run: commands.TABLE },
  { label: 'Diagram', keywords: 'sơ đồ mermaid', run: commands.DIAGRAM },
  { label: 'YouTube video', keywords: 'phim', run: commands.VIDEO },
];

/** Những gì gõ `/` ở mọi ô soạn đều có. */
export const BLOCK_ITEMS: SlashItem[] = [
  { label: 'Heading', keywords: 'tiêu đề lớn h2', run: commands.HEADING_2 },
  { label: 'Subheading', keywords: 'tiêu đề nhỏ h3', run: commands.HEADING_3 },
  { label: 'List', keywords: 'danh sách bullet', run: commands.BULLETS },
  { label: 'Checklist', keywords: 'việc cần làm todo', run: commands.CHECKLIST },
  { label: 'Quote', keywords: 'trích dẫn', run: commands.QUOTE },
  ...INSERT_BLOCKS,
  { label: 'Link', keywords: 'liên kết', isInline: true, run: commands.LINK },
];
