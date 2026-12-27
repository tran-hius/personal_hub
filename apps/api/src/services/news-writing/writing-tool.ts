import type { AssistantDraft } from '@personal-hub/shared';
import type { z } from 'zod';

export type ToolContext = {
  signal: AbortSignal;
  /** Các trang được phép đọc: chủ trang đã gửi, hoặc công cụ tìm tin đã trả về trong phiên này. */
  canRead: (url: string) => boolean;
  rememberFound: (urls: string[]) => void;
};
export type ToolOutcome = { output: object; draft?: AssistantDraft };

export type WritingTool = {
  name: string;
  /** Cho model đọc. */
  description: string;
  input: z.ZodType;
  /** Cho chủ trang đọc trong lúc chờ. */
  label: (input: never) => string;
  run: (input: never, context: ToolContext) => Promise<ToolOutcome>;
};

type ToolOf<S extends z.ZodType> = Pick<WritingTool, 'name' | 'description'> & {
  input: S;
  label: (input: z.output<S>) => string;
  run: (input: z.output<S>, context: ToolContext) => Promise<ToolOutcome>;
};

/** Nối kiểu của dữ liệu vào với schema, để `label` và `run` nhận đúng thứ đã được kiểm tra. */
export const defineTool = <S extends z.ZodType>(tool: ToolOf<S>): WritingTool => tool;
