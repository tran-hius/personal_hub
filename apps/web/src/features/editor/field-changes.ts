const isSame = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** Những trường của `to` khác với `from`. */
export function pickChanges<T extends object>(from: T, to: T): Partial<T> {
  const entries = Object.entries(to).filter(
    ([name, value]) => !isSame(from[name as keyof T], value),
  );
  return Object.fromEntries(entries) as Partial<T>;
}

export const hasChanges = <T extends object>(from: T, to: T): boolean =>
  Object.keys(pickChanges(from, to)).length > 0;

/**
 * Sau khi lưu xong: trường nào không bị sửa tiếp trong lúc đang lưu thì lấy theo máy chủ,
 * trường đang gõ dở thì giữ nguyên.
 */
export const mergeAfterSave = <T extends object>(sent: T, current: T, saved: T): T => ({
  ...saved,
  ...pickChanges(sent, current),
});
