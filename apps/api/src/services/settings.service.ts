import type { Settings, SiteInfo, UpdateSettingsInput } from '@personal-hub/shared';
import type { SiteSettings } from '../entities/site-settings.ts';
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

/** Phần của thiết lập mà cả trang quản trị lẫn người đọc đều thấy. */
export const toSiteInfo = ({
  defaultSort,
  aboutContent,
  slogan,
  intro,
  nowLearning,
  nowLearningAt,
}: Pick<SiteSettings, Exclude<keyof SiteInfo, 'name'>>): Omit<SiteInfo, 'name'> => ({
  defaultSort,
  aboutContent,
  slogan,
  intro,
  nowLearning,
  nowLearningAt: nowLearningAt?.toISOString() ?? null,
});

/** Ngày của riêng ô "Đang học gì", để người đọc biết nó còn mới hay không. */
function nowLearningDate(
  current: SiteSettings,
  { nowLearning = current.nowLearning }: Omit<UpdateSettingsInput, 'version'>,
  now: Date,
): Pick<SiteSettings, 'nowLearningAt'> | null {
  if (nowLearning === current.nowLearning) return null;
  return { nowLearningAt: nowLearning === '' ? null : now };
}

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
    const { version, updatedAt, ...settings } = await this.#dependencies.settings.find();
    return { ...toSiteInfo(settings), version, updatedAt: updatedAt.toISOString() };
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
      const now = clock();
      const edit = { ...input, ...nowLearningDate(current, input, now), aboutMediaIds };
      await settings.update(edit, now, transaction);
      markPublic();
    });
    return this.get();
  }
}
