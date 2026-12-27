import type { AssistantDraft } from '@personal-hub/shared';
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs.tsx';
import { MarkdownInput } from '../editor/markdown-input.tsx';
import { MarkdownView } from '../markdown/markdown-view.tsx';
import { editDraft } from './assistant-store.ts';
import type { Answer } from './conversation.ts';
import { DraftActions } from './draft-actions.tsx';
import { useAssistant } from './use-assistant.ts';

const QUIET = 'w-full resize-none bg-transparent field-sizing-content outline-none';

type HeadingProps = {
  draft: AssistantDraft;
  isLocked: boolean;
  onChange: (change: Partial<AssistantDraft>) => void;
};

const Heading = ({ draft, isLocked, onChange }: HeadingProps) => (
  <div className="grid gap-1">
    <textarea
      aria-label="Draft title"
      rows={1}
      maxLength={200}
      readOnly={isLocked}
      value={draft.title}
      onChange={({ target }) => {
        onChange({ title: target.value.replace(/\n/g, ' ') });
      }}
      className={`${QUIET} font-serif text-2xl leading-tight font-semibold`}
    />
    <textarea
      aria-label="Draft excerpt"
      rows={1}
      maxLength={300}
      readOnly={isLocked}
      value={draft.excerpt}
      onChange={({ target }) => {
        onChange({ excerpt: target.value.replace(/\n/g, ' ') });
      }}
      className={`${QUIET} text-sm text-muted-foreground`}
    />
  </div>
);

/** Chỗ đọc và sửa bản nháp khi khung chat mở rộng. Câu hỏi sau gửi kèm đúng bản đã sửa ở đây. */
export function DraftWorkspace({ answer }: { answer: Answer }) {
  const { runningId, conversation } = useAssistant();
  const [tab, setTab] = useState('read');
  const { draft } = answer;
  const isLocked = runningId === conversation.id;
  if (!draft) return null;
  const change = (part: Partial<AssistantDraft>) => {
    editDraft(answer.id, part);
  };
  return (
    <section
      aria-label="Draft"
      className="hidden min-h-0 min-w-0 flex-col gap-4 border-l bg-background/40 p-5 lg:flex"
    >
      <Heading draft={draft} isLocked={isLocked} onChange={change} />
      <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col gap-3">
        <TabsList aria-label="Draft view">
          <TabsTrigger value="read">Read</TabsTrigger>
          <TabsTrigger value="edit" disabled={isLocked}>
            Edit
          </TabsTrigger>
        </TabsList>
        <TabsContent value="read" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto pr-3">
          <div className="max-w-[44rem]">
            <MarkdownView content={draft.content} references={draft.references} />
          </div>
        </TabsContent>
        <TabsContent value="edit" className="flex min-h-0 flex-1 rounded-lg border">
          <MarkdownInput
            label="Draft content"
            value={draft.content}
            onChange={(content) => {
              change({ content });
            }}
          />
        </TabsContent>
      </Tabs>
      <DraftActions answer={answer} draft={draft} isLocked={isLocked} />
    </section>
  );
}
