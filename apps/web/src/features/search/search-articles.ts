import type { ArticleType } from '@personal-hub/shared';
import { foldText } from '../../components/fold-text.ts';

export type SearchEntry = {
  slug: string;
  type: ArticleType;
  title: string;
  excerpt: string;
  topics: string[];
  /** Chữ trong bài, không còn ký hiệu Markdown. */
  text: string;
};
export type SnippetPart = { text: string; isMatch: boolean };
export type SearchResult = { entry: SearchEntry; snippet: SnippetPart[] };

/** Bản đã bỏ dấu của một bài, tính sẵn một lần để gõ tới đâu tìm tới đó. */
type FoldedEntry = {
  entry: SearchEntry;
  title: string;
  topics: string;
  excerpt: string;
  text: string;
};
export type SearchIndex = FoldedEntry[];

const WEIGHTS = { title: 10, topics: 5, excerpt: 3, text: 1 } as const;
const FIELDS = Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[];
/** Từ ngắn hơn chừng này phải đứng đầu một từ, nếu không thì gõ `AI` sẽ khớp với mọi chữ `bài`. */
const SHORT_WORD = 4;
const SNIPPET_BEFORE = 60;
const SNIPPET_LENGTH = 200;

const isWordChar = (char: string | undefined) => char !== undefined && /[\p{L}\p{N}]/u.test(char);

export const createSearchIndex = (entries: SearchEntry[]): SearchIndex =>
  entries.map((entry) => ({
    entry,
    title: foldText(entry.title),
    topics: foldText(entry.topics.join(' ')),
    excerpt: foldText(entry.excerpt),
    text: foldText(entry.text),
  }));

/** Vị trí của `word` trong đoạn đã bỏ dấu, hoặc -1. */
function findWord(text: string, word: string, from = 0): number {
  let index = text.indexOf(word, from);
  while (index > 0 && word.length < SHORT_WORD && isWordChar(text[index - 1]))
    index = text.indexOf(word, index + 1);
  return index;
}

/** Điểm của một bài. `null` khi có từ không nằm ở đâu trong bài. */
function scoreOf(folded: FoldedEntry, words: string[]): number | null {
  let total = 0;
  for (const word of words) {
    const score = FIELDS.reduce(
      (sum, field) => sum + (findWord(folded[field], word) >= 0 ? WEIGHTS[field] : 0),
      0,
    );
    if (score === 0) return null;
    total += score;
  }
  return total;
}

/** Tách đoạn trích thành phần khớp và phần thường, để tô đậm mà không cần chèn HTML. */
function markMatches(original: string, folded: string, words: string[]): SnippetPart[] {
  const parts: SnippetPart[] = [];
  let cursor = 0;
  while (cursor < original.length) {
    const hits = words.flatMap((word) => {
      const start = findWord(folded, word, cursor);
      return start < 0 ? [] : [{ start, end: start + word.length }];
    });
    const [first] = hits.sort((a, b) => a.start - b.start || b.end - a.end);
    if (!first) break;
    if (first.start > cursor)
      parts.push({ text: original.slice(cursor, first.start), isMatch: false });
    parts.push({ text: original.slice(first.start, first.end), isMatch: true });
    cursor = first.end;
  }
  if (cursor < original.length) parts.push({ text: original.slice(cursor), isMatch: false });
  return parts;
}

/** Đoạn trong bài có từ đang tìm. Từ chỉ nằm ở tiêu đề thì hiện mô tả ngắn. */
function snippetOf({ entry, text }: FoldedEntry, words: string[]): SnippetPart[] {
  const found = words.map((word) => findWord(text, word)).filter((index) => index >= 0);
  if (found.length === 0)
    return markMatches(entry.excerpt.normalize('NFC'), foldText(entry.excerpt), words);
  const original = entry.text.normalize('NFC');
  const first = Math.min(...found);
  const wanted = Math.max(0, first - SNIPPET_BEFORE);
  // Bắt đầu ở đầu một từ, để đoạn trích không mở ra bằng nửa chữ.
  const nextWord = text.indexOf(' ', wanted) + 1;
  const start = wanted === 0 || nextWord === 0 || nextWord > first ? wanted : nextWord;
  const end = start + SNIPPET_LENGTH;
  const parts = markMatches(original.slice(start, end), text.slice(start, end), words);
  return [
    ...(start > 0 ? [{ text: '… ', isMatch: false }] : []),
    ...parts,
    ...(end < original.length ? [{ text: ' …', isMatch: false }] : []),
  ];
}

/** Bài khớp mọi từ đã gõ, không phân biệt dấu và chữ hoa. Khớp ở tiêu đề đứng trước. */
export function searchArticles(index: SearchIndex, typed: string): SearchResult[] {
  const words = [...new Set(foldText(typed).split(/\s+/).filter(Boolean))];
  if (words.length === 0) return [];
  return index
    .flatMap((folded) => {
      const score = scoreOf(folded, words);
      return score === null ? [] : [{ folded, score }];
    })
    .sort((a, b) => b.score - a.score)
    .map(({ folded }) => ({ entry: folded.entry, snippet: snippetOf(folded, words) }));
}
