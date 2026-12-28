import type { Repositories } from './interfaces/repositories.ts';
import type { MailSender } from './interfaces/mail-sender.ts';
import type { SecurityEvents } from './interfaces/security-events.ts';
import { AccessTokenService } from './services/access-token.service.ts';
import { AccountService } from './services/account.service.ts';
import { AuditService } from './services/audit.service.ts';
import { AuthService } from './services/auth.service.ts';
import { DeviceSessionService } from './services/device-session.service.ts';
import { EmailCodeService } from './services/email-code.service.ts';
import { KnownDeviceService } from './services/known-device.service.ts';
import { OwnerChangeService } from './services/owner-change.service.ts';
import { PasswordChangeService } from './services/password-change.service.ts';
import { PasswordCheckService } from './services/password-check.service.ts';
import { PasswordGuard } from './services/password-guard.service.ts';
import { TwoFactorSettingsService } from './services/two-factor-settings.service.ts';
import { TwoFactorService } from './services/two-factor.service.ts';
import { SessionService } from './services/session.service.ts';
import type { Clock } from './types/clock.ts';

export type AccountOptions = {
  repositories: Repositories;
  clock: Clock;
  accessTokenSecret: string;
};
type AccountContext = AccountOptions & {
  events: SecurityEvents;
  /** Gửi mã đăng nhập qua email. `null` là chưa cài. */
  mailer: MailSender | null;
};

type Signing = Pick<AccountContext, 'repositories' | 'clock' | 'events'> & {
  ownerChange: OwnerChangeService;
  twoFactor: TwoFactorService;
  emailCodes: EmailCodeService;
  deviceSessions: DeviceSessionService;
};

/** Các việc làm thay đổi cách đăng nhập. */
const createSettings = ({ repositories: { admins, authAttempts }, clock, ...rest }: Signing) => ({
  ownerChange: rest.ownerChange,
  twoFactorSettings: new TwoFactorSettingsService({ admins, ...rest }),
  passwordChange: new PasswordChangeService({ admins, authAttempts, clock, ...rest }),
});

/** Lớp mật khẩu và lớp mã, dùng chung cho đăng nhập và cho các việc phải xác nhận lại. */
function createChecks({
  repositories: { admins, authAttempts, emailCodes: codes },
  clock,
  accessTokenSecret: secret,
  events,
  mailer,
}: AccountContext) {
  const emailCodes = new EmailCodeService({
    emailCodes: codes,
    authAttempts,
    mailer,
    clock,
    secret,
  });
  return {
    emailCodes,
    twoFactor: new TwoFactorService({ admins, emailCodes, events, clock, secret }),
    passwordCheck: new PasswordCheckService(admins),
    passwordGuard: new PasswordGuard(authAttempts, clock, events),
  };
}

/** Phần tài khoản và đăng nhập. Test với MongoDB thật chỉ cần dựng riêng phần này. */
export function createAccountServices(context: AccountContext) {
  const { repositories, clock, accessTokenSecret, events } = context;
  const { admins, auditLogs, knownDevices, refreshTokens, transactions } = repositories;
  const audit = new AuditService(auditLogs, clock);
  const accessTokens = new AccessTokenService(accessTokenSecret, clock);
  const checks = { ...createChecks(context), admins, audit };
  const devices = new KnownDeviceService(knownDevices, clock, accessTokenSecret);
  const sessions = new SessionService({ admins, refreshTokens, transactions, clock });
  const tokens = { refreshTokens, knownDevices, transactions };
  const deviceSessions = new DeviceSessionService({ ...tokens, audit, clock });
  const ownerChange = new OwnerChangeService({ ...checks, deviceSessions, transactions });
  return {
    audit,
    accessTokens,
    passwordCheck: checks.passwordCheck,
    passwordGuard: checks.passwordGuard,
    devices,
    deviceSessions,
    accounts: new AccountService({ ...repositories, audit, clock }),
    ...createSettings({ ...checks, ...context, ownerChange, deviceSessions }),
    auth: new AuthService({ ...checks, events, devices, sessions, accessTokens }),
  };
}
