import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { BLOCK_ITEMS } from '../src/features/editor/insert-items.ts';
import { HEADING_2 } from '../src/features/editor/markdown-commands.ts';
import { matchItems, slashMenu, type SlashItem } from '../src/features/editor/slash-menu.ts';

const cite: SlashItem = {
  label: 'Cite: Attention',
  keywords: 'trích nguồn',
  isInline: true,
  run: (view) => {
    view.dispatch(view.state.replaceSelection('[@attention]'));
    return true;
  },
};
let view: EditorView;
/** Bộ đo vị trí của CodeMirror cần trình duyệt thật. Ở đây chỉ cần trạng thái, phím và danh sách. */
function open(doc = '') {
  const extensions = [
    markdown({ base: markdownLanguage }),
    slashMenu(() => [...BLOCK_ITEMS, cite]),
  ];
  const state = EditorState.create({ doc, selection: { anchor: doc.length }, extensions });
  view = new EditorView({ state, parent: document.body });
}
const type = (text: string) => {
  for (const insert of text) {
    const { from, to } = view.state.selection.main;
    view.dispatch({
      changes: { from, to, insert },
      selection: { anchor: from + 1 },
      userEvent: 'input.type',
    });
  }
};
const press = (key: string) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  view.contentDOM.dispatchEvent(event);
  return event.defaultPrevented;
};
const isOpen = () => view.contentDOM.hasAttribute('aria-activedescendant');
const text = () => view.state.doc.toString();

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe = () => undefined;
    unobserve = () => undefined;
    disconnect = () => undefined;
  },
);
afterEach(() => {
  view.destroy();
});

describe('AC-65: gõ / để chèn', () => {
  test.each(['bang', 'bảng', 'table', 'Bang'])('/%s rồi Enter ra một bảng', (query) => {
    open();
    type(`/${query}`);
    expect(press('Enter')).toBe(true);
    expect(text()).toMatch(/^\| Column 1 \| Column 2 \|/);
    expect(text()).not.toContain('/');
  });

  test.each([
    ['so sánh', '[!CARDS]'],
    ['danh sách', '- '],
    ['công thức', '$$'],
    ['code block', '```'],
  ])('tên có hai từ: /%s', (query, inserted) => {
    open();
    type(`/${query}`);
    expect(press('Enter')).toBe(true);
    expect(text()).toContain(inserted);
    expect(text()).not.toContain(query);
  });

  test.each(['```bash\ncd ', '```bash\n', 'Chạy `ls ', '    ls '])(
    'trong code thì dấu / là của code: %j',
    (doc) => {
      open(doc.startsWith('Chạy') ? `${doc}\`` : doc);
      if (doc.startsWith('Chạy')) view.dispatch({ selection: { anchor: doc.length } });
      type('/');
      expect(isOpen()).toBe(false);
      expect(press('Enter')).toBe(false);
    },
  );

  test('đưa con trỏ lùi vào giữa chữ đã gõ, hoặc bấm ra ngoài ô soạn, thì đóng', async () => {
    open();
    type('/bang');
    view.dispatch({ selection: { anchor: 3 } });
    expect(isOpen()).toBe(false);
    view.dispatch({ changes: { from: 0, to: 5 } });
    view.focus();
    type('/');
    expect(isOpen()).toBe(true);
    view.contentDOM.blur();
    await vi.waitFor(() => {
      expect(isOpen()).toBe(false);
    });
  });

  test('giữa câu chỉ có việc trong dòng, và không chen vào "5 km / giờ"', () => {
    open('Xem');
    type(' /ngu');
    expect(press('Enter')).toBe(true);
    expect(text()).toBe('Xem [@attention]');
    type(' 5 km / giờ');
    expect(isOpen()).toBe(false);
    expect(press('Enter')).toBe(false);
    type(' và/hoặc');
    expect(isOpen()).toBe(false);
  });

  test('Esc đóng menu và giữ chữ, gõ tiếp không mở lại', () => {
    open();
    type('/ta');
    expect(isOpen()).toBe(true);
    press('Escape');
    type('b');
    expect(isOpen()).toBe(false);
    expect(text()).toBe('/tab');
  });

  test('không mục nào khớp thì đóng, dán thì không mở', () => {
    open();
    type('/zzz');
    expect(isOpen()).toBe(false);
    view.dispatch({
      changes: { from: 0, to: 4, insert: '/' },
      selection: { anchor: 1 },
      userEvent: 'input.paste',
    });
    expect(isOpen()).toBe(false);
  });

  test('mũi tên đổi mục, đi hết thì quay lại, và báo mục đang chọn cho trình đọc màn hình', () => {
    open();
    type('/');
    const activeOf = () => view.contentDOM.getAttribute('aria-activedescendant');
    const first = activeOf();
    press('ArrowDown');
    expect(activeOf()).not.toBe(first);
    press('ArrowUp');
    expect(activeOf()).toBe(first);
    press('ArrowUp');
    press('ArrowDown');
    expect(activeOf()).toBe(first);
  });

  test('chưa mở menu thì Enter và mũi tên vẫn là của ô soạn', () => {
    open('chữ');
    expect([press('ArrowDown'), press('Enter'), press('Tab')]).toEqual([false, false, false]);
  });
});

test('thêm tiêu đề ở dòng trống thì con trỏ đứng sau dấu ##', () => {
  open();
  HEADING_2(view);
  type('Tên');
  expect(text()).toBe('## Tên');
});

test('khớp đầu chữ đứng trước khớp giữa chữ', () => {
  const labels = matchItems(BLOCK_ITEMS, 'code').map(({ label }) => label);
  expect(labels[0]).toBe('Code block');
});
