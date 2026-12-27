import { expect, test } from 'vitest';
import type { AdminRepository } from '../../src/interfaces/admin-repository.ts';
import type { TransactionRunner } from '../../src/interfaces/transaction-runner.ts';

const NOW = new Date('2026-12-27T02:00:00.000Z');
const LATER = new Date('2026-12-27T03:00:00.000Z');

type Subject = { admins: AdminRepository; transactions: TransactionRunner };

/** Cần một database chưa có tài khoản. */
export function describeAdmins(subject: () => Subject) {
  const admin = { username: 'hieu', passwordHash: 'cũ', createdAt: NOW, updatedAt: NOW };
  const insert = (username: string) =>
    subject().transactions.run((transaction) =>
      subject().admins.insert({ ...admin, username }, transaction),
    );
  const confirm = (passwordHash: string) =>
    subject().transactions.run((transaction) =>
      subject().admins.confirmPasswordHash(passwordHash, transaction),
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
}
