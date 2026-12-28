import { useQuery, useQueryClient } from '@tanstack/react-query';
import { accountApi } from '../../services/account-api.ts';

const twoFactorKey = ['account', 'two-factor'];

export const useTwoFactor = () =>
  useQuery({ queryKey: twoFactorKey, queryFn: accountApi.twoFactor });

export function useRefreshTwoFactor() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: twoFactorKey });
}
