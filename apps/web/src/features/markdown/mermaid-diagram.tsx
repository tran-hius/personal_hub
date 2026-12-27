import { useEffect, useState } from 'react';
import { DiagramError, renderMermaid } from './mermaid-renderer.ts';

type Result = { source: string; url?: string; problem?: string };

const describe = (error: unknown) =>
  error instanceof DiagramError ? error.message : "This diagram isn't valid Mermaid.";

/** Sơ đồ viết sai chỉ báo lỗi tại chỗ, phần còn lại của bài vẫn đọc được. */
export function MermaidDiagram({ source }: { source: string }) {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let isCurrent = true;
    void renderMermaid(source)
      .then((url) => ({ source, url }))
      .catch((error: unknown) => ({ source, problem: describe(error) }))
      .then((next) => {
        if (isCurrent) setResult(next);
      });
    return () => {
      isCurrent = false;
    };
  }, [source]);

  if (result?.url)
    return (
      <div className="diagram" tabIndex={0} role="region" aria-label="Diagram">
        <img src={result.url} alt={`Diagram: ${source}`} />
      </div>
    );
  const problem = result?.source === source ? result.problem : undefined;
  return (
    <figure>
      <pre>{source}</pre>
      <figcaption
        className={problem ? 'mt-1 text-sm text-destructive' : 'mt-1 text-sm'}
        role="status"
      >
        {problem ?? 'Drawing the diagram...'}
      </figcaption>
    </figure>
  );
}
