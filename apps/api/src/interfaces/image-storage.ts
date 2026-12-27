export type UploadPermission = {
  publicId: string;
  uploadUrl: string;
  /** Gửi nguyên cho nơi lưu ảnh, kèm file. */
  fields: Record<string, string>;
  expiresAt: Date;
};
export type StoredImage = {
  url: string;
  width: number;
  height: number;
  bytes: number;
  format: string;
};

/** Nơi lưu ảnh. Lỗi mạng hay lỗi của nơi lưu ảnh thì ném lỗi. */
export interface ImageStorage {
  permitUpload(mediaId: string, now: Date): UploadPermission;
  /** Hỏi thẳng nơi lưu ảnh. `null` khi chưa có ảnh. */
  find(publicId: string): Promise<StoredImage | null>;
  /** Ảnh không có sẵn cũng tính là đã xóa. */
  delete(publicId: string): Promise<void>;
  /** Mã ảnh mà địa chỉ này trỏ tới, hoặc `null` khi địa chỉ không thuộc nơi lưu ảnh của chủ trang. */
  mediaIdOf(url: string): string | null;
}
