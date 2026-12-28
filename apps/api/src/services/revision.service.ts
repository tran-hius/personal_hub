import type { Revision, RevisionItem } from '@personal-hub/shared';
import type { Article } from '../entities/article.ts';
import { chooseSurplus, createRevision, isWorthKeeping } from '../entities/article-revision.ts';
import type { RevisionRepository } from '../interfaces/revision-repository.ts';
import type { Transaction } from '../interfaces/transaction-runner.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { createId } from '../utils/create-id.ts';

const MAX_PER_ARTICLE = 30;
/** Các bản tự lưu cách nhau vài giây thì chỉ cất một bản trong chừng này. */
const AUTOSAVE_GAP_MS = 5 * 60_000;

/** Lịch sử của từng bài. Khôi phục là việc của trình soạn: mở bản cũ ra rồi lưu như một lần sửa. */
export class RevisionService {
  readonly #revisions: RevisionRepository;
  readonly #clock: Clock;

  constructor(revisions: RevisionRepository, clock: Clock) {
    this.#revisions = revisions;
    this.#clock = clock;
  }

  /**
   * Cất bản sắp bị thay, trong cùng transaction với lần lưu. Bản mà chủ trang tự bấm lưu thì luôn được cất.
   * Bản do trình soạn tự lưu chỉ được cất thưa, để buổi viết dài không đẩy mất các bản cũ.
   */
  async keep(current: Article, next: Article, transaction: Transaction): Promise<void> {
    if (!isWorthKeeping(current, next)) return;
    const now = this.#clock();
    const dates = await this.#revisions.listDates(current.id, transaction);
    const sinceLast = now.getTime() - (dates[0]?.createdAt.getTime() ?? 0);
    if (current.isAutosaved && sinceLast < AUTOSAVE_GAP_MS) return;

    const revision = createRevision(createId(now), current, now);
    await this.#revisions.insert(revision, transaction);
    const kept = [revision, ...dates];
    const surplus = chooseSurplus(kept, MAX_PER_ARTICLE);
    if (surplus.length > 0) await this.#revisions.deleteMany(surplus, transaction);
  }

  async list(articleId: string): Promise<RevisionItem[]> {
    const revisions = await this.#revisions.list(articleId);
    return revisions.map(({ id, title, savedAt }) => ({
      id,
      title,
      savedAt: savedAt.toISOString(),
    }));
  }

  async get(articleId: string, id: string): Promise<Revision> {
    const revision = await this.#revisions.find(articleId, id);
    if (!revision) throw new AppError('NOT_FOUND');
    const { title, savedAt, excerpt, content, references } = revision;
    return { id, title, savedAt: savedAt.toISOString(), excerpt, content, references };
  }
}
