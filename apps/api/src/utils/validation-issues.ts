import type { ValidationIssue } from '@personal-hub/shared';
import type { z } from 'zod';

type ZodIssue = z.core.$ZodIssue;

/** Tránh trả về response khổng lồ khi người gọi gửi rất nhiều trường lạ. */
const MAX_ISSUES = 50;
const MAX_FIELD_LENGTH = 100;

function valueAt(input: unknown, path: readonly PropertyKey[]): unknown {
  return path.reduce<unknown>(
    (value, key) =>
      typeof value === 'object' && value !== null
        ? (value as Record<PropertyKey, unknown>)[key]
        : undefined,
    input,
  );
}

function sizeIssue(origin: string, isTooBig: boolean): string {
  if (origin === 'string' || origin === 'array') return isTooBig ? 'TOO_LONG' : 'TOO_SHORT';
  return isTooBig ? 'TOO_LARGE' : 'TOO_SMALL';
}

function nameOf(issue: ZodIssue): string {
  switch (issue.code) {
    case 'invalid_type':
      return 'INVALID_TYPE';
    case 'invalid_format':
      return 'INVALID_FORMAT';
    case 'too_big':
      return sizeIssue(issue.origin, true);
    case 'too_small':
      return sizeIssue(issue.origin, false);
    default:
      return 'INVALID_VALUE';
  }
}

/** Đổi lỗi của Zod sang `{ field, issue }` của hợp đồng API, để web không phụ thuộc vào Zod. */
export function toValidationIssues(
  issues: readonly ZodIssue[],
  input: unknown,
  root: string,
): ValidationIssue[] {
  return issues
    .flatMap((issue) => {
      const fieldOf = (...extra: string[]) =>
        [...issue.path, ...extra].map(String).join('.').slice(0, MAX_FIELD_LENGTH) || root;
      if (issue.code === 'unrecognized_keys') {
        return issue.keys.map((key) => ({ field: fieldOf(key), issue: 'UNKNOWN_FIELD' }));
      }
      const isMissing = valueAt(input, issue.path) === undefined;
      return [{ field: fieldOf(), issue: isMissing ? 'REQUIRED' : nameOf(issue) }];
    })
    .slice(0, MAX_ISSUES);
}
