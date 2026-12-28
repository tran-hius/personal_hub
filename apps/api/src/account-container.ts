import type { Repositories } from './interfaces/repositories.ts';
import { AccessTokenService } from './services/access-token.service.ts';
import { AccountService } from './services/account.service.ts';
import { AuditService } from './services/audit.service.ts';
import { AuthService } from './services/auth.service.ts';
import { DeviceSessionService } from './services/device-session.service.ts';
import { KnownDeviceService } from './services/known-device.service.ts';
import { PasswordCheckService } from './services/password-check.service.ts';
import { PasswordGuard } from './services/password-guard.service.ts';
import { SessionService } from './services/session.service.ts';
import type { Clock } from './types/clock.ts';

export type AccountOptions = {
  repositories: Repositories;
  clock: Clock;
  accessTokenSecret: string;
};

/** Phần tài khoản và đăng nhập. Test với MongoDB thật chỉ cần dựng riêng phần này. */
export function createAccountServices({ repositories, clock, accessTokenSecret }: AccountOptions) {
  const { admins, auditLogs, authAttempts, knownDevices, refreshTokens, transactions } =
    repositories;
  const audit = new AuditService(auditLogs, clock);
  const accessTokens = new AccessTokenService(accessTokenSecret, clock);
  const passwordCheck = new PasswordCheckService(admins);
  const passwordGuard = new PasswordGuard(authAttempts, clock);
  const devices = new KnownDeviceService(knownDevices, clock, accessTokenSecret);
  const sessions = new SessionService({ admins, refreshTokens, transactions, clock });
  return {
    audit,
    accessTokens,
    passwordCheck,
    passwordGuard,
    devices,
    accounts: new AccountService({ ...repositories, audit, clock }),
    auth: new AuthService({
      admins,
      devices,
      passwordCheck,
      passwordGuard,
      sessions,
      accessTokens,
      audit,
    }),
    deviceSessions: new DeviceSessionService({
      refreshTokens,
      knownDevices,
      transactions,
      audit,
      clock,
    }),
  };
}
