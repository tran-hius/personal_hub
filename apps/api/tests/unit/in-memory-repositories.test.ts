import { describe } from 'vitest';
import { describeAdmins } from '../contracts/admins.contract.ts';
import { describeAuthAttempts } from '../contracts/auth-attempts.contract.ts';
import { describeRefreshTokens } from '../contracts/refresh-tokens.contract.ts';
import { createInMemoryRepositories } from '../support/in-memory-repositories.ts';

const repositories = createInMemoryRepositories();

describe('số lần sai mật khẩu', () => {
  describeAuthAttempts(() => repositories.authAttempts);
});
describe('refresh token', () => {
  describeRefreshTokens(() => repositories);
});
describe('tài khoản', () => {
  describeAdmins(() => repositories);
});
