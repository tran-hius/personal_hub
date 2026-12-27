/** Trình duyệt chặn bộ nhớ (chế độ riêng tư, hết chỗ) thì các việc phụ này bị bỏ qua, trang vẫn chạy. */
export function attempt<T>(work: () => T, fallback: T): T {
  try {
    return work();
  } catch {
    return fallback;
  }
}
