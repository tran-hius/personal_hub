import { useSyncExternalStore } from 'react';
import type { MiddlewareFunction } from 'react-router';
import { prefersReducedMotion } from '../../components/reduced-motion.ts';

/** Trang cũ lùi đi trong chừng này. Các mốc còn lại nằm ở `page-transition.css`. */
export const EXIT_MS = 180;
/** Cuộn quá mức này thì đầu trang đã khuất. */
const HEADER_HEIGHT = 120;

type Leaving = { path: string; isHeaderOffScreen: boolean };

let shownPath: string | null = null;
let hasTurned = false;
let leaving: Leaving | null = null;
const listeners = new Set<() => void>();

function setLeaving(next: Leaving | null): void {
  leaving = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Báo trang nào vừa hiện ra. Trang cũ không còn nữa nên trạng thái đang rời đi cũng hết. */
export function showPage(path: string): () => void {
  shownPath = path;
  if (leaving) setLeaving(null);
  return () => {
    shownPath = null;
  };
}

/** Đã chuyển trang lần nào chưa. Trang mở đầu tiên hiện ngay, không có hiệu ứng. */
export const hasTurnedPage = (): boolean => hasTurned;

export const useLeaving = (path: string): Leaving | null => {
  const current = useSyncExternalStore(
    subscribe,
    () => leaving,
    () => null,
  );
  return current?.path === path ? current : null;
};

/** Đợi trang cũ lùi đi xong. Người đọc bấm sang chỗ khác giữa chừng thì thôi đợi, trang cũ sáng lại. */
function waitForExit(signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, EXIT_MS);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        setLeaving(null);
        resolve();
      },
      { once: true },
    );
  });
}

/**
 * Chạy ở mỗi lần chuyển trang, kể cả nút Back và Forward. Dữ liệu của trang mới về đủ rồi trang cũ mới
 * lùi đi, nên mạng chậm thì người đọc vẫn thấy trang cũ chứ không thấy màn hình trống.
 */
export const turnPage: MiddlewareFunction<unknown> = async ({ request }, next) => {
  const results = await next();
  const from = shownPath;
  if (from === null || new URL(request.url).pathname === from || request.signal.aborted)
    return results;
  hasTurned = true;
  if (prefersReducedMotion()) return results;
  setLeaving({ path: from, isHeaderOffScreen: window.scrollY > HEADER_HEIGHT });
  await waitForExit(request.signal);
  return results;
};
