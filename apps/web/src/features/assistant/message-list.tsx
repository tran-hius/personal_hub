import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import type { AssistantPage } from '@personal-hub/shared';
import { AttachmentChips } from './attachment-chips.tsx';
import { AnswerMessage } from './answer-message.tsx';
import type { Question } from './conversation.ts';
import { pageOf } from './page-context.ts';
import { useAsk, useAssistant } from './use-assistant.ts';

const DEFAULT_IDEAS = ['What is new in AI this week?', 'Help me find a topic for my next post'];
const IDEAS: Partial<Record<AssistantPage, string[]>> = {
  editor: ['Make this draft clearer and shorter', 'Check the facts in this draft'],
};

function Welcome() {
  const { pathname } = useLocation();
  const { ask } = useAsk();
  return (
    <div className="grid content-end gap-4 p-5 text-sm">
      <p className="font-serif text-xl leading-snug">What should we write about?</p>
      <p className="text-muted-foreground">
        I look up news, read sources and draft posts for this site. Nothing is saved or published
        until you do it.
      </p>
      <ul className="grid justify-items-start gap-2">
        {(IDEAS[pageOf(pathname)] ?? DEFAULT_IDEAS).map((idea) => (
          <li key={idea}>
            <button
              type="button"
              className="rounded-lg border px-3 py-2 text-left hover:bg-accent"
              onClick={() => {
                ask(idea);
              }}
            >
              {idea}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const QuestionBubble = ({ question: { text, attachments = [] } }: { question: Question }) => (
  <div className="ml-8 grid justify-items-end gap-1.5 justify-self-end">
    {attachments.length > 0 && <AttachmentChips attachments={attachments} />}
    {text !== '' && (
      <p className="rounded-xl rounded-br-sm bg-accent px-3.5 py-2 text-sm wrap-anywhere whitespace-pre-wrap">
        {text}
      </p>
    )}
  </div>
);

const NEAR_BOTTOM = 80;

/** Theo chữ mới xuống dưới, trừ khi người đọc đã cuộn lên để xem lại. */
function useFollowBottom(conversationId: string, content: unknown) {
  const list = useRef<HTMLDivElement>(null);
  const isFollowing = useRef(true);
  useEffect(() => {
    isFollowing.current = true;
  }, [conversationId]);
  useEffect(() => {
    if (isFollowing.current) list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [content]);
  const onScroll = () => {
    if (!list.current) return;
    const { scrollHeight, scrollTop, clientHeight } = list.current;
    isFollowing.current = scrollHeight - scrollTop - clientHeight < NEAR_BOTTOM;
  };
  return { list, onScroll };
}

export function MessageList() {
  const { conversation, runningId } = useAssistant();
  const { id, messages } = conversation;
  const { list, onScroll } = useFollowBottom(id, messages);
  const isBusy = runningId === id;
  return (
    <div
      ref={list}
      onScroll={onScroll}
      role="log"
      aria-label="Conversation"
      aria-busy={isBusy}
      tabIndex={0}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
    >
      {messages.length === 0 && <Welcome />}
      <ol className="grid gap-5 p-4 empty:hidden">
        {messages.map((message, index) => (
          <li key={message.id} className="assistant-message grid min-w-0">
            {message.role === 'user' ? (
              <QuestionBubble question={message} />
            ) : (
              <AnswerMessage
                answer={message}
                isLast={index === messages.length - 1}
                isLocked={isBusy}
              />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
