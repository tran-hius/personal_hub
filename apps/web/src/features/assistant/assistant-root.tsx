import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router';
import { ownerDevice } from '../../services/owner-device.ts';
import { session } from '../../services/session.ts';
import { conversationStorage } from './conversation-storage.ts';

const AssistantWidget = lazy(() => import('./assistant-widget.tsx'));

/** Trợ lý hỏng thì chỉ mất trợ lý, trang đang đọc hay đang viết vẫn chạy. */
class AssistantBoundary extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  override state = { hasFailed: false };
  static getDerivedStateFromError = () => ({ hasFailed: true });
  override render = () => (this.state.hasFailed ? null : this.props.children);
}

/** Đăng nhập hay đăng xuất có thể xảy ra ở đây hoặc ở một cửa sổ khác. */
function subscribeToOwner(listener: () => void) {
  const stops = [session.state.subscribe(listener), ownerDevice.subscribe(listener)];
  return () => {
    for (const stop of stops) stop();
  };
}

/** Lúc tạo sẵn HTML thì chưa biết ai đang xem, nên luôn là không. */
const useIsOwner = () => useSyncExternalStore(subscribeToOwner, ownerDevice.isOwner, () => false);

/**
 * Đăng xuất thì xóa mọi cuộc trò chuyện. Hết phiên thì giữ, vì vẫn là máy của chủ trang.
 * Nằm ở đây chứ không ở khung chat, để vẫn chạy khi khung chưa tải hoặc bị hỏng.
 */
function useForgetOnSignOut(isOwner: boolean) {
  const wasOwner = useRef(isOwner);
  useEffect(() => {
    if (wasOwner.current && !isOwner) {
      conversationStorage.clear();
      void import('./assistant-store.ts').then(({ assistant }) => {
        assistant.forget();
      });
    }
    wasOwner.current = isOwner;
  }, [isOwner]);
}
const useStatus = () =>
  useSyncExternalStore(
    session.state.subscribe,
    () => session.state.get().status,
    () => 'checking' as const,
  );

/**
 * Nơi duy nhất gắn trợ lý vào ứng dụng. Chỉ hiện trong trang quản trị, và trang công khai không tải phần code này.
 * Vẫn nằm ở gốc, để đăng xuất ở cửa sổ khác thì cuộc trò chuyện bị xóa dù đang mở trang nào.
 */
export function AssistantRoot() {
  const isOwner = useIsOwner();
  useForgetOnSignOut(isOwner);
  const status = useStatus();
  const { pathname } = useLocation();
  const isAdmin = /^\/admin(?:\/|$)/.test(pathname);
  // Ở trang đăng nhập thì chưa có gì để trợ lý làm.
  if (!isOwner || !isAdmin || status !== 'signed-in') return null;
  return (
    <AssistantBoundary>
      <Suspense>
        <AssistantWidget />
      </Suspense>
    </AssistantBoundary>
  );
}
