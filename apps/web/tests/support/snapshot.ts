import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dataOf, snapshotSchema } from '@personal-hub/shared';

/** Nội dung mẫu, cũng là nội dung mà `pnpm build` dùng để thử tạo trang. */
export const sampleSnapshot = dataOf(snapshotSchema).parse(
  JSON.parse(readFileSync(path.join(import.meta.dirname, '../fixtures/snapshot.json'), 'utf8')),
).data;
