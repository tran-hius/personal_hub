/** Lớp thứ hai khi đăng nhập. */
export type TwoFactor = {
  /** Khóa chung với ứng dụng xác thực, đã mã hóa. `null` là chỉ dùng mã qua email. */
  sealedSecret: string | null;
  /** Bản băm của các mã dự phòng chưa dùng. */
  recoveryHashes: string[];
  /** Khoảng 30 giây của mã dùng gần nhất. Mã của khoảng này trở về trước không được nhận nữa. */
  lastStep: number;
  enabledAt: Date;
};

/**
 * Mã của máy quen và của máy lạ nằm ở hai chỗ, mỗi chỗ một mã. Nhờ vậy kẻ biết mật khẩu có xin mã
 * liên tục cũng không làm hỏng mã mà chủ trang vừa nhận.
 */
export type EmailCodeSlot = 'known' | 'strangers';
/** Mã vừa gửi qua email, chỉ có bản băm. */
export type EmailCode = { hash: string; expiresAt: Date };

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
