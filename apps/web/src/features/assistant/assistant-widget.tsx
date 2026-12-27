import { Feather } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { cn } from '../../components/ui/cn.ts';
import '../../styles/assistant.css';
import { assistant } from './assistant-store.ts';
import { useAssistant } from './use-assistant.ts';

const AssistantPanel = lazy(() => import('./assistant-panel.tsx'));

/** Đóng khung thì bàn phím về nút nổi. Phải đợi nút hiện lại, vì nút đang ẩn không nhận được. */
function useFocusAfterClose(isOpen: boolean) {
  const launcher = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(isOpen);
  useEffect(() => {
    if (wasOpen.current && !isOpen) launcher.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);
  return launcher;
}

/** Nút nổi ở góc màn hình và khung chat. Khung chỉ tải khi mở lần đầu, sau đó ẩn chứ không bỏ đi. */
export default function AssistantWidget() {
  const { isOpen, runningId } = useAssistant();
  const [wasOpened, setWasOpened] = useState(isOpen);
  const launcher = useFocusAfterClose(isOpen);
  if (isOpen && !wasOpened) setWasOpened(true);
  const isBusy = runningId !== null;
  return (
    <div data-assistant className="print:hidden">
      <button
        ref={launcher}
        type="button"
        aria-label={isBusy ? 'Open the News Writer, writing' : 'Open the News Writer'}
        aria-expanded={isOpen}
        title="News Writer"
        onClick={() => {
          assistant.setPanel({ isOpen: true });
        }}
        className={cn('assistant-launcher', isBusy && 'assistant-launcher-busy')}
        data-open={isOpen}
      >
        <Feather className="size-5" />
      </button>
      {wasOpened && (
        <Suspense>
          <AssistantPanel />
        </Suspense>
      )}
    </div>
  );
}
