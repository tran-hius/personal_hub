import type { AuditLog, DeviceSession, MediaItem, Stats } from '@personal-hub/shared';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { describeActivity } from '../src/features/activity/describe-activity.ts';
import { unsavedWork } from '../src/features/auth/unsaved-work.ts';
import { CommandButton } from '../src/features/command/command-button.tsx';
import { MediaPicker } from '../src/features/media/media-picker.tsx';
import { StatsCard } from '../src/features/stats/stats-card.tsx';
import ActivityPage from '../src/pages/admin/activity.tsx';
import MediaPage from '../src/pages/admin/media.tsx';
import { ARTICLE_ID, articleOf } from './support/article.ts';
import { failure, fakeApi, noContent, ok } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';
import { VisibleObserver } from './support/visible-observer.ts';

const NOW = '2026-12-27T02:00:00.000Z';
const page = (total: number) => ({ page: 1, pageSize: 20, total });
const user = userEvent.setup();
beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('IntersectionObserver', VisibleObserver);
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('lượt xem', () => {
  const statsOf = (days: number, views: number): Stats => ({
    daily: Array.from({ length: days }, (_, index) => ({
      day: new Date(Date.UTC(2026, 10, 1 + index)).toISOString().slice(0, 10),
      views,
    })),
    total: days * views,
    previousTotal: days,
    topArticles: [{ id: ARTICLE_ID, title: 'Bài hay', views }],
    referrers: [{ host: 'google.com', views }],
  });

  test('đổi khoảng ngày, so với khoảng trước, và có bảng số cho trình đọc màn hình', async () => {
    fakeApi({
      'GET /api/admin/stats': ({ path }) =>
        ok(statsOf(Number(new URLSearchParams(path.split('?')[1]).get('days')), 3)),
    });
    renderAdmin('/admin', <StatsCard />);
    await screen.findByText('Up 200% from the previous 7 days');
    screen.getByText('21');
    expect(screen.getByRole('table').querySelectorAll('tr')).toHaveLength(7);
    await user.click(screen.getByRole('button', { name: '30 days' }));
    await screen.findByText('90');
    expect(screen.getByRole('link', { name: 'Bài hay' }).getAttribute('href')).toBe(
      `/admin/articles/${ARTICLE_ID}`,
    );
  });

  test('chưa có lượt xem thì vẫn thấy biểu đồ, kèm lời giải thích', async () => {
    fakeApi({
      'GET /api/admin/stats': () =>
        ok({ ...statsOf(7, 0), previousTotal: 0, topArticles: [], referrers: [] }),
    });
    renderAdmin('/admin', <StatsCard />);
    await screen.findByText(/No views yet/);
    expect(screen.getByRole('table').querySelectorAll('tr')).toHaveLength(7);
  });
});

describe('hoạt động', () => {
  const log = (change: Partial<AuditLog>): AuditLog => ({
    id: ARTICLE_ID,
    action: 'login',
    actor: 'owner',
    result: 'success',
    target: null,
    at: NOW,
    ...change,
  });

  test.each([
    [{}, 'Signed in'],
    [{ actor: 'unknown', result: 'failure' }, 'Someone entered a wrong sign-in password'],
    [
      { action: 'second_step_failed', actor: 'unknown', result: 'failure' },
      'Right password on a new device, but no valid code yet',
    ],
    [{ action: 'article_publish', target: { id: ARTICLE_ID, title: 'A' } }, 'Published "A"'],
    [
      { action: 'article_purge', actor: 'system', target: { id: ARTICLE_ID, title: 'A' } },
      'Permanently deleted "A", expired in trash',
    ],
  ] as const)('câu mô tả %#', (change, text) => {
    expect(describeActivity(log(change))).toBe(text);
  });

  test('đăng xuất một thiết bị khác, không có nút cho thiết bị đang dùng', async () => {
    const sessionOf = (id: string, isCurrent: boolean): DeviceSession => ({
      id: `00000000-0000-4000-8000-00000000000${id}`,
      device: isCurrent ? 'Chrome on Windows' : 'Safari on iPhone',
      startedAt: NOW,
      lastUsedAt: NOW,
      isCurrent,
    });
    let sessions = [sessionOf('1', true), sessionOf('2', false)];
    const REVOKE = `DELETE /api/admin/sessions/${sessions[1]?.id}`;
    const api = fakeApi({
      'GET /api/admin/audit-logs': () => ok([log({})], page(1)),
      'GET /api/admin/sessions': () => ok(sessions),
      [REVOKE]: () => {
        sessions = sessions.slice(0, 1);
        return noContent;
      },
    });
    renderAdmin('/admin/activity', <ActivityPage />);
    await user.click(await screen.findByRole('button', { name: 'Sign out Safari on iPhone' }));
    await waitFor(() => {
      expect(screen.queryByText('Safari on iPhone')).toBeNull();
    });
    screen.getByText('This device');
    expect(screen.queryByRole('button', { name: /Sign out/ })).toBeNull();
    expect(api.sent(REVOKE)).toHaveLength(1);
  });
});

