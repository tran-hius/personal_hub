/** Nơi đăng trang công khai. */
export interface SitePublisher {
  /** Yêu cầu tạo lại trang. Bị từ chối hoặc không gọi được thì ném lỗi có thông báo cho chủ trang. */
  requestBuild(): Promise<void>;
  /** Phiên bản nội dung của trang đang chạy, hoặc `null` khi chưa biết. */
  publishedVersion(): Promise<number | null>;
}
