import { useLayoutEffect, useState, type ReactNode } from 'react';
import { hasTurnedPage, showPage } from './page-turn.ts';

type PageTransitionProps = { path: string; children: ReactNode };

function TurnedPage({ path, children }: PageTransitionProps) {
  const [isArriving] = useState(hasTurnedPage);
  useLayoutEffect(() => showPage(path), [path]);
  return (
    <div className="page" data-arriving={isArriving || undefined}>
      {children}
    </div>
  );
}

/** Nội dung của trang đang mở. Đổi đường dẫn thì dựng lại từ đầu, nên hiệu ứng hiện ra luôn chạy đúng một lần. */
export const PageTransition = ({ path, children }: PageTransitionProps) => (
  <TurnedPage key={path} path={path}>
    {children}
  </TurnedPage>
);
