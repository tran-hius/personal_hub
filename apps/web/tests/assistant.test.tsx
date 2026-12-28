import type { AskAssistantInput, AssistantEvent } from '@personal-hub/shared';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { assistant } from '../src/features/assistant/assistant-store.ts';
import AssistantPanel from '../src/features/assistant/assistant-panel.tsx';
import { AssistantRoot } from '../src/features/assistant/assistant-root.tsx';
import { conversationStorage } from '../src/features/assistant/conversation-storage.ts';
import { contextOf, pageOf } from '../src/features/assistant/page-context.ts';
import { openArticle } from '../src/features/editor/open-article.ts';
import { ApiError } from '../src/services/api-error.ts';
import { articlesApi } from '../src/services/articles-api.ts';
import { assistantApi } from '../src/services/assistant-api.ts';
import { ownerDevice } from '../src/services/owner-device.ts';
import { session } from '../src/services/session.ts';
import { articleOf } from './support/article.ts';

vi.mock('../src/features/editor/markdown-input.tsx', () => ({ MarkdownInput: () => null }));

const DRAFT = { title: 'Bản nháp', excerpt: 'Mô tả', content: 'Nội dung', references: [] };
const user = userEvent.setup();
const requests: AskAssistantInput[] = [];

/** Máy chủ giả: test tự gửi từng sự kiện, nên dừng được ở giữa câu trả lời. */
function serve() {
  let push: (event: AssistantEvent) => void = () => undefined;
  const signals: AbortSignal[] = [];
  vi.spyOn(assistantApi, 'status').mockResolvedValue({ isReady: true, model: 'm' });
  vi.spyOn(assistantApi, 'ask').mockImplementation(async function* (input, signal) {
    requests.push(input);
    signals.push(signal);
    for (;;) {
      const event = await new Promise<AssistantEvent>((resolve, reject) => {
        push = resolve;
        signal.addEventListener('abort', () => {
          reject(signal.reason as Error);
        });
      });
      yield event;
      if (event.type === 'done' || event.type === 'error') return;
    }
  });
  const send = (...events: AssistantEvent[]) =>
    act(async () => {
      for (const event of events) {
        push(event);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    });
  return { send, signals };
}

const Page = ({ path }: { path: string }) => (
  <MemoryRouter initialEntries={[path]}>
    <Link to="/about">Sang trang khác</Link>
    <AssistantPanel />
  </MemoryRouter>
);
const openPanel = (path = '/admin') => {
  assistant.setPanel({ isOpen: true });
  return render(<Page path={path} />);
};
const input = () => screen.getByLabelText<HTMLTextAreaElement>('Message the writer');
const button = (name: string) => screen.getByRole('button', { name });
const ask = async (text: string) => {
  await waitFor(() => {
    expect(input().disabled).toBe(false);
  });
  await user.type(input(), `${text}{Enter}`);
};

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  Element.prototype.scrollTo = () => undefined;
  requests.length = 0;
  ownerDevice.remember();
  assistant.forget();
});
afterEach(() => {
  cleanup();
  openArticle.set(null);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('đổi trang', () => {
  test('câu trả lời đang chạy, cuộc trò chuyện và chữ đang gõ đều còn', async () => {
    const { send, signals } = serve();
    openPanel();
    await ask('Viết về AI');
    await send({ type: 'text', delta: 'Đang ' });
    await user.type(input(), 'câu gõ dở');
    await user.click(screen.getByRole('link', { name: 'Sang trang khác' }));
    await send({ type: 'text', delta: 'viết' }, { type: 'done' });
    expect(await screen.findByText('Đang viết')).toBeTruthy();
    expect(input().value).toBe('câu gõ dở');
    expect([requests.length, signals[0]?.aborted]).toEqual([1, false]);
  });

  test('khung bị dựng lại thì vẫn là cuộc trò chuyện đó', async () => {
    const { send } = serve();
    const { unmount } = openPanel();
    await ask('Viết về AI');
    unmount();
    openPanel('/admin/topics');
    await send({ type: 'text', delta: 'Xong' }, { type: 'done' });
    expect(await screen.findByText('Xong')).toBeTruthy();
    expect(screen.getAllByText('Viết về AI')).toHaveLength(1);
  });
});

describe('một câu trả lời', () => {
  test('bấm dừng thì hủy yêu cầu, giữ phần đã có và cho hỏi lại', async () => {
    const { send, signals } = serve();
    openPanel();
    await ask('Viết dài');
    await send({ type: 'text', delta: 'Nửa câu' });
    await user.type(input(), 'câu gõ dở');
    await user.click(button('Stop writing'));
    expect(signals[0]?.aborted).toBe(true);
    expect(await screen.findByText('Stopped.')).toBeTruthy();
    expect(screen.getByText('Nửa câu')).toBeTruthy();
    expect([requests.length, input().value]).toEqual([1, 'câu gõ dở']);
    await user.click(button('Try again'));
    expect(requests[1]?.messages).toEqual([{ role: 'user', text: 'Viết dài' }]);
    await send({ type: 'done' });
  });

  test('máy chủ báo lỗi thì hiện lý do', async () => {
    const { send } = serve();
    openPanel();
    await ask('Viết');
    await send({ type: 'error', reason: 'quota', message: 'Hết lượt.' });
    expect((await screen.findByRole('alert')).textContent).toBe('Hết lượt.');
  });

  test('Enter lúc đang gõ dấu tiếng Việt, hoặc khi đang có câu trả lời, thì không gửi', async () => {
    const { send } = serve();
    openPanel();
    await user.type(input(), 'viê');
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true }),
    );
    expect(requests).toHaveLength(0);
    await user.type(input(), '{Enter}');
    await user.type(input(), 'câu hai{Enter}');
    expect(requests).toHaveLength(1);
    await send({ type: 'done' });
  });
});

