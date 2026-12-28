import {
  ALERT_TEXTS,
  alertKindSchema,
  dataOf,
  pageOf,
  securityAlertSchema,
  securitySummarySchema,
  testAlertResultSchema,
  type AlertKind,
} from '@personal-hub/shared';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ALERT_RULES } from '../../src/entities/security-alert.ts';
import { createAdminClient, type AdminClient } from '../support/admin-client.ts';
import { ORIGIN, PASSWORD, USERNAME, createTestApp } from '../support/test-app.ts';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;

beforeEach(async () => {
  context = createTestApp({ clientIpHeader: 'cf-connecting-ip' });
  admin = await createAdminClient(context);
});
afterEach(() => {
  vi.useRealTimers();
});

const note = (kind: AlertKind, times = 1) => {
  for (let index = 0; index < times; index++) context.services.monitor.note(kind);
};
/** Thông báo đang nằm trong database, sau khi mọi thứ trong bộ nhớ đã được ghi. */
const saved = async () => {
  await context.services.monitor.flush();
  return context.repositories.securityAlerts.alerts;
};
const kinds = async () => (await saved()).map(({ kind }) => kind);
const emails = () => context.alertSender.attempts;
const summary = async () =>
  dataOf(securitySummarySchema).parse((await admin.call('get', '/security/summary')).body).data;

describe('ngưỡng', () => {
  test.each(Object.entries(ALERT_RULES).filter(([, { threshold }]) => threshold > 1))(
    '%s: thiếu một lần thì chưa báo, đủ thì báo đúng số lần',
    async (kind, { threshold, severity }) => {
      note(kind as AlertKind, threshold - 1);
      expect(await saved()).toEqual([]);
      note(kind as AlertKind);
      expect(await saved()).toMatchObject([{ kind, severity, count: threshold }]);
    },
  );

  test('rải rác qua nhiều khoảng thời gian thì không báo', async () => {
    for (let index = 0; index < 5; index++) {
      note('failed_logins', 9);
      context.advance(15 * MINUTE);
    }
    expect(await saved()).toEqual([]);
  });

  test('100.000 lần trong một giờ chỉ có một thông báo và một email', async () => {
    for (let minute = 0; minute < 50; minute++) {
      note('failed_logins', 2_000);
      await context.services.monitor.flush();
      context.advance(MINUTE);
    }
    expect(await saved()).toMatchObject([{ kind: 'failed_logins', count: 100_000 }]);
    expect(emails()).toHaveLength(1);
  });

  test('đang bị gọi dồn thì mỗi phút chỉ ghi database một lần', () => {
    vi.useFakeTimers();
    const add = vi.spyOn(context.repositories.securityCounts, 'add');
    note('blocked_calls', 299);
    expect(add).not.toHaveBeenCalled();
    return vi.advanceTimersByTimeAsync(MINUTE).then(() => {
      expect(add).toHaveBeenCalledTimes(1);
    });
  });

  test('chuyện kéo dài quá một giờ thì báo lại', async () => {
    note('password_guessing');
    await saved();
    context.advance(61 * MINUTE);
    note('password_guessing');
    expect(await saved()).toHaveLength(2);
    expect(emails()).toHaveLength(2);
  });

  test('chuyện mới không bị giấu trong thông báo đã đọc', async () => {
    note('session_reuse');
    const [first] = await saved();
    await context.services.security.markRead([first?.id ?? '']);
    context.advance(30 * MINUTE);
    await admin.renewToken();
    note('session_reuse');
    expect(await saved()).toHaveLength(2);
    expect(await summary()).toMatchObject({ unread: 1, critical: { kind: 'session_reuse' } });
    expect(emails()).toHaveLength(2);
  });

  test('số đếm chưa ghi được thì cộng vào lần sau', async () => {
    const { securityCounts } = context.repositories;
    vi.spyOn(securityCounts, 'add').mockRejectedValueOnce(new Error('mất kết nối'));
    note('failed_logins', 3);
    await context.services.monitor.flush();
    note('failed_logins', 2);
    await context.services.monitor.flush();
    expect((await summary()).last24h.failedLogins).toBe(5);
  });

  test('database hỏng thì nơi báo không bị ảnh hưởng, và lần sau vẫn ghi được', async () => {
    const { securityAlerts } = context.repositories;
    vi.spyOn(securityAlerts, 'addOrMerge').mockRejectedValueOnce(new Error('mất kết nối'));
    expect(() => {
      note('ceiling_reached');
    }).not.toThrow();
    note('cleanup_failed');
    await context.services.monitor.flush();
    // Lần hỏng không kéo theo loại khác, và được ghi lại ở lượt sau.
    expect((await kinds()).toSorted()).toEqual(['ceiling_reached', 'cleanup_failed']);
    expect((await saved()).map(({ count }) => count)).toEqual([1, 1]);
  });
});

