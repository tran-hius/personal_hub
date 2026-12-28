import { RecordedEvents } from '../support/in-memory-security.ts';
import { dataOf, siteBuildSchema } from '@personal-hub/shared';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { SiteBuildService } from '../../src/services/site-build.service.ts';
import { createAdminClient, errorOf, type AdminClient } from '../support/admin-client.ts';
import { FakeSitePublisher } from '../support/fake-services.ts';
import { createInMemoryRepositories } from '../support/in-memory-repositories.ts';
import { captureLogs } from '../support/log-capture.ts';
import { createTestApp } from '../support/test-app.ts';

const MINUTE = 60_000;

describe('trạng thái trang công khai', () => {
  let context: ReturnType<typeof createTestApp>;
  let admin: AdminClient;
  beforeEach(async () => {
    context = createTestApp();
    context.publisher.version = 0;
    admin = await createAdminClient(context);
  });
  const status = async () =>
    dataOf(siteBuildSchema).parse((await admin.call('get', '/site-build').expect(200)).body).data;
  const catchUp = () => context.services.siteBuild.catchUp();

  test('đăng bài: đang cập nhật cho tới khi trang mới công bố đúng số phiên bản', async () => {
    expect(await status()).toMatchObject({ state: 'up_to_date', contentVersion: 0 });
    await admin.published('A');
    expect(await status()).toMatchObject({
      state: 'updating',
      contentVersion: 1,
      publishedVersion: 0,
      requestedAt: null,
    });
    const response = await admin.call('post', '/site-build').expect(202);
    expect(dataOf(siteBuildSchema).parse(response.body).data).toMatchObject({
      state: 'updating',
      requestedAt: context.now().toISOString(),
    });
    context.publisher.version = 1;
    expect((await status()).state).toBe('up_to_date');
  });

  test('yêu cầu bị từ chối: báo lỗi, và lần kiểm tra sau tự gửi lại', async () => {
    await admin.act(await admin.published('A'), 'unpublish');
    context.publisher.rejection = 'Nơi đăng web từ chối yêu cầu (HTTP 409)';
    const response = await admin.call('post', '/site-build').expect(502);
    expect(errorOf(response).code).toBe('UPSTREAM_FAILED');
    expect(await status()).toMatchObject({ state: 'failed', error: context.publisher.rejection });
    expect(await catchUp()).toBe(false);

    context.publisher.rejection = null;
    expect(await catchUp()).toBe(true);
    expect(await status()).toMatchObject({ state: 'updating', error: null });
  });

  test('build lỗi giữa chừng: quá 15 phút thì cảnh báo và tự gửi lại, trước đó thì đợi', async () => {
    await admin.published('A');
    expect(await catchUp()).toBe(true);
    context.advance(15 * MINUTE - 1);
    expect(await catchUp()).toBe(false);
    context.advance(2);
    await admin.renewToken();
    expect((await status()).state).toBe('failed');
    expect(await catchUp()).toBe(true);
    expect(context.publisher.requests).toBe(2);
  });

  test('máy chủ tắt ngay sau khi gỡ bài: lúc khởi động lại vẫn biết mà gửi yêu cầu', async () => {
    await admin.published('A');
    expect(await context.services.cleanup.run()).toMatchObject({ buildRequested: true });
  });

  test('có thay đổi mới thì lỗi cũ không còn tính', async () => {
    const article = await admin.published('A');
    context.publisher.rejection = 'lỗi';
    await admin.call('post', '/site-build').expect(502);
    await admin.act(article, 'unpublish');
    expect(await status()).toMatchObject({ state: 'updating', requestedAt: null, error: null });
  });

  test('khôi phục database từ bản sao lưu: trang có số lớn hơn vẫn được coi là cũ', async () => {
    context.publisher.version = 80;
    context.publisher.rejection = 'lỗi';
    await admin.published('A');
    expect(await catchUp()).toBe(false);
    expect(await status()).toMatchObject({ state: 'failed', publishedVersion: 80 });
  });

  test('trang không trả lời trong chốc lát: không báo lỗi và không tạo lại', async () => {
    await admin.published('A');
    await catchUp();
    context.publisher.version = 1;
    expect((await status()).state).toBe('up_to_date');
    context.publisher.version = null;
    context.advance(20 * MINUTE);
    await admin.renewToken();
    expect((await status()).state).toBe('up_to_date');
    expect(await catchUp()).toBe(false);
  });

  test('chưa bao giờ đọc được phiên bản: có cảnh báo, nhưng không tạo lại mãi', async () => {
    context.publisher.version = null;
    expect(await catchUp()).toBe(true);
    context.advance(20 * MINUTE);
    await admin.renewToken();
    expect(await status()).toMatchObject({
      state: 'failed',
      error: "Couldn't read the version of the public site",
    });
    expect(await catchUp()).toBe(false);
  });

  test('chưa đọc được phiên bản của trang thì không coi là đã cập nhật', async () => {
    context.publisher.version = null;
    expect((await status()).state).toBe('updating');
  });
});

describe('gộp yêu cầu', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('nhiều thay đổi sát nhau chỉ gửi một yêu cầu, lỗi thì không làm sập máy chủ', async () => {
    const { settings } = createInMemoryRepositories();
    const clock = () => new Date();
    await settings.initialize(clock());
    const publisher = new FakeSitePublisher();
    const { logger } = captureLogs();
    const service = new SiteBuildService({
      settings,
      publisher,
      clock,
      logger,
      events: new RecordedEvents(),
    });
    for (let i = 0; i < 5; i++) {
      service.schedule();
      await vi.advanceTimersByTimeAsync(5_000);
    }
    expect(publisher.requests).toBe(0);
    publisher.rejection = 'lỗi';
    await vi.advanceTimersByTimeAsync(5_000);
    expect(publisher.requests).toBe(1);
    expect((await settings.find()).buildError).toBe('lỗi');
  });
});
