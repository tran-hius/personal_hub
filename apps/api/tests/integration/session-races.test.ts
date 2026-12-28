import { RecordedEvents } from '../support/in-memory-security.ts';
import { beforeAll, expect, test } from 'vitest';
import { createAccountServices } from '../../src/account-container.ts';
import { ensureIndexes } from '../../src/repositories/indexes.ts';
import { createMongoRepositories } from '../../src/repositories/mongo-repositories.ts';
import { codeAt } from '../../src/utils/totp.ts';
import { useTestDatabase } from './test-database.ts';

const ROUNDS = 15;
const USERNAME = 'hieu';
const passwordOf = (round: number) => `mat khau so ${round} rat dai`;

const { client, db } = useTestDatabase();
const { accounts, accountSecurity, auth, deviceSessions } = createAccountServices({
  events: new RecordedEvents(),
  repositories: createMongoRepositories(client, db),
  clock: () => new Date(),
  accessTokenSecret: 's'.repeat(64),
});
let networks = 0;
/** Mỗi lần một địa chỉ mạng, để giới hạn 5 lần sai không xen vào. */
const login = (round: number) =>
  auth.login(
    { username: USERNAME, password: passwordOf(round) },
    { network: `10.0.0.${++networks}` },
  );
const tokenOrNull = (signingIn: Promise<{ refreshToken: string }>) =>
  signingIn.then(
    ({ refreshToken }) => refreshToken,
    () => null,
  );

beforeAll(async () => {
  await ensureIndexes(db);
  await accounts.create({ username: USERNAME, password: passwordOf(0) });
});

test('gia hạn cùng lúc với đăng xuất: không token nào còn dùng được', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const { refreshToken: old } = await login(0);
    const { refreshToken: current } = await auth.refresh({ refreshToken: old });
    // `old` vẫn trong 30 giây được phép dùng lại, nên có thể sinh thêm một token đúng lúc đăng xuất.
    const [late] = await Promise.all([
      tokenOrNull(auth.refresh({ refreshToken: old })),
      auth.logout(current),
    ]);
    for (const token of [old, current, late]) {
      if (token)
        await expect(auth.refresh({ refreshToken: token })).rejects.toMatchObject({
          code: 'UNAUTHENTICATED',
        });
    }
  }
}, 60_000);

test('đăng nhập và gia hạn cùng lúc với đặt lại mật khẩu: không phiên cũ nào sống sót', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const { refreshToken: existing } = await login(round);
    const tokens = await Promise.all([
      tokenOrNull(login(round)),
      tokenOrNull(auth.refresh({ refreshToken: existing })),
      accounts.resetPassword(passwordOf(round + 1)).then(() => null),
    ]);
    for (const token of [existing, ...tokens]) {
      if (token)
        await expect(auth.refresh({ refreshToken: token })).rejects.toMatchObject({
          code: 'UNAUTHENTICATED',
        });
    }
  }
}, 60_000);

test('đăng nhập bằng mỗi mật khẩu cùng lúc với bật 2 lớp: không phiên nào sống sót', async () => {
  const password = 'mat khau cho phan hai lop';
  await accounts.resetPassword(password);
  const signIn = () =>
    auth.login({ username: USERNAME, password }, { network: `10.1.0.${++networks % 250}` });
  for (let round = 0; round < ROUNDS; round++) {
    await signIn();
    const sessionId = (await deviceSessions.list(null))[0]?.id ?? null;
    const { secret } = await accountSecurity.begin(sessionId);
    const code = codeAt(secret, Math.floor(Date.now() / 30_000));
    const [late] = await Promise.all([
      tokenOrNull(signIn()),
      accountSecurity.enable(sessionId, { password, secret, code }),
    ]);
    if (late)
      await expect(auth.refresh({ refreshToken: late })).rejects.toMatchObject({
        code: 'UNAUTHENTICATED',
      });
    // Tắt để làm lại vòng sau, và mở khóa số lần thử của các máy lạ.
    await accounts.turnOffTwoFactor();
  }
}, 60_000);
