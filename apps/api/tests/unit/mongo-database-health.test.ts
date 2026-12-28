import type { Db } from 'mongodb';
import { expect, test } from 'vitest';
import { MongoDatabaseHealth } from '../../src/repositories/mongo-database-health.ts';

type Command = (command: object, options: { signal: AbortSignal }) => Promise<unknown>;
const healthOf = (command: Command) => new MongoDatabaseHealth({ command } as unknown as Db);

test('database trả lời', async () => {
  expect(await healthOf(() => Promise.resolve({ ok: 1 })).isReachable()).toBe(true);
});

test('database báo lỗi thì trả false, không ném lỗi', async () => {
  expect(await healthOf(() => Promise.reject(new Error('mất kết nối'))).isReachable()).toBe(false);
});

test('database treo: hủy lệnh sau khoảng 2 giây để trả lại kết nối, rồi trả false', async () => {
  let canceled = false;
  const hang: Command = (_command, { signal }) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => {
        canceled = true;
        reject(new Error('đã hủy'));
      });
    });

  const startedAt = performance.now();
  expect(await healthOf(hang).isReachable()).toBe(false);
  expect(performance.now() - startedAt).toBeLessThan(8_000); // chừa chỗ cho máy đang bận
  expect(canceled).toBe(true);
});
