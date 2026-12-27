import type { ValidationIssue } from '@personal-hub/shared';
import type { Request, RequestHandler, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../utils/app-error.ts';
import { toValidationIssues } from '../utils/validation-issues.ts';
import { jsonBody } from './json-body.ts';

const nothing = z.strictObject({});
type Nothing = typeof nothing;

type RequestSchemas = { params?: z.ZodType; query?: z.ZodType; body?: z.ZodType };
type SchemaOf<S extends RequestSchemas, K extends keyof RequestSchemas> = S[K] extends z.ZodType
  ? S[K]
  : Nothing;
export type RequestInput<S extends RequestSchemas> = {
  [K in keyof RequestSchemas]-?: z.output<SchemaOf<S, K>>;
};

type InputHandler<S extends RequestSchemas> = (
  input: RequestInput<S>,
  req: Request,
  res: Response,
) => Promise<void> | void;

/**
 * Kiểm tra request theo schema rồi mới gọi handler với dữ liệu đã đúng kiểu.
 * Lỗi ở query và body được báo cùng lúc.
 *
 * Chỉ route khai báo schema `body` mới đọc body, và đọc sau các bước chặn đứng trước route.
 * Đọc body cho mọi request thì người lạ gửi nhiều body lớn dở dang sẽ làm cạn bộ nhớ máy chủ.
 */
export function withInput<S extends RequestSchemas>(
  schemas: S,
  handler: InputHandler<S>,
): RequestHandler[] {
  const { params = nothing, query = nothing, body = nothing } = schemas;

  const validateAndHandle: RequestHandler = (req, res) => {
    const parsedParams = params.safeParse(req.params);
    // Đường dẫn có mã sai dạng thì không thể trỏ tới thứ gì, nên coi như không tìm thấy.
    if (!parsedParams.success) throw new AppError('NOT_FOUND');

    const issues: ValidationIssue[] = [];
    const parse = (schema: z.ZodType, value: unknown, root: string) => {
      const result = schema.safeParse(value);
      if (!result.success) issues.push(...toValidationIssues(result.error.issues, value, root));
      return result.data;
    };
    const parsedQuery = parse(query, req.query, 'query');
    const parsedBody = parse(body, req.body ?? {}, 'body');
    if (issues.length > 0) throw new AppError('VALIDATION_FAILED', issues);

    const input = { params: parsedParams.data, query: parsedQuery, body: parsedBody };
    return handler(input as RequestInput<S>, req, res);
  };
  return schemas.body ? [jsonBody(), validateAndHandle] : [validateAndHandle];
}
