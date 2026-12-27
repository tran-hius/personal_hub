import type { MouseEvent } from 'react';

const DONE_FOR = 2000;

/**
 * Một chỗ nghe bấm cho mọi nút Chép trong bài. Bài công khai là HTML tạo sẵn nên từng nút không có
 * code riêng.
 */
export function copyFromBlock({ target }: MouseEvent): void {
  const button = target instanceof Element ? target.closest('button[data-copy]') : null;
  const text = button?.closest('.code-block')?.querySelector('pre')?.textContent;
  const label = button?.querySelector('[data-copy-label]');
  if (!text || !label) return;
  const say = (message: string) => {
    label.textContent = message;
    window.setTimeout(() => {
      label.textContent = 'Copy';
    }, DONE_FOR);
  };
  navigator.clipboard.writeText(text.trimEnd()).then(
    () => {
      say('Copied');
    },
    () => {
      say("Couldn't copy");
    },
  );
}
