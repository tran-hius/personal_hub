import { RecordedEvents } from '../support/in-memory-security.ts';
import { beforeAll, expect, test } from 'vitest';
import { ensureIndexes } from '../../src/repositories/indexes.ts';
import { MongoAuthAttemptRepository } from '../../src/repositories/mongo-auth-attempt-repository.ts';
import { PasswordGuard } from '../../src/services/password-guard.service.ts';
import { useTestDatabase } from './test-database.ts';

const { db } = useTestDatabase();
const guard = new PasswordGuard(
  new MongoAuthAttemptRepository(db),
  () => new Date(),
  new RecordedEvents(),
);

beforeAll(() => ensureIndexes(db));

test('200 địa chỉ thử cùng một lúc: đúng 30 lượt được phép', async () => {
  const results = await Promise.allSettled(
    Array.from({ length: 200 }, (_, i) => guard.forLogin(`10.0.0.${i}`, null).reserve()),
  );
  expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(30);
  await expect(guard.forLogin('10.0.1.1', 'máy quen').reserve()).resolves.toBe(4);
});
