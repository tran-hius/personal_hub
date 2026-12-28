import { formatDuration } from '../../components/format-date.ts';
import { plural } from '../../components/plural.ts';
import { detailsOf, messageOf } from '../../services/api-error.ts';

/** Lỗi của một lần nhập mật khẩu hoặc mã, kèm số lượt còn lại hoặc thời gian phải đợi. */
export function describeAttempt(error: unknown): string {
  const wrong = detailsOf(error, 'PASSWORD_INCORRECT') ?? detailsOf(error, 'TWO_FACTOR_INCORRECT');
  if (wrong) return `${messageOf(error)} ${plural(wrong.attemptsLeft, 'attempt')} left.`;
  const blocked = detailsOf(error, 'TOO_MANY_ATTEMPTS') ?? detailsOf(error, 'RATE_LIMITED');
  if (blocked)
    return `${messageOf(error)} Try again in ${formatDuration(blocked.retryAfterSeconds * 1000)}.`;
  return messageOf(error);
}
