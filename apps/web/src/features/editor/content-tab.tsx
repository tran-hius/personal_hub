import type { ArticleListItem, Media, Reference } from '@personal-hub/shared';
import { FileUp, ImagePlus } from 'lucide-react';
import { useState, type ReactNode, type RefObject } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { plural } from '../../components/plural.ts';
import { Notice } from '../../components/notice.tsx';
import { usePublishedArticles } from '../articles/article-lists.ts';
import { ImageDialog } from '../media/image-dialog.tsx';
import { AiMenu } from './ai-menu.tsx';
import { AiNotice, type AiNote } from './ai-notice.tsx';
import { isWholeFile, parseMarkdownFile } from './markdown-file.ts';
import type { MarkdownInputHandle } from './markdown-input.tsx';
import { MarkdownWorkspace } from './markdown-workspace.tsx';
import { LINK_TO_POST, postLinkItems } from './post-link-items.ts';
import type { SlashItem } from './typed-menu.ts';
import type { ArticleForm } from './use-article-form.ts';

/** Dấu ngoặc trong mô tả sẽ làm hỏng cú pháp ảnh của Markdown. */
const toMarkdownImage = ({ alt, url }: Media) => `![${alt.replace(/[[\]\\]/g, '\\$&')}](${url})`;

const QUIET_INPUT =
  // Chiều cao tự theo chữ, nên thanh cuộn chỉ hiện nhầm vì chiều cao dòng có số lẻ.
  'w-full resize-none border-0 bg-transparent [field-sizing:content] supports-[field-sizing:content]:overflow-hidden placeholder:text-muted-foreground';

/** Trích nguồn đứng được giữa câu, nên có trong menu `/` ở mọi chỗ. */
const toCitation = ({ key, title }: Reference): SlashItem => ({
  label: `Cite: ${title}`,
  keywords: `trích nguồn source ${key}`,
  isInline: true,
  run: (view) => {
    view.dispatch(view.state.replaceSelection(`[@${key}]`));
    return true;
  },
});

const NO_ARTICLES: ArticleListItem[] = [];

type ContentTabProps = {
  form: ArticleForm;
  inputRef: RefObject<MarkdownInputHandle | null>;
  statusBar: ReactNode;
  onImport: () => void;
};

/**
 * Dán nguyên một file `.md` thay cho cả bài thì tách như lúc nhập file. Ô nào đã có chữ thì giữ chữ đó.
 * Trả về các phần đã điền, hoặc `null` nếu đây chỉ là một đoạn chữ bình thường.
 */
function fillFromPaste({ fields, replaceText }: ArticleForm, text: string): string | null {
  if (!isWholeFile(text)) return null;
  const file = parseMarkdownFile(text);
  const references = file.references.length > 0 ? file.references : fields.references;
  replaceText({
    title: fields.title || file.title,
    excerpt: fields.excerpt || file.excerpt,
    content: file.content,
    references,
  });
  const parts = [
    file.title && 'title',
    file.excerpt && 'excerpt',
    file.references.length > 0 && plural(file.references.length, 'source'),
  ];
  return parts.filter(Boolean).join(', ');
}

/** Tiêu đề và mô tả ngắn. Ghi chú không có phần này, vì máy chủ lấy từ những dòng đầu của nội dung. */
const Headline = ({ fields, setField }: Pick<ArticleForm, 'fields' | 'setField'>) => (
  <>
    <textarea
      aria-label="Title"
      placeholder="Title"
      rows={1}
      maxLength={200}
      value={fields.title}
      onChange={({ target }) => {
        setField('title', target.value.replace(/\n/g, ' '));
      }}
      className={`${QUIET_INPUT} font-serif text-3xl leading-tight font-semibold sm:text-4xl`}
    />
    <textarea
      aria-label="Excerpt"
      placeholder="Excerpt, shown under the title and when the link is shared"
      rows={1}
      maxLength={300}
      value={fields.excerpt}
      onChange={({ target }) => {
        setField('excerpt', target.value.replace(/\n/g, ' '));
      }}
      className={`${QUIET_INPUT} text-lg text-muted-foreground`}
    />
  </>
);

/** Tiêu đề, mô tả ngắn và nội dung, xếp như chính bài báo sẽ hiện ra. */
export function ContentTab({ form, inputRef, statusBar, onImport }: ContentTabProps) {
  const { fields, setField } = form;
  const [isUploading, setIsUploading] = useState(false);
  const [pasted, setPasted] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<AiNote | null>(null);
  const { data: published = NO_ARTICLES } = usePublishedArticles();
  const linkItems = postLinkItems(published, form.article.id);
  const slashItems = [
    ...(linkItems.length > 0 ? [LINK_TO_POST] : []),
    ...fields.references.map(toCitation),
    {
      label: 'Image',
      keywords: 'ảnh hình picture',
      run: () => {
        setIsUploading(true);
        return true;
      },
    },
  ];
  return (
    <div className="grid gap-4">
      {fields.type !== 'note' && <Headline {...form} />}
      {pasted && <Notice>Read from the pasted file: {pasted}.</Notice>}
      <MarkdownWorkspace
        label="Post content"
        value={fields.content}
        references={fields.references}
        inputRef={inputRef}
        statusBar={statusBar}
        notice={aiNote && <AiNotice note={aiNote} form={form} />}
        slashItems={slashItems}
        linkItems={linkItems}
        onChange={(content) => {
          setPasted(null);
          setAiNote(null);
          setField('content', content);
        }}
        onPasteText={(text) => {
          const parts = fillFromPaste(form, text);
          setPasted(parts);
          return parts !== null;
        }}
        tools={
          <>
            <AiMenu form={form} inputRef={inputRef} onNote={setAiNote} />
            <Button variant="ghost" size="sm" onClick={onImport}>
              <FileUp /> Import .md
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsUploading(true);
              }}
            >
              <ImagePlus /> Add image
            </Button>
          </>
        }
      />
      {isUploading && (
        <ImageDialog
          onClose={() => {
            setIsUploading(false);
          }}
          onChosen={(image) => {
            inputRef.current?.insert(toMarkdownImage(image));
            setIsUploading(false);
          }}
        />
      )}
    </div>
  );
}
