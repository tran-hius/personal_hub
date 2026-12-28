import type { AdminArticle, UpdateArticleInput } from '@personal-hub/shared';
import { act as inReact, cleanup, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { assistantApi } from '../src/services/assistant-api.ts';
import { assistant } from '../src/features/assistant/assistant-store.ts';
import type { MarkdownInput } from '../src/features/editor/markdown-input.tsx';
import { ArticleEditor } from '../src/features/editor/article-editor.tsx';
import { localBackup } from '../src/features/editor/local-backup.ts';
import { unsavedWork } from '../src/features/auth/unsaved-work.ts';
import type { ArticleFields } from '../src/features/editor/article-fields.ts';
import type { ArticleForm } from '../src/features/editor/use-article-form.ts';
import { useAutosave } from '../src/features/editor/use-autosave.ts';
import type { SaveArticle } from '../src/features/editor/use-save-article.ts';
import { ARTICLE_ID, articleOf } from './support/article.ts';
import { failure, fakeApi, ok } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

// CodeMirror cần đo kích thước thật mà jsdom không có. Ô soạn thật được thử trên trình duyệt.
vi.mock('../src/features/editor/markdown-input.tsx', () => ({
  MarkdownInput: ({ value, onChange, onPasteText, label }: Parameters<typeof MarkdownInput>[0]) => (
    <textarea
      aria-label={label}
      value={value}
      onPaste={(event) => {
        if (value === '' && onPasteText?.(event.clipboardData.getData('text/plain')))
          event.preventDefault();
      }}
      onChange={({ target }) => {
        onChange(target.value);
      }}
    />
  ),
}));

// jsdom không vẽ được canvas. Ảnh thật được xem trên trình duyệt.
vi.mock('../src/features/media/draw-cover.ts', () => ({
  drawCover: (title: string) => Promise.resolve(new File([title], 'cover.jpg')),
}));
vi.mock('../src/services/media-api.ts', () => ({
  uploadImage: (_file: File, alt: string) =>
    Promise.resolve({
      id: 'c'.repeat(24),
      url: 'https://a.vn/c.jpg',
      alt,
      width: 1200,
      height: 630,
    }),
}));

const PATH = `/api/admin/articles/${ARTICLE_ID}`;
const SAVE = `PATCH ${PATH}`;
const OLD_REVISION = {
  id: 'b'.repeat(24),
  title: 'Tên cũ',
  savedAt: '2026-12-26T02:00:00.000Z',
};
const user = userEvent.setup();

/** Máy chủ giả giữ một bài, tăng phiên bản và báo xung đột như máy chủ thật. */
function serve(initial: AdminArticle) {
  let stored = initial;
  const conflict = () => failure(409, 'VERSION_CONFLICT', { currentVersion: stored.version });
  const act = (body: unknown, change: Partial<AdminArticle>) => {
    if ((body as UpdateArticleInput).version !== stored.version) return conflict();
    stored = { ...stored, ...change, version: stored.version + 1 };
    return ok(stored);
  };
  const api = fakeApi({
    'GET /api/admin/topics': () => ok([]),
    [`GET ${PATH}`]: () => ok(stored),
    [`GET ${PATH}/revisions`]: () => ok([OLD_REVISION]),
    [`GET ${PATH}/revisions/${OLD_REVISION.id}`]: () =>
      ok({ ...OLD_REVISION, excerpt: 'Mô tả', content: 'Nội dung cũ', references: [] }),
    [SAVE]: ({ body }) => {
      const { version, ...input } = body as UpdateArticleInput;
      if (version !== stored.version) return conflict();
      stored = { ...stored, ...(input as Partial<AdminArticle>), version: version + 1 };
      return ok(stored);
    },
    [`POST ${PATH}/publish`]: ({ body }) => act(body, { status: 'published' }),
    [`POST ${PATH}/unpublish`]: ({ body }) => act(body, { status: 'draft' }),
    [`POST ${PATH}/pin`]: ({ body }) => act(body, { pinned: true }),
  });
  return {
    ...api,
    stored: () => stored,
    /** Lưu từ một cửa sổ khác. */
    editElsewhere: (change: Partial<AdminArticle>) => {
      stored = { ...stored, ...change, version: stored.version + 1 };
    },
  };
}

const openEditor = (article: AdminArticle) =>
  renderAdmin(`/admin/articles/${ARTICLE_ID}`, <ArticleEditor initial={article} />);
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const excerpt = () => screen.getByLabelText<HTMLTextAreaElement>('Excerpt');
const content = () => screen.getByLabelText<HTMLTextAreaElement>('Post content');
const saved = () => screen.findByText(/, saved /);

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.unstubAllGlobals();
});

