import type { AssistantEvent, RewriteInput } from '@personal-hub/shared';
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanReply, lostMarks, titlesIn } from '../src/features/editor/read-reply.ts';
import { RewriteDialog } from '../src/features/editor/rewrite-dialog.tsx';
import { assistantApi } from '../src/services/assistant-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

const user = userEvent.setup();
const asked: RewriteInput[] = [];
let answers: AssistantEvent[][] = [];
const say = (...parts: string[]): AssistantEvent[] => [
  ...parts.map((delta) => ({ type: 'text' as const, delta })),
  { type: 'done' },
];
beforeEach(() => {
  asked.length = 0;
  vi.spyOn(assistantApi, 'rewrite').mockImplementation(async function* (input) {
    asked.push(input);
    yield* await Promise.resolve(answers.shift() ?? say('Mới'));
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const show = (input: RewriteInput, before = input.text) => {
  const onUse = vi.fn();
  renderAdmin(
    '/admin',
    <RewriteDialog input={input} before={before} onUse={onUse} onClose={() => undefined} />,
  );
  return onUse;
};
const button = (name: string) => screen.findByRole('button', { name });

describe('sửa đoạn đang chọn', () => {
  test('BR-44: bản cũ và bản mới cạnh nhau, chưa bấm thì chưa thay', async () => {
    answers = [say('Ngắn ', 'hơn')];
    const onUse = show({ task: 'shorten', text: 'Một câu dài dòng' });
    await screen.findByText('Ngắn hơn');
    screen.getByText('Một câu dài dòng');
    expect(onUse).not.toHaveBeenCalled();
    await user.click(await button('Replace'));
    expect(onUse).toHaveBeenCalledExactlyOnceWith('Ngắn hơn');
  });

  test('BR-45: mất nguồn hay link thì cảnh báo', async () => {
    answers = [say('Không còn nguồn')];
    show({ task: 'simplify', text: 'Có [@nguon] và https://a.vn/b.' });
    expect((await screen.findByText(/leaves out/)).textContent).toMatch(/\[@nguon\].*a\.vn\/b/);
  });

  test('bấm thử lại thì hỏi lại, đang viết dở thì chưa thay được', async () => {
    let finish: () => void = () => undefined;
    const waiting = new Promise<void>((resolve) => {
      finish = resolve;
    });
    vi.spyOn(assistantApi, 'rewrite').mockImplementationOnce(async function* () {
      yield { type: 'text', delta: 'Nửa ' };
      await waiting;
      yield { type: 'text', delta: 'câu' };
      yield { type: 'done' };
    });
    show({ task: 'proofread', text: 'Chữ' });
    await screen.findByText('Nửa');
    expect(await button('Replace')).toHaveProperty('ariaDisabled', 'true');
    finish();
    await screen.findByText('Nửa câu');
    answers = [say('Lần hai')];
    await user.click(await button('Try again'));
    await screen.findByText('Lần hai');
  });

  test('dịch vụ AI báo lỗi thì hiện lý do, và không thay được', async () => {
    answers = [[{ type: 'error', reason: 'quota', message: 'Hết lượt' }]];
    show({ task: 'shorten', text: 'Chữ' });
    expect((await screen.findByRole('alert')).textContent).toContain('Hết lượt');
    expect(await button('Replace')).toHaveProperty('ariaDisabled', 'true');
  });
});

test('gợi ý tiêu đề: chọn một trong các dòng', async () => {
  answers = [say('1. RAG là gì\n2. "Hỏi tài liệu của trường"\n')];
  const onUse = show({ task: 'titles', text: 'Bài' }, 'Tên đang dùng');
  await waitFor(() => {
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });
  screen.getByText('Tên đang dùng');
  await user.click(screen.getByLabelText('Hỏi tài liệu của trường'));
  await user.click(await button('Use this title'));
  expect(onUse).toHaveBeenCalledExactlyOnceWith('Hỏi tài liệu của trường');
});

test('đọc câu trả lời của model', () => {
  expect(cleanReply('<text>\nChữ\n</text>')).toBe('Chữ');
  expect(cleanReply('```markdown\nChữ\n```')).toBe('Chữ');
  expect(cleanReply('```js\na\n```')).toBe('```js\na\n```');
  expect(titlesIn('- A\n* B\n3) C\n\n2026 nhìn lại\n**Đậm**')).toEqual([
    'A',
    'B',
    'C',
    '2026 nhìn lại',
    'Đậm',
  ]);
  expect(lostMarks('![](https://a.vn/x.png) [@a] [@b]', '[@b] https://a.vn/x.png')).toEqual([
    '[@a]',
  ]);
});

test('BR-45: nhận ra mọi kiểu link và ảnh, kể cả link trong trang', () => {
  const before =
    '[bài cũ](/posts/a "Tên") ![hình](/img/a.png) [thư](mailto:a@b.vn) [sách][ref] [^1] <https://c.vn>';
  expect(lostMarks(before, 'không còn gì')).toEqual([
    '/posts/a',
    '/img/a.png',
    'mailto:a@b.vn',
    '[ref]',
    '[^1]',
    'https://c.vn',
  ]);
  expect(lostMarks(before, before)).toEqual([]);
});
