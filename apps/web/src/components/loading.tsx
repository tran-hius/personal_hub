import type { ReactNode } from 'react';
import { Skeleton } from './ui/skeleton.tsx';

/** Khung chờ trong lúc tải, có vệt sáng chạy qua. Tải nhanh thì không kịp hiện, để khung không nháy. */
export const LoadingBlock = () => (
  <div role="status" className="loading-block grid gap-3 py-1">
    <span className="sr-only">Loading</span>
    <Skeleton className="shimmer h-4 w-2/3" />
    <Skeleton className="shimmer h-4 w-full" />
    <Skeleton className="shimmer h-4 w-5/6" />
  </div>
);

/** Màn hình chờ cả trang: một hành tinh nhỏ bay quanh quỹ đạo. */
export const LoadingScreen = ({ children }: { children: ReactNode }) => (
  <div role="status" className="grid min-h-[60dvh] content-center justify-items-center gap-5 p-6">
    <span aria-hidden="true" className="orbit" />
    <p className="text-muted-foreground">{children}</p>
  </div>
);
