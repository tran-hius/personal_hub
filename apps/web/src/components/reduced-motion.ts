/** Người dùng đã bật "giảm chuyển động" trong máy. */
export const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
