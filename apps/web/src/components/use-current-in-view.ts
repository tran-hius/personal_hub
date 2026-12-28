import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * Menu cuộn được: đưa mục đang mở vào chỗ nhìn thấy. Chỉ cuộn menu, không cuộn cả trang.
 * `layout` đổi thì tính lại, dùng khi số đếm trên menu tải xong làm các mục rộng ra.
 */
export function useCurrentInView(layout = '') {
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const menu = ref.current;
    const current = menu?.querySelector('[aria-current=page]');
    if (!menu || !current) return;
    const [frame, item] = [menu.getBoundingClientRect(), current.getBoundingClientRect()];
    menu.scrollLeft += item.left - frame.left - (frame.width - item.width) / 2;
    // Menu dọc thì đứng yên khi mục đã nằm trong khung, để danh sách không nhảy dưới con trỏ.
    if (item.top < frame.top || item.bottom > frame.bottom)
      menu.scrollTop += item.top - frame.top - (frame.height - item.height) / 2;
  }, [pathname, layout]);
  return ref;
}
