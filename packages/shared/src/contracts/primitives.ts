import { z } from 'zod';

const MAX_PAGE_SIZE = 100;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** ObjectId của MongoDB ở dạng chuỗi. */
export const idSchema = z.string().regex(/^[0-9a-f]{24}$/);
/** Thời điểm theo UTC, ví dụ `2026-12-27T02:00:00.000Z`. */
export const timestampSchema = z.iso.datetime();
export const positiveIntSchema = z.int().min(1);
export const countSchema = z.int().min(0);
export const httpUrlSchema = z.url({ protocol: /^https?$/ }).max(2000);

/** Chữ thường không dấu, số, nối bằng gạch ngang. Dùng cho slug và tên ngắn của nguồn. */
export const slugOf = (maxLength: number) => z.string().max(maxLength).regex(SLUG_PATTERN);
export const slugSchema = slugOf(120);

/** Danh sách không có hai phần tử trùng khóa. */
export const uniqueBy = <T extends z.ZodType>(item: T, keyOf: (value: z.output<T>) => unknown) =>
  z.array(item).refine((items) => new Set(items.map(keyOf)).size === items.length);

export const uniqueIdsSchema = uniqueBy(idSchema, (id) => id);

/** Số trên đường dẫn luôn đến dưới dạng chuỗi. */
const queryNumber = (max: number) =>
  z.string().regex(/^\d+$/).transform(Number).pipe(z.int().min(1).max(max));

/** Trộn vào schema query của mọi danh sách. */
export const pagingFields = {
  page: queryNumber(Number.MAX_SAFE_INTEGER).default(1),
  pageSize: queryNumber(MAX_PAGE_SIZE).default(20),
};

export const pageMetaFields = {
  page: positiveIntSchema,
  pageSize: positiveIntSchema,
  total: countSchema,
};
const pageMetaSchema = z.strictObject(pageMetaFields);
export type PageMeta = z.infer<typeof pageMetaSchema>;

/** Response thành công của một đối tượng: `{ data }`. */
export const dataOf = <T extends z.ZodType>(data: T) => z.strictObject({ data });

/** Response thành công của một danh sách có phân trang: `{ data, meta }`. */
export const pageOf = <T extends z.ZodType>(item: T) =>
  z.strictObject({ data: z.array(item), meta: pageMetaSchema });
