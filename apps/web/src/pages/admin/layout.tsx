import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { focusMain, isFocusLost } from '../../components/focus.ts';
import { SkipLink } from '../../components/skip-link.tsx';
import { useFocusRescue } from '../../components/use-focus-rescue.ts';
import { SessionGate } from '../../features/auth/session-gate.tsx';
import { AdminSidebar } from '../../features/dashboard/admin-sidebar.tsx';
import { CriticalBanner } from '../../features/security/critical-banner.tsx';
import { createQueryClient } from '../../services/query-client.ts';

/** Chuyển trang làm mất nút vừa bấm thì bàn phím bắt đầu lại từ nội dung của trang mới. */
function useFocusOnNavigate() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (isFocusLost()) focusMain();
  }, [pathname]);
}

/** Lỗi ngoài dự tính. Phần viết dở đã nằm trong bản lưu tạm, nên tải lại trang là cách an toàn. */
export function ErrorBoundary() {
  return (
    <main className="mx-auto grid max-w-lg gap-4 p-6">
      <h1 className="text-2xl">Something went wrong</h1>
      <p>
        Reload the page. Your unsaved work is kept in this browser, and you'll be asked to restore
        it when you reopen the post.
      </p>
      <p>
        <a href="/admin" className="text-link underline">
          Back to admin
        </a>
      </p>
    </main>
  );
}

export default function AdminLayout() {
  const [queryClient] = useState(createQueryClient);
  useFocusOnNavigate();
  useFocusRescue();
  return (
    <QueryClientProvider client={queryClient}>
      <SessionGate>
        <SkipLink />
        <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
          <AdminSidebar />
          <main
            id="content"
            tabIndex={-1}
            className="mx-auto w-full max-w-[90rem] px-4 pt-6 pb-20 outline-none sm:px-8 lg:pt-8"
          >
            <CriticalBanner />
            <Outlet />
          </main>
        </div>
      </SessionGate>
    </QueryClientProvider>
  );
}

/** Trang quản trị chỉ chạy trong trình duyệt, kể cả lúc phát triển, để hai môi trường giống nhau. */
export const clientLoader = () => null;
clientLoader.hydrate = true as const;
