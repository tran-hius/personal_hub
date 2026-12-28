import 'katex/dist/katex.min.css';
import '../../styles/article.css';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { copyFromBlock } from './copy-code.ts';
import { termHover } from './glossary-term.tsx';
import { MermaidDiagram } from './mermaid-diagram.tsx';

export const DIAGRAM_ATTRIBUTE = 'data-diagram';

type Diagram = { container: Element; source: string };

/** Thay mã nguồn của từng sơ đồ bằng một khung trống, để React vẽ sơ đồ vào đó. */
function takeDiagrams(root: Element): Diagram[] {
  return [...root.querySelectorAll(`[${DIAGRAM_ATTRIBUTE}]`)].map((block) => {
    // React có thể chạy effect hai lần. Lần sau gặp khung của lần trước, nên khung phải tự nhớ mã nguồn.
    const source = block.getAttribute(DIAGRAM_ATTRIBUTE) || block.textContent;
    const container = document.createElement('div');
    container.setAttribute(DIAGRAM_ATTRIBUTE, source);
    block.replaceWith(container);
    return { container, source };
  });
}

/** Phần thân bài đã tạo sẵn thành HTML. Chỉ có sơ đồ là vẽ thêm trong trình duyệt. */
export function ArticleHtml({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [diagrams, setDiagrams] = useState<Diagram[]>([]);
  useEffect(() => {
    if (ref.current) setDiagrams(takeDiagrams(ref.current));
  }, [html]);
  return (
    <>
      {/* HTML này do `renderArticle` tạo từ Markdown đã lọc, không phải do người khác gửi tới. */}
      <div
        ref={ref}
        onClick={copyFromBlock}
        {...termHover}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {diagrams.map(({ container, source }, index) =>
        createPortal(<MermaidDiagram source={source} />, container, String(index)),
      )}
    </>
  );
}
