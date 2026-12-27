import type { MediaItem } from '@personal-hub/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { adminMeta } from '../../components/admin-meta.ts';
import { formatDateTime } from '../../components/format-date.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { Pagination } from '../../components/pagination.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { titleOf } from '../../features/articles/title-of.ts';
import { thumbnailOf } from '../../features/media/thumbnail.ts';
import { useMediaLibrary } from '../../features/media/use-media-library.ts';

export const meta = adminMeta('Images');

function Usage({ usedBy, isInAbout, cleanupAt }: MediaItem) {
  if (cleanupAt)
    return (
      <p className="text-warning">
        Not used anywhere. Will be deleted after {formatDateTime(cleanupAt)}
      </p>
    );
  if (usedBy.length === 0 && !isInAbout) return <p>Only used in an earlier version of a post</p>;
  return (
    <ul>
      {isInAbout && <li>About page</li>}
      {usedBy.map((article) => (
        <li key={article.id} className="wrap-anywhere">
          {article.isInTrash ? (
            `${titleOf(article)} (in trash)`
          ) : (
            <Link to={`/admin/articles/${article.id}`} className="text-link hover:underline">
              {titleOf(article)}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

const MediaCard = (item: MediaItem) => (
  <li className="grid content-start gap-3 overflow-hidden rounded-xl border bg-card pb-4">
    <a href={item.url} target="_blank" rel="noreferrer" className="block bg-background">
      <img
        src={thumbnailOf(item.url, 480)}
        alt={item.alt || 'Image without a description'}
        loading="lazy"
        className="aspect-[4/3] w-full object-contain"
      />
    </a>
    <div className="grid gap-1 px-4 text-sm">
      <p className="wrap-anywhere">{item.alt || 'No description'}</p>
      <p className="text-muted-foreground tabular-nums">
        {item.width} × {item.height}, uploaded {formatDateTime(item.createdAt)}
      </p>
      <Usage {...item} />
    </div>
  </li>
);

export default function MediaPage() {
  const [page, setPage] = useState(1);
  const query = useMediaLibrary(page);
  return (
    <>
      <PageHeader
        title="Images"
        note="Upload images while writing a post. Unused images are deleted after 7 days."
      />
      <QueryState query={query}>
        {({ data, meta: pageMeta }) => (
          <>
            {data.length === 0 && <p className="text-muted-foreground">No images yet.</p>}
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-5">
              {data.map((item) => (
                <MediaCard key={item.id} {...item} />
              ))}
            </ul>
            <Pagination meta={pageMeta} onChange={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
