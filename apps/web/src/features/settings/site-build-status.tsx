import type { SiteBuild } from '@personal-hub/shared';
import { Link } from 'react-router';
import { Dot } from '../../components/dot.tsx';
import { useSiteBuild } from './use-site-build.ts';

type Look = { text: string; color: string };
const LOOKS: Record<SiteBuild['state'], Look> = {
  up_to_date: { text: 'Site is up to date', color: 'var(--primary)' },
  updating: { text: 'Site is updating', color: 'var(--warning)' },
  failed: { text: 'Site update failed', color: 'var(--destructive)' },
};
const UNKNOWN: Look = { text: "Couldn't check the site", color: 'var(--warning)' };

/** Hiện ở mọi trang quản trị, vì bài vừa gỡ có thể vẫn còn trên trang công khai (FR-42). */
export function SiteBuildStatus() {
  const { data, isError } = useSiteBuild();
  if (!data && !isError) return null;
  const { text, color } = isError || !data ? UNKNOWN : LOOKS[data.state];
  return (
    <div role="status">
      <Link
        to="/admin/settings"
        className="flex min-h-9 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground"
      >
        <Dot color={color} /> {text}
      </Link>
    </div>
  );
}
