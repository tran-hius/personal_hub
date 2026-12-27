import { useEffect, type ReactNode } from 'react';
import { LoadingScreen } from '../../components/loading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Modal } from '../../components/modal.tsx';
import { session } from '../../services/session.ts';
import { LoginForm } from './login-form.tsx';
import { LoginPage } from './login-page.tsx';
import { useSessionStatus } from './use-session-status.ts';

const CenteredPage = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto grid min-h-dvh w-full max-w-sm content-center gap-6 p-6">
    {children}
  </main>
);

/** Chỉ hiện nội dung khi đã đăng nhập. Phiên hết hạn giữa chừng thì hỏi lại ngay trên trang đang mở. */
export function SessionGate({ children }: { children: ReactNode }) {
  const status = useSessionStatus();
  useEffect(() => {
    void session.restore();
  }, []);

  if (status === 'checking')
    return (
      <main>
        <LoadingScreen>Connecting to the server</LoadingScreen>
      </main>
    );
  if (status === 'unreachable')
    return (
      <CenteredPage>
        <h1 className="text-2xl">Can't reach the server</h1>
        <p>The server may be waking up. This takes about a minute.</p>
        <Button onClick={() => void session.restore()}>Try again</Button>
      </CenteredPage>
    );
  if (status === 'signed-out') return <LoginPage />;
  return (
    <>
      {children}
      <Modal
        open={status === 'expired'}
        title="Your session has expired"
        description="Sign in again to continue. Your writing is still here."
      >
        <LoginForm />
      </Modal>
    </>
  );
}
