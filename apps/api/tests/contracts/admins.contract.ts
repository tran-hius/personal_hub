import { expect, test } from 'vitest';
import type { TwoFactor } from '../../src/entities/admin.ts';
import type { AdminRepository } from '../../src/interfaces/admin-repository.ts';
import type { EmailCodeRepository } from '../../src/interfaces/email-code-repository.ts';
import type { TransactionRunner } from '../../src/interfaces/transaction-runner.ts';

const NOW = new Date('2026-12-27T02:00:00.000Z');
const LATER = new Date('2026-12-27T03:00:00.000Z');

type Subject = {
  admins: AdminRepository;
  emailCodes: EmailCodeRepository;
  transactions: TransactionRunner;
};

/** Cần một database chưa có tài khoản. */
export function describeAdmins(subject: () => Subject) {
  const admin = {
    username: 'hieu',
    passwordHash: 'cũ',
    createdAt: NOW,
    updatedAt: NOW,
    twoFactor: null,
  };
  const insert = (username: string) =>
    subject().transactions.run((transaction) =>
      subject().admins.insert({ ...admin, username }, transaction),
    );
  const confirm = (passwordHash: string, twoFactor: TwoFactor | null = null) =>
    subject().transactions.run((transaction) =>
      subject().admins.confirmUnchanged({ passwordHash, twoFactor }, transaction),
    );

  test('chỉ có một tài khoản, đổi mật khẩu thì bản băm cũ không còn được xác nhận', async () => {
    const { admins, transactions } = subject();
    expect(await admins.find()).toBeNull();
    expect(await confirm('cũ')).toBe(false);

    await insert('hieu');
    await expect(insert('nguoi-khac')).rejects.toThrow();
    expect(await admins.find()).toEqual(admin);
    expect(await confirm('cũ')).toBe(true);

    await transactions.run((transaction) => admins.updatePasswordHash('mới', LATER, transaction));
    expect(await confirm('cũ')).toBe(false);
    expect(await confirm('mới')).toBe(true);
    expect(await admins.find()).toEqual({ ...admin, passwordHash: 'mới', updatedAt: LATER });
  });

  test('2 lớp: mỗi bước và mỗi mã dự phòng chỉ dùng được một lần, kể cả khi gửi cùng lúc', async () => {
    const { admins, transactions } = subject();
    const twoFactor = {
      sealedSecret: 'kín',
      recoveryHashes: ['a', 'b'],
      lastStep: 10,
      enabledAt: LATER,
    };
    const set = (value: typeof twoFactor | null) =>
      transactions.run((transaction) => admins.setTwoFactor(value, transaction));
    expect(await admins.useStep(11)).toBe(false);
    expect(await admins.useRecoveryHash('a')).toBe(false);

    await set(twoFactor);
    const { passwordHash } = (await admins.find()) ?? { passwordHash: '' };
    expect(await confirm(passwordHash)).toBe(false);
    // Bật bằng email thì không có khóa của ứng dụng, nên phải nhận ra qua lúc bật.
    expect(await confirm(passwordHash, { ...twoFactor, enabledAt: NOW })).toBe(false);
    expect(await confirm(passwordHash, twoFactor)).toBe(true);
    expect((await admins.find())?.twoFactor).toEqual(twoFactor);
    expect(await admins.useStep(9)).toBe(false);
    expect(await admins.useStep(10)).toBe(false);
    const steps = await Promise.all([admins.useStep(11), admins.useStep(11)]);
    expect(steps.toSorted()).toEqual([false, true]);

    const uses = await Promise.all([admins.useRecoveryHash('a'), admins.useRecoveryHash('a')]);
    expect(uses.toSorted()).toEqual([false, true]);
    expect(await admins.useRecoveryHash('c')).toBe(false);
    expect((await admins.find())?.twoFactor).toEqual({
      ...twoFactor,
      recoveryHashes: ['b'],
      lastStep: 11,
    });

    await transactions.run((transaction) => admins.replaceRecoveryHashes(['d'], transaction));
    expect((await admins.find())?.twoFactor).toMatchObject({ recoveryHashes: ['d'], lastStep: 11 });

    await set(null);
    await transactions.run((transaction) => admins.replaceRecoveryHashes(['e'], transaction));
    expect((await admins.find())?.twoFactor).toBeNull();
    expect(await admins.useStep(99)).toBe(false);
  });

  test('mã qua email: dùng một lần, có hạn, mã mới thay mã cũ, hai phần không đụng nhau', async () => {
    const { emailCodes } = subject();
    const save = (hash: string) => emailCodes.save('known', { hash, expiresAt: LATER });
    await save('cũ');
    await save('mới');
    expect(await emailCodes.use('known', 'cũ', NOW)).toBe(false);
    expect(await emailCodes.use('known', 'mới', LATER)).toBe(false);
    const uses = await Promise.all([
      emailCodes.use('known', 'mới', NOW),
      emailCodes.use('known', 'mới', NOW),
    ]);
    expect(uses.toSorted()).toEqual([false, true]);
    expect(await emailCodes.use('known', 'mới', NOW)).toBe(false);

    await save('của mình');
    await emailCodes.save('strangers', { hash: 'của lạ', expiresAt: LATER });
    expect(await emailCodes.use('strangers', 'của mình', NOW)).toBe(false);
    expect(await emailCodes.use('known', 'của lạ', NOW)).toBe(false);
    expect(await emailCodes.use('known', 'của mình', NOW)).toBe(true);
    expect(await emailCodes.use('strangers', 'của lạ', NOW)).toBe(true);
  });
}
