import type { GlossaryTerm, PublicTerm, TermInput } from '@personal-hub/shared';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ArticleHtml } from '../src/features/markdown/article-html.tsx';
import {
  renderArticle,
  withAnchorPrefix,
} from '../src/features/markdown/render-article.server.tsx';
import GlossaryPage from '../src/pages/admin/glossary.tsx';
import { failure, fakeApi, noContent, ok } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

const termOf = (term: string, ...aliases: string[]): PublicTerm => ({
  term,
  aliases,
  definition: `Nghĩa của ${term}`,
});
const build = (content: string, terms: PublicTerm[]) => {
  const root = document.createElement('div');
  root.innerHTML = renderArticle(content, [], terms);
  return root;
};
const marked = (content: string, ...terms: PublicTerm[]) =>
  [...build(content, terms).querySelectorAll('.term')].map((term) => [
    term.querySelector('button')?.textContent,
    term.querySelector('[popover]')?.textContent,
  ]);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('BR-52, BR-53: đánh dấu thuật ngữ', () => {
  const RAG = termOf('RAG', 'Retrieval-Augmented Generation');

  test('chỉ lần đầu trong bài, cách viết khác cũng là chữ đó, không phân biệt hoa thường', () => {
    expect(marked('Dùng rag. RAG lần nữa.\n\nRetrieval-Augmented Generation.', RAG)).toEqual([
      ['rag', 'Nghĩa của RAG'],
    ]);
    expect(marked('Đây là retrieval-augmented\ngeneration.', RAG)).toHaveLength(1);
  });

  test('phải khớp cả chữ, kể cả chữ tiếng Việt và chữ có ký hiệu', () => {
    expect(marked('fragment, RAGs, RAG_2, đRAG', RAG)).toEqual([]);
    expect(
      marked(
        'Học C++ và mô hình.',
        termOf('C++'),
        termOf('mô'),
        termOf('ô'),
        termOf('a-(b)/[c]{2}$^.|?*'),
      ),
    ).toEqual([
      ['C++', 'Nghĩa của C++'],
      ['mô', 'Nghĩa của mô'],
    ]);
  });

  test('hai mục cùng khớp thì lấy mục dài hơn', () => {
    expect(marked('Fine tuning rồi tuning.', termOf('tuning'), termOf('fine tuning'))).toEqual([
      ['Fine tuning', 'Nghĩa của fine tuning'],
      ['tuning', 'Nghĩa của tuning'],
    ]);
  });

  test('tiêu đề, link và code giữ nguyên, chữ trong bảng và chữ đậm thì vẫn có', () => {
    const content = '## RAG\n\n[RAG](https://a.vn) `RAG`\n\n```\nRAG\n```\n\n**RAG**';
    const root = build(content, [RAG]);
    expect(root.querySelectorAll('.term')).toHaveLength(1);
    expect(root.querySelector('strong .term')).not.toBeNull();
  });

  test('chữ tiếng Việt dán từ nơi khác có dấu tách rời thì vẫn khớp', () => {
    expect(marked('Một mô hình lớn.'.normalize('NFD'), termOf('mô hình'))).toHaveLength(1);
  });

  test('chú thích cuối trang không giành mất lần đầu của chữ trong bài', () => {
    const root = build('Mở đầu[^1].\n\n[^1]: RAG ở đây.\n\nRAG trong bài.', [RAG]);
    expect(root.querySelectorAll('.term')).toHaveLength(1);
    expect(root.querySelector('section .term')).toBeNull();
  });

  test('giải thích chỉ là chữ, không chạy được HTML', () => {
    const root = build('RAG', [{ ...RAG, definition: '<img src=x onerror=alert(1)>' }]);
    expect(root.querySelector('img')).toBeNull();
    expect(root.querySelector('[popover]')?.textContent).toContain('<img');
  });

  test('nút mở đúng giải thích của nó, kể cả khi nhiều ghi chú nằm chung một trang', () => {
    const root = document.createElement('div');
    root.innerHTML = ['a', 'b']
      .map((slug) => withAnchorPrefix(renderArticle('RAG và LLM', [], [RAG, termOf('LLM')]), slug))
      .join('');
    const buttons = [...root.querySelectorAll('button')];
    const targets = buttons.map((button) => button.getAttribute('popovertarget'));
    expect(new Set(targets).size).toBe(4);
    for (const [index, button] of buttons.entries())
      expect(button.nextElementSibling?.id).toBe(targets[index]);
  });

  test('rê chuột thì hiện, ra khỏi chữ thì ẩn, chạm bằng tay thì để trình duyệt lo', () => {
    render(<ArticleHtml html={renderArticle('Dùng RAG', [], [RAG])} />);
    const note = screen.getByText('Nghĩa của RAG');
    let isShown = false;
    const show = vi.fn(() => (isShown = true));
    Object.assign(note, {
      showPopover: show,
      hidePopover: () => (isShown = false),
      matches: () => isShown,
    });
    const word = screen.getByRole('button', { name: 'RAG' });
    fireEvent.pointerOver(word, { pointerType: 'touch' });
    expect(isShown).toBe(false);
    fireEvent.pointerOver(word, { pointerType: 'mouse' });
    expect(show).toHaveBeenCalledWith({ source: word });
    fireEvent.pointerOut(word, { pointerType: 'mouse', relatedTarget: note });
    expect(isShown).toBe(true);
    fireEvent.pointerOut(note, { pointerType: 'mouse', relatedTarget: document.body });
    expect(isShown).toBe(false);

    // Đang hiện vì rê chuột mà bấm vào thì giữ lại, chứ không tắt đi. Bấm lần nữa mới là việc của trình duyệt.
    fireEvent.pointerOver(word, { pointerType: 'mouse' });
    expect(fireEvent.click(word)).toBe(false);
    fireEvent.pointerOut(word, { pointerType: 'mouse', relatedTarget: document.body });
    expect(isShown).toBe(true);
    expect(fireEvent.click(word)).toBe(true);
  });
});

