/** Trình duyệt đã từng đăng nhập đúng. Mã này không thay được mật khẩu, chỉ để chủ trang có bộ đếm riêng. */
export type KnownDevice = {
  tokenHash: string;
  lastUsedAt: Date;
  expiresAt: Date;
};
