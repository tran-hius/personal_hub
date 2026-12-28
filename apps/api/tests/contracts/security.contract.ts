import { expect, test } from 'vitest';
import type { AlertKind, AlertSeverity } from '@personal-hub/shared';
import type { Repositories } from '../../src/interfaces/repositories.ts';

type Used = Pick<Repositories, 'securityAlerts' | 'securityCounts'>;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const START = new Date('2026-12-27T02:30:00.000Z');
const at = (milliseconds: number) => new Date(START.getTime() + milliseconds);

/** `repositories` phải trả về database trống ở mỗi test. Bản giả và MongoDB thật phải trả lời giống hệt nhau. */
export function describeSecurity(repositories: () => Used) {
  const alerts = () => repositories().securityAlerts;
  const report = (
    kind: AlertKind,
    time: number,
    count = 1,
    severity: AlertSeverity = 'medium',
  ) => ({
    kind,
    severity,
    count,
    at: at(time),
  });
  const list = async () => (await alerts().list({ page: 1, pageSize: 20 })).items;

  test('cùng loại trong khoảng gộp thì cộng dồn, ngoài khoảng hoặc khác loại thì tạo mới', async () => {
    const first = await alerts().addOrMerge(report('server_errors', 0, 10), at(-HOUR));
    expect(first).toEqual({
      id: first?.id,
      kind: 'server_errors',
      severity: 'medium',
      count: 10,
      firstAt: START,
      lastAt: START,
      readAt: null,
    });
    expect(await alerts().addOrMerge(report('server_errors', MINUTE, 3), at(-1))).toBeNull();
    expect(await alerts().addOrMerge(report('memory_high', MINUTE), at(-1))).not.toBeNull();
    expect(await alerts().addOrMerge(report('server_errors', HOUR), at(0))).not.toBeNull();
    expect((await list()).map(({ kind, count, lastAt }) => [kind, count, lastAt])).toEqual([
      ['server_errors', 1, at(HOUR)],
      ['memory_high', 1, at(MINUTE)],
      ['server_errors', 13, at(MINUTE)],
    ]);
  });

  test('không cộng vào thông báo đã đọc, để chuyện mới không bị giấu', async () => {
    const first = await alerts().addOrMerge(report('session_reuse', 0), at(-HOUR));
    await alerts().markRead([first?.id ?? ''], at(1));
    const second = await alerts().addOrMerge(report('session_reuse', MINUTE), at(-HOUR));
    expect(second).toMatchObject({ count: 1, readAt: null });
  });

  test('đánh dấu đã đọc đúng cái được chọn, và giữ nguyên lúc đọc đầu tiên', async () => {
    const older = await alerts().add(report('session_reuse', 0, 1, 'critical'));
    const newer = await alerts().add(report('password_guessing', 1, 1, 'critical'));
    const latest = await alerts().add(report('test', 2, 1, 'low'));
    expect(await alerts().countUnread()).toBe(3);
    expect(await alerts().latestUnreadCritical()).toEqual(newer);

    await alerts().markRead([newer.id], at(5));
    await alerts().markRead([newer.id, latest.id], at(9));
    expect(await alerts().latestUnreadCritical()).toEqual(older);
    expect(await alerts().countUnread()).toBe(1);
    expect((await list()).map(({ readAt }) => readAt)).toEqual([at(9), at(5), null]);
    await alerts().markRead([older.id], at(9));
    expect(await alerts().latestUnreadCritical()).toBeNull();
  });

  test('số đếm cộng theo giờ, giờ đã qua hết thì không tính', async () => {
    const { securityCounts: counts } = repositories();
    const none = { failedLogins: 0, blockedCalls: 0, serverErrors: 0 };
    expect(await counts.sumSince(START)).toEqual(none);
    await counts.add(at(-HOUR), { ...none, failedLogins: 100 });
    await counts.add(at(0), { ...none, failedLogins: 2 });
    await counts.add(at(MINUTE), { failedLogins: 1, blockedCalls: 5, serverErrors: 4 });
    expect(await counts.sumSince(START)).toEqual({
      failedLogins: 3,
      blockedCalls: 5,
      serverErrors: 4,
    });
  });
}
