import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from '../../components/reduced-motion.ts';

const CATCH_UP_PER_SECOND = 9;
const SETTLED = 0.0005;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Quãng đã cuộn qua một đoạn được giữ khung, từ 0 tới 1. */
function pinnedProgress(act: HTMLElement): number {
  const { top, height } = act.getBoundingClientRect();
  return clamp(-top / Math.max(height - window.innerHeight, 1));
}

/** Quãng từ lúc đoạn ló ra ở mép dưới tới lúc hiện đủ. */
function enteringProgress(act: HTMLElement): number {
  const { top, height } = act.getBoundingClientRect();
  return clamp((window.innerHeight - top) / Math.max(height, 1));
}

type Mode = 'pinned' | 'entering';

/**
 * Ghi tiến độ cuộn của một đoạn vào biến CSS `--p`. Đuổi theo thanh cuộn chứ không dính chặt, nên
 * vẫn êm khi lăn chuột từng nấc. Máy bật giảm chuyển động thì không chạy, CSS đã để sẵn trạng thái cuối.
 */
export function useActProgress(ref: RefObject<HTMLElement | null>, mode: Mode = 'pinned') {
  useEffect(() => {
    const act = ref.current;
    if (!act || prefersReducedMotion()) return;
    const measure = mode === 'pinned' ? pinnedProgress : enteringProgress;
    let shown = measure(act);
    let previous = 0;
    let frame = 0;
    const show = () => {
      act.style.setProperty('--p', shown.toFixed(4));
    };
    const step = (now: number) => {
      const seconds = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      const rest = measure(act) - shown;
      shown +=
        Math.abs(rest) < SETTLED ? rest : rest * (1 - Math.exp(-seconds * CATCH_UP_PER_SECOND));
      show();
      frame = Math.abs(rest) < SETTLED ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      if (frame !== 0) return;
      previous = performance.now();
      frame = requestAnimationFrame(step);
    };
    show();
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
    };
  }, [ref, mode]);
}
