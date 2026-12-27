import type { SettingsRepository } from '../interfaces/settings-repository.ts';
import type { Transaction, TransactionRunner } from '../interfaces/transaction-runner.ts';
import type { SiteBuildService } from './site-build.service.ts';

/** `markPublic` báo rằng người đọc sẽ thấy khác đi. */
type Work<T> = (transaction: Transaction, markPublic: () => void) => Promise<T>;

type Dependencies = {
  settings: SettingsRepository;
  transactions: TransactionRunner;
  siteBuild: SiteBuildService;
};

/**
 * Mọi thay đổi nội dung đều chạy qua đây. Số phiên bản tăng trong cùng transaction với thay đổi,
 * nên không thể sửa xong mà trang công khai không biết để tạo lại.
 */
export class ContentChangeService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async run<T>(work: Work<T>): Promise<T> {
    const { settings, transactions, siteBuild } = this.#dependencies;
    const { result, isPublic } = await transactions.run(async (transaction) => {
      let isPublic = false;
      const result = await work(transaction, () => {
        isPublic = true;
      });
      if (isPublic) await settings.bumpContentVersion(transaction);
      return { result, isPublic };
    });
    if (isPublic) siteBuild.schedule();
    return result;
  }
}
