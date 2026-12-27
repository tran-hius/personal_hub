import type { SitePublisher } from '../interfaces/site-publisher.ts';

const BUILD_REQUEST_TIMEOUT_MS = 10_000;
const VERSION_TIMEOUT_MS = 5_000;

/** `deployHookUrl` là bí mật: ai có nó cũng yêu cầu tạo lại trang được, nên không đưa vào thông báo lỗi. */
export class HttpSitePublisher implements SitePublisher {
  readonly #deployHookUrl: string | null;
  readonly #buildInfoUrl: string;

  constructor({ deployHookUrl, siteUrl }: { deployHookUrl: string | null; siteUrl: string }) {
    this.#deployHookUrl = deployHookUrl;
    this.#buildInfoUrl = `${siteUrl}/build-info.json`;
  }

  async requestBuild(): Promise<void> {
    if (!this.#deployHookUrl) throw new Error('DEPLOY_HOOK_URL is not set');
    const signal = AbortSignal.timeout(BUILD_REQUEST_TIMEOUT_MS);
    const response = await fetch(this.#deployHookUrl, { method: 'POST', signal }).catch(() => null);
    if (!response) throw new Error("Couldn't reach the web host");
    if (!response.ok)
      throw new Error(`The web host rejected the request (HTTP ${response.status})`);
  }

  async publishedVersion(): Promise<number | null> {
    try {
      const response = await fetch(this.#buildInfoUrl, {
        cache: 'no-store',
        signal: AbortSignal.timeout(VERSION_TIMEOUT_MS),
      });
      const { contentVersion } = (await response.json()) as { contentVersion?: unknown };
      return Number.isSafeInteger(contentVersion) ? (contentVersion as number) : null;
    } catch {
      return null; // Trang chưa có, đang ngủ hoặc trả về thứ khác: đều là chưa biết.
    }
  }
}
