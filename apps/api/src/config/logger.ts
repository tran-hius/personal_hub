import { pino, type DestinationStream, type Logger } from 'pino';
import { redact } from '../utils/redact.ts';
import type { Env } from './env.ts';

/** Log dạng JSON, mỗi dòng một sự kiện. Mọi trường đều qua `redact` trước khi ghi. */
export function createLogger(level: Env['logLevel'], destination?: DestinationStream): Logger {
  const options = {
    level,
    base: null,
    // Pino có sẵn cách đọc lỗi riêng, tắt đi vì `redact` đã làm việc này.
    serializers: { err: (error: unknown) => error },
    formatters: { log: (fields: object) => redact(fields) as Record<string, unknown> },
  };
  return destination ? pino(options, destination) : pino(options);
}
