import type { Settings, UpdateSettingsInput } from '@personal-hub/shared';
import type { SettingsRepository } from '../interfaces/settings-repository.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import type { ContentChangeService } from './content-change.service.ts';
import type { MediaLinkService } from './media-link.service.ts';

type Dependencies = {
  settings: SettingsRepository;
  mediaLinks: MediaLinkService;
  contentChange: ContentChangeService;
  clock: Clock;
};

/** Lời mở đầu trang chủ, trang giới thiệu và kiểu sắp xếp mặc định. */
export class SettingsService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  /** Gọi một lần lúc khởi động, để các hàm khác luôn có thiết lập mà đọc. */
  initialize(): Promise<void> {
    const { settings, clock } = this.#dependencies;
    return settings.initialize(clock());
  }

  async get(): Promise<Settings> {
    const { defaultSort, aboutContent, slogan, intro, version, updatedAt } =
      await this.#dependencies.settings.find();
    return {
      defaultSort,
      aboutContent,
      slogan,
      intro,
      version,
      updatedAt: updatedAt.toISOString(),
    };
  }

  async update({ version, ...input }: UpdateSettingsInput): Promise<Settings> {
    const { settings, mediaLinks, contentChange, clock } = this.#dependencies;
    await contentChange.run(async (transaction, markPublic) => {
      const current = await settings.find(transaction);
      if (current.version !== version)
        throw new AppError('VERSION_CONFLICT', { currentVersion: current.version });
      const previousIds = current.aboutMediaIds;
      const aboutMediaIds =
        input.aboutContent === undefined
          ? previousIds
          : await mediaLinks.link({ texts: [input.aboutContent], previousIds }, transaction);
      await settings.update({ ...input, aboutMediaIds }, clock(), transaction);
      markPublic();
    });
    return this.get();
  }
}
