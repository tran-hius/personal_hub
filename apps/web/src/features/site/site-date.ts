/** Giờ Việt Nam cố định, vì trang được tạo sẵn trên máy chủ ở nước khác và phải ra đúng cùng một ngày. */
const dayFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** `27 Dec 2026`. */
export const formatDay = (iso: string): string => dayFormat.format(new Date(iso));
