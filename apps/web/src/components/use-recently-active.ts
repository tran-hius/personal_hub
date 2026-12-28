import { useEffect, useState } from 'react';

const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'scroll'] as const;

/** Bỏ máy đó quá lâu thì các trang thôi hỏi máy chủ, để máy chủ miễn phí còn ngủ được. */
const DEFAULT_IDLE_MS = 10 * 60_000;

/** `false` khi đã `idleMs` không ai đụng vào trang, và `true` lại ngay khi có người dùng tiếp. */
export function useRecentlyActive(idleMs = DEFAULT_IDLE_MS): boolean {
  const [isActive, setIsActive] = useState(true);
  useEffect(() => {
    let timer = 0;
    const wake = () => {
      setIsActive(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setIsActive(false);
      }, idleMs);
    };
    wake();
    for (const event of EVENTS) window.addEventListener(event, wake, { passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const event of EVENTS) window.removeEventListener(event, wake);
    };
  }, [idleMs]);
  return isActive;
}
