import { useEffect, useRef, useState } from 'react';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Field } from '../../components/field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { parseMarkdownFile, toMarkdownFile, type ArticleText } from './markdown-file.ts';
import type { ArticleForm } from './use-article-form.ts';

const MAX_CHARACTERS = 200_000;
/** Một ký tự tiếng Việt chiếm tối đa 3 byte, cộng phần đầu file. */
const MAX_BYTES = 1_000_000;

/** Nhiều công cụ như Obsidian dùng tên file làm tên bài. */
const nameOf = (file: File) => file.name.replace(/\.(?:md|markdown)$/i, '').slice(0, 200);

/** Trả về lý do không nhận được file, hoặc nội dung của nó. */
async function readArticleFile(file: File): Promise<string | ArticleText> {
  if (file.size > MAX_BYTES) return 'The file is too large.';
  const text = await file.text().catch(() => null);
  if (text === null) return "This file can't be read.";
  // Ký tự 0 chỉ có trong file ảnh, Word hay file nén bị đổi tên.
  if (text.includes('\0')) return "This isn't a text file.";
  const article = parseMarkdownFile(text);
  if (article.content.length > MAX_CHARACTERS)
    return 'The file is too long. The limit is 200,000 characters.';
  return { ...article, title: article.title || nameOf(file) };
}

/** Tải bài đang thấy trên màn hình, kể cả phần chưa lưu. */
export function downloadArticle({ article, fields }: ArticleForm): void {
  const url = URL.createObjectURL(new Blob([toMarkdownFile(fields)], { type: 'text/markdown' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${article.slug}.md`;
  link.click();
  URL.revokeObjectURL(url);
}

type ImportDialogProps = {
  form: ArticleForm;
  onImport: (text: ArticleText) => void;
  onClose: () => void;
};

/** Thay nội dung bài bằng một file `.md`. Bản đang có được cất vào lịch sử khi lưu. */
export function ImportDialog({ form, onImport, onClose }: ImportDialogProps) {
  const [problem, setProblem] = useState<string | null>(null);
  // Đóng hộp thoại khi file còn đang đọc thì bỏ kết quả, để không đè lên phần vừa gõ.
  const isOpen = useRef(true);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);
  const read = async (file: File | undefined) => {
    if (!file) return;
    const result = await readArticleFile(file);
    if (!isOpen.current) return;
    if (typeof result === 'string') setProblem(result);
    else onImport(result);
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Import from .md"
      description="The title, excerpt, sources and content are filled in from the file, replacing what is here. You can check before saving."
    >
      {form.isDirty ? (
        <>
          <Notice>Save your current work first so you don't lose it.</Notice>
          <ModalActions>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </ModalActions>
        </>
      ) : (
        <Field
          label="File Markdown"
          hint="Images in the file must be uploaded again with Add image."
          error={problem}
        >
          {(control) => (
            <Input
              {...control}
              type="file"
              accept=".md,.markdown,text/markdown"
              className="py-1.5"
              onChange={({ target }) => void read(target.files?.[0])}
            />
          )}
        </Field>
      )}
    </Modal>
  );
}
