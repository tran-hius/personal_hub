import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/400-italic.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource-variable/source-serif-4/wght.css';
import '@fontsource-variable/source-serif-4/wght-italic.css';
import './styles/app.css';
import { SITE_NAME } from '@personal-hub/shared';
import type { ReactNode } from 'react';
import touchIcon from './brand/icon-180.png';
import icon from './brand/icon.svg';
import { LoadingScreen } from './components/loading.tsx';
import { AssistantRoot } from './features/assistant/assistant-root.tsx';
import { NavigationProgress } from './components/navigation-progress.tsx';
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" type="image/svg+xml" href={icon} />
        <link rel="apple-touch-icon" href={touchIcon} />
        <link rel="alternate" type="application/rss+xml" title={SITE_NAME} href="/rss.xml" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/** Gặp ở đường dẫn không có trang nào. Trên mạng thì nơi đăng web trả trang 404 trước khi tới đây. */
export { SiteError as ErrorBoundary } from './features/site/site-error.tsx';

export function HydrateFallback() {
  return <LoadingScreen>Loading</LoadingScreen>;
}

export default function Root() {
  return (
    <>
      <NavigationProgress />
      <Outlet />
      <AssistantRoot />
    </>
  );
}
