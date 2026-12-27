/** Bảo Cloudinary trả bản thu nhỏ, để lưới ảnh không phải tải ảnh gốc nhiều MB. */
export const thumbnailOf = (url: string, width: number): string =>
  url.replace('/image/upload/', `/image/upload/c_limit,w_${width},q_auto/`);