describe('dán nguyên một file .md', () => {
  const FILE = [
    '---',
    'title: "Tên trong file"',
    'excerpt: "Mô tả trong file"',
    'references: [{"key":"nguon","type":"web","title":"Nguồn"}]',
    '---',
    '',
    '# Tên trong file',
    '',
    'Mở bài [@nguon].',
  ].join('\n');
  const title = () => screen.getByLabelText<HTMLTextAreaElement>('Title');
  const paste = async (text: string) => {
    await user.click(content());
    await user.paste(text);
  };

  test('tiêu đề, mô tả và nguồn về đúng ô của nó, nội dung không còn phần đầu', async () => {
    openEditor(articleOf({ title: '', excerpt: '', content: '' }));
    await paste(FILE);
    expect([title().value, excerpt().value, content().value]).toEqual([
      'Tên trong file',
      'Mô tả trong file',
      'Mở bài [@nguon].',
    ]);
    expect(screen.getByRole('tab', { name: 'Sources (1)' })).toBeTruthy();
    expect(screen.getByText('Read from the pasted file: title, excerpt, 1 source.')).toBeTruthy();
  });

  test('giữ tiêu đề đã gõ, và chữ thường thì dán như bình thường', async () => {
    openEditor(articleOf({ title: 'Tên đã gõ', excerpt: '', content: '' }));
    await paste('## Chỉ là một đoạn');
    expect(content().value).toBe('## Chỉ là một đoạn');
    await user.clear(content());
    await paste('# Tên khác\n\nNội dung');
    expect([title().value, content().value]).toEqual(['Tên đã gõ', 'Nội dung']);
  });
});

describe('lưu', () => {
  test('Ctrl+S gửi đúng phần đã sửa và phiên bản đang thấy', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    expect(button('Save')).toHaveProperty('ariaDisabled', 'true');
    await user.type(excerpt(), ' mới');
    screen.getByText('Draft, unsaved changes');
    await user.keyboard('{Control>}s{/Control}');
    await saved();
    expect(api.sent(SAVE).map(({ body }) => body)).toEqual([{ version: 1, excerpt: 'Mô tả mới' }]);
    await user.keyboard('{Control>}s{/Control}');
    expect(api.sent(SAVE)).toHaveLength(1);
  });

  test('hai lần lưu sát nhau chỉ gửi một request', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    await user.type(content(), '!');
    inReact(() => {
      const press = () =>
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true }));
      press();
      press();
    });
    await saved();
    expect(api.sent(SAVE)).toHaveLength(1);
  });

  test('mất mạng thì báo ngay, có mạng lại cũng không tự gửi', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    await user.type(content(), '!');
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    window.dispatchEvent(new Event('offline'));
    const online = globalThis.fetch;
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('mất mạng')));
    await user.click(button('Publish'));
    await screen.findByRole('alert');
    vi.stubGlobal('fetch', online);
    vi.restoreAllMocks();
    window.dispatchEvent(new Event('online'));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(api.stored()).toMatchObject({ status: 'draft', version: 1 });
    screen.getByText('Draft, unsaved changes');
  });

  test('chủ đề đã bị xóa thì hiện ra để bỏ chọn', async () => {
    const topic = { id: 'a'.repeat(24), name: 'AI', slug: 'ai' };
    serve(articleOf({ topics: [topic] }));
    openEditor(articleOf({ topics: [topic] }));
    await user.click(screen.getByRole('tab', { name: 'Details' }));
    await user.click(await screen.findByLabelText('Deleted topic'));
    expect(screen.queryByLabelText('Deleted topic')).toBeNull();
  });

  test('đăng bài khi còn phần chưa lưu thì lưu trước rồi mới đăng', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    await user.type(content(), '!');
    await user.click(button('Publish'));
    await screen.findByText(/^Published, saved/);
    expect(api.calls.map(({ method, path }) => `${method} ${path}`).slice(-2)).toEqual([
      SAVE,
      `POST ${PATH}/publish`,
    ]);
    expect(api.stored()).toMatchObject({ status: 'published', content: 'Content!' });
  });

  test('chưa đủ điều kiện đăng thì chỉ rõ từng chỗ', async () => {
    fakeApi({
      'GET /api/admin/topics': () => ok([]),
      [`POST ${PATH}/publish`]: () =>
        failure(422, 'ARTICLE_NOT_PUBLISHABLE', [
          { field: 'excerpt', issue: 'REQUIRED', line: null },
          { field: 'content', issue: 'CITATION_UNKNOWN', line: 7 },
        ]),
    });
    openEditor(articleOf());
    await user.click(button('Publish'));
    await screen.findByText('The post is missing its excerpt.');
    screen.getByText(/Line 7: this citation has no/);
    button('Go to line 7');
  });
});

