import type { Reference } from '@personal-hub/shared';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { ReferenceManager } from '../src/features/references/reference-manager.tsx';

const referenceOf = (key: string): Reference => ({
  key,
  type: 'web',
  title: `Sources ${key}`,
  authors: null,
  url: null,
  publisher: null,
  publishedDate: null,
  accessedDate: null,
  note: null,
});
const user = userEvent.setup();
afterEach(cleanup);

test('lưu bài trong lúc đang sửa một nguồn thì phần sửa vẫn vào đúng nguồn đó', async () => {
  const onChange = vi.fn();
  const manager = () => (
    // Lưu bài thay mọi nguồn bằng đối tượng mới có cùng nội dung.
    <ReferenceManager
      references={[referenceOf('a'), referenceOf('b')]}
      content=""
      onChange={onChange}
      onCite={vi.fn()}
    />
  );
  const { rerender } = render(manager());
  const [edit] = screen.getAllByRole('button', { name: /^Edit/ });
  if (edit) await user.click(edit);
  await user.type(screen.getByLabelText('Note'), 'đọc lại');
  rerender(manager());
  await user.click(screen.getByRole('button', { name: 'Done' }));
  expect(onChange).toHaveBeenCalledWith([
    { ...referenceOf('a'), note: 'đọc lại' },
    referenceOf('b'),
  ]);
});
