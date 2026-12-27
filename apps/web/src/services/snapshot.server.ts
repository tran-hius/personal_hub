import { readFileSync } from 'node:fs';
import { dataOf, snapshotSchema, type Snapshot } from '@personal-hub/shared';

const DEV_API_URL = 'http://127.0.0.1:3000/api/public/snapshot';

let cached: Snapshot | undefined;

/**
 * Bản nội dung mà script tạo trang đã kiểm tra và ghi sẵn ra file. Chỉ đọc một lần, nên mọi trang
 * cùng thuộc một phiên bản. `null` khi không có file, tức là đang phát triển.
 */
export function buildSnapshot(): Snapshot | null {
  const file = process.env.SNAPSHOT_FILE;
  if (!file) return null;
  cached ??= JSON.parse(readFileSync(file, 'utf8')) as Snapshot;
  return cached;
}

async function readFromApi(): Promise<Snapshot> {
  const response = await fetch(DEV_API_URL).catch(() => {
    throw new Error(
      "Can't reach the API on port 3000. Wait for it to start, then reload the page.",
    );
  });
  return dataOf(snapshotSchema).parse(await response.json()).data;
}

let reading: Promise<Snapshot> | null = null;

/** Khung trang và nội dung trang cùng cần dữ liệu trong một lần mở, nên dùng chung một lần đọc API. */
function readForDevelopment(): Promise<Snapshot> {
  reading ??= readFromApi().finally(() => {
    reading = null;
  });
  return reading;
}

/** Nội dung công khai mà trang đang hiện. */
export const loadSnapshot = async (): Promise<Snapshot> => buildSnapshot() ?? readForDevelopment();
