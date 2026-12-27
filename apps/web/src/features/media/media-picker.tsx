import type { Media } from '@personal-hub/shared';
import { useState } from 'react';
import { Pagination } from '../../components/pagination.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { thumbnailOf } from './thumbnail.ts';
import { useMediaLibrary } from './use-media-library.ts';

/** Chọn một ảnh đã tải từ trước. */
export function MediaPicker({ onChosen }: { onChosen: (image: Media) => void }) {
  const [page, setPage] = useState(1);
  const query = useMediaLibrary(page);
  return (
    <QueryState query={query}>
      {({ data, meta }) => (
        <>
          {data.length === 0 && <p className="text-muted-foreground">No images yet.</p>}
          <ul className="grid grid-cols-3 gap-3">
            {data.map(({ id, url, alt, width, height }) => (
              <li key={id}>
                <button
                  type="button"
                  aria-label={alt || 'Image without a description'}
                  title={alt}
                  onClick={() => {
                    onChosen({ id, url, alt, width, height });
                  }}
                  className="block w-full overflow-hidden rounded-md border hover:border-ring"
                >
                  <img
                    src={thumbnailOf(url, 240)}
                    alt=""
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                </button>
              </li>
            ))}
          </ul>
          <Pagination meta={meta} onChange={setPage} />
        </>
      )}
    </QueryState>
  );
}
