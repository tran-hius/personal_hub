import { Feather, History, Maximize2, Minimize2, Settings2, SquarePen, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/button.tsx';
import { cn } from '../../components/ui/cn.ts';
import { assistant, type Readiness } from './assistant-store.ts';
import { useAssistant } from './use-assistant.ts';

function statusOf(readiness: Readiness, isBusy: boolean): { text: string; isGood: boolean } {
  if (isBusy) return { text: 'Writing', isGood: true };
  if (readiness === 'unknown') return { text: 'Connecting', isGood: false };
  if (readiness === 'signed-out') return { text: 'Signed out', isGood: false };
  if (readiness === 'unreachable') return { text: 'Offline', isGood: false };
  return readiness.isReady
    ? { text: 'Ready', isGood: true }
    : { text: 'Not set up yet', isGood: false };
}

type IconButtonProps = {
  label: string;
  onClick: () => void;
  isPressed?: boolean;
  className?: string;
  children: ReactNode;
};
const IconButton = ({ label, onClick, isPressed, className, children }: IconButtonProps) => (
  <Button
    variant="ghost"
    aria-label={label}
    title={label}
    aria-pressed={isPressed}
    onClick={onClick}
    className={cn('size-9 p-0', className)}
  >
    {children}
  </Button>
);

type PanelHeaderProps = {
  view: 'chat' | 'history';
  onViewChange: (view: 'chat' | 'history') => void;
  onClose: () => void;
};

export function PanelHeader({ view, onViewChange, onClose }: PanelHeaderProps) {
  const { readiness, runningId, isExpanded } = useAssistant();
  const { text, isGood } = statusOf(readiness, runningId !== null);
  return (
    <header className="flex items-center gap-2.5 border-b px-3 py-2">
      <Feather aria-hidden="true" className="ml-1 size-5 shrink-0 text-warning" />
      <div className="mr-auto min-w-0">
        <h2 className="text-base leading-tight">News Writer</h2>
        <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span
            aria-hidden="true"
            className={cn('size-1.5 rounded-full', isGood ? 'bg-primary' : 'bg-muted-foreground')}
          />
          {text}
        </p>
      </div>
      <IconButton
        label="New chat"
        onClick={() => {
          assistant.startNew();
          onViewChange('chat');
        }}
      >
        <SquarePen />
      </IconButton>
      <IconButton
        label="Past chats"
        isPressed={view === 'history'}
        className="aria-pressed:bg-accent"
        onClick={() => {
          onViewChange(view === 'history' ? 'chat' : 'history');
        }}
      >
        <History />
      </IconButton>
      <Button asChild variant="ghost" className="size-9 p-0">
        <Link to="/admin/writer" aria-label="Key, model and skills" title="Key, model and skills">
          <Settings2 />
        </Link>
      </Button>
      <IconButton
        label={isExpanded ? 'Make smaller' : 'Make larger'}
        className="max-sm:hidden"
        onClick={() => {
          assistant.setPanel({ isExpanded: !isExpanded });
        }}
      >
        {isExpanded ? <Minimize2 /> : <Maximize2 />}
      </IconButton>
      <IconButton label="Close" onClick={onClose}>
        <X />
      </IconButton>
    </header>
  );
}
