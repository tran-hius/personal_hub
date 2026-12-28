import type { Repositories } from './interfaces/repositories.ts';
import type { SecurityEvents } from './interfaces/security-events.ts';
import { AccessTokenService } from './services/access-token.service.ts';
import { AccountSecurityService } from './services/account-security.service.ts';
import { AccountService } from './services/account.service.ts';
import { AuditService } from './services/audit.service.ts';
import { AuthService } from './services/auth.service.ts';
import { DeviceSessionService } from './services/device-session.service.ts';
import { KnownDeviceService } from './services/known-device.service.ts';
import { OwnerChangeService } from './services/owner-change.service.ts';
import { PasswordCheckService } from './services/password-check.service.ts';
import { PasswordGuard } from './services/password-guard.service.ts';
import { TwoFactorService } from './services/two-factor.service.ts';
import { SessionService } from './services/session.service.ts';
import type { Clock } from './types/clock.ts';

export type AccountOptions = {
  repositories: Repositories;
  clock: Clock;
  accessTokenSecret: string;
};
type AccountContext = AccountOptions & { events: SecurityEvents };

/** Phần tài khoản và đăng nhập. Test với MongoDB thật chỉ cần dựng riêng phần này. */
export function createAccountServices({
  repositories,
  clock,
  accessTokenSecret,
  events,
}: AccountContext) {
  const { admins, auditLogs, authAttempts, knownDevices, refreshTokens, transactions } =
    repositories;
  const audit = new AuditService(auditLogs, clock);
  const accessTokens = new AccessTokenService(accessTokenSecret, clock);
  const passwordCheck = new PasswordCheckService(admins);
  const passwordGuard = new PasswordGuard(authAttempts, clock, events);
  const devices = new KnownDeviceService(knownDevices, clock, accessTokenSecret);
  const sessions = new SessionService({ admins, refreshTokens, transactions, clock });
  const twoFactor = new TwoFactorService({ admins, events, clock, secret: accessTokenSecret });
  const signingIn = { admins, passwordCheck, passwordGuard, twoFactor, audit, events };
  const tokens = { refreshTokens, knownDevices, transactions };
  const deviceSessions = new DeviceSessionService({ ...tokens, audit, clock });
  return {
    audit,
    accessTokens,
    passwordCheck,
    passwordGuard,
    devices,
    deviceSessions,
    accounts: new AccountService({ ...repositories, audit, clock }),
    accountSecurity: new AccountSecurityService({
      ...signingIn,
      ownerChange: new OwnerChangeService({ ...signingIn, deviceSessions, transactions }),
      authAttempts,
      deviceSessions,
      clock,
    }),
    auth: new AuthService({ ...signingIn, devices, sessions, accessTokens }),
  };
}
