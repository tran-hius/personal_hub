import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { formatDateTime } from '../../components/format-date.ts';
import { Button } from '../../components/ui/button.tsx';
import { assistant } from './assistant-store.ts';
import { titleOfConversation, type Conversation } from './conversation.ts';
import { conversationStorage } from './conversation-storage.ts';

type RowProps = { conversation: Conversation; onOpen: () => void; onDelete: () => void };

const Row = ({ conversation, onOpen, onDelete }: RowProps) => {
  const title = titleOfConversation(conversation);
  return (
    <li className="flex items-center gap-1 border-b py-1">
      <button
        type="button"
        onClick={onOpen}
        className="grid min-w-0 flex-1 gap-0.5 rounded-md px-2 py-2 text-left hover:bg-accent"
      >
        <span className="truncate text-sm font-semibold">{title}</span>
        <span className="text-xs text-muted-foreground">
          {formatDateTime(conversation.updatedAt)}
        </span>
      </button>
      <Button
        variant="ghost"
        aria-label={`Clear "${title}"`}
        title="Clear this chat"
        className="size-9 p-0 text-muted-foreground"
        onClick={onDelete}
      >
        <Trash2 />
      </Button>
    </li>
  );
};

/** Các cuộc trò chuyện đã có, chỉ nằm trong trình duyệt này. */
export function ChatHistory({ onChosen }: { onChosen: () => void }) {
  const [conversations, setConversations] = useState(() =>
    conversationStorage.list().filter(({ messages }) => messages.length > 0),
  );
  const [deleting, setDeleting] = useState<Conversation | null>(null);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
      <h3 className="px-2 text-lg">Past chats</h3>
      {conversations.length === 0 ? (
        <p className="px-2 py-2 text-sm text-muted-foreground">Your chats will show up here.</p>
      ) : (
        <ul className="mt-2">
          {conversations.map((conversation) => (
            <Row
              key={conversation.id}
              conversation={conversation}
              onOpen={() => {
                assistant.open(conversation.id);
                onChosen();
              }}
              onDelete={() => {
                setDeleting(conversation);
              }}
            />
          ))}
        </ul>
      )}
      <p className="px-2 pt-4 text-xs text-muted-foreground">
        Chats are kept in this browser only, and erased when you sign out.
      </p>
      <ConfirmDialog
        open={deleting !== null}
        title="Clear this chat?"
        description="The messages and any draft you haven't saved as a post will be gone."
        confirmLabel="Clear chat"
        isPending={false}
        error={null}
        onConfirm={() => {
          if (deleting) assistant.remove(deleting.id);
          setConversations(conversations.filter((item) => item !== deleting));
          setDeleting(null);
        }}
        onClose={() => {
          setDeleting(null);
        }}
      />
    </div>
  );
}
