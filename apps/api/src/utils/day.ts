const DAY_MS = 24 * 60 * 60_000;
/** Việt Nam không đổi giờ theo mùa. */
const VIETNAM_OFFSET_MS = 7 * 60 * 60_000;

/** Ngày theo giờ Việt Nam, ghi bằng mốc 0 giờ UTC của chính ngày đó, ví dụ `2026-12-27T00:00:00Z`. */
export function vietnamDay(now: Date): Date {
  const local = now.getTime() + VIETNAM_OFFSET_MS;
  return new Date(local - (local % DAY_MS));
}

export const addDays = (day: Date, count: number): Date => new Date(day.getTime() + count * DAY_MS);

export const formatDay = (day: Date): string => day.toISOString().slice(0, 10);
