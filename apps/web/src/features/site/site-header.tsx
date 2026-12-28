import { SITE_NAME } from '@personal-hub/shared';
import { Link, NavLink } from 'react-router';
import logoMark from '../../brand/logo-mark.svg';
import { StaggeredMenu } from '../../components/react-bits/staggered-menu.tsx';
import { sitePaths } from './site-paths.ts';

const NAV = [
  { to: sitePaths.posts, label: 'Posts' },
  { to: sitePaths.notes, label: 'Notes' },
  { to: sitePaths.projects, label: 'Projects' },
  { to: sitePaths.topics, label: 'Topics' },
  { to: sitePaths.series, label: 'Series' },
  { to: sitePaths.about, label: 'About' },
];

const BAR = 'mx-auto flex max-w-6xl items-center justify-between gap-x-8 px-4 py-3 sm:px-6';
const MENU_LAYERS = ['var(--accent)', 'var(--primary)'];

const Brand = () => (
  <span className="flex items-center gap-2.5 py-1.5 font-serif text-2xl font-semibold">
    <img src={logoMark} alt="" width={32} height={32} />
    {SITE_NAME}
  </span>
);

/** Menu luôn đủ mục, mục chưa có bài thì trang của nó nói rõ. Màn hình hẹp thì các mục nằm sau nút Menu. */
export function SiteHeader() {
  return (
    <header className="site-chrome border-b">
      <div className={BAR}>
        <Link to={sitePaths.home} prefetch="intent">
          <Brand />
        </Link>
        <nav aria-label="Main" className="-mr-3 hidden md:flex">
          {NAV.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              prefetch="intent"
              className="flex min-h-11 items-center px-3 text-sm whitespace-nowrap text-muted-foreground -outline-offset-2 hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="md:hidden">
          <StaggeredMenu
            id="site-menu"
            items={NAV}
            layers={MENU_LAYERS}
            logo={<Brand />}
            barClassName={BAR}
          />
        </div>
      </div>
    </header>
  );
}
