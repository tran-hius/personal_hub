import type {
  ChangePasswordInput,
  ConfirmOwnerInput,
  EnableTwoFactorInput,
  RecoveryCodes,
  TwoFactorSetup,
  TwoFactorStatus,
} from '@personal-hub/shared';
import { adminData, adminRequest } from './admin-request.ts';

export const accountApi = {
  twoFactor: () => adminData<TwoFactorStatus>('GET', '/account/two-factor'),
  beginTwoFactor: () => adminData<TwoFactorSetup>('POST', '/account/two-factor/setup'),
  enableTwoFactor: (input: EnableTwoFactorInput) =>
    adminData<RecoveryCodes>('POST', '/account/two-factor/enable', input),
  renewRecoveryCodes: (input: ConfirmOwnerInput) =>
    adminData<RecoveryCodes>('POST', '/account/two-factor/recovery-codes', input),
  disableTwoFactor: (input: ConfirmOwnerInput) =>
    adminRequest<undefined>('POST', '/account/two-factor/disable', input),
  changePassword: (input: ChangePasswordInput) =>
    adminRequest<undefined>('POST', '/account/password', input),
};
