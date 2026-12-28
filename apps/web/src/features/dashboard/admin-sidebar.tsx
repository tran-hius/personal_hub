import { SITE_NAME } from '@personal-hub/shared';
import {
  Activity,
  Bell,
  BookA,
  Columns3,
  Feather,
  FileText,
  Images,
  LayoutDashboard,
  Lightbulb,
  ListOrdered,
  Settings,
  Tags,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { NavLink } from 'react-router';
import { ScrollArea } from '../../components/ui/scroll-area.tsx';
import { useCurrentInView } from '../../components/use-current-in-view.ts';
import { useArticles, useTrash } from '../articles/article-lists.ts';
import { SignOutButton } from '../auth/sign-out-button.tsx';
import { CommandButton } from '../command/command-button.tsx';
import { useSecurityWatch } from '../security/use-security.ts';
import { SiteBuildStatus } from '../settings/site-build-status.tsx';
import { useTopics } from '../topics/use-topics.ts';

type NavItem = {
  to: string;
  label: string;
  Icon: LucideIcon;
  count?: number | undefined;
  /** Số thứ chưa xem, nổi bật hơn `count`. Bằng 0 thì không hiện. */
  unread?: number | undefined;
};

function useNavItems(): NavItem[] {
  const articles = useArticles({ page: 1 });
  const topics = useTopics();
  const trash = useTrash(1);
  const security = useSecurityWatch();
  return [
    { to: '/admin', label: 'Overview', Icon: LayoutDashboard },
    { to: '/admin/articles', label: 'Posts', Icon: FileText, count: articles.data?.meta.total },
    { to: '/admin/board', label: 'Board', Icon: Columns3 },
    { to: '/admin/ideas', label: 'Ideas', Icon: Lightbulb },
    { to: '/admin/topics', label: 'Topics', Icon: Tags, count: topics.data?.length },
    { to: '/admin/series', label: 'Series', Icon: ListOrdered },
    { to: '/admin/glossary', label: 'Glossary', Icon: BookA },
    { to: '/admin/media', label: 'Images', Icon: Images },
    { to: '/admin/activity', label: 'Activity', Icon: Activity },
    { to: '/admin/security', label: 'Security', Icon: Bell, unread: security.data?.unread },
    { to: '/admin/trash', label: 'Trash', Icon: Trash2, count: trash.data?.meta.total },
    { to: '/admin/writer', label: 'AI writer', Icon: Feather },
    { to: '/admin/settings', label: 'Settings', Icon: Settings },
  ];
}

const NavItemLink = ({ to, label, Icon, count, unread = 0 }: NavItem) => (
  <NavLink
    to={to}
    end={to === '/admin'}
    className="flex min-h-11 items-center gap-3 rounded-md border border-transparent px-3 text-sm whitespace-nowrap text-muted-foreground -outline-offset-2 hover:text-foreground aria-[current=page]:border-border aria-[current=page]:bg-card aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
  >
    <Icon className="size-4 shrink-0" />
    {label}
    {count !== undefined && (
      <span className="ml-auto pl-2 font-mono text-xs tabular-nums">{count}</span>
    )}
    {unread > 0 && (
      <span className="relative ml-auto rounded-full bg-destructive px-2 font-mono text-xs leading-5 text-background tabular-nums">
        {unread}
        <span className="sr-only"> unread</span>
      </span>
    )}
  </NavLink>
);

/** Thanh bên trên máy tính, menu cuộn dọc khi màn hình thấp. Trên điện thoại là phần đầu trang, menu cuộn ngang. */
export function AdminSidebar() {
  const items = useNavItems();
  const menuRef = useCurrentInView(items.map(({ count, unread }) => `${count}/${unread}`).join());
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b p-4 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:overflow-y-auto lg:border-r lg:border-b-0">
      <p className="mr-auto px-3 font-serif text-2xl font-semibold lg:mr-0 lg:py-3">{SITE_NAME}</p>
      <CommandButton />
      <ScrollArea
        type="auto"
        viewportRef={menuRef}
        className="order-2 w-full lg:order-none lg:min-h-28 lg:flex-1"
      >
        <nav aria-label="Admin" className="flex gap-1 pb-3 lg:flex-col lg:pr-3 lg:pb-0">
          {items.map((item) => (
            <NavItemLink key={item.to} {...item} />
          ))}
        </nav>
      </ScrollArea>
      <div className="order-3 w-full lg:order-none">
        <SiteBuildStatus />
      </div>
      <SignOutButton />
    </header>
  );
}
