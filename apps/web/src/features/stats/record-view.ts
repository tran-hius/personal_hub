import type { RecordViewInput } from '@personal-hub/shared';
import { API_ORIGIN } from '../../services/api-origin.ts';
import { ownerDevice } from '../../services/owner-device.ts';

const KEY = 'personal-hub:viewed';
const HOST_NAME = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

type Viewed = { day: string; slugs: string[] };

/** Trang vừa đưa người đọc tới, chỉ lấy tên miền. Chỉ tính cho bài đầu tiên họ mở, các bài sau là tự bấm tiếp. */
function takeReferrer(): () => string | null {
  let isUsed = false;
  return () => {
    if (isUsed) return null;
    isUsed = true;
    if (!URL.canParse(document.referrer)) return null;
    const { hostname } = new URL(document.referrer);
    const isOutside = hostname !== location.hostname && HOST_NAME.test(hostname);
    return isOutside && hostname.length <= 253 ? hostname : null;
  };
}
const nextReferrer = takeReferrer();

/** Đánh dấu bài đã đọc hôm nay. Trả về `false` nếu đã đánh dấu rồi. */
function markViewed(slug: string): boolean {
  const day = today.format(new Date());
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Viewed | null;
    const slugs = saved?.day === day ? saved.slugs : [];
    if (slugs.includes(slug)) return false;
    localStorage.setItem(KEY, JSON.stringify({ day, slugs: [...slugs, slug] } satisfies Viewed));
  } catch {
    // Không nhớ được thì vẫn đếm. Máy chủ còn giới hạn riêng cho từng người.
  }
  return true;
}

/** Báo một lượt đọc, mỗi bài một lần mỗi ngày. Không gửi được thì thôi, người đọc không cần biết. */
export function recordView(slug: string): void {
  if (ownerDevice.isOwner() || !markViewed(slug)) return;
  void fetch(`${API_ORIGIN}/api/public/articles/${slug}/views`, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ referrer: nextReferrer() } satisfies RecordViewInput),
  }).catch(() => undefined);
}
