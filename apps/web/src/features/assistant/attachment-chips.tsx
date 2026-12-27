import { BookOpen, FileText, Newspaper, X } from 'lucide-react';
import type { Attachment } from './attachment.ts';

const ICONS = { file: FileText, post: Newspaper, skill: BookOpen };

type AttachmentChipsProps = {
  attachments: Attachment[];
  /** Có thì mỗi mục có nút bỏ ra. */
  onRemove?: (attachment: Attachment) => void;
};

export const AttachmentChips = ({ attachments, onRemove }: AttachmentChipsProps) => (
  <ul aria-label="Attached" className="flex flex-wrap gap-1.5">
    {attachments.map((attachment) => {
      const { kind, name } = attachment;
      const Icon = ICONS[kind];
      return (
        <li
          key={`${kind}:${name}`}
          className="flex h-7 max-w-full items-center gap-1.5 rounded-lg bg-secondary px-2 text-xs"
        >
          <Icon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{name}</span>
          {onRemove && (
            <button
              type="button"
              aria-label={`Remove ${name}`}
              className="-mr-1 grid size-6 shrink-0 place-items-center rounded-md hover:bg-accent"
              onClick={() => {
                onRemove(attachment);
              }}
            >
              <X aria-hidden="true" className="size-3" />
            </button>
          )}
        </li>
      );
    })}
  </ul>
);
