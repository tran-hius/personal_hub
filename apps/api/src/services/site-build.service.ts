import type { SiteBuild } from '@personal-hub/shared';
import type { Logger } from '../interfaces/logger.ts';
import type { BuildRequest, SettingsRepository } from '../interfaces/settings-repository.ts';
import type { SitePublisher } from '../interfaces/site-publisher.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';

/** Nhiều thay đổi sát nhau chỉ tạo lại trang một lần. */
const DEBOUNCE_MS = 10_000;
/** Quá chừng này mà trang vẫn cũ thì coi là lỗi, và được phép yêu cầu lại. */
const BUILD_TIMEOUT_MS = 15 * 60_000;
const OUTDATED_MESSAGE =
  'Requested over 15 minutes ago, but the public site is still the old version';
const UNKNOWN_MESSAGE = "Couldn't read the version of the public site";

type Dependencies = {
  settings: SettingsRepository;
  publisher: SitePublisher;
  clock: Clock;
  logger: Logger;
  events: SecurityEvents;
};

type Progress = BuildRequest & { publishedVersion: number | null };

/**
 * Giữ cho trang công khai kịp với nội dung. Dấu hiệu duy nhất là số phiên bản của trang đang chạy
 * khác số trong database, không dựa vào việc đã gửi yêu cầu hay chưa. Số của trang có thể lớn hơn,
 * khi database vừa được khôi phục từ bản sao lưu, và khi đó trang cũng cần tạo lại.
 */
export class SiteBuildService {
  readonly #dependencies: Dependencies;
  #timer: NodeJS.Timeout | null = null;
  /** Trang không trả lời trong chốc lát thì dùng số đọc được gần nhất, không vội coi là trang hỏng. */
  #lastSeenVersion: number | null = null;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async status(): Promise<SiteBuild> {
    const { settings, publisher } = this.#dependencies;
    this.#lastSeenVersion = (await publisher.publishedVersion()) ?? this.#lastSeenVersion;
    const publishedVersion = this.#lastSeenVersion;
    const { contentVersion, buildRequestedAt, buildError } = await settings.find();
    const request = { buildRequestedAt, buildError };

    const isUpToDate = publishedVersion === contentVersion;
    const error = isUpToDate ? null : this.#problemWith({ publishedVersion, ...request });
    return {
      state: isUpToDate ? 'up_to_date' : error === null ? 'updating' : 'failed',
      contentVersion,
      publishedVersion,
      requestedAt: request.buildRequestedAt?.toISOString() ?? null,
      error,
    };
  }

  /** Hẹn yêu cầu tạo lại trang. Máy chủ tắt trước giờ hẹn cũng không sao, vì lúc khởi động có kiểm tra lại. */
  schedule(): void {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.#timer = null;
      this.request().catch(() => undefined); // `request` đã ghi lỗi vào log và database.
    }, DEBOUNCE_MS).unref();
  }

  async request(): Promise<void> {
    const { settings, publisher, clock, logger, events } = this.#dependencies;
    const buildRequestedAt = clock();
    try {
      await publisher.requestBuild();
      await settings.recordBuildRequest({ buildRequestedAt, buildError: null });
    } catch (error) {
      const buildError = messageOf(error);
      logger.warn({ reason: buildError }, 'không yêu cầu tạo lại trang công khai được');
      events.note('site_build_failed');
      await settings.recordBuildRequest({ buildRequestedAt, buildError });
      throw new AppError('UPSTREAM_FAILED');
    }
  }

  /** Trang đang cũ mà không có lần tạo nào đang chạy thì yêu cầu tạo lại. Trả về có gửi yêu cầu được không. */
  async catchUp(): Promise<boolean> {
    const { state, requestedAt, error } = await this.status();
    const isWaiting = state === 'updating' && requestedAt !== null;
    // Đã yêu cầu rồi mà không đọc được phiên bản thì tạo lại cũng vậy, chỉ tốn phút build miễn phí.
    if (state === 'up_to_date' || isWaiting || error === UNKNOWN_MESSAGE) return false;
    return this.request().then(
      () => true,
      () => false,
    );
  }

  /** `null` khi lần tạo gần nhất vẫn đang trong thời gian chờ. */
  #problemWith({ publishedVersion, buildRequestedAt, buildError }: Progress): string | null {
    if (buildError !== null || buildRequestedAt === null) return buildError;
    const elapsedMs = this.#dependencies.clock().getTime() - buildRequestedAt.getTime();
    if (elapsedMs <= BUILD_TIMEOUT_MS) return null;
    return publishedVersion === null ? UNKNOWN_MESSAGE : OUTDATED_MESSAGE;
  }
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'Unknown error');
