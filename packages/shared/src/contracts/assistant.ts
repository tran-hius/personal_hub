import { z } from 'zod';
import { uniqueBy } from './primitives.ts';
import { referenceSchema } from './references.ts';

/** Trang chủ trang đang xem. Chỉ để trợ lý hiểu câu hỏi, không cấp thêm quyền nào. */
const assistantPageSchema = z.enum(['dashboard', 'posts', 'editor', 'topics', 'series', 'other']);

/** Bản nháp trợ lý đề xuất. Chưa nằm trong database cho tới khi chủ trang bấm lưu. */
export const assistantDraftSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  excerpt: z.string().max(300),
  content: z.string().max(200_000),
  references: uniqueBy(referenceSchema, ({ key }) => key).max(100),
});

/** Bài đang mở trong trình soạn, có thể còn trống tiêu đề. */
const openDraftSchema = assistantDraftSchema.extend({ title: z.string().max(200) });

/** Mức suy nghĩ của model, từ ít tới nhiều. Mỗi model chỉ nhận một phần của danh sách này. */
export const aiEffortSchema = z.enum(['low', 'medium', 'high', 'xhigh', 'max']);

export const assistantContextSchema = z.strictObject({
  page: assistantPageSchema,
  /** Chỉ có khi đang soạn bài và chủ trang không tắt việc gửi kèm. */
  openDraft: openDraftSchema.nullable(),
});

const assistantMessageSchema = z.discriminatedUnion('role', [
  /** Tính cả các file chữ gửi kèm. */
  z.strictObject({ role: z.literal('user'), text: z.string().trim().min(1).max(100_000) }),
  z.strictObject({
    role: z.literal('assistant'),
    text: z.string().max(200_000),
    /** Chủ trang sửa được bản nháp ngay trong khung chat, kể cả xóa trống tiêu đề. */
    draft: openDraftSchema.nullable(),
  }),
]);

/** Máy chủ không lưu cuộc trò chuyện, nên mỗi lần hỏi phải gửi lại các tin trước. */
export const askAssistantSchema = z.strictObject({
  messages: z
    .array(assistantMessageSchema)
    .min(1)
    .max(60)
    .refine((messages) => messages.at(-1)?.role === 'user'),
  context: assistantContextSchema,
  /** `null` là để model tự dùng mức mặc định của nó. */
  effort: aiEffortSchema.nullable(),
});

/** Sửa một đoạn đang chọn, hoặc gợi ý tiêu đề và mô tả cho cả bài. */
const rewriteOf = <T extends string>(tasks: readonly [T, ...T[]], maxLength: number) =>
  z.strictObject({ task: z.enum(tasks), text: z.string().trim().min(1).max(maxLength) });

export const MAX_PASSAGE_LENGTH = 10_000;
export const MAX_POST_LENGTH = 60_000;
export const rewriteSchema = z.union([
  rewriteOf(['shorten', 'simplify', 'proofread'], MAX_PASSAGE_LENGTH),
  rewriteOf(['titles', 'excerpt'], MAX_POST_LENGTH),
]);

export const assistantStatusSchema = z.strictObject({
  isReady: z.boolean(),
  model: z.string().nullable(),
});

const assistantFailureSchema = z.enum([
  'quota',
  'daily_quota',
  'billing',
  'not_free',
  'busy',
  'key',
  'model',
  'blocked',
  'too_long',
  'unavailable',
  'session',
  'too_many_steps',
]);

/** Câu trả lời đi về từng phần, mỗi phần là một sự kiện. `done` hoặc `error` luôn đứng cuối. */
export const assistantEventSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('text'), delta: z.string() }),
  z.strictObject({
    type: z.literal('tool'),
    id: z.string(),
    label: z.string(),
    status: z.enum(['running', 'done', 'failed']),
  }),
  z.strictObject({ type: z.literal('draft'), draft: assistantDraftSchema }),
  z.strictObject({
    type: z.literal('error'),
    reason: assistantFailureSchema,
    message: z.string().min(1),
  }),
  z.strictObject({ type: z.literal('done') }),
]);

export type AiEffort = z.infer<typeof aiEffortSchema>;
export type AssistantPage = z.infer<typeof assistantPageSchema>;
export type AssistantDraft = z.infer<typeof assistantDraftSchema>;
export type AssistantContext = z.infer<typeof assistantContextSchema>;
export type AssistantMessage = z.infer<typeof assistantMessageSchema>;
export type AskAssistantInput = z.infer<typeof askAssistantSchema>;
export type RewriteInput = z.infer<typeof rewriteSchema>;
export type RewriteTask = RewriteInput['task'];
export type AssistantStatus = z.infer<typeof assistantStatusSchema>;
export type AssistantFailure = z.infer<typeof assistantFailureSchema>;
export type AssistantEvent = z.infer<typeof assistantEventSchema>;