describe('tự lưu bài nháp', () => {
  const PATIENT = { timeout: 10_000 };
  const later = (milliseconds: number) =>
    inReact(() => new Promise((resolve) => setTimeout(resolve, milliseconds)));

  test('ngừng gõ thì tự lưu, gõ tiếp thì lưu tiếp', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    await user.type(excerpt(), ' a');
    await waitFor(() => {
      expect(api.stored()).toMatchObject({ excerpt: 'Mô tả a' });
    }, PATIENT);
    await saved();
    await user.type(excerpt(), 'b');
    await waitFor(() => {
      expect(api.stored()).toMatchObject({ excerpt: 'Mô tả ab' });
    }, PATIENT);
  });

  test('đang gõ liên tục thì đợi, mỗi lần gõ là hẹn lại từ đầu', () => {
    vi.useFakeTimers();
    const run = vi.fn();
    const stateOf = (excerptText: string) => ({
      article: articleOf(),
      fields: { type: 'post', excerpt: excerptText },
      isDirty: true,
    });
    const saving = { hasConflict: false, run } as unknown as SaveArticle;
    const { rerender } = renderHook(
      (form) => {
        useAutosave(form as unknown as ArticleForm, saving);
      },
      { initialProps: stateOf('a') },
    );
    vi.advanceTimersByTime(2900);
    rerender(stateOf('ab'));
    vi.advanceTimersByTime(2900);
    expect(run).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(run).toHaveBeenCalledExactlyOnceWith('autosave');
    vi.advanceTimersByTime(60_000);
    expect(run).toHaveBeenCalledOnce();
  });

  test('bài đã đăng thì không bao giờ tự lưu', async () => {
    const published = articleOf({ status: 'published' });
    const api = serve(published);
    openEditor(published);
    await user.type(excerpt(), ' dở');
    await later(3500);
    expect(api.sent(SAVE)).toHaveLength(0);
  });

  test('tự lưu gặp xung đột: không bật hộp thoại giữa lúc gõ, chữ đang gõ còn nguyên', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    api.editElsewhere({ title: 'Người khác sửa' });
    await user.type(excerpt(), ' a');
    await screen.findByText(/Autosave is paused/, {}, PATIENT);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(excerpt());
    await user.keyboard(' b c');
    expect(excerpt().value).toBe('Mô tả a b c');
    await later(3300);
    expect(api.sent(SAVE)).toHaveLength(1);

    // Chỉ khi tự bấm thì mới hỏi giữ bản nào.
    await user.click(button('Choose a version'));
    await screen.findByRole('dialog');
    await user.click(button('Overwrite with this version'));
    await saved();
    expect(api.stored()).toMatchObject({ title: 'Người khác sửa', excerpt: 'Mô tả a b c' });
  });

  test('lần lưu đã tới nơi nhưng mất câu trả lời thì không báo xung đột với chính mình', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    await user.type(excerpt(), ' a');
    api.editElsewhere({ excerpt: 'Mô tả a' });
    await user.click(button('Save'));
    await saved();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.stored()).toMatchObject({ version: 2, excerpt: 'Mô tả a' });
  });

  test('AC-69: đánh dấu sẵn sàng ở cửa sổ khác thì vẫn lưu tiếp, dấu không mất', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    api.editElsewhere({ isReady: true });
    await user.type(excerpt(), ' a');
    await user.click(button('Save'));
    await saved();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.stored()).toMatchObject({ isReady: true, excerpt: 'Mô tả a' });
  });

  test('BR-49: vừa được đăng ở nơi khác thì phần viết dở không tự ra công khai', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    api.editElsewhere({ status: 'published' });
    await user.type(excerpt(), ' dở');
    await screen.findByText(/Autosave is paused/, {}, PATIENT);
    expect(api.stored().excerpt).toBe('Mô tả');
  });

  test('BR-49: vừa được gỡ ở nơi khác thì vẫn lưu tiếp, vì bản nháp không ai thấy', async () => {
    const published = articleOf({ status: 'published', slugLocked: true });
    const api = serve(published);
    openEditor(published);
    api.editElsewhere({ status: 'draft' });
    await user.type(excerpt(), ' a');
    await user.click(button('Save'));
    await waitFor(() => {
      expect(api.stored().excerpt).toBe('Mô tả a');
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('bài đã được đăng ở nơi khác thì hộp thoại nói rõ người đọc sẽ thấy ngay', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    api.editElsewhere({ title: 'Đã đăng', status: 'published' });
    await user.type(excerpt(), ' a');
    await user.click(button('Save'));
    await screen.findByText(/readers will see it right away/i);
  });

  test('đổi loại bài thì đợi bấm Save, vì ghi chú sẽ thay tiêu đề và mô tả', () => {
    vi.useFakeTimers();
    const run = vi.fn();
    const saving = { hasConflict: false, run } as unknown as SaveArticle;
    const form = { article: articleOf(), fields: { type: 'note' }, isDirty: true };
    renderHook(() => {
      useAutosave(form as unknown as ArticleForm, saving);
    });
    vi.advanceTimersByTime(10_000);
    expect(run).not.toHaveBeenCalled();
  });
});

test('ghi chú không hỏi tiêu đề và mô tả, và phần kiểm tra không đòi hai thứ đó', async () => {
  const note = articleOf({ type: 'note', title: '', excerpt: '', content: 'Mẹo nhỏ' });
  serve(note);
  openEditor(note);
  expect(screen.queryByLabelText('Title')).toBeNull();
  expect(screen.queryByLabelText('Excerpt')).toBeNull();
  await user.click(screen.getByRole('tab', { name: 'Review' }));
  expect(screen.queryByText(/title|excerpt|cover/i, { selector: 'li *' })).toBeNull();
});

test('tạo ảnh bìa từ tiêu đề: ảnh hiện ra để xem trước, lưu thì mới gắn vào bài', async () => {
  const api = serve(articleOf());
  openEditor(articleOf());
  await user.click(screen.getByRole('tab', { name: 'Details' }));
  await user.click(button('Make a cover from the title'));
  await screen.findByRole('img', { name: /Post/ });
  expect(api.sent(SAVE)).toHaveLength(0);
  await user.click(button('Save'));
  await saved();
  expect(api.sent(SAVE)[0]?.body).toMatchObject({ coverMediaId: 'c'.repeat(24) });
});

test('viết bài đăng mạng xã hội: mở trợ lý với câu lệnh soạn sẵn, chưa gửi gì', async () => {
  serve(articleOf());
  openEditor(articleOf());
  await user.click(button('More actions'));
  await user.click(await screen.findByRole('menuitem', { name: 'Write a social post' }));
  const { isOpen, input, sharesDraft, conversation } = assistant.state.get();
  expect([isOpen, sharesDraft, conversation.messages]).toEqual([true, true, []]);
  expect(input).toMatch(/Facebook/);
});

describe('gỡ và ghim', () => {
  const published = (change: Partial<AdminArticle> = {}) =>
    articleOf({ status: 'published', slugLocked: true, ...change });
  const choose = async (name: string) => {
    await user.click(button('More actions'));
    await user.click(await screen.findByRole('menuitem', { name }));
  };

  test('không đưa phần đang viết dở ra công khai, và phần đó vẫn còn để lưu sau', async () => {
    const api = serve(published());
    openEditor(published());
    await user.type(content(), ' viết dở');
    await choose('Pin to top');
    await waitFor(() => {
      expect(api.stored().pinned).toBe(true);
    });
    expect(api.stored().content).toBe('Content');
    await screen.findByText('Published, unsaved changes');
    await user.click(button('Save'));
    await saved();
    expect(api.stored().content).toBe('Content viết dở');
  });

  test('ghim ở cửa sổ khác rồi gỡ ở đây: chữ không ai sửa nên lưu tiếp, không báo xung đột', async () => {
    const api = serve(published());
    openEditor(published());
    await user.type(content(), ' của mình');
    api.editElsewhere({ pinned: true });
    await choose('Unpublish');
    await screen.findByText('Draft, unsaved changes');
    await user.click(button('Save'));
    await saved();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.stored()).toMatchObject({ pinned: true, content: 'Content của mình' });
  });

  test('bài đã sửa ở nơi khác: vẫn gỡ được, nhưng lưu phần viết dở thì vẫn hỏi', async () => {
    const api = serve(published());
    openEditor(published());
    api.editElsewhere({ content: 'người kia' });
    await user.type(content(), ' của mình');
    await choose('Unpublish');
    await screen.findByText('Draft, unsaved changes');
    expect(api.stored()).toMatchObject({ status: 'draft', content: 'người kia' });
    await user.click(button('Save'));
    await screen.findByText('This post was edited somewhere else');
  });
});

