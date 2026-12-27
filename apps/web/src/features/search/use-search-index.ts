import { useEffect, useState } from 'react';
import { createSearchIndex, type SearchEntry, type SearchIndex } from './search-articles.ts';

type State = { index: SearchIndex | null; hasFailed: boolean };

/** Tải danh sách để tìm khi trang tìm kiếm mở ra, không bắt mọi trang khác phải tải theo. */
export function useSearchIndex() {
  const [state, setState] = useState<State>({ index: null, hasFailed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/search-index.json', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const entries = (await response.json()) as SearchEntry[];
        setState({ index: createSearchIndex(entries), hasFailed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ index: null, hasFailed: true });
      });
    return () => {
      controller.abort();
    };
  }, [attempt]);
  const retry = () => {
    setState({ index: null, hasFailed: false });
    setAttempt(attempt + 1);
  };
  return { ...state, retry };
}
