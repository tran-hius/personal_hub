import type {
  ChangePasswordInput,
  ConfirmOwnerInput,
  EnableEmailInput,
  EnableTwoFactorInput,
} from '@personal-hub/shared';
import type { Response } from 'express';
import type { OwnerChangeService } from '../services/owner-change.service.ts';
import type { PasswordChangeService } from '../services/password-change.service.ts';
import type { TwoFactorSettingsService } from '../services/two-factor-settings.service.ts';

type SessionId = string | null;
type Services = {
  twoFactorSettings: TwoFactorSettingsService;
  passwordChange: PasswordChangeService;
  ownerChange: OwnerChangeService;
};

export class AccountController {
  readonly #services: Services;

  constructor(services: Services) {
    this.#services = services;
  }

  async sendCode(sessionId: SessionId, res: Response): Promise<void> {
    await this.#services.ownerChange.sendCode(sessionId);
    res.status(204).end();
  }

  async showTwoFactor(res: Response): Promise<void> {
    res.json({ data: await this.#services.twoFactorSettings.status() });
  }

  async beginTwoFactor(sessionId: SessionId, res: Response): Promise<void> {
    res.json({ data: await this.#services.twoFactorSettings.begin(sessionId) });
  }

  async enableTwoFactor(
    sessionId: SessionId,
    input: EnableTwoFactorInput,
    res: Response,
  ): Promise<void> {
    res.json({
      data: { recoveryCodes: await this.#services.twoFactorSettings.enable(sessionId, input) },
    });
  }

  async enableByEmail(sessionId: SessionId, input: EnableEmailInput, res: Response): Promise<void> {
    const recoveryCodes = await this.#services.twoFactorSettings.enableByEmail(sessionId, input);
    res.json({ data: { recoveryCodes } });
  }

  async renewRecoveryCodes(
    sessionId: SessionId,
    input: ConfirmOwnerInput,
    res: Response,
  ): Promise<void> {
    res.json({
      data: { recoveryCodes: await this.#services.twoFactorSettings.renewCodes(sessionId, input) },
    });
  }

  async disableTwoFactor(
    sessionId: SessionId,
    input: ConfirmOwnerInput,
    res: Response,
  ): Promise<void> {
    await this.#services.twoFactorSettings.disable(sessionId, input);
    res.status(204).end();
  }

  async changePassword(
    sessionId: SessionId,
    input: ChangePasswordInput,
    res: Response,
  ): Promise<void> {
    await this.#services.passwordChange.change(sessionId, input);
    res.status(204).end();
  }
}
