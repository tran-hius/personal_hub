import type { ListMediaQuery, MediaItem } from '@personal-hub/shared';
import { UNUSED_MEDIA_MS, type ActiveMedia } from '../entities/media.ts';
import type { ArticleQueries, MediaUser } from '../interfaces/article-queries.ts';
import type { MediaQueries } from '../interfaces/media-queries.ts';
import type { PageOf } from '../interfaces/paging.ts';
import type { SettingsRepository } from '../interfaces/settings-repository.ts';
import type { MediaLinkService } from './media-link.service.ts';
import { toMediaView } from './media.service.ts';

type Dependencies = {
  media: MediaQueries;
  queries: ArticleQueries;
  settings: SettingsRepository;
  mediaLinks: MediaLinkService;
};
type Usage = { users: MediaUser[]; aboutIds: Set<string>; keptIds: Set<string> };

function toItem(media: ActiveMedia, { users, aboutIds, keptIds }: Usage): MediaItem {
  const cleanupAt = new Date(media.lastLinkedAt.getTime() + UNUSED_MEDIA_MS);
  return {
    ...toMediaView(media),
    createdAt: media.createdAt.toISOString(),
    usedBy: users
      .filter(({ mediaIds }) => mediaIds.includes(media.id))
      .map(({ id, title, deletedAt }) => ({ id, title, isInTrash: deletedAt !== null })),
    isInAbout: aboutIds.has(media.id),
    cleanupAt: keptIds.has(media.id) ? null : cleanupAt.toISOString(),
  };
}

/** Kho ảnh: mọi ảnh đã tải và những nơi đang dùng. */
export class MediaLibraryService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async list(page: ListMediaQuery): Promise<PageOf<MediaItem>> {
    const { media, queries, settings, mediaLinks } = this.#dependencies;
    const { items, total } = await media.listActive(page);
    const ids = items.map(({ id }) => id);
    const [users, { aboutMediaIds }, keptIds] = await Promise.all([
      queries.listMediaUsers(ids),
      settings.find(),
      mediaLinks.findUsed(ids),
    ]);
    const usage = { users, aboutIds: new Set(aboutMediaIds), keptIds };
    return { items: items.map((item) => toItem(item, usage)), total };
  }
}
