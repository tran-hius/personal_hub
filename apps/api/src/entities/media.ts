/** `pending`: đã cấp chữ ký, chưa xác nhận. `deleting`: chờ xóa trên nơi lưu ảnh. */
export type MediaState = 'pending' | 'active' | 'deleting';

export type Media = {
  id: string;
  /** Tên của ảnh trên nơi lưu ảnh. */
  publicId: string;
  url: string | null;
  alt: string;
  width: number | null;
  height: number | null;
  state: MediaState;
  /** Lần gần nhất ảnh được gắn vào, hoặc gỡ khỏi, một bài hay trang giới thiệu. */
  lastLinkedAt: Date;
  createdAt: Date;
};

/** Ảnh không nơi nào dùng được giữ lại chừng này, tính từ `lastLinkedAt`. */
export const UNUSED_MEDIA_MS = 7 * 24 * 60 * 60_000;

/** Ảnh đã xác nhận thì chắc chắn có đủ địa chỉ và kích thước. */
export type ActiveMedia = Media & { url: string; width: number; height: number };

export const isActive = (media: Media): media is ActiveMedia => media.state === 'active';
