import type { PageMeta } from '@personal-hub/shared';
import { Button } from './ui/button.tsx';

type PaginationProps = {
  meta: Pick<PageMeta, 'page' | 'pageSize' | 'total'>;
  onChange: (page: number) => void;
};

/** Không hiện gì khi chỉ có một trang. */
export function Pagination({ meta: { page, pageSize, total }, onChange }: PaginationProps) {
  const lastPage = Math.ceil(total / pageSize);
  if (lastPage <= 1 && page === 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center gap-3">
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => {
          onChange(page - 1);
        }}
      >
        Previous
      </Button>
      <p className="text-sm">
        Page {page} of {Math.max(1, lastPage)}
      </p>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= lastPage}
        onClick={() => {
          onChange(page + 1);
        }}
      >
        Next
      </Button>
    </nav>
  );
}
