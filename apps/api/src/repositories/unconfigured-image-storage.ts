import type { ImageStorage } from '../interfaces/image-storage.ts';

/** Dùng khi chưa có `CLOUDINARY_URL`, để viết bài vẫn chạy được, chỉ phần ảnh báo lỗi. */
export class UnconfiguredImageStorage implements ImageStorage {
  permitUpload = () => {
    throw new Error('Chưa cấu hình CLOUDINARY_URL');
  };
  find = () => Promise.reject(new Error('Chưa cấu hình CLOUDINARY_URL'));
  delete = () => Promise.reject(new Error('Chưa cấu hình CLOUDINARY_URL'));
  mediaIdOf = () => null;
}
