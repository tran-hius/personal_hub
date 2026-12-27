/** Tài khoản của chủ trang. Cả hệ thống chỉ có một. */
export type Admin = {
  username: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
};