describe('kho ảnh', () => {
  const mediaOf = (id: string, change: Partial<MediaItem> = {}): MediaItem => ({
    id: id.repeat(24),
    url: `https://res.cloudinary.com/a/image/upload/v1/${id}.png`,
    alt: `ảnh ${id}`,
    width: 800,
    height: 600,
    createdAt: NOW,
    usedBy: [],
    isInAbout: false,
    cleanupAt: null,
    ...change,
  });

  test('nói rõ ảnh dùng ở đâu và ảnh nào sắp bị xóa', async () => {
    const usedBy = [
      { id: ARTICLE_ID, title: 'Đang dùng', isInTrash: false },
      { id: 'e'.repeat(24), title: 'Đã bỏ', isInTrash: true },
    ];
    fakeApi({
      'GET /api/admin/media': () =>
        ok([mediaOf('a', { usedBy }), mediaOf('b', { cleanupAt: NOW }), mediaOf('c')], page(3)),
    });
    renderAdmin('/admin/media', <MediaPage />);
    await screen.findByRole('link', { name: 'Đang dùng' });
    screen.getByText('Đã bỏ (in trash)');
    screen.getByText(/Not used anywhere. Will be deleted after/);
    screen.getByText('Only used in an earlier version of a post');
  });

  test('chọn ảnh cũ thì nhận đúng ảnh gốc, không phải địa chỉ bản thu nhỏ', async () => {
    const onChosen = vi.fn();
    fakeApi({ 'GET /api/admin/media': () => ok([mediaOf('a')], page(1)) });
    renderAdmin('/admin', <MediaPicker onChosen={onChosen} />);
    const choice = await screen.findByRole('button', { name: 'ảnh a' });
    expect(within(choice).getByRole('presentation').getAttribute('src')).toContain('w_240');
    await user.click(choice);
    const { id, url, alt, width, height } = mediaOf('a');
    expect(onChosen).toHaveBeenCalledWith({ id, url, alt, width, height });
  });
});

describe('mở nhanh', () => {
  test('Ctrl+K, gõ không dấu, chọn bằng phím', async () => {
    fakeApi({
      'GET /api/admin/articles': () => ok([articleOf({ title: 'Ngọn đồi' })], page(1)),
    });
    const router = renderAdmin('/admin', <CommandButton />);
    await user.keyboard('{Control>}k{/Control}');
    await screen.findByRole('option', { name: /Overview/ });
    await user.type(screen.getByRole('combobox'), 'ngon doi');
    await screen.findByRole('option', { name: /Ngọn đồi/ });
    await user.keyboard('{Enter}');
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/admin/articles/${ARTICLE_ID}`);
    });
  });

  test('gõ một ý rồi lưu vào hộp, ô nhập trống để ghi ý tiếp theo', async () => {
    const api = fakeApi({
      'GET /api/admin/articles': () => ok([], page(0)),
      'GET /api/admin/ideas': () => ok([]),
      'POST /api/admin/ideas': ({ body }) =>
        ok({ id: ARTICLE_ID, createdAt: '2026-12-29T02:00:00.000Z', ...(body as object) }),
    });
    // Ghi ý không rời trang, nên đang viết dở bài vẫn ghi được.
    unsavedWork.set(true);
    renderAdmin('/admin', <CommandButton />);
    await user.click(screen.getByRole('button', { name: /Quick open/ }));
    expect(screen.queryByRole('option', { name: /Save as an idea/ })).toBeNull();
    await user.type(screen.getByRole('combobox'), 'Vì sao cần RAG');
    screen.getByRole('option', { name: /Save as an idea/ });
    await user.keyboard('{Enter}');
    await screen.findByText(/Saved to Ideas/);
    expect(api.sent('POST /api/admin/ideas')[0]?.body).toEqual({ text: 'Vì sao cần RAG' });
    expect(screen.getByRole<HTMLInputElement>('combobox').value).toBe('');
    unsavedWork.set(false);
  });

  test('đang lưu ý thì chưa đóng được, lưu hỏng thì thấy lỗi và chữ còn nguyên', async () => {
    const answer = Promise.withResolvers<ReturnType<typeof failure>>();
    fakeApi({
      'GET /api/admin/articles': () => ok([], page(0)),
      'POST /api/admin/ideas': () => answer.promise,
    });
    renderAdmin('/admin', <CommandButton />);
    await user.click(screen.getByRole('button', { name: /Quick open/ }));
    await user.type(screen.getByRole('combobox'), 'Đừng mất{Enter}');
    await screen.findByText('Saving the idea...');
    await user.keyboard('{Escape}');
    answer.resolve(failure(409, 'IDEA_LIMIT_REACHED'));
    await screen.findByRole('alert');
    expect(screen.getByRole<HTMLInputElement>('combobox').value).toBe('Đừng mất');
  });

  test('đang có phần chưa lưu thì không tạo bài mới, để không sót bài trống', async () => {
    const api = fakeApi({ 'GET /api/admin/articles': () => ok([], page(0)) });
    unsavedWork.set(true);
    renderAdmin('/admin', <CommandButton />);
    await user.click(screen.getByRole('button', { name: /Quick open/ }));
    await user.keyboard('{Enter}');
    await screen.findByText('Save the current post before creating a new one.');
    expect(api.sent('POST /api/admin/articles')).toHaveLength(0);
    unsavedWork.set(false);
  });

  test('tạo bài bị lỗi thì báo ngay trong bảng lệnh', async () => {
    fakeApi({
      'GET /api/admin/articles': () => ok([], page(0)),
      'POST /api/admin/articles': () => failure(500, 'INTERNAL_ERROR'),
    });
    renderAdmin('/admin', <CommandButton />);
    await user.click(screen.getByRole('button', { name: /Quick open/ }));
    await user.keyboard('{Enter}');
    await screen.findByRole('alert');
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('option', { selected: true }).textContent).toContain('Overview');
  });
});