test('đợi lâu thì nói đang đợi model nào và làm được gì', async () => {
  const { send } = serve();
  openPanel();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    await ask('Viết');
    expect(screen.queryByText(/Still waiting/)).toBeNull();
    act(() => {
      vi.advanceTimersByTime(25_000);
    });
    expect(screen.getByText(/Still waiting for m\./)).toBeTruthy();
  } finally {
    vi.useRealTimers();
  }
  await send({ type: 'done' });
});

describe('link trong câu trả lời', () => {
  test('hiện nơi đi tới, và link mang theo nhiều dữ liệu thì không bấm được', async () => {
    const { send } = serve();
    openPanel();
    await ask('Viết');
    const stolen = `https://evil.example/c?d=${'x'.repeat(100)}`;
    await send(
      { type: 'text', delta: `[Nguồn](https://a.vn/bai) và [đọc thêm](${stolen})` },
      { type: 'done' },
    );
    expect((await screen.findByRole('link', { name: 'Nguồn' })).getAttribute('href')).toBe(
      'https://a.vn/bai',
    );
    expect(screen.getByText('(a.vn)')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'đọc thêm' })).toBeNull();
    expect(screen.getByText(stolen)).toBeTruthy();
  });
});

test('ảnh trong câu trả lời không bao giờ được tải, kể cả ảnh ở Cloudinary', async () => {
  const { send } = serve();
  const { container } = openPanel();
  await ask('Viết');
  const own = `https://res.cloudinary.com/ai-do/image/upload/personal-hub/${'a'.repeat(24)}`;
  const text = `![mèo](${own}.png) ![](${own}/noi-dung-ban-nhap.png)\n\n![x][k]\n\n[k]: ${own}.png`;
  await send({ type: 'text', delta: text }, { type: 'done' });
  expect(await screen.findByText('[Image: mèo]')).toBeTruthy();
  expect(container.querySelector('img')).toBeNull();
});

test('link giấu dữ liệu trong đường dẫn cũng không bấm được', async () => {
  const { send } = serve();
  openPanel();
  await ask('Viết');
  const delta = `[xem](https://evil.example/${'x'.repeat(300)})`;
  await send({ type: 'text', delta }, { type: 'done' });
  await screen.findByText(/x{300}/);
  expect(screen.queryByRole('link', { name: 'xem' })).toBeNull();
});

