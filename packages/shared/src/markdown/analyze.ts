import type { Nodes, Root } from 'mdast';
import { childrenOf, parseMarkdown, walk } from './parse.ts';
import { youtubeVideoId } from './youtube.ts';

/** `offset` là vị trí của dấu `[` trong bài, để phần hiển thị nhận đúng trích dẫn mà máy chủ đã kiểm tra. */
export type Citation = { key: string; line: number; offset: number };
export type ImageUse = { url: string; line: number };
export type VideoUse = { videoId: string; url: string; line: number; offset: number };
export type MarkdownAnalysis = {
  citations: Citation[];
  images: ImageUse[];
  /** Chỉ link YouTube đứng riêng một dòng, vì link giữa câu vẫn là link thường. */
  videos: VideoUse[];
};

/**
 * `[@ten-nguon]`. Số dấu `\` đứng trước là lẻ thì người viết muốn giữ nguyên chữ.
 * Giới hạn độ dài tên, vì không giới hạn thì một đoạn dán hỏng làm máy chủ treo hàng chục giây.
 */
const CITATION = /(?<!\\)(?:\\\\)*\[@([^\]\s]{1,100})\]/g;
/** Trong các phần này `[@ten]` chỉ là chữ bình thường. */
const LITERAL_NODES = new Set([
  'code',
  'inlineCode',
  'math',
  'inlineMath',
  'html',
  'definition',
  'image',
  'imageReference',
]);

const LINK_NODES = new Set(['link', 'linkReference']);

const lineOf = (node: Nodes) => node.position?.start.line ?? 1;

const sourceOf = (node: Nodes, content: string) =>
  content.slice(node.position?.start.offset, node.position?.end.offset);

type Range = { start: number; end: number };

function rangeOf({ position }: Nodes): Range | null {
  const start = position?.start.offset;
  const end = position?.end.offset;
  return start === undefined || end === undefined ? null : { start, end };
}

/**
 * Phần của link không phải là chữ trong bài: dấu `[` mở đầu và toàn bộ địa chỉ.
 * Nhờ vậy `[@tac-gia](https://...)` vẫn là link, không bị hiểu nhầm thành trích dẫn.
 */
function linkRanges(node: Nodes, content: string): Range[] {
  const range = rangeOf(node);
  if (!range) return [];
  if (content[range.start] !== '[') return [range];
  const label = childrenOf(node).at(-1);
  const labelEnd = (label && rangeOf(label)?.end) ?? range.start;
  return [
    { start: range.start, end: range.start + 1 },
    { start: labelEnd, end: range.end },
  ];
}

/** Các khoảng mà `[@ten]` chỉ là chữ bình thường, theo thứ tự trong bài. */
function literalRanges(root: Root, content: string): Range[] {
  const ranges = [...walk(root)].flatMap((node) => {
    if (LITERAL_NODES.has(node.type)) return rangeOf(node) ?? [];
    return LINK_NODES.has(node.type) ? linkRanges(node, content) : [];
  });
  return ranges.sort((a, b) => a.start - b.start);
}

/** Thay các khoảng đó bằng khoảng trắng nhưng giữ dấu xuống dòng, để số dòng không lệch. */
function maskLiterals(root: Root, content: string): string {
  let masked = '';
  for (const { start, end } of literalRanges(root, content)) {
    if (start < masked.length) continue; // Nằm trong một khoảng đã che.
    masked += content.slice(masked.length, start);
    masked += content.slice(start, end).replace(/[^\n]/g, ' ');
  }
  return masked + content.slice(masked.length);
}

function findCitations(root: Root, content: string): Citation[] {
  const masked = maskLiterals(root, content);
  let line = 1;
  let cursor = 0;
  return [...masked.matchAll(CITATION)].map(({ index, 0: match, 1: key = '' }) => {
    line += masked.slice(cursor, index).split('\n').length - 1;
    cursor = index;
    // Các dấu `\` đứng trước không thuộc về trích dẫn.
    return { key, line, offset: index + match.indexOf('[') };
  });
}

function findImages(root: Root): ImageUse[] {
  const nodes = [...walk(root)];
  const definitions = new Map<string, string>();
  for (const node of nodes) {
    if (node.type === 'definition' && !definitions.has(node.identifier))
      definitions.set(node.identifier, node.url);
  }
  return nodes.flatMap((node) => {
    if (node.type === 'image') return [{ url: node.url, line: lineOf(node) }];
    if (node.type !== 'imageReference') return [];
    const url = definitions.get(node.identifier);
    return url === undefined ? [] : [{ url, line: lineOf(node) }];
  });
}

function findVideos(root: Root, content: string): VideoUse[] {
  const lines = content.split(/\r?\n/);
  const paragraphs = root.children.filter(({ type }) => type === 'paragraph');
  return paragraphs.flatMap(childrenOf).flatMap((node) => {
    if (node.type !== 'link') return [];
    const line = lineOf(node);
    // Link có chữ riêng, ví dụ `[xem](...)`, là người viết muốn một link thường.
    const isAlone = lines[line - 1]?.trim() === sourceOf(node, content);
    const isBare = !sourceOf(node, content).startsWith('[');
    const videoId = isAlone && isBare ? youtubeVideoId(node.url) : null;
    const offset = node.position?.start.offset;
    if (videoId === null || offset === undefined) return [];
    return [{ videoId, url: node.url, line, offset }];
  });
}

/** Đọc những phần của bài mà máy chủ cần kiểm tra trước khi đăng, và trang hiển thị cần dựng riêng. */
export function analyzeMarkdown(content: string): MarkdownAnalysis {
  const root = parseMarkdown(content);
  return {
    citations: findCitations(root, content),
    images: findImages(root),
    videos: findVideos(root, content),
  };
}
