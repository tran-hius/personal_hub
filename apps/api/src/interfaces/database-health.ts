export interface DatabaseHealth {
  /** Không bao giờ ném lỗi: mất kết nối thì trả `false`. */
  isReachable(): Promise<boolean>;
}
