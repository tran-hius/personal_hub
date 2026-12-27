import { useEffect, useState } from 'react';

const MAX_DELAY_MS = 2000;
const CHARACTERS_PER_MS = 50;

/** Giá trị sau khi ngừng gõ. Bài càng dài thì dựng lại càng lâu, nên đợi lâu hơn để không làm khựng lúc gõ. */
export function useSettled(value: string): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const delay = Math.min(MAX_DELAY_MS, value.length / CHARACTERS_PER_MS);
    const timer = setTimeout(() => {
      setSettled(value);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [value]);
  return settled;
}
