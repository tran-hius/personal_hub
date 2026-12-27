type LogMethod = (fields: object, message: string) => void;

/** Phần của logger mà các tầng được dùng, để không tầng nào phụ thuộc vào Pino. */
export interface Logger {
  debug: LogMethod;
  info: LogMethod;
  warn: LogMethod;
  error: LogMethod;
}
