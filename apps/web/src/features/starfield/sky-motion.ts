import { useSyncExternalStore } from 'react';

const REDUCED = '(prefers-reduced-motion: reduce)';

function subscribe(listener: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener('change', listener);
  return () => {
    query.removeEventListener('change', listener);
  };
}

/** Nền sao đứng yên khi máy bật "giảm chuyển động". HTML tạo sẵn cũng luôn ở trạng thái đứng yên. */
export const useSkyMotion = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => !window.matchMedia(REDUCED).matches,
    () => false,
  );
