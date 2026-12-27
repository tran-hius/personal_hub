import { dataOf, snapshotSchema, type Snapshot } from '@personal-hub/shared';

/** Máy chủ miễn phí cần khoảng một phút để thức dậy, có khi lâu hơn. */
const RETRY_DELAYS_MS = [5_000, 15_000, 30_000, 60_000];
const TIMEOUT_MS = 90_000;

const wait = (milliseconds: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

async function readOnce(url: string): Promise<Snapshot> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`API trả về HTTP ${response.status}`);
  const parsed = dataOf(snapshotSchema).safeParse(await response.json());
  if (parsed.success) return parsed.data.data;
  const [issue] = parsed.error.issues;
  throw new Error(
    `Dữ liệu không đúng ở ${issue?.path.join('.') || 'gốc'}: ${issue?.message ?? ''}`,
  );
}

/**
 * Đọc toàn bộ nội dung công khai trong đúng một lần gọi, và kiểm tra hết trước khi dùng.
 * Đọc lỗi thì thử lại, vì API có thể đang ngủ. Hết lượt thì ném lỗi, trang cũ vẫn được giữ.
 */
export async function readSnapshot(url: string, delays = RETRY_DELAYS_MS): Promise<Snapshot> {
  const [delay, ...rest] = delays;
  try {
    return await readOnce(url);
  } catch (error) {
    if (delay === undefined) throw error;
    console.warn(`Chưa đọc được nội dung, thử lại sau ${delay / 1000} giây.`, String(error));
    await wait(delay);
    return readSnapshot(url, rest);
  }
}
