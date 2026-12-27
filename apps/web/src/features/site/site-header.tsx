import { SITE_NAME } from '@personal-hub/shared';
import { Link, NavLink } from 'react-router';
import logoMark from '../../brand/logo-mark.svg';
import { useCurrentInView } from '../../components/use-current-in-view.ts';
import { sitePaths } from './site-paths.ts';

const NAV = [
  { to: sitePaths.posts, label: 'Posts' },
  { to: sitePaths.projects, label: 'Projects' },
  { to: sitePaths.topics, label: 'Topics' },
  { to: sitePaths.series, label: 'Series' },
  { to: sitePaths.about, label: 'About' },
];

/** Menu luôn đủ mục, mục chưa có bài thì trang của nó nói rõ. Màn hình rộng thì menu nằm bên phải, điện thoại thì xuống dòng riêng và cuộn ngang được. */
export function SiteHeader() {
  const menuRef = useCurrentInView();
  return (
    <header className="site-chrome border-b">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-1 px-4 py-3 sm:px-6">
        <Link
          to={sitePaths.home}
          prefetch="intent"
          className="flex items-center gap-2.5 py-1.5 font-serif text-2xl font-semibold"
        >
          <img src={logoMark} alt="" width={32} height={32} />
          {SITE_NAME}
        </Link>
        <nav
          ref={menuRef}
          aria-label="Main"
          className="-mx-2 flex w-full overflow-x-auto md:-mr-3 md:ml-auto md:w-auto"
        >
          {NAV.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              prefetch="intent"
              className="flex min-h-11 items-center px-2 text-sm sm:px-3 whitespace-nowrap text-muted-foreground -outline-offset-2 hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
