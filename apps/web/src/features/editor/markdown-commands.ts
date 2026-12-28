import { EditorSelection, type ChangeSpec } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';

/** Trả `true` theo quy ước phím tắt của CodeMirror: lệnh đã xử lý xong. */
export type EditorCommand = (view: EditorView) => boolean;

/** `**` cũng gồm hai dấu `*`, nên phải đếm: số dấu lẻ thì mới có một dấu nghiêng trong đó. */
function hasMark(mark: string, before: string, after: string): boolean {
  if (!before.endsWith(mark) || !after.startsWith(mark)) return false;
  if (mark !== '*') return true;
  const [stars] = /\**$/.exec(before) ?? [''];
  return stars.length % 2 === 1;
}

/** Bọc phần đang chọn bằng `mark`, hoặc bỏ đi nếu đã có. Chưa chọn gì thì con trỏ đứng giữa hai dấu. */
const wrap =
  (mark: string): EditorCommand =>
  (view) => {
    const { state } = view;
    const change = state.changeByRange(({ from, to }) => {
      const [start, end] = [from - mark.length, to + mark.length];
      const isWrapped = hasMark(
        mark,
        state.sliceDoc(Math.max(0, from - 3), from),
        state.sliceDoc(to, end),
      );
      if (isWrapped)
        return {
          changes: [
            { from: start, to: from },
            { from: to, to: end },
          ],
          range: EditorSelection.range(start, to - mark.length),
        };
      return {
        changes: [
          { from, insert: mark },
          { from: to, insert: mark },
        ],
        range: EditorSelection.range(from + mark.length, to + mark.length),
      };
    });
    view.dispatch(state.update(change, { scrollIntoView: true }));
    return true;
  };

/**
 * Thêm `prefix` vào đầu mọi dòng đang chọn, hoặc bỏ đi nếu dòng nào cũng đã có.
 * `rivals` là các dấu cùng loại, được thay chứ không chồng lên, ví dụ tiêu đề lớn đổi thành tiêu đề nhỏ.
 */
const prefixLines =
  (prefix: string, rivals?: RegExp): EditorCommand =>
  (view) => {
    const { doc, selection } = view.state;
    const { from, to } = selection.main;
    const last = doc.lineAt(to).number;
    const lines = [];
    for (let number = doc.lineAt(from).number; number <= last; number++)
      lines.push(doc.line(number));
    const rivalOf = (text: string) => rivals?.exec(text)?.[0] ?? '';
    const isPrefixed = lines.every(({ text }) =>
      rivals ? rivalOf(text) === prefix : text.startsWith(prefix),
    );
    const changes = lines.map(({ from: start, text }): ChangeSpec =>
      isPrefixed
        ? { from: start, to: start + prefix.length }
        : { from: start, to: start + rivalOf(text).length, insert: prefix },
    );
    // Con trỏ ở đầu dòng phải nhảy ra sau dấu vừa thêm, để gõ tiếp là gõ vào sau dấu.
    const inserted = view.state.changes(changes);
    view.dispatch({
      changes: inserted,
      selection: selection.map(inserted, 1),
      scrollIntoView: true,
    });
    return true;
  };

/** Chèn một khối đứng riêng, cách các đoạn xung quanh một dòng trống. `isUnfinished` thì con trỏ đứng ngay cuối khối. */
const insertBlock =
  (block: string, isUnfinished = false): EditorCommand =>
  (view) => {
    const { doc, selection } = view.state;
    const line = doc.lineAt(selection.main.to);
    const isEmptyLine = line.text.trim() === '';
    const before = isEmptyLine ? '' : '\n\n';
    const at = isEmptyLine ? line.from : line.to;
    // Chừa một dòng trống, nếu không thì chữ gõ tiếp sẽ thành một hàng của bảng.
    const insert = `${before}${block}\n\n`;
    view.dispatch({
      changes: { from: at, to: line.to, insert },
      selection: { anchor: at + insert.length - (isUnfinished ? 2 : 0) },
      scrollIntoView: true,
    });
    return true;
  };

/** Đổi phần đang chọn thành link và chọn sẵn chỗ điền địa chỉ. */
export const LINK: EditorCommand = (view) => {
  const { from, to } = view.state.selection.main;
  const text = view.state.sliceDoc(from, to) || 'link text';
  const anchor = from + text.length + 3;
  view.dispatch({
    changes: { from, to, insert: `[${text}](https://)` },
    selection: { anchor, head: anchor + 'https://'.length },
    scrollIntoView: true,
  });
  return true;
};

export const BOLD = wrap('**');
export const ITALIC = wrap('*');
export const INLINE_CODE = wrap('`');
const ANY_HEADING = /^#{1,6} /;
const ANY_LIST = /^[-*+] (?:\[[ xX]\] )?/;
export const HEADING_2 = prefixLines('## ', ANY_HEADING);
export const HEADING_3 = prefixLines('### ', ANY_HEADING);
export const QUOTE = prefixLines('> ');
export const BULLETS = prefixLines('- ', ANY_LIST);
export const CHECKLIST = prefixLines('- [ ] ', ANY_LIST);
export const CODE_BLOCK = insertBlock('```python\nprint("Hello")\n```');
export const PROMPT_BLOCK = insertBlock('```prompt Prompt name\nWrite the prompt here\n```');
export const CALLOUT = insertBlock('> [!TIP]\n> Write a tip or a warning here');
export const CARDS = insertBlock(
  '> [!CARDS]\n> - **Option 1** Short description\n> - **Option 2** Short description',
);
export const FORMULA = insertBlock('$$\ny = wx + b\n$$');
export const TABLE = insertBlock('| Column 1 | Column 2 |\n| --- | --- |\n| a | b |');
export const DIAGRAM = insertBlock(
  '```mermaid\nflowchart LR\n  A[Input] --> B[Process] --> C[Output]\n```',
);
/** Địa chỉ phải đứng riêng một dòng thì mới thành trình phát. */
export const VIDEO = insertBlock('https://www.youtube.com/watch?v=', true);
