import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import {
  HighlightStyle,
  defaultHighlightStyle,
  syntaxHighlighting,
  type TagStyle,
} from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, placeholder } from '@codemirror/view';
import { useEffect, useId, useImperativeHandle, useRef, type Ref } from 'react';
import { BLOCK_ITEMS } from './insert-items.ts';
import { BOLD, ITALIC, type EditorCommand } from './markdown-commands.ts';
import { postLinkMenu, slashMenu } from './slash-menu.ts';
import type { SlashItem } from './typed-menu.ts';

export type MarkdownInputHandle = {
  /** Chạy một lệnh định dạng trên phần đang chọn. */
  run: (command: EditorCommand) => void;
  /** Chèn tại con trỏ, thay phần đang chọn. */
  insert: (text: string) => void;
  goToLine: (line: number) => void;
  /** Đoạn đang bôi đen, `null` nếu không có. */
  selection: () => Passage | null;
  /** Thay đúng đoạn đó. Chữ ở chỗ đó đã khác thì không làm gì. Ctrl+Z lấy lại được. */
  replace: (passage: Passage, text: string) => void;
};
export type Passage = { from: number; to: number; text: string };
/** Chữ sắp thay cho toàn bộ nội dung. Trả về `true` khi đã tự xử lý, ô soạn không cần chèn nữa. */
export type PasteText = (text: string) => boolean;
type MarkdownInputProps = {
  value: string;
  onChange: (value: string) => void;
  onPasteText?: PasteText;
  label: string;
  /** Các mục riêng của ô này trong menu `/`, đứng sau các mục chung. */
  slashItems?: SlashItem[];
  /** Các bài hiện ra khi gõ `[[`. */
  linkItems?: SlashItem[];
  handleRef?: Ref<MarkdownInputHandle>;
};

const THEME = EditorView.theme({
  '&': { height: '100%', fontSize: '0.9375rem', backgroundColor: 'transparent' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.7' },
  '.cm-content': { padding: '1rem 0', caretColor: 'var(--foreground)' },
  '.cm-line': { padding: '0 1rem' },
  '.cm-placeholder': { color: 'var(--muted-foreground)' },
  '.cm-tooltip': {
    border: '1px solid var(--input)',
    backgroundColor: 'var(--popover)',
    zIndex: '50',
  },
});

/** Kiểu tô màu có sẵn của CodeMirror, bỏ gạch chân và đổi mọi màu về màu nhấn của trang. */
const QUIET_HIGHLIGHT = HighlightStyle.define(
  defaultHighlightStyle.specs.map((spec): TagStyle => ({
    ...spec,
    textDecoration: spec.textDecoration === 'line-through' ? 'line-through' : 'none',
    color: spec.color === undefined ? 'inherit' : 'var(--link)',
  })),
);

type Labels = { label: string; hintId: string };

const createExtensions = ({ label, hintId }: Labels) => [
  history(),
  // Escape rồi Tab để rời khỏi ô soạn bằng bàn phím, theo cách mặc định của CodeMirror.
  keymap.of([
    { key: 'Mod-b', run: BOLD },
    { key: 'Mod-i', run: ITALIC },
    ...defaultKeymap,
    ...historyKeymap,
    indentWithTab,
  ]),
  markdown({ base: markdownLanguage }),
  syntaxHighlighting(QUIET_HIGHLIGHT),
  EditorView.lineWrapping,
  EditorView.contentAttributes.of({
    'aria-label': label,
    'aria-describedby': hintId,
    spellcheck: 'false',
  }),
  placeholder('Write in Markdown...'),
  THEME,
];

const MARKDOWN_FILE = /\.(?:md|markdown)$/i;

/** Bài còn trống, hoặc người viết đang chọn hết để thay. */
function isReplacingAll({ state }: EditorView): boolean {
  const { from, to } = state.selection.main;
  return state.doc.toString().trim() === '' || (from === 0 && to === state.doc.length);
}

/** Đưa chữ được dán, hoặc file `.md` được dán hay kéo thả vào, cho `take` xem trước khi chèn. */
function readWholeText(take: PasteText) {
  const receive = (event: Event, data: DataTransfer | null, view: EditorView): boolean => {
    if (!data || !isReplacingAll(view)) return false;
    const [file] = data.files;
    if (!file) return take(data.getData('text/plain'));
    if (!MARKDOWN_FILE.test(file.name)) return false;
    event.preventDefault();
    void file.text().then((text) => {
      if (!take(text)) view.dispatch(view.state.replaceSelection(text));
    });
    return true;
  };
  return EditorView.domEventHandlers({
    paste: (event, view) => receive(event, event.clipboardData, view),
    drop: (event, view) =>
      event.dataTransfer?.files.length !== 0 && receive(event, event.dataTransfer, view),
  });
}

const createHandle = (view: EditorView): MarkdownInputHandle => ({
  run: (command) => {
    command(view);
    view.focus();
  },
  insert: (text) => {
    view.dispatch(view.state.replaceSelection(text), { scrollIntoView: true });
    view.focus();
  },
  goToLine: (line) => {
    const { from } = view.state.doc.line(Math.min(Math.max(1, line), view.state.doc.lines));
    view.dispatch({ selection: { anchor: from }, effects: EditorView.scrollIntoView(from) });
    view.focus();
  },
  selection: () => {
    const { from, to, empty } = view.state.selection.main;
    return empty ? null : { from, to, text: view.state.sliceDoc(from, to) };
  },
  replace: ({ from, to, text: expected }, text) => {
    if (view.state.sliceDoc(from, to) !== expected) return;
    view.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: from, head: from + text.length },
      scrollIntoView: true,
    });
    view.focus();
  },
});

