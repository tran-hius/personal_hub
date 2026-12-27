import { useEffect, useState } from 'react';

const TICK_MS = 30_000;

/** Giờ của máy chủ, tự chạy tiếp. Không dùng thẳng đồng hồ của máy này, vì nó có thể sai. */
export function useServerNow(serverTime: string | undefined, receivedAt: number): number {
  const [localNow, setLocalNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setLocalNow(Date.now());
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);
  if (serverTime === undefined) return localNow;
  return Date.parse(serverTime) + Math.max(0, localNow - receivedAt);
}
