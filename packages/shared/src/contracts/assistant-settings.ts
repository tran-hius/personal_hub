import { z } from 'zod';
import { aiEffortSchema } from './assistant.ts';
import { idSchema, timestampSchema } from './primitives.ts';

/** Tính cả các kỹ năng nằm trong plugin. */
export const MAX_SKILLS = 60;

/** Các dịch vụ AI mà trợ lý dùng được. Mỗi dịch vụ giữ khóa và model riêng. */
export const aiServiceSchema = z.enum(['gemini', 'claude']);
export const AI_SERVICES = aiServiceSchema.options;
const skillNameSchema = z.string().trim().min(1).max(64);
const pluginNameSchema = z
  .string()
  .max(60)
  .regex(/^\w[\w.-]*$/);
const skillDescriptionSchema = z.string().trim().min(1).max(1024);
const skillContentSchema = z.string().trim().min(1).max(60_000);
/** Tên model theo cách gọi của dịch vụ, ví dụ `gemini-3.8-flash` hay `claude-haiku-5-5`. */
const modelIdSchema = z
  .string()
  .max(100)
  .regex(/^[\w.-]+$/);

export const chooseAiServiceSchema = z.strictObject({ service: aiServiceSchema });
export const saveAssistantKeySchema = z.strictObject({
  apiKey: z
    .string()
    .trim()
    .max(300)
    .regex(/^[\w.-]{20,}$/),
});
/**
 * Dịch vụ phát hành khóa, đoán theo phần đầu của khóa. Dán nhầm ô thì phải chặn trước khi thử,
 * vì thử khóa nghĩa là gửi nó cho một công ty khác.
 */
export function issuerOfKey(apiKey: string): z.infer<typeof aiServiceSchema> | null {
  if (apiKey.startsWith('sk-ant-')) return 'claude';
  return /^(?:AIza|AQ\.)/.test(apiKey) ? 'gemini' : null;
}
export const saveAssistantModelSchema = z.strictObject({ model: modelIdSchema });

export const createSkillSchema = z.strictObject({
  name: skillNameSchema,
  description: skillDescriptionSchema,
  content: skillContentSchema,
});
export const updateSkillSchema = z.strictObject({
  name: skillNameSchema.optional(),
  description: skillDescriptionSchema.optional(),
  content: skillContentSchema.optional(),
  isEnabled: z.boolean().optional(),
});

/** Cài một plugin, hoặc thay bằng bản mới nếu đã có plugin cùng tên. */
export const installPluginSchema = z.strictObject({
  name: pluginNameSchema,
  version: z.string().trim().min(1).max(40).nullable(),
  description: z.string().trim().max(1024),
  skills: z.array(createSkillSchema).min(1).max(MAX_SKILLS),
});
export const updatePluginSchema = z.strictObject({ isEnabled: z.boolean() });
export const pluginParamsSchema = z.strictObject({ name: pluginNameSchema });

export const assistantModelSchema = z.strictObject({
  id: modelIdSchema,
  name: z.string(),
  /** Các mức suy nghĩ model này nhận. Trống là không chỉnh được. */
  efforts: z.array(aiEffortSchema),
});

export const writerPluginSchema = z.strictObject({
  name: pluginNameSchema,
  version: z.string().nullable(),
  description: z.string(),
  installedAt: timestampSchema,
});

export const writerSkillSchema = z.strictObject({
  id: idSchema,
  /** Kỹ năng trong plugin có dạng `tên-plugin:tên-kỹ-năng`, nên hai plugin không giẫm tên nhau. */
  name: z.string(),
  /** Tên plugin mang kỹ năng này tới. `null` là chủ trang tự thêm. */
  plugin: pluginNameSchema.nullable(),
  description: skillDescriptionSchema,
  content: skillContentSchema,
  isEnabled: z.boolean(),
  updatedAt: timestampSchema,
});

/** Khóa không bao giờ được trả về, chỉ có bốn ký tự cuối để nhận ra. */
export const aiAccountSchema = z.strictObject({
  /** `saved`: nhập ở trang quản trị. `env`: nằm trong file `.env`. */
  keySource: z.enum(['saved', 'env']).nullable(),
  keyHint: z.string().length(4).nullable(),
  model: modelIdSchema,
});

export const assistantSettingsSchema = z.strictObject({
  /** Dịch vụ trợ lý đang dùng. */
  service: aiServiceSchema,
  accounts: z.record(aiServiceSchema, aiAccountSchema),
  plugins: z.array(writerPluginSchema),
  skills: z.array(writerSkillSchema),
});

export type AiService = z.infer<typeof aiServiceSchema>;
export type AiAccount = z.infer<typeof aiAccountSchema>;
export type ChooseAiServiceInput = z.infer<typeof chooseAiServiceSchema>;
export type SaveAssistantKeyInput = z.infer<typeof saveAssistantKeySchema>;
export type SaveAssistantModelInput = z.infer<typeof saveAssistantModelSchema>;
export type CreateSkillInput = z.infer<typeof createSkillSchema>;
export type UpdateSkillInput = z.infer<typeof updateSkillSchema>;
export type InstallPluginInput = z.infer<typeof installPluginSchema>;
export type UpdatePluginInput = z.infer<typeof updatePluginSchema>;
export type WriterPlugin = z.infer<typeof writerPluginSchema>;
export type AssistantModel = z.infer<typeof assistantModelSchema>;
export type WriterSkill = z.infer<typeof writerSkillSchema>;
export type AssistantSettings = z.infer<typeof assistantSettingsSchema>;
