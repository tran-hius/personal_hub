import { useEffect } from 'react';
import { isFocusLost } from './focus.ts';

const LANDMARK = 'section, fieldset, [role=tabpanel], main';

/**
 * Nút vừa bấm biến mất, ví dụ "Đăng bài" sau khi đăng xong, thì bàn phím bị ném về đầu trang.
 * Khi đó đưa nó tới phần gần nhất còn lại quanh chỗ cũ.
 */
export function useFocusRescue(): void {
  useEffect(() => {
    let around: Element[] = [];
    const remember = ({ target }: FocusEvent) => {
      around = [];
      for (let parent = (target as Element).closest(LANDMARK); parent;) {
        around.push(parent);
        parent = parent.parentElement?.closest(LANDMARK) ?? null;
      }
    };
    const rescue = () => {
      const nearest = around.find((element) => element.isConnected);
      if (!isFocusLost() || !(nearest instanceof HTMLElement)) return;
      around = [];
      if (!nearest.hasAttribute('tabindex')) nearest.tabIndex = -1;
      nearest.focus({ preventScroll: true });
    };
    let timer = 0;
    const observer = new MutationObserver((changes) => {
      if (!changes.some(({ removedNodes }) => removedNodes.length > 0) || !isFocusLost()) return;
      // Hộp thoại đang đóng tự trả bàn phím về chỗ cũ, nên đợi nó làm trước.
      window.clearTimeout(timer);
      timer = window.setTimeout(rescue, 50);
    });
    document.addEventListener('focusin', remember);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('focusin', remember);
      observer.disconnect();
    };
  }, []);
}