describe('hai cửa sổ cùng sửa', () => {
  const setup = async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    api.editElsewhere({ excerpt: 'từ cửa sổ khác' });
    await user.type(content(), ' của mình');
    await user.click(button('Save'));
    await screen.findByText('This post was edited somewhere else');
    expect(api.stored()).toMatchObject({ content: 'Content', version: 2 });
    return api;
  };

  test('lưu đè: chỉ đè phần mình sửa, phần người kia sửa còn nguyên', async () => {
    const api = await setup();
    await user.click(button('Overwrite with this version'));
    await saved();
    expect(api.stored()).toMatchObject({
      content: 'Content của mình',
      excerpt: 'từ cửa sổ khác',
      version: 3,
    });
    expect(excerpt().value).toBe('từ cửa sổ khác');
  });

  test('đang đăng bài mà gặp xung đột: lưu đè xong thì đăng luôn', async () => {
    const api = serve(articleOf());
    openEditor(articleOf());
    api.editElsewhere({ excerpt: 'từ cửa sổ khác' });
    await user.type(content(), '!');
    await user.click(button('Publish'));
    await user.click(await screen.findByRole('button', { name: 'Overwrite with this version' }));
    await screen.findByText(/^Published, saved/);
    expect(api.stored()).toMatchObject({ status: 'published', content: 'Content!' });
  });

  test('lấy bản trên máy chủ', async () => {
    await setup();
    await user.click(button('Use the server version'));
    await waitFor(() => {
      expect(content().value).toBe('Content');
    });
    expect(excerpt().value).toBe('từ cửa sổ khác');
  });

  test('đóng hộp thoại thì phần đang viết còn nguyên và chưa có gì bị ghi đè', async () => {
    const api = await setup();
    await user.click(button('Close'));
    expect(content().value).toBe('Content của mình');
    expect(api.stored().version).toBe(2);
  });
});

