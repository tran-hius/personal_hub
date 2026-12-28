import type { GlossaryTerm } from '../../src/entities/glossary-term.ts';
import type { Idea } from '../../src/entities/idea.ts';
import { isActive, type Media } from '../../src/entities/media.ts';
import { defaultSettings, type SiteSettings } from '../../src/entities/site-settings.ts';
import type { Series } from '../../src/entities/series.ts';
import type { Topic } from '../../src/entities/topic.ts';
import { DuplicateKeyError } from '../../src/interfaces/duplicate-key-error.ts';
import type { GlossaryRepository } from '../../src/interfaces/glossary-repository.ts';
import type { IdeaRepository } from '../../src/interfaces/idea-repository.ts';
import type { MediaQueries } from '../../src/interfaces/media-queries.ts';
import type {
  MediaFile,
  MediaRepository,
  StaleLimits,
} from '../../src/interfaces/media-repository.ts';
import type {
  BuildRequest,
  SettingsEdit,
  SettingsRepository,
} from '../../src/interfaces/settings-repository.ts';
import type { SeriesRepository } from '../../src/interfaces/series-repository.ts';
import type { TopicRepository } from '../../src/interfaces/topic-repository.ts';
import type { Page } from '../../src/interfaces/paging.ts';
import { pageOf } from './in-memory-articles.ts';
import type { Restorable } from './in-memory-repositories.ts';

/** MongoDB so tên chủ đề không phân biệt hoa thường nhưng có phân biệt dấu. */
const nameKey = (name: string) => name.normalize('NFC').toLocaleLowerCase('vi');

type Named = { id: string; name: string; slug: string };

/** Phần giống nhau của chủ đề và chuỗi bài: tên và slug không được trùng. */
class InMemoryNamedItems<T extends Named> implements Restorable {
  protected items = new Map<string, T>();

  snapshot = () => {
    const items = new Map(this.items);
    return () => {
      this.items = items;
    };
  };

  insert = (item: T) => this.#store(item);

  save = (item: T) => this.#store(item);

  delete = (id: string) => {
    this.items.delete(id);
    return Promise.resolve();
  };

  #store(item: T): Promise<void> {
    const others = [...this.items.values()].filter(({ id }) => id !== item.id);
    if (others.some(({ name }) => nameKey(name) === nameKey(item.name)))
      return Promise.reject(new DuplicateKeyError('name'));
    if (others.some(({ slug }) => slug === item.slug))
      return Promise.reject(new DuplicateKeyError('slug'));
    this.items.set(item.id, item);
    return Promise.resolve();
  }
}

export class InMemoryTopicRepository extends InMemoryNamedItems<Topic> implements TopicRepository {
  list = () =>
    Promise.resolve(
      [...this.items.values()].sort((a, b) => a.position - b.position || (a.id < b.id ? -1 : 1)),
    );
}

export class InMemorySeriesRepository
  extends InMemoryNamedItems<Series>
  implements SeriesRepository
{
  list = () =>
    Promise.resolve(
      [...this.items.values()].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? 1 : -1),
      ),
    );

  removeArticle = (articleId: string) => {
    for (const series of this.items.values()) {
      if (!series.articleIds.includes(articleId)) continue;
      const articleIds = series.articleIds.filter((id) => id !== articleId);
      this.items.set(series.id, { ...series, articleIds, version: series.version + 1 });
    }
    return Promise.resolve();
  };
}

export class InMemoryIdeaRepository implements IdeaRepository, Restorable {
  #ideas = new Map<string, Idea>();

