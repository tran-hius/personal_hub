/** Tab bị ẩn một lúc rồi mở lại thì chỉ tính chừng này, để hình không nhảy cóc. */
const LONGEST_STEP = 0.1;

/** Gọi `work` mỗi khung hình, kèm số giây từ lần trước. Trả về hàm để dừng. */
export function runEachFrame(work: (seconds: number) => void): () => void {
  let previous = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    work(Math.min(Math.max(now - previous, 0) / 1000, LONGEST_STEP));
    previous = now;
    frame = requestAnimationFrame(step);
  });
  return () => {
    cancelAnimationFrame(frame);
  };
}
