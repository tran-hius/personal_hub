import { HIDDEN, redactText } from './redact-text.ts';

const MAX_DEPTH = 10;

/** So với tên trường đã bỏ dấu nối và viết thường, nên bắt được cả `apiKey`, `API_KEY` và `api-key`. */
const SENSITIVE_NAME =
  /password|passphrase|pwd|secret|token|jwt|credential|authorization|cookie|apikey|privatekey|cleanupkey|signature|mongodburi/;

const isSensitive = (name: string) => SENSITIVE_NAME.test(name.replace(/[-_]/g, '').toLowerCase());

/** Chỉ giữ các trường chuẩn: thư viện hay gắn thêm dữ liệu request vào lỗi, ví dụ `body`. */
function errorFields(error: Error & { code?: unknown; errors?: unknown }): Record<string, unknown> {
  const { name, message, stack, code, cause, errors } = error;
  return { name, message, stack, code, cause, errors };
}

function hasToJson(value: object): value is { toJSON(): unknown } {
  return 'toJSON' in value && typeof value.toJSON === 'function';
}

function redactObject(value: object, ancestors: readonly object[]): unknown {
  if (ancestors.includes(value)) return '[vòng lặp]';
  if (ancestors.length >= MAX_DEPTH) return '[quá sâu]';
  if (ArrayBuffer.isView(value)) return `[${value.byteLength} byte]`;

  const path = [...ancestors, value];
  if (Array.isArray(value)) return value.map((item) => redactValue(item, path));
  if (value instanceof Error) return redactFields(errorFields(value), path);
  if (hasToJson(value)) return redactValue(value.toJSON(), path);
  return redactFields(value, path);
}

function redactFields(fields: object, path: readonly object[]): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([name, value]) => [
      name,
      isSensitive(name) ? HIDDEN : redactValue(value, path),
    ]),
  );
}

function redactValue(value: unknown, ancestors: readonly object[]): unknown {
  if (typeof value === 'string') return redactText(value);
  if (typeof value !== 'object' || value === null) return value;
  try {
    return redactObject(value, ancestors);
  } catch {
    // Getter hoặc toJSON bị hỏng: thà mất một trường còn hơn mất cả dòng log.
    return '[không đọc được]';
  }
}

/** Trả về bản sao để ghi log: che trường nhạy cảm ở mọi độ sâu và bí mật nằm trong chuỗi. */
export function redact(value: unknown): unknown {
  return redactValue(value, []);
}
