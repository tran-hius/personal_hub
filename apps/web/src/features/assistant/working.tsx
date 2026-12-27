import { useEffect, useState } from 'react';
import { useCurrentModel } from './use-assistant.ts';

/** Bình thường câu trả lời bắt đầu về trước mức này. */
const SLOW_AFTER_SECONDS = 20;

/** Số giây đã đợi, tính từ lúc hiện ra. */
function useSecondsWaited(): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      setSeconds(Math.floor((Date.now() - start) / 1000));
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return seconds;
}

/** Đang đợi model. Đợi lâu thì nói rõ đang đợi ai và làm được gì, thay vì chỉ ba dấu chấm. */
export function Working() {
  const seconds = useSecondsWaited();
  const { id, model } = useCurrentModel();
  const isSlow = seconds >= SLOW_AFTER_SECONDS;
  return (
    <div className="grid gap-1 text-sm text-muted-foreground">
      <p className="assistant-working">
        Working
        <span aria-hidden="true">
          <i>.</i>
          <i>.</i>
          <i>.</i>
          {seconds >= 5 && <span className="ml-1 tabular-nums">{seconds}s</span>}
        </span>
      </p>
      <p role="status" className="empty:hidden">
        {isSlow &&
          `Still waiting for ${model?.name ?? id ?? 'the model'}. If it stays quiet, stop and choose another model.`}
      </p>
    </div>
  );
}
