import type { AskAssistantInput, AssistantSettings } from '@personal-hub/shared';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import AssistantPanel from '../src/features/assistant/assistant-panel.tsx';
import { assistant } from '../src/features/assistant/assistant-store.ts';
import { keyOf, readFiles, type Attachment } from '../src/features/assistant/attachment.ts';
import { effortFor, type ModelChoice } from '../src/features/assistant/model-choices.ts';
import { parseToken } from '../src/components/react-bits/prompt-bar.tsx';
import { articlesApi } from '../src/services/articles-api.ts';
import { assistantApi } from '../src/services/assistant-api.ts';
import { assistantSettingsApi } from '../src/services/assistant-settings-api.ts';
import { ownerDevice } from '../src/services/owner-device.ts';
import { articleOf } from './support/article.ts';

vi.mock('../src/features/editor/markdown-input.tsx', () => ({ MarkdownInput: () => null }));

const user = userEvent.setup();
const requests: AskAssistantInput[] = [];
const skillOf = (name: string, isEnabled = true) => ({
  id: name,
  name,
  plugin: null,
  description: `Khi cần ${name}`,
  content: 'x',
  isEnabled,
  updatedAt: '2026-12-27T00:00:00.000Z',
});
const SETTINGS: AssistantSettings = {
  service: 'gemini',
  accounts: {
    gemini: { keySource: 'saved', keyHint: '7890', model: 'flash' },
    claude: { keySource: 'saved', keyHint: '7890', model: 'haiku' },
  },
  plugins: [],
  skills: [skillOf('Giọng văn'), skillOf('Dàn ý'), skillOf('Đang tắt', false)],
};
const input = () => screen.getByLabelText<HTMLTextAreaElement>('Message the writer');
/** Dựng lại khung chat. */
const show = () => {
  cleanup();
  render(
    <MemoryRouter>
      <AssistantPanel />
    </MemoryRouter>,
  );
};
const sentText = () => requests.at(-1)?.messages.at(-1)?.text;

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  Element.prototype.scrollTo = () => undefined;
  Element.prototype.scrollIntoView = () => undefined;
  requests.length = 0;
  ownerDevice.remember();
  assistant.forget();
  vi.spyOn(assistantApi, 'status').mockResolvedValue({ isReady: true, model: 'flash' });
  vi.spyOn(assistantApi, 'ask').mockImplementation(async function* (sent) {
    requests.push(sent);
    yield await Promise.resolve({ type: 'done' as const });
  });
  vi.spyOn(assistantSettingsApi, 'get').mockResolvedValue(SETTINGS);
  assistant.setPanel({ isOpen: true });
  vi.spyOn(assistantSettingsApi, 'models').mockResolvedValue([]);
  show();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test.each([
  ['/', { kind: 'slash', query: '', start: 0 }],
  ['viết /giọng', { kind: 'slash', query: 'giong', start: 5 }],
  ['viết @bài', { kind: 'at', query: 'bai', start: 5 }],
  ['/superpowers:writing', { kind: 'slash', query: 'superpowers:writing', start: 0 }],
  ['https://a.vn', null],
  ['a/b', null],
  ['mail@a.vn', null],
  ['/xong rồi', null],
])('chữ đang gõ %s có mở danh sách không', (text, expected) => {
  expect(parseToken(text)).toEqual(expected);
});

test('gõ / để chọn kỹ năng đang bật, Enter là chọn chứ chưa gửi', async () => {
  await user.type(input(), 'Viết bài /dan');
  expect(await screen.findByRole('option', { name: /Dàn ý/ })).toBeTruthy();
  expect(screen.queryByRole('option', { name: /Giọng văn|Đang tắt/ })).toBeNull();
  await user.keyboard('{Enter}');
  expect([input().value, requests.length]).toEqual(['Viết bài ', 0]);
  expect(screen.getByRole('button', { name: 'Remove Dàn ý' })).toBeTruthy();
  await user.type(input(), '{Enter}');
  await waitFor(() => {
    expect(sentText()).toBe(
      'Viết bài\n\n[Use the skill "Dàn ý". Read it with read_skill before anything else.]',
    );
  });
  expect(screen.queryByRole('button', { name: 'Remove Dàn ý' })).toBeNull();
  expect(screen.getByText('Dàn ý')).toBeTruthy();
});

test('gõ @ để chọn bài, mũi tên đi trong danh sách, Escape chỉ đóng danh sách', async () => {
  const posts = ['Bài một', 'Bài hai'].map((title, index) => ({
    ...articleOf({ title }),
    id: String(index + 1).repeat(24),
  }));
  vi.spyOn(articlesApi, 'list').mockResolvedValue({
    data: posts,
    meta: { page: 1, pageSize: 100, total: 2 },
  });
  await user.type(input(), '@bai');
  await screen.findByRole('option', { name: /Bài hai/ });
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(assistant.state.get().isOpen).toBe(true);
  await user.clear(input());
  await user.type(input(), '@bai');
  await screen.findByRole('option', { name: /Bài hai/ });
  await user.keyboard('{ArrowDown}{Enter}');
  expect(assistant.state.get().attachments).toEqual([
    { kind: 'post', name: 'Bài hai', value: '2'.repeat(24) },
  ]);
  await user.click(screen.getByRole('button', { name: 'Remove Bài hai' }));
  expect(assistant.state.get().attachments).toEqual([]);
});

