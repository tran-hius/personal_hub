import { z } from 'zod';
import type { ToolCall } from '../interfaces/language-model.ts';

/**
 * Các sự kiện mà câu trả lời cần. Claude có thể thêm loại mới bất cứ lúc nào,
 * nên loại không biết thì bỏ qua chứ không báo lỗi.
 */
const eventSchema = z.discriminatedUnion('type', [
  z.looseObject({
    type: z.literal('content_block_start'),
    index: z.int(),
    content_block: z.looseObject({ type: z.string() }),
  }),
  z.looseObject({
    type: z.literal('content_block_delta'),
    index: z.int(),
    delta: z.looseObject({
      text: z.string().default(''),
      partial_json: z.string().default(''),
      thinking: z.string().default(''),
      signature: z.string().default(''),
    }),
  }),
  z.looseObject({
    type: z.literal('message_delta'),
    delta: z.looseObject({ stop_reason: z.string().nullish() }),
  }),
]);
type Delta = Extract<z.infer<typeof eventSchema>, { type: 'content_block_delta' }>['delta'];
type Block = { type: string; [field: string]: unknown };

const textIn = (block: Block, field: string) =>
  typeof block[field] === 'string' ? block[field] : '';

/** Ghép các mẩu của một câu trả lời thành đúng các khối mà Claude đã viết. */
export class ClaudeMessage {
  stopReason: string | null = null;
  readonly #blocks = new Map<number, { block: Block; json: string }>();

  /** Trả về phần chữ mới để hiện ngay. Phần suy nghĩ thì giữ lại, không hiện. */
  accept(value: unknown): string {
    const { data: event } = eventSchema.safeParse(value);
    switch (event?.type) {
      case 'message_delta':
        this.stopReason = event.delta.stop_reason ?? this.stopReason;
        return '';
      case 'content_block_start':
        this.#blocks.set(event.index, { block: { ...event.content_block }, json: '' });
        return '';
      case 'content_block_delta':
        return this.#append(event.index, event.delta);
      case undefined:
        return '';
    }
  }

  #append(index: number, delta: Delta): string {
    const current = this.#blocks.get(index);
    if (!current) return '';
    const { block } = current;
    current.json += delta.partial_json;
    for (const field of ['text', 'thinking', 'signature'] as const)
      if (delta[field] !== '') block[field] = textIn(block, field) + delta[field];
    return delta.text;
  }

  /**
   * Gửi lại nguyên vẹn, kể cả khối suy nghĩ không có chữ: Claude kiểm tra chữ ký của chúng khi nhận kết quả công cụ.
   * Riêng khối chữ trống thì API không nhận.
   */
  content(): Block[] {
    return [...this.#blocks.values()]
      .map(({ block, json }) =>
        block.type === 'tool_use' && json !== ''
          ? { ...block, input: JSON.parse(json) as unknown }
          : block,
      )
      .filter((block) => block.type !== 'text' || block.text !== '');
  }

  toolCalls(): ToolCall[] {
    return this.content()
      .filter(({ type }) => type === 'tool_use')
      .map((block) => ({
        id: textIn(block, 'id'),
        name: textIn(block, 'name'),
        input: block.input ?? {},
      }));
  }
}
