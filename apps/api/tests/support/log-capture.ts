import { createLogger } from '../../src/config/logger.ts';

/** Logger thật, nhưng ghi vào bộ nhớ để test đọc lại được đúng những gì sẽ nằm trong log. */
export function captureLogs() {
  const lines: string[] = [];
  const logger = createLogger('debug', { write: (line: string) => void lines.push(line) });
  return {
    logger,
    text: () => lines.join(''),
    entries: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>),
  };
}
