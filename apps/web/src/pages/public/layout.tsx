import { SITE_NAME } from '@personal-hub/shared';
import { useEffect, useRef, type CSSProperties } from 'react';
import { Link, Outlet, useLocation, useMatches } from 'react-router';
import { focusHeading } from '../../components/focus.ts';
import { SkipLink } from '../../components/skip-link.tsx';
import { cn } from '../../components/ui/cn.ts';
import { FireflyLight } from '../../features/firefly-light/firefly-light.tsx';
import { ForestEnvironment } from '../../features/forest/forest-environment.tsx';
import { sceneOf } from '../../features/forest/scene-of.ts';
import { PageTransition } from '../../features/site/page-transition.tsx';
import { EXIT_MS, turnPage, useLeaving } from '../../features/site/page-turn.ts';
import { SiteHeader } from '../../features/site/site-header.tsx';
import { sitePaths } from '../../features/site/site-paths.ts';
import { useSkyMotion } from '../../features/starfield/sky-motion.ts';
import { Starfield } from '../../features/starfield/starfield.tsx';
import '../../styles/page-transition.css';

export { SiteError as ErrorBoundary } from '../../features/site/site-error.tsx';

export const clientMiddleware = [turnPage];

const TURN_TIMING = { '--turn-exit': `${EXIT_MS}ms` } as CSSProperties;

type ArticleData = { article?: { type: string } } | null | undefined;

/** Loại của bài đang mở, `null` nếu trang này không phải một bài. */
const useArticleType = () =>
  (useMatches().at(-1)?.loaderData as ArticleData)?.article?.type ?? null;

/** Bấm link thì chuyển trang mà không tải lại, nên phải tự đưa bàn phím tới trang mới. */
function useFocusOnNavigate() {
  const { pathname } = useLocation();
  const shown = useRef(pathname);
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    // Trang tìm kiếm tự đặt con trỏ vào ô nhập.
    if (pathname !== sitePaths.search) focusHeading();
  }, [pathname]);
}

export default function PublicLayout() {
  useFocusOnNavigate();
  const { pathname } = useLocation();
  const isHome = pathname === sitePaths.home;
  const isMoving = useSkyMotion();
  const leaving = useLeaving(pathname);
  const articleType = useArticleType();
  return (
    <div
      className="flex min-h-dvh flex-col overflow-x-clip"
      style={TURN_TIMING}
      data-leaving={leaving ? (leaving.isHeaderOffScreen ? 'scrolled' : 'top') : undefined}
    >
      <Starfield isMoving={isMoving} isImmersive={isHome} isTurning={leaving !== null} />
      <ForestEnvironment
        current={sceneOf(pathname, articleType === 'project')}
        isQuiet={articleType !== null}
        isMoving={isMoving}
      />
      <FireflyLight isMoving={isMoving} isQuiet={articleType !== null} />
      <SkipLink />
      <SiteHeader />
      <main
        id="content"
        tabIndex={-1}
        className={cn(
          'w-full flex-1 outline-none',
          // Trang chủ có cảnh trải hết chiều ngang nên tự lo lề của nó.
          !isHome && 'mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6 sm:pt-12',
        )}
      >
        <PageTransition path={pathname}>
          <Outlet />
        </PageTransition>
      </main>
      <footer className="site-chrome border-t">
        <div className="mx-auto flex max-w-6xl justify-between gap-6 px-4 py-4 text-sm text-muted-foreground sm:px-6">
          <Link to={sitePaths.home} className="hover:underline">
            {SITE_NAME}
          </Link>
          {/* File này không phải một trang, nên phải mở bằng link thường. */}
          <a href={sitePaths.feed} className="hover:underline">
            RSS
          </a>
        </div>
      </footer>
    </div>
  );
}
