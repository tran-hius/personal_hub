import type { Reference } from '@personal-hub/shared';
import { Columns2, Expand, Eye, PenLine, Shrink } from 'lucide-react';
import {
  useDeferredValue,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { Button } from '../../components/ui/button.tsx';
import { cn } from '../../components/ui/cn.ts';
import { MarkdownView } from '../markdown/markdown-view.tsx';
import { MarkdownInput, type MarkdownInputHandle, type PasteText } from './markdown-input.tsx';
import { FormatBar } from './format-bar.tsx';
import type { SlashItem } from './typed-menu.ts';
import { useInertBackground } from './use-inert-background.ts';
import { useSettled } from './use-settled.ts';

type ViewMode = 'write' | 'split' | 'preview';
const MODES = [
  { mode: 'write', label: 'Write', Icon: PenLine },
  { mode: 'split', label: 'Side by side', Icon: Columns2 },
  { mode: 'preview', label: 'Preview', Icon: Eye },
] as const;

type ToolbarProps = {
  mode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  tools: ReactNode;
};

const Toolbar = ({ mode, onModeChange, isFullscreen, onToggleFullscreen, tools }: ToolbarProps) => (
  <div className="flex flex-wrap items-center gap-1 border-b px-2 py-1">
    <div role="group" aria-label="View" className="flex">
      {MODES.map(({ mode: value, label, Icon }) => (
        <Button
          key={value}
          variant="ghost"
          size="sm"
          aria-pressed={mode === value}
          onClick={() => {
            onModeChange(value);
          }}
          className={cn(
            'rounded-none border-b-2 border-transparent aria-pressed:border-foreground',
            value === 'split' && 'hidden md:inline-flex',
          )}
        >
          <Icon /> {label}
        </Button>
      ))}
    </div>
    <div className="ml-auto flex flex-wrap items-center gap-1">
      {tools}
      <Button
        variant="ghost"
        size="icon"
        aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
        onClick={onToggleFullscreen}
      >
        {isFullscreen ? <Shrink /> : <Expand />}
      </Button>
    </div>
  </div>
);

type PreviewProps = { content: string; references: Reference[] | undefined; hasDivider: boolean };

function Preview({ content, references, hasDivider }: PreviewProps) {
  // Dựng lại cả bài tốn thời gian, nên nhường cho việc gõ phím trước.
  const deferred = useDeferredValue(useSettled(content));
  return (
    <section
      aria-label="Preview"
      tabIndex={0}
      className={cn('min-h-0 overflow-y-auto bg-background p-5', hasDivider && 'border-l')}
    >
      <div className="mx-auto max-w-[44rem]">
        <MarkdownView content={deferred} references={references} />
      </div>
    </section>
  );
}

type MarkdownWorkspaceProps = {
  value: string;
  onChange: (value: string) => void;
  onPasteText?: PasteText;
  label: string;
  references?: Reference[];
  tools?: ReactNode;
  slashItems?: SlashItem[];
  linkItems?: SlashItem[];
  /** Trạng thái lưu và lỗi. Toàn màn hình che mất phần còn lại của trang nên phải hiện lại ở đây. */
  statusBar: ReactNode;
  /** Lời báo của các nút trong `tools`, đứng ngay dưới chúng để toàn màn hình vẫn thấy. */
  notice?: ReactNode;
  inputRef?: Ref<MarkdownInputHandle>;
};

/** Ô soạn đang ẩn ở chế độ xem trước thì phải hiện ra trước, rồi mới chèn hay nhảy tới dòng được. */
function useVisibleInput(handle: Ref<MarkdownInputHandle> | undefined, show: () => void) {
  const input = useRef<MarkdownInputHandle>(null);
  useImperativeHandle(handle, () => {
    const whenVisible = (action: (visible: MarkdownInputHandle) => void) => {
      show();
      requestAnimationFrame(() => {
        if (input.current) action(input.current);
      });
    };
    return {
      run: (command) => {
        whenVisible((visible) => {
          visible.run(command);
        });
      },
      insert: (text) => {
        whenVisible((visible) => {
          visible.insert(text);
        });
      },
      goToLine: (line) => {
        whenVisible((visible) => {
          visible.goToLine(line);
        });
      },
      // Ô soạn đang ẩn vẫn nhớ đoạn đã chọn.
      selection: () => input.current?.selection() ?? null,
      replace: (passage, text) => {
        whenVisible((visible) => {
          visible.replace(passage, text);
        });
      },
    };
  });
  return input;
}

const isWideScreen = () => window.matchMedia('(min-width: 768px)').matches;

/** Viết và xem trước cạnh nhau. Phần xem trước dùng đúng bộ hiển thị của trang công khai. */
export function MarkdownWorkspace(props: MarkdownWorkspaceProps) {
  const { value, onChange, label, references, tools, statusBar, inputRef } = props;
  const [mode, setMode] = useState<ViewMode>(() => (isWideScreen() ? 'split' : 'write'));
  const [isFullscreen, setIsFullscreen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useInertBackground(root, isFullscreen);
  const input = useVisibleInput(inputRef, () => {
    setMode((current) => (current === 'preview' ? 'write' : current));
  });

  return (
    <div
      ref={root}
      className={cn(
        'flex h-[75dvh] min-h-96 flex-col overflow-hidden rounded-xl border bg-card',
        isFullscreen && 'fixed inset-0 z-30 h-dvh rounded-none border-0',
      )}
    >
      {isFullscreen && <div className="border-b px-4 py-2">{statusBar}</div>}
      <Toolbar
        mode={mode}
        onModeChange={setMode}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => {
          setIsFullscreen(!isFullscreen);
        }}
        tools={tools}
      />
      <div className="border-b p-3 empty:hidden">{props.notice}</div>
      <div className={cn('grid min-h-0 flex-1', mode === 'split' && 'md:grid-cols-2')}>
        <div className={cn('flex min-h-0 flex-col', mode === 'preview' && 'hidden')}>
          <FormatBar onRun={(command) => input.current?.run(command)} />
          <MarkdownInput
            value={value}
            onChange={onChange}
            {...(props.onPasteText && { onPasteText: props.onPasteText })}
            {...(props.slashItems && { slashItems: props.slashItems })}
            {...(props.linkItems && { linkItems: props.linkItems })}
            label={label}
            handleRef={input}
          />
        </div>
        {mode !== 'write' && (
          <Preview content={value} references={references} hasDivider={mode === 'split'} />
        )}
      </div>
    </div>
  );
}
