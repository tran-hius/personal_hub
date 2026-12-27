import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { cn } from '../../components/ui/cn.ts';
import { useSessionStatus } from '../auth/use-session-status.ts';
import { useInertBackground } from '../editor/use-inert-background.ts';
import { LinkContext } from '../markdown/markdown-view.tsx';
import { AnswerLink } from './answer-link.tsx';
import { assistant } from './assistant-store.ts';
import { ChatHistory } from './chat-history.tsx';
import { Composer } from './composer.tsx';
import { lastDraftOf } from './conversation.ts';
import { DraftWorkspace } from './draft-workspace.tsx';
import { MessageList } from './message-list.tsx';
import { PanelHeader } from './panel-header.tsx';
import { SetupNotice } from './setup-notice.tsx';
import { useAssistant } from './use-assistant.ts';
import { useIsPhone, usePhoneViewport } from './use-phone-viewport.ts';

/** Mở khung thì con trỏ vào ô nhập. Trên điện thoại thì không, vì bàn phím ảo che mất cuộc trò chuyện. */
function useFocusOnOpen(input: RefObject<HTMLTextAreaElement | null>, isOpen: boolean) {
  const isPhone = useIsPhone();
  useEffect(() => {
    if (isOpen && !isPhone) input.current?.focus({ preventScroll: true });
  }, [input, isOpen, isPhone]);
}

function useReadiness(isOpen: boolean) {
  const status = useSessionStatus();
  useEffect(() => {
    if (isOpen) void assistant.checkReadiness();
  }, [isOpen, status === 'signed-in']);
}

/** Cuộc trò chuyện, và bản nháp mới nhất đặt bên cạnh khi khung mở rộng. */
function ChatView({ inputRef }: { inputRef: RefObject<HTMLTextAreaElement | null> }) {
  const { isExpanded, conversation, readiness } = useAssistant();
  const isReady = readiness === 'unknown' || (typeof readiness === 'object' && readiness.isReady);
  const draft = isExpanded ? lastDraftOf(conversation) : undefined;
  return (
    <div className={cn('grid min-h-0 flex-1', draft && 'lg:grid-cols-[24rem_minmax(0,1fr)]')}>
      <div className="flex min-h-0 min-w-0 flex-col">
        {isReady ? <MessageList /> : <SetupNotice readiness={readiness} />}
        <Composer inputRef={inputRef} isDisabled={!isReady} />
      </div>
      {draft && <DraftWorkspace key={draft.id} answer={draft} />}
    </div>
  );
}

/** Khung chat. Không chặn phần còn lại của trang, trừ khi phủ hết màn hình điện thoại. */
export default function AssistantPanel() {
  const { isOpen, isExpanded } = useAssistant();
  const [view, setView] = useState<'chat' | 'history'>('chat');
  const panel = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useReadiness(isOpen);
  useFocusOnOpen(input, isOpen);
  usePhoneViewport(panel, isOpen);
  useInertBackground(panel, useIsPhone() && isOpen);

  const close = () => {
    assistant.setPanel({ isOpen: false });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // Escape của một hộp thoại hay danh sách đang mở bên trong thì không đóng cả khung.
    if (event.key === 'Escape' && !event.defaultPrevented) close();
  };
  return (
    <LinkContext value={AnswerLink}>
      <section
        ref={panel}
        role="dialog"
        aria-label="News Writer"
        data-open={isOpen}
        data-expanded={isExpanded}
        onKeyDown={onKeyDown}
        className="assistant-panel"
      >
        <PanelHeader view={view} onViewChange={setView} onClose={close} />
        {view === 'history' ? (
          <ChatHistory
            onChosen={() => {
              setView('chat');
            }}
          />
        ) : (
          <ChatView inputRef={input} />
        )}
      </section>
    </LinkContext>
  );
}
