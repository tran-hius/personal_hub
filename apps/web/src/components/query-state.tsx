import type { ReactNode } from 'react';
import { messageOf } from '../services/api-error.ts';
import { LoadingBlock } from './loading.tsx';
import { Notice } from './notice.tsx';
import { Button } from './ui/button.tsx';

type QueryStateProps<T> = {
  query: { data: T | undefined; error: unknown; refetch: () => unknown };
  children: (data: T) => ReactNode;
};

/** Mọi trạng thái của một lần tải: đang tải, lỗi có nút thử lại, nội dung, và nội dung cũ vì tải lại bị lỗi. */
export function QueryState<T>({ query, children }: QueryStateProps<T>) {
  const { data, error, refetch } = query;
  const problem = error ? (
    <Notice tone="error" className="mb-4 grid justify-items-start gap-2">
      {data !== undefined && <p>Couldn't refresh. What you see below may be out of date.</p>}
      <p>{messageOf(error)}</p>
      <Button variant="outline" size="sm" onClick={() => void refetch()}>
        Try again
      </Button>
    </Notice>
  ) : null;
  if (data === undefined) return problem ?? <LoadingBlock />;
  return (
    <>
      {problem}
      {children(data)}
    </>
  );
}
