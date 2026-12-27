import type { Logger } from '../../interfaces/logger.ts';
import type { ToolCall, ToolDeclaration } from '../../interfaces/language-model.ts';
import { AppError } from '../../utils/app-error.ts';
import type { ToolContext, ToolOutcome, WritingTool } from './writing-tool.ts';

/**
 * Toàn bộ quyền của kỹ năng `news-writing`, kỹ năng duy nhất của trợ lý.
 * Không công cụ nào lưu, đăng, xóa bài, sửa thiết lập, chạy lệnh hay đọc mã nguồn.
 * Viết thêm một công cụ mà không ghi tên ở đây thì trợ lý vẫn không dùng được.
 */
export const NEWS_WRITING_PERMISSIONS: ReadonlySet<string> = new Set([
  'search_news',
  'read_page',
  'list_posts',
  'read_post',
  'read_skill',
  'propose_draft',
]);

export type ToolRun = { isDone: boolean } & ToolOutcome;

const failed = (error: string): ToolRun => ({ isDone: false, output: { error } });

/** Cửa duy nhất để trợ lý chạm vào hệ thống. Mỗi lần gọi đều được kiểm tra lại từ đầu. */
export class Toolbox {
  readonly #tools: Map<string, WritingTool>;
  readonly #logger: Logger;

  constructor(tools: WritingTool[], logger: Logger) {
    const permitted = tools.filter(({ name }) => NEWS_WRITING_PERMISSIONS.has(name));
    this.#tools = new Map(permitted.map((tool) => [tool.name, tool]));
    this.#logger = logger;
  }

  declarations(): ToolDeclaration[] {
    return [...this.#tools.values()].map(({ name, description, input }) => ({
      name,
      description,
      input,
    }));
  }

  label({ name, input }: ToolCall): string {
    const tool = this.#tools.get(name);
    if (!tool) return "Asked for something it isn't allowed to do";
    const parsed = tool.input.safeParse(input);
    return parsed.success ? tool.label(parsed.data as never) : 'Working';
  }

  /** Công cụ báo lỗi thì trả lỗi cho model tự xử lý. Mất quyền thì dừng hẳn. */
  async run(
    call: ToolCall,
    context: ToolContext,
    isAuthorized: () => Promise<boolean>,
  ): Promise<ToolRun> {
    const tool = this.#tools.get(call.name);
    if (!tool) {
      this.#logger.warn({ tool: call.name }, 'trợ lý gọi một công cụ không được phép');
      return failed('This tool is not available. You can only research and write drafts.');
    }
    if (!(await isAuthorized())) throw new AppError('UNAUTHENTICATED');
    const parsed = tool.input.safeParse(call.input);
    if (!parsed.success) return failed(`Invalid input: ${parsed.error.message}`);
    try {
      return { isDone: true, ...(await tool.run(parsed.data as never, context)) };
    } catch (error) {
      if (context.signal.aborted) throw error;
      this.#logger.info({ tool: call.name, err: error }, 'công cụ của trợ lý không chạy được');
      return failed((error as Error).message);
    }
  }
}