test('danh sách model tải hỏng thì mở ra là tải lại, có rồi thì thôi', async () => {
  const models = vi.mocked(assistantSettingsApi.models);
  await waitFor(() => {
    expect(models).toHaveBeenCalled();
  });
  models.mockImplementation((service) =>
    Promise.resolve(
      service === 'gemini' ? [{ id: 'flash', name: 'Gemini Flash', efforts: [] }] : [],
    ),
  );
  const button = screen.getByRole('button', { name: 'Choose model' });
  expect(button.textContent).toBe('flash');
  await user.click(button);
  expect(await screen.findByRole('option', { name: /Gemini Flash/ })).toBeTruthy();
  const calls = models.mock.calls.length;
  await user.click(button);
  await user.click(button);
  expect(models.mock.calls).toHaveLength(calls);
});

test('gửi kèm file chữ mà không cần gõ gì', async () => {
  const file = new File(['# Ghi chú'], 'ghi-chu.md');
  await user.upload(screen.getByLabelText('Text files to attach'), file);
  await screen.findByRole('button', { name: 'Remove ghi-chu.md' });
  await user.click(screen.getByRole('button', { name: 'Send' }));
  await waitFor(() => {
    expect(sentText()).toBe('<attached_file name="ghi-chu.md">\n# Ghi chú\n</attached_file>');
  });
});

test('không nhận quá nhiều file, file không phải chữ, file trống hay quá dài', async () => {
  const old = ['a', 'b', 'c'].map((name): Attachment => ({ kind: 'file', name, value: 'x' }));
  expect(await readFiles([new File(['x'], 'd')], old)).toMatch(/up to 3/);
  expect(await readFiles([new File(['mới'], 'a')], old)).toHaveLength(3);
  const posts = ['1', '2'].map((value): Attachment => ({ kind: 'post', name: 'Untitled', value }));
  expect(new Set(posts.map(keyOf)).size).toBe(2);
  expect(await readFiles([new File(['a\u0000b'], 'd')], [])).toMatch(/Only text/);
  expect(await readFiles([new File([' '], 'd')], [])).toMatch(/empty/);
  expect(await readFiles([new File(['x'.repeat(60_001)], 'd')], [])).toMatch(/too long/);
});

const choice = (change: Partial<ModelChoice>): ModelChoice => ({
  id: 'm',
  name: 'M',
  service: 'claude',
  efforts: [],
  ...change,
});

test.each([
  [['low', 'medium', 'high'], 'medium', 'medium'],
  [['low', 'medium', 'high'], 'max', 'high'],
  [['medium', 'high'], 'low', 'medium'],
  [[], 'high', null],
] as const)('model nhận %j mà muốn %s thì gửi %s', (efforts, wanted, expected) => {
  expect(effortFor(choice({ efforts: [...efforts] }), wanted)).toBe(expected);
});

describe('model và mức suy nghĩ', () => {
  const serve = () => {
    vi.spyOn(assistantSettingsApi, 'models').mockImplementation((service) =>
      Promise.resolve(
        service === 'gemini'
          ? [{ id: 'flash', name: 'Gemini Flash', efforts: ['low', 'medium', 'high'] }]
          : [{ id: 'haiku', name: 'Claude Haiku', efforts: ['low', 'medium', 'high', 'max'] }],
      ),
    );
    show();
  };
  const effortButton = () => screen.findByRole('button', { name: 'Choose effort' });

  test('kéo mức suy nghĩ thì câu hỏi sau gửi đúng mức đó', async () => {
    serve();
    const button = await effortButton();
    expect(button.textContent).toBe('Medium');
    await user.click(button);
    expect(document.activeElement).toBe(screen.getByRole('slider'));
    await user.keyboard('{ArrowRight}');
    expect((await effortButton()).textContent).toBe('High');
    await user.type(input(), 'Viết{Enter}');
    await waitFor(() => {
      expect(requests.at(-1)?.effort).toBe('high');
    });
  });

  test('đổi sang model của dịch vụ khác ngay trong khung chat', async () => {
    serve();
    await effortButton();
    const chooseModel = vi.spyOn(assistantSettingsApi, 'chooseModel').mockResolvedValue(SETTINGS);
    const chooseService = vi
      .spyOn(assistantSettingsApi, 'chooseService')
      .mockResolvedValue(SETTINGS);
    vi.spyOn(assistantApi, 'status').mockResolvedValue({ isReady: true, model: 'haiku' });
    await user.click(screen.getByRole('button', { name: 'Choose model' }));
    await user.click(await screen.findByRole('option', { name: /Claude Haiku/ }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Choose model' }).textContent).toBe('Claude Haiku');
    });
    expect(chooseModel).toHaveBeenCalledWith('claude', 'haiku');
    expect(chooseService).toHaveBeenCalledWith('claude');
  });
});

test('trình duyệt không nghe được thì không có nút nói', () => {
  expect(screen.queryByRole('button', { name: 'Dictate' })).toBeNull();
});

test('nói thành chữ nối vào câu đang gõ, đóng khung thì thôi nghe', async () => {
  cleanup();
  type Heard = { resultIndex: number; results: { isFinal: boolean; 0: { transcript: string } }[] };
  const made: { onresult: (event: Heard) => void; abort: () => void }[] = [];
  class Recognizer {
    onresult = () => undefined;
    abort = vi.fn();
    start = vi.fn();
    stop = vi.fn();
    constructor() {
      made.push(this);
    }
  }
  vi.stubGlobal('webkitSpeechRecognition', Recognizer);
  assistant.setPanel({ isOpen: true, input: 'Viết về' });
  show();
  await user.click(screen.getByRole('button', { name: 'Dictate' }));
  act(() => {
    made[0]?.onresult({
      resultIndex: 0,
      results: [
        { isFinal: true, 0: { transcript: ' trí tuệ nhân tạo' } },
        { isFinal: false, 0: { transcript: 'dở' } },
      ],
    });
  });
  expect(input().value).toBe('Viết về trí tuệ nhân tạo');
  act(() => {
    assistant.setPanel({ isOpen: false });
  });
  expect(made[0]?.abort).toHaveBeenCalled();
});
