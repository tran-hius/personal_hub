import { useEffect, useSyncExternalStore, type RefObject } from 'react';

const PHONE = '(max-width: 40rem)';

const subscribe = (listener: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', listener);
  return () => {
    query.removeEventListener('change', listener);
  };
};

/** Màn hình đủ hẹp để khung chat phủ kín. Phải khớp với `assistant.css`. */
export const useIsPhone = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches);

/**
 * Trên điện thoại, bàn phím ảo che nửa dưới màn hình mà trang không biết. Phần còn thấy được nằm ở
 * `visualViewport`, nên khung chat theo đúng phần đó, và ô nhập luôn nằm ngay trên bàn phím.
 */
export function usePhoneViewport(ref: RefObject<HTMLElement | null>, isActive: boolean) {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!isActive || !viewport) return;
    const follow = () => {
      ref.current?.style.setProperty('--viewport-height', `${viewport.height}px`);
      ref.current?.style.setProperty('--viewport-top', `${viewport.offsetTop}px`);
    };
    follow();
    viewport.addEventListener('resize', follow);
    viewport.addEventListener('scroll', follow);
    return () => {
      viewport.removeEventListener('resize', follow);
      viewport.removeEventListener('scroll', follow);
    };
  }, [ref, isActive]);
}
