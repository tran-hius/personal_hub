import { MongoServerError } from 'mongodb';
import { DuplicateKeyError } from '../interfaces/duplicate-key-error.ts';

const DUPLICATE_KEY_CODE = 11000;

/** Đổi lỗi trùng khóa của MongoDB sang `DuplicateKeyError`. Lỗi khác giữ nguyên, để transaction còn biết đường chạy lại. */
export async function translateDuplicateKey<T>(work: Promise<T>): Promise<T> {
  try {
    return await work;
  } catch (error) {
    if (!(error instanceof MongoServerError) || error.code !== DUPLICATE_KEY_CODE) throw error;
    const keyPattern = (error.keyPattern ?? {}) as Record<string, unknown>;
    throw new DuplicateKeyError(Object.keys(keyPattern)[0] ?? 'không rõ');
  }
}
