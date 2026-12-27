const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
};
/** Nội dung bên trong là mã, không phải thẻ, nên nhảy thẳng tới thẻ đóng. */
const RAW = new Set(['script', 'style', 'noscript', 'template', 'svg', 'iframe']);
const SKIPPED = new Set(['nav', 'footer', 'aside', 'form', 'button', 'select']);
const BLOCKS = new Set([
  ...['p', 'div', 'li', 'ul', 'ol', 'br', 'tr', 'table', 'section', 'article', 'main'],
  ...['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'figure', 'figcaption', 'header'],
]);
const ARTICLE = new Set(['article', 'main']);
const MIN_ARTICLE_LENGTH = 400;

const NUMERIC = /^&#(x?)([\da-f]+);$/i;

function decodeEntity(entity: string): string {
  const [, isHex, digits] = NUMERIC.exec(entity) ?? [];
  if (digits === undefined) return ENTITIES[entity.slice(1, -1).toLowerCase()] ?? entity;
  const code = Number.parseInt(digits, isHex ? 16 : 10);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
}

const decode = (text: string) =>
  text.replace(/&(?:#\d{1,7}|#x[\da-f]{1,6}|[a-z]{2,8});/gi, (entity) => decodeEntity(entity));

const tidy = (text: string) =>
  decode(text)
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line !== '')
    .join('\n');

type Tag = { name: string; isClosing: boolean };
type Token = { text: string } | Tag;

/** Thẻ hoặc ghi chú bắt đầu tại `start`. `end` là chỗ đọc tiếp, `null` nếu không có chỗ đóng. */
function readTag(html: string, start: number): { tag: Tag | null; end: number } | null {
  const closing = html.startsWith('<!--', start) ? '-->' : '>';
  const close = html.indexOf(closing, start);
  if (close === -1) return null;
  const [, slash, name] = /^<(\/?)([a-z][a-z0-9]*)/i.exec(html.slice(start, start + 20)) ?? [];
  const tag = name ? { name: name.toLowerCase(), isClosing: slash === '/' } : null;
  return { tag, end: close + closing.length };
}

/** Đi một lượt từ đầu tới cuối, nên trang cố tình viết hỏng cũng không làm máy chủ treo. */
function* tokensOf(html: string): Generator<Token> {
  // Chỉ đổi chữ A-Z. `toLowerCase` làm vài chữ như İ dài ra, và mọi vị trí phía sau bị lệch.
  const lowerCase = html.replace(/[A-Z]+/g, (letters) => letters.toLowerCase());
  let cursor = 0;
  for (let start = html.indexOf('<'); start !== -1; start = html.indexOf('<', cursor)) {
    yield { text: html.slice(cursor, start) };
    const read = readTag(html, start);
    if (!read) return;
    cursor = read.end;
    if (!read.tag) continue;
    yield read.tag;
    if (read.tag.isClosing || !RAW.has(read.tag.name)) continue;
    cursor = lowerCase.indexOf(`</${read.tag.name}`, cursor);
    if (cursor === -1) return;
  }
  yield { text: html.slice(cursor) };
}

/** Gom chữ trong lúc đi qua các thẻ, và nhớ đang đứng trong phần nào của trang. */
class PageText {
  title = '';
  all = '';
  article = '';
  #isTitle = false;
  #skipDepth = 0;
  #articleDepth = 0;

  addText(text: string): void {
    if (this.#isTitle) this.title += text;
    else if (this.#skipDepth === 0) this.#add(text);
  }

  passTag(name: string, isClosing: boolean): void {
    const step = isClosing ? -1 : 1;
    if (name === 'title') this.#isTitle = !isClosing && this.title === '';
    if (SKIPPED.has(name)) this.#skipDepth = Math.max(0, this.#skipDepth + step);
    if (ARTICLE.has(name)) this.#articleDepth = Math.max(0, this.#articleDepth + step);
    if (BLOCKS.has(name)) this.#add('\n');
  }

  #add(text: string): void {
    this.all += text;
    if (this.#articleDepth > 0) this.article += text;
  }
}

/** Lấy tên trang và phần chữ đọc được. Có thẻ `article` hay `main` đủ dài thì chỉ lấy phần đó. */
export function htmlToText(html: string): { title: string; text: string } {
  const page = new PageText();
  for (const token of tokensOf(html)) {
    if ('text' in token) page.addText(token.text);
    else page.passTag(token.name, token.isClosing);
  }
  const article = tidy(page.article);
  return {
    title: tidy(page.title).replace(/\n/g, ' '),
    text: article.length >= MIN_ARTICLE_LENGTH ? article : tidy(page.all),
  };
}
