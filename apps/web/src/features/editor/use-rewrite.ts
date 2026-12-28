import type { RewriteInput } from '@personal-hub/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { messageOf } from '../../services/api-error.ts';
import { assistantApi } from '../../services/assistant-api.ts';

type Reply = { text: string; isDone: boolean; problem: string | null };
const EMPTY: Reply = { text: '', isDone: false, problem: null };

/** Hỏi AI ngay khi mở. Đóng hộp thoại hay hỏi lại thì lần trước bị dừng, không tốn thêm lượt. */
export function useRewrite(input: RewriteInput) {
  const [reply, setReply] = useState(EMPTY);
  const running = useRef<AbortController | null>(null);

  const ask = useCallback(async () => {
    running.current?.abort();
    const control = new AbortController();
    running.current = control;
    const { signal } = control;
    const change = (next: (current: Reply) => Partial<Reply>) => {
      if (!signal.aborted) setReply((current) => ({ ...current, ...next(current) }));
    };
    change(() => EMPTY);
    try {
      for await (const event of assistantApi.rewrite(input, signal)) {
        if (event.type === 'text') change(({ text }) => ({ text: text + event.delta }));
        if (event.type === 'error') change(() => ({ problem: event.message }));
        if (event.type === 'done') change(() => ({ isDone: true }));
      }
    } catch (error) {
      change(() => ({ problem: messageOf(error) }));
    }
  }, [input]);

  useEffect(() => {
    void ask();
    return () => {
      running.current?.abort();
    };
  }, [ask]);

  return { ...reply, askAgain: () => void ask() };
}
