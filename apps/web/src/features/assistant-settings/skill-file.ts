import type { CreateSkillInput } from '@personal-hub/shared';

export const MAX_SKILL_CONTENT = 60_000;
const FRONT_MATTER = /^\uFEFF?---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/;
const BLOCK_MARK = /^[>|][-+\d]*(?:\s+#.*)?$/;
const joined = (lines: string[]) => lines.join(' ').replace(/\s+/g, ' ').trim();

function unquote(text: string): string {
  if (/^'.*'$/.test(text)) return text.slice(1, -1).replaceAll("''", "'");
  if (!/^".*"$/.test(text)) return text.replace(/\s+#.*$/, '');
  try {
    return String(JSON.parse(text));
  } catch {
    return text.slice(1, -1);
  }
}

/**
 * Đọc một trường ở phần đầu file. Chỉ hiểu các cách viết hay gặp của YAML: một dòng, có ngoặc kép,
 * viết tiếp ở các dòng thụt vào, hoặc khối `>` và `|`.
 */
function readField(head: string, name: string): string {
  const lines = head.split('\n');
  const start = lines.findIndex((line) => line.startsWith(`${name}:`));
  if (start === -1) return '';
  const first = (lines[start] ?? '').slice(name.length + 1).trim();
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^\S/.test(line));
  const more = end === -1 ? rest : rest.slice(0, end);
  return BLOCK_MARK.test(first) ? joined(more) : unquote(joined([first, ...more]));
}

/** Đọc một file `SKILL.md`: tên và mô tả ở phần đầu, còn lại là hướng dẫn. */
export function parseSkillFile(text: string, fileName: string): CreateSkillInput {
  const plain = text.replaceAll('\r\n', '\n');
  const [head = '', meta = ''] = FRONT_MATTER.exec(plain) ?? [];
  const fallbackName = fileName.replace(/\.(?:md|markdown)$/i, '');
  return {
    name: (readField(meta, 'name') || fallbackName).slice(0, 64).trim(),
    description: readField(meta, 'description').slice(0, 1024).trim(),
    content: plain
      .slice(head.length)
      .replace(/^\uFEFF/, '')
      .trim(),
  };
}
