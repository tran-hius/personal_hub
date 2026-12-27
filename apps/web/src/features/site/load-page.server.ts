import type { Snapshot } from '@personal-hub/shared';
import { data } from 'react-router';
import { loadSnapshot } from '../../services/snapshot.server.ts';

/** Dữ liệu của một trang có đường dẫn riêng. Không tìm thấy thì trả về đúng mã 404. */
export async function loadPage<T>(find: (snapshot: Snapshot) => T | null): Promise<T> {
  const found = find(await loadSnapshot());
  if (found === null) throw data(null, { status: 404 });
  return found;
}
