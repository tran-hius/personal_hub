/** Cho người dùng bàn phím bỏ qua menu. Chỉ hiện ra khi được bấm Tab tới. */
export const SkipLink = () => (
  <a
    href="#content"
    className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-card focus:p-3"
  >
    Skip to main content
  </a>
);