describe('trang Glossary', () => {
  const user = userEvent.setup();
  const id = 'a'.repeat(24);

  function serve(entries: GlossaryTerm[] = []) {
    return fakeApi({
      'GET /api/admin/glossary': () => ok([...entries]),
      'POST /api/admin/glossary': ({ body }) => {
        const input = body as TermInput;
        if (entries.some(({ term }) => term === input.term)) return failure(409, 'TERM_TAKEN');
        entries.push({ id, ...input });
        return ok(entries.at(-1));
      },
      [`PUT /api/admin/glossary/${id}`]: ({ body }) => {
        entries[0] = { id, ...(body as TermInput) };
        return ok(entries[0]);
      },
      [`DELETE /api/admin/glossary/${id}`]: () => {
        entries.pop();
        return noContent;
      },
    });
  }

  test('thêm, sửa rồi xóa một mục', async () => {
    const api = serve();
    renderAdmin('/admin/glossary', <GlossaryPage />);
    await screen.findByText(/No terms yet/);
    await user.type(screen.getByLabelText('Term'), 'RAG');
    await user.type(screen.getByLabelText('Other spellings'), ' RAGs, , truy hồi ');
    await user.type(screen.getByLabelText('Explanation'), 'Tìm rồi trả lời.');
    await user.click(screen.getByRole('button', { name: 'Add term' }));
    await screen.findByText('Tìm rồi trả lời.', { selector: 'p' });
    expect(api.sent('POST /api/admin/glossary')[0]?.body).toEqual({
      term: 'RAG',
      aliases: ['RAGs', 'truy hồi'],
      definition: 'Tìm rồi trả lời.',
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByLabelText('Term'));
    });
    expect(screen.getByLabelText<HTMLInputElement>('Term').value).toBe('');

    await user.click(screen.getByRole('button', { name: 'Edit RAG' }));
    const dialog = within(await screen.findByRole('dialog'));
    const definition = dialog.getByLabelText<HTMLTextAreaElement>('Explanation');
    expect(definition.value).toBe('Tìm rồi trả lời.');
    await user.clear(definition);
    await user.type(definition, 'Rõ hơn.');
    await user.click(dialog.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Rõ hơn.', { selector: 'p' });
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Delete RAG' }));
    await user.click(await screen.findByRole('button', { name: 'Delete term' }));
    await screen.findByText(/No terms yet/);
  });

  test('trùng chữ thì báo lỗi và chữ đang gõ còn nguyên', async () => {
    serve([{ id, ...termOf('RAG') }]);
    renderAdmin('/admin/glossary', <GlossaryPage />);
    await screen.findByText('Nghĩa của RAG');
    await user.type(screen.getByLabelText('Term'), 'RAG');
    await user.type(screen.getByLabelText('Explanation'), 'Khác');
    await user.click(screen.getByRole('button', { name: 'Add term' }));
    await screen.findByRole('alert');
    expect(screen.getByLabelText<HTMLInputElement>('Term').value).toBe('RAG');
  });
});
