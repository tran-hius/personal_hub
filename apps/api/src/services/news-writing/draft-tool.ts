import { assistantDraftSchema, slugSchema, type AssistantDraft } from '@personal-hub/shared';
import { analyzeMarkdown, isHeavyMarkdown } from '@personal-hub/shared/markdown';
import { z } from 'zod';
import type { Clock } from '../../types/clock.ts';
import { defineTool, type WritingTool } from './writing-tool.ts';

/** Model chỉ điền những gì nó biết về một nguồn. Phần còn lại máy chủ tự thêm. */
const sourceSchema = z.strictObject({
  key: slugSchema.describe('Short name used in [@key] citations, for example "jfrog-skills"'),
  title: z.string(),
  url: z.string().optional().describe('Link of the page you read'),
  authors: z.string().optional(),
  publisher: z.string().optional(),
  publishedDate: z.string().optional().describe('YYYY, YYYY-MM or YYYY-MM-DD'),
});

const inputSchema = z.strictObject({
  title: z.string().describe('At most 60 characters'),
  excerpt: z.string().describe('One or two sentences, 50 to 160 characters'),
  content: z
    .string()
    .describe('The whole post in Markdown, without the title. Cite sources with [@key].'),
  sources: z.array(sourceSchema),
});
type Input = z.output<typeof inputSchema>;

function toDraft({ sources, ...text }: Input, today: string): AssistantDraft {
  const result = assistantDraftSchema.safeParse({
    ...text,
    references: sources.map(({ key, title, url, authors, publisher, publishedDate }) => ({
      key,
      type: url === undefined ? 'manual' : 'web',
      title,
      url: url ?? null,
      authors: authors ?? null,
      publisher: publisher ?? null,
      publishedDate: publishedDate ?? null,
      accessedDate: url === undefined ? null : today,
      note: null,
    })),
  });
  if (result.success) return result.data;
  const problems = result.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`);
  throw new Error(`The draft isn't valid. ${problems.join('; ')}`);
}

/** Bài có trích dẫn không khớp thì không đăng được, nên bắt model sửa ngay lúc đề xuất. */
function assertPublishable({ content, references }: AssistantDraft): void {
  if (isHeavyMarkdown(content)) throw new Error('Too many * and _ marks. Write plainer Markdown.');
  const { citations, images } = analyzeMarkdown(content);
  const known = new Set(references.map(({ key }) => key));
  const unknown = [...new Set(citations.map(({ key }) => key))].filter((key) => !known.has(key));
  if (unknown.length > 0) throw new Error(`These citations have no source: ${unknown.join(', ')}`);
  if (images.length > 0) throw new Error('Remove the images. The owner adds images by hand.');
}

/**
 * Công cụ duy nhất tạo ra bài viết, và nó chỉ đưa bản nháp cho chủ trang xem.
 * Không ghi gì vào database: lưu và đăng đều do chủ trang bấm, bằng quyền của chính họ.
 */
export const draftTool = (clock: Clock): WritingTool =>
  defineTool({
    name: 'propose_draft',
    description:
      'Show the owner a complete draft, new or revised. This does not save or publish anything. Always send the whole post, not only the changed part.',
    input: inputSchema,
    label: ({ title }) => `Writing "${title}"`,
    run: (input) => {
      const draft = toDraft(input, clock().toISOString().slice(0, 10));
      assertPublishable(draft);
      const output = { shown: true, note: 'The owner can see the draft. It is not saved yet.' };
      return Promise.resolve({ output, draft });
    },
  });
