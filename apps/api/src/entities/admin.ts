/** Lớp thứ hai khi đăng nhập. */
export type TwoFactor = {
  /** Khóa chung với ứng dụng xác thực, đã mã hóa. */
  sealedSecret: string;
  /** Bản băm của các mã dự phòng chưa dùng. */
  recoveryHashes: string[];
  /** Khoảng 30 giây của mã dùng gần nhất. Mã của khoảng này trở về trước không được nhận nữa. */
  lastStep: number;
  enabledAt: Date;
};

/** Những gì quyết định ai đăng nhập được. Đổi một trong hai thì mọi việc đang làm dở theo bản cũ phải bị hủy. */
export type SignInRules = Pick<Admin, 'passwordHash' | 'twoFactor'>;

/** Tài khoản của chủ trang. Cả hệ thống chỉ có một. */
export type Admin = {
  username: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  /** `null` là chỉ cần mật khẩu. */
  twoFactor: TwoFactor | null;
};
