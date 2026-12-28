import { ensureSyntaxTree, syntaxTree } from '@codemirror/language';
import {
  Prec,
  StateEffect,
  StateField,
  type EditorState,
  type Extension,
  type Transaction,
} from '@codemirror/state';
import { EditorView, keymap, showTooltip, type Tooltip } from '@codemirror/view';
import { foldText } from '../../components/fold-text.ts';
import type { EditorCommand } from './markdown-commands.ts';

export type SlashItem = {
  label: string;
  /** Các chữ khác cũng tìm ra mục này, gồm cả tiếng Việt. */
  keywords?: string;
  /** Chèn được ngay giữa câu. Mục khác chỉ hiện khi `/` đứng đầu dòng. */
  isInline?: boolean;
  run: EditorCommand;
};

type Trigger = { from: number; query: string; isLineStart: boolean };
type OpenMenu = Trigger & { items: SlashItem[]; active: number };

const MENU_ID = 'slash-menu';
const optionId = (index: number) => `${MENU_ID}-${index}`;
/** Tên có nhiều từ nên cho phép khoảng trắng, nhưng `/` rồi khoảng trắng ngay thì không phải tìm gì. */
const TRIGGER = /(?:^|\s)\/((?:[\p{L}\p{M}\d]+ )*[\p{L}\p{M}\d]*)$/u;
const closeMenu = StateEffect.define();
const activate = StateEffect.define<number>();

/** Mọi từ đã gõ đều phải là đầu của một từ trong tên. Khớp ngay đầu tên thì đứng trước. */
export function matchItems(items: SlashItem[], query: string): SlashItem[] {
  const typed = foldText(query).trim();
  const words = typed.split(' ');
  const nameOf = ({ label, keywords = '' }: SlashItem) => foldText(`${label} ${keywords}`);
  const found = items.filter((item) => {
    const name = ` ${nameOf(item)}`;
    return words.every((word) => name.includes(` ${word}`));
  });
  const rank = (item: SlashItem) => Number(!nameOf(item).startsWith(typed));
  return found.sort((a, b) => rank(a) - rank(b));
}

const CODE = new Set(['FencedCode', 'CodeBlock', 'InlineCode']);
/** Đợi bộ phân tích tối đa chừng này mỗi lần gõ, bài rất dài thì dùng phần đã phân tích xong. */
const PARSE_MS = 25;

/** `/` trong code là đường dẫn hay phép chia, và Enter ở đó phải xuống dòng. */
function isInCode(state: EditorState, position: number): boolean {
  const tree = ensureSyntaxTree(state, position, PARSE_MS) ?? syntaxTree(state);
  let node: ReturnType<typeof tree.resolveInner> | null = tree.resolveInner(position, -1);
  while (node && !CODE.has(node.name)) node = node.parent;
  return node !== null;
}

function findTrigger(state: EditorState): Trigger | null {
  const { doc, selection } = state;
  const { empty, head } = selection.main;
  if (!empty) return null;
  const line = doc.lineAt(head);
  const before = line.text.slice(0, head - line.from);
  const query = TRIGGER.exec(before)?.[1];
  if (query === undefined || isInCode(state, head)) return null;
  const start = before.length - query.length - 1;
  return { from: line.from + start, query, isLineStart: before.slice(0, start).trim() === '' };
}

function openAt(trigger: Trigger, items: SlashItem[]): OpenMenu | null {
  const allowed = items.filter(({ isInline }) => trigger.isLineStart || isInline);
  const matching = matchItems(allowed, trigger.query);
  return matching.length > 0 ? { ...trigger, items: matching, active: 0 } : null;
}

/** Chỉ mở đúng lúc vừa gõ `/`. Đã đóng rồi thì gõ tiếp không mở lại. */
const isJustTyped = (transaction: Transaction, { query }: Trigger) =>
  query === '' && transaction.isUserEvent('input.type');

/** Con trỏ rời chỗ đang gõ thì phần chữ còn lại sẽ sót khi chèn, nên đóng menu. */
const isStillTyping = ({ from, query }: Trigger, { selection }: EditorState) =>
  selection.main.empty && selection.main.head === from + 1 + query.length;

/** Lần này không gõ gì: đổi mục đang chọn, hoặc con trỏ vừa đi chỗ khác. */
function withoutTyping(menu: OpenMenu | null, { state, effects }: Transaction): OpenMenu | null {
  if (!menu || !isStillTyping(menu, state)) return null;
  const chosen = effects.find((effect) => effect.is(activate));
  return chosen ? { ...menu, active: chosen.value } : menu;
}

