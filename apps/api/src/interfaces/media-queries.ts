import type { ActiveMedia } from '../entities/media.ts';
import type { Page, PageOf } from './paging.ts';

export interface MediaQueries {
  /** Ảnh đã tải xong, mới tải trước. */
  listActive(page: Page): Promise<PageOf<ActiveMedia>>;
}