  snapshot = () => {
    const ideas = new Map(this.#ideas);
    return () => {
      this.#ideas = ideas;
    };
  };

  list = () => Promise.resolve([...this.#ideas.values()].sort((a, b) => (a.id < b.id ? 1 : -1)));

  count = () => Promise.resolve(this.#ideas.size);

  find = (id: string) => Promise.resolve(this.#ideas.get(id) ?? null);

  insert = (idea: Idea) => {
    this.#ideas.set(idea.id, idea);
    return Promise.resolve();
  };

  delete = (id: string) => Promise.resolve(this.#ideas.delete(id));
}

export class InMemoryGlossaryRepository implements GlossaryRepository, Restorable {
  #terms = new Map<string, GlossaryTerm>();

  snapshot = () => {
    const terms = new Map(this.#terms);
    return () => {
      this.#terms = terms;
    };
  };

  list = () => Promise.resolve([...this.#terms.values()].sort((a, b) => (a.id < b.id ? -1 : 1)));

  insert = (term: GlossaryTerm) => this.save(term);

  save = (term: GlossaryTerm) => {
    this.#terms.set(term.id, term);
    return Promise.resolve();
  };

  delete = (id: string) => {
    this.#terms.delete(id);
    return Promise.resolve();
  };
}

export class InMemoryMediaRepository implements MediaRepository, MediaQueries, Restorable {
  #media = new Map<string, Media>();

  snapshot = () => {
    const media = new Map(this.#media);
    return () => {
      this.#media = media;
    };
  };

  insert = (media: Media) => {
    this.#media.set(media.id, media);
    return Promise.resolve();
  };

  findMany = (ids: string[]) =>
    Promise.resolve([...new Set(ids)].flatMap((id) => this.#media.get(id) ?? []));

  activate = (id: string, file: MediaFile, now: Date) => {
    if (this.#media.get(id)?.state === 'pending')
      this.#change([id], { ...file, state: 'active', lastLinkedAt: now });
    return Promise.resolve();
  };

  touch = (ids: string[], now: Date) => {
    this.#change(ids, { lastLinkedAt: now });
    return Promise.resolve();
  };

  markDeleting = (ids: string[]) => {
    this.#change(ids, { state: 'deleting' });
    return Promise.resolve();
  };

  listStaleIds = ({ pendingBefore, linkedBefore }: StaleLimits) => {
    const stale = [...this.#media.values()].filter(
      ({ state, createdAt, lastLinkedAt }) =>
        (state === 'pending' && createdAt < pendingBefore) ||
        (state === 'active' && lastLinkedAt < linkedBefore),
    );
    return Promise.resolve(stale.map(({ id }) => id));
  };

  listActive = (page: Page) => {
    const active = [...this.#media.values()].filter(isActive);
    active.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? 1 : -1));
    return Promise.resolve(pageOf(active, page));
  };

  listDeleting = (limit: number) =>
    Promise.resolve(
      [...this.#media.values()].filter(({ state }) => state === 'deleting').slice(0, limit),
    );

  delete = (id: string) => {
    this.#media.delete(id);
    return Promise.resolve();
  };

  #change(ids: string[], change: Partial<Media>) {
    for (const id of ids) {
      const media = this.#media.get(id);
      if (media) this.#media.set(id, { ...media, ...change });
    }
  }
}

export class InMemorySettingsRepository implements SettingsRepository, Restorable {
  #settings: SiteSettings | null = null;

  snapshot = () => {
    const settings = this.#settings;
    return () => {
      this.#settings = settings;
    };
  };

  initialize = (now: Date) => {
    this.#settings ??= defaultSettings(now);
    return Promise.resolve();
  };

  find = () =>
    this.#settings
      ? Promise.resolve(this.#settings)
      : Promise.reject(new Error('Chưa khởi tạo thiết lập'));

  update = async (edit: SettingsEdit, now: Date) => {
    const { version } = await this.find();
    await this.#change({ ...edit, version: version + 1, updatedAt: now });
  };

  bumpContentVersion = async () => {
    const { contentVersion } = await this.find();
    await this.#change({
      contentVersion: contentVersion + 1,
      buildRequestedAt: null,
      buildError: null,
    });
  };

  recordBuildRequest = (request: BuildRequest) => this.#change(request);

  #change(change: Partial<SiteSettings>): Promise<void> {
    if (this.#settings) this.#settings = { ...this.#settings, ...change };
    return Promise.resolve();
  }
}
