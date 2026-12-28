import 'katex/dist/katex.min.css';
import '../../styles/article.css';
import type { PublicTerm, Reference } from '@personal-hub/shared';
import { MARKDOWN_SYNTAX } from '@personal-hub/shared/markdown';
import {
  createContext,
  memo,
  use,
  useMemo,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from 'react';
import Markdown, { type Components, type ExtraProps, type Options } from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import rehypeSanitize from 'rehype-sanitize';
import { analyzeSafely } from './analysis.ts';
import { Callout, CaptionedImage, CodeFrame } from './article-blocks.tsx';
import {
  ArticleImage,
  ArticleLink,
  CitationMark,
  ScrollableTable,
  YoutubePlayer,
} from './article-elements.tsx';
import { copyFromBlock } from './copy-code.ts';
import { GlossaryTerm, termHover } from './glossary-term.tsx';
import { remarkHeadingIds } from './headings.ts';
import { MermaidDiagram } from './mermaid-diagram.tsx';
import { ReferenceList } from './reference-list.tsx';
import { orderReferences } from './references.ts';
import { RenderBoundary } from './render-boundary.tsx';
import { remarkCallouts } from './remark-callouts.ts';
import { remarkCaptions } from './remark-captions.ts';
import { remarkCitations } from './remark-citations.ts';
import { remarkCodeTitles } from './remark-code-titles.ts';
import { remarkDisplayMath } from './remark-display-math.ts';
import { remarkGlossary } from './remark-glossary.ts';
import { remarkYoutube } from './remark-youtube.ts';
import { SANITIZE_SCHEMA } from './sanitize-schema.ts';

/** Lọc phải đứng trước KaTeX và tô màu, theo mục 7.4 của docs/ARCHITECTURE.md. */
const REHYPE_PLUGINS: Options['rehypePlugins'] = [
  [rehypeSanitize, SANITIZE_SCHEMA],
  [
    rehypeKatex,
    { trust: false, errorColor: '#ff9a8f', strict: 'ignore', maxSize: 20, maxExpand: 500 },
  ],
  [rehypeHighlight, { plainText: ['mermaid', 'prompt'] }],
];

const BLOCK_PLUGINS = [remarkHeadingIds, remarkCallouts, remarkCaptions, remarkCodeTitles];

type Element = NonNullable<ExtraProps['node']>;

const textOf = (node: Element['children'][number] | undefined): string => {
  if (node?.type === 'text') return node.value;
  return node?.type === 'element' ? node.children.map(textOf).join('') : '';
};

function languageOf({ properties: { className } }: Element): string | null {
  const names = Array.isArray(className) ? className.map(String) : [];
  return names.find((name) => name.startsWith('language-'))?.slice('language-'.length) ?? null;
}

const dataOf = (node: Element | undefined, name: string) => {
  const value = node?.properties[name];
  return typeof value === 'string' ? value : null;
};

/** Cách hiện sơ đồ. Mặc định là vẽ ngay trong trình duyệt, còn lúc tạo sẵn HTML thì chưa vẽ được. */
export const DiagramContext = createContext<ComponentType<{ source: string }>>(MermaidDiagram);

/** Cách hiện link. Bài viết dùng link thường, còn khung chat của trợ lý thì nói rõ link đi đâu. */
export const LinkContext = createContext<ComponentType<ComponentProps<'a'>>>(ArticleLink);

/** Cách hiện ảnh. Khung chat của trợ lý không tải ảnh nào, vì địa chỉ ảnh mang được dữ liệu ra ngoài. */
export const ImageContext = createContext<ComponentType<ComponentProps<'img'>>>(ArticleImage);

const NO_TERMS: PublicTerm[] = [];
/** Thuật ngữ được đánh dấu trong bài. Khung chat của trợ lý không có phần này. */
export const GlossaryContext = createContext(NO_TERMS);

function MarkdownImage({ src, alt }: ComponentProps<'img'>) {
  const Image = use(ImageContext);
  return <Image src={src} alt={alt} />;
}

function MarkdownLink({ href, children }: ComponentProps<'a'>) {
  const Link = use(LinkContext);
  return <Link href={href}>{children}</Link>;
}

function CodeBlock({ node, children }: ExtraProps & { children?: ReactNode }) {
  const Diagram = use(DiagramContext);
  const [code] = node?.children ?? [];
  if (code?.type !== 'element') return <pre tabIndex={0}>{children}</pre>;
  const language = languageOf(code);
  if (language === 'mermaid') return <Diagram source={textOf(code).trim()} />;
  return (
    <CodeFrame language={language} title={dataOf(code, 'dataTitle')}>
      {children}
    </CodeFrame>
  );
}

function Figure({ node, children }: ExtraProps & { children?: ReactNode }) {
  const videoId = dataOf(node, 'dataVideoId');
  if (videoId !== null) return <YoutubePlayer videoId={videoId} />;
  return <CaptionedImage caption={dataOf(node, 'dataCaption') ?? ''}>{children}</CaptionedImage>;
}

const createComponents = (numbers: Map<string, number>): Components => ({
  a: MarkdownLink,
  img: MarkdownImage,
  table: ScrollableTable,
  pre: CodeBlock,
  figure: Figure,
  aside: ({ node, children }) => (
    <Callout kind={dataOf(node, 'dataCallout')} title={dataOf(node, 'dataTitle')}>
      {children}
    </Callout>
  ),
  dfn: ({ node, children }) => (
    <GlossaryTerm definition={dataOf(node, 'dataDefinition') ?? ''}>{children}</GlossaryTerm>
  ),
  cite: ({ node }) => {
    const key = dataOf(node, 'dataCitation') ?? '';
    return <CitationMark citationKey={key} number={numbers.get(key)} />;
  },
});

type MarkdownViewProps = { content: string; references?: Reference[] | undefined };
const NO_REFERENCES: Reference[] = [];

/** Bộ hiển thị duy nhất của bài viết, dùng cho cả xem trước và trang công khai (FR-20). */
export const MarkdownView = memo(function MarkdownView({
  content,
  references = NO_REFERENCES,
}: MarkdownViewProps) {
  const terms = use(GlossaryContext);
  const { citations, videos } = useMemo(() => analyzeSafely(content), [content]);
  const ordered = useMemo(() => orderReferences(references, citations), [references, citations]);
  const components = useMemo(
    () => createComponents(new Map(ordered.map(({ key }, index) => [key, index + 1]))),
    [ordered],
  );
  return (
    <div className="article-body" onClick={copyFromBlock} {...termHover}>
      <RenderBoundary content={content}>
        <Markdown
          remarkPlugins={[
            ...MARKDOWN_SYNTAX,
            remarkDisplayMath,
            ...BLOCK_PLUGINS,
            [remarkCitations, { citations }],
            [remarkYoutube, { videos }],
            [remarkGlossary, { terms }],
          ]}
          rehypePlugins={REHYPE_PLUGINS}
          components={components}
        >
          {content}
        </Markdown>
      </RenderBoundary>
      <ReferenceList references={ordered} />
    </div>
  );
});
