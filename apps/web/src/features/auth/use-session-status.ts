import { useSyncExternalStore } from 'react';
import { session } from '../../services/session.ts';

const useSession = () =>
  useSyncExternalStore(session.state.subscribe, session.state.get, session.state.get);

export const useSessionStatus = () => useSession().status;
export const useUsername = () => useSession().username;
