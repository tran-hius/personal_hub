import { ALERT_TEXTS } from '@personal-hub/shared';
import { Link } from 'react-router';
import { Button } from '../../components/ui/button.tsx';
import { whenOf } from './describe-alert.ts';
import { useMarkAlertsRead, useSecuritySummary } from './use-security.ts';

/** Nằm trên đầu mọi trang quản trị khi có chuyện mức Critical, tới lúc chủ trang bấm đã xem. */
export function CriticalBanner() {
  const alert = useSecuritySummary().data?.critical;
  const markRead = useMarkAlertsRead();
  if (!alert) return null;
  const { title, advice } = ALERT_TEXTS[alert.kind];
  return (
    <section
      role="alert"
      className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-lg border border-destructive bg-card p-4 text-sm"
    >
      <div className="grid min-w-0 flex-1 basis-72 gap-1">
        <p className="text-base font-semibold text-destructive">{title}</p>
        <p>{advice}</p>
        <p className="text-muted-foreground">{whenOf(alert)}</p>
      </div>
      <div className="flex items-center gap-4">
        <Link to="/admin/security" className="text-link hover:underline">
          View security
        </Link>
        <Button
          variant="outline"
          size="sm"
          disabled={markRead.isPending}
          onClick={() => {
            markRead.mutate([alert.id]);
          }}
        >
          Mark as read
        </Button>
      </div>
    </section>
  );
}
