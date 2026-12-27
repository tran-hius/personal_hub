import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, test } from 'vitest';
import { useFocusRescue } from '../src/components/use-focus-rescue.ts';

afterEach(cleanup);

function Page() {
  useFocusRescue();
  const [count, setCount] = useState(2);
  return (
    <main>
      <section aria-label="danh sách">
        {count > 0 && (
          <button
            onClick={() => {
              setCount(count - 1);
            }}
            key={count}
          >
            Bỏ {count}
          </button>
        )}
      </section>
    </main>
  );
}

test('nút vừa bấm biến mất thì bàn phím ở lại phần quanh nó, không về đầu trang', async () => {
  const user = userEvent.setup();
  render(<Page />);
  await user.click(screen.getByRole('button', { name: 'Bỏ 2' }));
  const section = screen.getByRole('region', { name: 'danh sách' });
  await waitFor(() => {
    expect(document.activeElement).toBe(section);
  });
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Bỏ 1' }));
});
