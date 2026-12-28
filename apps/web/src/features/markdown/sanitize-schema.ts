import { defaultSchema, type Options } from 'rehype-sanitize';

const { attributes, tagNames } = defaultSchema;

/**
 * Chỉ giữ thẻ và thuộc tính cần cho một bài viết. Đứng trước KaTeX và tô màu code,
 * nên giữ lại đúng các class mà hai bước đó cần.
 */
export const SANITIZE_SCHEMA: Options = {
  ...defaultSchema,
  // `remark-rehype` đã thêm tiền tố cho chân trang, thêm lần nữa thì link tới chân trang bị hỏng.
  clobberPrefix: '',
  tagNames: [...(tagNames ?? []), 'cite', 'dfn', 'figure', 'aside'],
  protocols: { ...defaultSchema.protocols, href: ['http', 'https', 'mailto'], src: ['https'] },
  attributes: {
    ...attributes,
    cite: ['dataCitation'],
    dfn: ['dataDefinition'],
    figure: ['dataVideoId', 'dataCaption'],
    aside: ['dataCallout', 'dataTitle'],
    code: ['dataTitle', ['className', /^language-./, 'math-inline', 'math-display']],
  },
};
