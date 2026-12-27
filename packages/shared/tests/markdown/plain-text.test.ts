import { expect, test } from 'vitest';
import { toPlainText } from '../../src/markdown/index.ts';

test('giữ chữ người đọc thấy, bỏ ký hiệu, trích dẫn, công thức và HTML', () => {
  const content = `# Tiêu **đề**

Đoạn *mộ*t [có link](https://vi-du.vn) [@nguon].

- ý một
- ý \`hai\`

| Cột | Khác |
| --- | --- |
| a | b |

$$x^2$$

<b>thô</b>

\`\`\`python
print("chào")
\`\`\`

\`\`\`mermaid
flowchart LR
\`\`\``;
  expect(toPlainText(content)).toBe(
    'Tiêu đề Đoạn một có link . ý một ý hai Cột Khác a b thô print("chào")',
  );
  expect(toPlainText('')).toBe('');
});