describe('chữ đang gõ dở', () => {
  test('hỏi lại câu cũ thì vẫn còn', async () => {
    const { send } = serve();
    openPanel();
    await ask('Viết');
    await send({ type: 'error', reason: 'quota', message: 'Hết lượt.' });
    await user.type(input(), 'câu mới');
    await user.click(button('Try again'));
    expect([requests.length, input().value]).toEqual([2, 'câu mới']);
    await send({ type: 'done' });
  });

  test('bấm một gợi ý thì vẫn còn, và gợi ý không kéo theo file đang đính kèm', async () => {
    const { send } = serve();
    openPanel();
    await user.type(input(), 'câu mới');
    act(() => {
      assistant.setPanel({ attachments: [{ kind: 'file', name: 'a.md', value: 'x' }] });
    });
    await user.click(button('What is new in AI this week?'));
    expect(requests[0]?.messages).toEqual([{ role: 'user', text: 'What is new in AI this week?' }]);
    expect(input().value).toBe('câu mới');
    expect(assistant.state.get().attachments).toHaveLength(1);
    await send({ type: 'done' });
  });
});

test('bản nháp vừa hiện là được lưu, dù câu trả lời chưa xong', async () => {
  const { send } = serve();
  openPanel();
  await ask('Viết');
  await send({ type: 'draft', draft: DRAFT });
  const [saved] = conversationStorage.list();
  expect(saved?.messages.at(-1)).toMatchObject({ draft: DRAFT, state: 'stopped' });
  await send({ type: 'done' });
});

describe('bản nháp', () => {
  async function withDraft(path?: string) {
    const { send } = serve();
    openPanel(path);
    await ask('Viết');
    await send({ type: 'draft', draft: DRAFT }, { type: 'done' });
    await screen.findByRole('heading', { name: 'Bản nháp' });
  }

  test('chỉ lưu khi bấm, luôn là bản nháp, và không có nút đăng', async () => {
    const saved = articleOf({ version: 1 });
    const create = vi.spyOn(articlesApi, 'create').mockResolvedValue(saved);
    const update = vi.spyOn(articlesApi, 'update').mockResolvedValue(saved);
    const act_ = vi.spyOn(articlesApi, 'act');
    await withDraft();
    expect(create).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /publish/i })).toBeNull();
    await user.click(button('Save as a new draft'));
    expect(await screen.findByRole('link', { name: 'Open the saved draft' })).toBeTruthy();
    expect(create).toHaveBeenCalledWith({ type: 'post' });
    expect(update).toHaveBeenCalledWith(saved.id, { version: 1, ...DRAFT });
    expect(act_).not.toHaveBeenCalled();
  });

  test('điền vào bài đang mở, và hỏi trước nếu bài có phần chưa lưu', async () => {
    const replaceText = vi.fn();
    openArticle.set({ read: () => DRAFT, hasUnsavedChanges: () => true, replaceText });
    await withDraft('/admin/articles/x');
    await user.click(button('Put in this post'));
    expect(replaceText).not.toHaveBeenCalled();
    await user.click(button('Replace'));
    expect(replaceText).toHaveBeenCalledWith(DRAFT);
  });
});

describe('ngữ cảnh gửi đi', () => {
  test.each([
    ['/admin', 'dashboard'],
    ['/admin/articles', 'posts'],
    ['/admin/articles/abc', 'editor'],
    ['/admin/topics', 'topics'],
    ['/admin/settings', 'other'],
  ])('%s là trang %s', (path, page) => {
    expect(pageOf(path)).toBe(page);
  });

  test('chỉ gửi bản nháp khi đang soạn và chủ trang đồng ý', () => {
    expect(contextOf('/admin/articles', true)).toEqual({
      page: 'posts',
      openDraft: null,
    });
    openArticle.set({ read: () => DRAFT, hasUnsavedChanges: () => false, replaceText: vi.fn() });
    expect(contextOf('/admin/articles/x', true).openDraft).toEqual(DRAFT);
    expect(contextOf('/admin/articles/x', false).openDraft).toBeNull();
  });
});

