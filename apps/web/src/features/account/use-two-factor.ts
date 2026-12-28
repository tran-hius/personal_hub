import { useQuery, useQueryClient } from '@tanstack/react-query';
import { accountApi } from '../../services/account-api.ts';
import type { CodeSources } from '../auth/code-field.tsx';

const twoFactorKey = ['account', 'two-factor'];

export const useTwoFactor = () =>
  useQuery({ queryKey: twoFactorKey, queryFn: accountApi.twoFactor });

/** Những loại mã dùng được để xác nhận. `null` là 2 lớp đang tắt. */
export function useCodeSources(): CodeSources | null {
  const { data } = useTwoFactor();
  if (!data || data.enabledAt === null) return null;
  return { hasApp: data.hasApp, hasEmail: data.canEmail, hasRecovery: true };
}

export function useRefreshTwoFactor() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: twoFactorKey });
}
