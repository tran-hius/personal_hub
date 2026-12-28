import { spellingKey, type PublicTerm } from '@personal-hub/shared';
import type { Parent, PhrasingContent, Root, RootContent } from 'mdast';
import { termNode } from './mdast-nodes.ts';

/** Tiêu đề còn nằm trong mục lục, còn link thì bấm vào phải đi tới nơi khác. Code không có phần tử chữ. */
const SKIPPED = new Set(['heading', 'link', 'linkReference', 'glossaryTerm']);
const LETTER = String.raw`[\p{L}\p{M}\p{N}_]`;

/** Chữ trong bài có thể xuống dòng ở giữa cụm từ. */
const toPattern = (spelling: string) =>
  spelling.replace(/[.*+?^${}()|[\]\\/]/g, String.raw`\$&`).replace(/ /g, String.raw`\s+`);

type Lookup = { pattern: RegExp; find: (match: string) => PublicTerm | undefined };

function createLookup(terms: PublicTerm[]): Lookup {
  const spellings = terms.flatMap((entry) =>
    [entry.term, ...entry.aliases].map((spelling) => ({ spelling, entry })),
  );
  const byKey = new Map(spellings.map(({ spelling, entry }) => [spellingKey(spelling), entry]));
  // Dài hơn đứng trước, để "fine tuning" không bị "tuning" giành mất.
  const patterns = spellings
    .map(({ spelling }) => spelling)
    .sort((a, b) => b.length - a.length)
    .map(toPattern);
  return {
    pattern: new RegExp(`(?<!${LETTER})(?:${patterns.join('|')})(?!${LETTER})`, 'giu'),
    find: (match) => byKey.get(spellingKey(match.replace(/\s+/g, ' '))),
  };
}

function splitText(source: string, { pattern, find }: Lookup, seen: Set<PublicTerm>) {
  // Chữ dán từ máy Mac có khi tách dấu ra khỏi chữ cái, nhìn giống hệt mà không khớp.
  const text = source.normalize('NFC');
  const parts: PhrasingContent[] = [];
  let cursor = 0;
  for (const { index, 0: match } of text.matchAll(pattern)) {
    const entry = find(match);
    if (!entry || seen.has(entry)) continue;
    seen.add(entry);
    if (index > cursor) parts.push({ type: 'text', value: text.slice(cursor, index) });
    parts.push(termNode(match, entry.definition));
    cursor = index + match.length;
  }
  if (cursor < text.length) parts.push({ type: 'text', value: text.slice(cursor) });
  return parts;
}

/** Đánh dấu lần đầu mỗi thuật ngữ xuất hiện trong bài (BR-52, BR-53). */
export function remarkGlossary({ terms }: { terms: PublicTerm[] }) {
  if (terms.length === 0) return () => undefined;
  const lookup = createLookup(terms);
  return (tree: Root) => {
    const seen = new Set<PublicTerm>();
    const footnotes: Parent[] = [];
    const mark = (parent: Parent) => {
      parent.children = parent.children.flatMap((child): RootContent[] => {
        if (child.type === 'footnoteDefinition' && !footnotes.includes(child)) {
          footnotes.push(child);
          return [child];
        }
        if (child.type === 'text') return splitText(child.value, lookup, seen);
        if ('children' in child && !SKIPPED.has(child.type)) mark(child);
        return [child];
      });
    };
    mark(tree);
    // Chú thích hiện ở cuối trang dù viết ở đâu, nên chỉ được đánh dấu sau cùng.
    for (const footnote of footnotes) mark(footnote);
  };
}