function nextMenu(menu: OpenMenu | null, transaction: Transaction, items: () => SlashItem[]) {
  if (transaction.effects.some((effect) => effect.is(closeMenu))) return null;
  if (!transaction.docChanged) return withoutTyping(menu, transaction);
  const trigger = findTrigger(transaction.state);
  if (!trigger) return null;
  const isSame = menu !== null && transaction.changes.mapPos(menu.from) === trigger.from;
  return isSame || isJustTyped(transaction, trigger) ? openAt(trigger, items()) : null;
}

/** Xóa phần `/chữ` rồi mới chạy, để lệnh thấy một dòng như chưa gõ gì. */
function accept(view: EditorView, { from, items }: OpenMenu, index: number): void {
  view.dispatch({
    changes: { from, to: view.state.selection.main.head },
    effects: closeMenu.of(null),
    userEvent: 'input.complete',
  });
  items[index]?.run(view);
  view.focus();
}

function createOption(view: EditorView, menu: OpenMenu, index: number): HTMLElement {
  const option = document.createElement('li');
  option.id = optionId(index);
  option.role = 'option';
  option.textContent = menu.items[index]?.label ?? '';
  option.setAttribute('aria-selected', String(index === menu.active));
  option.className =
    'cursor-pointer rounded-md px-3 py-2 aria-selected:bg-foreground aria-selected:text-background pointer-coarse:py-3';
  option.addEventListener('mousedown', () => {
    accept(view, menu, index);
  });
  return option;
}

type MenuField = StateField<OpenMenu | null>;

const tooltipFor = (field: () => MenuField) => (view: EditorView) => {
  const dom = document.createElement('ul');
  dom.id = MENU_ID;
  dom.role = 'listbox';
  dom.setAttribute('aria-label', 'Insert');
  dom.className =
    'max-h-72 w-64 overflow-y-auto rounded-lg p-1 font-sans text-sm text-popover-foreground shadow-lg';
  // Kéo thanh cuộn của danh sách cũng không được làm ô soạn mất con trỏ.
  dom.addEventListener('mousedown', (event) => {
    event.preventDefault();
  });
  const draw = () => {
    const menu = view.state.field(field());
    if (!menu) return;
    dom.replaceChildren(...menu.items.map((_, index) => createOption(view, menu, index)));
    dom.children[menu.active]?.scrollIntoView?.({ block: 'nearest' });
  };
  draw();
  return { dom, update: draw };
};

const move =
  (field: MenuField, step: number): EditorCommand =>
  (view) => {
    const menu = view.state.field(field);
    if (!menu) return false;
    const { length } = menu.items;
    view.dispatch({ effects: activate.of((menu.active + step + length) % length) });
    return true;
  };

const choose =
  (field: MenuField): EditorCommand =>
  (view) => {
    const menu = view.state.field(field);
    if (menu) accept(view, menu, menu.active);
    return menu !== null;
  };

const dismiss =
  (field: MenuField): EditorCommand =>
  (view) => {
    if (!view.state.field(field)) return false;
    view.dispatch({ effects: closeMenu.of(null) });
    return true;
  };

/** Gõ `/` thì hiện danh sách những thứ chèn được. `items` được đọc lại mỗi lần gõ, vì nguồn của bài có thể đổi. */
export function slashMenu(items: () => SlashItem[]): Extension {
  const create = tooltipFor(() => field);
  const field: MenuField = StateField.define<OpenMenu | null>({
    create: () => null,
    update: (menu, transaction) => nextMenu(menu, transaction, items),
    provide: (self) =>
      showTooltip.from(self, (menu): Tooltip | null => menu && { pos: menu.from, create }),
  });
  const announce = EditorView.contentAttributes.of((view) => {
    const menu = view.state.field(field);
    return menu
      ? { 'aria-controls': MENU_ID, 'aria-activedescendant': optionId(menu.active) }
      : null;
  });
  const keys = keymap.of([
    { key: 'ArrowDown', run: move(field, 1) },
    { key: 'ArrowUp', run: move(field, -1) },
    { key: 'Enter', run: choose(field) },
    { key: 'Tab', run: choose(field) },
    { key: 'Escape', run: dismiss(field) },
  ]);
  const closeOnBlur = EditorView.focusChangeEffect.of((_state, isFocusing) =>
    isFocusing ? null : closeMenu.of(null),
  );
  return [field, announce, closeOnBlur, Prec.highest(keys)];
}