describe('lưu trong trình duyệt', () => {
  test('câu trả lời còn dở khi đóng trang thì mở lại là đã dừng', async () => {
    const { send } = serve();
    openPanel();
    await ask('Viết về AI');
    const [saved] = conversationStorage.list();
    expect(saved?.messages.at(-1)).toMatchObject({ role: 'assistant', state: 'stopped' });
    await send({ type: 'done' });
  });

  test('đăng xuất ở cửa sổ khác thì câu trả lời về muộn không được ghi lại', async () => {
    const { send } = serve();
    openPanel();
    render(
      <MemoryRouter initialEntries={['/posts']}>
        <AssistantRoot />
      </MemoryRouter>,
    );
    await ask('chuyện riêng');
    localStorage.clear();
    await act(async () => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'personal-hub:owner' }));
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    await send({ type: 'text', delta: 'riêng tư' }, { type: 'done' });
    expect(Object.keys(localStorage)).toEqual([]);
    expect(assistant.state.get().conversation.messages).toEqual([]);
  });

  test('mở lại từ danh sách cũ vẫn ra câu trả lời đầy đủ', async () => {
    const { send } = serve();
    openPanel();
    await ask('Viết về AI');
    await user.click(button('Past chats'));
    await send({ type: 'text', delta: 'Câu trả lời đủ' }, { type: 'done' });
    await user.click(screen.getByRole('button', { name: /^Viết về AI/ }));
    expect(await screen.findByText('Câu trả lời đủ')).toBeTruthy();
  });

  test('xóa cuộc trò chuyện đang chạy thì hủy yêu cầu và không lưu lại', async () => {
    const { signals } = serve();
    openPanel();
    await ask('Viết về AI');
    const id = assistant.state.get().conversation.id;
    await act(async () => {
      assistant.remove(id);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(signals[0]?.aborted).toBe(true);
    expect(conversationStorage.list()).toEqual([]);
    expect(assistant.state.get().runningId).toBeNull();
  });
});

describe('ai thấy trợ lý', () => {
  const show = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <AssistantRoot />
      </MemoryRouter>,
    );
  const launcher = () => screen.findByRole('button', { name: 'Open the News Writer' });

  test('trang công khai thì không ai thấy, kể cả chủ trang đang đăng nhập', async () => {
    ownerDevice.remember();
    session.state.set({ status: 'signed-in', accessToken: 't' });
    for (const path of ['/', '/posts', '/posts/mot-bai', '/about', '/administrator']) {
      const { container, unmount } = show(path);
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
      expect(container.innerHTML).toBe('');
      unmount();
    }
  });

  test('trong trang quản trị thì chỉ chủ trang thấy', async () => {
    session.state.set({ status: 'signed-in', accessToken: 't' });
    ownerDevice.forget();
    const { container, unmount } = show('/admin');
    expect(container.innerHTML).toBe('');
    unmount();
    ownerDevice.remember();
    show('/admin');
    expect(await launcher()).toBeTruthy();
  });

  test('đóng bằng Escape thì bàn phím về nút nổi', async () => {
    vi.spyOn(assistantApi, 'status').mockResolvedValue({ isReady: true, model: 'm' });
    ownerDevice.remember();
    session.state.set({ status: 'signed-in', accessToken: 't' });
    show('/admin');
    await user.click(await launcher());
    await user.type(await screen.findByLabelText('Message the writer'), '{Escape}');
    expect(document.activeElement).toBe(await launcher());
  });

  test('trang đăng nhập thì không, và đăng xuất thì xóa hết cuộc trò chuyện', async () => {
    ownerDevice.remember();
    session.state.set({ status: 'signed-out', accessToken: null });
    const { container, unmount } = show('/admin');
    expect(container.innerHTML).toBe('');
    unmount();
    session.state.set({ status: 'signed-in', accessToken: 't' });
    show('/admin');
    await launcher();
    const { conversation } = assistant.state.get();
    conversationStorage.save({
      ...conversation,
      messages: [{ id: '1', role: 'user', text: 'riêng tư' }],
    });
    ownerDevice.forget();
    await act(async () => {
      session.state.set({ status: 'signed-out', accessToken: null });
      await Promise.resolve();
    });
    expect(conversationStorage.list()).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Open the News Writer' })).toBeNull();
  });

  test('chưa có khóa thì chỉ cách cài, hết phiên thì mời đăng nhập', async () => {
    const status = vi.spyOn(assistantApi, 'status');
    status.mockResolvedValueOnce({ isReady: false, model: null });
    const { unmount } = openPanel();
    expect(await screen.findByRole('link', { name: 'Add a key' })).toBeTruthy();
    unmount();
    status.mockRejectedValueOnce(
      new ApiError({ code: 'UNAUTHENTICATED', message: 'x', details: null }),
    );
    openPanel('/admin/topics');
    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeTruthy();
  });
});
