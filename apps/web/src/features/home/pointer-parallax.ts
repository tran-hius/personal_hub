import { useEffect, type RefObject } from 'react';

/** Quãng dịch lớn nhất của lớp gần nhất, tính bằng pixel. Nhỏ hơn phần tràn mép của lớp cảnh. */
const REACH = 13;
/**
 * Chỉ chạy khi có chuột thật và màn đủ rộng. Màn cảm ứng, điện thoại và máy bật giảm chuyển động
 * thì không, khớp đúng với điều kiện của CSS parallax.
 */
export const PARALLAX_QUERY =
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (min-width: 60rem)';

type Point = { x: number; y: number };
type Size = { width: number; height: number };

const clamp = (value: number) => Math.min(1, Math.max(-1, value));

/**
 * Lệch của con trỏ so với tâm màn hình, đổi thành pixel để dịch lớp gần nhất.
 * Ngược chiều con trỏ cho cảm giác nhìn quanh. Chiều dọc nhẹ hơn, để lớp dưới không hở mép.
 */
export function parallaxOffset(pointer: Point, view: Size, reach = REACH): Point {
  const nx = clamp((pointer.x / Math.max(view.width, 1)) * 2 - 1);
  const ny = clamp((pointer.y / Math.max(view.height, 1)) * 2 - 1);
  // `|| 0` để con trỏ ở giữa cho `0` thay vì `-0`.
  return { x: -nx * reach || 0, y: -ny * reach * 0.5 || 0 };
}

/** Ghi lệch của con trỏ vào `--par-x`, `--par-y` trên `element`. Trả về hàm để dừng. */
export function followParallax(element: HTMLElement, reach = REACH): () => void {
  let offset: Point = { x: 0, y: 0 };
  let pending = false;
  const write = () => {
    pending = false;
    element.style.setProperty('--par-x', `${offset.x.toFixed(1)}px`);
    element.style.setProperty('--par-y', `${offset.y.toFixed(1)}px`);
  };
  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(write);
  };
  const onMove = ({ pointerType, clientX, clientY }: PointerEvent) => {
    if (pointerType === 'touch') return;
    offset = parallaxOffset(
      { x: clientX, y: clientY },
      { width: innerWidth, height: innerHeight },
      reach,
    );
    schedule();
  };
  const rest = () => {
    offset = { x: 0, y: 0 };
    schedule();
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', rest);
  return () => {
    window.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', rest);
    element.style.removeProperty('--par-x');
    element.style.removeProperty('--par-y');
  };
}

/** Cho các lớp cảnh trong `ref` nhích theo con trỏ, chỉ khi máy cho phép. */
export function usePointerParallax(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const query = window.matchMedia(PARALLAX_QUERY);
    let stop: (() => void) | null = null;
    const sync = () => {
      if (query.matches && !stop) stop = followParallax(element);
      else if (!query.matches && stop) {
        stop();
        stop = null;
      }
    };
    sync();
    query.addEventListener('change', sync);
    return () => {
      query.removeEventListener('change', sync);
      stop?.();
    };
  }, [ref]);
}