describe('email', () => {
  test('chỉ gửi mức Critical và High, không có địa chỉ mạng', async () => {
    note('ceiling_reached');
    note('cleanup_failed');
    note('session_reuse');
    await saved();
    expect(emails()).toHaveLength(1);
    expect(emails()[0]?.subject).toBe('[HieuTran.in] An old sign-in was used again');
    expect(emails()[0]?.text).toContain('27 Dec 2026, 09:00 (Vietnam time)');
    expect(emails()[0]?.text).toContain(`${ORIGIN}/admin/security`);
  });

  test('mỗi thiết bị mới là một email riêng, tối đa 10 email mỗi ngày', async () => {
    note('new_device', 15);
    expect(await saved()).toHaveLength(15);
    expect(emails()).toHaveLength(10);
    context.advance(DAY);
    note('new_device');
    await saved();
    expect(emails()).toHaveLength(11);
  });

  test('dò mật khẩu cả ngày cũng không làm mất email của việc quan trọng khác', async () => {
    for (let hour = 0; hour < 12; hour++) {
      note('password_guessing');
      note('failed_logins', 10);
      await saved();
      context.advance(61 * MINUTE);
    }
    expect(emails()).toHaveLength(6);
    note('new_device');
    note('session_reuse');
    await saved();
    expect(emails()).toHaveLength(8);
  });

  test('dịch vụ email treo thì thông báo sau vẫn được ghi', async () => {
    vi.spyOn(context.alertSender, 'send').mockReturnValue(new Promise(() => undefined));
    note('session_reuse');
    note('password_guessing');
    expect(await saved()).toHaveLength(2);
  });

  test.each([
    [0, 'sent', 1],
    [1, 'sent', 2],
    [2, 'failed', 2],
  ] as const)('gửi thử: hỏng %i lần thì kết quả là %s', async (failures, email, attempts) => {
    context.alertSender.failures = failures;
    const response = await admin.call('post', '/security/alerts/test').expect(200);
    expect(dataOf(testAlertResultSchema).parse(response.body).data).toEqual({ email });
    expect(emails()).toHaveLength(attempts);
    expect(await kinds()).toEqual(['test']);
  });

  test('chưa cài email thì nói rõ, chuông vẫn có thông báo', async () => {
    context = createTestApp({ hasEmail: false });
    admin = await createAdminClient(context);
    const response = await admin.call('post', '/security/alerts/test').expect(200);
    expect(response.body).toEqual({ data: { email: 'off' } });
    expect((await summary()).unread).toBe(1);
  });
});

