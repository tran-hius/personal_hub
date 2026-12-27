import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import { unsavedWork } from '../auth/unsaved-work.ts';

/** Hỏi lại khi rời trang mà còn phần chưa lưu: đóng tab thì trình duyệt hỏi, chuyển trang thì hộp thoại hỏi. */
export function useLeaveGuard(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    const ask = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', ask);
    unsavedWork.set(true);
    return () => {
      unsavedWork.set(false);
      window.removeEventListener('beforeunload', ask);
    };
  }, [isDirty]);

  return useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
  );
}
