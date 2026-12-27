import type { SiteBuild } from '@personal-hub/shared';
import { formatDateTime } from '../../components/format-date.ts';
import { Notice } from '../../components/notice.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Panel } from '../../components/panel.tsx';
import { isApiError, messageOf } from '../../services/api-error.ts';
import { useRequestBuild, useSiteBuild } from './use-site-build.ts';

const STATE_TEXT: Record<SiteBuild['state'], string> = {
  up_to_date: 'Readers see the latest version.',
  updating: 'Updating. Readers will see the changes in a few minutes.',
  failed: 'The update failed. Readers still see the old version.',
};

/** Trạng thái của trang công khai và nút yêu cầu cập nhật lại. */
export function SiteBuildPanel() {
  const query = useSiteBuild();
  const { mutate, isPending, error } = useRequestBuild();
  return (
    <Panel title="Public site">
      <div className="grid justify-items-start gap-2">
        <QueryState query={query}>
          {(build) => (
            <>
              <p>{STATE_TEXT[build.state]}</p>
              {build.error && <Notice tone="error">{build.error}.</Notice>}
              {build.requestedAt && (
                <p className="text-sm text-muted-foreground">
                  Last requested {formatDateTime(build.requestedAt)}
                </p>
              )}
              {build.state !== 'up_to_date' && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => {
                    mutate();
                  }}
                >
                  Update now
                </Button>
              )}
            </>
          )}
        </QueryState>
        {/* Nơi đăng web từ chối thì lý do cụ thể đã nằm trong trạng thái ở trên. */}
        {error && !isApiError(error, 'UPSTREAM_FAILED') && (
          <Notice tone="error">{messageOf(error)}</Notice>
        )}
      </div>
    </Panel>
  );
}
