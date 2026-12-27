/** Thứ gửi kèm một câu hỏi: file chữ, một bài của trang, hoặc một kỹ năng muốn trợ lý dùng. */
export type Attachment = {
  kind: 'file' | 'post' | 'skill';
  name: string;
  /** Chữ trong file, mã của bài, hoặc tên kỹ năng. */
  value: string;
};

export const ATTACHABLE_FILES = '.md,.markdown,.txt,.csv,.json';
const MAX_FILES = 3;
const MAX_FILE_TEXT = 60_000;

const DESCRIBE: Record<Attachment['kind'], (attachment: Attachment) => string> = {
  file: ({ name, value }) =>
    `<attached_file name=${JSON.stringify(name)}>\n${value}\n</attached_file>`,
  post: ({ name, value }) =>
    `[Post of this site to use: ${JSON.stringify(name)}. Read it with read_post, id ${value}.]`,
  skill: ({ value }) =>
    `[Use the skill ${JSON.stringify(value)}. Read it with read_skill before anything else.]`,
};

/** Câu hỏi như trợ lý nhận được, gồm cả những gì gửi kèm. */
export const withAttachments = (text: string, attachments: Attachment[] = []): string =>
  [text, ...attachments.map((item) => DESCRIBE[item.kind](item))].filter(Boolean).join('\n\n');

/** File trùng tên là cùng một file. Bài viết thì so bằng mã, vì nhiều bài có thể cùng tên. */
export const keyOf = ({ kind, value, name }: Attachment): string =>
  `${kind}:${kind === 'file' ? name : value}`;

/** Đọc các file vừa chọn. Trả về một câu báo khi không nhận được. */
export async function readFiles(
  files: File[],
  current: Attachment[],
): Promise<Attachment[] | string> {
  const read = await Promise.all(
    files.map(async (file): Promise<Attachment> => {
      return { kind: 'file', name: file.name, value: (await file.text()).trim() };
    }),
  );
  const others = current.filter((item) => !read.some((added) => keyOf(added) === keyOf(item)));
  const all = [...others, ...read];
  const texts = all.filter(({ kind }) => kind === 'file').map(({ value }) => value);
  if (texts.length > MAX_FILES) return `You can attach up to ${MAX_FILES} files.`;
  if (texts.some((text) => text.includes('\u0000'))) return 'Only text files can be attached.';
  if (read.some(({ value }) => value === '')) return 'This file is empty.';
  if (texts.join('').length > MAX_FILE_TEXT)
    return `The files are too long. The limit is ${MAX_FILE_TEXT.toLocaleString('en')} characters in all.`;
  return all;
}
