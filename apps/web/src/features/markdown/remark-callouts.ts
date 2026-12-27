import { CALLOUT_MARK } from '@personal-hub/shared/markdown';
import type { Blockquote, Paragraph, Root, Text } from 'mdast';
import { replaceChildren } from './mdast-nodes.ts';

/** Dòng đầu là tiêu đề riêng của hộp. Chỉ có một dòng và còn chữ định dạng theo sau thì đó là nội dung. */
function splitTitle(text: string, isWholeParagraph: boolean): { title: string; body: string } {
  const lineEnd = text.indexOf('\n');
  if (lineEnd !== -1) return { title: text.slice(0, lineEnd), body: text.slice(lineEnd + 1) };
  return isWholeParagraph ? { title: text, body: '' } : { title: '', body: text };
}

function openingOf(quote: Blockquote): { paragraph: Paragraph; text: Text } | null {
  const [paragraph] = quote.children;
  if (paragraph?.type !== 'paragraph') return null;
  const [text] = paragraph.children;
  return text?.type === 'text' ? { paragraph, text } : null;
}

function takeMark(quote: Blockquote): { kind: string; title: string } | null {
  const opening = openingOf(quote);
  const mark = CALLOUT_MARK.exec(opening?.text.value ?? '');
  if (!opening || !mark) return null;
  const { paragraph, text } = opening;
  const isAlone = paragraph.children.length === 1;
  const { title, body } = splitTitle(text.value.slice(mark[0].length), isAlone);
  text.value = body;
  if (body === '' && isAlone) quote.children.shift();
  return { kind: (mark[1] ?? 'note').toLowerCase(), title: title.trim() };
}

/** Đổi khối trích dẫn mở đầu bằng `[!NOTE]`, `[!TIP]`, `[!WARNING]` thành hộp ghi chú, `[!CARDS]` thành nhóm thẻ. */
export const remarkCallouts = () => (tree: Root) => {
  replaceChildren(tree, (child) => {
    const mark = child.type === 'blockquote' ? takeMark(child) : null;
    if (mark)
      child.data = {
        ...child.data,
        hName: 'aside',
        hProperties: { dataCallout: mark.kind, dataTitle: mark.title },
      };
    return [child];
  });
};
