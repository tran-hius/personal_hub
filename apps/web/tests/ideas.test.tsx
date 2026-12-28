import type { Idea } from '@personal-hub/shared';
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { NewArticleButton } from '../src/features/articles/new-article-button.tsx';
import IdeasPage from '../src/pages/admin/ideas.tsx';
import { ARTICLE_ID, articleOf } from './support/article.ts';
import { failure, fakeApi, noContent, ok } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

const IDEAS = '/api/admin/ideas';
const user = userEvent.setup();
const ideaOf = (id: string, text: string): Idea => ({
  id: id.repeat(24),
  text,
  createdAt: '2026-12-29T02:00:00.000Z',
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('ghi ý mới, và biến một ý thành bài nháp thì mở luôn bài đó', async () => {
  let ideas = [ideaOf('a', 'Ý cũ')];
  const api = fakeApi({
    [`GET ${IDEAS}`]: () => ok(ideas),
    [`POST ${IDEAS}`]: ({ body }) => {
      const idea = ideaOf('b', (body as { text: string }).text);
      ideas = [idea, ...ideas];
      return ok(idea);
    },
    [`POST ${IDEAS}/${'b'.repeat(24)}/draft`]: () => ok(articleOf()),
  });
  const router = renderAdmin('/admin/ideas', <IdeasPage />);
  await screen.findByText('Ý cũ');
  await user.type(screen.getByLabelText('New idea'), 'Dòng một{Enter}dòng hai');
  await user.click(screen.getByRole('button', { name: 'Save idea' }));
  await screen.findByText(/dòng hai/, { selector: 'li *' });
  expect(api.sent(`POST ${IDEAS}`)[0]?.body).toEqual({ text: 'Dòng một\ndòng hai' });
  expect(screen.getByLabelText<HTMLTextAreaElement>('New idea').value).toBe('');

  const [first] = screen.getAllByRole('button', { name: /Turn into a draft/ });
  if (first) await user.click(first);
  await waitFor(() => {
    expect(router.state.location.pathname).toBe(`/admin/articles/${ARTICLE_ID}`);
  });
});

test('đang lưu ý này mà gõ tiếp ý khác thì chữ vừa gõ còn nguyên', async () => {
  const answer = Promise.withResolvers<ReturnType<typeof ok>>();
  fakeApi({ [`GET ${IDEAS}`]: () => ok([]), [`POST ${IDEAS}`]: () => answer.promise });
  renderAdmin('/admin/ideas', <IdeasPage />);
  const input = screen.getByLabelText<HTMLTextAreaElement>('New idea');
  await user.type(input, 'Ý một');
  await user.click(screen.getByRole('button', { name: 'Save idea' }));
  await user.clear(input);
  await user.type(input, 'Ý hai');
  answer.resolve(ok(ideaOf('b', 'Ý một')));
  await screen.findByRole('button', { name: 'Save idea' });
  expect(input.value).toBe('Ý hai');
});

test('xóa thì hỏi lại trước, lỗi thì hiện ngay trong hộp hỏi', async () => {
  let ideas = [ideaOf('a', 'Bỏ đi')];
  const answers = [() => failure(500, 'INTERNAL_ERROR'), () => noContent];
  fakeApi({
    [`GET ${IDEAS}`]: () => ok(ideas),
    [`DELETE ${IDEAS}/${'a'.repeat(24)}`]: () => {
      const answer = (answers.shift() ?? (() => noContent))();
      if (answer.status === 204) ideas = [];
      return answer;
    },
  });
  renderAdmin('/admin/ideas', <IdeasPage />);
  await user.click(await screen.findByRole('button', { name: /^Delete/ }));
  await user.click(screen.getByRole('button', { name: 'Delete idea' }));
  await screen.findByRole('alert');
  await user.click(screen.getByRole('button', { name: 'Delete idea' }));
  await screen.findByText(/No ideas yet/);
});

test('bài mới từ một mẫu có sẵn các đề mục, ghi chú thì trống', async () => {
  const api = fakeApi({ 'POST /api/admin/articles': () => ok(articleOf()) });
  const choose = async (name: RegExp) => {
    renderAdmin('/admin', <NewArticleButton />);
    await user.click(screen.getByRole('button', { name: 'New post' }));
    await user.click(await screen.findByRole('menuitem', { name }));
    await screen.findByText('trang khác');
    cleanup();
  };
  await choose(/Explain a concept/);
  await choose(/Note/);
  const [template, note] = api.sent('POST /api/admin/articles').map(({ body }) => body);
  expect(template).toMatchObject({ type: 'post' });
  expect((template as { content: string }).content.match(/^## /gm)?.length).toBeGreaterThan(2);
  expect(note).toEqual({ type: 'note' });
});
