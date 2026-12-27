import { useQuery } from '@tanstack/react-query';
import { adminMeta } from '../../components/admin-meta.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { settingsKey } from '../../features/articles/article-keys.ts';
import { SettingsForm } from '../../features/settings/settings-form.tsx';
import { SiteBuildPanel } from '../../features/settings/site-build-panel.tsx';
import { settingsApi } from '../../services/site-api.ts';

export const meta = adminMeta('Settings');

export default function SettingsPage() {
  const query = useQuery({
    queryKey: settingsKey,
    queryFn: settingsApi.get,
    gcTime: 0,
    staleTime: Infinity,
  });
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid gap-6">
        <SiteBuildPanel />
        <QueryState query={query}>{(settings) => <SettingsForm initial={settings} />}</QueryState>
      </div>
    </>
  );
}
