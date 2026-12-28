import type { Server } from 'node:http';
import { createApp } from './app.ts';
import { readEnv, type Env } from './config/env.ts';
import { createLogger } from './config/logger.ts';
import { connectMongo, type MongoConnection } from './config/mongo.ts';
import { createContainer, type Container } from './container.ts';
import type { SecurityEvents } from './interfaces/security-events.ts';
import type { Logger } from './interfaces/logger.ts';
import { CloudinaryImageStorage } from './repositories/cloudinary-image-storage.ts';
import { ClaudeProvider } from './repositories/claude-provider.ts';
import { GeminiProvider } from './repositories/gemini-provider.ts';
import { HackerNewsSource } from './repositories/hacker-news-source.ts';
import { HttpSitePublisher } from './repositories/http-site-publisher.ts';
import { HttpsPageReader } from './repositories/https-page-reader.ts';
import { ensureIndexes } from './repositories/indexes.ts';
import { MongoDatabaseHealth } from './repositories/mongo-database-health.ts';
import { createMongoRepositories } from './repositories/mongo-repositories.ts';
import { ResendAlertSender } from './repositories/resend-alert-sender.ts';
import { UnconfiguredImageStorage } from './repositories/unconfigured-image-storage.ts';

const SHUTDOWN_TIMEOUT_MS = 10_000;
const CLEANUP_INTERVAL_MS = 60 * 60_000;
const MEMORY_CHECK_MS = 60_000;
/** Máy chủ miễn phí có 512 MB, bình thường API dùng 70 đến 140 MB. */
const HIGH_MEMORY_BYTES = 400 * 1024 * 1024;
const clock = () => new Date();

const watchMemory = (events: SecurityEvents) =>
  setInterval(() => {
    if (process.memoryUsage.rss() > HIGH_MEMORY_BYTES) events.note('memory_high');
  }, MEMORY_CHECK_MS);

/** Dọn ngay khi khởi động, kể cả khi vừa thức dậy, rồi mỗi giờ một lần. */
function scheduleCleanup(cleanup: Container['cleanup'], logger: Logger): NodeJS.Timeout {
  const run = () => {
    cleanup.run().then(
      (result) => {
        logger.info(result, 'đã dọn xong');
      },
      (error: unknown) => {
        logger.error({ err: error }, 'lần dọn này bị lỗi, giờ sau thử lại');
      },
    );
  };
  run();
  return setInterval(run, CLEANUP_INTERVAL_MS);
}

function createServices(env: Env, { client, db }: MongoConnection, logger: Logger): Container {
  const { accessTokenSecret, alertEmail, cloudinary, deployHookUrl, gemini, webOrigin } = env;
  if (!cloudinary) logger.warn({}, 'chưa có CLOUDINARY_URL, chưa tải ảnh lên được');
  if (!deployHookUrl) logger.warn({}, 'chưa có DEPLOY_HOOK_URL, trang công khai chưa tự cập nhật');
  if (!alertEmail) logger.warn({}, 'chưa cài email báo động, thông báo chỉ có ở trang quản trị');
  return createContainer({
    repositories: createMongoRepositories(client, db),
    databaseHealth: new MongoDatabaseHealth(db),
    storage: cloudinary ? new CloudinaryImageStorage(cloudinary) : new UnconfiguredImageStorage(),
    publisher: new HttpSitePublisher({ deployHookUrl, siteUrl: webOrigin }),
    clock,
    accessTokenSecret,
    logger,
    alerting: {
      sender: alertEmail && new ResendAlertSender(alertEmail),
      siteUrl: webOrigin,
    },
    assistant: {
      providers: { gemini: new GeminiProvider(), claude: new ClaudeProvider() },
      // Claude tính tiền theo lượng dùng, nên mặc định là model rẻ nhất.
      defaults: { gemini, claude: { apiKey: null, model: 'claude-haiku-5-5' } },
      news: new HackerNewsSource(clock),
      pages: new HttpsPageReader(),
    },
  });
}

async function start(env: Env, logger: Logger): Promise<void> {
  const connection = await connectMongo(env.mongodbUri);
  await ensureIndexes(connection.db);
  const services = createServices(env, connection, logger);
  await services.settings.initialize();

  if (!env.clientIpHeader)
    logger.warn({}, 'chưa có CLIENT_IP_HEADER, chạy sau Cloudflare thì giới hạn số lần gọi bị hở');
  if (!env.buildKey)
    logger.warn({}, 'chưa có BUILD_KEY, ai cũng đọc được toàn bộ nội dung một lần');
  const { webOrigin, trustProxyHops, clientIpHeader, cleanupKey, buildKey } = env;
  const access = { webOrigin, trustProxyHops, clientIpHeader, cleanupKey, buildKey };
  const app = createApp({ ...access, logger, services, clock });
  const server = await listen(app, env);
  logger.info({ host: env.host, port: env.port }, 'máy chủ đã chạy');
  const timers = [scheduleCleanup(services.cleanup, logger), watchMemory(services.monitor)];

  const stop = () => {
    logger.info({}, 'đang dừng máy chủ');
    for (const timer of timers) clearInterval(timer);
    // Ghi ngay, phòng khi có kết nối treo làm máy chủ bị dừng hẳn trước lần ghi cuối ở dưới.
    void services.monitor.flush();
    // Kết nối treo quá lâu thì dừng hẳn, không đợi mãi.
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
    server.close(() => void services.monitor.flush().then(() => connection.client.close()));
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

function listen(app: ReturnType<typeof createApp>, { host, port }: Env): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, host, (error) => {
      if (error) reject(error);
      else resolve(server);
    });
  });
}

function readEnvOrExit(): Env {
  try {
    return readEnv(process.env);
  } catch (error) {
    // Chưa có logger ở bước này. Thông báo của readEnv không chứa giá trị của biến.
    console.error((error as Error).message);
    process.exit(1);
  }
}

const env = readEnvOrExit();
const logger = createLogger(env.logLevel);
try {
  await start(env, logger);
} catch (error) {
  logger.error({ err: error }, 'không khởi động được');
  process.exit(1);
}
