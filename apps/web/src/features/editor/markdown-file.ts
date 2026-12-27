import type { Reference } from '@personal-hub/shared';
import { REFERENCE_TYPES, findProblems } from '../references/reference-rules.ts';
import type { ArticleFields } from './article-fields.ts';

export type ArticleText = Pick<ArticleFields, 'title' | 'excerpt' | 'content' | 'references'>;

/** Dòng đầu phải có dạng `tên:`, để đường kẻ `---` ở đầu một bài thường không bị hiểu nhầm. */
const FRONT_MATTER = /^\uFEFF?---\r?\n(?=[\w-]+:)([\s\S]*?)\r?\n---(?:\r?\n|$)/;
/** Tên mà các công cụ khác như Obsidian hay Hugo dùng cho mô tả ngắn. */
const EXCERPT_NAMES = ['excerpt', 'description', 'summary'];

/** JSON cũng là YAML hợp lệ. Hai ký tự xuống dòng hiếm gặp của Unicode phải viết lách, vì YAML coi là hết dòng. */
const toYamlString = (value: unknown) =>
  JSON.stringify(value)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

/** Bài kèm phần đầu theo dạng YAML mà Obsidian, Hugo và nhiều công cụ khác đọc được. */
export function toMarkdownFile({ title, excerpt, content, references }: ArticleText): string {
  const lines = [
    '---',
    `title: ${toYamlString(title)}`,
    `excerpt: ${toYamlString(excerpt)}`,
    ...(references.length > 0 ? [`references: ${toYamlString(references)}`] : []),
    '---',
  ];
  return `${lines.join('\n')}\n\n${content}\n`;
}

function parseValue(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text.replace(/^'(.*)'$/, '$1');
  }
}

/** Chỉ đọc các dòng `tên: giá trị` đơn giản. Phần không hiểu được thì bỏ qua, không đoán. */
function readFrontMatter(text: string): Map<string, unknown> {
  const rows = text.split(/\r?\n/).flatMap((line): [string, unknown][] => {
    const [, name] = /^([\w-]+):/.exec(line) ?? [];
    const value = line.slice((name?.length ?? 0) + 1).trim();
    return name && value ? [[name.toLowerCase(), parseValue(value)]] : [];
  });
  return new Map(rows);
}

const textOf = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

const TEXT_FIELDS = [
  'authors',
  'url',
  'publisher',
  'publishedDate',
  'accessedDate',
  'note',
] as const satisfies (keyof Reference)[];

function toReference(item: Partial<Reference>): Reference {
  const type = item.type && Object.hasOwn(REFERENCE_TYPES, item.type) ? item.type : 'manual';
  const texts = TEXT_FIELDS.map((name) => [name, textOf(item[name]) || null]);
  return {
    ...(Object.fromEntries(texts) as Pick<Reference, (typeof TEXT_FIELDS)[number]>),
    key: textOf(item.key),
    title: textOf(item.title),
    type,
  };
}

/** Nguồn nào thiếu tên hay sai dạng thì bỏ qua. */
function readReferences(value: unknown): Reference[] {
  if (!Array.isArray(value)) return [];
  const found: Reference[] = [];
  for (const item of value as (Partial<Reference> | null)[]) {
    const reference = toReference(item ?? {});
    const otherKeys = found.map(({ key }) => key);
    if (Object.keys(findProblems(reference, otherKeys)).length === 0) found.push(reference);
  }
  return found;
}

/**
 * Không có tên bài ở phần đầu thì lấy tiêu đề cấp một ở đầu bài. Trang đã hiện tên bài ở trên cùng,
 * nên tiêu đề đó được bỏ khỏi nội dung, kể cả khi nó lặp lại tên bài ở phần đầu.
 */
function splitTitle(title: string, body: string): Pick<ArticleText, 'title' | 'content'> {
  const [heading, headingText = ''] = /^# +(.+)\n*/.exec(body) ?? [];
  const isTitle = title === '' || headingText.trim() === title.trim();
  if (!heading || !isTitle) return { title, content: body };
  return { title: headingText, content: body.slice(heading.length) };
}

/** Phần chữ vừa dán là nguyên một file: có phần đầu, hoặc mở đầu bằng tiêu đề cấp một. */
export const isWholeFile = (text: string): boolean =>
  FRONT_MATTER.test(text) || /^\uFEFF?\s*# +\S/.test(text);

/** Tách phần đầu và phần thân. File không có phần đầu thì `fields` trống. */
export function splitMarkdownFile(text: string): { fields: Map<string, unknown>; body: string } {
  const [head = '', meta = ''] = FRONT_MATTER.exec(text) ?? [];
  const body = text
    .slice(head.length)
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/^\n+/, '')
    .trimEnd();
  return { fields: readFrontMatter(meta), body };
}

export function parseMarkdownFile(text: string): ArticleText {
  const { fields, body } = splitMarkdownFile(text);
  const { title, content } = splitTitle(textOf(fields.get('title')), body);
  const excerpt = EXCERPT_NAMES.map((name) => textOf(fields.get(name))).find(Boolean) ?? '';
  return {
    title: title.trim().slice(0, 200),
    excerpt: excerpt.slice(0, 300),
    content,
    references: readReferences(fields.get('references')),
  };
}