describe('lịch sử và file', () => {
  const openHistory = async (article = articleOf()) => {
    const api = serve(article);
    openEditor(article);
    await user.click(screen.getByRole('tab', { name: 'History' }));
    await user.click(await screen.findByRole('button', { name: 'Compare' }));
    await screen.findByLabelText('Differences from the current post');
    screen.getByText('Title then: Tên cũ');
    return api;
  };

  test('mở lại bản cũ thì chưa lưu gì cho tới khi bấm lưu', async () => {
    const api = await openHistory();
    await user.click(button('Reopen this version'));
    expect(content().value).toBe('Nội dung cũ');
    expect(api.stored().content).toBe('Content');
    await user.click(button('Save'));
    await saved();
    expect(api.sent(SAVE)[0]?.body).toEqual({
      version: 1,
      title: 'Tên cũ',
      content: 'Nội dung cũ',
    });
  });

  test('còn phần chưa lưu thì không cho mở bản cũ đè lên', async () => {
    serve(articleOf());
    openEditor(articleOf());
    await user.type(content(), ' viết dở');
    await user.click(screen.getByRole('tab', { name: 'History' }));
    await user.click(await screen.findByRole('button', { name: 'Compare' }));
    await user.click(await screen.findByRole('button', { name: 'Reopen this version' }));
    screen.getByText(/Save your current work first/);
    expect(content().value).toBe('Content viết dở');
  });

  test('nhập từ file .md', async () => {
    serve(articleOf());
    openEditor(articleOf());
    await user.click(button('More actions'));
    await user.click(await screen.findByRole('menuitem', { name: 'Import from .md' }));
    const image = new File(['\u0089PNG\0\0'], 'anh.md', { type: 'text/markdown' });
    await user.upload(await screen.findByLabelText('File Markdown'), image);
    await screen.findByText("This isn't a text file.");
    expect(content().value).toBe('Content');
    const file = new File(['# Tên trong file\n\nChữ trong file'], 'a.md', {
      type: 'text/markdown',
    });
    await user.upload(await screen.findByLabelText('File Markdown'), file);
    await waitFor(() => {
      expect(content().value).toBe('Chữ trong file');
    });
    expect(screen.getByLabelText<HTMLTextAreaElement>('Title').value).toBe('Tên trong file');
  });
});

