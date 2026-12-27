import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * Menu cuộn ngang trên điện thoại: đưa mục đang mở vào chỗ nhìn thấy. Không cuộn cả trang.
 * `layout` đổi thì tính lại, dùng khi số đếm trên menu tải xong làm các mục rộng ra.
 */
export function useCurrentInView(layout = '') {
  const ref = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const menu = ref.current;
    const current = menu?.querySelector('[aria-current=page]');
    if (!menu || !current) return;
    const [frame, item] = [menu.getBoundingClientRect(), current.getBoundingClientRect()];
    menu.scrollLeft += item.left - frame.left - (frame.width - item.width) / 2;
  }, [pathname, layout]);
  return ref;
}
