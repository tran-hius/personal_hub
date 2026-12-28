import type { ArticleListItem } from '@personal-hub/shared';
import { Pin } from 'lucide-react';
import { Dot } from '../../components/dot.tsx';

/** Đã đăng hay còn là nháp, và có đang ghim không. */
export const StatusLabel = ({
  status,
  pinned,
  isReady,
}: Pick<ArticleListItem, 'status' | 'pinned' | 'isReady'>) => (
  <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
    <Dot color={status === 'published' ? 'var(--primary)' : 'var(--warning)'} />
    {status === 'published' ? 'Published' : isReady ? 'Ready' : 'Draft'}
    {pinned && <Pin className="size-3.5" aria-label="Pinned" />}
  </span>
);
