import { z } from 'zod';
import { countSchema, positiveIntSchema } from './primitives.ts';

const validationIssueSchema = z.strictObject({ field: z.string(), issue: z.string() });

const lineSchema = z.int().min(1);

/** Mỗi lý do chỉ đi với đúng trường của nó, và chỉ lỗi trong nội dung mới có số dòng. */
export const publishIssueSchema = z.discriminatedUnion('issue', [
  z.strictObject({
    field: z.enum(['title', 'excerpt', 'content']),
    issue: z.literal('REQUIRED'),
    line: z.null(),
  }),
  z.strictObject({ field: z.literal('slug'), issue: z.literal('SLUG_INVALID'), line: z.null() }),
  z.strictObject({
    field: z.literal('content'),
    issue: z.enum(['CITATION_UNKNOWN', 'IMAGE_NOT_ALLOWED']),
    line: lineSchema,
  }),
]);

const noDetails = z.null();
const retryDetails = z.strictObject({ retryAfterSeconds: countSchema });

/** Mọi mã lỗi của API, kèm mã HTTP và kiểu của `details`. Đây là nơi duy nhất khai báo mã lỗi. */
export const ERRORS = {
  VALIDATION_FAILED: { status: 400, details: z.array(validationIssueSchema) },
  UNAUTHENTICATED: { status: 401, details: noDetails },
  INVALID_CREDENTIALS: { status: 401, details: noDetails },
  PASSWORD_INCORRECT: { status: 403, details: z.strictObject({ attemptsLeft: countSchema }) },
  /** Mật khẩu đúng, còn thiếu mã của lớp thứ hai. */
  TWO_FACTOR_REQUIRED: {
    status: 401,
    /** Những nơi lấy được mã, để trang đăng nhập biết hỏi gì. Mã dự phòng thì lúc nào cũng được. */
    details: z.strictObject({ hasApp: z.boolean(), hasEmail: z.boolean() }),
  },
  TWO_FACTOR_INCORRECT: { status: 403, details: z.strictObject({ attemptsLeft: countSchema }) },
  TWO_FACTOR_ALREADY_ON: { status: 409, details: noDetails },
  TERM_TAKEN: { status: 409, details: noDetails },
  GLOSSARY_FULL: { status: 409, details: noDetails },
  IDEA_LIMIT_REACHED: { status: 409, details: noDetails },
  EMAIL_NOT_CONFIGURED: { status: 409, details: noDetails },
  TWO_FACTOR_NOT_ON: { status: 409, details: noDetails },
  ORIGIN_NOT_ALLOWED: { status: 403, details: noDetails },
  NOT_FOUND: { status: 404, details: noDetails },
  VERSION_CONFLICT: {
    status: 409,
    details: z.strictObject({ currentVersion: positiveIntSchema }),
  },
  ARTICLE_IN_TRASH: { status: 409, details: noDetails },
  ARTICLE_NOT_IN_TRASH: { status: 409, details: noDetails },
  ARTICLE_ALREADY_PUBLISHED: { status: 409, details: noDetails },
  ARTICLE_NOT_PUBLISHED: { status: 409, details: noDetails },
  SLUG_TAKEN: { status: 409, details: noDetails },
  SLUG_LOCKED: { status: 409, details: noDetails },
  TOPIC_NAME_TAKEN: { status: 409, details: noDetails },
  SERIES_NAME_TAKEN: { status: 409, details: noDetails },
  TOPIC_LIST_CHANGED: { status: 409, details: noDetails },
  MEDIA_NOT_READY: { status: 409, details: noDetails },
  PAYLOAD_TOO_LARGE: { status: 413, details: noDetails },
  ARTICLE_NOT_PUBLISHABLE: { status: 422, details: z.array(publishIssueSchema) },
  TOO_MANY_ATTEMPTS: { status: 429, details: retryDetails },
  RATE_LIMITED: { status: 429, details: retryDetails },
  INTERNAL_ERROR: { status: 500, details: z.strictObject({ requestId: z.uuid() }) },
  UPSTREAM_FAILED: { status: 502, details: noDetails },
  ASSISTANT_KEY_REJECTED: { status: 422, details: noDetails },
  ASSISTANT_KEY_MISPLACED: { status: 422, details: noDetails },
  SKILL_NAME_TAKEN: { status: 409, details: noDetails },
  SKILL_LIMIT_REACHED: { status: 409, details: noDetails },
  ASSISTANT_NOT_CONFIGURED: { status: 503, details: noDetails },
} as const satisfies Record<string, { status: number; details: z.ZodType }>;

export type ErrorCode = keyof typeof ERRORS;
export type ErrorDetails<C extends ErrorCode> = z.infer<(typeof ERRORS)[C]['details']>;
export type ValidationIssue = z.infer<typeof validationIssueSchema>;
export type PublishIssue = z.infer<typeof publishIssueSchema>;

const errorCodes = Object.keys(ERRORS) as [ErrorCode, ...ErrorCode[]];

/** `{ error: { code, message, details } }`, trong đó `details` phải đúng kiểu của `code`. */
export const errorResponseSchema = z.strictObject({
  error: z
    .strictObject({ code: z.enum(errorCodes), message: z.string().min(1), details: z.json() })
    .refine(({ code, details }) => ERRORS[code].details.safeParse(details).success, {
      path: ['details'],
    }),
});
export type ErrorResponse = {
  error: { [C in ErrorCode]: { code: C; message: string; details: ErrorDetails<C> } }[ErrorCode];
};
