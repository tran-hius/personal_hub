import type { AiService } from '@personal-hub/shared';

/** Lời dặn do chủ trang thêm, để trợ lý viết theo. Chỉ là chữ, không cấp thêm quyền nào. */
export type Skill = {
  id: string;
  name: string;
  description: string;
  content: string;
  /** Tên plugin mang kỹ năng này tới. `null` là chủ trang tự thêm. */
  plugin: string | null;
  isEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
};

/** Một gói kỹ năng do người khác viết. Trang chỉ giữ phần chữ, không giữ và không chạy chương trình trong gói. */
export type Plugin = {
  name: string;
  version: string | null;
  description: string;
  installedAt: Date;
};

/** Tài khoản của chủ trang ở một dịch vụ AI. */
export type StoredAccount = {
  /** Khóa đã mã hóa. `null` là chưa nhập. */
  sealedKey: string | null;
  /** Bốn ký tự cuối của khóa. */
  keyHint: string | null;
  model: string | null;
};

export type AssistantConfig = {
  /** `null` là chưa chọn. */
  service: AiService | null;
  accounts: Record<AiService, StoredAccount>;
  plugins: Plugin[];
  skills: Skill[];
};

export const EMPTY_ACCOUNT: StoredAccount = { sealedKey: null, keyHint: null, model: null };
export const EMPTY_CONFIG: AssistantConfig = {
  service: null,
  accounts: { gemini: EMPTY_ACCOUNT, claude: EMPTY_ACCOUNT },
  plugins: [],
  skills: [],
};
