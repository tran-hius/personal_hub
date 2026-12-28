import type { ChangePasswordInput } from '@personal-hub/shared';
import type { AdminRepository } from '../interfaces/admin-repository.ts';
import type { AuthAttemptRepository } from '../interfaces/auth-attempt-repository.ts';
import type { SecurityEvents } from '../interfaces/security-events.ts';
import type { Clock } from '../types/clock.ts';
import { hashPassword } from '../utils/password-hash.ts';
import type { DeviceSessionService } from './device-session.service.ts';
import type { OwnerChangeService } from './owner-change.service.ts';

type Dependencies = {
  admins: AdminRepository;
  authAttempts: AuthAttemptRepository;
  ownerChange: OwnerChangeService;
  deviceSessions: DeviceSessionService;
  events: SecurityEvents;
  clock: Clock;
};

/** Đổi mật khẩu trên web. */
export class PasswordChangeService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  /** Mọi thiết bị khác phải đăng nhập lại bằng mật khẩu mới. */
  async change(
    sessionId: string | null,
    { currentPassword, newPassword, code }: ChangePasswordInput,
  ): Promise<void> {
    const { admins, authAttempts, ownerChange, deviceSessions, events, clock } = this.#dependencies;
    await ownerChange.assertSignedIn(sessionId);
    const admin = await ownerChange.confirm({ password: currentPassword, code });
    const passwordHash = await hashPassword(newPassword);
    await ownerChange.apply({
      admin,
      action: 'password_change',
      write: async (transaction) => {
        await admins.updatePasswordHash(passwordHash, clock(), transaction);
        await deviceSessions.endOthers(sessionId, transaction);
        // Kẻ biết mật khẩu cũ có thể đã cố tình làm khóa phần đăng nhập của các máy lạ.
        await authAttempts.clearAll(transaction);
      },
    });
    events.note('password_changed');
  }
}
