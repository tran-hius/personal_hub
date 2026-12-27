/** Đưa bàn phím về phần nội dung chính khi chỗ đang đứng không còn nữa. */
export const focusMain = (): void => {
  document.querySelector<HTMLElement>('main')?.focus();
};

/** Đọc tên trang mới cho người dùng trình đọc màn hình, và để phím Tab đi tiếp từ đầu nội dung. */
export function focusHeading(): void {
  const heading = document.querySelector<HTMLElement>('main h1');
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

export const isFocusLost = (): boolean =>
  document.activeElement === null || document.activeElement === document.body;

const canReturnTo = (target: Element | null): target is HTMLElement =>
  target instanceof HTMLElement && target.isConnected && target !== document.body;

/** Trở lại chỗ cũ, hoặc về phần nội dung chính nếu chỗ cũ đã biến mất, ví dụ dòng vừa bị xóa. */
export function restoreFocus(target: Element | null): void {
  if (canReturnTo(target)) target.focus();
  if (isFocusLost()) focusMain();
}
