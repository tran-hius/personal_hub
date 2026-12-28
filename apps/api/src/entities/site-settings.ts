import type { SortMode } from '@personal-hub/shared';

export type SiteSettings = {
  defaultSort: SortMode;
  aboutContent: string;
  aboutMediaIds: string[];
  slogan: string;
  intro: string;
  nowLearning: string;
  nowLearningAt: Date | null;
  /** Tăng mỗi lần chủ trang lưu thiết lập, để phát hiện hai cửa sổ cùng sửa. */
  version: number;
  /** Tăng trong cùng transaction với mọi thay đổi người đọc nhìn thấy. */
  contentVersion: number;
  /** `null` khi có thay đổi mới mà chưa yêu cầu tạo lại trang. */
  buildRequestedAt: Date | null;
  buildError: string | null;
  updatedAt: Date;
};

/** Lời mở đầu có sẵn, để trang chủ không trống trước khi chủ trang tự viết. */
export const DEFAULT_WELCOME = {
  slogan: 'I learn AI by building things',
  intro:
    "I'm Hieu Tran, a student learning AI and trying to build everything with it. This is where I share what I learn and keep the projects and videos I've made.",
};

/** Lời mở đầu có sẵn của các bản trước. Chủ trang chưa sửa thì được đổi sang `DEFAULT_WELCOME`. */
export const RETIRED_WELCOME = {
  slogan: 'Học AI bằng cách tự tay làm thử',
  intro:
    'Mình là Hieu Tran, sinh viên đang học AI và tập làm mọi thứ với AI. Đây là nơi mình chia sẻ kiến thức, lưu lại những dự án và video đã làm được.',
};

/** Trường thêm vào sau bản đầu tiên. Thiết lập tạo từ trước chưa có thì nhận giá trị này. */
export const ADDED_FIELDS = {
  version: 1,
  ...DEFAULT_WELCOME,
  nowLearning: '',
  nowLearningAt: null,
};

export const defaultSettings = (now: Date): SiteSettings => ({
  defaultSort: 'newest',
  aboutContent: '',
  aboutMediaIds: [],
  ...ADDED_FIELDS,
  contentVersion: 0,
  buildRequestedAt: null,
  buildError: null,
  updatedAt: now,
});
