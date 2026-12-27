import { BookOpen, FileText, Newspaper } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { PromptBar } from '../../components/react-bits/prompt-bar.tsx';
import { messageOf } from '../../services/api-error.ts';
import { ATTACHABLE_FILES, keyOf, readFiles, type Attachment } from './attachment.ts';
import { assistant } from './assistant-store.ts';
import { useComposerModels } from './composer-models.tsx';
import type { Suggestion } from './suggestions.ts';
import { useAsk, useAssistant, useOpenArticleNow } from './use-assistant.ts';
import { useDictation } from './use-dictation.ts';
import { usePromptLists } from './use-prompt-lists.ts';

const ICONS = { file: FileText, post: Newspaper, skill: BookOpen };
const FILE_SOURCE = {
  key: 'file',
  name: 'Text file',
  description: 'Markdown, text, CSV or JSON',
  icon: <FileText className="size-4" />,
};

/** Cho biết bản nháp đang mở có được gửi kèm không, và cho tắt. */
function SharedDraft() {
  const { sharesDraft } = useAssistant();
  if (!useOpenArticleNow()) return null;
  return (
    <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-muted-foreground">
      <input
        type="checkbox"
        checked={sharesDraft}
        onChange={({ target }) => {
          assistant.setPanel({ sharesDraft: target.checked });
        }}
        className="accent-primary"
      />
      <FileText aria-hidden="true" className="size-3.5" />
      Let the writer read the post you're editing
    </label>
  );
}

const attach = ({ kind, name, value }: Attachment) => {
  const added: Attachment = { kind, name, value };
  const { attachments } = assistant.state.get();
  const others = attachments.filter((item) => keyOf(item) !== keyOf(added));
  assistant.setPanel({ attachments: [...others, added] });
};
const detach = (key: string) => {
  const { attachments } = assistant.state.get();
  assistant.setPanel({ attachments: attachments.filter((item) => keyOf(item) !== key) });
};
const toChip = (attachment: Attachment) => {
  const Icon = ICONS[attachment.kind];
  return { key: keyOf(attachment), name: attachment.name, icon: <Icon className="size-3" /> };
};
const toRow = (item: Suggestion) => ({
  key: keyOf(item),
  name: item.name,
  description: item.note,
});
/** Nối thêm vào sau phần đang có, cách ra một khoảng trắng. */
const appendText = (text: string) => {
  const { input } = assistant.state.get();
  assistant.setPanel({ input: input.trim() === '' ? text : `${input.trimEnd()} ${text}` });
};

/** Lỗi của việc vừa làm trong ô chat, ví dụ file quá dài hay không đổi được model. */
function useProblem() {
  const [problem, setProblem] = useState<string | null>(null);
  const attempt = async (work: () => Promise<void>) => {
    setProblem(null);
    try {
      await work();
    } catch (error) {
      setProblem(messageOf(error));
    }
  };
  return { problem, setProblem, attempt };
}

type FileInputProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  onProblem: (problem: string | null) => void;
};

function FileInput({ inputRef, onProblem }: FileInputProps) {
  const read = async (files: File[]) => {
    const result = await readFiles(files, assistant.state.get().attachments);
    const isRefused = typeof result === 'string';
    onProblem(isRefused ? result : null);
    if (!isRefused) assistant.setPanel({ attachments: result });
  };
  return (
    <input
      ref={inputRef}
      type="file"
      multiple
      accept={ATTACHABLE_FILES}
      aria-label="Text files to attach"
      className="hidden"
      onChange={({ target }) => {
        const files = [...(target.files ?? [])];
        target.value = '';
        if (files.length > 0) void read(files);
      }}
    />
  );
}

type ComposerProps = { inputRef: RefObject<HTMLTextAreaElement | null>; isDisabled: boolean };

export function Composer({ inputRef, isDisabled }: ComposerProps) {
  const { input, runningId, conversation, attachments, isOpen } = useAssistant();
  const { problem, setProblem, attempt } = useProblem();
  const { askTyped } = useAsk();
  const models = useComposerModels(attempt);
  const { posts, skills, note, onMenuChange } = usePromptLists();
  const { cancel, ...dictation } = useDictation(appendText);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!isOpen) cancel();
  }, [isOpen]);

  const isBusy = runningId !== null;
  const pick = (items: Suggestion[]) => (key: string) => {
    const item = items.find((candidate) => keyOf(candidate) === key);
    if (item) attach(item);
    else fileInput.current?.click();
  };
  const shownProblem = problem ?? dictation.problem;
  return (
    <div className="grid gap-2 border-t px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <SharedDraft />
      {isBusy && runningId !== conversation.id && (
        <p className="text-xs text-muted-foreground">Still writing in another chat.</p>
      )}
      {shownProblem && (
        <p role="alert" className="text-xs text-destructive">
          {shownProblem}
        </p>
      )}
      <FileInput inputRef={fileInput} onProblem={setProblem} />
      <PromptBar
        {...models.bar}
        label="Message the writer"
        placeholder="Ask, or type @ for a post, / for a skill"
        value={input}
        onValueChange={(value) => {
          assistant.setPanel({ input: value });
        }}
        inputRef={inputRef}
        maxLength={20_000}
        sources={[FILE_SOURCE, ...posts.map(toRow)]}
        onPickSource={pick(posts)}
        commands={skills.map(toRow)}
        onPickCommand={pick(skills)}
        onMenuChange={(menu) => {
          onMenuChange(menu);
          if (menu === 'model') models.load();
        }}
        menuNote={note}
        chips={attachments.map(toChip)}
        onRemoveChip={detach}
        canSend={!isDisabled && (input.trim() !== '' || attachments.length > 0)}
        onSend={() => {
          cancel();
          askTyped();
        }}
        busy={isBusy}
        onStop={() => {
          assistant.stop();
        }}
        dictation={
          dictation.isSupported
            ? { isListening: dictation.isListening, onToggle: dictation.toggle }
            : undefined
        }
        background="var(--background)"
        color="var(--foreground)"
        menuBackground="var(--popover)"
      />
    </div>
  );
}
