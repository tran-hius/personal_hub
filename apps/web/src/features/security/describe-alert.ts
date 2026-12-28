import type { AlertSeverity, SecurityAlert, TestAlertResult } from '@personal-hub/shared';
import { formatDateTime } from '../../components/format-date.ts';
import { plural } from '../../components/plural.ts';

export const SEVERITIES: Record<AlertSeverity, { label: string; color: string }> = {
  critical: { label: 'Critical', color: 'var(--destructive)' },
  high: { label: 'High', color: 'var(--warning)' },
  medium: { label: 'Medium', color: 'var(--primary)' },
  low: { label: 'Low', color: 'var(--muted-foreground)' },
};

/** `30 times, 28 Dec 2026, 16:42 to 28 Dec 2026, 16:58`. Chỉ một lần thì chỉ có một mốc giờ. */
export function whenOf({ count, firstAt, lastAt }: SecurityAlert): string {
  const [start, end] = [formatDateTime(firstAt), formatDateTime(lastAt)];
  const period = start === end ? start : `${start} to ${end}`;
  return count === 1 ? period : `${plural(count, 'time')}, ${period}`;
}

export const TEST_RESULTS: Record<TestAlertResult['email'], string> = {
  sent: 'Test alert added and emailed. Check your inbox, and the spam folder too.',
  off: "Test alert added. Email isn't set up yet, so alerts only show up here.",
  failed:
    "Test alert added, but the email couldn't be sent. Check the email settings on the server.",
  limited: "Test alert added. Today's email limit is used up, so no email was sent.",
};
