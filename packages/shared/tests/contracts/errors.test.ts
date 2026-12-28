import { expect, test } from 'vitest';
import { ERRORS, errorResponseSchema } from '../../src/index.ts';

const response = (code: string, details: unknown) => ({ error: { code, message: 'Lỗi', details } });
const accepts = (value: unknown) => errorResponseSchema.safeParse(value).success;

const STATUS_BY_CODE = {
  VALIDATION_FAILED: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  PASSWORD_INCORRECT: 403,
  TWO_FACTOR_REQUIRED: 401,
  TWO_FACTOR_INCORRECT: 403,
  TWO_FACTOR_ALREADY_ON: 409,
  EMAIL_NOT_CONFIGURED: 409,
  IDEA_LIMIT_REACHED: 409,
  TERM_TAKEN: 409,
  GLOSSARY_FULL: 409,
  TWO_FACTOR_NOT_ON: 409,
  ORIGIN_NOT_ALLOWED: 403,
  NOT_FOUND: 404,
  VERSION_CONFLICT: 409,
  ARTICLE_IN_TRASH: 409,
  ARTICLE_NOT_IN_TRASH: 409,
  ARTICLE_ALREADY_PUBLISHED: 409,
  ARTICLE_NOT_PUBLISHED: 409,
  SLUG_TAKEN: 409,
  SLUG_LOCKED: 409,
  TOPIC_NAME_TAKEN: 409,
  SERIES_NAME_TAKEN: 409,
  TOPIC_LIST_CHANGED: 409,
  MEDIA_NOT_READY: 409,
  PAYLOAD_TOO_LARGE: 413,
  ARTICLE_NOT_PUBLISHABLE: 422,
  TOO_MANY_ATTEMPTS: 429,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  UPSTREAM_FAILED: 502,
  ASSISTANT_KEY_REJECTED: 422,
  ASSISTANT_KEY_MISPLACED: 422,
  SKILL_NAME_TAKEN: 409,
  SKILL_LIMIT_REACHED: 409,
  ASSISTANT_NOT_CONFIGURED: 503,
};

test('đủ và đúng các mã lỗi của hợp đồng', () => {
  expect(
    Object.fromEntries(Object.entries(ERRORS).map(([code, { status }]) => [code, status])),
  ).toEqual(STATUS_BY_CODE);
});

test.each([
  ['VERSION_CONFLICT', { currentVersion: 8 }],
  ['PASSWORD_INCORRECT', { attemptsLeft: 4 }],
  ['TOO_MANY_ATTEMPTS', { retryAfterSeconds: 900 }],
  ['VALIDATION_FAILED', [{ field: 'title', issue: 'TOO_LONG' }]],
  ['ARTICLE_NOT_PUBLISHABLE', [{ field: 'content', issue: 'CITATION_UNKNOWN', line: 12 }]],
  ['INTERNAL_ERROR', { requestId: '0d5f3c6e-7a53-4a3c-9d37-7f0f7f3d2f11' }],
])('%s bắt buộc có đúng details của nó', (code, details) => {
  expect(accepts(response(code, details))).toBe(true);
  expect(accepts(response(code, null))).toBe(false);
  expect(accepts(response(code, { khac: 1 }))).toBe(false);
});

test('mã không có details thì phải là null, không được bỏ trường', () => {
  expect(accepts(response('NOT_FOUND', null))).toBe(true);
  expect(accepts(response('NOT_FOUND', { a: 1 }))).toBe(false);
  expect(accepts({ error: { code: 'NOT_FOUND', message: 'Lỗi' } })).toBe(false);
});

test.each([
  [{ field: 'slug', issue: 'REQUIRED', line: null }],
  [{ field: 'title', issue: 'REQUIRED', line: 5 }],
  [{ field: 'title', issue: 'CITATION_UNKNOWN', line: 5 }],
  [{ field: 'content', issue: 'IMAGE_NOT_ALLOWED', line: null }],
  [{ field: 'content', issue: 'SLUG_INVALID', line: null }],
])('điều kiện đăng: từ chối tổ hợp không có trong hợp đồng %j', (issue) => {
  expect(accepts(response('ARTICLE_NOT_PUBLISHABLE', [issue]))).toBe(false);
});

test('từ chối mã lạ', () => {
  expect(accepts(response('SOMETHING_ELSE', null))).toBe(false);
});
