import type { Reference } from '@personal-hub/shared';
import type { Citation } from '@personal-hub/shared/markdown';

/** Nguồn được trích dẫn đứng trước, theo thứ tự xuất hiện trong bài. Nguồn chưa trích dẫn nằm sau. */
export function orderReferences(references: Reference[], citations: Citation[]): Reference[] {
  const byKey = new Map(references.map((reference) => [reference.key, reference]));
  const cited = new Set(citations.flatMap(({ key }) => byKey.get(key) ?? []));
  return [...cited, ...references.filter((reference) => !cited.has(reference))];
}

export const referenceAnchor = (key: string) => `source-${key}`;
