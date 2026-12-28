import type {
  ChangePasswordInput,
  ConfirmOwnerInput,
  EnableTwoFactorInput,
} from '@personal-hub/shared';
import type { Response } from 'express';
import type { AccountSecurityService } from '../services/account-security.service.ts';

type SessionId = string | null;

export class AccountController {
  readonly #account: AccountSecurityService;

  constructor(account: AccountSecurityService) {
    this.#account = account;
  }

  async showTwoFactor(res: Response): Promise<void> {
    res.json({ data: await this.#account.status() });
  }

  async beginTwoFactor(sessionId: SessionId, res: Response): Promise<void> {
    res.json({ data: await this.#account.begin(sessionId) });
  }

  async enableTwoFactor(
    sessionId: SessionId,
    input: EnableTwoFactorInput,
    res: Response,
  ): Promise<void> {
    res.json({ data: { recoveryCodes: await this.#account.enable(sessionId, input) } });
  }

  async renewRecoveryCodes(
    sessionId: SessionId,
    input: ConfirmOwnerInput,
    res: Response,
  ): Promise<void> {
    res.json({ data: { recoveryCodes: await this.#account.renewCodes(sessionId, input) } });
  }

  async disableTwoFactor(
    sessionId: SessionId,
    input: ConfirmOwnerInput,
    res: Response,
  ): Promise<void> {
    await this.#account.disable(sessionId, input);
    res.status(204).end();
  }

  async changePassword(
    sessionId: SessionId,
    input: ChangePasswordInput,
    res: Response,
  ): Promise<void> {
    await this.#account.changePassword(sessionId, input);
    res.status(204).end();
  }
}
