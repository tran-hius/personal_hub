import { useEffect, useState } from 'react';
import { useNavigation } from 'react-router';

/** Chuyển trang nhanh hơn mức này thì không cần vạch báo đang tải. */
const SLOW_MS = 400;

/** Vạch chạy trên cùng màn hình khi trang mới tải lâu. Trình đọc màn hình đã được báo bằng tiêu đề trang mới. */
export function NavigationProgress() {
  const isLoading = useNavigation().state !== 'idle';
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => {
      setIsSlow(true);
    }, SLOW_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isLoading]);
  if (!isSlow) return null;
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-primary ${isLoading ? 'progress-running' : 'progress-finished'}`}
      onAnimationEnd={() => {
        if (!isLoading) setIsSlow(false);
      }}
    />
  );
}
