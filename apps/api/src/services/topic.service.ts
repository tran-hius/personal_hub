import type { AdminTopic } from '@personal-hub/shared';
import type { Topic } from '../entities/topic.ts';
import type { ArticleQueries } from '../interfaces/article-queries.ts';
import type { ArticleRepository } from '../interfaces/article-repository.ts';
import { DuplicateKeyError } from '../interfaces/duplicate-key-error.ts';
import type { TopicRepository } from '../interfaces/topic-repository.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { createId } from '../utils/create-id.ts';
import { uniqueSlug } from '../utils/unique-slug.ts';
import type { AuditService } from './audit.service.ts';
import type { ContentChangeService } from './content-change.service.ts';

type Dependencies = {
  topics: TopicRepository;
  articles: ArticleRepository;
  queries: ArticleQueries;
  contentChange: ContentChangeService;
  audit: AuditService;
  clock: Clock;
};

function requireTopic(topics: Topic[], id: string): Topic {
  const topic = topics.find((candidate) => candidate.id === id);
  if (!topic) throw new AppError('NOT_FOUND');
  return topic;
}

export class TopicService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async list(): Promise<AdminTopic[]> {
    const { topics, queries, clock } = this.#dependencies;
    const counts = await queries.countByTopic(clock());
    return (await topics.list()).map(({ id, slug, name, position }) => ({
      id,
      slug,
      name,
      position,
      articleCount: counts.get(id) ?? 0,
    }));
  }

  async create(name: string): Promise<AdminTopic> {
    const { topics, contentChange, clock } = this.#dependencies;
    const now = clock();
    const id = createId(now);
    await this.#rejectDuplicateName(
      contentChange.run(async (transaction) => {
        const existing = await topics.list(transaction);
        const taken = existing.map((topic) => topic.slug);
        const slug = uniqueSlug(name, { taken, fallback: 'topic' });
        const position = Math.max(-1, ...existing.map((topic) => topic.position)) + 1;
        await topics.insert(
          { id, name, slug, position, createdAt: now, updatedAt: now },
          transaction,
        );
      }),
    );
    return this.#get(id);
  }

  async rename(id: string, name: string): Promise<AdminTopic> {
    const { topics, contentChange, clock } = this.#dependencies;
    await this.#rejectDuplicateName(
      contentChange.run(async (transaction, markPublic) => {
        const topic = requireTopic(await topics.list(transaction), id);
        await topics.save({ ...topic, name, updatedAt: clock() }, transaction);
        markPublic();
      }),
    );
    return this.#get(id);
  }

  /** Bài vẫn còn, chỉ bị gỡ chủ đề này. */
  async remove(id: string): Promise<void> {
    const { topics, articles, contentChange, audit } = this.#dependencies;
    await contentChange.run(async (transaction, markPublic) => {
      const { name } = requireTopic(await topics.list(transaction), id);
      await articles.removeTopic(id, transaction);
      await topics.delete(id, transaction);
      await audit.record(
        { action: 'topic_delete', actor: 'owner', result: 'success', target: { id, title: name } },
        transaction,
      );
      markPublic();
    });
  }

  async reorder(topicIds: string[]): Promise<AdminTopic[]> {
    const { topics, contentChange, clock } = this.#dependencies;
    await contentChange.run(async (transaction, markPublic) => {
      const existing = await topics.list(transaction);
      const known = new Set(existing.map(({ id }) => id));
      const isComplete = topicIds.length === known.size && topicIds.every((id) => known.has(id));
      if (!isComplete) throw new AppError('TOPIC_LIST_CHANGED');

      const updatedAt = clock();
      for (const [position, id] of topicIds.entries()) {
        await topics.save({ ...requireTopic(existing, id), position, updatedAt }, transaction);
      }
      markPublic();
    });
    return this.list();
  }

  async #get(id: string): Promise<AdminTopic> {
    const topic = (await this.list()).find((candidate) => candidate.id === id);
    if (!topic) throw new AppError('NOT_FOUND');
    return topic;
  }

  async #rejectDuplicateName(work: Promise<void>): Promise<void> {
    try {
      await work;
    } catch (error) {
      if (error instanceof DuplicateKeyError) throw new AppError('TOPIC_NAME_TAKEN');
      throw error;
    }
  }
}
