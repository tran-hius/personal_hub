import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Link "Xem tất cả" ở góc một khung. */
export const SectionLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="text-sm text-link hover:underline">
    {children}
  </Link>
);