describe('phần chưa lưu trong trình duyệt', () => {
  /** Phần viết dở do một cửa sổ khác để lại. */
  const leave = (
    changes: Partial<ArticleFields>,
    version = 1,
    savedAt = '2026-12-27T03:00:00Z',
  ) => {
    localBackup.write(localBackup.newKey(ARTICLE_ID), { version, savedAt, changes });
  };
  const kept = () => localBackup.list(ARTICLE_ID).map(({ changes }) => changes);

  test('gõ xong thì được giữ lại, lưu xong thì được xóa', async () => {
    serve(articleOf());
    openEditor(articleOf());
    await user.type(content(), ' thêm');
    await waitFor(() => {
      expect(kept()).toEqual([{ content: 'Content thêm' }]);
    });
    await user.click(button('Save'));
    await saved();
    expect(kept()).toEqual([]);
  });

  test('mở lại thì hỏi, và chưa trả lời thì bản lưu tạm không bị đụng tới', async () => {
    serve(articleOf());
    leave({ content: 'viết dở' });
    openEditor(articleOf());
    await screen.findByText('Unsaved changes');
    expect(kept()).toEqual([{ content: 'viết dở' }]);
    await user.click(button('Restore'));
    expect(content().value).toBe('viết dở');
    expect(kept()).toEqual([{ content: 'viết dở' }]);
  });

  test('giống hệt bản trên máy chủ thì không hỏi', () => {
    serve(articleOf());
    leave({ content: 'Content' });
    openEditor(articleOf());
    expect(screen.queryByText('Unsaved changes')).toBeNull();
    expect(kept()).toEqual([]);
  });

  test('bản tạm cũ hơn máy chủ: lưu thì báo xung đột, và lưu đè không kéo lùi phần mình không sửa', async () => {
    const current = articleOf({ content: 'bản mới', title: 'Tên mới', version: 5 });
    const api = serve(current);
    leave({ content: 'bản cũ viết dở' }, 4);
    openEditor(current);
    await screen.findByText(/on the server has been edited since/);
    await user.click(button('Restore'));
    await user.click(button('Save'));
    await screen.findByText('This post was edited somewhere else');
    expect(api.stored().content).toBe('bản mới');
    await user.click(button('Overwrite with this version'));
    await saved();
    expect(api.stored()).toMatchObject({ content: 'bản cũ viết dở', title: 'Tên mới' });
  });

  test('cửa sổ này lưu xong không xóa phần viết dở của cửa sổ khác', async () => {
    serve(articleOf());
    openEditor(articleOf());
    leave({ content: 'cửa sổ kia' });
    await user.type(excerpt(), '!');
    await user.click(button('Save'));
    await saved();
    expect(kept()).toEqual([{ content: 'cửa sổ kia' }]);
  });

  test('có nhiều bản thì hỏi từng bản, mới nhất trước', async () => {
    serve(articleOf());
    leave({ content: 'cũ hơn' }, 1, '2026-12-27T01:00:00Z');
    leave({ content: 'mới hơn' }, 1, '2026-12-27T02:00:00Z');
    openEditor(articleOf());
    await user.click(await screen.findByRole('button', { name: 'Discard unsaved changes' }));
    expect(kept()).toEqual([{ content: 'cũ hơn' }]);
    await user.click(button('Restore'));
    expect(content().value).toBe('cũ hơn');
  });

  test('trình duyệt chặn lưu tạm thì nói cho người viết biết', async () => {
    serve(articleOf());
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      removeItem: () => undefined,
      setItem: () => {
        throw new Error('hết chỗ');
      },
    });
    const router = openEditor(articleOf());
    await user.type(content(), '!');
    await screen.findByText(/browser blocks local backups/);
    await inReact(() => router.navigate('/admin/topics'));
    await screen.findByText(
      'This browser blocks local backups, so your unsaved changes will be lost.',
    );
  });
});