/** Ô soạn Markdown bằng CodeMirror. */
export function MarkdownInput(props: MarkdownInputProps) {
  const { value, onChange, onPasteText, label, handleRef } = props;
  const { slashItems = [], linkItems = [] } = props;
  const hintId = useId();
  const container = useRef<HTMLDivElement>(null);
  const viewRef = useRef<{ view: EditorView; createState: (doc: string) => EditorState } | null>(
    null,
  );
  const latest = useRef({ value, onChange, onPasteText, slashItems, linkItems });

  useEffect(() => {
    latest.current = { value, onChange, onPasteText, slashItems, linkItems };
  }, [value, onChange, onPasteText, slashItems, linkItems]);

  useEffect(() => {
    if (!container.current) return;
    const report = EditorView.updateListener.of(({ docChanged, state }) => {
      if (docChanged) latest.current.onChange(state.doc.toString());
    });
    const paste = readWholeText((text) => latest.current.onPasteText?.(text) ?? false);
    const slash = slashMenu(() => [...BLOCK_ITEMS, ...latest.current.slashItems]);
    const links = postLinkMenu(() => latest.current.linkItems);
    const extensions = [...createExtensions({ label, hintId }), report, paste, slash, links];
    const createState = (doc: string) => EditorState.create({ doc, extensions });
    const state = createState(latest.current.value);
    const view = new EditorView({ state, parent: container.current });
    viewRef.current = { view, createState };
    return () => {
      viewRef.current = null;
      view.destroy();
    };
  }, [label, hintId]);

  // Nội dung đổi từ bên ngoài, ví dụ khi khôi phục bản lưu tạm hay tải bản mới từ máy chủ.
  // Bắt đầu lại lịch sử, để Ctrl+Z không lặng lẽ đưa bản cũ trở lại trên phiên bản mới.
  useEffect(() => {
    const { view, createState } = viewRef.current ?? {};
    if (!view || !createState || view.state.doc.toString() === value) return;
    view.setState(createState(value));
  }, [value]);

  useImperativeHandle(handleRef, () => {
    const withView = <T,>(use: (handle: MarkdownInputHandle) => T): T | null =>
      viewRef.current && use(createHandle(viewRef.current.view));
    return {
      run: (command) => withView((handle) => handle.run(command)),
      insert: (text) => withView((handle) => handle.insert(text)),
      goToLine: (line) => withView((handle) => handle.goToLine(line)),
      selection: () => withView((handle) => handle.selection()),
      replace: (passage, text) => withView((handle) => handle.replace(passage, text)),
    };
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={container}
        className="min-h-0 flex-1 -outline-offset-1 outline-ring focus-within:outline-1"
      />
      <p id={hintId} className="px-4 py-1 text-xs text-muted-foreground pointer-coarse:sr-only">
        Type / to insert, [[ to link a post. Tab indents. Press Esc, then Tab, to leave the editor.
      </p>
    </div>
  );
}