describe('chuyện thật dẫn tới thông báo', () => {
  let addresses = 0;
  const login = (
    password: string,
    cookie = '',
    address = `10.1.${addresses >> 8}.${addresses++ & 255}`,
  ) =>
    request(context.app)
      .post('/api/auth/login')
      .set({ Origin: ORIGIN, 'CF-Connecting-IP': address, Cookie: cookie })
      .send({ username: USERNAME, password });
  beforeEach(() => context.services.accounts.create({ username: USERNAME, password: PASSWORD }));

  test('đăng nhập từ máy lạ thì báo, lần sau từ chính máy đó thì không', async () => {
    const response = await login(PASSWORD).expect(200);
    expect(await kinds()).toEqual(['new_device']);
    const cookies = response.get('Set-Cookie')?.map((cookie) => cookie.split(';')[0]);
    await login(PASSWORD, cookies?.join('; ')).expect(200);
    expect(await kinds()).toEqual(['new_device']);
  });

  test('dò mật khẩu từ nhiều địa chỉ: báo ngay ở lần thứ 30', { timeout: 60_000 }, async () => {
    for (let index = 0; index < 29; index++) await login('sai mat khau').expect(401);
    expect(await kinds()).toEqual(['failed_logins']);
    await login('sai mat khau').expect(401);
    expect(await kinds()).toEqual(['password_guessing', 'failed_logins']);
    await login('sai mat khau').expect(429);
    await saved();
    expect((await summary()).last24h).toMatchObject({ failedLogins: 30, blockedCalls: 1 });
  });

  test('mã phiên cũ bị dùng lại', async () => {
    const first = (await login(PASSWORD).expect(200)).get('Set-Cookie')?.[0]?.split(';')[0] ?? '';
    const refresh = () =>
      request(context.app).post('/api/auth/refresh').set({ Origin: ORIGIN, Cookie: first });
    await refresh().expect(200);
    context.advance(MINUTE);
    await refresh().expect(401);
    expect(await kinds()).toContain('session_reuse');
  });

  test('gõ cửa khu quản trị, và gọi quá nhanh', async () => {
    const knock = () =>
      request(context.app).get('/API/Admin/articles').set('CF-Connecting-IP', '10.9.9.9');
    for (let index = 0; index < 50; index++) await knock().expect(401);
    expect(await kinds()).toEqual(['admin_probing']);
  });

  test('không đọc được địa chỉ thì báo, trừ lần nơi chạy máy chủ hỏi thăm sức khỏe', async () => {
    for (let index = 0; index < 30; index++) await request(context.app).get('/api/health');
    expect(await saved()).toEqual([]);
    for (let index = 0; index < 20; index++) await request(context.app).get('/api/public/site');
    expect(await kinds()).toEqual(['unknown_address']);
  });

  test('việc dọn và việc tạo lại trang bị lỗi', async () => {
    context.publisher.rejection = 'hỏng';
    await expect(context.services.siteBuild.request()).rejects.toThrow();
    vi.spyOn(context.repositories.media, 'listDeleting').mockRejectedValue(new Error('hỏng'));
    await context.services.cleanup.run();
    expect((await kinds()).toSorted()).toEqual(['cleanup_failed', 'site_build_failed']);
  });
});

describe('trang quản trị', () => {
  test.each([
    ['get', '/api/admin/security/summary'],
    ['get', '/api/admin/security/alerts'],
    ['post', '/api/admin/security/alerts/read'],
    ['post', '/api/admin/security/alerts/test'],
  ] as const)('%s %s cần đăng nhập', async (method, path) => {
    await request(context.app)[method](path).expect(401);
    expect(emails()).toEqual([]);
  });

  test('tóm tắt có địa chỉ của chính mình, số chưa đọc và mức Critical mới nhất', async () => {
    note('cleanup_failed');
    note('session_reuse');
    await saved();
    const response = await admin
      .call('get', '/security/summary')
      .set('CF-Connecting-IP', '9.8.7.6');
    expect(dataOf(securitySummarySchema).parse(response.body).data).toMatchObject({
      address: '9.8.7.6',
      unread: 2,
      critical: { kind: 'session_reuse' },
      last24h: { failedLogins: 0, blockedCalls: 0, serverErrors: 0 },
    });
  });

  test('đánh dấu đã đọc thì chỉ những cái được chọn', async () => {
    note('cleanup_failed');
    note('session_reuse');
    await saved();
    const response = await admin.call('get', '/security/alerts').expect(200);
    const { data, meta } = pageOf(securityAlertSchema).parse(response.body);
    expect(meta.total).toBe(2);
    const critical = data.find(({ kind }) => kind === 'session_reuse');
    await admin.call('post', '/security/alerts/read', { ids: [critical?.id] }).expect(204);
    expect(await summary()).toMatchObject({ unread: 1, critical: null });
  });

  test.each([{}, { ids: [] }, { ids: ['x'] }, { ids: [{ $ne: null }] }, { all: true }])(
    'từ chối %j',
    async (body) => {
      await admin.call('post', '/security/alerts/read', body).expect(400);
    },
  );

  test('gửi thử quá 5 lần một phút thì phải đợi', async () => {
    for (let index = 0; index < 5; index++)
      await admin.call('post', '/security/alerts/test').expect(200);
    await admin.call('post', '/security/alerts/test').expect(429);
  });
});

test('loại nào cũng có lời giải thích', () => {
  for (const kind of alertKindSchema.options) {
    expect(ALERT_TEXTS[kind].title, kind).not.toBe('');
    expect(ALERT_TEXTS[kind].advice, kind).not.toBe('');
  }
});
