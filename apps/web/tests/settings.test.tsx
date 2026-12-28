import type { Settings, SiteBuild, UpdateSettingsInput } from '@personal-hub/shared';
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MarkdownInput } from '../src/features/editor/markdown-input.tsx';
import { SiteBuildStatus } from '../src/features/settings/site-build-status.tsx';
import SettingsPage from '../src/pages/admin/settings.tsx';
import { failure, fakeApi, ok } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

vi.mock('../src/features/editor/markdown-input.tsx', () => ({
  MarkdownInput: ({ value, onChange, label }: Parameters<typeof MarkdownInput>[0]) => (
    <textarea
      aria-label={label}
      value={value}
      onChange={({ target }) => {
        onChange(target.value);
      }}
    />
  ),
}));

const NOW = '2026-12-27T02:00:00.000Z';
const user = userEvent.setup();
const buildOf = (state: SiteBuild['state']): SiteBuild => ({
  state,
  contentVersion: 2,
  publishedVersion: 1,
  requestedAt: NOW,
  error: null,
});

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('hai cửa sổ: lưu đè chỉ đè phần mình sửa', async () => {
  let stored: Settings = {
    defaultSort: 'newest',
    aboutContent: 'cũ',
    slogan: 'Slogan cũ',
    nowLearning: '',
    nowLearningAt: null,
    intro: '',
    version: 1,
    updatedAt: NOW,
  };
  fakeApi({
    'GET /api/admin/site-build': () => ok(buildOf('up_to_date')),
    'GET /api/admin/settings': () => ok(stored),
    'PATCH /api/admin/settings': ({ body }) => {
      const { version, ...input } = body as UpdateSettingsInput;
      if (version !== stored.version)
        return failure(409, 'VERSION_CONFLICT', { currentVersion: stored.version });
      stored = { ...stored, ...(input as Partial<Settings>), version: version + 1 };
      return ok(stored);
    },
  });
  renderAdmin('/admin/settings', <SettingsPage />);
  const about = await screen.findByLabelText<HTMLTextAreaElement>('About page content');
  stored = { ...stored, defaultSort: 'oldest', version: 2 };
  await user.type(about, ' và mới');
  await user.type(screen.getByLabelText('Slogan'), ' sửa');
  await user.type(screen.getByLabelText('Now learning'), 'RAG');
  await user.click(screen.getByRole('button', { name: 'Save settings' }));
  await user.click(await screen.findByRole('button', { name: 'Overwrite with this version' }));
  await screen.findByText('Saved');
  expect(stored).toMatchObject({
    aboutContent: 'cũ và mới',
    slogan: 'Slogan cũ sửa',
    nowLearning: 'RAG',
    defaultSort: 'oldest',
  });
});

test.each([
  ['đang cập nhật', () => ok(buildOf('updating')), /is updating/],
  ['cập nhật lỗi', () => ok(buildOf('failed')), /update failed/],
  ['không hỏi được trạng thái', () => failure(500, 'INTERNAL_ERROR'), /Couldn't check/],
])('trang công khai %s thì báo ở mọi trang', async (_name, answer, text) => {
  fakeApi({ 'GET /api/admin/site-build': answer });
  renderAdmin('/admin', <SiteBuildStatus />);
  await waitFor(() => {
    screen.getByText(text);
  });
});