test('rời trang khi chưa lưu thì hỏi lại', async () => {
  serve(articleOf());
  const router = openEditor(articleOf());
  await user.type(content(), '!');
  await inReact(() => router.navigate('/admin/topics'));
  await user.click(button('Stay'));
  expect(content().value).toBe('Content!');
  await inReact(() => router.navigate('/admin/topics'));
  expect(unsavedWork.get()).toBe(true);
  await user.click(button('Leave'));
  await screen.findByText('trang khác');
  expect(unsavedWork.get()).toBe(false);
  // Rời đi ngay sau khi gõ thì chữ vừa gõ vẫn được giữ.
  expect(localBackup.list(ARTICLE_ID)[0]?.changes).toEqual({ content: 'Content!' });
});

describe('nhờ AI cho cả bài', () => {
  test('BR-44: tiêu đề cũ hiện cạnh gợi ý, dùng rồi vẫn lấy lại được', async () => {
    vi.spyOn(assistantApi, 'rewrite').mockImplementation(async function* () {
      yield* await Promise.resolve([
        { type: 'text' as const, delta: 'Tên mới' },
        { type: 'done' as const },
      ]);
    });
    serve(articleOf());
    openEditor(articleOf());
    const title = () => screen.getByLabelText<HTMLTextAreaElement>('Title').value;
    await user.click(button('AI'));
    await user.click(await screen.findByRole('menuitem', { name: 'Suggest titles' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain('Post');
    await user.click(await screen.findByLabelText('Tên mới'));
    await user.click(button('Use this title'));
    expect(title()).toBe('Tên mới');
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(title()).toBe('Post');
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  test('chưa có chữ thì nhắc ngay trong khung soạn, nên toàn màn hình vẫn thấy', async () => {
    serve(articleOf());
    openEditor(articleOf({ content: '' }));
    await user.click(button('Full screen'));
    await user.click(button('AI'));
    await user.click(await screen.findByRole('menuitem', { name: 'Suggest titles' }));
    const reminder = await screen.findByRole('alert');
    expect(reminder.closest('.fixed')).not.toBeNull();
  });
});
