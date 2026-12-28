import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, expect, test } from 'vitest';
import { Modal } from '../src/components/modal.tsx';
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

/** Đóng hộp thoại xong thì đưa con trỏ vào ô chữ ngay, như khi AI vừa thay đoạn đang chọn. */
function Editor({ movesFocus }: { movesFocus: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => {
    flushSync(() => {
      setIsOpen(false);
    });
    if (movesFocus) screen.getByRole('textbox').focus();
  };
  return (
    <main>
      <textarea aria-label="ô soạn" />
      <button
        onClick={() => {
          setIsOpen(true);
        }}
      >
        Mở
      </button>
      {isOpen && (
        <Modal open title="Hộp" onClose={close}>
          <button onClick={close}>Xong</button>
        </Modal>
      )}
    </main>
  );
}

test.each([
  [true, 'textbox'],
  [false, 'button'],
] as const)(
  'đóng hộp thoại: con trỏ đã được đặt chỗ khác (%s) thì đứng ở %s',
  async (movesFocus, role) => {
    const user = userEvent.setup();
    render(<Editor movesFocus={movesFocus} />);
    await user.click(screen.getByRole('button', { name: 'Mở' }));
    await user.click(await screen.findByRole('button', { name: 'Xong' }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(screen.getByRole(role));
  },
);
