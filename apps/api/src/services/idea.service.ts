import { MAX_IDEAS, type AdminArticle, type Idea as IdeaView } from '@personal-hub/shared';
import { noteSummary } from '@personal-hub/shared/markdown';
import type { Idea } from '../entities/idea.ts';
import type { IdeaRepository } from '../interfaces/idea-repository.ts';
import type { TransactionRunner } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { createId } from '../utils/create-id.ts';
import type { ArticleCreationService } from './article-creation.service.ts';

type Dependencies = {
  ideas: IdeaRepository;
  creation: ArticleCreationService;
  transactions: TransactionRunner;
  clock: Clock;
};

const toView = ({ createdAt, ...idea }: Idea): IdeaView => ({
  ...idea,
  createdAt: createdAt.toISOString(),
});

/** Hộp ý tưởng: ghi vội một ý, để sau này biến thành bài nháp. */
export class IdeaService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async list(): Promise<IdeaView[]> {
    return (await this.#dependencies.ideas.list()).map(toView);
  }

  async add(text: string): Promise<IdeaView> {
    const { ideas, clock } = this.#dependencies;
    if ((await ideas.count()) >= MAX_IDEAS) throw new AppError('IDEA_LIMIT_REACHED');
    const createdAt = clock();
    const idea = { id: createId(createdAt), text, createdAt };
    await ideas.insert(idea);
    return toView(idea);
  }

  async remove(id: string): Promise<void> {
    if (!(await this.#dependencies.ideas.delete(id))) throw new AppError('NOT_FOUND');
  }

  /** Bài hiện ra và ý biến mất trong cùng một transaction, nên không lúc nào mất cả hai. */
  async toDraft(id: string): Promise<AdminArticle> {
    const { ideas, creation, transactions } = this.#dependencies;
    const article = await transactions.run(async (transaction) => {
      const idea = await ideas.find(id, transaction);
      if (!idea) throw new AppError('NOT_FOUND');
      await ideas.delete(id, transaction);
      const { title } = noteSummary(idea.text);
      return creation.insert({ type: 'post', title, content: idea.text }, transaction);
    });
    return creation.show(article);
  }
}
