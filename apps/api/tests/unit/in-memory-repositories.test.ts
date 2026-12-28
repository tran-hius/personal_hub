import { beforeEach, describe } from 'vitest';
import { describeAdmins } from '../contracts/admins.contract.ts';
import { describeAuthAttempts } from '../contracts/auth-attempts.contract.ts';
import { describeKnownDevices } from '../contracts/known-devices.contract.ts';
import { describeSecurity } from '../contracts/security.contract.ts';
import { describeRefreshTokens } from '../contracts/refresh-tokens.contract.ts';
import { createInMemoryRepositories } from '../support/in-memory-repositories.ts';

const repositories = createInMemoryRepositories();

describe('số lần sai mật khẩu', () => {
  describeAuthAttempts(() => repositories.authAttempts);
});
describe('thiết bị quen', () => {
  describeKnownDevices(() => repositories);
});
describe('refresh token', () => {
  describeRefreshTokens(() => repositories);
});
describe('thông báo bảo mật', () => {
  let fresh = createInMemoryRepositories();
  beforeEach(() => {
    fresh = createInMemoryRepositories();
  });
  describeSecurity(() => fresh);
});
describe('tài khoản', () => {
  describeAdmins(() => repositories);
});
